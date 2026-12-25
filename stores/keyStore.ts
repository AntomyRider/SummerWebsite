import axios from "axios";
import { create } from "zustand";
import type {
  GenerateKeysPayload,
  KeyBatchDTO,
  KeyBatchDetailDTO,
  KeyType,
  LicenseKeyStatus,
  LicenseKeyWithBatchDTO,
  ManualLicenseKeyPayload,
} from "@/lib/keyGen";

const PRIVATE_KEYS_API = "/api/v1/private/keys";
const PRIVATE_LICENSE_KEYS_API = "/api/v1/private/license-keys";

type BatchFetchParams = {
  search?: string;
  type?: KeyType;
};

type LicenseKeyFetchParams = {
  search?: string;
  type?: KeyType;
  status?: LicenseKeyStatus;
};

type KeyStoreState = {
  batches: KeyBatchDTO[];
  licenseKeys: LicenseKeyWithBatchDTO[];
  loading: boolean;
  loadingDetail: boolean;
  mutating: boolean;
  error: string | null;

  fetchBatches: (params?: BatchFetchParams) => Promise<void>;
  fetchBatchDetail: (id: string) => Promise<KeyBatchDetailDTO>;
  fetchLicenseKeys: (params?: LicenseKeyFetchParams) => Promise<void>;
  updateLicenseKey: (
    id: string,
    payload: { status?: LicenseKeyStatus; hwid?: string | null }
  ) => Promise<LicenseKeyWithBatchDTO>;
  createManualLicenseKey: (
    payload: ManualLicenseKeyPayload
  ) => Promise<LicenseKeyWithBatchDTO>;
  deleteLicenseKey: (id: string) => Promise<void>;
  generateKeys: (payload: GenerateKeysPayload) => Promise<KeyBatchDetailDTO>;
  assignBatchScript: (id: string, scriptId: string) => Promise<KeyBatchDTO>;
  deleteBatch: (id: string) => Promise<void>;
  clearError: () => void;
};

let batchController: AbortController | null = null;
let batchSeq = 0;

let licenseController: AbortController | null = null;
let licenseSeq = 0;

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

