import { NextRequest, NextResponse } from "next/server";
import { hashClientIp } from "@/lib/loaderAuth";
import {
  normalizeAppVersion,
  normalizeProgramCode,
  normalizeProgramHwid,
  redeemProgramKey,
  upsertProgramSession,
  writeProgramLog,
} from "@/lib/programAuth";
import { checkRateLimit } from "@/lib/rateLimit";

type RedeemBody = {
  code?: unknown;
  hwid?: unknown;
  version?: unknown;
};

export async function POST(request: NextRequest) {
  const startedAt = Date.now();
  const ipHash = hashClientIp(request);

  let body: RedeemBody = {};
  try {
    const parsed = await request.json();
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      body = parsed as RedeemBody;
    }
  } catch {
    body = {};
  }

  const code = normalizeProgramCode(body.code);
  const hwid = normalizeProgramHwid(body.hwid);
  const appVersion = normalizeAppVersion(body.version);

  const ipLimit = checkRateLimit({
    bucketKey: `program:redeem:${ipHash ?? "unknown"}`,
    limit: 15,
    windowMs: 60_000,
  });

  if (!ipLimit.allowed) {
    await writeProgramLog({
      licenseKeyId: null,
      rawKey: code || null,
      hwid: hwid || null,
      appVersion,
      ipHash,
      action: "REDEEM",
      result: "RATE_LIMITED",
      message: "ส่งคำขอถี่เกินไป",
      startedAt,
    });
    return NextResponse.json(
      {
        success: false,
        error: "ส่งคำขอถี่เกินไป กรุณารอสักครู่แล้วลองใหม่",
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
    const outcome = await redeemProgramKey({ code, hwid });

    if (!outcome.ok) {
      await writeProgramLog({
        licenseKeyId: outcome.licenseKeyId,
        rawKey: code || null,
        hwid: hwid || null,
        appVersion,
        ipHash,
        action: "REDEEM",
        result: outcome.logResult,
        message: outcome.error,
        startedAt,
      });
      return NextResponse.json(
        { success: false, error: outcome.error },
        { status: outcome.httpStatus, headers: { "Cache-Control": "no-store" } }
      );
    }

    try {
      await upsertProgramSession({
        licenseKeyId: outcome.licenseKeyId,
        hwid,
        appVersion,
      });
    } catch {
      // Do not fail activation if online presence tracking fails
    }

    await writeProgramLog({
      licenseKeyId: outcome.licenseKeyId,
      rawKey: code,
      hwid,
      appVersion,
      ipHash,
      action: "REDEEM",
      result: "OK",
      message: outcome.message,
      startedAt,
    });

    return NextResponse.json(
      {
        success: true,
        message: outcome.message,
        key: outcome.key,
        ...(outcome.licenseToken ? { licenseToken: outcome.licenseToken } : {}),
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { success: false, error: "เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
