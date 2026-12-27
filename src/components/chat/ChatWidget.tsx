"use client";

import { useEffect, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";

import MessageMarkdown from "./MessageMarkdown";

/**
 * ویجت چت‌بات FrontCoders
 *
 * - دکمه شناور ثابت در گوشه صفحه (در RTL پایین-چپ)
 * - پنل مدرن با پشتیبانی کامل از تم روشن/تاریک سایت (کلاس `dark` روی html)
 * - پاسخ Streaming با useChat از Vercel AI SDK
 * - تأیید انسان بودن کاربر با Cloudflare Turnstile (نامرئی، خودکار)
 * - حافظه مکالمه در طول نشست (messages در useChat) + تاریخچه محدود سمت سرور
 * - بدون Login/Register و بدون دیتابیس در نسخه اول
 */

const STORAGE_KEY = "fec-chat-messages-v1";
const TURNSTILE_SITE_KEY =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || "";
const TURNSTILE_SCRIPT_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          size?: string;
          execution?: string;
          callback?: (token: string) => void;
          "error-callback"?: () => void;
          "expired-callback"?: () => void;
        }
      ) => string;
      execute: (widgetId?: string) => void;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
    __fecTurnstileReady?: boolean;
  }
}

const QUICK_SUGGESTIONS = [
  "چه خدماتی ارائه می‌دید؟",
  "هزینه طراحی سایت چطور محاسبه می‌شه؟",
  "مهارت‌ها و تکنولوژی‌های تیم چیه؟",
  "چطور می‌تونم سفارش بدم؟",
] as const;

function messageText(message: UIMessage): string {
  return message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("");
}

function loadStoredMessages(): UIMessage[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as UIMessage[];
    return Array.isArray(parsed)
      ? parsed.filter((m) => m && Array.isArray(m.parts))
      : [];
  } catch {
    return [];
  }
}

function ChatIcon() {
  return (
    <svg
      className="h-7 w-7"
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M8 9h8m-8 4h5M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z"
      />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      className="h-6 w-6"
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="m6 6 12 12M18 6 6 18"
      />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg
      className="h-5 w-5 -scale-x-100"
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="m12 19-7-7 7-7m7 7-7-7 7 7"
      />
    </svg>
  );
}

function StopIcon() {
  return (
    <svg
      className="h-5 w-5"
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      fill="currentColor"
      viewBox="0 0 24 24"
    >
      <path d="M7 7h10v10H7z" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      className="h-5 w-5"
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2m2 0v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V6"
      />
    </svg>
  );
}

