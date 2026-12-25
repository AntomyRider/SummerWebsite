import "server-only";
import crypto from "node:crypto";
import { maskLicenseKey } from "@/lib/loader";
import {
  formatCooldownTH,
  PROGRAM_RESET_COOLDOWN_HOURS,
  type AuthKeyDetails,
  type ProgramAction,
  type ProgramLogResult,
} from "@/lib/programLicense";
import { prisma } from "@/lib/prisma";

export const PROGRAM_ONLINE_WINDOW_MS = 120_000; // 2 minutes
export const PROGRAM_STALE_SESSION_MS = 10 * 60_000; // 10 minutes
export const OFFLINE_TOKEN_TTL_MS = 7 * 86_400_000; // 7 days
export const HWID_RESET_COOLDOWN_MS =
  PROGRAM_RESET_COOLDOWN_HOURS * 60 * 60_000;

const CLEANUP_COOLDOWN_MS = 60_000;
const MAX_CODE_LENGTH = 120;
const MAX_HWID_LENGTH = 128;
const MAX_VERSION_LENGTH = 32;

const globalState = globalThis as typeof globalThis & {
  __summerLastProgramCleanupMs?: number;
  __summerWarnedMissingLicenseKey?: boolean;
};

export function normalizeProgramCode(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.trim().slice(0, MAX_CODE_LENGTH);
}

export function normalizeProgramHwid(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.trim().slice(0, MAX_HWID_LENGTH);
}

export function normalizeAppVersion(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim().slice(0, MAX_VERSION_LENGTH);
  return trimmed || null;
}

export function signLicenseToken({
  code,
  hwid,
  expiresAt,
}: {
  code: string;
  hwid: string;
  expiresAt: Date | null;
}): string | null {
  const rawPem = process.env.LICENSE_PRIVATE_KEY?.trim();
  if (!rawPem) {
    if (!globalState.__summerWarnedMissingLicenseKey) {
      globalState.__summerWarnedMissingLicenseKey = true;
      console.warn(
        "[programAuth] LICENSE_PRIVATE_KEY is not set; skipping offline token signing."
      );
    }
    return null;
  }

  try {
    const pem = rawPem.replace(/\\n/g, "\n");
    const privateKey = crypto.createPrivateKey({ key: pem, format: "pem" });
    const payload = {
      code,
      hwid,
      exp: new Date(Date.now() + OFFLINE_TOKEN_TTL_MS).toISOString(),
      lex: expiresAt ? expiresAt.toISOString() : null,
    };
    const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString(
      "base64url"
    );
    const sigB64 = crypto
      .sign(null, Buffer.from(payloadB64, "utf8"), privateKey)
      .toString("base64url");
    return `${payloadB64}.${sigB64}`;
  } catch (err) {
    console.error(
      "[programAuth] Failed to sign offline license token:",
      err instanceof Error ? err.message : err
    );
    return null;
  }
}

type ProgramKeyRow = {
  id: string;
  key: string;
  type: "PROGRAM" | "SCRIPT";
  durationDays: number;
  status: "UNUSED" | "ACTIVE" | "EXPIRED" | "BANNED";
  hwid: string | null;
  hwidResetAt: Date | null;
  redeemedAt: Date | null;
  expiresAt: Date | null;
};

const PROGRAM_KEY_SELECT = {
  id: true,
  key: true,
  type: true,
  durationDays: true,
  status: true,
  hwid: true,
  hwidResetAt: true,
  redeemedAt: true,
  expiresAt: true,
} as const;

export function buildAuthKeyDetails(
  record: Pick<
    ProgramKeyRow,
    "key" | "durationDays" | "status" | "redeemedAt" | "expiresAt"
  >
): AuthKeyDetails {
  const nowMs = Date.now();
  const isExpiredByTime =
    record.expiresAt !== null && record.expiresAt.getTime() <= nowMs;
  const remainingSeconds =
    record.expiresAt !== null
      ? Math.max(0, Math.floor((record.expiresAt.getTime() - nowMs) / 1000))
      : record.status === "UNUSED"
        ? record.durationDays * 86_400
        : 0;
  const remainingDays =
    record.expiresAt !== null
      ? Math.max(0, Math.ceil(remainingSeconds / 86_400))
      : record.status === "UNUSED"
        ? record.durationDays
        : 0;

  return {
    code: record.key,
    isActive: record.status === "ACTIVE" && !isExpiredByTime,
    isActivated:
      record.redeemedAt !== null ||
      record.status === "ACTIVE" ||
      record.status === "EXPIRED",
    durationDays: record.durationDays,
    remainingDays,
    remainingSeconds,
    activatedAt: record.redeemedAt ? record.redeemedAt.toISOString() : null,
    expiresAt: record.expiresAt ? record.expiresAt.toISOString() : null,
  };
}

