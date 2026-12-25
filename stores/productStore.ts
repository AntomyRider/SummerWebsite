import axios from "axios";
import { create } from "zustand";
import type {
  PrivateProductDTO,
  ProductPayload,
  ProductUpdatePayload,
  PublicProductDTO,
} from "@/lib/product";

const PUBLIC_PRODUCTS_API = "/api/v1/public/products";
const PRIVATE_PRODUCTS_API = "/api/v1/private/products";

type PublicProductFetchParams = {
  search?: string;
  categoryId?: string;
};

type PrivateProductFetchParams = PublicProductFetchParams & {
  isActive?: boolean;
};

type ProductStoreState = {
  publicProducts: PublicProductDTO[];
  privateProducts: PrivateProductDTO[];
  loading: boolean;
  mutating: boolean;
  error: string | null;

  fetchPublicProducts: (params?: PublicProductFetchParams) => Promise<void>;
  fetchPrivateProducts: (params?: PrivateProductFetchParams) => Promise<void>;
  createProduct: (payload: ProductPayload) => Promise<PrivateProductDTO>;
  updateProduct: (
    id: string,
    payload: ProductUpdatePayload
  ) => Promise<PrivateProductDTO>;
  deleteProduct: (id: string) => Promise<void>;
  clearError: () => void;
};

let publicFetchController: AbortController | null = null;
let publicFetchSeq = 0;

let privateFetchController: AbortController | null = null;
let privateFetchSeq = 0;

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

function buildQueryParams(params?: PrivateProductFetchParams) {
  const query: Record<string, string> = {};
  const trimmed = params?.search?.trim();
  if (trimmed) {
    query.search = trimmed;
  }
  if (params?.categoryId) {
    query.categoryId = params.categoryId;
  }
  if (typeof params?.isActive === "boolean") {
    query.isActive = String(params.isActive);
  }
  return Object.keys(query).length > 0 ? query : undefined;
}

export const useProductStore = create<ProductStoreState>((set) => ({
  publicProducts: [],
  privateProducts: [],
  loading: false,
  mutating: false,
  error: null,

  fetchPublicProducts: async (params) => {
    publicFetchController?.abort();
    const controller = new AbortController();
    publicFetchController = controller;
    const reqId = ++publicFetchSeq;

    set({ loading: true, error: null });

    try {
      const res = await axios.get<{ products: PublicProductDTO[] }>(
        PUBLIC_PRODUCTS_API,
        {
          params: buildQueryParams(params),
          signal: controller.signal,
        }
      );

      if (reqId === publicFetchSeq) {
        set({ publicProducts: res.data.products, loading: false });
      }
    } catch (error) {
      if (axios.isCancel(error) || controller.signal.aborted) {
        return;
      }
      if (reqId === publicFetchSeq) {
        set({
          loading: false,
          error: extractErrorMessage(error, "Failed to load products."),
        });
      }
    }
  },

  fetchPrivateProducts: async (params) => {
    privateFetchController?.abort();
    const controller = new AbortController();
    privateFetchController = controller;
    const reqId = ++privateFetchSeq;

    set({ loading: true, error: null });

    try {
      const res = await axios.get<{ products: PrivateProductDTO[] }>(
        PRIVATE_PRODUCTS_API,
        {
          params: buildQueryParams(params),
          signal: controller.signal,
        }
      );

      if (reqId === privateFetchSeq) {
        set({ privateProducts: res.data.products, loading: false });
      }
    } catch (error) {
      if (axios.isCancel(error) || controller.signal.aborted) {
        return;
      }
      if (reqId === privateFetchSeq) {
        set({
          loading: false,
          error: extractErrorMessage(error, "Failed to load products."),
        });
      }
    }
  },

  createProduct: async (payload) => {
    set({ mutating: true, error: null });
    try {
      const res = await axios.post<{ product: PrivateProductDTO }>(
        PRIVATE_PRODUCTS_API,
        payload
      );
      const created = res.data.product;
      set((state) => ({
        privateProducts: [created, ...state.privateProducts],
        mutating: false,
      }));
      return created;
    } catch (error) {
      const message = extractErrorMessage(error, "Failed to create product.");
      set({ mutating: false, error: message });
      throw new Error(message);
    }
  },

  updateProduct: async (id, payload) => {
    set({ mutating: true, error: null });
    try {
      const res = await axios.patch<{ product: PrivateProductDTO }>(
        `${PRIVATE_PRODUCTS_API}/${id}`,
        payload
      );
      const updated = res.data.product;
      set((state) => ({
        privateProducts: state.privateProducts.map((item) =>
          item.id === updated.id ? updated : item
        ),
        mutating: false,
      }));
      return updated;
    } catch (error) {
      const message = extractErrorMessage(error, "Failed to update product.");
      set({ mutating: false, error: message });
      throw new Error(message);
    }
  },

  deleteProduct: async (id) => {
    set({ mutating: true, error: null });
    try {
      await axios.delete<{ deletedId: string }>(
        `${PRIVATE_PRODUCTS_API}/${id}`
      );
      set((state) => ({
        privateProducts: state.privateProducts.filter((item) => item.id !== id),
        mutating: false,
      }));
    } catch (error) {
      const message = extractErrorMessage(error, "Failed to delete product.");
      set({ mutating: false, error: message });
      throw new Error(message);
    }
  },

  clearError: () => set({ error: null }),
}));
