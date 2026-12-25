import axios from "axios";
import { create } from "zustand";
import type {
  CategoryDTO,
  CategoryPayload,
  CategoryUpdatePayload,
} from "@/lib/category";

const PUBLIC_CATEGORIES_API = "/api/v1/public/categories";
const PRIVATE_CATEGORIES_API = "/api/v1/private/categories";

type CategoryFetchParams = {
  search?: string;
  isActive?: boolean;
};

type CategoryStoreState = {
  categories: CategoryDTO[];
  loading: boolean;
  mutating: boolean;
  error: string | null;

  fetchPublicCategories: (search?: string) => Promise<void>;
  fetchPrivateCategories: (params?: CategoryFetchParams) => Promise<void>;
  createCategory: (payload: CategoryPayload) => Promise<CategoryDTO>;
  updateCategory: (
    id: string,
    payload: CategoryUpdatePayload
  ) => Promise<CategoryDTO>;
  deleteCategory: (id: string) => Promise<void>;
  clearError: () => void;
};

let activeFetchController: AbortController | null = null;
let fetchRequestSeq = 0;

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

async function fetchCategoriesFrom(
  endpoint: string,
  params: CategoryFetchParams | undefined,
  set: (partial: Partial<CategoryStoreState>) => void
) {
  activeFetchController?.abort();
  const controller = new AbortController();
  activeFetchController = controller;
  const reqId = ++fetchRequestSeq;

  set({ loading: true, error: null });

  try {
    const query: Record<string, string> = {};
    const trimmed = params?.search?.trim();
    if (trimmed) {
      query.search = trimmed;
    }
    if (typeof params?.isActive === "boolean") {
      query.isActive = String(params.isActive);
    }

    const res = await axios.get<{ categories: CategoryDTO[] }>(endpoint, {
      params: Object.keys(query).length > 0 ? query : undefined,
      signal: controller.signal,
    });

    if (reqId === fetchRequestSeq) {
      set({ categories: res.data.categories, loading: false });
    }
  } catch (error) {
    if (axios.isCancel(error) || controller.signal.aborted) {
      return;
    }
    if (reqId === fetchRequestSeq) {
      set({
        loading: false,
        error: extractErrorMessage(error, "Failed to load categories."),
      });
    }
  }
}

export const useCategoryStore = create<CategoryStoreState>((set) => ({
  categories: [],
  loading: false,
  mutating: false,
  error: null,

  fetchPublicCategories: (search) =>
    fetchCategoriesFrom(PUBLIC_CATEGORIES_API, { search }, set),

  fetchPrivateCategories: (params) =>
    fetchCategoriesFrom(PRIVATE_CATEGORIES_API, params, set),

  createCategory: async (payload) => {
    set({ mutating: true, error: null });
    try {
      const res = await axios.post<{ category: CategoryDTO }>(
        PRIVATE_CATEGORIES_API,
        payload
      );
      const created = res.data.category;
      set((state) => ({
        categories: [created, ...state.categories],
        mutating: false,
      }));
      return created;
    } catch (error) {
      const message = extractErrorMessage(error, "Failed to create category.");
      set({ mutating: false, error: message });
      throw new Error(message);
    }
  },

  updateCategory: async (id, payload) => {
    set({ mutating: true, error: null });
    try {
      const res = await axios.patch<{ category: CategoryDTO }>(
        `${PRIVATE_CATEGORIES_API}/${id}`,
        payload
      );
      const updated = res.data.category;
      set((state) => ({
        categories: state.categories.map((item) =>
          item.id === updated.id ? updated : item
        ),
        mutating: false,
      }));
      return updated;
    } catch (error) {
      const message = extractErrorMessage(error, "Failed to update category.");
      set({ mutating: false, error: message });
      throw new Error(message);
    }
  },

  deleteCategory: async (id) => {
    set({ mutating: true, error: null });
    try {
      await axios.delete<{ deletedId: string }>(
        `${PRIVATE_CATEGORIES_API}/${id}`
      );
      set((state) => ({
        categories: state.categories.filter((item) => item.id !== id),
        mutating: false,
      }));
    } catch (error) {
      const message = extractErrorMessage(error, "Failed to delete category.");
      set({ mutating: false, error: message });
      throw new Error(message);
    }
  },

  clearError: () => set({ error: null }),
}));
