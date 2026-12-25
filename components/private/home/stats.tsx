"use client";

import { useMemo } from "react";
import { Banknote, Coins, ShoppingBag, Users } from "lucide-react";
import { Count } from "@/components/animations/count";
import { Stats, type StatCardProps } from "@/components/ui/stats";
import {
  satangToBahtNumber,
  type DashboardOverviewDTO,
} from "@/lib/dashboard";

const formatBaht = (amount: number) =>
  `฿${amount.toLocaleString("th-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export type HomeStatsProps = {
  kpis: DashboardOverviewDTO["kpis"] | null;
  loading?: boolean;
};

export function HomeStats({ kpis, loading = false }: HomeStatsProps) {
  const items = useMemo<StatCardProps[]>(
    () => [
      {
        label: `รายได้รวม`,
        value: kpis ? (
          <Count
            value={satangToBahtNumber(kpis.revenueSatang)}
            format={formatBaht}
          />
        ) : (
          "-"
        ),
        icon: Banknote,
        tone: "orange",
      },
      {
        label: `ยอดเติมเงินสำเร็จ`,
        value: kpis ? (
          <Count
            value={satangToBahtNumber(kpis.topupSatang)}
            format={formatBaht}
          />
        ) : (
          "-"
        ),
        icon: Coins,
        tone: "success",
      },
      {
        label: `คำสั่งซื้อสำเร็จ`,
        value: kpis ? <Count value={kpis.completedOrders} /> : "-",
        icon: ShoppingBag,
        tone: "neutral",
      },
      {
        label: "สมาชิกทั้งหมด",
        value: kpis ? <Count value={kpis.totalUsers} /> : "-",
        icon: Users,
        tone: "neutral",
      },
    ],
    [kpis]
  );

  if (loading && !kpis) {
    return (
      <div
        className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4"
        aria-busy="true"
        aria-label="กำลังโหลดสถิติ"
      >
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={`stat-skel-${idx}`}
            className="h-[88px] animate-pulse rounded-2xl border border-neutral-800/80 bg-neutral-950"
          />
        ))}
      </div>
    );
  }

  return <Stats items={items} columns={4} />;
}

export default HomeStats;
