import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { getPrismaErrorCode, isValidUuid } from "@/lib/category";
import { decompressScriptGzip } from "@/lib/githubScript";
import { prisma } from "@/lib/prisma";
import { serializeScript, validateScriptInput } from "@/lib/script";

const SCRIPT_META_SELECT = {
  id: true,
  slug: true,
  name: true,
  description: true,
  version: true,
  githubRepo: true,
  githubBranch: true,
  githubPath: true,
  rawSize: true,
  gzipSize: true,
  lastCommitSha: true,
  lastSyncedAt: true,
  requireKey: true,
  requireHwid: true,
  isActive: true,
  loadCount: true,
  createdAt: true,
  updatedAt: true,
} as const;

export async function GET(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/private/scripts/[id]">
) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await ctx.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "รูปแบบ ID ไม่ถูกต้อง" }, { status: 400 });
  }

  const includeContent =
    request.nextUrl.searchParams.get("includeContent") === "true";

  try {
    const script = await prisma.script.findUnique({
      where: { id },
      select: includeContent
        ? { ...SCRIPT_META_SELECT, contentGzip: true }
        : SCRIPT_META_SELECT,
    });

    if (!script) {
      return NextResponse.json({ error: "ไม่พบสคริปต์นี้" }, { status: 404 });
    }

    if (includeContent) {
      const withBytes = script as typeof script & {
        contentGzip: Uint8Array | null;
      };
      return NextResponse.json({
        script: {
          ...serializeScript(script),
          content: withBytes.contentGzip
            ? decompressScriptGzip(withBytes.contentGzip)
            : null,
        },
      });
    }

    return NextResponse.json({ script: serializeScript(script) });
  } catch {
    return NextResponse.json(
      { error: "โหลดข้อมูลสคริปต์ไม่สำเร็จ" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/private/scripts/[id]">
) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await ctx.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "รูปแบบ ID ไม่ถูกต้อง" }, { status: 400 });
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

  const parsed = validateScriptInput(body, "update");
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const updated = await prisma.script.update({
      where: { id },
      data: parsed.data,
      select: SCRIPT_META_SELECT,
    });

    return NextResponse.json({ script: serializeScript(updated) });
  } catch (error) {
    const code = getPrismaErrorCode(error);
    if (code === "P2025") {
      return NextResponse.json({ error: "ไม่พบสคริปต์นี้" }, { status: 404 });
    }
    if (code === "P2002") {
      return NextResponse.json(
        { error: "slug นี้ถูกใช้งานแล้ว กรุณาใช้ชื่ออื่น" },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "แก้ไขสคริปต์ไม่สำเร็จ" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/private/scripts/[id]">
) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await ctx.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "รูปแบบ ID ไม่ถูกต้อง" }, { status: 400 });
  }

  try {
    await prisma.script.delete({ where: { id } });
    return NextResponse.json({ deletedId: id });
  } catch (error) {
    if (getPrismaErrorCode(error) === "P2025") {
      return NextResponse.json({ error: "ไม่พบสคริปต์นี้" }, { status: 404 });
    }
    return NextResponse.json(
      { error: "ลบสคริปต์ไม่สำเร็จ" },
      { status: 500 }
    );
  }
}
