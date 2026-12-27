import {
  checkRateLimitAsync,
  getClientIp,
} from "@/lib/chat/rate-limit";
import { verifyTurnstile } from "@/lib/chat/turnstile";

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 4096) {
    return Response.json({ error: "درخواست بیش از حد بزرگ است." }, { status: 413 });
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > 4096) {
      return Response.json({ error: "درخواست بیش از حد بزرگ است." }, { status: 413 });
    }
  } catch {
    return Response.json({ error: "درخواست نامعتبر است." }, { status: 400 });
  }
  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(rawBody);
  } catch {
    return Response.json({ error: "درخواست نامعتبر است." }, { status: 400 });
  }
  if (!parsedBody || typeof parsedBody !== "object" || Array.isArray(parsedBody)) {
    return Response.json({ error: "درخواست نامعتبر است." }, { status: 400 });
  }
  const body = parsedBody as { token?: unknown };

  const ip = getClientIp(request);
  const limit = await checkRateLimitAsync(`contact:${ip}`);
  if (!limit.success) {
    return Response.json(
      { error: "تعداد درخواست‌ها بیش از حد مجاز است." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  const token = typeof body.token === "string" ? body.token : null;
  const valid = await verifyTurnstile(token, ip);
  if (!valid) {
    return Response.json({ error: "تأیید امنیتی ناموفق بود." }, { status: 403 });
  }

  return Response.json({ success: true });
}
