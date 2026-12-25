"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { BarChart3, TrendingUp } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Empty } from "@/components/ui/empty";
import {
  satangToBahtNumber,
  type DashboardChartMode,
  type DashboardRange,
  type DashboardSeriesPoint,
} from "@/lib/dashboard";
import { formatCurrencyTH } from "@/lib/initial";

export type HomeGraphProps = {
  series: DashboardSeriesPoint[];
  range: DashboardRange;
  chartMode: DashboardChartMode;
  loading?: boolean;
  /** Prepared for future period-over-period comparison (dashed line / paired bar). */
  compare?: boolean;
  onRangeChange: (range: DashboardRange) => void;
  onChartModeChange: (mode: DashboardChartMode) => void;
};

type ChartDatum = {
  dateKey: string;
  label: string;
  sales: number;
  topup: number;
  orderCount: number;
  previousSales?: number;
  previousTopup?: number;
};

type CustomTooltipPayloadItem = {
  dataKey?: string | number;
  name?: string;
  value?: number;
  color?: string;
  payload?: ChartDatum;
};

type CustomTooltipProps = {
  active?: boolean;
  label?: string | number;
  payload?: ReadonlyArray<CustomTooltipPayloadItem>;
};

function formatCompactBaht(value: number): string {
  if (value >= 1_000_000) {
    const num = Number((value / 1_000_000).toFixed(1));
    return `${num}M`;
  }
  if (value >= 1_000) {
    const num = Number((value / 1_000).toFixed(1));
    return `${num}k`;
  }
  return String(Math.round(value));
}

type YAxisScale = {
  max: number;
  ticks: number[];
  width: number;
};

const NICE_MULTIPLIERS = [1, 2, 2.5, 5, 10] as const;

/**
 * Computes a clean, auto-scaled Y axis with headroom above the peak value
 * so lines/bars never clip or hug the ceiling (e.g. 10,500 -> 0..12.5k or 15k).
 */
function computeYAxisScale(maxValue: number): YAxisScale {
  if (!Number.isFinite(maxValue) || maxValue <= 0) {
    return { max: 100, ticks: [0, 25, 50, 75, 100], width: 44 };
  }

  const paddedMax = maxValue * 1.15;
  const baseExp = Math.floor(Math.log10(paddedMax / 4));

  let bestStep = Math.pow(10, Math.max(0, baseExp));
  let bestCount = 4;
  let bestTop = Infinity;

  for (let exp = baseExp - 1; exp <= baseExp + 1; exp++) {
    const mag = Math.pow(10, exp);
    for (const mult of NICE_MULTIPLIERS) {
      const step = mult * mag;
      if (step <= 0) continue;
      const count = Math.ceil(paddedMax / step);
      if (count < 3 || count > 5) continue;
      const top = count * step;
      if (top >= paddedMax && top < bestTop) {
        bestTop = top;
        bestStep = step;
        bestCount = count;
      }
    }
  }

  if (!Number.isFinite(bestTop)) {
    const fallbackExp = Math.floor(Math.log10(paddedMax));
    bestStep = Math.pow(10, fallbackExp) / 2;
    bestCount = Math.ceil(paddedMax / bestStep);
    bestTop = bestCount * bestStep;
  }

  const ticks = Array.from({ length: bestCount + 1 }, (_, i) =>
    Number((i * bestStep).toFixed(4))
  );
  const maxLabelLen = ticks.reduce(
    (max, tick) => Math.max(max, formatCompactBaht(tick).length),
    1
  );
  const width = Math.max(40, Math.min(76, maxLabelLen * 8 + 16));

  return { max: bestTop, ticks, width };
}

function GraphTooltip({ active, label, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const datum = payload[0]?.payload;
  return (
    <div className="min-w-44 rounded-xl border border-neutral-800 bg-neutral-950/95 px-3 py-2.5 text-xs text-neutral-100">
      <div className="mb-1.5 flex items-center justify-between gap-3 border-b border-neutral-800/80 pb-1.5">
        <span className="font-medium text-neutral-200">{datum?.label ?? label}</span>
        <span className="font-mono text-[11px] text-neutral-500">
          {datum?.dateKey}
        </span>
      </div>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div
            key={String(entry.dataKey)}
            className="flex items-center justify-between gap-4"
          >
            <span className="flex items-center gap-1.5 text-neutral-400">
              <span
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: entry.color ?? "#a3a3a3" }}
                aria-hidden="true"
              />
              {entry.name}
            </span>
            <span className="font-medium tabular-nums text-neutral-100">
              {formatCurrencyTH(entry.value ?? 0)}
            </span>
          </div>
        ))}
        {datum ? (
          <div className="flex items-center justify-between gap-4 border-t border-neutral-800/70 pt-1 text-[11px] text-neutral-500">
            <span>จำนวนออเดอร์</span>
            <span className="tabular-nums text-neutral-300">
              {datum.orderCount.toLocaleString("th-TH")} รายการ
            </span>
          </div>
        ) : null}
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

