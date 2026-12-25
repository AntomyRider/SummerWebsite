import crypto from "node:crypto";

export const DEFAULT_KEY_PREFIX = "SUMMER";
export const KEY_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const KEY_SEGMENTS = 3;
export const KEY_SEGMENT_LENGTH = 4;
export const MAX_KEY_NAME_LENGTH = 80;
export const MAX_KEY_PREFIX_LENGTH = 16;
export const MAX_GENERATE_COUNT = 500;
export const MAX_DURATION_DAYS = 3650;

export const KEY_TYPES = ["PROGRAM", "SCRIPT"] as const;
export type KeyType = (typeof KEY_TYPES)[number];

export const LICENSE_KEY_STATUSES = [
  "UNUSED",
  "ACTIVE",
  "EXPIRED",
  "BANNED",
] as const;

export type LicenseKeyStatus = (typeof LICENSE_KEY_STATUSES)[number];

export function isKeyType(value: string): value is KeyType {
  return (KEY_TYPES as readonly string[]).includes(value);
}

export function isLicenseKeyStatus(value: string): value is LicenseKeyStatus {
  return (LICENSE_KEY_STATUSES as readonly string[]).includes(value);
}

export type KeyBatchCreator = {
  id: string;
  username: string;
  discordId: string;
  avatar: string | null;
};

export type LicenseKeyDTO = {
  id: string;
  key: string;
  type: KeyType;
  durationDays: number;
  status: LicenseKeyStatus;
  hwid: string | null;
  redeemedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
};

export type KeyBatchScript = {
  id: string;
  name: string;
  slug: string;
};

export type LicenseKeyWithBatchDTO = LicenseKeyDTO & {
  batch: {
    id: string;
    name: string;
    prefix: string;
    scriptId: string | null;
    script: KeyBatchScript | null;
  };
};

export type KeyBatchDTO = {
  id: string;
  name: string;
  prefix: string;
  type: KeyType;
  scriptId: string | null;
  script: KeyBatchScript | null;
  durationDays: number;
  count: number;
  createdBy: KeyBatchCreator;
  createdAt: string;
};

export type KeyBatchDetailDTO = KeyBatchDTO & {
  keys: LicenseKeyDTO[];
};

export type GenerateKeysPayload = {
  name: string;
  prefix?: string;
  type?: KeyType;
  scriptId?: string | null;
  durationDays: number;
  count: number;
};

export type ManualLicenseKeyPayload = {
  key: string;
  name?: string;
  type: KeyType;
  scriptId?: string | null;
  durationDays: number;
  status?: LicenseKeyStatus;
  expiresAt?: string | null;
  hwid?: string | null;
};

export const MAX_CUSTOM_KEY_LENGTH = 120;
export const MAX_HWID_LENGTH = 128;

type KeyBatchRecord = {
  id: string;
  name: string;
  prefix: string;
  type: KeyType;
  scriptId: string | null;
  script: KeyBatchScript | null;
  durationDays: number;
  count: number;
  createdBy: KeyBatchCreator;
  createdAt: Date;
};

type LicenseKeyRecord = {
  id: string;
  key: string;
  type: KeyType;
  durationDays: number;
  status: LicenseKeyStatus;
  hwid: string | null;
  redeemedAt: Date | null;
  expiresAt: Date | null;
  createdAt: Date;
};

type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export function normalizePrefix(raw?: string | null): string {
  if (!raw) return DEFAULT_KEY_PREFIX;
  const cleaned = raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]+/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned || DEFAULT_KEY_PREFIX;
}

function randomSegment(length: number): string {
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += KEY_ALPHABET[bytes[i] % KEY_ALPHABET.length];
  }
  return out;
}

export function generateSingleKey(prefix: string): string {
  const segments = Array.from({ length: KEY_SEGMENTS }, () =>
    randomSegment(KEY_SEGMENT_LENGTH)
  );
  return `${prefix}-${segments.join("-")}`;
}

export function generateUniqueKeys(prefix: string, count: number): string[] {
  const safePrefix = normalizePrefix(prefix);
  const generated = new Set<string>();
  while (generated.size < count) {
    generated.add(generateSingleKey(safePrefix));
  }
  return Array.from(generated);
}

