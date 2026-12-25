import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import {
  isProgramAction,
  isProgramLogResult,
  type ProgramLogDTO,
} from "@/lib/programLicense";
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
    const actionParam = request.nextUrl.searchParams.get("action")?.trim();
    const resultParam = request.nextUrl.searchParams.get("result")?.trim();
    const limitParam = Number(request.nextUrl.searchParams.get("limit") ?? "");

    if (actionParam && actionParam !== "all" && !isProgramAction(actionParam)) {
      return NextResponse.json(
        { error: "Invalid action query param." },
        { status: 400 }
      );
    }

    if (resultParam && resultParam !== "all" && !isProgramLogResult(resultParam)) {
      return NextResponse.json(
        { error: "Invalid result query param." },
        { status: 400 }
      );
    }

    const limit =
      Number.isInteger(limitParam) && limitParam >= 1
        ? Math.min(MAX_LIMIT, limitParam)
        : DEFAULT_LIMIT;

    const rows = await prisma.programLog.findMany({
      where: {
        ...(actionParam && actionParam !== "all" && isProgramAction(actionParam)
          ? { action: actionParam }
          : {}),
        ...(resultParam && resultParam !== "all" && isProgramLogResult(resultParam)
          ? { result: resultParam }
          : {}),
        ...(search
          ? {
              OR: [
                { keyMasked: { contains: search, mode: "insensitive" } },
                { hwid: { contains: search, mode: "insensitive" } },
                { appVersion: { contains: search, mode: "insensitive" } },
                { message: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      take: limit,
      select: {
        id: true,
        licenseKeyId: true,
        keyMasked: true,
        hwid: true,
        appVersion: true,
        action: true,
        result: true,
        message: true,
        durationMs: true,
        createdAt: true,
      },
    });

    const logs: ProgramLogDTO[] = rows.map((row) => ({
      id: row.id,
      licenseKeyId: row.licenseKeyId,
      keyMasked: row.keyMasked,
      hwid: row.hwid,
      appVersion: row.appVersion,
      action: row.action,
      result: row.result,
      message: row.message,
      durationMs: row.durationMs,
      createdAt: row.createdAt.toISOString(),
    }));

    return NextResponse.json({ logs });
  } catch {
    return NextResponse.json(
      { error: "โหลดประวัติการใช้งานโปรแกรมไม่สำเร็จ" },
      { status: 500 }
    );
  }
}