export type ProgramCheckOutcome =
  | {
      ok: true;
      clientStatus: "ACTIVE" | "UNACTIVATED";
      licenseKeyId: string;
      key: AuthKeyDetails;
      licenseToken: string | null;
      message: string;
    }
  | {
      ok: false;
      httpStatus: number;
      clientStatus:
        | "INVALID_PARAM"
        | "INVALID"
        | "INACTIVE"
        | "EXPIRED"
        | "HWID_MISMATCH";
      logResult: Exclude<ProgramLogResult, "OK">;
      error: string;
      licenseKeyId: string | null;
      expiresAt?: string;
    };

export async function checkProgramKey({
  code,
  hwid,
  issueToken = true,
}: {
  code: string;
  hwid: string;
  issueToken?: boolean;
}): Promise<ProgramCheckOutcome> {
  if (!code) {
    return {
      ok: false,
      httpStatus: 400,
      clientStatus: "INVALID_PARAM",
      logResult: "MISSING_KEY",
      error: "กรุณาระบุรหัสคีย์ (Code)",
      licenseKeyId: null,
    };
  }

  const record = await prisma.licenseKey.findUnique({
    where: { key: code },
    select: PROGRAM_KEY_SELECT,
  });

  if (!record) {
    return {
      ok: false,
      httpStatus: 401,
      clientStatus: "INVALID",
      logResult: "INVALID_KEY",
      error: "ไม่พบคีย์นี้ในระบบ",
      licenseKeyId: null,
    };
  }

  if (record.type !== "PROGRAM") {
    return {
      ok: false,
      httpStatus: 403,
      clientStatus: "INVALID",
      logResult: "WRONG_TYPE",
      error: "คีย์นี้ไม่ใช่คีย์สำหรับโปรแกรม",
      licenseKeyId: record.id,
    };
  }

  if (record.status === "BANNED") {
    return {
      ok: false,
      httpStatus: 403,
      clientStatus: "INACTIVE",
      logResult: "KEY_BANNED",
      error: "คีย์นี้ถูกระงับการใช้งาน",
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
      httpStatus: 403,
      clientStatus: "EXPIRED",
      logResult: "KEY_EXPIRED",
      error: "คีย์นี้หมดอายุการใช้งานแล้ว",
      licenseKeyId: record.id,
      expiresAt: record.expiresAt ? record.expiresAt.toISOString() : undefined,
    };
  }

  if (record.status === "UNUSED") {
    return {
      ok: true,
      clientStatus: "UNACTIVATED",
      licenseKeyId: record.id,
      key: buildAuthKeyDetails(record),
      licenseToken: null,
      message: "คีย์พร้อมเปิดใช้งาน",
    };
  }

  if (record.hwid && hwid && record.hwid !== hwid) {
    return {
      ok: false,
      httpStatus: 403,
      clientStatus: "HWID_MISMATCH",
      logResult: "HWID_MISMATCH",
      error: "คีย์นี้ถูกใช้งานกับเครื่องอื่นแล้ว กรุณารีเซ็ต HWID ก่อนเปลี่ยนเครื่อง",
      licenseKeyId: record.id,
    };
  }

  const effectiveHwid = record.hwid ?? hwid;
  const licenseToken =
    issueToken && effectiveHwid
      ? signLicenseToken({
          code: record.key,
          hwid: effectiveHwid,
          expiresAt: record.expiresAt,
        })
      : null;

  return {
    ok: true,
    clientStatus: "ACTIVE",
    licenseKeyId: record.id,
    key: buildAuthKeyDetails(record),
    licenseToken,
    message: "คีย์ถูกต้องและพร้อมใช้งาน",
  };
}

export type ProgramRedeemOutcome =
  | {
      ok: true;
      licenseKeyId: string;
      key: AuthKeyDetails;
      licenseToken: string | null;
      message: string;
    }
  | {
      ok: false;
      httpStatus: number;
      logResult: Exclude<ProgramLogResult, "OK">;
      error: string;
      licenseKeyId: string | null;
    };