export function serializeKeyBatch(batch: KeyBatchRecord): KeyBatchDTO {
  return {
    id: batch.id,
    name: batch.name,
    prefix: batch.prefix,
    type: batch.type,
    scriptId: batch.scriptId,
    script: batch.script,
    durationDays: batch.durationDays,
    count: batch.count,
    createdBy: batch.createdBy,
    createdAt: batch.createdAt.toISOString(),
  };
}

export function serializeLicenseKey(item: LicenseKeyRecord): LicenseKeyDTO {
  return {
    id: item.id,
    key: item.key,
    type: item.type,
    durationDays: item.durationDays,
    status: item.status,
    hwid: item.hwid,
    redeemedAt: item.redeemedAt ? item.redeemedAt.toISOString() : null,
    expiresAt: item.expiresAt ? item.expiresAt.toISOString() : null,
    createdAt: item.createdAt.toISOString(),
  };
}

export function serializeKeyBatchDetail(
  batch: KeyBatchRecord & { keys: LicenseKeyRecord[] }
): KeyBatchDetailDTO {
  return {
    ...serializeKeyBatch(batch),
    keys: batch.keys.map(serializeLicenseKey),
  };
}

export function validateGenerateKeysInput(
  body: unknown
): ValidationResult<{
  name: string;
  prefix: string;
  type: KeyType;
  scriptId: string | null;
  durationDays: number;
  count: number;
}> {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  const record = body as Record<string, unknown>;

  if (typeof record.name !== "string") {
    return { ok: false, error: "Key name is required." };
  }
  const name = record.name.trim();
  if (!name) {
    return { ok: false, error: "Key name cannot be empty." };
  }
  if (name.length > MAX_KEY_NAME_LENGTH) {
    return {
      ok: false,
      error: `Key name must be at most ${MAX_KEY_NAME_LENGTH} characters.`,
    };
  }

  let prefix = DEFAULT_KEY_PREFIX;
  if (record.prefix !== undefined && record.prefix !== null) {
    if (typeof record.prefix !== "string") {
      return { ok: false, error: "Prefix must be a string." };
    }
    if (record.prefix.trim().length > MAX_KEY_PREFIX_LENGTH) {
      return {
        ok: false,
        error: `Prefix must be at most ${MAX_KEY_PREFIX_LENGTH} characters.`,
      };
    }
    prefix = normalizePrefix(record.prefix);
  }

  let type: KeyType = "SCRIPT";
  if (record.type !== undefined && record.type !== null) {
    if (typeof record.type !== "string" || !isKeyType(record.type)) {
      return { ok: false, error: "type must be 'PROGRAM' or 'SCRIPT'." };
    }
    type = record.type;
  }

  const durationDays = Number(record.durationDays);
  if (
    !Number.isInteger(durationDays) ||
    durationDays < 1 ||
    durationDays > MAX_DURATION_DAYS
  ) {
    return {
      ok: false,
      error: `durationDays must be an integer between 1 and ${MAX_DURATION_DAYS}.`,
    };
  }

  const count = Number(record.count);
  if (!Number.isInteger(count) || count < 1 || count > MAX_GENERATE_COUNT) {
    return {
      ok: false,
      error: `count must be an integer between 1 and ${MAX_GENERATE_COUNT}.`,
    };
  }

  let scriptId: string | null = null;
  if (record.scriptId !== undefined && record.scriptId !== null) {
    if (typeof record.scriptId !== "string") {
      return { ok: false, error: "scriptId must be a string." };
    }
    const trimmedScriptId = record.scriptId.trim();
    scriptId = trimmedScriptId || null;
  }

  if (type === "SCRIPT" && !scriptId) {
    return {
      ok: false,
      error: "กรุณาเลือกสคริปต์ / เกมสำหรับคีย์สคริปต์",
    };
  }
  if (type === "PROGRAM") {
    scriptId = null;
  }

  return {
    ok: true,
    data: { name, prefix, type, scriptId, durationDays, count },
  };
}

