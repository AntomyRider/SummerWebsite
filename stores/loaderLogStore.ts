import axios from "axios";
import { create } from "zustand";
import type {
  LoaderLogDTO,
  LoaderLogResult,
  LoaderOverviewDTO,
} from "@/lib/loader";

const LOADER_OVERVIEW_API = "/api/v1/private/loader-overview";
const LOADER_LOGS_API = "/api/v1/private/loader-logs";

export type LoaderLogFetchParams = {
  search?: string;
  result?: LoaderLogResult | "all";
  scriptId?: string;
  limit?: number;
};

type LoaderLogStoreState = {
  overview: LoaderOverviewDTO | null;
  logs: LoaderLogDTO[];
  loadingOverview: boolean;
  loadingLogs: boolean;
  overviewError: string | null;
  logsError: string | null;

  fetchOverview: () => Promise<void>;
  fetchLogs: (params?: LoaderLogFetchParams) => Promise<void>;
  clearErrors: () => void;
};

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

export const useLoaderLogStore = create<LoaderLogStoreState>((set) => ({
  overview: null,
  logs: [],
  loadingOverview: false,
  loadingLogs: false,
  overviewError: null,
  logsError: null,

  fetchOverview: async () => {
    set({ loadingOverview: true, overviewError: null });
    try {
      const res = await axios.get<{ overview: LoaderOverviewDTO }>(
        LOADER_OVERVIEW_API
      );
      set({ overview: res.data.overview, loadingOverview: false });
    } catch (error) {
      set({
        loadingOverview: false,
        overviewError: extractErrorMessage(
          error,
          "โหลดข้อมูลภาพรวมสคริปต์ไม่สำเร็จ"
        ),
      });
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
      if (params?.result && params.result !== "all") query.result = params.result;
      if (params?.scriptId && params.scriptId !== "all") {
        query.scriptId = params.scriptId;
      }
      if (params?.limit) query.limit = params.limit;

      const res = await axios.get<{ logs: LoaderLogDTO[] }>(LOADER_LOGS_API, {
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
            "โหลดประวัติการโหลดสคริปต์ไม่สำเร็จ"
          ),
        });
      }
    }
  },

  clearErrors: () => set({ overviewError: null, logsError: null }),
}));
