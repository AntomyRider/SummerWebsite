export type TruemoneySettingDTO = {
  id: string;
  enabled: boolean;
  phone: string;
  feePercent: string;
  updatedAt: string;
};

export type BankSettingDTO = {
  id: string;
  enabled: boolean;
  bankName: string;
  accountName: string;
  accountNumber: string;
  promptpayId: string;
  feePercent: string;
  updatedAt: string;
};

export type PaymentSettingsDTO = {
  truemoney: TruemoneySettingDTO;
  bank: BankSettingDTO;
};

export type TruemoneySettingPayload = {
  enabled: boolean;
  phone: string;
  feePercent: string | number;
};

export type BankSettingPayload = {
  enabled: boolean;
  bankName: string;
  accountName: string;
  accountNumber: string;
  promptpayId: string;
  feePercent: string | number;
};

type DecimalLike = {
  toFixed: (fractionDigits?: number) => string;
};

type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

const THAI_PHONE_REGEX = /^0[0-9]{9}$/;
const FEE_REGEX = /^\d+(\.\d{1,2})?$/;

export function normalizeDigits(value: string): string {
  return value.replace(/[^0-9]/g, "");
}

function validateFeePercent(raw: unknown): ValidationResult<string> {
  if (raw === undefined || raw === null || raw === "") {
    return { ok: true, data: "0.00" };
  }
  if (typeof raw !== "string" && typeof raw !== "number") {
    return { ok: false, error: "ค่าธรรมเนียมต้องเป็นตัวเลข" };
  }
  const text = typeof raw === "string" ? raw.trim() : String(raw);
  if (!text) return { ok: true, data: "0.00" };
  if (!FEE_REGEX.test(text)) {
    return {
      ok: false,
      error: "ค่าธรรมเนียมต้องเป็นตัวเลขไม่ติดลบ ทศนิยมไม่เกิน 2 ตำแหน่ง",
    };
  }
  const num = Number(text);
  if (!Number.isFinite(num) || num < 0 || num >= 100) {
    return { ok: false, error: "ค่าธรรมเนียมต้องอยู่ระหว่าง 0 ถึง 99.99%" };
  }
  return { ok: true, data: num.toFixed(2) };
}

/**
 * Calculates integer satang fee and net amount from a gross satang value and feePercent string (e.g. "2.90").
 * Uses basis points (1% = 100 bps, 0.01% = 1 bp) with round-half-up.
 */
export function calculateNetAmountSatang(
  grossSatang: bigint,
  feePercent: string
): { feeSatang: bigint; netSatang: bigint } {
  const [wholePart = "0", fracPart = ""] = feePercent.trim().split(".");
  const paddedFrac = `${fracPart}00`.slice(0, 2);
  const feeBps = BigInt(wholePart) * BigInt(100) + BigInt(paddedFrac);
  if (feeBps <= BigInt(0)) {
    return { feeSatang: BigInt(0), netSatang: grossSatang };
  }
  const feeSatang = (grossSatang * feeBps + BigInt(5000)) / BigInt(10000);
  const netSatang =
    grossSatang > feeSatang ? grossSatang - feeSatang : BigInt(0);
  return { feeSatang, netSatang };
}

export function serializeTruemoneySetting(row: {
  id: string;
  enabled: boolean;
  phone: string | null;
  feePercent: DecimalLike;
  updatedAt: Date;
}): TruemoneySettingDTO {
  return {
    id: row.id,
    enabled: row.enabled,
    phone: row.phone ?? "",
    feePercent: row.feePercent.toFixed(2),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function serializeBankSetting(row: {
  id: string;
  enabled: boolean;
  bankName: string | null;
  accountName: string | null;
  accountNumber: string | null;
  promptpayId: string | null;
  feePercent: DecimalLike;
  updatedAt: Date;
}): BankSettingDTO {
  return {
    id: row.id,
    enabled: row.enabled,
    bankName: row.bankName ?? "",
    accountName: row.accountName ?? "",
    accountNumber: row.accountNumber ?? "",
    promptpayId: row.promptpayId ?? "",
    feePercent: row.feePercent.toFixed(2),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function validateTruemoneySettingInput(
  raw: unknown
): ValidationResult<{ enabled: boolean; phone: string | null; feePercent: string }> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "ข้อมูลตั้งค่า TrueMoney ไม่ถูกต้อง" };
  }
  const record = raw as Record<string, unknown>;
  if (typeof record.enabled !== "boolean") {
    return { ok: false, error: "enabled ต้องเป็น boolean" };
  }

  const rawPhone = typeof record.phone === "string" ? record.phone.trim() : "";
  const phone = normalizeDigits(rawPhone);

  if (phone && !THAI_PHONE_REGEX.test(phone)) {
    return {
      ok: false,
      error: "เบอร์โทรศัพท์ต้องเป็นตัวเลข 10 หลักขึ้นต้นด้วย 0",
    };
  }

  if (record.enabled && !phone) {
    return {
      ok: false,
      error: "กรุณาระบุเบอร์โทรศัพท์ก่อนเปิดใช้งาน TrueMoney",
    };
  }

  const feeCheck = validateFeePercent(record.feePercent);
  if (!feeCheck.ok) return feeCheck;

  return {
    ok: true,
    data: {
      enabled: record.enabled,
      phone: phone || null,
      feePercent: feeCheck.data,
    },
  };
}

export function validateBankSettingInput(
  raw: unknown
): ValidationResult<{
  enabled: boolean;
  bankName: string | null;
  accountName: string | null;
  accountNumber: string | null;
  promptpayId: string | null;
  feePercent: string;
}> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "ข้อมูลตั้งค่าธนาคารไม่ถูกต้อง" };
  }
  const record = raw as Record<string, unknown>;
  if (typeof record.enabled !== "boolean") {
    return { ok: false, error: "enabled ต้องเป็น boolean" };
  }

  const clean = (v: unknown) =>
    typeof v === "string" ? v.trim() || null : null;

  const bankName = clean(record.bankName);
  const accountName = clean(record.accountName);
  const accountNumber = clean(record.accountNumber);
  const promptpayId = clean(record.promptpayId);

  if (record.enabled && !accountNumber && !promptpayId) {
    return {
      ok: false,
      error: "กรุณาระบุเลขที่บัญชีหรือ PromptPay ID ก่อนเปิดใช้งาน",
    };
  }

  const feeCheck = validateFeePercent(record.feePercent);
  if (!feeCheck.ok) return feeCheck;

  return {
    ok: true,
    data: {
      enabled: record.enabled,
      bankName,
      accountName,
      accountNumber,
      promptpayId,
      feePercent: feeCheck.data,
    },
  };
}
