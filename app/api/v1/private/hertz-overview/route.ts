import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { PROGRAM_ONLINE_WINDOW_MS } from "@/lib/programAuth";
import type { ProgramLogResult, ProgramOverviewDTO } from "@/lib/programLicense";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const nowMs = Date.now();
    const since24h = new Date(nowMs - 86_400_000);
    const onlineSince = new Date(nowMs - PROGRAM_ONLINE_WINDOW_MS);

    const [
      keyStatusRows,
      activeSessions,
      logActionRows,
      failureRows,
      failed24h,
    ] = await Promise.all([
      prisma.licenseKey.groupBy({
        by: ["status"],
        where: { type: "PROGRAM" },
        _count: { _all: true },
      }),
      prisma.programSession.findMany({
        where: { lastPingAt: { gte: onlineSince } },
        select: { hwid: true, appVersion: true },
      }),
      prisma.programLog.groupBy({
        by: ["action"],
        where: { createdAt: { gte: since24h } },
        _count: { _all: true },
      }),
      prisma.programLog.groupBy({
        by: ["result"],
        where: {
          result: { not: "OK" },
          createdAt: { gte: since24h },
        },
        _count: { _all: true },
      }),
      prisma.programLog.count({
        where: {
          result: { not: "OK" },
          createdAt: { gte: since24h },
        },
      }),
    ]);

    const statusCounts = new Map<string, number>();
    let totalKeys = 0;
    for (const row of keyStatusRows) {
      statusCounts.set(row.status, row._count._all);
      totalKeys += row._count._all;
    }

    const versionCounts = new Map<string, number>();
    for (const sess of activeSessions) {
      const key = sess.appVersion?.trim() || "ไม่ทราบเวอร์ชัน";
      versionCounts.set(key, (versionCounts.get(key) ?? 0) + 1);
    }

    const actionCounts = new Map<string, number>();
    for (const row of logActionRows) {
      actionCounts.set(row.action, row._count._all);
    }

    const overview: ProgramOverviewDTO = {
      onlineMachines: activeSessions.length,
      totalKeys,
      activeKeys: statusCounts.get("ACTIVE") ?? 0,
      unusedKeys: statusCounts.get("UNUSED") ?? 0,
      expiredKeys: statusCounts.get("EXPIRED") ?? 0,
      bannedKeys: statusCounts.get("BANNED") ?? 0,
      checks24h: actionCounts.get("STATUS") ?? 0,
      redeems24h: actionCounts.get("REDEEM") ?? 0,
      resets24h: actionCounts.get("RESET_HWID") ?? 0,
      failed24h,
      versions: Array.from(versionCounts.entries())
        .map(([version, count]) => ({ version, count }))
        .sort((a, b) => b.count - a.count),
      failureBreakdown: failureRows
        .map((r) => ({
          result: r.result as ProgramLogResult,
          count: r._count._all,
        }))
        .sort((a, b) => b.count - a.count),
    };

    return NextResponse.json({ overview });
  } catch {
    return NextResponse.json(
      { error: "โหลดข้อมูลภาพรวมโปรแกรมไม่สำเร็จ" },
      { status: 500 }
    );
  }
}
