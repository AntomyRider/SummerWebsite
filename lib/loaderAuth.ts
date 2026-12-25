import "server-only";
import crypto from "node:crypto";
import type { NextRequest } from "next/server";
import type { LoaderLogResult } from "@/lib/loader";
import { prisma } from "@/lib/prisma";

const MAX_HWID_LENGTH = 128;

export function getClientIp(request: NextRequest): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return null;
}

export function hashClientIp(request: NextRequest): string | null {
  const ip = getClientIp(request);
  if (!ip) return null;
  const salt = process.env.AUTH_SECRET?.trim() || "summer-loader-ip-salt";
  return crypto
    .createHash("sha256")
    .update(`${salt}:${ip}`, "utf8")
    .digest("hex")
    .slice(0, 32);
}

export type VerifyKeyOutcome =
  | {
      ok: true;
      licenseKeyId: string;
      expiresAt: Date | null;
      boundHwid: string | null;
    }
  | {
      ok: false;
      status: number;
      code: Exclude<LoaderLogResult, "OK">;
      message: string;
      licenseKeyId: string | null;
    };

export async function verifyAndBindScriptKey({
  scriptId,
  rawKey,
  rawHwid,
  requireHwid,
}: {
  scriptId: string;
  rawKey: string;
  rawHwid: string;
  requireHwid: boolean;
}): Promise<VerifyKeyOutcome> {
  const key = rawKey.trim();
  if (!key) {
    return {
      ok: false,
      status: 401,
      code: "MISSING_KEY",
      message: "กรุณาระบุคีย์ก่อนใช้งาน",
      licenseKeyId: null,
    };
  }

  const hwid = rawHwid.trim().slice(0, MAX_HWID_LENGTH);

  const record = await prisma.licenseKey.findUnique({
    where: { key },
    select: {
      id: true,
      type: true,
      durationDays: true,
      status: true,
      hwid: true,
      expiresAt: true,
      batch: {
        select: {
          scriptId: true,
        },
      },
    },
  });

  if (!record) {
    return {
      ok: false,
      status: 401,
      code: "INVALID_KEY",
      message: "ไม่พบคีย์นี้ในระบบ",
      licenseKeyId: null,
    };
  }

  if (record.type !== "SCRIPT") {
    return {
      ok: false,
      status: 403,
      code: "WRONG_TYPE",
      message: "คีย์นี้ไม่ใช่คีย์สำหรับสคริปต์",
      licenseKeyId: record.id,
    };
  }

  if (!record.batch.scriptId || record.batch.scriptId !== scriptId) {
    return {
      ok: false,
      status: 403,
      code: "SCRIPT_MISMATCH",
      message: "คีย์นี้ไม่ได้ผูกกับสคริปต์เกมนี้",
      licenseKeyId: record.id,
    };
  }

  if (record.status === "BANNED") {
    return {
      ok: false,
      status: 403,
      code: "KEY_BANNED",
      message: "คีย์นี้ถูกระงับการใช้งาน",
      licenseKeyId: record.id,
    };
  }

  const now = new Date();
  if (
    record.status === "EXPIRED" ||
    (record.expiresAt && record.expiresAt.getTime() <= now.getTime())
  ) {
    if (record.status !== "EXPIRED") {
      await prisma.licenseKey.updateMany({
        where: { id: record.id, status: "ACTIVE" },
        data: { status: "EXPIRED" },
      });
    }
    return {
      ok: false,
      status: 403,
      code: "KEY_EXPIRED",
      message: "คีย์นี้หมดอายุแล้ว",
      licenseKeyId: record.id,
    };
  }

  if (requireHwid && !hwid) {
    return {
      ok: false,
      status: 401,
      code: "MISSING_HWID",
      message: "ไม่สามารถอ่าน HWID ของเครื่องนี้ได้",
      licenseKeyId: record.id,
    };
  }

  // Case 1: First-time activation from UNUSED -> ACTIVE (+ optional HWID lock)
  if (record.status === "UNUSED") {
    const expiresAt = new Date(
      now.getTime() + record.durationDays * 86_400_000
    );
    const updated = await prisma.licenseKey.updateMany({
      where: { id: record.id, status: "UNUSED" },
      data: {
        status: "ACTIVE",
        redeemedAt: now,
        expiresAt,
        ...(requireHwid ? { hwid } : {}),
      },
    });

    if (updated.count === 1) {
      return {
        ok: true,
        licenseKeyId: record.id,
        expiresAt,
        boundHwid: requireHwid ? hwid : null,
      };
    }

    // Concurrent activation won the race — re-read and verify binding
    const reread = await prisma.licenseKey.findUnique({
      where: { id: record.id },
      select: { status: true, hwid: true, expiresAt: true },
    });
    if (!reread || reread.status === "BANNED") {
      return {
        ok: false,
        status: 403,
        code: "KEY_BANNED",
        message: "คีย์นี้ถูกระงับการใช้งาน",
        licenseKeyId: record.id,
      };
    }
    if (requireHwid && reread.hwid && reread.hwid !== hwid) {
      return {
        ok: false,
        status: 403,
        code: "HWID_MISMATCH",
        message: "คีย์นี้ถูกใช้งานกับเครื่องอื่นแล้ว",
        licenseKeyId: record.id,
      };
    }
    return {
      ok: true,
      licenseKeyId: record.id,
      expiresAt: reread.expiresAt,
      boundHwid: reread.hwid,
    };
  }

  // Case 2: ACTIVE key with no HWID yet (e.g. legacy imported key or after HWID reset)
  if (requireHwid && !record.hwid) {
    const bound = await prisma.licenseKey.updateMany({
      where: { id: record.id, status: "ACTIVE", hwid: null },
      data: { hwid },
    });

    if (bound.count === 1) {
      return {
        ok: true,
        licenseKeyId: record.id,
        expiresAt: record.expiresAt,
        boundHwid: hwid,
      };
    }

    // Race check: another request bound HWID first
    const reread = await prisma.licenseKey.findUnique({
      where: { id: record.id },
      select: { hwid: true, expiresAt: true },
    });
    if (!reread || (reread.hwid && reread.hwid !== hwid)) {
      return {
        ok: false,
        status: 403,
        code: "HWID_MISMATCH",
        message: "คีย์นี้ถูกใช้งานกับเครื่องอื่นแล้ว",
        licenseKeyId: record.id,
      };
    }
    return {
      ok: true,
      licenseKeyId: record.id,
      expiresAt: reread.expiresAt,
      boundHwid: reread.hwid,
    };
  }

  // Case 3: ACTIVE key already bound to an HWID
  if (requireHwid && record.hwid !== hwid) {
    return {
      ok: false,
      status: 403,
      code: "HWID_MISMATCH",
      message: "คีย์นี้ถูกใช้งานกับเครื่องอื่นแล้ว",
      licenseKeyId: record.id,
    };
  }

  return {
    ok: true,
    licenseKeyId: record.id,
    expiresAt: record.expiresAt,
    boundHwid: record.hwid,
  };
}
