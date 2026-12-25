import { create } from "zustand";

export type ToastVariant = "success" | "error" | "warning" | "info";

export type ToastItem = {
  id: string;
  variant: ToastVariant;
  title: string;
  description?: string;
  duration: number;
};

export type TopupToastData = {
  id: string;
  amount: string;
  grossAmount?: string;
  feePercent?: string;
  feeAmount?: string;
  senderName?: string | null;
  balance: string;
  channel?: string;
};

export type ToastOptions = {
  duration?: number;
};

const MAX_TOASTS = 5;
const DEFAULT_DURATION: Record<ToastVariant, number> = {
  success: 4000,
  error: 6000,
  warning: 4500,
  info: 3500,
};

let fallbackSeq = 0;

function nextId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  fallbackSeq += 1;
  return `toast-${Date.now()}-${fallbackSeq}`;
}

type ToastStoreState = {
  toasts: ToastItem[];
  topupModal: TopupToastData | null;
  add: (
    variant: ToastVariant,
    title: string,
    description?: string,
    options?: ToastOptions
  ) => string;
  dismiss: (id: string) => void;
  clear: () => void;
  showTopup: (data: Omit<TopupToastData, "id">) => void;
  closeTopup: () => void;
};

export const useToastStore = create<ToastStoreState>((set) => ({
  toasts: [],
  topupModal: null,

  add: (variant, title, description, options) => {
    const id = nextId();
    const duration = options?.duration ?? DEFAULT_DURATION[variant];
    set((state) => ({
      toasts: [
        ...state.toasts.slice(-(MAX_TOASTS - 1)),
        { id, variant, title, description, duration },
      ],
    }));
    return id;
  },

  dismiss: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),

  clear: () => set({ toasts: [] }),

  showTopup: (data) =>
    set({
      topupModal: { ...data, id: nextId() },
    }),

  closeTopup: () => set({ topupModal: null }),
}));

export const toast = {
  success: (title: string, description?: string, options?: ToastOptions) =>
    useToastStore.getState().add("success", title, description, options),
  error: (title: string, description?: string, options?: ToastOptions) =>
    useToastStore.getState().add("error", title, description, options),
  warning: (title: string, description?: string, options?: ToastOptions) =>
    useToastStore.getState().add("warning", title, description, options),
  info: (title: string, description?: string, options?: ToastOptions) =>
    useToastStore.getState().add("info", title, description, options),
  dismiss: (id: string) => useToastStore.getState().dismiss(id),
  clear: () => useToastStore.getState().clear(),
  topup: (data: Omit<TopupToastData, "id">) =>
    useToastStore.getState().showTopup(data),
  closeTopup: () => useToastStore.getState().closeTopup(),
};
