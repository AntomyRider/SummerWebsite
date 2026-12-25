import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { isValidUuid } from "@/lib/category";
import { fetchAndCompressScriptFromGitHub } from "@/lib/githubScript";
import { prisma } from "@/lib/prisma";
import { serializeScript } from "@/lib/script";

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

export async function POST(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/private/scripts/[id]/sync">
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
    const existing = await prisma.script.findUnique({
      where: { id },
      select: {
        id: true,
        githubRepo: true,
        githubBranch: true,
        githubPath: true,
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "ไม่พบสคริปต์นี้" }, { status: 404 });
    }

    const synced = await fetchAndCompressScriptFromGitHub({
      repo: existing.githubRepo,
      branch: existing.githubBranch,
      path: existing.githubPath,
    });

    const updated = await prisma.script.update({
      where: { id: existing.id },
      data: {
        contentGzip: synced.contentGzip,
        rawSize: synced.rawSize,
        gzipSize: synced.gzipSize,
        lastCommitSha: synced.sha || null,
        lastSyncedAt: new Date(),
      },
      select: SCRIPT_META_SELECT,
    });

    return NextResponse.json({ script: serializeScript(updated) });
  } catch (error) {
    const message =
      error instanceof Error && error.message.trim()
        ? error.message
        : "Sync สคริปต์จาก GitHub ไม่สำเร็จ";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
