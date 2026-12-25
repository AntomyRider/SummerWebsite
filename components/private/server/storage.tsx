"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  Database,
  FileCode2,
  HardDrive,
  PieChart,
  RefreshCw,
} from "lucide-react";
import { Count } from "@/components/animations/count";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { ErrorPopup } from "@/components/ui/errorPopup";
import { Stats, type StatCardProps } from "@/components/ui/stats";
import { DataTable, type TableColumn } from "@/components/ui/table";
import { getErrorMessage } from "@/lib/initial";
import {
  formatStorageBytes,
  type DbTableSizeDTO,
  type ServerStorageDTO,
} from "@/lib/serverStorage";

type TableRowWithId = DbTableSizeDTO & { id: string; sharePercent: number };

const DATE_TIME_FORMATTER = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

function formatCheckedAtTH(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return DATE_TIME_FORMATTER.format(date);
}

function getUsageTone(percent: number): "success" | "warning" | "danger" {
  if (percent >= 90) return "danger";
  if (percent >= 75) return "warning";
  return "success";
}

function getUsageBarColor(percent: number): string {
  if (percent >= 90) return "bg-red-400";
  if (percent >= 75) return "bg-amber-400";
  return "bg-emerald-400";
}

export function ServerStorageOverview() {
  const [storage, setStorage] = useState<ServerStorageDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dismissedError, setDismissedError] = useState<string | null>(null);

  const loadStorage = useCallback(async () => {
    setRefreshing(true);
    setError(null);

    try {
      const res = await axios.get<{ storage: ServerStorageDTO }>(
        "/api/v1/private/server-storage"
      );
      setStorage(res.data.storage);
    } catch (err) {
      setError(getErrorMessage(err, "โหลดข้อมูลพื้นที่จัดเก็บไม่สำเร็จ"));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    const fetchInitial = async () => {
      try {
        const res = await axios.get<{ storage: ServerStorageDTO }>(
          "/api/v1/private/server-storage",
          { signal: controller.signal }
        );
        setStorage(res.data.storage);
        setError(null);
      } catch (err) {
        if (axios.isCancel(err) || controller.signal.aborted) return;
        setError(getErrorMessage(err, "โหลดข้อมูลพื้นที่จัดเก็บไม่สำเร็จ"));
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void fetchInitial();
    return () => controller.abort();
  }, []);

  const disk = storage?.disk ?? null;
  const dbTotalBytes = storage?.database.totalBytes ?? 0;

  const kpis = useMemo<StatCardProps[]>(() => {
    const diskPercent = disk?.usedPercent ?? 0;
    return [
      {
        label: disk ? `ดิสก์ที่ใช้ไป (${disk.path})` : "ดิสก์ที่ใช้ไป",
        value: disk ? (
          <Count value={disk.usedBytes} format={formatStorageBytes} />
        ) : (
          "-"
        ),
        tooltip: disk
          ? `ใช้ไป ${disk.usedPercent}% จากทั้งหมด ${formatStorageBytes(disk.totalBytes)}`
          : undefined,
        icon: HardDrive,
        tone: disk ? getUsageTone(diskPercent) : "muted",
      },
      {
        label: "ดิสก์คงเหลือ",
        value: disk ? (
          <Count value={disk.freeBytes} format={formatStorageBytes} />
        ) : (
          "-"
        ),
        icon: PieChart,
        tone: "neutral",
      },
      {
        label: "ฐานข้อมูล PostgreSQL",
        value: storage ? (
          <Count value={dbTotalBytes} format={formatStorageBytes} />
        ) : (
          "-"
        ),
        icon: Database,
        tone: "orange",
        valueClassName: "text-neutral-50",
      },
      {
        label: "แคชสคริปต์ (Gzip)",
        value: storage ? (
          <Count value={storage.scripts.gzipBytes} format={formatStorageBytes} />
        ) : (
          "-"
        ),
        tooltip: storage
          ? `ต้นฉบับ ${formatStorageBytes(storage.scripts.rawBytes)} · ลดลง ${storage.scripts.savedPercent}% (${storage.scripts.syncedCount}/${storage.scripts.scriptCount} สคริปต์)`
          : undefined,
        icon: FileCode2,
        tone: "neutral",
      },
    ];
  }, [dbTotalBytes, disk, storage]);

  const tableRows = useMemo<TableRowWithId[]>(() => {
    if (!storage) return [];
    const total = storage.database.tables.reduce(
      (sum, t) => sum + t.totalBytes,
      0
    );
    return storage.database.tables.map((t) => ({
      ...t,
      id: t.tableName,
      sharePercent:
        total > 0 ? Math.round((t.totalBytes / total) * 1000) / 10 : 0,
    }));
  }, [storage]);

  const columns = useMemo<TableColumn<TableRowWithId>[]>(
    () => [
      {
        key: "tableName",
        header: "ตาราง",
        cell: (row) => (
          <div className="min-w-0 space-y-0.5">
            <p className="truncate font-mono text-xs font-medium text-neutral-100">
              {row.tableName}
            </p>
            <p className="text-[11px] tabular-nums text-neutral-500">
              ~{row.rowCount.toLocaleString("th-TH")} แถว
            </p>
          </div>
        ),
      },
      {
        key: "breakdown",
        header: "ข้อมูล / Index",
        cell: (row) => (
          <div className="space-y-0.5 font-mono text-[11px] tabular-nums">
            <p className="text-neutral-300">
              {formatStorageBytes(row.tableBytes)}
            </p>
            <p className="text-neutral-500">
              idx {formatStorageBytes(row.indexBytes)}
            </p>
          </div>
        ),
      },
      {
        key: "share",
        header: "สัดส่วน",
        cell: (row) => (
          <div className="min-w-28 space-y-1">
            <span className="font-mono text-[11px] tabular-nums text-neutral-400">
              {row.sharePercent.toFixed(1)}%
            </span>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-800">
              <div
                className="h-full rounded-full bg-orange-400/85 transition-[width]"
                style={{ width: `${Math.min(100, row.sharePercent)}%` }}
              />
            </div>
          </div>
        ),
      },
      {
        key: "totalBytes",
        header: "ขนาดรวม",
        align: "right",
        cell: (row) => (
          <span className="whitespace-nowrap font-mono text-xs font-medium tabular-nums text-neutral-100">
            {formatStorageBytes(row.totalBytes)}
          </span>
        ),
      },
    ],
    []
  );

  const showErrorPopup = Boolean(error) && dismissedError !== error;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      {/* KPI cards */}
      <Stats items={kpis} columns={4} />

      {/* Split grid: left disk & cache bars, right DB table sizes */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-12">
        <section
          aria-label="สรุปพื้นที่ดิสก์และแคช"
          className="flex min-h-0 flex-col rounded-3xl border border-neutral-800 bg-neutral-950 lg:col-span-5"
        >
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-neutral-800 px-4 py-3">
            <h2 className="truncate text-xs font-medium text-neutral-200">
              พื้นที่จัดเก็บเซิร์ฟเวอร์
            </h2>
            <Button
              variant="outline"
              size="sm"
              disabled={loading || refreshing}
              onClick={() => void loadStorage()}
            >
              <RefreshCw
                className={`size-3.5 shrink-0 ${
                  loading || refreshing ? "animate-spin" : ""
                }`}
                aria-hidden="true"
              />
              <span>รีเฟรช</span>
            </Button>
          </div>

          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
            {loading && !storage ? (
              <div className="space-y-3" aria-busy="true">
                <div className="h-24 animate-pulse rounded-2xl bg-neutral-900/70" />
                <div className="h-20 animate-pulse rounded-2xl bg-neutral-900/70" />
              </div>
            ) : (
              <>
                {disk ? (
                  <div className="space-y-3 rounded-2xl border border-neutral-800/80 bg-neutral-900/40 p-4">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-neutral-200">
                        ดิสก์ ({disk.path})
                      </span>
                      <span className="font-mono tabular-nums text-neutral-300">
                        <Count value={disk.usedPercent} decimals={1} suffix="%" />
                      </span>
                    </div>

                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-neutral-800">
                      <div
                        className={`h-full rounded-full transition-[width] ${getUsageBarColor(
                          disk.usedPercent
                        )}`}
                        style={{ width: `${disk.usedPercent}%` }}
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-2 pt-1 text-[11px] tabular-nums sm:grid-cols-3">
                      <div>
                        <p className="text-neutral-500">ใช้ไป</p>
                        <p className="mt-0.5 font-mono font-medium text-neutral-200">
                          {formatStorageBytes(disk.usedBytes)}
                        </p>
                      </div>
                      <div>
                        <p className="text-neutral-500">ว่าง</p>
                        <p className="mt-0.5 font-mono font-medium text-emerald-400">
                          {formatStorageBytes(disk.freeBytes)}
                        </p>
                      </div>
                      <div>
                        <p className="text-neutral-500">ทั้งหมด</p>
                        <p className="mt-0.5 font-mono font-medium text-neutral-200">
                          {formatStorageBytes(disk.totalBytes)}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <Empty
                    icon={HardDrive}
                    title="ไม่สามารถอ่านพื้นที่ดิสก์ได้"
                    description="สภาพแวดล้อมนี้ไม่รองรับการอ่านข้อมูล statfs"
                    className="min-h-32 py-6"
                  />
                )}

                {storage && (
                  <div className="space-y-3 rounded-2xl border border-neutral-800/80 bg-neutral-900/40 p-4">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-neutral-200">
                        แคชสคริปต์ (Gzip Level 9)
                      </span>
                      <span className="font-mono tabular-nums text-emerald-400">
                        ประหยัด {storage.scripts.savedPercent}%
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] tabular-nums">
                      <div className="rounded-xl border border-neutral-800/70 bg-neutral-950/60 px-3 py-2">
                        <p className="text-neutral-500">ไฟล์ต้นฉบับ</p>
                        <p className="mt-0.5 font-mono font-medium text-neutral-200">
                          {formatStorageBytes(storage.scripts.rawBytes)}
                        </p>
                      </div>
                      <div className="rounded-xl border border-neutral-800/70 bg-neutral-950/60 px-3 py-2">
                        <p className="text-neutral-500">หลังบีบอัด (เก็บใน DB)</p>
                        <p className="mt-0.5 font-mono font-medium text-emerald-400">
                          {formatStorageBytes(storage.scripts.gzipBytes)}
                        </p>
                      </div>
                    </div>

                    <p className="text-[11px] tabular-nums text-neutral-500">
                      Sync แล้ว {storage.scripts.syncedCount} /{" "}
                      {storage.scripts.scriptCount} สคริปต์
                    </p>
                  </div>
                )}

                {storage && (
                  <p className="mt-auto px-1 text-[11px] tabular-nums text-neutral-500">
                    อัปเดตล่าสุด: {formatCheckedAtTH(storage.checkedAt)}
                  </p>
                )}
              </>
            )}
          </div>
        </section>

        <div className="flex min-h-96 flex-1 flex-col lg:col-span-7 lg:min-h-0">
          <DataTable<TableRowWithId>
            ariaLabel="ตารางขนาดตารางในฐานข้อมูล PostgreSQL"
            data={tableRows}
            columns={columns}
            loading={loading && !storage}
            refreshing={refreshing}
            error={null}
            emptyMessage="ไม่พบข้อมูลตารางในฐานข้อมูล"
            estimatedRowHeight={56}
            onRefresh={() => void loadStorage()}
          />
        </div>
      </div>

      {error && (
        <ErrorPopup
          open={showErrorPopup}
          onClose={() => setDismissedError(error)}
          onRetry={() => {
            setDismissedError(null);
            void loadStorage();
          }}
          retrying={loading || refreshing}
          source="พื้นที่จัดเก็บเซิร์ฟเวอร์"
          message={error}
        />
      )}
    </div>
  );
}

export default ServerStorageOverview;
