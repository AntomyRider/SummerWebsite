"use client";

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Toggletip } from "./toolTips";

export type StatTone =
  | "neutral"
  | "muted"
  | "success"
  | "warning"
  | "danger"
  | "orange";

export type StatCardProps = {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  tooltip?: ReactNode;
  liveDot?: boolean;
  tone?: StatTone;
  iconClassName?: string;
  valueClassName?: string;
  className?: string;
};

const TONE_CLASSES: Record<StatTone, { icon: string; value: string; dot: string }> = {
  neutral: {
    icon: "text-neutral-300",
    value: "text-neutral-50",
    dot: "bg-neutral-400",
  },
  muted: {
    icon: "text-neutral-500",
    value: "text-neutral-300",
    dot: "bg-neutral-500",
  },
  success: {
    icon: "text-emerald-400",
    value: "text-emerald-400",
    dot: "bg-emerald-400",
  },
  warning: {
    icon: "text-amber-400",
    value: "text-amber-400",
    dot: "bg-amber-400",
  },
  danger: {
    icon: "text-red-400",
    value: "text-red-400",
    dot: "bg-red-400",
  },
  orange: {
    icon: "text-orange-400",
    value: "text-orange-400",
    dot: "bg-orange-400",
  },
};

const GRID_COLUMNS: Record<2 | 3 | 4 | 5, string> = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4",
  5: "sm:grid-cols-2 lg:grid-cols-5",
};

export function StatCard({
  label,
  value,
  icon: Icon,
  tooltip,
  liveDot = false,
  tone = "neutral",
  iconClassName,
  valueClassName,
  className = "",
}: StatCardProps) {
  const styles = TONE_CLASSES[tone];

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-neutral-800/80 bg-neutral-950 p-3 transition-colors hover:border-neutral-700/80 sm:p-4 ${className}`}
    >
      <div className="relative z-10 min-w-0">
        <div className="flex items-center gap-1.5">
          {liveDot && (
            <span className="relative flex size-2 shrink-0" aria-hidden="true">
              <span
                className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${styles.dot}`}
              />
              <span
                className={`relative inline-flex size-2 rounded-full ${styles.dot}`}
              />
            </span>
          )}
          <p className="truncate text-xs text-neutral-400">{label}</p>
          {tooltip && (
            <Toggletip ariaLabel={`คำอธิบาย ${label}`} content={tooltip} />
          )}
        </div>
        <p
          className={`mt-1.5 truncate text-lg font-semibold tracking-tight tabular-nums sm:text-2xl ${
            valueClassName ?? styles.value
          }`}
        >
          {value}
        </p>
      </div>
      <Icon
        aria-hidden="true"
        strokeWidth={1.5}
        className={`pointer-events-none absolute -right-3 -bottom-3 size-16 opacity-15 sm:size-20 ${
          iconClassName ?? styles.icon
        }`}
      />
    </div>
  );
}

export type StatsProps = {
  items: StatCardProps[];
  columns?: 2 | 3 | 4 | 5;
  className?: string;
};

export function Stats({ items, columns, className = "" }: StatsProps) {
  const resolvedColumns: 2 | 3 | 4 | 5 =
    columns ??
    (items.length <= 2
      ? 2
      : items.length === 3
        ? 3
        : items.length === 4
          ? 4
          : 5);

  return (
    <div
      className={`grid grid-cols-2 gap-2.5 sm:gap-3 ${GRID_COLUMNS[resolvedColumns]} ${className}`}
    >
      {items.map((item) => (
        <StatCard key={item.label} {...item} />
      ))}
    </div>
  );
}

export default Stats;