export const useKeyStore = create<KeyStoreState>((set) => ({
  batches: [],
  licenseKeys: [],
  loading: false,
  loadingDetail: false,
  mutating: false,
  error: null,

  fetchBatches: async (params) => {
    batchController?.abort();
    const controller = new AbortController();
    batchController = controller;
    const reqId = ++batchSeq;

    set({ loading: true, error: null });

    try {
      const query: Record<string, string> = {};
      const trimmed = params?.search?.trim();
      if (trimmed) query.search = trimmed;
      if (params?.type) query.type = params.type;

      const res = await axios.get<{ batches: KeyBatchDTO[] }>(PRIVATE_KEYS_API, {
        params: Object.keys(query).length > 0 ? query : undefined,
        signal: controller.signal,
      });

      if (reqId === batchSeq) {
        set({ batches: res.data.batches, loading: false });
      }
    } catch (error) {
      if (axios.isCancel(error) || controller.signal.aborted) {
        return;
      }
      if (reqId === batchSeq) {
        set({
          loading: false,
          error: extractErrorMessage(error, "Failed to load key batches."),
        });
      }
    }
  },

  fetchBatchDetail: async (id) => {
    set({ loadingDetail: true, error: null });
    try {
      const res = await axios.get<{ batch: KeyBatchDetailDTO }>(
        `${PRIVATE_KEYS_API}/${id}`
      );
      set({ loadingDetail: false });
      return res.data.batch;
    } catch (error) {
      const message = extractErrorMessage(error, "Failed to load keys.");
      set({ loadingDetail: false, error: message });
      throw new Error(message);
    }
  },

  fetchLicenseKeys: async (params) => {
    licenseController?.abort();
    const controller = new AbortController();
    licenseController = controller;
    const reqId = ++licenseSeq;

    set({ loading: true, error: null });

    try {
      const query: Record<string, string> = {};
      const trimmed = params?.search?.trim();
      if (trimmed) query.search = trimmed;
      if (params?.type) query.type = params.type;
      if (params?.status) query.status = params.status;

      const res = await axios.get<{ keys: LicenseKeyWithBatchDTO[] }>(
        PRIVATE_LICENSE_KEYS_API,
        {
          params: Object.keys(query).length > 0 ? query : undefined,
          signal: controller.signal,
        }
      );

      if (reqId === licenseSeq) {
        set({ licenseKeys: res.data.keys, loading: false });
      }
    } catch (error) {
      if (axios.isCancel(error) || controller.signal.aborted) {
        return;
      }
      if (reqId === licenseSeq) {
        set({
          loading: false,
          error: extractErrorMessage(error, "Failed to load license keys."),
        });
      }
    }
  },

  updateLicenseKey: async (id, payload) => {
    set({ mutating: true, error: null });
    try {
      const res = await axios.patch<{ licenseKey: LicenseKeyWithBatchDTO }>(
        `${PRIVATE_LICENSE_KEYS_API}/${id}`,
        payload
      );
      const updated = res.data.licenseKey;
      set((state) => ({
        licenseKeys: state.licenseKeys.map((item) =>
          item.id === updated.id ? updated : item
        ),
        mutating: false,
      }));
      return updated;
    } catch (error) {
      const message = extractErrorMessage(
        error,
        "Failed to update license key."
      );
      set({ mutating: false, error: message });
      throw new Error(message);
    }
  },

  createManualLicenseKey: async (payload) => {
    set({ mutating: true, error: null });
    try {
      const res = await axios.post<{ licenseKey: LicenseKeyWithBatchDTO }>(
        PRIVATE_LICENSE_KEYS_API,
        payload
      );
      const created = res.data.licenseKey;
      set((state) => ({
        licenseKeys: [created, ...state.licenseKeys],
        mutating: false,
      }));
      return created;
    } catch (error) {
      const message = extractErrorMessage(error, "เพิ่มคีย์ไม่สำเร็จ");
      set({ mutating: false, error: message });
      throw new Error(message);
    }
  },

  deleteLicenseKey: async (id) => {
    set({ mutating: true, error: null });
    try {
      await axios.delete<{ deletedId: string }>(
        `${PRIVATE_LICENSE_KEYS_API}/${id}`
      );
      set((state) => ({
        licenseKeys: state.licenseKeys.filter((item) => item.id !== id),
        mutating: false,
      }));
    } catch (error) {
      const message = extractErrorMessage(
        error,
        "Failed to delete license key."
      );
      set({ mutating: false, error: message });
      throw new Error(message);
    }
  },

  generateKeys: async (payload) => {
    set({ mutating: true, error: null });
    try {
      const res = await axios.post<{ batch: KeyBatchDetailDTO }>(
        PRIVATE_KEYS_API,
        payload
      );
      const created = res.data.batch;
      const summary: KeyBatchDTO = {
        id: created.id,
        name: created.name,
        prefix: created.prefix,
        type: created.type,
        scriptId: created.scriptId,
        script: created.script,
        durationDays: created.durationDays,
        count: created.count,
        createdBy: created.createdBy,
        createdAt: created.createdAt,
      };
      set((state) => ({
        batches: [summary, ...state.batches],
        mutating: false,
      }));
      return created;
    } catch (error) {
      const message = extractErrorMessage(error, "Failed to generate keys.");
      set({ mutating: false, error: message });
      throw new Error(message);
    }
  },

  assignBatchScript: async (id, scriptId) => {
    set({ mutating: true, error: null });
    try {
      const res = await axios.patch<{ batch: KeyBatchDTO }>(
        `${PRIVATE_KEYS_API}/${id}`,
        { scriptId }
      );
      const updated = res.data.batch;
      set((state) => ({
        batches: state.batches.map((item) =>
          item.id === updated.id ? updated : item
        ),
        licenseKeys: state.licenseKeys.map((item) =>
          item.batch.id === updated.id
            ? {
                ...item,
                batch: {
                  ...item.batch,
                  scriptId: updated.scriptId,
                  script: updated.script,
                },
              }
            : item
        ),
        mutating: false,
      }));
      return updated;
    } catch (error) {
      const message = extractErrorMessage(error, "ผูกสคริปต์ไม่สำเร็จ");
      set({ mutating: false, error: message });
      throw new Error(message);
    }
  },

  deleteBatch: async (id) => {
    set({ mutating: true, error: null });
    try {
      await axios.delete<{ deletedId: string }>(`${PRIVATE_KEYS_API}/${id}`);
      set((state) => ({
        batches: state.batches.filter((item) => item.id !== id),
        mutating: false,
      }));
    } catch (error) {
      const message = extractErrorMessage(error, "Failed to delete key batch.");
      set({ mutating: false, error: message });
      throw new Error(message);
    }
  },

  clearError: () => set({ error: null }),
}));
