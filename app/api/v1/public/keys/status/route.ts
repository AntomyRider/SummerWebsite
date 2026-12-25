import { NextRequest, NextResponse } from "next/server";
import { hashClientIp } from "@/lib/loaderAuth";
import {
  checkProgramKey,
  normalizeAppVersion,
  normalizeProgramCode,
  normalizeProgramHwid,
  writeProgramLog,
} from "@/lib/programAuth";
import { checkRateLimit } from "@/lib/rateLimit";

type StatusBody = {
  code?: unknown;
  hwid?: unknown;
  version?: unknown;
};

/**
 * Lightweight health/status probe used by Hertz Auto Post remoteSync.
 * Never issues offline license tokens and never writes audit logs.
 */
export async function GET(request: NextRequest) {
  const ipHash = hashClientIp(request);
  const ipLimit = checkRateLimit({
    bucketKey: `program:status:get:${ipHash ?? "unknown"}`,
    limit: 30,
    windowMs: 60_000,
  });

  if (!ipLimit.allowed) {
    return NextResponse.json(
      { valid: false, status: "RATE_LIMITED", error: "ส่งคำขอถี่เกินไป" },
      {
        status: 429,
        headers: {
          "Retry-After": String(ipLimit.retryAfterSec),
          "Cache-Control": "no-store",
        },
      }
    );
  }

  const code = normalizeProgramCode(request.nextUrl.searchParams.get("code"));
  const hwid = normalizeProgramHwid(request.nextUrl.searchParams.get("hwid"));

  if (!code) {
    return NextResponse.json(
      { valid: false, status: "INVALID_PARAM", error: "กรุณาระบุรหัสคีย์ (Code)" },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const outcome = await checkProgramKey({
      code,
      hwid,
      issueToken: false,
    });

    if (!outcome.ok) {
      return NextResponse.json(
        {
          valid: false,
          status: outcome.clientStatus,
          error: outcome.error,
          expiresAt: outcome.expiresAt,
        },
        { status: outcome.httpStatus, headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(
      {
        valid: true,
        status: outcome.clientStatus,
        message: outcome.message,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { valid: false, status: "SERVER_ERROR", error: "เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function POST(request: NextRequest) {
  const startedAt = Date.now();
  const ipHash = hashClientIp(request);

  let body: StatusBody = {};
  try {
    const parsed = await request.json();
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      body = parsed as StatusBody;
    }
  } catch {
    body = {};
  }

  const code = normalizeProgramCode(body.code);
  const hwid = normalizeProgramHwid(body.hwid);
  const appVersion = normalizeAppVersion(body.version);

  const ipLimit = checkRateLimit({
    bucketKey: `program:status:post:${ipHash ?? "unknown"}`,
    limit: 30,
    windowMs: 60_000,
  });

  if (!ipLimit.allowed) {
    await writeProgramLog({
      licenseKeyId: null,
      rawKey: code || null,
      hwid: hwid || null,
      appVersion,
      ipHash,
      action: "STATUS",
      result: "RATE_LIMITED",
      message: "ส่งคำขอถี่เกินไป",
      startedAt,
    });
    return NextResponse.json(
      {
        valid: false,
        status: "RATE_LIMITED",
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
    const outcome = await checkProgramKey({
      code,
      hwid,
      issueToken: true,
    });

    if (!outcome.ok) {
      await writeProgramLog({
        licenseKeyId: outcome.licenseKeyId,
        rawKey: code || null,
        hwid: hwid || null,
        appVersion,
        ipHash,
        action: "STATUS",
        result: outcome.logResult,
        message: outcome.error,
        startedAt,
      });
      return NextResponse.json(
        {
          valid: false,
          status: outcome.clientStatus,
          error: outcome.error,
          expiresAt: outcome.expiresAt,
        },
        { status: outcome.httpStatus, headers: { "Cache-Control": "no-store" } }
      );
    }

    await writeProgramLog({
      licenseKeyId: outcome.licenseKeyId,
      rawKey: code,
      hwid: hwid || null,
      appVersion,
      ipHash,
      action: "STATUS",
      result: "OK",
      message: outcome.clientStatus === "UNACTIVATED" ? "unactivated" : "active",
      startedAt,
    });

    return NextResponse.json(
      {
        valid: true,
        status: outcome.clientStatus,
        message: outcome.message,
        key: outcome.key,
        ...(outcome.licenseToken ? { licenseToken: outcome.licenseToken } : {}),
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { valid: false, status: "SERVER_ERROR", error: "เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