export async function redeemProgramKey({
  code,
  hwid,
}: {
  code: string;
  hwid: string;
}): Promise<ProgramRedeemOutcome> {
  if (!code) {
    return {
      ok: false,
      httpStatus: 400,
      logResult: "MISSING_KEY",
      error: "กรุณาระบุรหัสคีย์ (Code)",
      licenseKeyId: null,
    };
  }

  if (!hwid) {
    return {
      ok: false,
      httpStatus: 400,
      logResult: "MISSING_HWID",
      error: "ไม่สามารถอ่าน HWID ของเครื่องนี้ได้",
      licenseKeyId: null,
    };
  }

  const record = await prisma.licenseKey.findUnique({
    where: { key: code },
    select: PROGRAM_KEY_SELECT,
  });

  if (!record) {
    return {
      ok: false,
      httpStatus: 401,
      logResult: "INVALID_KEY",
      error: "ไม่พบคีย์นี้ในระบบ",
      licenseKeyId: null,
    };
  }

  if (record.type !== "PROGRAM") {
    return {
      ok: false,
      httpStatus: 403,
      logResult: "WRONG_TYPE",
      error: "คีย์นี้ไม่ใช่คีย์สำหรับโปรแกรม",
      licenseKeyId: record.id,
    };
  }

  if (record.status === "BANNED") {
    return {
      ok: false,
      httpStatus: 403,
      logResult: "KEY_BANNED",
      error: "คีย์นี้ถูกระงับการใช้งาน",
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
      httpStatus: 403,
      logResult: "KEY_EXPIRED",
      error: "คีย์นี้หมดอายุการใช้งานแล้ว",
      licenseKeyId: record.id,
    };
  }

  // Case 1: First activation (UNUSED -> ACTIVE + bind HWID)
  if (record.status === "UNUSED") {
    const expiresAt = new Date(
      now.getTime() + record.durationDays * 86_400_000
    );
    const updated = await prisma.licenseKey.updateMany({
      where: { id: record.id, status: "UNUSED", type: "PROGRAM" },
      data: {
        status: "ACTIVE",
        redeemedAt: now,
        expiresAt,
        hwid,
      },
    });

    if (updated.count === 1) {
      const details = buildAuthKeyDetails({
        key: record.key,
        durationDays: record.durationDays,
        status: "ACTIVE",
        redeemedAt: now,
        expiresAt,
      });
      return {
        ok: true,
        licenseKeyId: record.id,
        key: details,
        licenseToken: signLicenseToken({
          code: record.key,
          hwid,
          expiresAt,
        }),
        message: "เปิดใช้งานคีย์และผูกเครื่องนี้สำเร็จเรียบร้อยแล้ว",
      };
    }

    // Concurrent activation race check
    const reread = await prisma.licenseKey.findUnique({
      where: { id: record.id },
      select: PROGRAM_KEY_SELECT,
    });
    if (!reread || reread.status === "BANNED") {
      return {
        ok: false,
        httpStatus: 403,
        logResult: "KEY_BANNED",
        error: "คีย์นี้ถูกระงับการใช้งาน",
        licenseKeyId: record.id,
      };
    }
    if (reread.hwid && reread.hwid !== hwid) {
      return {
        ok: false,
        httpStatus: 403,
        logResult: "HWID_MISMATCH",
        error: "คีย์นี้ถูกใช้งานกับเครื่องอื่นแล้ว",
        licenseKeyId: record.id,
      };
    }
    return {
      ok: true,
      licenseKeyId: reread.id,
      key: buildAuthKeyDetails(reread),
      licenseToken: signLicenseToken({
        code: reread.key,
        hwid,
        expiresAt: reread.expiresAt,
      }),
      message: "เปิดใช้งานคีย์สำเร็จเรียบร้อยแล้ว",
    };
  }

  // Case 2: ACTIVE key with no HWID yet (e.g. after reset-hwid)
  if (!record.hwid) {
    const bound = await prisma.licenseKey.updateMany({
      where: { id: record.id, status: "ACTIVE", hwid: null },
      data: { hwid },
    });

    if (bound.count === 1) {
      return {
        ok: true,
        licenseKeyId: record.id,
        key: buildAuthKeyDetails(record),
        licenseToken: signLicenseToken({
          code: record.key,
          hwid,
          expiresAt: record.expiresAt,
        }),
        message: "ผูกเครื่องนี้กับคีย์สำเร็จเรียบร้อยแล้ว",
      };
    }

    const reread = await prisma.licenseKey.findUnique({
      where: { id: record.id },
      select: PROGRAM_KEY_SELECT,
    });
    if (!reread || (reread.hwid && reread.hwid !== hwid)) {
      return {
        ok: false,
        httpStatus: 403,
        logResult: "HWID_MISMATCH",
        error: "คีย์นี้ถูกใช้งานกับเครื่องอื่นแล้ว",
        licenseKeyId: record.id,
      };
    }
    return {
      ok: true,
      licenseKeyId: reread.id,
      key: buildAuthKeyDetails(reread),
      licenseToken: signLicenseToken({
        code: reread.key,
        hwid,
        expiresAt: reread.expiresAt,
      }),
      message: "คีย์นี้ผูกกับเครื่องนี้เรียบร้อยแล้ว",
    };
  }

  // Case 3: ACTIVE key already bound to another machine
  if (record.hwid !== hwid) {
    return {
      ok: false,
      httpStatus: 403,
      logResult: "HWID_MISMATCH",
      error: "คีย์นี้ถูกใช้งานกับเครื่องอื่นแล้ว กรุณารีเซ็ต HWID ก่อนเปลี่ยนเครื่อง",
      licenseKeyId: record.id,
    };
  }

  return {
    ok: true,
    licenseKeyId: record.id,
    key: buildAuthKeyDetails(record),
    licenseToken: signLicenseToken({
      code: record.key,
      hwid,
      expiresAt: record.expiresAt,
    }),
    message: "คีย์นี้ผูกกับเครื่องนี้อยู่แล้ว",
  };
}

