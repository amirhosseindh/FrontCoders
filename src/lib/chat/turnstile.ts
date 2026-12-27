/**
 * تأیید انسان بودن کاربر با Cloudflare Turnstile (سمت سرور).
 *
 * جریان: ویجت Turnstile در مرورگر یک توکن یک‌بارمصرف می‌سازد →
 * فرانت‌اند آن را همراه پیام به /api/chat می‌فرستد →
 * سرور اینجا توکن را با Secret Key نزد Cloudflare تأیید می‌کند.
 *
 * متغیرها:
 *  TURNSTILE_SECRET_KEY        — کلید مخفی (فقط سرور، در Vercel)
 *  NEXT_PUBLIC_TURNSTILE_SITE_KEY — کلید عمومی سایت (در مرورگر)
 *
 * رفتار وقتی پیکربندی نشده:
 *  - اگر هیچ‌کدام از دو کلید ست نشده باشد، تأیید رد می‌شود (fail-closed)
 *    تا چت‌بات بدون محافظت در پروداکشن باز نماند؛ پاسخ راهنما برگردانده می‌شود.
 *  - در محیط توسعه لوکال اگر TURNSTILE_SECRET_KEY خالی باشد، عبور داده می‌شود
 *    تا کار روی لوکال سخت نشود (NODE_ENV !== production).
 */

const VERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export function isTurnstileConfigured(): boolean {
  return Boolean(process.env.TURNSTILE_SECRET_KEY?.trim());
}

export async function verifyTurnstile(
  token: string | null | undefined,
  remoteIp?: string
): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();

  if (!secret) {
    // بدون کلید: در پروداکشن رد کن، در توسعه لوکال اجازه بده.
    return process.env.NODE_ENV !== "production";
  }

  if (!token) return false;

  try {
    const form = new FormData();
    form.append("secret", secret);
    form.append("response", token);
    if (remoteIp && remoteIp !== "unknown") {
      form.append("remoteip", remoteIp);
    }

    const res = await fetch(VERIFY_URL, {
      method: "POST",
      body: form,
    });

    if (!res.ok) return false;

    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch (error) {
    console.error("[turnstile] verify failed:", error);
    return false;
  }
}