export function validateManualLicenseKeyInput(
  body: unknown
): ValidationResult<{
  key: string;
  name: string;
  type: KeyType;
  scriptId: string | null;
  durationDays: number;
  status: LicenseKeyStatus;
  expiresAt: Date | null;
  hwid: string | null;
}> {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "ข้อมูลคำขอไม่ถูกต้อง" };
  }

  const record = body as Record<string, unknown>;

  if (typeof record.key !== "string") {
    return { ok: false, error: "กรุณาระบุรหัสคีย์" };
  }
  const key = record.key.trim();
  if (!key) {
    return { ok: false, error: "กรุณาระบุรหัสคีย์" };
  }
  if (key.length > MAX_CUSTOM_KEY_LENGTH) {
    return {
      ok: false,
      error: `รหัสคีย์ต้องไม่เกิน ${MAX_CUSTOM_KEY_LENGTH} ตัวอักษร`,
    };
  }
  if (/\s/.test(key)) {
    return { ok: false, error: "รหัสคีย์ต้องไม่มีช่องว่าง" };
  }

  const rawName = typeof record.name === "string" ? record.name.trim() : "";
  const name = rawName || "ย้ายจากเว็บเก่า";
  if (name.length > MAX_KEY_NAME_LENGTH) {
    return {
      ok: false,
      error: `ชื่อชุดคีย์ต้องไม่เกิน ${MAX_KEY_NAME_LENGTH} ตัวอักษร`,
    };
  }

  if (typeof record.type !== "string" || !isKeyType(record.type)) {
    return { ok: false, error: "ประเภทคีย์ไม่ถูกต้อง" };
  }
  const type: KeyType = record.type;

  let expiresAt: Date | null = null;
  if (
    record.expiresAt !== undefined &&
    record.expiresAt !== null &&
    String(record.expiresAt).trim() !== ""
  ) {
    const parsedDate = new Date(String(record.expiresAt));
    if (Number.isNaN(parsedDate.getTime())) {
      return { ok: false, error: "วันหมดอายุไม่ถูกต้อง" };
    }
    expiresAt = parsedDate;
  }

  let status: LicenseKeyStatus = expiresAt
    ? expiresAt.getTime() < Date.now()
      ? "EXPIRED"
      : "ACTIVE"
    : "UNUSED";
  if (record.status !== undefined && record.status !== null) {
    if (typeof record.status !== "string" || !isLicenseKeyStatus(record.status)) {
      return { ok: false, error: "สถานะคีย์ไม่ถูกต้อง" };
    }
    status = record.status;
  }

  const durationDays = Number(record.durationDays);
  if (
    !Number.isInteger(durationDays) ||
    durationDays < 1 ||
    durationDays > MAX_DURATION_DAYS
  ) {
    return {
      ok: false,
      error: `จำนวนวันต้องเป็นจำนวนเต็มระหว่าง 1–${MAX_DURATION_DAYS}`,
    };
  }

  let hwid: string | null = null;
  if (record.hwid !== undefined && record.hwid !== null) {
    if (typeof record.hwid !== "string") {
      return { ok: false, error: "HWID ต้องเป็นข้อความ" };
    }
    const trimmedHwid = record.hwid.trim();
    if (trimmedHwid.length > MAX_HWID_LENGTH) {
      return {
        ok: false,
        error: `HWID ต้องไม่เกิน ${MAX_HWID_LENGTH} ตัวอักษร`,
      };
    }
    hwid = trimmedHwid || null;
  }

  let scriptId: string | null = null;
  if (record.scriptId !== undefined && record.scriptId !== null) {
    if (typeof record.scriptId !== "string") {
      return { ok: false, error: "สคริปต์ไม่ถูกต้อง" };
    }
    scriptId = record.scriptId.trim() || null;
  }

  if (type === "SCRIPT" && !scriptId) {
    return { ok: false, error: "กรุณาเลือกสคริปต์ / เกมสำหรับคีย์สคริปต์" };
  }
  if (type === "PROGRAM") {
    scriptId = null;
  }

  return {
    ok: true,
    data: { key, name, type, scriptId, durationDays, status, expiresAt, hwid },
  };
}