export type ProgramResetOutcome =
  | {
      ok: true;
      licenseKeyId: string;
      message: string;
    }
  | {
      ok: false;
      httpStatus: number;
      logResult: Exclude<ProgramLogResult, "OK">;
      error: string;
      licenseKeyId: string | null;
      remainingSeconds?: number;
    };

/**
 * Self-service HWID reset requested from Hertz Auto Post.
 * Enforces a strict 24-hour cooldown atomically via `LicenseKey.hwidResetAt`.
 */
export async function resetProgramKeyHwidByProgram({
  code,
}: {
  code: string;
}): Promise<ProgramResetOutcome> {
  if (!code) {
    return {
      ok: false,
      httpStatus: 400,
      logResult: "MISSING_KEY",
      error: "กรุณาระบุรหัสคีย์ (Code)",
      licenseKeyId: null,
    };
  }

  const record = await prisma.licenseKey.findUnique({
    where: { key: code },
    select: PROGRAM_KEY_SELECT,
  });

  if (!record) {
    return {
      ok: false,
      httpStatus: 401,
      logResult: "INVALID_KEY",
      error: "ไม่พบคีย์นี้ในระบบ",
      licenseKeyId: null,
    };
  }

  if (record.type !== "PROGRAM") {
    return {
      ok: false,
      httpStatus: 403,
      logResult: "WRONG_TYPE",
      error: "คีย์นี้ไม่ใช่คีย์สำหรับโปรแกรม",
      licenseKeyId: record.id,
    };
  }

  if (record.status === "BANNED") {
    return {
      ok: false,
      httpStatus: 403,
      logResult: "KEY_BANNED",
      error: "คีย์นี้ถูกระงับการใช้งาน",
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
      httpStatus: 403,
      logResult: "KEY_EXPIRED",
      error: "คีย์นี้หมดอายุการใช้งานแล้ว",
      licenseKeyId: record.id,
    };
  }

  if (!record.hwid) {
    return {
      ok: false,
      httpStatus: 400,
      logResult: "NO_HWID_BOUND",
      error: "คีย์นี้ยังไม่ได้ผูกกับเครื่องใด",
      licenseKeyId: record.id,
    };
  }

  const cutoff = new Date(now.getTime() - HWID_RESET_COOLDOWN_MS);

  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.licenseKey.updateMany({
      where: {
        id: record.id,
        type: "PROGRAM",
        status: "ACTIVE",
        hwid: { not: null },
        OR: [{ hwidResetAt: null }, { hwidResetAt: { lte: cutoff } }],
      },
      data: {
        hwid: null,
        hwidResetAt: now,
      },
    });

    if (updated.count === 1) {
      await tx.programSession.deleteMany({
        where: { licenseKeyId: record.id },
      });
      return { reset: true as const };
    }

    const latest = await tx.licenseKey.findUnique({
      where: { id: record.id },
      select: { hwid: true, hwidResetAt: true },
    });
    return { reset: false as const, latest };
  });

  if (result.reset) {
    return {
      ok: true,
      licenseKeyId: record.id,
      message: "รีเซ็ต HWID สำเร็จ สามารถเปิดใช้งานบนเครื่องใหม่ได้ทันที",
    };
  }

  if (!result.latest?.hwid) {
    return {
      ok: false,
      httpStatus: 400,
      logResult: "NO_HWID_BOUND",
      error: "คีย์นี้ยังไม่ได้ผูกกับเครื่องใด",
      licenseKeyId: record.id,
    };
  }

  const resetAtMs = result.latest.hwidResetAt?.getTime() ?? now.getTime();
  const remainingSeconds = Math.max(
    1,
    Math.ceil((resetAtMs + HWID_RESET_COOLDOWN_MS - now.getTime()) / 1000)
  );

  return {
    ok: false,
    httpStatus: 429,
    logResult: "RESET_COOLDOWN",
    remainingSeconds,
    error: `รีเซ็ต HWID ได้ทุก ${PROGRAM_RESET_COOLDOWN_HOURS} ชม. (เหลืออีก ${formatCooldownTH(
      remainingSeconds
    )})`,
    licenseKeyId: record.id,
  };
}

