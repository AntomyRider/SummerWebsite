"use client";

import { useEffect, useMemo, useState } from "react";
import { PieChart as PieChartIcon } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Count } from "@/components/animations/count";
import { Empty } from "@/components/ui/empty";
import {
  formatSatangTHB,
  satangToBahtNumber,
  type DashboardDonutMode,
  type DashboardDonutSlice,
} from "@/lib/dashboard";
import { formatCurrencyTH } from "@/lib/initial";

export type HomeDonutProps = {
  paymentSlices: DashboardDonutSlice[];
  categorySlices: DashboardDonutSlice[];
  mode: DashboardDonutMode;
  loading?: boolean;
  onModeChange: (mode: DashboardDonutMode) => void;
};

type DonutDatum = {
  key: string;
  label: string;
  value: number;
  amountSatang: string;
  count: number;
  percent: number;
  color: string;
};

type DonutTooltipProps = {
  active?: boolean;
  payload?: ReadonlyArray<{
    payload?: DonutDatum;
  }>;
};

function DonutTooltip({ active, payload }: DonutTooltipProps) {
  const item = payload?.[0]?.payload;
  if (!active || !item) return null;

  return (
    <div className="rounded-xl border border-neutral-800 bg-neutral-950/95 px-3 py-2 text-xs text-neutral-100">
      <div className="flex items-center gap-2">
        <span
          className="size-2 shrink-0 rounded-full"
          style={{ backgroundColor: item.color }}
          aria-hidden="true"
        />
        <span className="font-medium text-neutral-100">{item.label}</span>
      </div>
      <div className="mt-1 flex items-center justify-between gap-4 tabular-nums">
        <span className="text-neutral-400">{item.percent.toFixed(1)}%</span>
        <span className="font-medium text-neutral-100">
          {formatCurrencyTH(item.value)}
        </span>
      </div>
    </div>
  );
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return reduced;
}

export function HomeDonut({
  paymentSlices,
  categorySlices,
  mode,
  loading = false,
  onModeChange,
}: HomeDonutProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const slices = mode === "payment" ? paymentSlices : categorySlices;

  const data = useMemo<DonutDatum[]>(
    () =>
      slices.map((slice) => ({
        key: slice.key,
        label: slice.label,
        value: satangToBahtNumber(slice.amountSatang),
        amountSatang: slice.amountSatang,
        count: slice.count,
        percent: slice.percent,
        color: slice.color,
      })),
    [slices]
  );

  const totalSatang = useMemo(
    () =>
      slices.reduce((sum, s) => sum + BigInt(s.amountSatang), BigInt(0)),
    [slices]
  );

  const activeSlice = useMemo(
    () => data.find((d) => d.key === activeKey) ?? null,
    [data, activeKey]
  );

  return (
    <section
      aria-label="กราฟวงแหวนสัดส่วน"
      className="flex h-full flex-col overflow-hidden rounded-3xl border border-neutral-800 bg-neutral-950"
    >
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-neutral-800 px-3 py-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2 text-xs font-medium text-neutral-200">
          <span className="truncate">
            {mode === "payment" ? "สัดส่วนช่องทางเติมเงิน" : "สัดส่วนหมวดหมู่สินค้า"}
          </span>
        </div>

        <div
          role="group"
          aria-label="สลับข้อมูลสัดส่วน"
          className="inline-flex shrink-0 rounded-full border border-neutral-800 bg-neutral-900 p-0.5 text-[11px]"
        >
          {(
            [
              { value: "payment", label: "ช่องทางเติม" },
              { value: "category", label: "หมวดสินค้า" },
            ] as const
          ).map((opt) => {
            const active = mode === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setActiveKey(null);
                  onModeChange(opt.value);
                }}
                className={`cursor-pointer rounded-full px-2.5 py-1 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-neutral-300 ${
                  active
                    ? "bg-neutral-800 text-neutral-100"
                    : "text-neutral-400 hover:text-neutral-200"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-1 flex-col items-center gap-4 p-4 sm:flex-row sm:gap-5">
        {loading && slices.length === 0 ? (
          <div className="flex w-full flex-col items-center gap-4 sm:flex-row sm:gap-5" aria-busy="true">
            <div className="size-40 shrink-0 animate-pulse rounded-full bg-neutral-900/70" />
            <div className="w-full flex-1 space-y-2.5">
              <div className="h-4 animate-pulse rounded bg-neutral-900/70" />
              <div className="h-4 animate-pulse rounded bg-neutral-900/70" />
              <div className="h-4 animate-pulse rounded bg-neutral-900/70" />
            </div>
          </div>
        ) : data.length === 0 || totalSatang === BigInt(0) ? (
          <Empty
            icon={PieChartIcon}
            title="ยังไม่มีข้อมูลสำหรับคำนวณสัดส่วน"
            description="ข้อมูลจะแสดงเมื่อมียอดในหมวดนี้"
          />
        ) : (
          <>
            <div className="relative size-44 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    dataKey="value"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    innerRadius={54}
                    outerRadius={76}
                    paddingAngle={data.length > 1 ? 3 : 0}
                    stroke="#0a0a0a"
                    strokeWidth={2}
                    isAnimationActive={!reducedMotion}
                    onMouseEnter={(_, idx) => setActiveKey(data[idx]?.key ?? null)}
                    onMouseLeave={() => setActiveKey(null)}
                  >
                    {data.map((entry) => (
                      <Cell
                        key={entry.key}
                        fill={entry.color}
                        opacity={
                          activeKey && activeKey !== entry.key ? 0.35 : 1
                        }
                        className="cursor-pointer transition-opacity outline-none"
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<DonutTooltip />} />
                </PieChart>
              </ResponsiveContainer>

              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
                <span className="max-w-24 truncate text-[11px] text-neutral-400">
                  {activeSlice
                    ? activeSlice.label
                    : mode === "payment"
                      ? "เติมเงินรวม"
                      : "ยอดขายรวม"}
                </span>
                <span className="mt-0.5 text-sm font-semibold tabular-nums text-neutral-100">
                  {activeSlice ? (
                    `${activeSlice.percent.toFixed(1)}%`
                  ) : (
                    <Count
                      value={satangToBahtNumber(totalSatang)}
                      format={(n) =>
                        `฿${n.toLocaleString("th-TH", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}`
                      }
                      duration={550}
                    />
                  )}
                </span>
              </div>
            </div>

            <ul className="w-full min-w-0 flex-1 space-y-2.5 sm:w-auto">
              {data.map((entry) => {
                const isActive = activeKey === entry.key;
                return (
                  <li
                    key={entry.key}
                    onMouseEnter={() => setActiveKey(entry.key)}
                    onMouseLeave={() => setActiveKey(null)}
                    className={`flex items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-xs transition-colors ${
                      isActive ? "bg-neutral-900" : "hover:bg-neutral-900/60"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className="size-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: entry.color }}
                        aria-hidden="true"
                      />
                      <span className="truncate text-neutral-200">
                        {entry.label}
                      </span>
                    </span>
                    <div className="shrink-0 text-right tabular-nums">
                      <p className="font-medium text-neutral-100">
                        {entry.percent.toFixed(1)}%
                      </p>
                      <p className="text-[11px] text-neutral-500">
                        {formatSatangTHB(entry.amountSatang)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}

export default HomeDonut;
