import axios from "axios";
import { create } from "zustand";
import type {
  AdminOrderDTO,
  CheckoutPayload,
  OrderDTO,
  OrderStatus,
} from "@/lib/order";

const PUBLIC_ORDERS_API = "/api/v1/public/orders";
const PRIVATE_ORDERS_API = "/api/v1/private/orders";

type AdminOrderFetchParams = {
  search?: string;
  status?: OrderStatus;
  userId?: string;
};

type OrderStoreState = {
  myOrders: OrderDTO[];
  adminOrders: AdminOrderDTO[];
  loading: boolean;
  mutating: boolean;
  error: string | null;

  fetchMyOrders: () => Promise<void>;
  checkout: (
    payload: CheckoutPayload
  ) => Promise<{ order: OrderDTO; balance: string }>;
  fetchAdminOrders: (params?: AdminOrderFetchParams) => Promise<void>;
  updateOrderStatus: (id: string, status: OrderStatus) => Promise<AdminOrderDTO>;
  deleteOrder: (id: string) => Promise<void>;
  clearError: () => void;
};

let myOrdersController: AbortController | null = null;
let myOrdersSeq = 0;

let adminOrdersController: AbortController | null = null;
let adminOrdersSeq = 0;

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

export const useOrderStore = create<OrderStoreState>((set) => ({
  myOrders: [],
  adminOrders: [],
  loading: false,
  mutating: false,
  error: null,

  fetchMyOrders: async () => {
    myOrdersController?.abort();
    const controller = new AbortController();
    myOrdersController = controller;
    const reqId = ++myOrdersSeq;

    set({ loading: true, error: null });

    try {
      const res = await axios.get<{ orders: OrderDTO[] }>(PUBLIC_ORDERS_API, {
        signal: controller.signal,
      });
      if (reqId === myOrdersSeq) {
        set({ myOrders: res.data.orders, loading: false });
      }
    } catch (error) {
      if (axios.isCancel(error) || controller.signal.aborted) {
        return;
      }
      if (reqId === myOrdersSeq) {
        set({
          loading: false,
          error: extractErrorMessage(error, "Failed to load orders."),
        });
      }
    }
  },

  checkout: async (payload) => {
    set({ mutating: true, error: null });
    try {
      const res = await axios.post<{ order: OrderDTO; balance: string }>(
        PUBLIC_ORDERS_API,
        payload
      );
      set((state) => ({
        myOrders: [res.data.order, ...state.myOrders],
        mutating: false,
      }));
      return res.data;
    } catch (error) {
      const message = extractErrorMessage(error, "Failed to complete checkout.");
      set({ mutating: false, error: message });
      throw new Error(message);
    }
  },

  fetchAdminOrders: async (params) => {
    adminOrdersController?.abort();
    const controller = new AbortController();
    adminOrdersController = controller;
    const reqId = ++adminOrdersSeq;

    set({ loading: true, error: null });

    try {
      const query: Record<string, string> = {};
      const trimmed = params?.search?.trim();
      if (trimmed) query.search = trimmed;
      if (params?.status) query.status = params.status;
      if (params?.userId) query.userId = params.userId;

      const res = await axios.get<{ orders: AdminOrderDTO[] }>(
        PRIVATE_ORDERS_API,
        {
          params: Object.keys(query).length > 0 ? query : undefined,
          signal: controller.signal,
        }
      );
      if (reqId === adminOrdersSeq) {
        set({ adminOrders: res.data.orders, loading: false });
      }
    } catch (error) {
      if (axios.isCancel(error) || controller.signal.aborted) {
        return;
      }
      if (reqId === adminOrdersSeq) {
        set({
          loading: false,
          error: extractErrorMessage(error, "Failed to load orders."),
        });
      }
    }
  },

  updateOrderStatus: async (id, status) => {
    set({ mutating: true, error: null });
    try {
      const res = await axios.patch<{ order: AdminOrderDTO }>(
        `${PRIVATE_ORDERS_API}/${id}`,
        { status }
      );
      const updated = res.data.order;
      set((state) => ({
        adminOrders: state.adminOrders.map((o) =>
          o.id === updated.id ? updated : o
        ),
        mutating: false,
      }));
      return updated;
    } catch (error) {
      const message = extractErrorMessage(error, "Failed to update order.");
      set({ mutating: false, error: message });
      throw new Error(message);
    }
  },

  deleteOrder: async (id) => {
    set({ mutating: true, error: null });
    try {
      await axios.delete<{ deletedId: string }>(`${PRIVATE_ORDERS_API}/${id}`);
      set((state) => ({
        adminOrders: state.adminOrders.filter((o) => o.id !== id),
        mutating: false,
      }));
    } catch (error) {
      const message = extractErrorMessage(error, "Failed to delete order.");
      set({ mutating: false, error: message });
      throw new Error(message);
    }
  },

  clearError: () => set({ error: null }),
}));
