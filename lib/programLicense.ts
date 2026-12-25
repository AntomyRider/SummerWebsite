import type { BadgeVariant } from "@/components/ui/badge";

export const PROGRAM_RESET_COOLDOWN_HOURS = 24;
export const PROGRAM_HEARTBEAT_INTERVAL_SEC = 60;

export const PROGRAM_ACTIONS = [
  "STATUS",
  "REDEEM",
  "RESET_HWID",
  "HEARTBEAT",
  "OFFLINE",
] as const;

export type ProgramAction = (typeof PROGRAM_ACTIONS)[number];

export function isProgramAction(value: string): value is ProgramAction {
  return (PROGRAM_ACTIONS as readonly string[]).includes(value);
}

export const PROGRAM_ACTION_META: Record<
  ProgramAction,
  { label: string; variant: BadgeVariant }
> = {
  STATUS: { label: "ตรวจสอบ", variant: "neutral" },
  REDEEM: { label: "เปิดใช้งาน", variant: "info" },
  RESET_HWID: { label: "รีเซ็ต HWID", variant: "orange" },
  HEARTBEAT: { label: "Heartbeat", variant: "success" },
  OFFLINE: { label: "ปิดโปรแกรม", variant: "neutral" },
};

export const PROGRAM_LOG_RESULTS = [
  "OK",
  "INVALID_KEY",
  "WRONG_TYPE",
  "KEY_EXPIRED",
  "KEY_BANNED",
  "MISSING_KEY",
  "MISSING_HWID",
  "HWID_MISMATCH",
  "NO_HWID_BOUND",
  "RESET_COOLDOWN",
  "RATE_LIMITED",
] as const;

export type ProgramLogResult = (typeof PROGRAM_LOG_RESULTS)[number];

export function isProgramLogResult(value: string): value is ProgramLogResult {
  return (PROGRAM_LOG_RESULTS as readonly string[]).includes(value);
}

export const PROGRAM_LOG_RESULT_META: Record<
  ProgramLogResult,
  { label: string; variant: BadgeVariant }
> = {
  OK: { label: "สำเร็จ", variant: "success" },
  INVALID_KEY: { label: "คีย์ไม่ถูกต้อง", variant: "danger" },
  WRONG_TYPE: { label: "ประเภทคีย์ผิด", variant: "warning" },
  KEY_EXPIRED: { label: "คีย์หมดอายุ", variant: "warning" },
  KEY_BANNED: { label: "คีย์ถูกแบน", variant: "danger" },
  MISSING_KEY: { label: "ไม่พบคีย์", variant: "warning" },
  MISSING_HWID: { label: "ไม่พบ HWID", variant: "warning" },
  HWID_MISMATCH: { label: "HWID ไม่ตรง", variant: "danger" },
  NO_HWID_BOUND: { label: "ยังไม่ผูก HWID", variant: "neutral" },
  RESET_COOLDOWN: { label: "ติด Cooldown", variant: "orange" },
  RATE_LIMITED: { label: "ถี่เกินไป", variant: "orange" },
};

export type AuthKeyDetails = {
  code: string;
  isActive: boolean;
  isActivated: boolean;
  durationDays: number;
  remainingDays: number;
  remainingSeconds: number;
  activatedAt: string | null;
  expiresAt: string | null;
};

export type ProgramLogDTO = {
  id: string;
  licenseKeyId: string | null;
  keyMasked: string | null;
  hwid: string | null;
  appVersion: string | null;
  action: ProgramAction;
  result: ProgramLogResult;
  message: string | null;
  durationMs: number;
  createdAt: string;
};

export type ProgramVersionStatDTO = {
  version: string;
  count: number;
};

export type ProgramOverviewDTO = {
  onlineMachines: number;
  totalKeys: number;
  activeKeys: number;
  unusedKeys: number;
  expiredKeys: number;
  bannedKeys: number;
  checks24h: number;
  redeems24h: number;
  resets24h: number;
  failed24h: number;
  versions: ProgramVersionStatDTO[];
  failureBreakdown: Array<{ result: ProgramLogResult; count: number }>;
};

export function formatCooldownTH(totalSeconds: number): string {
  const safe = Math.max(1, Math.ceil(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;

  if (hours > 0 && minutes > 0) return `${hours} ชม. ${minutes} นาที`;
  if (hours > 0) return `${hours} ชม.`;
  if (minutes > 0) return `${minutes} นาที`;
  return `${seconds} วินาที`;
}
