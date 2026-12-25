import axios from "axios";
import { create } from "zustand";
import type { AdminUserDTO, UserRole, UserUpdatePayload } from "@/lib/user";

const PRIVATE_USERS_API = "/api/v1/private/users";

type UserFetchParams = {
  search?: string;
  role?: UserRole;
};

type UserStoreState = {
  users: AdminUserDTO[];
  loading: boolean;
  mutating: boolean;
  error: string | null;

  fetchUsers: (params?: UserFetchParams) => Promise<void>;
  updateUser: (id: string, payload: UserUpdatePayload) => Promise<AdminUserDTO>;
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

export const useUserStore = create<UserStoreState>((set) => ({
  users: [],
  loading: false,
  mutating: false,
  error: null,

  fetchUsers: async (params) => {
    activeController?.abort();
    const controller = new AbortController();
    activeController = controller;
    const reqId = ++fetchSeq;

    set({ loading: true, error: null });

    try {
      const query: Record<string, string> = {};
      const trimmed = params?.search?.trim();
      if (trimmed) query.search = trimmed;
      if (params?.role) query.role = params.role;

      const res = await axios.get<{ users: AdminUserDTO[] }>(PRIVATE_USERS_API, {
        params: Object.keys(query).length > 0 ? query : undefined,
        signal: controller.signal,
      });

      if (reqId === fetchSeq) {
        set({ users: res.data.users, loading: false });
      }
    } catch (error) {
      if (axios.isCancel(error) || controller.signal.aborted) {
        return;
      }
      if (reqId === fetchSeq) {
        set({
          loading: false,
          error: extractErrorMessage(error, "Failed to load users."),
        });
      }
    }
  },

  updateUser: async (id, payload) => {
    set({ mutating: true, error: null });
    try {
      const res = await axios.patch<{ user: AdminUserDTO }>(
        `${PRIVATE_USERS_API}/${id}`,
        payload
      );
      const updated = res.data.user;
      set((state) => ({
        users: state.users.map((u) => (u.id === updated.id ? updated : u)),
        mutating: false,
      }));
      return updated;
    } catch (error) {
      const message = extractErrorMessage(error, "Failed to update user.");
      set({ mutating: false, error: message });
      throw new Error(message);
    }
  },

  clearError: () => set({ error: null }),
}));
