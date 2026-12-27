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

/** Production must never fall back to per-instance memory counters. */
export async function checkRateLimitAsync(
  key: string
): Promise<RateLimitResult> {
  const configured = getLimiters();
  if (!configured) {
    return {
      success: false,
      remaining: 0,
      retryAfterSeconds: 60,
    };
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
    return {
      success: false,
      remaining: 0,
      retryAfterSeconds: 60,
    };
  }
}

/** Vercel/Next.js proxy headers; the first forwarded address is the client IP. */
export function getClientIp(request: Request): string {
  const trustedProxyIp =
    request.headers.get("x-real-ip") ??
    request.headers.get("cf-connecting-ip");
  if (trustedProxyIp?.trim()) return trustedProxyIp.trim().slice(0, 64);

  const forwardedFor = request.headers.get("x-forwarded-for");
  const forwardedParts = forwardedFor?.split(",");
  const lastForwarded = forwardedParts?.[forwardedParts.length - 1]?.trim();
  return lastForwarded ? lastForwarded.slice(0, 64) : "unknown";
}
