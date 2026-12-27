import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

/**
 * محدودسازی درخواست چت‌بات با Upstash Redis (@upstash/ratelimit).
 *
 * معماری پروژه: شمارش درخواست‌ها در Redis ابری نگه داشته می‌شود تا
 * روی Vercel (چند نمونه سرور) هم دقیق کار کند — برخلاف شمارنده حافظه‌ای
 * که بین نمونه‌ها مشترک نیست.
 *
 * متغیرها (یکی از دو جفت):
 *  UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN   (استاندارد Upstash)
 *  KV_REST_API_URL + KV_REST_API_TOKEN                 (نام‌هایی که Vercel/Upstash می‌سازد)
 *
 * اگر هیچ‌کدام ست نشده باشد، به‌صورت خودکار به شمارنده حافظه‌ای
 * داخلی برمی‌گردد (best-effort) تا سایت بدون Upstash هم بالا بیاید.
 *
 * قابل تنظیم:
 *  CHAT_RATE_LIMIT_MAX       — حداکثر درخواست در پنجره (پیش‌فرض ۲۰)
 *  CHAT_RATE_LIMIT_WINDOW_MS — طول پنجره میلی‌ثانیه (پیش‌فرض ۶۰ ثانیه)
 */

export interface RateLimitResult {
  success: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const MAX_REQUESTS = Number(process.env.CHAT_RATE_LIMIT_MAX ?? 20);
const WINDOW_MS = Number(process.env.CHAT_RATE_LIMIT_WINDOW_MS ?? 60_000);

function getUpstashConfig() {
  const url =
    process.env.UPSTASH_REDIS_REST_URL?.trim() ||
    process.env.KV_REST_API_URL?.trim();
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN?.trim() ||
    process.env.KV_REST_API_TOKEN?.trim();
  return url && token ? { url, token } : null;
}

let cachedLimiter: Ratelimit | null | undefined;

function getUpstashLimiter(): Ratelimit | null {
  if (cachedLimiter !== undefined) return cachedLimiter;
  const config = getUpstashConfig();
  if (!config) {
    cachedLimiter = null;
    return null;
  }
  const redis = new Redis({ url: config.url, token: config.token });
  cachedLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(MAX_REQUESTS, `${WINDOW_MS} ms`),
    prefix: "frontcoders:chat",
    analytics: false,
  });
  return cachedLimiter;
}

// ── فال‌بک حافظه‌ای (وقتی Upstash پیکربندی نشده) ────────────────────
interface Bucket {
  count: number;
  resetAt: number;
}
const buckets = new Map<string, Bucket>();

function checkMemoryLimit(key: string): RateLimitResult {
  const now = Date.now();
  if (buckets.size >= 1000) {
    for (const [k, b] of buckets) {
      if (b.resetAt <= now) buckets.delete(k);
    }
  }
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { success: true, remaining: MAX_REQUESTS - 1, retryAfterSeconds: 0 };
  }
  if (existing.count >= MAX_REQUESTS) {
    return {
      success: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  existing.count += 1;
  return {
    success: true,
    remaining: MAX_REQUESTS - existing.count,
    retryAfterSeconds: 0,
  };
}

/**
 * بررسی و ثبت یک درخواست برای شناسه داده‌شده (معمولاً IP کاربر).
 * اول Upstash؛ اگر خطا داد یا پیکربندی نبود، حافظه داخلی.
 */
export async function checkRateLimitAsync(
  key: string
): Promise<RateLimitResult> {
  const limiter = getUpstashLimiter();
  if (!limiter) return checkMemoryLimit(key);

  try {
    const result = await limiter.limit(key);
    return {
      success: result.success,
      remaining: result.remaining,
      retryAfterSeconds: result.success
        ? 0
        : Math.max(1, Math.ceil((result.reset - Date.now()) / 1000)),
    };
  } catch (error) {
    console.error("[rate-limit] upstash failed, falling back to memory:", error);
    return checkMemoryLimit(key);
  }
}

/** نسخه همگام قدیمی — برای سازگاری (فقط حافظه‌ای) */
export function checkRateLimit(key: string): RateLimitResult {
  return checkMemoryLimit(key);
}

/** استخراج IP از هدرهای استاندارد Vercel/Next.js */
export function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const first = forwardedFor.split(",")[0]?.trim();
    if (first) return first;
  }
  return (
    request.headers.get("x-real-ip") ??
    request.headers.get("cf-connecting-ip") ??
    "unknown"
  );
}
