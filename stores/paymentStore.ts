import axios from "axios";
import { create } from "zustand";

export type PublicPaymentSettings = {
  truemoney: {
    enabled: boolean;
    feePercent: string;
  };
  bank: {
    enabled: boolean;
    bankName: string;
    accountName: string;
    accountNumber: string;
    promptpayId: string;
    feePercent: string;
  };
};

export type RedeemTruemoneyResult = {
  paymentId: string;
  amount: string;
  grossAmount?: string;
  feePercent?: string;
  feeAmount?: string;
  senderName: string | null;
  balance: string;
};

export type PaymentMethod = "TRUEMONEY" | "BANKING";
export type PaymentStatus = "PENDING" | "SUCCESS" | "REJECTED";

export type MyPaymentDTO = {
  id: string;
  amount: string;
  method: PaymentMethod;
  status: PaymentStatus;
  note: string | null;
  createdAt: string;
  truemoney: {
    voucherCode: string;
    senderName: string | null;
    redeemedAt: string;
  } | null;
  bank: {
    transRef: string | null;
    senderBank: string | null;
    senderName: string | null;
    verifiedAt: string | null;
  } | null;
};

type PaymentStoreState = {
  publicSettings: PublicPaymentSettings | null;
  myPayments: MyPaymentDTO[];
  loading: boolean;
  loadingPayments: boolean;
  submitting: boolean;
  error: string | null;
  paymentsError: string | null;

  fetchPublicPaymentSettings: () => Promise<void>;
  fetchMyPayments: () => Promise<void>;
  redeemTrueMoney: (voucherUrl: string) => Promise<RedeemTruemoneyResult>;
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

export const usePaymentStore = create<PaymentStoreState>((set) => ({
  publicSettings: null,
  myPayments: [],
  loading: false,
  loadingPayments: false,
  submitting: false,
  error: null,
  paymentsError: null,

  fetchPublicPaymentSettings: async () => {
    set({ loading: true, error: null });
    try {
      const res = await axios.get<PublicPaymentSettings>(
        "/api/v1/public/payment-settings"
      );
      set({ publicSettings: res.data, loading: false });
    } catch (error) {
      set({
        loading: false,
        error: extractErrorMessage(error, "โหลดข้อมูลช่องทางการเติมเงินไม่สำเร็จ"),
      });
    }
  },

  fetchMyPayments: async () => {
    set({ loadingPayments: true, paymentsError: null });
    try {
      const res = await axios.get<{ payments: MyPaymentDTO[] }>(
        "/api/v1/public/payments"
      );
      set({ myPayments: res.data.payments, loadingPayments: false });
    } catch (error) {
      set({
        loadingPayments: false,
        paymentsError: extractErrorMessage(
          error,
          "โหลดประวัติการเติมเงินไม่สำเร็จ"
        ),
      });
    }
  },

  redeemTrueMoney: async (voucherUrl) => {
    set({ submitting: true, error: null });
    try {
      const res = await axios.post<RedeemTruemoneyResult>(
        "/api/v1/public/payments/truemoney",
        { voucherUrl }
      );
      set({ submitting: false });
      return res.data;
    } catch (error) {
      const message = extractErrorMessage(
        error,
        "แลกรับซองของขวัญไม่สำเร็จ"
      );
      set({ submitting: false, error: message });
      throw new Error(message);
    }
  },

  clearError: () => set({ error: null, paymentsError: null }),
}));
