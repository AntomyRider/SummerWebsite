import { NextRequest, NextResponse } from "next/server";
import { hashClientIp } from "@/lib/loaderAuth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rateLimit";
import { normalizeSlug } from "@/lib/script";
import {
  HEARTBEAT_INTERVAL_SEC,
  normalizeRobloxUserId,
  normalizeSessionId,
  upsertScriptSession,
} from "@/lib/scriptSession";

type HeartbeatBody = {
  slug?: unknown;
  key?: unknown;
  hwid?: unknown;
  sessionId?: unknown;
  robloxUserId?: unknown;
};

export async function POST(request: NextRequest) {
  const ipHash = hashClientIp(request);
  const ipLimit = checkRateLimit({
    bucketKey: `hb:ip:${ipHash ?? "unknown"}`,
    limit: 120,
    windowMs: 60_000,
  });

  if (!ipLimit.allowed) {
    return NextResponse.json(
      { ok: false, code: "RATE_LIMITED" },
      {
        status: 429,
        headers: {
          "Retry-After": String(ipLimit.retryAfterSec),
          "Cache-Control": "no-store",
        },
      }
    );
  }

  let body: HeartbeatBody = {};
  try {
    const parsed = await request.json();
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      body = parsed as HeartbeatBody;
    }
  } catch {
    return NextResponse.json(
      { ok: false, code: "INVALID_BODY" },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const slug = normalizeSlug(typeof body.slug === "string" ? body.slug : "");
  const sessionId = normalizeSessionId(body.sessionId);
  const robloxUserId = normalizeRobloxUserId(body.robloxUserId);
  const rawKey =
    typeof body.key === "string"
      ? body.key.trim()
      : request.headers.get("x-summer-key")?.trim() ?? "";
  const rawHwid =
    typeof body.hwid === "string"
      ? body.hwid.trim()
      : request.headers.get("x-summer-hwid")?.trim() ?? "";

  if (!slug || !sessionId || !robloxUserId) {
    return NextResponse.json(
      { ok: false, code: "INVALID_PARAMS" },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const sessLimit = checkRateLimit({
    bucketKey: `hb:sess:${sessionId}`,
    limit: 6,
    windowMs: 60_000,
  });
  if (!sessLimit.allowed) {
    return NextResponse.json(
      { ok: false, code: "RATE_LIMITED" },
      { status: 429, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const script = await prisma.script.findUnique({
      where: { slug },
      select: {
        id: true,
        isActive: true,
        requireKey: true,
        requireHwid: true,
      },
    });

    if (!script || !script.isActive) {
      return NextResponse.json(
        { ok: false, code: "SCRIPT_DISABLED" },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }

    let licenseKeyId: string | null = null;
    if (script.requireKey) {
      if (!rawKey) {
        return NextResponse.json(
          { ok: false, code: "MISSING_KEY" },
          { status: 401, headers: { "Cache-Control": "no-store" } }
        );
      }

      const keyRow = await prisma.licenseKey.findUnique({
        where: { key: rawKey },
        select: {
          id: true,
          type: true,
          status: true,
          hwid: true,
          expiresAt: true,
          batch: { select: { scriptId: true } },
        },
      });

      if (!keyRow || keyRow.type !== "SCRIPT") {
        return NextResponse.json(
          { ok: false, code: "INVALID_KEY" },
          { status: 401, headers: { "Cache-Control": "no-store" } }
        );
      }
      if (!keyRow.batch.scriptId || keyRow.batch.scriptId !== script.id) {
        return NextResponse.json(
          { ok: false, code: "SCRIPT_MISMATCH" },
          { status: 403, headers: { "Cache-Control": "no-store" } }
        );
      }
      if (keyRow.status === "BANNED") {
        return NextResponse.json(
          { ok: false, code: "KEY_BANNED" },
          { status: 403, headers: { "Cache-Control": "no-store" } }
        );
      }
      if (
        keyRow.status === "EXPIRED" ||
        (keyRow.expiresAt && keyRow.expiresAt.getTime() <= Date.now())
      ) {
        return NextResponse.json(
          { ok: false, code: "KEY_EXPIRED" },
          { status: 403, headers: { "Cache-Control": "no-store" } }
        );
      }
      if (script.requireHwid && (!rawHwid || (keyRow.hwid && keyRow.hwid !== rawHwid))) {
        return NextResponse.json(
          { ok: false, code: "HWID_MISMATCH" },
          { status: 403, headers: { "Cache-Control": "no-store" } }
        );
      }

      licenseKeyId = keyRow.id;
    }

    await upsertScriptSession({
      sessionId,
      scriptId: script.id,
      licenseKeyId,
      robloxUserId,
      hwid: rawHwid || null,
    });

    return NextResponse.json(
      { ok: true, intervalSec: HEARTBEAT_INTERVAL_SEC },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { ok: false, code: "SERVER_ERROR" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
