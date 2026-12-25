import { NextRequest, NextResponse } from "next/server";
import { maskLicenseKey, type LoaderLogResult } from "@/lib/loader";
import { hashClientIp, verifyAndBindScriptKey } from "@/lib/loaderAuth";
import { getCachedScriptPayload } from "@/lib/loaderCache";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rateLimit";
import { normalizeSlug } from "@/lib/script";
import {
  normalizeRobloxUserId,
  normalizeSessionId,
  upsertScriptSession,
} from "@/lib/scriptSession";

type LoadRequestBody = {
  slug?: unknown;
  key?: unknown;
  hwid?: unknown;
  sessionId?: unknown;
  robloxUserId?: unknown;
};

async function writeLoaderLog({
  scriptId,
  scriptSlug,
  licenseKeyId,
  keyMasked,
  hwid,
  ipHash,
  userAgent,
  result,
  message,
  startedAt,
}: {
  scriptId: string | null;
  scriptSlug: string;
  licenseKeyId: string | null;
  keyMasked: string | null;
  hwid: string | null;
  ipHash: string | null;
  userAgent: string | null;
  result: LoaderLogResult;
  message: string | null;
  startedAt: number;
}) {
  try {
    await prisma.loaderLog.create({
      data: {
        scriptId,
        scriptSlug: scriptSlug.slice(0, 80) || "-",
        licenseKeyId,
        keyMasked,
        hwid: hwid ? hwid.slice(0, 128) : null,
        ipHash,
        userAgent: userAgent ? userAgent.slice(0, 200) : null,
        result,
        message: message ? message.slice(0, 300) : null,
        durationMs: Math.max(0, Date.now() - startedAt),
      },
    });
  } catch {
    // Do not fail loader response if audit logging fails
  }
}

