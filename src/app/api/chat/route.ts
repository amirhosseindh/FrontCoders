import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  streamText,
  type UIMessage,
} from "ai";

import { getChatModel } from "@/lib/chat/model";
import { checkRateLimitAsync, getClientIp } from "@/lib/chat/rate-limit";
import {
  buildVerifiedCookieHeader,
  createVerifiedCookieValue,
  isVerifiedCookieValid,
  readCookie,
  RECAPTCHA_COOKIE_NAME,
  verifyRecaptcha,
} from "@/lib/chat/recaptcha";
import { SYSTEM_PROMPT } from "@/lib/chat/site-knowledge";

export const maxDuration = 30;

const MAX_HISTORY_MESSAGES = 20;
const MAX_MESSAGE_CHARS = 4000;
const MAX_TOTAL_CHARS = 24000;
const MAX_BODY_BYTES = 64 * 1024;

function jsonError(message: string, status: number, headers?: HeadersInit) {
  return Response.json({ error: message }, { status, headers });
}

function parseMessages(value: unknown): UIMessage[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_HISTORY_MESSAGES) {
    return null;
  }

  const messages: UIMessage[] = [];
  let totalChars = 0;

  for (const item of value) {
    if (
      !item ||
      typeof item !== "object" ||
      !("role" in item) ||
      !("parts" in item) ||
      !("id" in item) ||
      typeof item.id !== "string" ||
      item.id.length > 128 ||
      !["user", "assistant"].includes(String(item.role)) ||
      !Array.isArray(item.parts) ||
      item.parts.length === 0 ||
      item.parts.length > 10
    ) {
      return null;
    }

    const textParts: { type: "text"; text: string }[] = [];
    for (const part of item.parts) {
      if (
        !part ||
        typeof part !== "object" ||
        !("type" in part) ||
        part.type !== "text" ||
        !("text" in part) ||
        typeof part.text !== "string"
      ) {
        return null;
      }
      const text = part.text.trim();
      if (!text) continue;
      totalChars += text.length;
      const maxLength = item.role === "user" ? MAX_MESSAGE_CHARS : 8000;
      if (text.length > maxLength || totalChars > MAX_TOTAL_CHARS) {
        return null;
      }
      textParts.push({ type: "text", text });
    }

    if (textParts.length === 0) return null;
    messages.push({
      id: item.id,
      role: item.role as "user" | "assistant",
      parts: textParts,
    } as UIMessage);
  }

  if (messages[messages.length - 1]?.role !== "user") return null;
  return messages;
}

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_BODY_BYTES) {
    return jsonError("حجم درخواست بیش از حد مجاز است.", 413);
  }

  let rawBody: string;
  try {
    const reader = request.body?.getReader();
    if (!reader) return jsonError("بدنه درخواست خالی است.", 400);

    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_BODY_BYTES) {
        await reader.cancel();
        return jsonError("حجم درخواست بیش از حد مجاز است.", 413);
      }
      chunks.push(value);
    }

    const bytes = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    rawBody = new TextDecoder().decode(bytes);
  } catch {
    return jsonError("خواندن درخواست ناموفق بود.", 400);
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(rawBody);
  } catch {
    return jsonError("بدنه درخواست معتبر نیست.", 400);
  }
  if (!parsedBody || typeof parsedBody !== "object" || Array.isArray(parsedBody)) {
    return jsonError("بدنه درخواست معتبر نیست.", 400);
  }
  const body = parsedBody as { messages?: unknown };

  const messages = parseMessages(body.messages);
  if (!messages) {
    return jsonError(
      "ساختار پیام‌ها معتبر نیست یا از محدودیت طول/تعداد عبور کرده است.",
      400
    );
  }

  const ip = getClientIp(request);

  const limit = await checkRateLimitAsync(ip);
  if (!limit.success) {
    return jsonError(
      "محدودیت درخواست فعال است یا سرویس امنیتی موقتاً در دسترس نیست. لطفاً بعداً تلاش کنید.",
      429,
      { "Retry-After": String(limit.retryAfterSeconds) }
    );
  }

  // ── reCAPTCHA v3: فقط اولین پیام هر نشست اعتبارسنجی می‌شود ──────────
  // اگر کوکی نشست معتبر باشد، توکن تازه لازم نیست؛ وگرنه توکن هدر
  // x-recaptcha-token سمت سرور اعتبارسنجی و در صورت موفقیت کوکی صادر می‌شود.
  const verifiedCookieValue = readCookie(
    request.headers.get("cookie"),
    RECAPTCHA_COOKIE_NAME
  );
  const hasValidVerifiedCookie = isVerifiedCookieValid(verifiedCookieValue);
  let newVerifiedCookie: string | null = null;

  if (!hasValidVerifiedCookie) {
    const recaptchaToken = request.headers.get("x-recaptcha-token");
    const recaptchaValid = await verifyRecaptcha(recaptchaToken, ip);
    if (!recaptchaValid) {
      return jsonError(
        "تأیید امنیتی ناموفق بود. لطفاً چند لحظه صبر کنید، صفحه را تازه‌سازی کنید و دوباره پیام بفرستید.",
        403
      );
    }
    newVerifiedCookie = createVerifiedCookieValue();
  }

  const withVerifiedCookie = (response: Response): Response => {
    if (!newVerifiedCookie) return response;
    const headers = new Headers(response.headers);
    headers.set("Set-Cookie", buildVerifiedCookieHeader(newVerifiedCookie));
    headers.set("x-recaptcha-verified", "1");
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  };

  const chatModel = getChatModel();
  if (!chatModel) {
    const stream = createUIMessageStream<UIMessage>({
      execute: async ({ writer }) => {
        writer.write({ type: "start" });
        writer.write({ type: "start-step" });
        writer.write({ type: "text-start", id: "notice" });
        writer.write({
          type: "text-delta",
          id: "notice",
          delta:
            "چت‌بات هنوز پیکربندی نشده است. مدیر سایت باید متغیرهای `CLOUDFLARE_ACCOUNT_ID` و `CLOUDFLARE_API_TOKEN` را در تنظیمات Vercel اضافه کند.\n\nتا آن موقع می‌توانید از صفحه [تماس با ما](/contactus) با تیم FrontCoders در ارتباط باشید.",
        });
        writer.write({ type: "text-end", id: "notice" });
        writer.write({ type: "finish-step" });
        writer.write({ type: "finish", finishReason: "stop" });
      },
    });
    return withVerifiedCookie(createUIMessageStreamResponse({ stream }));
  }

  try {
    const result = streamText({
      model: chatModel.model,
      system: SYSTEM_PROMPT,
      messages: convertToModelMessages(messages),
      temperature: 0.7,
      maxOutputTokens: 1024,
    });

    return withVerifiedCookie(
      result.toUIMessageStreamResponse({
        originalMessages: messages,
        onError: (error) => {
          console.error("[chat] stream error:", error);
          return "در حال حاضر در ارتباط با سرویس هوش مصنوعی مشکلی پیش آمده است. لطفاً دوباره تلاش کنید یا از صفحه تماس با ما پیام بفرستید.";
        },
      })
    );
  } catch (error) {
    console.error("[chat] failed to start stream:", error);
    return withVerifiedCookie(
      jsonError(
        "در شروع گفتگو مشکلی پیش آمد. لطفاً چند لحظه دیگر دوباره تلاش کنید.",
        500
      )
    );
  }
}
