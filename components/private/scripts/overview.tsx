"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  Cpu,
  KeyRound,
  ShieldAlert,
  Users,
  X,
} from "lucide-react";
import { Count } from "@/components/animations/count";
import { Badge } from "@/components/ui/badge";
import { Empty } from "@/components/ui/empty";
import { ErrorPopup } from "@/components/ui/errorPopup";
import type { FilterOption } from "@/components/ui/filter";
import { Stats, type StatCardProps } from "@/components/ui/stats";
import { DataTable, type TableColumn } from "@/components/ui/table";
import { Tooltip } from "@/components/ui/toolTips";
import { useTableQuery } from "@/lib/initial";
import {
  LOADER_LOG_RESULT_META,
  LOADER_LOG_RESULTS,
  type LoaderLogDTO,
  type LoaderLogResult,
} from "@/lib/loader";
import { formatBytes } from "@/lib/script";
import { useLoaderLogStore } from "@/stores/loaderLogStore";

const AUTO_REFRESH_MS = 60_000;

const RESULT_FILTER_OPTIONS: FilterOption[] = [
  { value: "all", label: "ทั้งหมด" },
  ...LOADER_LOG_RESULTS.map((value) => ({
    value,
    label: LOADER_LOG_RESULT_META[value].label,
  })),
];

const dateTimeFormatter = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const shortDateTimeFormatter = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

function formatDateTimeTH(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return dateTimeFormatter.format(date);
}

function formatShortDateTimeTH(iso: string | null): string {
  if (!iso) return "ยังไม่ sync";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "ยังไม่ sync";
  return `sync ${shortDateTimeFormatter.format(date)}`;
}

function truncateHwid(hwid: string, start = 10, end = 6): string {
  if (hwid.length <= start + end + 1) return hwid;
  return `${hwid.slice(0, start)}…${hwid.slice(-end)}`;
}

