import "server-only";
import { prisma } from "@/lib/prisma";

export const ONLINE_WINDOW_MS = 120_000; // 2 minutes
export const STALE_SESSION_MS = 10 * 60_000; // 10 minutes
export const HEARTBEAT_INTERVAL_SEC = 60;
const CLEANUP_COOLDOWN_MS = 60_000;

const MAX_SESSION_ID_LENGTH = 80;
const MAX_HWID_LENGTH = 128;

const globalState = globalThis as typeof globalThis & {
  __summerLastSessionCleanupMs?: number;
};

export function normalizeSessionId(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_SESSION_ID_LENGTH) return null;
  if (!/^[a-zA-Z0-9-]+$/.test(trimmed)) return null;
  return trimmed;
}

export function normalizeRobloxUserId(raw: unknown): string | null {
  if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) {
    return String(Math.floor(raw));
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (/^\d{1,20}$/.test(trimmed) && trimmed !== "0") {
      return trimmed;
    }
  }
  return null;
}

async function pruneStaleSessionsIfDue() {
  const now = Date.now();
  const last = globalState.__summerLastSessionCleanupMs ?? 0;
  if (now - last < CLEANUP_COOLDOWN_MS) return;
  globalState.__summerLastSessionCleanupMs = now;

  try {
    await prisma.scriptSession.deleteMany({
      where: {
        lastPingAt: { lt: new Date(now - STALE_SESSION_MS) },
      },
    });
  } catch {
    // Non-fatal background cleanup
  }
}

export async function upsertScriptSession({
  sessionId,
  scriptId,
  licenseKeyId,
  robloxUserId,
  hwid,
}: {
  sessionId: string;
  scriptId: string;
  licenseKeyId: string | null;
  robloxUserId: string;
  hwid: string | null;
}): Promise<void> {
  const now = new Date();
  const safeHwid = hwid ? hwid.trim().slice(0, MAX_HWID_LENGTH) || null : null;

  await prisma.scriptSession.upsert({
    where: { sessionId },
    update: {
      scriptId,
      licenseKeyId,
      robloxUserId,
      hwid: safeHwid,
      lastPingAt: now,
    },
    create: {
      sessionId,
      scriptId,
      licenseKeyId,
      robloxUserId,
      hwid: safeHwid,
      lastPingAt: now,
    },
  });

  void pruneStaleSessionsIfDue();
}
