import { getClientIp } from "@/lib/chat/rate-limit";
import { verifyTurnstile } from "@/lib/chat/turnstile";

export async function POST(request: Request) {
  let body: { token?: unknown };
  try {
    body = (await request.json()) as { token?: unknown };
  } catch {
    return Response.json({ error: "درخواست نامعتبر است." }, { status: 400 });
  }

  const token = typeof body.token === "string" ? body.token : null;
  const valid = await verifyTurnstile(token, getClientIp(request));
  if (!valid) {
    return Response.json({ error: "تأیید امنیتی ناموفق بود." }, { status: 403 });
  }

  return Response.json({ success: true });
}
