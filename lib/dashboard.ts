export const DASHBOARD_RANGES = ["7d", "30d"] as const;
export type DashboardRange = (typeof DASHBOARD_RANGES)[number];

export const DASHBOARD_CHART_MODES = ["area", "bar"] as const;
export type DashboardChartMode = (typeof DASHBOARD_CHART_MODES)[number];

export const DASHBOARD_DONUT_MODES = ["payment", "category"] as const;
export type DashboardDonutMode = (typeof DASHBOARD_DONUT_MODES)[number];

export type DeltaDirection = "up" | "down" | "flat";

export type DashboardDelta = {
  currentSatang: string;
  previousSatang: string;
  diffSatang: string;
  percent: number | null;
  direction: DeltaDirection;
};

export type DashboardSeriesPoint = {
  dateKey: string;
  label: string;
  salesSatang: string;
  topupSatang: string;
  orderCount: number;
  // Optional fields prepared for future period-over-period comparison
  previousDateKey?: string;
  previousSalesSatang?: string;
  previousTopupSatang?: string;
};

export type DashboardDonutSlice = {
  key: string;
  label: string;
  amountSatang: string;
  count: number;
  percent: number;
  color: string;
};

export type DashboardUserSummary = {
  id: string;
  username: string;
  discordId: string;
  avatar: string | null;
};

export type RecentTopupDTO = {
  id: string;
  user: DashboardUserSummary;
  method: "TRUEMONEY" | "BANKING";
  amount: string;
  status: "PENDING" | "SUCCESS" | "REJECTED";
  createdAt: string;
};

export type RecentBuyDTO = {
  id: string;
  shortId: string;
  user: DashboardUserSummary;
  productSummary: string;
  totalQuantity: number;
  totalPrice: string;
  status: "PENDING" | "COMPLETED" | "CANCELLED" | "REFUNDED";
  createdAt: string;
};

export type DashboardOverviewDTO = {
  range: DashboardRange;
  kpis: {
    revenueSatang: string;
    topupSatang: string;
    completedOrders: number;
    totalUsers: number;
    revenueDelta?: DashboardDelta;
    topupDelta?: DashboardDelta;
  };
  series: DashboardSeriesPoint[];
  donuts: {
    payment: DashboardDonutSlice[];
    category: DashboardDonutSlice[];
  };
  recentTopups: RecentTopupDTO[];
  recentBuys: RecentBuyDTO[];
};

const BKK_TIMEZONE = "Asia/Bangkok";
const BKK_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 86_400_000;

const BKK_KEY_FORMATTER = new Intl.DateTimeFormat("en-CA", {
  timeZone: BKK_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const BKK_SHORT_DATE_FORMATTER = new Intl.DateTimeFormat("th-TH", {
  timeZone: BKK_TIMEZONE,
  day: "numeric",
  month: "short",
});

const BKK_WEEKDAY_FORMATTER = new Intl.DateTimeFormat("th-TH", {
  timeZone: BKK_TIMEZONE,
  weekday: "short",
});

export function isDashboardRange(value: string): value is DashboardRange {
  return (DASHBOARD_RANGES as readonly string[]).includes(value);
}

export function formatDateKeyBkk(date: Date): string {
  return BKK_KEY_FORMATTER.format(date);
}

export function getRangeDays(range: DashboardRange): number {
  return range === "30d" ? 30 : 7;
}

/**
 * Generates Bangkok-calendar day buckets ending today (inclusive) and the exact UTC start timestamp.
 */
export function buildDateBucketsBkk(
  range: DashboardRange,
  now = new Date()
): { startUtc: Date; buckets: { dateKey: string; label: string }[] } {
  const days = getRangeDays(range);
  const todayKey = formatDateKeyBkk(now);
  const [y, m, d] = todayKey.split("-").map(Number);
  const todayStartUtcMs = Date.UTC(y, m - 1, d) - BKK_OFFSET_MS;
  const startUtcMs = todayStartUtcMs - (days - 1) * DAY_MS;

  const buckets: { dateKey: string; label: string }[] = [];
  for (let i = 0; i < days; i++) {
    const bucketDate = new Date(startUtcMs + i * DAY_MS);
    const dateKey = formatDateKeyBkk(bucketDate);
    const label =
      range === "7d"
        ? BKK_WEEKDAY_FORMATTER.format(bucketDate)
        : BKK_SHORT_DATE_FORMATTER.format(bucketDate);
    buckets.push({ dateKey, label });
  }

  return { startUtc: new Date(startUtcMs), buckets };
}

export function computeDelta(
  currentSatang: bigint,
  previousSatang: bigint
): DashboardDelta {
  const diff = currentSatang - previousSatang;
  const direction: DeltaDirection =
    diff > BigInt(0) ? "up" : diff < BigInt(0) ? "down" : "flat";
  const percent =
    previousSatang === BigInt(0)
      ? null
      : Number((diff * BigInt(1000)) / previousSatang) / 10;

  return {
    currentSatang: currentSatang.toString(),
    previousSatang: previousSatang.toString(),
    diffSatang: diff.toString(),
    percent,
    direction,
  };
}

export function satangToBahtNumber(satang: string | bigint): number {
  const val = typeof satang === "bigint" ? satang : BigInt(satang);
  return Number(val) / 100;
}

export function formatSatangTHB(satang: string | bigint): string {
  const amount = satangToBahtNumber(satang);
  return `฿${amount.toLocaleString("th-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export const DONUT_PALETTE = [
  "#fb923c", // orange-400
  "#34d399", // emerald-400
  "#fbbf24", // amber-400
  "#a3a3a3", // neutral-400
  "#737373", // neutral-500
] as const;

export const PAYMENT_METHOD_META = {
  TRUEMONEY: { label: "TrueMoney อั่งเปา", short: "TrueMoney", color: "#fb923c" },
  BANKING: { label: "โอนธนาคาร", short: "ธนาคาร", color: "#34d399" },
} as const;
