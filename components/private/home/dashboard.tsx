"use client";

import { useEffect, useState } from "react";
import { HomeDonut } from "@/components/private/home/donut";
import { HomeGraph } from "@/components/private/home/graph";
import { RecentBuy } from "@/components/private/home/recentBuy";
import { RecentTopup } from "@/components/private/home/recentTopup";
import { HomeStats } from "@/components/private/home/stats";
import { ErrorPopup } from "@/components/ui/errorPopup";
import { useDashboardStore } from "@/stores/dashboardStore";

export function HomeDashboard() {
  const {
    overview,
    range,
    chartMode,
    donutMode,
    loading,
    error,
    setChartMode,
    setDonutMode,
    fetchOverview,
  } = useDashboardStore();

  const [dismissedError, setDismissedError] = useState<string | null>(null);

  useEffect(() => {
    void fetchOverview(range);
    // Initial load only; subsequent range changes call fetchOverview directly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const showErrorPopup = Boolean(error) && dismissedError !== error;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">

      {/* Top row: 4 KPI cards */}
      <HomeStats
        kpis={overview?.kpis ?? null}
        loading={loading}
      />

      {/* Middle row: graph (7 cols) + donut (5 cols), matched heights on lg+ */}
      <div className="grid grid-cols-1 items-stretch gap-3 lg:grid-cols-12">
        <div className="flex min-w-0 flex-col lg:col-span-7">
          <HomeGraph
            series={overview?.series ?? []}
            range={range}
            chartMode={chartMode}
            loading={loading}
            onRangeChange={(nextRange) => void fetchOverview(nextRange)}
            onChartModeChange={setChartMode}
          />
        </div>
        <div className="flex min-w-0 flex-col lg:col-span-5">
          <HomeDonut
            paymentSlices={overview?.donuts.payment ?? []}
            categorySlices={overview?.donuts.category ?? []}
            mode={donutMode}
            loading={loading}
            onModeChange={setDonutMode}
          />
        </div>
      </div>

      {/* Bottom row: recent topups (6 cols) + recent buys (6 cols), matched heights on lg+ */}
      <div className="grid grid-cols-1 items-stretch gap-3 lg:grid-cols-12">
        <div className="flex min-w-0 flex-col lg:col-span-6">
          <RecentTopup items={overview?.recentTopups ?? []} loading={loading} />
        </div>
        <div className="flex min-w-0 flex-col lg:col-span-6">
          <RecentBuy items={overview?.recentBuys ?? []} loading={loading} />
        </div>
      </div>

      {error && (
        <ErrorPopup
          open={showErrorPopup}
          onClose={() => setDismissedError(error)}
          onRetry={() => {
            setDismissedError(null);
            void fetchOverview(range);
          }}
          retrying={loading}
          source="ภาพรวมแดชบอร์ด"
          message={error}
        />
      )}
    </div>
  );
}

export default HomeDashboard;
