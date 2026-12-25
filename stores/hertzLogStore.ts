import axios from "axios";
import { create } from "zustand";
import type {
  ProgramAction,
  ProgramLogDTO,
  ProgramLogResult,
  ProgramOverviewDTO,
} from "@/lib/programLicense";

const HERTZ_OVERVIEW_API = "/api/v1/private/hertz-overview";
const HERTZ_LOGS_API = "/api/v1/private/hertz-logs";

export type HertzLogFetchParams = {
  search?: string;
  action?: ProgramAction | "all";
  result?: ProgramLogResult | "all";
  limit?: number;
};

type HertzLogStoreState = {
  overview: ProgramOverviewDTO | null;
  logs: ProgramLogDTO[];
  loadingOverview: boolean;
  loadingLogs: boolean;
  overviewError: string | null;
  logsError: string | null;

  fetchOverview: () => Promise<void>;
  fetchLogs: (params?: HertzLogFetchParams) => Promise<void>;
  clearErrors: () => void;
};

let overviewController: AbortController | null = null;
let overviewSeq = 0;
let logsController: AbortController | null = null;
let logsSeq = 0;

function extractErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<{ error?: string }>(error)) {
    const msg = error.response?.data?.error;
    if (typeof msg === "string" && msg.trim()) return msg;
  }
  if (error instanceof Error && error.message.trim()) return error.message;
  return fallback;
}

export const useHertzLogStore = create<HertzLogStoreState>((set) => ({
  overview: null,
  logs: [],
  loadingOverview: false,
  loadingLogs: false,
  overviewError: null,
  logsError: null,

  fetchOverview: async () => {
    overviewController?.abort();
    const controller = new AbortController();
    overviewController = controller;
    const reqId = ++overviewSeq;

    set({ loadingOverview: true, overviewError: null });
    try {
      const res = await axios.get<{ overview: ProgramOverviewDTO }>(
        HERTZ_OVERVIEW_API,
        { signal: controller.signal }
      );
      if (reqId === overviewSeq) {
        set({ overview: res.data.overview, loadingOverview: false });
      }
    } catch (error) {
      if (axios.isCancel(error) || controller.signal.aborted) return;
      if (reqId === overviewSeq) {
        set({
          loadingOverview: false,
          overviewError: extractErrorMessage(
            error,
            "โหลดข้อมูลภาพรวมโปรแกรมไม่สำเร็จ"
          ),
        });
      }
    }
  },

  fetchLogs: async (params) => {
    logsController?.abort();
    const controller = new AbortController();
    logsController = controller;
    const reqId = ++logsSeq;

    set({ loadingLogs: true, logsError: null });
    try {
      const query: Record<string, string | number> = {};
      const search = params?.search?.trim();
      if (search) query.search = search;
      if (params?.action && params.action !== "all") query.action = params.action;
      if (params?.result && params.result !== "all") query.result = params.result;
      if (params?.limit) query.limit = params.limit;

      const res = await axios.get<{ logs: ProgramLogDTO[] }>(HERTZ_LOGS_API, {
        params: Object.keys(query).length > 0 ? query : undefined,
        signal: controller.signal,
      });

      if (reqId === logsSeq) {
        set({ logs: res.data.logs, loadingLogs: false });
      }
    } catch (error) {
      if (axios.isCancel(error) || controller.signal.aborted) return;
      if (reqId === logsSeq) {
        set({
          loadingLogs: false,
          logsError: extractErrorMessage(
            error,
            "โหลดประวัติการใช้งานโปรแกรมไม่สำเร็จ"
          ),
        });
      }
    }
  },

  clearErrors: () => set({ overviewError: null, logsError: null }),
}));
