import { createHmac, timingSafeEqual } from "crypto";

/**
 * Google reCAPTCHA v3 — اعتبارسنجی سمت سرور + کوکی نشست کوتاه‌مدت.
 *
 * الگو دقیقاً مثل Turnstile موجود (`turnstile.ts`) است، با یک تفاوت:
 * reCAPTCHA v3 نامرئی است و توکنش بعد از اعتبارسنجی فقط یک‌بار مصرف می‌شود؛
 * برای اینکه کاربر در هر پیام دوباره CAPTCHA اجرا نکند، بعد از اولین
 * اعتبارسنجی موفق یک کوکی HttpOnly امضاشده (۳۰ دقیقه) صادر می‌کنیم و
 * درخواست‌های بعدی همان نشست بدون اجرای مجدد reCAPTCHA عبور می‌کنند.
 *
 * متغیرها:
 *  RECAPTCHA_SECRET_KEY        — فقط سرور (Vercel / .env.local)
 *  RECAPTCHA_SCORE_THRESHOLD   — اختیاری؛ پیش‌فرض 0.5
 *  RECAPTCHA_EXPECTED_ACTION   — اختیاری؛ پیش‌فرض "chat"
 */

const VERIFY_URL = "https://www.google.com/recaptcha/api/siteverify";

export const RECAPTCHA_COOKIE_NAME = "fc-chat-verified";
export const RECAPTCHA_COOKIE_MAX_AGE_SECONDS = 30 * 60;

const DEFAULT_SCORE_THRESHOLD = 0.5;
const DEFAULT_EXPECTED_ACTION = "chat";

export function getRecaptchaSecretKey(): string | undefined {
  return process.env.RECAPTCHA_SECRET_KEY?.trim() || undefined;
}

export function isRecaptchaConfigured(): boolean {
  return Boolean(getRecaptchaSecretKey());
}

function getScoreThreshold(): number {
  const raw = process.env.RECAPTCHA_SCORE_THRESHOLD?.trim();
  if (!raw) return DEFAULT_SCORE_THRESHOLD;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 && value <= 1
    ? value
    : DEFAULT_SCORE_THRESHOLD;
}

function getExpectedAction(): string {
  return process.env.RECAPTCHA_EXPECTED_ACTION?.trim() || DEFAULT_EXPECTED_ACTION;
}

interface RecaptchaVerifyResponse {
  success?: boolean;
  score?: number;
  action?: string;
  hostname?: string;
  "error-codes"?: string[];
}

/**
 * اعتبارسنجی توکن reCAPTCHA v3 سمت سرور.
 *
 * رفتار بدون کلید، دقیقاً مثل Turnstile است:
 *  - در production اگر Secret Key تنظیم نشده باشد → رد می‌شود (fail-closed)
 *  - در development بدون کلید → عبور می‌کند تا توسعه لوکال گیر نکند
 */
export async function verifyRecaptcha(
  token: string | null | undefined,
  remoteIp?: string
): Promise<boolean> {
  const secret = getRecaptchaSecretKey();

  if (!secret) return process.env.NODE_ENV !== "production";
  if (!token || token.length > 4096) return false;

  try {
    const form = new FormData();
    form.append("secret", secret);
    form.append("response", token);
    if (remoteIp && remoteIp !== "unknown") {
      form.append("remoteip", remoteIp);
    }

    const response = await fetch(VERIFY_URL, {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    if (!response.ok) return false;

    const result = (await response.json()) as RecaptchaVerifyResponse;
    if (result.success !== true) return false;

    const score = typeof result.score === "number" ? result.score : 0;
    if (score < getScoreThreshold()) return false;

    // اگر گوگل action را برگرداند، باید با action مورد انتظار ما یکی باشد.
    if (result.action && result.action !== getExpectedAction()) return false;

    return true;
  } catch (error) {
    console.error("[recaptcha] verification failed:", error);
    return false;
  }
}

/* ── کوکی نشست امضاشده (HMAC با Secret Key) ─────────────────────────── */

function signPayload(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function createVerifiedCookieValue(): string | null {
  const secret = getRecaptchaSecretKey();
  if (!secret) return null;

  const expiresAt = Math.floor(Date.now() / 1000) + RECAPTCHA_COOKIE_MAX_AGE_SECONDS;
  const payload = String(expiresAt);
  return `${payload}.${signPayload(payload, secret)}`;
}

export function isVerifiedCookieValid(value: string | undefined | null): boolean {
  const secret = getRecaptchaSecretKey();
  if (!secret || !value) return false;

  const dotIndex = value.lastIndexOf(".");
  if (dotIndex <= 0) return false;

  const payload = value.slice(0, dotIndex);
  const signature = value.slice(dotIndex + 1);
  const expiresAt = Number(payload);
  if (!Number.isFinite(expiresAt)) return false;
  if (Math.floor(Date.now() / 1000) > expiresAt) return false;

  const expected = signPayload(payload, secret);
  const givenBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (givenBuffer.length !== expectedBuffer.length) return false;
  return timingSafeEqual(givenBuffer, expectedBuffer);
}

export function buildVerifiedCookieHeader(value: string): string {
  const secure =
    process.env.NODE_ENV === "production" ? "; Secure" : "";
  return [
    `${RECAPTCHA_COOKIE_NAME}=${value}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${RECAPTCHA_COOKIE_MAX_AGE_SECONDS}`,
    secure,
  ].join("; ");
}

/** خواندن یک کوکی از هدر Cookie درخواست ورودی. */
export function readCookie(
  cookieHeader: string | null | undefined,
  name: string
): string | undefined {
  if (!cookieHeader) return undefined;
  for (const part of cookieHeader.split(";")) {
    const trimmed = part.trim();
    if (trimmed.startsWith(`${name}=`)) {
      return decodeURIComponent(trimmed.slice(name.length + 1));
    }
  }
  return undefined;
}
