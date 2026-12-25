import { NextRequest, NextResponse } from "next/server";
import { hashClientIp } from "@/lib/loaderAuth";
import {
  checkProgramKey,
  normalizeAppVersion,
  normalizeProgramCode,
  normalizeProgramHwid,
  removeProgramSession,
  upsertProgramSession,
} from "@/lib/programAuth";
import { PROGRAM_HEARTBEAT_INTERVAL_SEC } from "@/lib/programLicense";
import { checkRateLimit } from "@/lib/rateLimit";

type ControllerBody = {
  code?: unknown;
  hwid?: unknown;
  version?: unknown;
  action?: unknown;
  target?: unknown;
};

async function parseBody(request: NextRequest): Promise<ControllerBody> {
  try {
    const parsed = await request.json();
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as ControllerBody;
    }
  } catch {
    // Empty or invalid body
  }
  return {};
}

/**
 * Heartbeat endpoint called by Hertz Auto Post remoteSync.
 * Updates ProgramSession only (no ProgramLog write per ping to avoid DB bloat).
 */
export async function POST(request: NextRequest) {
  const ipHash = hashClientIp(request);
  const body = await parseBody(request);
  const code = normalizeProgramCode(body.code);
  const hwid = normalizeProgramHwid(body.hwid);
  const appVersion = normalizeAppVersion(body.version);

  if (!code || !hwid) {
    return NextResponse.json(
      { success: false, error: "กรุณาระบุ code และ hwid" },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const hwidLimit = checkRateLimit({
    bucketKey: `program:hb:${hwid}`,
    limit: 12,
    windowMs: 60_000,
  });
  const ipLimit = checkRateLimit({
    bucketKey: `program:hb:ip:${ipHash ?? "unknown"}`,
    limit: 120,
    windowMs: 60_000,
  });

  if (!hwidLimit.allowed || !ipLimit.allowed) {
    return NextResponse.json(
      { success: false, error: "ส่งสัญญาณถี่เกินไป" },
      { status: 429, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const outcome = await checkProgramKey({
      code,
      hwid,
      issueToken: false,
    });

    if (!outcome.ok || outcome.clientStatus !== "ACTIVE") {
      return NextResponse.json(
        {
          success: false,
          status: outcome.ok ? outcome.clientStatus : outcome.clientStatus,
          error: outcome.ok ? "คีย์ยังไม่ได้เปิดใช้งาน" : outcome.error,
        },
        {
          status: outcome.ok ? 403 : outcome.httpStatus,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    await upsertProgramSession({
      licenseKeyId: outcome.licenseKeyId,
      hwid,
      appVersion,
    });

    return NextResponse.json(
      { success: true, intervalSec: PROGRAM_HEARTBEAT_INTERVAL_SEC },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { success: false, error: "เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

/**
 * Offline notice sent when Hertz Auto Post exits cleanly.
 */
export async function DELETE(request: NextRequest) {
  const body = await parseBody(request);
  const code = normalizeProgramCode(body.code);
  const hwid = normalizeProgramHwid(body.hwid);

  if (!code || !hwid) {
    return NextResponse.json(
      { success: false, error: "กรุณาระบุ code และ hwid" },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const hwidLimit = checkRateLimit({
    bucketKey: `program:offline:${hwid}`,
    limit: 12,
    windowMs: 60_000,
  });
  if (!hwidLimit.allowed) {
    return NextResponse.json(
      { success: false, error: "ส่งคำขอถี่เกินไป" },
      { status: 429, headers: { "Cache-Control": "no-store" } }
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
        { success: false, error: outcome.error },
        { status: outcome.httpStatus, headers: { "Cache-Control": "no-store" } }
      );
    }

    await removeProgramSession({
      licenseKeyId: outcome.licenseKeyId,
      hwid,
    });

    return NextResponse.json(
      { success: true },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { success: false, error: "เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
