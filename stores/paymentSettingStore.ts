import axios from "axios";
import { create } from "zustand";
import type {
  BankSettingDTO,
  BankSettingPayload,
  PaymentSettingsDTO,
  TruemoneySettingDTO,
  TruemoneySettingPayload,
} from "@/lib/paymentSetting";

const PAYMENT_SETTINGS_API = "/api/v1/private/payment-settings";

type PaymentSettingStoreState = {
  truemoney: TruemoneySettingDTO | null;
  bank: BankSettingDTO | null;
  loading: boolean;
  savingTruemoney: boolean;
  savingBank: boolean;
  error: string | null;

  fetchSettings: () => Promise<void>;
  saveTruemoney: (payload: TruemoneySettingPayload) => Promise<TruemoneySettingDTO>;
  saveBank: (payload: BankSettingPayload) => Promise<BankSettingDTO>;
  clearError: () => void;
};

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

export const usePaymentSettingStore = create<PaymentSettingStoreState>((set) => ({
  truemoney: null,
  bank: null,
  loading: false,
  savingTruemoney: false,
  savingBank: false,
  error: null,

  fetchSettings: async () => {
    set({ loading: true, error: null });
    try {
      const res = await axios.get<PaymentSettingsDTO>(PAYMENT_SETTINGS_API);
      set({
        truemoney: res.data.truemoney,
        bank: res.data.bank,
        loading: false,
      });
    } catch (error) {
      set({
        loading: false,
        error: extractErrorMessage(error, "โหลดการตั้งค่าไม่สำเร็จ"),
      });
    }
  },

  saveTruemoney: async (payload) => {
    set({ savingTruemoney: true, error: null });
    try {
      const res = await axios.put<PaymentSettingsDTO>(PAYMENT_SETTINGS_API, {
        truemoney: payload,
      });
      set({
        truemoney: res.data.truemoney,
        bank: res.data.bank,
        savingTruemoney: false,
      });
      return res.data.truemoney;
    } catch (error) {
      const message = extractErrorMessage(
        error,
        "บันทึกการตั้งค่า TrueMoney ไม่สำเร็จ"
      );
      set({ savingTruemoney: false, error: message });
      throw new Error(message);
    }
  },

  saveBank: async (payload) => {
    set({ savingBank: true, error: null });
    try {
      const res = await axios.put<PaymentSettingsDTO>(PAYMENT_SETTINGS_API, {
        bank: payload,
      });
      set({
        truemoney: res.data.truemoney,
        bank: res.data.bank,
        savingBank: false,
      });
      return res.data.bank;
    } catch (error) {
      const message = extractErrorMessage(
        error,
        "บันทึกการตั้งค่าธนาคารไม่สำเร็จ"
      );
      set({ savingBank: false, error: message });
      throw new Error(message);
    }
  },

  clearError: () => set({ error: null }),
}));