function BotAvatar() {
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-700 text-white dark:bg-teal-600">
      <svg
        className="h-5 w-5"
        aria-hidden="true"
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        fill="none"
        viewBox="0 0 24 24"
      >
        <path
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm9 3.5H16.5m-9 0H3m14.5 7H16.5m-9 0H3M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
        />
      </svg>
    </span>
  );
}

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [hasOpenedOnce, setHasOpenedOnce] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileError, setTurnstileError] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const turnstileBoxRef = useRef<HTMLDivElement>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);
  const turnstileTokenRef = useRef<string | null>(null);
  const turnstileExpiryRef = useRef<number | null>(null);
  const turnstileTimerRef = useRef<number | null>(null);

  const clearTurnstileTimer = () => {
    if (turnstileTimerRef.current !== null) {
      window.clearTimeout(turnstileTimerRef.current);
      turnstileTimerRef.current = null;
    }
    turnstileExpiryRef.current = null;
  };

  const scheduleTurnstileRefresh = () => {
    clearTurnstileTimer();
    // توکن Turnstile حدود ۵ دقیقه عمر دارد؛ زودتر (۴ دقیقه) تازه‌اش می‌کنیم
    turnstileExpiryRef.current = Date.now() + 4 * 60 * 1000;
    turnstileTimerRef.current = window.setTimeout(() => {
      turnstileTokenRef.current = null;
      setTurnstileToken(null);
      if (window.turnstile && turnstileWidgetIdRef.current) {
        window.turnstile.reset(turnstileWidgetIdRef.current);
        window.turnstile.execute(turnstileWidgetIdRef.current);
      }
    }, 4 * 60 * 1000);
  };

  const refreshTurnstile = () => {
    turnstileTokenRef.current = null;
    setTurnstileToken(null);
    clearTurnstileTimer();
    if (window.turnstile && turnstileWidgetIdRef.current) {
      window.turnstile.reset(turnstileWidgetIdRef.current);
      window.turnstile.execute(turnstileWidgetIdRef.current);
    }
  };

  const { messages, sendMessage, status, error, stop, setMessages } = useChat({
    messages: loadStoredMessages(),
    transport: new DefaultChatTransport<UIMessage>({
      api: "/api/chat",
      prepareSendMessagesRequest: ({ messages: msgs, body }) => {
        const token = turnstileTokenRef.current;
        // توکن یک‌بارمصرف است؛ همین‌جا پاکش می‌کنیم تا درخواست بعدی
        // مجبور شود توکن تازه بگیرد، ولی توکن فعلی در همین بدنه می‌ماند.
        turnstileTokenRef.current = null;
        clearTurnstileTimer();
        setTurnstileToken(null);
        if (window.turnstile && turnstileWidgetIdRef.current) {
          window.turnstile.reset(turnstileWidgetIdRef.current);
          // بلافاصله verify تازه برای پیام بعدی بگیر تا گیر نکند
          window.turnstile.execute(turnstileWidgetIdRef.current);
        }
        return {
          body: {
            ...(body ?? {}),
            messages: msgs,
            // توکن Turnstile را به بدنه درخواست اضافه می‌کنیم (سرور تأیید می‌کند)
            turnstileToken: token,
          },
        };
      },
    }),
  });

  const isLoading = status === "submitted" || status === "streaming";

  // ── بارگذاری و اجرای نامرئی Turnstile (فقط وقتی پنل باز می‌شود) ──────
  useEffect(() => {
    if (!isOpen || !TURNSTILE_SITE_KEY) return;

    let cancelled = false;

    const renderWidget = () => {
      const box = turnstileBoxRef.current;
      if (cancelled || !box || !window.turnstile) return;
      if (turnstileWidgetIdRef.current) {
        window.turnstile.execute(turnstileWidgetIdRef.current);
        return;
      }
      turnstileWidgetIdRef.current = window.turnstile.render(box, {
        sitekey: TURNSTILE_SITE_KEY,
        size: "flexible",
        execution: "execute",
        callback: (token: string) => {
          turnstileTokenRef.current = token;
          setTurnstileToken(token);
          setTurnstileError(false);
          scheduleTurnstileRefresh();
        },
        "error-callback": () => {
          turnstileTokenRef.current = null;
          setTurnstileToken(null);
          setTurnstileError(true);
          // یک بار خودکار دوباره تلاش کن
          if (turnstileWidgetIdRef.current) {
            window.turnstile?.reset(turnstileWidgetIdRef.current);
            window.turnstile?.execute(turnstileWidgetIdRef.current);
          }
        },
        "expired-callback": () => {
          turnstileTokenRef.current = null;
          setTurnstileToken(null);
          setTurnstileError(false);
          // توکن منقضی/رفرش شده → خودکار verify تازه بگیر
          if (turnstileWidgetIdRef.current) {
            window.turnstile?.reset(turnstileWidgetIdRef.current);
            window.turnstile?.execute(turnstileWidgetIdRef.current);
          }
        },
      });
      // با execution: "execute" باید صریح اجرا شود تا اولین توکن ساخته شود
      window.turnstile.execute(turnstileWidgetIdRef.current);
    };

    if (window.turnstile) {
      renderWidget();
    } else if (!window.__fecTurnstileReady) {
      window.__fecTurnstileReady = true;
      const script = document.createElement("script");
      script.src = TURNSTILE_SCRIPT_SRC;
      script.async = true;
      script.onload = renderWidget;
      document.head.appendChild(script);
    } else {
      const timer = window.setInterval(() => {
        if (window.turnstile) {
          window.clearInterval(timer);
          renderWidget();
        }
      }, 200);
      return () => {
        cancelled = true;
        window.clearInterval(timer);
      };
    }

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  const resetTurnstile = () => {
    turnstileTokenRef.current = null;
    setTurnstileToken(null);
    if (window.turnstile && turnstileWidgetIdRef.current) {
      window.turnstile.reset(turnstileWidgetIdRef.current);
    }
  };

  // ذخیره تاریخچه در sessionStorage (فقط در همین نشست مرورگر؛ بدون دیتابیس)
  useEffect(() => {
    try {
      const trimmed = messages.slice(-30);
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // quota exceeded یا مرورگر محدود است — چت نباید کرش کند
    }
  }, [messages]);

  // اسکرول خودکار به آخرین پیام
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [messages, isOpen, status]);

  // فوکوس روی ورودی بعد از باز شدن پنل
  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  const toggleOpen = () => {
    setIsOpen((prev) => {
      if (!prev) setHasOpenedOnce(true);
      return !prev;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || isLoading) return;
    if (TURNSTILE_SITE_KEY && !turnstileTokenRef.current) return;
    setInput("");
    void sendMessage({ text });
  };

  const sendSuggestion = (text: string) => {
    if (isLoading) return;
    if (TURNSTILE_SITE_KEY && !turnstileTokenRef.current) return;
    void sendMessage({ text });
  };

  const clearChat = () => {
    if (isLoading) stop();
    setMessages([]);
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  // اگه ارسال ناموفق بود (مثلاً توکن منقضی/سوخته)، خودکار verify تازه بگیر
  useEffect(() => {
    if (error && TURNSTILE_SITE_KEY) {
      refreshTurnstile();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error]);

  // پاک‌سازی تایمر هنگام unmount
  useEffect(() => {
    return () => {
      if (turnstileTimerRef.current !== null) {
        window.clearTimeout(turnstileTimerRef.current);
      }
    };
  }, []);

  const showSuggestions = messages.length === 0 && !isLoading;

  return (
    <>
      {/* ── پنل چت ─────────────────────────────────────────────────── */}
      {isOpen && (
        <section
          aria-label="گفتگو با دستیار FrontCoders"
          className="fixed bottom-24 left-4 z-[70] flex h-[min(560px,calc(100dvh-7rem))] w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_20px_60px_rgba(0,0,0,0.35)] dark:border-slate-700 dark:bg-slate-900 dark:text-white sm:bottom-24 sm:left-6"
        >
          {/* هدر */}
          <header className="flex items-center justify-between gap-3 bg-gradient-to-l from-teal-700 to-cyan-700 px-4 py-3 text-white">
            <section className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20">
                <ChatIcon />
              </span>
              <section>
                <p className="font-semibold leading-6">دستیار FrontCoders</p>
                <p className="flex items-center gap-1.5 text-xs text-teal-100">
                  <span
                    className={`inline-block h-2 w-2 rounded-full ${
                      isLoading ? "animate-pulse bg-amber-300" : "bg-emerald-300"
                    }`}
                    aria-hidden
                  />
                  {isLoading ? "در حال پاسخ..." : "آنلاین — پاسخ عمومی + اطلاعات سایت"}
                </p>
              </section>
            </section>

            <section className="flex items-center gap-1">
              <button
                type="button"
                onClick={clearChat}
                aria-label="پاک کردن گفتگو"
                title="شروع گفتگوی جدید"
                className="rounded-full p-2 transition hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white/60"
              >
                <TrashIcon />
              </button>
              <button
                type="button"
                onClick={toggleOpen}
                aria-label="بستن چت"
                className="rounded-full p-2 transition hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white/60"
              >
                <CloseIcon />
              </button>
            </section>
          </header>

          {/* بدنه پیام‌ها */}
          <section
            className="flex-1 space-y-4 overflow-y-auto bg-slate-50 p-4 dark:bg-slate-950/40"
            aria-live="polite"
          >
            {messages.length === 0 && (
              <section className="flex items-start gap-2.5">
                <BotAvatar />
                <section className="max-w-[85%] rounded-2xl rounded-ts-sm bg-white p-3 text-[15px] shadow-sm dark:bg-slate-800">
                  <p className="leading-7">
                    سلام! 👋 من دستیار هوشمند FrontCoders هستم.
                  </p>
                  <p className="mt-1 leading-7 text-slate-600 dark:text-slate-300">
                    می‌تونم درباره خدمات تیم (طراحی سایت، UI/UX، سئو و لوگو)
                    راهنماییت کنم و به سؤال‌های عمومی هم جواب بدم. چی می‌خوای بدونی؟
                  </p>
                </section>
              </section>
            )}

            {messages.map((message) => {
              const text = messageText(message);
              const isUser = message.role === "user";
              if (!text && !isUser) return null;

              return (
                <section
                  key={message.id}
                  className={`flex items-start gap-2.5 ${isUser ? "flex-row-reverse" : ""}`}
                >
                  {!isUser && <BotAvatar />}
                  <section
                    className={
                      isUser
                        ? "max-w-[85%] rounded-2xl rounded-te-sm bg-teal-700 p-3 text-[15px] leading-7 text-white shadow-sm dark:bg-teal-600"
                        : "max-w-[85%] rounded-2xl rounded-ts-sm bg-white p-3 text-[15px] shadow-sm dark:bg-slate-800"
                    }
                  >
                    {isUser ? (
                      <p dir="auto" className="whitespace-pre-wrap leading-7">
                        {text}
                      </p>
                    ) : text ? (
                      <MessageMarkdown text={text} />
                    ) : (
                      <span className="flex items-center gap-1 py-1" aria-label="در حال نوشتن">
                        <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:0ms]" />
                        <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:150ms]" />
                        <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:300ms]" />
                      </span>
                    )}
                  </section>
                </section>
              );
            })}

            {error && (
              <section
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm leading-6 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
              >
                در ارسال پیام مشکلی پیش آمد. اگر پیام زیاد فرستاده باشید، چند لحظه
                صبر کنید و دوباره تلاش کنید؛ یا از{" "}
                <a href="/contactus" className="font-semibold underline">
                  صفحه تماس با ما
                </a>{" "}
                پیام بفرستید.
              </section>
            )}

            {showSuggestions && (
              <section className="flex flex-wrap gap-2 pt-1" aria-label="پیشنهادهای سریع">
                {QUICK_SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => sendSuggestion(suggestion)}
                    className="rounded-full border border-teal-600/40 bg-white px-3 py-1.5 text-sm text-teal-800 transition hover:bg-teal-700 hover:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 dark:border-teal-500/50 dark:bg-slate-800 dark:text-teal-200 dark:hover:bg-teal-600"
                  >
                    {suggestion}
                  </button>
                ))}
              </section>
            )}

            <div ref={messagesEndRef} />
          </section>

          {/* ورودی */}
          <form
            onSubmit={handleSubmit}
            className="border-t border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900"
          >
            {/* Cloudflare Turnstile — نامرئی؛ توکن خودکار ساخته و با پیام ارسال می‌شود */}
            {TURNSTILE_SITE_KEY && (
              <div
                ref={turnstileBoxRef}
                className="mb-2 min-h-[65px]"
                aria-hidden
              />
            )}
            <section className="flex items-center gap-2">
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                type="text"
                placeholder="پیامت رو بنویس..."
                aria-label="متن پیام"
                maxLength={4000}
                className="min-w-0 flex-1 rounded-full border border-slate-300 bg-slate-50 px-4 py-2.5 text-[15px] outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/30 dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:focus:border-teal-400"
              />
              {isLoading ? (
                <button
                  type="button"
                  onClick={() => stop()}
                  aria-label="توقف پاسخ"
                  title="توقف پاسخ"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-600 text-white transition hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-400"
                >
                  <StopIcon />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={
                    !input.trim() ||
                    (Boolean(TURNSTILE_SITE_KEY) && !turnstileToken)
                  }
                  aria-label="ارسال پیام"
                  title="ارسال"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal-700 text-white transition enabled:hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-teal-500 dark:bg-teal-600 dark:enabled:hover:bg-teal-500"
                >
                  <SendIcon />
                </button>
              )}
            </section>
            {TURNSTILE_SITE_KEY && !turnstileToken && !turnstileError && (
              <p className="mt-1.5 text-center text-[11px] text-slate-400 dark:text-slate-500">
                برای ارسال پیام، روی چک‌باکس تأیید امنیتی بالا کلیک کنید…
              </p>
            )}
            {TURNSTILE_SITE_KEY && turnstileError && !turnstileToken && (
              <section className="mt-1.5 text-center">
                <p className="text-[11px] leading-5 text-red-500 dark:text-red-400">
                  تأیید امنیتی ناموفق بود. صفحه را رفرش کنید؛ اگه ادامه داشت،
                  مدیر سایت باید دامنه فعلی را در Cloudflare Turnstile ثبت کند.
                </p>
                <button
                  type="button"
                  onClick={resetTurnstile}
                  className="mt-1 rounded-full border border-red-300 px-3 py-1 text-[11px] text-red-600 transition hover:bg-red-50 dark:border-red-700 dark:text-red-300 dark:hover:bg-red-950/40"
                >
                  تلاش دوباره تأیید امنیتی
                </button>
              </section>
            )}
            <p className="mt-2 text-center text-[11px] leading-5 text-slate-400 dark:text-slate-500">
              پاسخ‌ها با هوش مصنوعی تولید می‌شوند؛ برای سفارش قطعی از صفحه تماس با ما پیام بدهید.
            </p>
          </form>
        </section>
      )}

      {/* ── دکمه شناور ─────────────────────────────────────────────── */}
      <button
        type="button"
        onClick={toggleOpen}
        aria-label={isOpen ? "بستن چت" : "باز کردن چت"}
        aria-expanded={isOpen}
        className="fixed bottom-5 left-5 z-[60] flex h-14 w-14 items-center justify-center rounded-full bg-teal-700 text-white shadow-[0_10px_30px_rgba(0,0,0,0.35)] transition hover:bg-teal-800 focus:outline-none focus:ring-4 focus:ring-teal-500/40 dark:bg-teal-600 dark:hover:bg-teal-500 sm:bottom-6 sm:left-6"
      >
        {isOpen ? <CloseIcon /> : <ChatIcon />}
        {!isOpen && !hasOpenedOnce && (
          <span className="absolute -top-1 -right-1 flex h-4 w-4">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal-400 opacity-75" />
            <span className="relative inline-flex h-4 w-4 rounded-full bg-teal-500 ring-2 ring-white dark:ring-slate-900" />
          </span>
        )}
      </button>
    </>
  );
}
