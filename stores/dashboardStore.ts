import axios from "axios";
import { create } from "zustand";
import type {
  DashboardChartMode,
  DashboardDonutMode,
  DashboardOverviewDTO,
  DashboardRange,
} from "@/lib/dashboard";

const DASHBOARD_API = "/api/v1/private/dashboard";

type DashboardStoreState = {
  overview: DashboardOverviewDTO | null;
  range: DashboardRange;
  chartMode: DashboardChartMode;
  donutMode: DashboardDonutMode;
  loading: boolean;
  error: string | null;

  setRange: (range: DashboardRange) => void;
  setChartMode: (mode: DashboardChartMode) => void;
  setDonutMode: (mode: DashboardDonutMode) => void;
  fetchOverview: (range?: DashboardRange) => Promise<void>;
  clearError: () => void;
};

let controller: AbortController | null = null;
let requestSeq = 0;

function extractErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<{ error?: string }>(error)) {
    const msg = error.response?.data?.error;
    if (typeof msg === "string" && msg.trim()) return msg;
  }
  if (error instanceof Error && error.message.trim()) return error.message;
  return fallback;
}

export const useDashboardStore = create<DashboardStoreState>((set, get) => ({
  overview: null,
  range: "7d",
  chartMode: "area",
  donutMode: "payment",
  loading: false,
  error: null,

  setRange: (range) => set({ range }),
  setChartMode: (chartMode) => set({ chartMode }),
  setDonutMode: (donutMode) => set({ donutMode }),

  fetchOverview: async (nextRange) => {
    const targetRange = nextRange ?? get().range;
    controller?.abort();
    const nextController = new AbortController();
    controller = nextController;
    const reqId = ++requestSeq;

    set({ loading: true, error: null, range: targetRange });
    try {
      const res = await axios.get<{ overview: DashboardOverviewDTO }>(
        DASHBOARD_API,
        {
          params: { range: targetRange },
          signal: nextController.signal,
        }
      );

      if (reqId === requestSeq) {
        set({ overview: res.data.overview, loading: false });
      }
    } catch (error) {
      if (axios.isCancel(error) || nextController.signal.aborted) return;
      if (reqId === requestSeq) {
        set({
          loading: false,
          error: extractErrorMessage(error, "โหลดข้อมูลแดชบอร์ดไม่สำเร็จ"),
        });
      }
    }
  },

  clearError: () => set({ error: null }),
}));
