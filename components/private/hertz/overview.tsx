"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  KeyRound,
  Monitor,
  Package,
  RotateCcw,
  ShieldAlert,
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
  PROGRAM_ACTION_META,
  PROGRAM_LOG_RESULT_META,
  PROGRAM_LOG_RESULTS,
  type ProgramLogDTO,
  type ProgramLogResult,
} from "@/lib/programLicense";
import { useHertzLogStore } from "@/stores/hertzLogStore";

const AUTO_REFRESH_MS = 60_000;

const RESULT_FILTER_OPTIONS: FilterOption[] = [
  { value: "all", label: "ทั้งหมด" },
  ...PROGRAM_LOG_RESULTS.map((value) => ({
    value,
    label: PROGRAM_LOG_RESULT_META[value].label,
  })),
];

const dateTimeFormatter = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function formatDateTimeTH(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return dateTimeFormatter.format(date);
}

function truncateHwid(hwid: string, start = 10, end = 6): string {
  if (hwid.length <= start + end + 1) return hwid;
  return `${hwid.slice(0, start)}…${hwid.slice(-end)}`;
}

export function HertzOverview() {
  const {
    overview,
    logs,
    loadingOverview,
    loadingLogs,
    overviewError,
    logsError,
    fetchOverview,
    fetchLogs,
  } = useHertzLogStore();

  const query = useTableQuery();
  const [dismissedOverviewError, setDismissedOverviewError] = useState<
    string | null
  >(null);

  const reloadLogs = useCallback(() => {
    const result =
      query.status === "all" ? "all" : (query.status as ProgramLogResult);
    return fetchLogs({
      search: query.debouncedSearch || undefined,
      result,
      limit: 150,
    });
  }, [fetchLogs, query.debouncedSearch, query.status]);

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
        label: "เครื่องออนไลน์",
        tooltip:
          "นับเครื่อง (HWID) ที่ส่ง heartbeat ภายใน 2 นาทีล่าสุด",
        value: overview ? <Count value={overview.onlineMachines} /> : "-",
        icon: Monitor,
        tone: "success",
        liveDot: true,
      },
      {
        label: "คีย์ใช้งานอยู่",
        value: overview ? <Count value={overview.activeKeys} /> : "-",
        icon: KeyRound,
        tone: "neutral",
      },
      {
        label: "คีย์ยังไม่ใช้",
        value: overview ? <Count value={overview.unusedKeys} /> : "-",
        icon: Package,
        tone: "neutral",
      },
      {
        label: "ถูกปฏิเสธ",
        value: overview ? <Count value={overview.failed24h} /> : "-",
        icon: ShieldAlert,
        tone: overview && overview.failed24h > 0 ? "danger" : "muted",
      },
      {
        label: "รีเซ็ต HWID",
        tooltip: "Program ติด Cooldown 24 ชม. · Admin รีเซ็ตได้ไม่จำกัด",
        value: overview ? <Count value={overview.resets24h} /> : "-",
        icon: RotateCcw,
        tone: "orange",
        valueClassName: "text-neutral-50",
      },
    ],
    [overview]
  );

  const columns = useMemo<TableColumn<ProgramLogDTO>[]>(
    () => [
      {
        key: "action_time",
        header: "การทำงาน / เวลา",
        cell: (row) => {
          const actionMeta = PROGRAM_ACTION_META[row.action];
          const isAdminReset =
            row.action === "RESET_HWID" && row.message === "admin-reset";
          return (
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-xs font-medium text-neutral-100">
                  {actionMeta.label}
                </span>
                {isAdminReset && (
                  <span className="rounded border border-orange-500/30 bg-orange-600/15 px-1.5 py-0.5 text-[10px] font-medium text-orange-400">
                    Admin
                  </span>
                )}
              </div>
              <p className="whitespace-nowrap text-[11px] tabular-nums text-neutral-500">
                {formatDateTimeTH(row.createdAt)}
              </p>
            </div>
          );
        },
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
          const meta = PROGRAM_LOG_RESULT_META[row.result];
          return <Badge variant={meta.variant}>{meta.label}</Badge>;
        },
      },
      {
        key: "version_latency",
        header: "เวอร์ชัน / เวลาตอบ",
        align: "right",
        cell: (row) => (
          <div className="space-y-0.5 text-right font-mono tabular-nums">
            <p className="text-xs text-neutral-300">{row.appVersion ?? "-"}</p>
            <p
              className={`text-[11px] ${
                row.durationMs >= 1000
                  ? "text-red-400"
                  : row.durationMs >= 500
                    ? "text-amber-400"
                    : "text-neutral-500"
              }`}
            >
              {row.durationMs} ms
            </p>
          </div>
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

      {/* Split grid: left summary (versions + failure chips), right 4-col log table */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-12">
        <section
          aria-label="สรุปโปรแกรม Hertz Auto Post"
          className="flex min-h-0 flex-col rounded-3xl border border-neutral-800 bg-neutral-950 lg:col-span-4"
        >
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-neutral-800 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2 text-xs font-medium text-neutral-200">
              <span className="truncate">เวอร์ชันที่ออนไลน์</span>
              {query.status !== "all" && (
                <Tooltip content="ล้างตัวกรองผลลัพธ์">
                  <button
                    type="button"
                    aria-label="ล้างตัวกรองผลลัพธ์"
                    onClick={() => query.setStatus("all")}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-orange-500/30 bg-orange-600/15 px-2 py-0.5 text-[10px] text-orange-400 transition-colors hover:bg-orange-600/25 focus-visible:outline-2 focus-visible:outline-neutral-300"
                  >
                    <span className="truncate">
                      {
                        PROGRAM_LOG_RESULT_META[
                          query.status as ProgramLogResult
                        ]?.label
                      }
                    </span>
                    <X className="size-2.5 shrink-0" aria-hidden="true" />
                  </button>
                </Tooltip>
              )}
            </div>

            <Link
              href="/private/keys-hertz"
              className="inline-flex shrink-0 items-center gap-1 text-[11px] text-neutral-400 transition-colors hover:text-neutral-100 focus-visible:outline-2 focus-visible:outline-neutral-300"
            >
              <span>จัดการคีย์</span>
              <ArrowUpRight className="size-3" aria-hidden="true" />
            </Link>
          </div>

          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-3">
            {loadingOverview && !overview ? (
              <div className="space-y-2" aria-busy="true">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <div
                    key={`hertz-ver-skel-${idx}`}
                    className="h-12 animate-pulse rounded-xl bg-neutral-900/70"
                  />
                ))}
              </div>
            ) : overview && overview.versions.length > 0 ? (
              <ul className="space-y-2">
                {overview.versions.map((item) => {
                  const pct =
                    overview.onlineMachines > 0
                      ? Math.round((item.count / overview.onlineMachines) * 100)
                      : 0;
                  return (
                    <li
                      key={item.version}
                      className="rounded-xl border border-neutral-800/70 bg-neutral-900/35 px-3 py-2.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-mono font-medium text-neutral-100">
                          {item.version}
                        </span>
                        <span className="shrink-0 tabular-nums text-emerald-400">
                          {item.count.toLocaleString("th-TH")} เครื่อง ({pct}%)
                        </span>
                      </div>
                      <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-neutral-800">
                        <div
                          className="h-full rounded-full bg-emerald-400/80 transition-[width]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <Empty
                icon={Monitor}
                title="ยังไม่มีเครื่องออนไลน์"
                description="ข้อมูลเวอร์ชันจะแสดงเมื่อโปรแกรมส่ง heartbeat"
                className="min-h-36 py-6"
              />
            )}

            {overview && overview.failureBreakdown.length > 0 && (
              <div className="space-y-2 border-t border-neutral-800/80 pt-3">
                <p className="px-1 text-[11px] font-medium text-neutral-400">
                  สาเหตุถูกปฏิเสธ (24 ชม.)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {overview.failureBreakdown.slice(0, 6).map((item) => {
                    const meta = PROGRAM_LOG_RESULT_META[item.result];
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

            {overview && (
              <div className="mt-auto grid grid-cols-2 gap-2 border-t border-neutral-800/80 pt-3 text-[11px] text-neutral-400 tabular-nums">
                <div className="rounded-xl border border-neutral-800/70 bg-neutral-900/35 px-3 py-2">
                  <p className="text-neutral-500">หมดอายุ</p>
                  <p className="mt-0.5 text-sm font-medium text-neutral-200">
                    {overview.expiredKeys.toLocaleString("th-TH")}
                  </p>
                </div>
                <div className="rounded-xl border border-neutral-800/70 bg-neutral-900/35 px-3 py-2">
                  <p className="text-neutral-500">ถูกแบน</p>
                  <p className="mt-0.5 text-sm font-medium text-red-400">
                    {overview.bannedKeys.toLocaleString("th-TH")}
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        <div className="flex min-h-96 flex-1 flex-col lg:col-span-8 lg:min-h-0">
          <DataTable<ProgramLogDTO>
            ariaLabel="ตารางประวัติการใช้งานโปรแกรม Hertz"
            mobileView="timeline"
            mobileDotClassName={(row) =>
              row.result === "OK"
                ? "bg-emerald-400"
                : row.result === "RESET_COOLDOWN"
                  ? "bg-amber-400"
                  : "bg-red-400"
            }
            data={logs}
            columns={columns}
            loading={loadingLogs && !overview}
            refreshing={loadingOverview || loadingLogs}
            error={logsError}
            emptyMessage="ยังไม่มีประวัติการใช้งานโปรแกรม"
            estimatedRowHeight={58}
            searchValue={query.search}
            onSearchChange={query.setSearch}
            searchPlaceholder="ค้นหาคีย์, HWID, เวอร์ชัน..."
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
          source="ภาพรวมโปรแกรม Hertz"
          message={overviewError}
        />
      )}
    </div>
  );
}

export default HertzOverview;