export function HomeGraph({
  series,
  range,
  chartMode,
  loading = false,
  compare = false,
  onRangeChange,
  onChartModeChange,
}: HomeGraphProps) {
  const gradId = useId().replace(/:/g, "");
  const reducedMotion = usePrefersReducedMotion();

  const data = useMemo<ChartDatum[]>(
    () =>
      series.map((point) => ({
        dateKey: point.dateKey,
        label: point.label,
        sales: satangToBahtNumber(point.salesSatang),
        topup: satangToBahtNumber(point.topupSatang),
        orderCount: point.orderCount,
        previousSales: point.previousSalesSatang
          ? satangToBahtNumber(point.previousSalesSatang)
          : undefined,
        previousTopup: point.previousTopupSatang
          ? satangToBahtNumber(point.previousTopupSatang)
          : undefined,
      })),
    [series]
  );

  const hasData = useMemo(
    () => data.some((d) => d.sales > 0 || d.topup > 0),
    [data]
  );

  const yAxisScale = useMemo<YAxisScale>(() => {
    let peak = 0;
    for (const d of data) {
      if (d.sales > peak) peak = d.sales;
      if (d.topup > peak) peak = d.topup;
      if (compare) {
        if (d.previousSales && d.previousSales > peak) peak = d.previousSales;
        if (d.previousTopup && d.previousTopup > peak) peak = d.previousTopup;
      }
    }
    return computeYAxisScale(peak);
  }, [data, compare]);

  const xInterval = range === "30d" ? 4 : 0;

  return (
    <section
      aria-label="กราฟแนวโน้มยอดขายและการเติมเงิน"
      className="flex h-full flex-col overflow-hidden rounded-3xl border border-neutral-800 bg-neutral-950"
    >
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-neutral-800 px-3 py-3 sm:gap-3 sm:px-4">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <div className="flex items-center gap-2 text-xs font-medium text-neutral-200">
            <span className="truncate">แนวโน้มยอดขายและการเติมเงิน</span>
          </div>

          <div className="flex items-center gap-3 text-[11px] text-neutral-400">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="size-2 rounded-full bg-emerald-400"
                aria-hidden="true"
              />
              เติมเงิน
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="size-2 rounded-full bg-orange-400"
                aria-hidden="true"
              />
              ยอดขาย
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <div
            role="group"
            aria-label="ชนิดกราฟ"
            className="inline-flex rounded-full border border-neutral-800 bg-neutral-900 p-0.5 text-[11px]"
          >
            <button
              type="button"
              aria-pressed={chartMode === "area"}
              onClick={() => onChartModeChange("area")}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-neutral-300 ${
                chartMode === "area"
                  ? "bg-neutral-800 text-neutral-100"
                  : "text-neutral-400 hover:text-neutral-200"
              }`}
            >
              <TrendingUp className="size-3" aria-hidden="true" />
              <span>เส้น</span>
            </button>
            <button
              type="button"
              aria-pressed={chartMode === "bar"}
              onClick={() => onChartModeChange("bar")}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-neutral-300 ${
                chartMode === "bar"
                  ? "bg-neutral-800 text-neutral-100"
                  : "text-neutral-400 hover:text-neutral-200"
              }`}
            >
              <BarChart3 className="size-3" aria-hidden="true" />
              <span>แท่ง</span>
            </button>
          </div>

          <div
            role="group"
            aria-label="ช่วงเวลากราฟ"
            className="inline-flex rounded-full border border-neutral-800 bg-neutral-900 p-0.5 text-[11px]"
          >
            {(
              [
                { value: "7d", label: "7 วัน" },
                { value: "30d", label: "30 วัน" },
              ] as const
            ).map((opt) => {
              const active = range === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onRangeChange(opt.value)}
                  className={`cursor-pointer rounded-full px-2.5 py-1 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-neutral-300 ${
                    active
                      ? "bg-orange-500/20 text-orange-400"
                      : "text-neutral-400 hover:text-neutral-200"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="h-[240px] w-full p-3 sm:h-[300px] sm:p-4">
        {loading && data.length === 0 ? (
          <div
            className="h-full w-full animate-pulse rounded-2xl bg-neutral-900/60"
            aria-busy="true"
          />
        ) : !hasData ? (
          <Empty
            icon={TrendingUp}
            title={`ยังไม่มียอดในช่วง ${range === "30d" ? "30" : "7"} วันที่เลือก`}
            description="ลองสลับช่วงเวลาหรือรอรายการใหม่"
          />
        ) : chartMode === "area" ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
              margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient
                  id={`topup-grad-${gradId}`}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="5%" stopColor="#34d399" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
                </linearGradient>
                <linearGradient
                  id={`sales-grad-${gradId}`}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="5%" stopColor="#fb923c" stopOpacity={0.32} />
                  <stop offset="95%" stopColor="#fb923c" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                stroke="#262626"
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                interval={xInterval}
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#737373", fontSize: 12 }}
                dy={8}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                domain={[0, yAxisScale.max]}
                ticks={yAxisScale.ticks}
                width={yAxisScale.width}
                allowDataOverflow={false}
                tick={{ fill: "#737373", fontSize: 12 }}
                tickFormatter={formatCompactBaht}
              />
              <Tooltip
                cursor={{ stroke: "#404040", strokeDasharray: "3 3" }}
                content={<GraphTooltip />}
              />
              <Area
                type="monotone"
                dataKey="topup"
                name="เติมเงิน"
                stroke="#34d399"
                strokeWidth={2}
                fill={`url(#topup-grad-${gradId})`}
                activeDot={{ r: 4, fill: "#34d399", stroke: "#0a0a0a", strokeWidth: 2 }}
                isAnimationActive={!reducedMotion}
              />
              <Area
                type="monotone"
                dataKey="sales"
                name="ยอดขาย"
                stroke="#fb923c"
                strokeWidth={2}
                fill={`url(#sales-grad-${gradId})`}
                activeDot={{ r: 4, fill: "#fb923c", stroke: "#0a0a0a", strokeWidth: 2 }}
                isAnimationActive={!reducedMotion}
              />
              {compare ? (
                <>
                  <Area
                    type="monotone"
                    dataKey="previousTopup"
                    name="เติมเงิน (ช่วงก่อน)"
                    stroke="#34d399"
                    strokeOpacity={0.45}
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                    fill="none"
                    isAnimationActive={false}
                  />
                  <Area
                    type="monotone"
                    dataKey="previousSales"
                    name="ยอดขาย (ช่วงก่อน)"
                    stroke="#fb923c"
                    strokeOpacity={0.45}
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                    fill="none"
                    isAnimationActive={false}
                  />
                </>
              ) : null}
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
              barGap={range === "30d" ? 1 : 4}
            >
              <CartesianGrid
                stroke="#262626"
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                interval={xInterval}
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#737373", fontSize: 12 }}
                dy={8}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                domain={[0, yAxisScale.max]}
                ticks={yAxisScale.ticks}
                width={yAxisScale.width}
                allowDataOverflow={false}
                tick={{ fill: "#737373", fontSize: 12 }}
                tickFormatter={formatCompactBaht}
              />
              <Tooltip
                cursor={{ fill: "#171717", opacity: 0.7 }}
                content={<GraphTooltip />}
              />
              {compare ? (
                <Bar
                  dataKey="previousSales"
                  name="ยอดขาย (ช่วงก่อน)"
                  fill="#fb923c"
                  fillOpacity={0.25}
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={false}
                />
              ) : null}
              <Bar
                dataKey="topup"
                name="เติมเงิน"
                fill="#34d399"
                radius={[5, 5, 0, 0]}
                maxBarSize={26}
                isAnimationActive={!reducedMotion}
              />
              <Bar
                dataKey="sales"
                name="ยอดขาย"
                fill="#fb923c"
                radius={[5, 5, 0, 0]}
                maxBarSize={26}
                isAnimationActive={!reducedMotion}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}

export default HomeGraph;
