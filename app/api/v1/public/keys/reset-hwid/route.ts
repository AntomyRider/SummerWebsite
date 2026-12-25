import { NextRequest, NextResponse } from "next/server";
import { hashClientIp } from "@/lib/loaderAuth";
import {
  normalizeAppVersion,
  normalizeProgramCode,
  resetProgramKeyHwidByProgram,
  writeProgramLog,
} from "@/lib/programAuth";
import { checkRateLimit } from "@/lib/rateLimit";

type ResetBody = {
  code?: unknown;
  version?: unknown;
};

export async function POST(request: NextRequest) {
  const startedAt = Date.now();
  const ipHash = hashClientIp(request);

  let body: ResetBody = {};
  try {
    const parsed = await request.json();
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      body = parsed as ResetBody;
    }
  } catch {
    body = {};
  }

  const code = normalizeProgramCode(body.code);
  const appVersion = normalizeAppVersion(body.version);

  const ipLimit = checkRateLimit({
    bucketKey: `program:reset:${ipHash ?? "unknown"}`,
    limit: 5,
    windowMs: 60_000,
  });

  if (!ipLimit.allowed) {
    await writeProgramLog({
      licenseKeyId: null,
      rawKey: code || null,
      hwid: null,
      appVersion,
      ipHash,
      action: "RESET_HWID",
      result: "RATE_LIMITED",
      message: "ส่งคำขอรีเซ็ตถี่เกินไป",
      startedAt,
    });
    return NextResponse.json(
      {
        success: false,
        error: "ส่งคำขอรีเซ็ต HWID ถี่เกินไป กรุณารอสักครู่แล้วลองใหม่",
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

  try {
    const outcome = await resetProgramKeyHwidByProgram({ code });

    if (!outcome.ok) {
      await writeProgramLog({
        licenseKeyId: outcome.licenseKeyId,
        rawKey: code || null,
        hwid: null,
        appVersion,
        ipHash,
        action: "RESET_HWID",
        result: outcome.logResult,
        message: outcome.error,
        startedAt,
      });
      return NextResponse.json(
        {
          success: false,
          error: outcome.error,
          ...(outcome.remainingSeconds !== undefined
            ? { remainingSeconds: outcome.remainingSeconds }
            : {}),
        },
        { status: outcome.httpStatus, headers: { "Cache-Control": "no-store" } }
      );
    }

    await writeProgramLog({
      licenseKeyId: outcome.licenseKeyId,
      rawKey: code,
      hwid: null,
      appVersion,
      ipHash,
      action: "RESET_HWID",
      result: "OK",
      message: "program-reset",
      startedAt,
    });

    return NextResponse.json(
      { success: true, message: outcome.message },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { success: false, error: "เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
