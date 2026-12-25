import axios from "axios";
import { create } from "zustand";
import type {
  ScriptDTO,
  ScriptPayload,
  ScriptUpdatePayload,
} from "@/lib/script";

const PRIVATE_SCRIPTS_API = "/api/v1/private/scripts";

type ScriptFetchParams = {
  search?: string;
  isActive?: boolean;
};

type ScriptStoreState = {
  scripts: ScriptDTO[];
  loading: boolean;
  mutating: boolean;
  syncingId: string | null;
  error: string | null;

  fetchScripts: (params?: ScriptFetchParams) => Promise<void>;
  createScript: (payload: ScriptPayload) => Promise<ScriptDTO>;
  updateScript: (id: string, payload: ScriptUpdatePayload) => Promise<ScriptDTO>;
  deleteScript: (id: string) => Promise<void>;
  syncScript: (id: string) => Promise<ScriptDTO>;
  clearError: () => void;
};

let activeController: AbortController | null = null;
let fetchSeq = 0;

function extractErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<{ error?: string }>(error)) {
    const message = error.response?.data?.error;
    if (typeof message === "string" && message.trim()) {
      return message;
    }
  }
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  return fallback;
}

export const useScriptStore = create<ScriptStoreState>((set) => ({
  scripts: [],
  loading: false,
  mutating: false,
  syncingId: null,
  error: null,

  fetchScripts: async (params) => {
    activeController?.abort();
    const controller = new AbortController();
    activeController = controller;
    const reqId = ++fetchSeq;

    set({ loading: true, error: null });

    try {
      const query: Record<string, string> = {};
      const trimmed = params?.search?.trim();
      if (trimmed) query.search = trimmed;
      if (typeof params?.isActive === "boolean") {
        query.isActive = String(params.isActive);
      }

      const res = await axios.get<{ scripts: ScriptDTO[] }>(
        PRIVATE_SCRIPTS_API,
        {
          params: Object.keys(query).length > 0 ? query : undefined,
          signal: controller.signal,
        }
      );

      if (reqId === fetchSeq) {
        set({ scripts: res.data.scripts, loading: false });
      }
    } catch (error) {
      if (axios.isCancel(error) || controller.signal.aborted) return;
      if (reqId === fetchSeq) {
        set({
          loading: false,
          error: extractErrorMessage(error, "โหลดรายการสคริปต์ไม่สำเร็จ"),
        });
      }
    }
  },

  createScript: async (payload) => {
    set({ mutating: true, error: null });
    try {
      const res = await axios.post<{ script: ScriptDTO }>(
        PRIVATE_SCRIPTS_API,
        payload
      );
      const created = res.data.script;
      set((state) => ({
        scripts: [created, ...state.scripts],
        mutating: false,
      }));
      return created;
    } catch (error) {
      const message = extractErrorMessage(error, "สร้างสคริปต์ไม่สำเร็จ");
      set({ mutating: false, error: message });
      throw new Error(message);
    }
  },

  updateScript: async (id, payload) => {
    set({ mutating: true, error: null });
    try {
      const res = await axios.patch<{ script: ScriptDTO }>(
        `${PRIVATE_SCRIPTS_API}/${id}`,
        payload
      );
      const updated = res.data.script;
      set((state) => ({
        scripts: state.scripts.map((s) => (s.id === updated.id ? updated : s)),
        mutating: false,
      }));
      return updated;
    } catch (error) {
      const message = extractErrorMessage(error, "แก้ไขสคริปต์ไม่สำเร็จ");
      set({ mutating: false, error: message });
      throw new Error(message);
    }
  },

  deleteScript: async (id) => {
    set({ mutating: true, error: null });
    try {
      await axios.delete<{ deletedId: string }>(`${PRIVATE_SCRIPTS_API}/${id}`);
      set((state) => ({
        scripts: state.scripts.filter((s) => s.id !== id),
        mutating: false,
      }));
    } catch (error) {
      const message = extractErrorMessage(error, "ลบสคริปต์ไม่สำเร็จ");
      set({ mutating: false, error: message });
      throw new Error(message);
    }
  },

  syncScript: async (id) => {
    set({ syncingId: id, error: null });
    try {
      const res = await axios.post<{ script: ScriptDTO }>(
        `${PRIVATE_SCRIPTS_API}/${id}/sync`
      );
      const updated = res.data.script;
      set((state) => ({
        scripts: state.scripts.map((s) => (s.id === updated.id ? updated : s)),
        syncingId: null,
      }));
      return updated;
    } catch (error) {
      const message = extractErrorMessage(error, "Sync สคริปต์จาก GitHub ไม่สำเร็จ");
      set({ syncingId: null, error: message });
      throw new Error(message);
    }
  },

  clearError: () => set({ error: null }),
}));
