import "server-only";

type Bucket = {
  hits: number[];
};

const MAX_BUCKETS = 10_000;

const globalStore = globalThis as typeof globalThis & {
  __summerRateLimitBuckets?: Map<string, Bucket>;
};

const buckets =
  globalStore.__summerRateLimitBuckets ??
  (globalStore.__summerRateLimitBuckets = new Map<string, Bucket>());

function pruneOldBuckets(now: number, maxWindowMs: number) {
  if (buckets.size < MAX_BUCKETS) return;
  for (const [key, bucket] of buckets) {
    const alive = bucket.hits.filter((ts) => now - ts < maxWindowMs);
    if (alive.length === 0) {
      buckets.delete(key);
    } else {
      bucket.hits = alive;
    }
  }
}

export function checkRateLimit({
  bucketKey,
  limit,
  windowMs,
}: {
  bucketKey: string;
  limit: number;
  windowMs: number;
}): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  pruneOldBuckets(now, Math.max(windowMs, 60_000));

  const current = buckets.get(bucketKey);
  const hits = current
    ? current.hits.filter((ts) => now - ts < windowMs)
    : [];

  if (hits.length >= limit) {
    const oldest = hits[0] ?? now;
    const retryAfterSec = Math.max(
      1,
      Math.ceil((windowMs - (now - oldest)) / 1000)
    );
    buckets.set(bucketKey, { hits });
    return { allowed: false, retryAfterSec };
  }

  hits.push(now);
  buckets.set(bucketKey, { hits });
  return { allowed: true, retryAfterSec: 0 };
}
