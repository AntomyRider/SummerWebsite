import "server-only";
import zlib from "node:zlib";
import { prisma } from "@/lib/prisma";

type CachedScriptEntry = {
  sha: string | null;
  updatedAtMs: number;
  gzip: Buffer;
  raw?: Buffer;
  lastAccessMs: number;
};

const MAX_CACHE_ENTRIES = 50;

const globalCache = globalThis as typeof globalThis & {
  __summerScriptCache?: Map<string, CachedScriptEntry>;
};

const scriptCache =
  globalCache.__summerScriptCache ??
  (globalCache.__summerScriptCache = new Map<string, CachedScriptEntry>());

function evictOldestIfNeeded() {
  if (scriptCache.size <= MAX_CACHE_ENTRIES) return;
  let oldestKey: string | null = null;
  let oldestTime = Infinity;
  for (const [key, entry] of scriptCache) {
    if (entry.lastAccessMs < oldestTime) {
      oldestTime = entry.lastAccessMs;
      oldestKey = key;
    }
  }
  if (oldestKey) {
    scriptCache.delete(oldestKey);
  }
}

export async function getCachedScriptPayload({
  scriptId,
  lastCommitSha,
  updatedAtMs,
  asGzip,
}: {
  scriptId: string;
  lastCommitSha: string | null;
  updatedAtMs: number;
  asGzip: boolean;
}): Promise<Buffer | null> {
  const now = Date.now();
  let entry = scriptCache.get(scriptId);

  const isFresh =
    entry !== undefined &&
    entry.sha === lastCommitSha &&
    entry.updatedAtMs === updatedAtMs;

  if (!isFresh) {
    const row = await prisma.script.findUnique({
      where: { id: scriptId },
      select: { contentGzip: true },
    });

    if (!row?.contentGzip || row.contentGzip.byteLength === 0) {
      scriptCache.delete(scriptId);
      return null;
    }

    entry = {
      sha: lastCommitSha,
      updatedAtMs,
      gzip: Buffer.from(row.contentGzip),
      lastAccessMs: now,
    };
    scriptCache.set(scriptId, entry);
    evictOldestIfNeeded();
  }

  entry!.lastAccessMs = now;

  if (asGzip) {
    return entry!.gzip;
  }

  if (!entry!.raw) {
    entry!.raw = zlib.gunzipSync(entry!.gzip);
  }
  return entry!.raw;
}
