import { createHmac, timingSafeEqual } from "node:crypto";

export const CHAT_SESSION_COOKIE = "fec_chat_session";
const SESSION_TTL_SECONDS = 2 * 60 * 60;

function getSecret(): string | null {
  return process.env.TURNSTILE_SECRET_KEY?.trim() || null;
}

function signature(expiresAt: string, secret: string): string {
  return createHmac("sha256", secret)
    .update("frontcoders-chat-session:v1:" + expiresAt)
    .digest("base64url");
}

export function createChatSessionCookie(): string | null {
  const secret = getSecret();
  if (!secret) return null;

  const expiresAt = String(Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS);
  return expiresAt + "." + signature(expiresAt, secret);
}

export function hasValidChatSession(cookieHeader: string | null): boolean {
  const secret = getSecret();
  if (!secret || !cookieHeader) return false;

  const prefix = CHAT_SESSION_COOKIE + "=";
  const cookie = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  if (!cookie) return false;

  const value = cookie.slice(prefix.length);
  const separator = value.indexOf(".");
  if (separator <= 0) return false;

  const expiresAt = value.slice(0, separator);
  const suppliedSignature = value.slice(separator + 1);
  if (!/^\d{10}$/.test(expiresAt) || !suppliedSignature) return false;
  if (Number(expiresAt) <= Math.floor(Date.now() / 1000)) return false;

  const expected = Buffer.from(signature(expiresAt, secret), "base64url");
  const supplied = Buffer.from(suppliedSignature, "base64url");
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}
