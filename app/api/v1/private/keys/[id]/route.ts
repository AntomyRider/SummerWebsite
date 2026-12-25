import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { getPrismaErrorCode, isValidUuid } from "@/lib/category";
import { serializeKeyBatch, serializeKeyBatchDetail } from "@/lib/keyGen";
import { prisma } from "@/lib/prisma";

const BATCH_SUMMARY_SELECT = {
  id: true,
  name: true,
  prefix: true,
  type: true,
  scriptId: true,
  script: {
    select: {
      id: true,
      name: true,
      slug: true,
    },
  },
  durationDays: true,
  count: true,
  createdAt: true,
  createdBy: {
    select: {
      id: true,
      username: true,
      discordId: true,
      avatar: true,
    },
  },
} as const;

const BATCH_DETAIL_SELECT = {
  ...BATCH_SUMMARY_SELECT,
  keys: {
    orderBy: { createdAt: "asc" as const },
    select: {
      id: true,
      key: true,
      type: true,
      durationDays: true,
      status: true,
      hwid: true,
      redeemedAt: true,
      expiresAt: true,
      createdAt: true,
    },
  },
} as const;

export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/private/keys/[id]">
) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await ctx.params;
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "Invalid key batch ID format." },
      { status: 400 }
    );
  }

  try {
    const batch = await prisma.keyBatch.findUnique({
      where: { id },
      select: BATCH_DETAIL_SELECT,
    });

    if (!batch) {
      return NextResponse.json(
        { error: "Key batch not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      batch: serializeKeyBatchDetail(batch),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load key batch." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/private/keys/[id]">
) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await ctx.params;
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "Invalid key batch ID format." },
      { status: 400 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "ข้อมูลคำขอไม่ถูกต้อง" },
      { status: 400 }
    );
  }

  const record =
    body && typeof body === "object" && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : {};
  const rawScriptId = record.scriptId;

  if (
    rawScriptId !== null &&
    (typeof rawScriptId !== "string" || !isValidUuid(rawScriptId.trim()))
  ) {
    return NextResponse.json(
      { error: "กรุณาเลือกสคริปต์ที่ถูกต้อง" },
      { status: 400 }
    );
  }

  const scriptId =
    typeof rawScriptId === "string" ? rawScriptId.trim() : null;

  try {
    const existing = await prisma.keyBatch.findUnique({
      where: { id },
      select: { id: true, type: true },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "ไม่พบชุดคีย์นี้" },
        { status: 404 }
      );
    }
    if (existing.type === "SCRIPT" && !scriptId) {
      return NextResponse.json(
        { error: "คีย์สคริปต์ต้องผูกกับสคริปต์ / เกม" },
        { status: 400 }
      );
    }
    if (scriptId) {
      const script = await prisma.script.findUnique({
        where: { id: scriptId },
        select: { id: true },
      });
      if (!script) {
        return NextResponse.json(
          { error: "ไม่พบสคริปต์ที่เลือกในระบบ" },
          { status: 404 }
        );
      }
    }

    const updated = await prisma.keyBatch.update({
      where: { id },
      data: { scriptId: existing.type === "SCRIPT" ? scriptId : null },
      select: BATCH_SUMMARY_SELECT,
    });

    return NextResponse.json({ batch: serializeKeyBatch(updated) });
  } catch {
    return NextResponse.json(
      { error: "ผูกสคริปต์ไม่สำเร็จ" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/private/keys/[id]">
) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await ctx.params;
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "Invalid key batch ID format." },
      { status: 400 }
    );
  }

  try {
    await prisma.keyBatch.delete({ where: { id } });
    return NextResponse.json({ deletedId: id });
  } catch (error) {
    if (getPrismaErrorCode(error) === "P2025") {
      return NextResponse.json(
        { error: "Key batch not found." },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: "Failed to delete key batch." },
      { status: 500 }
    );
  }
}