/**
 * Removes all active ProgramSession rows for a license key.
 * Used on admin HWID reset and admin ban.
 */
export async function removeProgramSessionsByKeyId(
  licenseKeyId: string
): Promise<void> {
  await prisma.programSession.deleteMany({
    where: { licenseKeyId },
  });
}

async function pruneStaleProgramSessionsIfDue() {
  const now = Date.now();
  const last = globalState.__summerLastProgramCleanupMs ?? 0;
  if (now - last < CLEANUP_COOLDOWN_MS) return;
  globalState.__summerLastProgramCleanupMs = now;

  try {
    await prisma.programSession.deleteMany({
      where: {
        lastPingAt: { lt: new Date(now - PROGRAM_STALE_SESSION_MS) },
      },
    });
  } catch {
    // Non-fatal background cleanup
  }
}

export async function upsertProgramSession({
  licenseKeyId,
  hwid,
  appVersion,
}: {
  licenseKeyId: string;
  hwid: string;
  appVersion: string | null;
}): Promise<void> {
  const now = new Date();
  await prisma.programSession.upsert({
    where: { hwid },
    update: {
      licenseKeyId,
      appVersion,
      lastPingAt: now,
    },
    create: {
      licenseKeyId,
      hwid,
      appVersion,
      lastPingAt: now,
    },
  });

  void pruneStaleProgramSessionsIfDue();
}

export async function removeProgramSession({
  licenseKeyId,
  hwid,
}: {
  licenseKeyId: string;
  hwid: string;
}): Promise<void> {
  await prisma.programSession.deleteMany({
    where: {
      licenseKeyId,
      hwid,
    },
  });
}

export async function writeProgramLog({
  licenseKeyId,
  rawKey,
  hwid,
  appVersion,
  ipHash,
  action,
  result,
  message,
  startedAt,
}: {
  licenseKeyId: string | null;
  rawKey: string | null;
  hwid: string | null;
  appVersion: string | null;
  ipHash: string | null;
  action: ProgramAction;
  result: ProgramLogResult;
  message: string | null;
  startedAt: number;
}): Promise<void> {
  try {
    await prisma.programLog.create({
      data: {
        licenseKeyId,
        keyMasked: maskLicenseKey(rawKey),
        hwid: hwid ? hwid.slice(0, MAX_HWID_LENGTH) : null,
        appVersion: appVersion ? appVersion.slice(0, MAX_VERSION_LENGTH) : null,
        ipHash,
        action,
        result,
        message: message ? message.slice(0, 300) : null,
        durationMs: Math.max(0, Date.now() - startedAt),
      },
    });
  } catch {
    // Do not fail API responses if audit logging fails
  }
}