export function ScriptsOverview() {
  const {
    overview,
    logs,
    loadingOverview,
    loadingLogs,
    overviewError,
    logsError,
    fetchOverview,
    fetchLogs,
  } = useLoaderLogStore();

  const query = useTableQuery();
  const [selectedScriptId, setSelectedScriptId] = useState<string | null>(null);
  const [dismissedOverviewError, setDismissedOverviewError] = useState<
    string | null
  >(null);

  const selectedScript = useMemo(
    () => overview?.scripts.find((s) => s.id === selectedScriptId) ?? null,
    [overview, selectedScriptId]
  );

  const reloadLogs = useCallback(() => {
    const result =
      query.status === "all" ? "all" : (query.status as LoaderLogResult);
    return fetchLogs({
      search: query.debouncedSearch || undefined,
      result,
      scriptId: selectedScriptId ?? undefined,
      limit: 150,
    });
  }, [fetchLogs, query.debouncedSearch, query.status, selectedScriptId]);

  const reloadAll = useCallback(() => {
    setDismissedOverviewError(null);
    void fetchOverview();
    void reloadLogs();
  }, [fetchOverview, reloadLogs]);

  useEffect(() => {
    void fetchOverview();
  }, [fetchOverview]);

  useEffect(() => {
    void reloadLogs();
  }, [reloadLogs]);

  // Auto-refresh every 60s while the tab is visible
  useEffect(() => {
    const tick = () => {
      if (document.hidden) return;
      void fetchOverview();
      void reloadLogs();
    };
    const timer = window.setInterval(tick, AUTO_REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [fetchOverview, reloadLogs]);

  const kpis = useMemo<StatCardProps[]>(
    () => [
      {
        label: "บัญชีที่ออนไลน์ทั้งหมด",
        tooltip:
          "นับ Roblox UserId ไม่ซ้ำที่ส่ง heartbeat ภายใน 2 นาทีล่าสุด (สคริปต์ส่งทุก 60 วิ)",
        value: overview ? <Count value={overview.onlineAccounts} /> : "-",
        icon: Users,
        tone: "success",
        liveDot: true,
      },
      {
        label: "โหลดทั้งหมด",
        value: overview ? <Count value={overview.totalLoads} /> : "-",
        icon: Activity,
        tone: "neutral",
      },
      {
        label: "โหลดสำเร็จ",
        value: overview ? <Count value={overview.loads24h} /> : "-",
        icon: CheckCircle2,
        tone: "success",
        valueClassName: "text-neutral-50",
      },
      {
        label: "ถูกปฏิเสธ",
        value: overview ? <Count value={overview.failed24h} /> : "-",
        icon: ShieldAlert,
        tone: overview && overview.failed24h > 0 ? "danger" : "muted",
      },
      {
        label: "คีย์สคริปต์ที่ใช้งาน",
        value: overview ? <Count value={overview.activeScriptKeys} /> : "-",
        icon: KeyRound,
        tone: "orange",
        valueClassName: "text-neutral-50",
      },
    ],
    [overview]
  );

  const columns = useMemo<TableColumn<LoaderLogDTO>[]>(
    () => [
      {
        key: "script_time",
        header: "สคริปต์ / เวลา",
        cell: (row) => (
          <div className="min-w-0 max-w-52 space-y-0.5">
            <Tooltip
              content={row.scriptSlug}
              focusable
              contentClassName="font-mono"
            >
              <p className="truncate text-xs font-medium text-neutral-100">
                {row.scriptName ?? row.scriptSlug}
              </p>
            </Tooltip>
            <p className="truncate whitespace-nowrap text-[11px] tabular-nums text-neutral-500">
              {formatDateTimeTH(row.createdAt)}
            </p>
          </div>
        ),
      },
      {
        key: "key_hwid",
        header: "คีย์ / HWID",
        cell: (row) => (
          <div className="min-w-0 max-w-36 space-y-0.5 font-mono">
            <p className="truncate text-xs text-neutral-200">
              {row.keyMasked ?? "-"}
            </p>
            {row.hwid ? (
              <Tooltip
                content={row.hwid}
                focusable
                contentClassName="max-w-xs break-all font-mono"
              >
                <p className="truncate text-[11px] text-neutral-500">
                  {truncateHwid(row.hwid)}
                </p>
              </Tooltip>
            ) : (
              <p className="text-[11px] text-neutral-600">-</p>
            )}
          </div>
        ),
      },
      {
        key: "result",
        header: "ผลลัพธ์",
        cell: (row) => {
          const meta = LOADER_LOG_RESULT_META[row.result];
          return <Badge variant={meta.variant}>{meta.label}</Badge>;
        },
      },
      {
        key: "durationMs",
        header: "เวลาตอบ",
        align: "right",
        cell: (row) => (
          <span
            className={`whitespace-nowrap font-mono text-xs tabular-nums ${
              row.durationMs >= 1000
                ? "text-red-400"
                : row.durationMs >= 500
                  ? "text-amber-400"
                  : "text-neutral-400"
            }`}
          >
            {row.durationMs} ms
          </span>
        ),
      },
    ],
    []
  );

  const showOverviewError =
    Boolean(overviewError) && dismissedOverviewError !== overviewError;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      {/* KPI cards */}
      <Stats items={kpis} columns={5} />

      {/* Main split grid: per-script summary + 4-column log table */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-12">
        {/* Left: Per-script summary */}
        <section
          aria-label="สรุปตามสคริปต์"
          className="flex min-h-0 max-h-96 flex-col rounded-3xl border border-neutral-800 bg-neutral-950 lg:col-span-4 lg:max-h-none"
        >
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-neutral-800 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2 text-xs font-medium text-neutral-200">
              <span className="truncate">สรุปตามสคริปต์ (24 ชม.)</span>
              {selectedScript && (
                <Tooltip content="ล้างตัวกรองสคริปต์">
                  <button
                    type="button"
                    aria-label="ล้างตัวกรองสคริปต์"
                    onClick={() => setSelectedScriptId(null)}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-orange-500/30 bg-orange-600/15 px-2 py-0.5 text-[10px] text-orange-400 transition-colors hover:bg-orange-600/25 focus-visible:outline-2 focus-visible:outline-neutral-300"
                  >
                    <span className="max-w-20 truncate">
                      {selectedScript.name}
                    </span>
                    <X className="size-2.5 shrink-0" aria-hidden="true" />
                  </button>
                </Tooltip>
              )}
              {query.status !== "all" && (
                <Tooltip content="ล้างตัวกรองผลลัพธ์">
                  <button
                    type="button"
                    aria-label="ล้างตัวกรองผลลัพธ์"
                    onClick={() => query.setStatus("all")}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-orange-500/30 bg-orange-600/15 px-2 py-0.5 text-[10px] text-orange-400 transition-colors hover:bg-orange-600/25 focus-visible:outline-2 focus-visible:outline-neutral-300"
                  >
                    <span className="max-w-20 truncate">
                      {
                        LOADER_LOG_RESULT_META[query.status as LoaderLogResult]
                          ?.label
                      }
                    </span>
                    <X className="size-2.5 shrink-0" aria-hidden="true" />
                  </button>
                </Tooltip>
              )}
            </div>
            <Link
              href="/private/scripts"
              className="inline-flex shrink-0 items-center gap-1 text-[11px] text-neutral-400 transition-colors hover:text-neutral-100 focus-visible:outline-2 focus-visible:outline-neutral-300"
            >
              <span>จัดการ</span>
              <ArrowUpRight className="size-3" />
            </Link>
          </div>

          <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
            {loadingOverview && !overview ? (
              <div className="space-y-2" aria-busy="true">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={`script-skel-${idx}`}
                    className="h-14 animate-pulse rounded-xl bg-neutral-900/70"
                  />
                ))}
              </div>
            ) : overview && overview.scripts.length > 0 ? (
              <div className="space-y-2">
                {overview.scripts.map((s) => {
                  const isSelected = selectedScriptId === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() =>
                        setSelectedScriptId((prev) =>
                          prev === s.id ? null : s.id
                        )
                      }
                      className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300 ${
                        isSelected
                          ? "border-orange-500/40 bg-orange-600/10"
                          : "border-neutral-800/70 bg-neutral-900/35 hover:border-neutral-700/80 hover:bg-neutral-900/70"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`size-1.5 shrink-0 rounded-full ${
                              s.isActive ? "bg-emerald-400" : "bg-neutral-600"
                            }`}
                          />
                          <p className="truncate text-xs font-medium text-neutral-100">
                            {s.name}
                          </p>
                        </div>
                        <p className="mt-0.5 truncate font-mono text-[11px] text-neutral-500">
                          v{s.version} · {formatBytes(s.gzipSize)}
                        </p>
                        <p className="mt-0.5 truncate text-[10px] tabular-nums text-neutral-500">
                          {formatShortDateTimeTH(s.lastSyncedAt)}
                        </p>
                      </div>
                      <div className="shrink-0 text-right tabular-nums">
                        <p className="text-xs font-semibold text-emerald-400">
                          ออนไลน์ {s.onlineCount.toLocaleString("th-TH")}
                        </p>
                        <p className="text-[10px] text-neutral-500">
                          24 ชม. {s.loads24h} · รวม {s.loadCount}
                          {s.failed24h > 0 ? (
                            <span className="text-red-400">
                              {" "}
                              · พลาด {s.failed24h}
                            </span>
                          ) : null}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <Empty
                icon={Cpu}
                title="ยังไม่มีสคริปต์ในระบบ"
                description="เพิ่มสคริปต์เพื่อดูสถิติการโหลดและผู้ใช้งานออนไลน์"
              />
            )}

            {overview && overview.failureBreakdown.length > 0 && (
              <div className="mt-auto space-y-2 border-t border-neutral-800/80 pt-3">
                <p className="px-1 text-[11px] font-medium text-neutral-400">
                  สาเหตุถูกปฏิเสธ (24 ชม.)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {overview.failureBreakdown.slice(0, 6).map((item) => {
                    const meta = LOADER_LOG_RESULT_META[item.result];
                    const active = query.status === item.result;
                    return (
                      <button
                        key={item.result}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          query.setStatus(active ? "all" : item.result)
                        }
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-neutral-300 ${
                          active
                            ? "border-orange-500/40 bg-orange-600/15 text-orange-300"
                            : "border-neutral-800 bg-neutral-900/60 text-neutral-300 hover:border-neutral-700 hover:text-neutral-100"
                        }`}
                      >
                        <span>{meta.label}</span>
                        <span className="font-mono text-neutral-400">
                          {item.count.toLocaleString("th-TH")}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Right: Loader logs table (4 merged columns) */}
        <div className="flex min-h-96 flex-1 flex-col lg:col-span-8 lg:min-h-0">
          <DataTable<LoaderLogDTO>
            ariaLabel="ตารางประวัติการโหลดสคริปต์"
            mobileView="timeline"
            mobileDotClassName={(row) =>
              row.result === "OK" ? "bg-emerald-400" : "bg-red-400"
            }
            data={logs}
            columns={columns}
            loading={loadingLogs && !overview}
            refreshing={loadingOverview || loadingLogs}
            error={logsError}
            emptyMessage={
              selectedScript
                ? `ยังไม่มีประวัติการโหลดสำหรับ ${selectedScript.name}`
                : "ยังไม่มีประวัติการโหลดสคริปต์"
            }
            estimatedRowHeight={58}
            searchValue={query.search}
            onSearchChange={query.setSearch}
            searchPlaceholder="ค้นหาสคริปต์, คีย์, HWID..."
            filterOptions={RESULT_FILTER_OPTIONS}
            filterValue={query.status}
            onFilterChange={query.setStatus}
            filterLabel="ผลลัพธ์"
            onRefresh={reloadAll}
          />
        </div>
      </div>

      {overviewError && (
        <ErrorPopup
          open={showOverviewError}
          onClose={() => setDismissedOverviewError(overviewError)}
          onRetry={reloadAll}
          retrying={loadingOverview}
          source="ภาพรวมสคริปต์"
          message={overviewError}
        />
      )}
    </div>
  );
}

export default ScriptsOverview;
