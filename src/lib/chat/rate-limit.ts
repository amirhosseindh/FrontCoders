import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export interface RateLimitResult {
  success: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const MINUTE_MAX = 10;
const DAY_MAX = 100;
const redisUrl =
  process.env.UPSTASH_REDIS_REST_URL?.trim() ||
  process.env.KV_REST_API_URL?.trim();
const redisToken =
  process.env.UPSTASH_REDIS_REST_TOKEN?.trim() ||
  process.env.KV_REST_API_TOKEN?.trim();

let limiters:
  | { minute: Ratelimit; day: Ratelimit }
  | null
  | undefined;

function getLimiters() {
  if (limiters !== undefined) return limiters;
  if (!redisUrl || !redisToken) {
    limiters = null;
    return limiters;
  }

  const redis = new Redis({ url: redisUrl, token: redisToken });
  limiters = {
    minute: new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(MINUTE_MAX, "1 m"),
      prefix: "frontcoders:chat:minute",
      analytics: false,
    }),
    day: new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(DAY_MAX, "1 d"),
      prefix: "frontcoders:chat:day",
      analytics: false,
    }),
  };
  return limiters;
}

interface MemoryBucket {
  minute: number[];
  day: number[];
}
const memoryBuckets = new Map<string, MemoryBucket>();

function checkMemoryLimit(key: string): RateLimitResult {
  const now = Date.now();
  const bucket = memoryBuckets.get(key) ?? { minute: [], day: [] };
  bucket.minute = bucket.minute.filter((time) => now - time < 60_000);
  bucket.day = bucket.day.filter((time) => now - time < 86_400_000);

  if (bucket.minute.length >= MINUTE_MAX) {
    return {
      success: false,
      remaining: 0,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((bucket.minute[0] + 60_000 - now) / 1000)
      ),
    };
  }
  if (bucket.day.length >= DAY_MAX) {
    return {
      success: false,
      remaining: 0,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((bucket.day[0] + 86_400_000 - now) / 1000)
      ),
    };
  }

  bucket.minute.push(now);
  bucket.day.push(now);
  memoryBuckets.set(key, bucket);

  if (memoryBuckets.size > 1000) {
    for (const [bucketKey, value] of memoryBuckets) {
      if (value.day.length === 0 || now - value.day[value.day.length - 1] >= 86_400_000) {
        memoryBuckets.delete(bucketKey);
      }
    }
  }

  return {
    success: true,
    remaining: Math.min(
      MINUTE_MAX - bucket.minute.length,
      DAY_MAX - bucket.day.length
    ),
    retryAfterSeconds: 0,
  };
}

function unavailableResult(): RateLimitResult {
  return { success: false, remaining: 0, retryAfterSeconds: 60 };
}

/** Production never falls back to per-instance memory counters. */
export async function checkRateLimitAsync(
  key: string
): Promise<RateLimitResult> {
  const configured = getLimiters();
  if (!configured) {
    return process.env.NODE_ENV === "production"
      ? unavailableResult()
      : checkMemoryLimit(key);
  }

  try {
    const minute = await configured.minute.limit(key);
    if (!minute.success) {
      return {
        success: false,
        remaining: 0,
        retryAfterSeconds: Math.max(
          1,
          Math.ceil((minute.reset - Date.now()) / 1000)
        ),
      };
    }

    const day = await configured.day.limit(key);
    if (!day.success) {
      return {
        success: false,
        remaining: 0,
        retryAfterSeconds: Math.max(
          1,
          Math.ceil((day.reset - Date.now()) / 1000)
        ),
      };
    }

    return {
      success: true,
      remaining: Math.min(minute.remaining, day.remaining),
      retryAfterSeconds: 0,
    };
  } catch (error) {
    console.error("[rate-limit] Upstash request failed:", error);
    return process.env.NODE_ENV === "production"
      ? unavailableResult()
      : checkMemoryLimit(key);
  }
}

/** Use proxy-provided client IP headers; do not trust arbitrary forwarded values. */
export function getClientIp(request: Request): string {
  const trustedProxyIp =
    request.headers.get("x-real-ip") ??
    request.headers.get("cf-connecting-ip");
  if (trustedProxyIp?.trim()) return trustedProxyIp.trim().slice(0, 64);

  // Avoid trusting a client-controlled X-Forwarded-For value as an identity.
  return "unknown";
}
