import { checkRateLimitAsync, getClientIp } from "@/lib/chat/rate-limit";
import { createChatSessionCookie, hasValidChatSession } from "@/lib/chat/session";
import { verifyTurnstile } from "@/lib/chat/turnstile";

export async function GET(request: Request) {
  const valid = hasValidChatSession(request.headers.get("cookie"));
  return Response.json(
    { valid },
    { status: valid ? 200 : 401, headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 4096) {
    return Response.json({ error: "درخواست بیش از حد بزرگ است." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "درخواست نامعتبر است." }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return Response.json({ error: "درخواست نامعتبر است." }, { status: 400 });
  }

  const token = "token" in body && typeof body.token === "string" ? body.token : null;
  const ip = getClientIp(request);
  const limit = await checkRateLimitAsync("chat-session:" + ip);
  if (!limit.success) {
    return Response.json(
      { error: "تعداد تلاش‌ها بیش از حد مجاز است." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  if (!(await verifyTurnstile(token, ip))) {
    return Response.json({ error: "تأیید امنیتی ناموفق بود. دوباره تلاش کنید." }, { status: 403 });
  }

  const cookie = createChatSessionCookie();
  if (!cookie) {
    return Response.json({ error: "تنظیمات نشست امنیتی کامل نیست." }, { status: 503 });
  }

  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return Response.json(
    { success: true },
    {
      headers: {
        "Set-Cookie":
          "fec_chat_session=" + cookie +
          "; HttpOnly; SameSite=Strict; Path=/api/chat; Max-Age=7200" + secure,
        "Cache-Control": "no-store",
      },
    }
  );
}
