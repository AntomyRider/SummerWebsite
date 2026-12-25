import axios from "axios";
import { fromSatang, toSatang } from "@/lib/order";

const DEFAULT_GATEWAY_URL = "https://gateway.autozy.app";
const DEFAULT_FALLBACK_PROXY_URL =
  "https://truewalletproxy-755211536068837409.rcf2.deploys.app/api";

const GATEWAY_ERROR_MESSAGES: Record<string, string> = {
  "100": "ซองของขวัญนี้ถูกรับไปหมดแล้ว หรือหมดอายุการใช้งานแล้ว",
  "101": "ไม่พบซองของขวัญนี้ หรือรหัสซองไม่ถูกต้อง",
  "102": "เบอร์ผู้ส่งซองและเบอร์ผู้รับเป็นเบอร์เดียวกัน ไม่สามารถรับซองได้",
  "103": "กรุณากำหนดจำนวนผู้รับซองเป็น 1 คน",
  "104": "ข้อมูลไม่ถูกต้อง กรุณาตรวจสอบลิงก์ซองของขวัญอีกครั้ง",
  "105": "ซองของขวัญนี้หมดอายุการใช้งานแล้ว",
  VOUCHER_OUT_OF_STOCK: "ซองของขวัญนี้ถูกรับไปหมดแล้ว หรือหมดอายุการใช้งานแล้ว",
  VOUCHER_NOT_FOUND: "ไม่พบซองของขวัญนี้ หรือรหัสซองไม่ถูกต้อง",
  INVAILD_VOUCHER: "รหัสซองของขวัญไม่ถูกต้อง",
  VOUCHER_EXPIRED: "ซองของขวัญนี้หมดอายุการใช้งานแล้ว",
  CANNOT_GET_OWN_VOUCHER:
    "เบอร์ผู้ส่งซองและเบอร์ผู้รับเป็นเบอร์เดียวกัน ไม่สามารถรับซองได้",
  TARGET_USER_NOT_FOUND: "ไม่พบบัญชี TrueMoney ของเบอร์โทรศัพท์ผู้รับ",
  INVAILD_PHONE: "เบอร์โทรศัพท์ผู้รับไม่ถูกต้อง",
  INTERNAL_ERROR: "ระบบ TrueMoney ขัดข้องชั่วคราว กรุณาลองใหม่อีกครั้ง",
};

export function extractVoucherCode(input: string): string | null {
  const trimmed = input.trim();
  const urlMatch = trimmed.match(/[?&]v=([a-zA-Z0-9]+)/);
  const code = urlMatch ? urlMatch[1] : trimmed;

  if (/^[a-zA-Z0-9]{35}$/.test(code)) {
    return code;
  }
  return null;
}

function parseAmountToSatang(raw: unknown): bigint | null {
  if (raw === null || raw === undefined) return null;
  const cleaned = String(raw).replace(/,/g, "").trim();
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const satang = toSatang(cleaned);
  return satang > BigInt(0) ? satang : null;
}

export type RedeemResult =
  | {
      ok: true;
      amountSatang: bigint;
      amount: string;
      senderName: string | null;
    }
  | {
      ok: false;
      error: string;
    };

/**
 * Primary: thanadon-dev/giftvoucher (gateway.autozy.app)
 * Fallback: hertz-server proxy (truewalletproxy on deploys.app)
 */
export async function redeemTruemoneyVoucher(
  phone: string,
  voucherCode: string
): Promise<RedeemResult> {
  const gatewayBase = (
    process.env.TRUEMONEY_GATEWAY_URL?.trim() || DEFAULT_GATEWAY_URL
  ).replace(/\/+$/, "");

  const fallbackProxyUrl =
    process.env.TRUEMONEY_PROXY_URL?.trim() || DEFAULT_FALLBACK_PROXY_URL;

  // 1. Primary: gateway.autozy.app (GET /api/giftvoucher/{voucher}/{phone}/)
  try {
    const { data } = await axios.get<{
      code?: string | number;
      status?: string;
      message?: string;
      data?: {
        name?: string;
        amount?: string | number;
      };
    }>(
      `${gatewayBase}/api/giftvoucher/${encodeURIComponent(
        voucherCode
      )}/${encodeURIComponent(phone)}/`,
      {
        timeout: 12000,
      }
    );

    const codeStr = data?.code !== undefined ? String(data.code) : "";
    if (
      (codeStr === "200" || data?.status === "success") &&
      data?.data?.amount !== undefined
    ) {
      const satang = parseAmountToSatang(data.data.amount);
      if (satang) {
        return {
          ok: true,
          amountSatang: satang,
          amount: fromSatang(satang),
          senderName: data.data.name?.trim() || null,
        };
      }
    }

    if (codeStr && codeStr !== "200") {
      return {
        ok: false,
        error:
          GATEWAY_ERROR_MESSAGES[codeStr] ||
          data?.message ||
          "แลกรับซองของขวัญไม่สำเร็จ",
      };
    }

    if (data?.status && data.status !== "success") {
      return {
        ok: false,
        error: data?.message || "แลกรับซองของขวัญไม่สำเร็จ",
      };
    }
  } catch (err) {
    if (axios.isAxiosError(err)) {
      const resp = err.response?.data as
        | { code?: string | number; message?: string; status?: string }
        | undefined;
      const codeStr = resp?.code !== undefined ? String(resp.code) : "";
      if (codeStr && codeStr !== "200" && GATEWAY_ERROR_MESSAGES[codeStr]) {
        return {
          ok: false,
          error: GATEWAY_ERROR_MESSAGES[codeStr],
        };
      }
    }
    console.warn(
      "TrueMoney primary gateway unavailable, switching to fallback proxy."
    );
  }

  // 2. Fallback: hertz-server proxy (POST { mobile, voucher })
  try {
    const { data: proxyData } = await axios.post<{
      status?: { code?: string; message?: string };
      data?: {
        my_ticket?: { amount_baht?: string | number };
        owner_profile?: { full_name?: string };
      };
    }>(
      fallbackProxyUrl,
      {
        mobile: phone,
        voucher: voucherCode,
      },
      {
        headers: {
          "content-type": "application/json",
          "user-agent": "multilabxxxxxxxx",
        },
        timeout: 12000,
      }
    );

    if (
      proxyData?.status?.code === "SUCCESS" &&
      proxyData?.data?.my_ticket?.amount_baht !== undefined
    ) {
      const satang = parseAmountToSatang(proxyData.data.my_ticket.amount_baht);
      if (satang) {
        return {
          ok: true,
          amountSatang: satang,
          amount: fromSatang(satang),
          senderName: proxyData.data.owner_profile?.full_name?.trim() || null,
        };
      }
    }

    const code = proxyData?.status?.code ?? "";
    if (code && code !== "SUCCESS") {
      return {
        ok: false,
        error:
          GATEWAY_ERROR_MESSAGES[code] ||
          proxyData?.status?.message ||
          "แลกรับซองของขวัญไม่สำเร็จ",
      };
    }
  } catch (err) {
    if (axios.isAxiosError(err)) {
      const statusObj = (
        err.response?.data as
          | { status?: { code?: string; message?: string } }
          | undefined
      )?.status;
      if (statusObj?.code) {
        return {
          ok: false,
          error:
            GATEWAY_ERROR_MESSAGES[statusObj.code] ||
            statusObj.message ||
            "แลกรับซองของขวัญไม่สำเร็จ",
        };
      }
    }
  }

  return {
    ok: false,
    error: "ไม่สามารถเชื่อมต่อกับระบบ TrueMoney ได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง",
  };
}
