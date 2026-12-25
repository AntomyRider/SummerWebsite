import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { getPrismaErrorCode } from "@/lib/category";
import { prisma } from "@/lib/prisma";
import { serializeScript, validateScriptInput } from "@/lib/script";

const SCRIPT_LIST_SELECT = {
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

export async function GET(request: NextRequest) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const search = request.nextUrl.searchParams.get("search")?.trim();
    const isActiveParam = request.nextUrl.searchParams.get("isActive")?.trim();

    let isActiveFilter: boolean | undefined;
    if (isActiveParam === "true") isActiveFilter = true;
    else if (isActiveParam === "false") isActiveFilter = false;
    else if (isActiveParam) {
      return NextResponse.json(
        { error: "isActive query param must be 'true' or 'false'." },
        { status: 400 }
      );
    }

    const scripts = await prisma.script.findMany({
      where: {
        ...(isActiveFilter !== undefined ? { isActive: isActiveFilter } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { slug: { contains: search, mode: "insensitive" } },
                { githubRepo: { contains: search, mode: "insensitive" } },
                { githubPath: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      select: SCRIPT_LIST_SELECT,
    });

    return NextResponse.json({
      scripts: scripts.map(serializeScript),
    });
  } catch {
    return NextResponse.json(
      { error: "โหลดรายการสคริปต์ไม่สำเร็จ" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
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

  const parsed = validateScriptInput(body, "create");
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const created = await prisma.script.create({
      data: parsed.data,
      select: SCRIPT_LIST_SELECT,
    });

    return NextResponse.json(
      { script: serializeScript(created) },
      { status: 201 }
    );
  } catch (error) {
    if (getPrismaErrorCode(error) === "P2002") {
      return NextResponse.json(
        { error: "slug นี้ถูกใช้งานแล้ว กรุณาใช้ชื่ออื่น" },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "สร้างสคริปต์ไม่สำเร็จ" },
      { status: 500 }
    );
  }
}
