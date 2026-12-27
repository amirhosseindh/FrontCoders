import {
  checkRateLimitAsync,
  getClientIp,
} from "@/lib/chat/rate-limit";
import { verifyTurnstile } from "@/lib/chat/turnstile";

export async function POST(request: Request) {
  let parsedBody: unknown;
  try {
    parsedBody = await request.json();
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
