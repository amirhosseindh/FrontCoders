/**
 * اجرای reCAPTCHA v3 سمت مرورگر (نامرئی، بدون چک‌باکس/تصویر).
 *
 * اسکریپت گوگل فقط یک‌بار لود می‌شود. توکن گرفته‌شده باید همان لحظه به
 * سرور فرستاده شود؛ سرور آن را اعتبارسنجی می‌کند و کوکی نشست صادر می‌کند،
 * پس در پیام‌های بعدی همین نشست نیازی به اجرای دوباره reCAPTCHA نیست.
 */

interface RecaptchaGlobal {
  ready: (callback: () => void) => void;
  execute: (siteKey: string, options: { action: string }) => Promise<string>;
}

declare global {
  interface Window {
    grecaptcha?: RecaptchaGlobal;
  }
}

const SCRIPT_ID = "google-recaptcha-v3";
const DEFAULT_ACTION = "chat";

let scriptPromise: Promise<RecaptchaGlobal | null> | null = null;

function loadRecaptcha(siteKey: string): Promise<RecaptchaGlobal | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (window.grecaptcha) return Promise.resolve(window.grecaptcha);
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve) => {
    let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = SCRIPT_ID;
      script.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(siteKey)}`;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }

    const onLoad = () => resolve(window.grecaptcha ?? null);
    script.addEventListener("load", onLoad, { once: true });
    script.addEventListener(
      "error",
      () => {
        scriptPromise = null;
        resolve(null);
      },
      { once: true }
    );
    // اگر اسکریپت قبلاً لود شده ولی رویداد load گذشته باشد:
    if (window.grecaptcha) onLoad();
  });

  return scriptPromise;
}

export function getRecaptchaSiteKey(): string | undefined {
  return process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY?.trim() || undefined;
}

/** آیا reCAPTCHA در کلاینت پیکربندی شده است؟ (در نبود کلید، سرور تصمیم می‌گیرد) */
export function isRecaptchaClientConfigured(): boolean {
  return Boolean(getRecaptchaSiteKey());
}

/**
 * توکن تازهٔ reCAPTCHA v3 می‌گیرد. در نبود Site Key یا خطای لود، null
 * برمی‌گرداند و اعتبارسنجی نهایی همیشه سمت سرور انجام می‌شود.
 */
export async function getRecaptchaToken(
  action: string = DEFAULT_ACTION
): Promise<string | null> {
  const siteKey = getRecaptchaSiteKey();
  if (!siteKey) return null;

  try {
    const grecaptcha = await loadRecaptcha(siteKey);
    if (!grecaptcha) return null;

    return await new Promise<string | null>((resolve) => {
      grecaptcha.ready(() => {
        grecaptcha
          .execute(siteKey, { action })
          .then(resolve)
          .catch(() => resolve(null));
      });
    });
  } catch {
    return null;
  }
}
