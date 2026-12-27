import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  streamText,
  type UIMessage,
} from "ai";

import { getChatModel } from "@/lib/chat/model";
import { checkRateLimitAsync, getClientIp } from "@/lib/chat/rate-limit";
import { verifyTurnstile } from "@/lib/chat/turnstile";
import { SYSTEM_PROMPT } from "@/lib/chat/site-knowledge";

// پاسخ‌های طولانی‌تر روی Vercel نیاز به زمان بیشتری دارند.
export const maxDuration = 30;

/** سقف تعداد پیام تاریخچه که به مدل فرستاده می‌شود (کنترل هزینه/سرعت) */
const MAX_HISTORY_MESSAGES = 20;
/** سقف طول هر پیام کاربر (کاراکتر) */
const MAX_MESSAGE_CHARS = 4000;

function extractText(message: UIMessage): string {
  return message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("\n")
    .trim();
}

function jsonError(message: string, status: number, headers?: HeadersInit) {
  return Response.json({ error: message }, { status, headers });
}

export async function POST(request: Request) {
  // ── ۰) خواندن بدنه (برای توکن Turnstile) ───────────────────────────
  let body: { messages?: unknown; turnstileToken?: unknown };
  try {
    body = (await request.json()) as {
      messages?: unknown;
      turnstileToken?: unknown;
    };
  } catch {
    return jsonError("بدنه درخواست معتبر نیست.", 400);
  }

  const ip = getClientIp(request);

  // ── ۱) تأیید انسان بودن کاربر (Cloudflare Turnstile) ───────────────
  const turnstileToken =
    typeof body.turnstileToken === "string" ? body.turnstileToken : null;
  const humanOk = await verifyTurnstile(turnstileToken, ip);
  if (!humanOk) {
    return jsonError(
      "تأیید امنیتی ناموفق بود. لطفاً صفحه را رفرش کنید و دوباره تلاش کنید.",
      403
    );
  }

  // ── ۲) محدودیت درخواست (Upstash Redis) ─────────────────────────────
  const limit = await checkRateLimitAsync(ip);
  if (!limit.success) {
    return jsonError(
      "تعداد درخواست‌های شما زیاد است. لطفاً چند لحظه دیگر دوباره تلاش کنید.",
      429,
      { "Retry-After": String(limit.retryAfterSeconds) }
    );
  }

  // ── ۳) اعتبارسنجی ورودی ─────────────────────────────────────────────
  const rawMessages = body.messages;
  if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
    return jsonError("پیام خالی ارسال شده است.", 400);
  }

  const messages = rawMessages
    .filter(
      (m): m is UIMessage =>
        typeof m === "object" &&
        m !== null &&
        "role" in m &&
        "parts" in m &&
        Array.isArray((m as UIMessage).parts)
    )
    .map((m) => ({
      ...m,
      parts: m.parts.filter((part) => part.type === "text"),
    }))
    .filter((m) => extractText(m).length > 0)
    .slice(-MAX_HISTORY_MESSAGES);

  if (messages.length === 0) {
    return jsonError("پیام خالی ارسال شده است.", 400);
  }

  const lastUserMessage = [...messages].reverse().find((m) => m.role === "user");
  if (
    lastUserMessage &&
    extractText(lastUserMessage).length > MAX_MESSAGE_CHARS
  ) {
    return jsonError(
      `پیام شما طولانی است (حداکثر ${MAX_MESSAGE_CHARS} کاراکتر). لطفاً کوتاه‌تر بنویسید.`,
      400
    );
  }

  // ── ۴) انتخاب مدل (Cloudflare Workers AI) ──────────────────────────
  const chatModel = getChatModel();

  if (!chatModel) {
    // بدون کلید API هم رابط کاربری نباید کرش کند؛ یک پاسخ راهنما استریم می‌کنیم.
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
    return createUIMessageStreamResponse({ stream });
  }

  // ── ۵) استریم پاسخ ──────────────────────────────────────────────────
  try {
    const result = streamText({
      model: chatModel.model,
      system: SYSTEM_PROMPT,
      messages: convertToModelMessages(messages),
      temperature: 0.7,
      maxOutputTokens: 1024,
    });

    return result.toUIMessageStreamResponse({
      originalMessages: messages,
      onError: (error) => {
        console.error("[chat] stream error:", error);
        return "در حال حاضر در ارتباط با سرویس هوش مصنوعی مشکلی پیش آمده است. لطفاً دوباره تلاش کنید یا از صفحه تماس با ما پیام بفرستید.";
      },
    });
  } catch (error) {
    console.error("[chat] failed to start stream:", error);
    return jsonError(
      "در شروع گفتگو مشکلی پیش آمد. لطفاً چند لحظه دیگر دوباره تلاش کنید.",
      500
    );
  }
}
