import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import type { LoaderLogResult, LoaderOverviewDTO } from "@/lib/loader";
import { prisma } from "@/lib/prisma";
import { ONLINE_WINDOW_MS } from "@/lib/scriptSession";

export async function GET() {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const nowMs = Date.now();
    const since24h = new Date(nowMs - 86_400_000);
    const onlineSince = new Date(nowMs - ONLINE_WINDOW_MS);

    const [
      scripts,
      activeScriptKeys,
      loads24h,
      failed24h,
      uniqueHwidRows,
      scriptAggRows,
      failureRows,
      activeSessionRows,
    ] = await Promise.all([
      prisma.script.findMany({
        orderBy: [{ loadCount: "desc" }, { createdAt: "desc" }],
        select: {
          id: true,
          slug: true,
          name: true,
          version: true,
          isActive: true,
          loadCount: true,
          rawSize: true,
          gzipSize: true,
          lastSyncedAt: true,
        },
      }),
      prisma.licenseKey.count({
        where: {
          type: "SCRIPT",
          status: "ACTIVE",
        },
      }),
      prisma.loaderLog.count({
        where: {
          result: "OK",
          createdAt: { gte: since24h },
        },
      }),
      prisma.loaderLog.count({
        where: {
          result: { not: "OK" },
          createdAt: { gte: since24h },
        },
      }),
      prisma.loaderLog.findMany({
        where: {
          result: "OK",
          hwid: { not: null },
          createdAt: { gte: since24h },
        },
        distinct: ["hwid"],
        select: { hwid: true },
      }),
      prisma.loaderLog.groupBy({
        by: ["scriptId", "result"],
        where: {
          scriptId: { not: null },
          createdAt: { gte: since24h },
        },
        _count: { _all: true },
      }),
      prisma.loaderLog.groupBy({
        by: ["result"],
        where: {
          result: { not: "OK" },
          createdAt: { gte: since24h },
        },
        _count: { _all: true },
      }),
      prisma.scriptSession.findMany({
        where: { lastPingAt: { gte: onlineSince } },
        select: { scriptId: true, robloxUserId: true },
      }),
    ]);

    const onlineAllUsers = new Set<string>();
    const onlineByScript = new Map<string, Set<string>>();
    for (const row of activeSessionRows) {
      onlineAllUsers.add(row.robloxUserId);
      let set = onlineByScript.get(row.scriptId);
      if (!set) {
        set = new Set<string>();
        onlineByScript.set(row.scriptId, set);
      }
      set.add(row.robloxUserId);
    }

    const perScript = new Map<string, { ok: number; failed: number }>();
    for (const row of scriptAggRows) {
      if (!row.scriptId) continue;
      const cur = perScript.get(row.scriptId) ?? { ok: 0, failed: 0 };
      if (row.result === "OK") cur.ok += row._count._all;
      else cur.failed += row._count._all;
      perScript.set(row.scriptId, cur);
    }

    const overview: LoaderOverviewDTO = {
      totalScripts: scripts.length,
      activeScripts: scripts.filter((s) => s.isActive).length,
      totalLoads: scripts.reduce((sum, s) => sum + s.loadCount, 0),
      loads24h,
      failed24h,
      uniqueHwids24h: uniqueHwidRows.length,
      activeScriptKeys,
      onlineAccounts: onlineAllUsers.size,
      scripts: scripts.map((s) => {
        const stats = perScript.get(s.id) ?? { ok: 0, failed: 0 };
        return {
          id: s.id,
          slug: s.slug,
          name: s.name,
          version: s.version,
          isActive: s.isActive,
          loadCount: s.loadCount,
          loads24h: stats.ok,
          failed24h: stats.failed,
          onlineCount: onlineByScript.get(s.id)?.size ?? 0,
          rawSize: s.rawSize,
          gzipSize: s.gzipSize,
          lastSyncedAt: s.lastSyncedAt ? s.lastSyncedAt.toISOString() : null,
        };
      }),
      failureBreakdown: failureRows
        .map((r) => ({
          result: r.result as LoaderLogResult,
          count: r._count._all,
        }))
        .sort((a, b) => b.count - a.count),
    };

    return NextResponse.json({ overview });
  } catch {
    return NextResponse.json(
      { error: "Failed to load script loader overview." },
      { status: 500 }
    );
  }
}