export async function POST(request: NextRequest) {
  const startedAt = Date.now();
  const ipHash = hashClientIp(request);
  const userAgent = request.headers.get("user-agent");

  const ipLimit = checkRateLimit({
    bucketKey: `load:ip:${ipHash ?? "unknown"}`,
    limit: 30,
    windowMs: 60_000,
  });

  let body: LoadRequestBody = {};
  try {
    const parsed = await request.json();
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      body = parsed as LoadRequestBody;
    }
  } catch {
    body = {};
  }

  const rawSlug = typeof body.slug === "string" ? body.slug : "";
  const slug = normalizeSlug(rawSlug);
  const rawKey =
    typeof body.key === "string"
      ? body.key
      : request.headers.get("x-summer-key") ?? "";
  const rawHwid =
    typeof body.hwid === "string"
      ? body.hwid
      : request.headers.get("x-summer-hwid") ?? "";
  const sessionId = normalizeSessionId(body.sessionId);
  const robloxUserId = normalizeRobloxUserId(body.robloxUserId);
  const keyMasked = maskLicenseKey(rawKey);
  const hwidTrimmed = rawHwid.trim() || null;

  if (!ipLimit.allowed) {
    await writeLoaderLog({
      scriptId: null,
      scriptSlug: slug || "-",
      licenseKeyId: null,
      keyMasked,
      hwid: hwidTrimmed,
      ipHash,
      userAgent,
      result: "RATE_LIMITED",
      message: "ส่งคำขอถี่เกินไป",
      startedAt,
    });
    return NextResponse.json(
      {
        ok: false,
        code: "RATE_LIMITED",
        message: "ส่งคำขอถี่เกินไป กรุณารอสักครู่แล้วลองใหม่",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(ipLimit.retryAfterSec),
          "Cache-Control": "no-store",
        },
      }
    );
  }

  if (!slug) {
    await writeLoaderLog({
      scriptId: null,
      scriptSlug: "-",
      licenseKeyId: null,
      keyMasked,
      hwid: hwidTrimmed,
      ipHash,
      userAgent,
      result: "NOT_FOUND",
      message: "ไม่ได้ระบุ slug สคริปต์",
      startedAt,
    });
    return NextResponse.json(
      { ok: false, code: "NOT_FOUND", message: "ไม่พบสคริปต์ที่ระบุ" },
      { status: 404, headers: { "Cache-Control": "no-store" } }
    );
  }

  const slugLimit = checkRateLimit({
    bucketKey: `load:slug:${ipHash ?? "unknown"}:${slug}`,
    limit: 15,
    windowMs: 60_000,
  });
  if (!slugLimit.allowed) {
    await writeLoaderLog({
      scriptId: null,
      scriptSlug: slug,
      licenseKeyId: null,
      keyMasked,
      hwid: hwidTrimmed,
      ipHash,
      userAgent,
      result: "RATE_LIMITED",
      message: "โหลดสคริปต์นี้ถี่เกินไป",
      startedAt,
    });
    return NextResponse.json(
      {
        ok: false,
        code: "RATE_LIMITED",
        message: "โหลดสคริปต์นี้ถี่เกินไป กรุณารอสักครู่",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(slugLimit.retryAfterSec),
          "Cache-Control": "no-store",
        },
      }
    );
  }

  try {
    const script = await prisma.script.findUnique({
      where: { slug },
      select: {
        id: true,
        slug: true,
        version: true,
        requireKey: true,
        requireHwid: true,
        isActive: true,
        rawSize: true,
        gzipSize: true,
        lastCommitSha: true,
        updatedAt: true,
      },
    });

    if (!script) {
      await writeLoaderLog({
        scriptId: null,
        scriptSlug: slug,
        licenseKeyId: null,
        keyMasked,
        hwid: hwidTrimmed,
        ipHash,
        userAgent,
        result: "NOT_FOUND",
        message: "ไม่พบสคริปต์นี้ในระบบ",
        startedAt,
      });
      return NextResponse.json(
        { ok: false, code: "NOT_FOUND", message: "ไม่พบสคริปต์นี้ในระบบ" },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }

    if (!script.isActive) {
      await writeLoaderLog({
        scriptId: script.id,
        scriptSlug: script.slug,
        licenseKeyId: null,
        keyMasked,
        hwid: hwidTrimmed,
        ipHash,
        userAgent,
        result: "SCRIPT_DISABLED",
        message: "สคริปต์ปิดใช้งานชั่วคราว",
        startedAt,
      });
      return NextResponse.json(
        {
          ok: false,
          code: "SCRIPT_DISABLED",
          message: "สคริปต์นี้ปิดปรับปรุงชั่วคราว",
        },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }

    if (script.gzipSize <= 0 && script.rawSize <= 0) {
      await writeLoaderLog({
        scriptId: script.id,
        scriptSlug: script.slug,
        licenseKeyId: null,
        keyMasked,
        hwid: hwidTrimmed,
        ipHash,
        userAgent,
        result: "SCRIPT_NOT_READY",
        message: "สคริปต์ยังไม่ถูก Sync จาก GitHub",
        startedAt,
      });
      return NextResponse.json(
        {
          ok: false,
          code: "SCRIPT_NOT_READY",
          message: "สคริปต์นี้ยังไม่พร้อมใช้งาน (ยังไม่ Sync)",
        },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }

    let licenseKeyId: string | null = null;
    let expiresAt: Date | null = null;

    if (script.requireKey) {
      const authResult = await verifyAndBindScriptKey({
        scriptId: script.id,
        rawKey,
        rawHwid,
        requireHwid: script.requireHwid,
      });

      if (!authResult.ok) {
        await writeLoaderLog({
          scriptId: script.id,
          scriptSlug: script.slug,
          licenseKeyId: authResult.licenseKeyId,
          keyMasked,
          hwid: hwidTrimmed,
          ipHash,
          userAgent,
          result: authResult.code,
          message: authResult.message,
          startedAt,
        });
        return NextResponse.json(
          {
            ok: false,
            code: authResult.code,
            message: authResult.message,
          },
          { status: authResult.status, headers: { "Cache-Control": "no-store" } }
        );
      }

      licenseKeyId = authResult.licenseKeyId;
      expiresAt = authResult.expiresAt;
    }

    const wantGzip = request.headers.get("x-summer-gzip") === "1";
    const payload = await getCachedScriptPayload({
      scriptId: script.id,
      lastCommitSha: script.lastCommitSha,
      updatedAtMs: script.updatedAt.getTime(),
      asGzip: wantGzip,
    });

    if (!payload) {
      await writeLoaderLog({
        scriptId: script.id,
        scriptSlug: script.slug,
        licenseKeyId,
        keyMasked,
        hwid: hwidTrimmed,
        ipHash,
        userAgent,
        result: "SCRIPT_NOT_READY",
        message: "ไม่พบข้อมูลแคชในฐานข้อมูล",
        startedAt,
      });
      return NextResponse.json(
        {
          ok: false,
          code: "SCRIPT_NOT_READY",
          message: "สคริปต์นี้ยังไม่พร้อมใช้งาน",
        },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }

    await prisma.script.update({
      where: { id: script.id },
      data: { loadCount: { increment: 1 } },
    });

    if (sessionId && robloxUserId) {
      try {
        await upsertScriptSession({
          sessionId,
          scriptId: script.id,
          licenseKeyId,
          robloxUserId,
          hwid: hwidTrimmed,
        });
      } catch {
        // Do not fail script delivery if session tracking fails
      }
    }

    await writeLoaderLog({
      scriptId: script.id,
      scriptSlug: script.slug,
      licenseKeyId,
      keyMasked,
      hwid: hwidTrimmed,
      ipHash,
      userAgent,
      result: "OK",
      message: wantGzip ? "served-gzip" : "served-plain",
      startedAt,
    });

    const headers: Record<string, string> = {
      "Content-Type": wantGzip
        ? "application/gzip"
        : "text/plain; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Content-Type-Options": "nosniff",
      "X-Summer-Version": script.version,
      "X-Summer-Raw-Size": String(script.rawSize),
      Vary: "x-summer-gzip",
    };
    if (script.lastCommitSha) {
      headers["X-Summer-Sha"] = script.lastCommitSha.slice(0, 12);
    }
    if (expiresAt) {
      headers["X-Summer-Expires-At"] = expiresAt.toISOString();
    }
    if (wantGzip) {
      headers["X-Summer-Gzip"] = "1";
    }

    const bodyBytes = new Uint8Array(payload);
    return new NextResponse(bodyBytes, {
      status: 200,
      headers,
    });
  } catch {
    return NextResponse.json(
      { ok: false, code: "SERVER_ERROR", message: "เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
