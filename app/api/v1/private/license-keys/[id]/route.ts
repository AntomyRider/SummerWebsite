import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { getPrismaErrorCode, isValidUuid } from "@/lib/category";
import { isLicenseKeyStatus, serializeLicenseKey } from "@/lib/keyGen";
import { hashClientIp } from "@/lib/loaderAuth";
import {
  removeProgramSessionsByKeyId,
  writeProgramLog,
} from "@/lib/programAuth";
import { prisma } from "@/lib/prisma";

const LICENSE_KEY_SELECT = {
  id: true,
  key: true,
  type: true,
  durationDays: true,
  status: true,
  hwid: true,
  redeemedAt: true,
  expiresAt: true,
  createdAt: true,
  batch: {
    select: {
      id: true,
      name: true,
      prefix: true,
      scriptId: true,
      script: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
    },
  },
} as const;

export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/private/license-keys/[id]">
) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await ctx.params;
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "Invalid license key ID format." },
      { status: 400 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { error: "Request body must be a JSON object." },
      { status: 400 }
    );
  }

  const record = body as Record<string, unknown>;
  const data: {
    status?: "UNUSED" | "ACTIVE" | "EXPIRED" | "BANNED";
    hwid?: string | null;
  } = {};

  if (Object.prototype.hasOwnProperty.call(record, "status")) {
    if (typeof record.status !== "string" || !isLicenseKeyStatus(record.status)) {
      return NextResponse.json(
        { error: "Invalid status value." },
        { status: 400 }
      );
    }
    data.status = record.status;
  }

  if (Object.prototype.hasOwnProperty.call(record, "hwid")) {
    if (record.hwid === null) {
      data.hwid = null;
    } else if (typeof record.hwid === "string") {
      data.hwid = record.hwid.trim() || null;
    } else {
      return NextResponse.json(
        { error: "hwid must be a string or null." },
        { status: 400 }
      );
    }
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json(
      { error: "At least one field ('status' or 'hwid') must be provided." },
      { status: 400 }
    );
  }

  try {
    const updated = await prisma.licenseKey.update({
      where: { id },
      data,
      select: LICENSE_KEY_SELECT,
    });

    if (updated.type === "PROGRAM") {
      // Admin HWID reset is always unlimited (never checks or modifies hwidResetAt).
      if (data.hwid === null) {
        await removeProgramSessionsByKeyId(updated.id);
        await writeProgramLog({
          licenseKeyId: updated.id,
          rawKey: updated.key,
          hwid: null,
          appVersion: null,
          ipHash: hashClientIp(request),
          action: "RESET_HWID",
          result: "OK",
          message: "admin-reset",
          startedAt: Date.now(),
        });
      }

      if (data.status === "BANNED") {
        await removeProgramSessionsByKeyId(updated.id);
      }
    }

    return NextResponse.json({
      licenseKey: {
        ...serializeLicenseKey(updated),
        batch: updated.batch,
      },
    });
  } catch (error) {
    if (getPrismaErrorCode(error) === "P2025") {
      return NextResponse.json(
        { error: "License key not found." },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: "Failed to update license key." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/private/license-keys/[id]">
) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await ctx.params;
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "Invalid license key ID format." },
      { status: 400 }
    );
  }

  try {
    await prisma.licenseKey.delete({ where: { id } });
    return NextResponse.json({ deletedId: id });
  } catch (error) {
    if (getPrismaErrorCode(error) === "P2025") {
      return NextResponse.json(
        { error: "License key not found." },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: "Failed to delete license key." },
      { status: 500 }
    );
  }
}
