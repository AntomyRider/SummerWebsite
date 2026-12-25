import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { isValidUuid } from "@/lib/category";
import { isLoaderLogResult, type LoaderLogDTO } from "@/lib/loader";
import { prisma } from "@/lib/prisma";

const DEFAULT_LIMIT = 100;
const MAX_LIMIT = 300;

export async function GET(request: NextRequest) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const search = request.nextUrl.searchParams.get("search")?.trim();
    const resultParam = request.nextUrl.searchParams.get("result")?.trim();
    const scriptIdParam = request.nextUrl.searchParams.get("scriptId")?.trim();
    const limitParam = Number(request.nextUrl.searchParams.get("limit") ?? "");

    if (resultParam && resultParam !== "all" && !isLoaderLogResult(resultParam)) {
      return NextResponse.json(
        { error: "Invalid result query param." },
        { status: 400 }
      );
    }

    if (scriptIdParam && scriptIdParam !== "all" && !isValidUuid(scriptIdParam)) {
      return NextResponse.json(
        { error: "Invalid scriptId query param." },
        { status: 400 }
      );
    }

    const limit =
      Number.isInteger(limitParam) && limitParam >= 1
        ? Math.min(MAX_LIMIT, limitParam)
        : DEFAULT_LIMIT;

    const rows = await prisma.loaderLog.findMany({
      where: {
        ...(resultParam && resultParam !== "all" && isLoaderLogResult(resultParam)
          ? { result: resultParam }
          : {}),
        ...(scriptIdParam && scriptIdParam !== "all"
          ? { scriptId: scriptIdParam }
          : {}),
        ...(search
          ? {
              OR: [
                { scriptSlug: { contains: search, mode: "insensitive" } },
                { keyMasked: { contains: search, mode: "insensitive" } },
                { hwid: { contains: search, mode: "insensitive" } },
                { message: { contains: search, mode: "insensitive" } },
                {
                  script: {
                    name: { contains: search, mode: "insensitive" },
                  },
                },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      take: limit,
      select: {
        id: true,
        scriptId: true,
        scriptSlug: true,
        licenseKeyId: true,
        keyMasked: true,
        hwid: true,
        userAgent: true,
        result: true,
        message: true,
        durationMs: true,
        createdAt: true,
        script: {
          select: {
            name: true,
          },
        },
      },
    });

    const logs: LoaderLogDTO[] = rows.map((row) => ({
      id: row.id,
      scriptId: row.scriptId,
      scriptSlug: row.scriptSlug,
      scriptName: row.script?.name ?? null,
      licenseKeyId: row.licenseKeyId,
      keyMasked: row.keyMasked,
      hwid: row.hwid,
      userAgent: row.userAgent,
      result: row.result,
      message: row.message,
      durationMs: row.durationMs,
      createdAt: row.createdAt.toISOString(),
    }));

    return NextResponse.json({ logs });
  } catch {
    return NextResponse.json(
      { error: "Failed to load script loader logs." },
      { status: 500 }
    );
  }
}
