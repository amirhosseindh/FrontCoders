import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import type { LanguageModel } from "ai";

/**
 * مدل چت‌بات: Cloudflare Workers AI
 *
 * معماری انتخاب‌شده پروژه:
 *  - موتور: Cloudflare Workers AI
 *  - مدل پیش‌فرض: @cf/meta/llama-3.1-8b-instruct
 *  - میزبانی: Vercel (Next.js API Route به‌عنوان واسط امن)
 *
 * Workers AI از طریق REST API با فرمت سازگار با OpenAI قابل فراخوانی است:
 *   POST https://api.cloudflare.com/client/v4/accounts/{ACCOUNT_ID}/ai/v1/chat/completions
 *
 * متغیرهای لازم در Vercel (Settings → Environment Variables):
 *  CLOUDFLARE_ACCOUNT_ID  — شناسه اکانت Cloudflare
 *  CLOUDFLARE_API_TOKEN   — توکن API (فقط سرور؛ هرگز در مرورگر)
 *  CLOUDFLARE_MODEL       — اختیاری؛ پیش‌فرض @cf/meta/llama-3.1-8b-instruct
 *
 * اگر این دو متغیر ست نشده باشند، تابع null برمی‌گرداند و API یک پاسخ
 * راهنمای فارسی استریم می‌کند (بدون کرش).
 */

export interface ChatModelConfig {
  model: LanguageModel;
  provider: string;
  modelId: string;
}

const DEFAULT_MODEL = "@cf/meta/llama-3.1-8b-instruct";

export function getChatModel(): ChatModelConfig | null {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const apiToken = process.env.CLOUDFLARE_API_TOKEN?.trim();

  if (!accountId || !apiToken) return null;

  const modelId = process.env.CLOUDFLARE_MODEL?.trim() || DEFAULT_MODEL;

  const workersAI = createOpenAICompatible({
    name: "cloudflare-workers-ai",
    baseURL: `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/v1`,
    apiKey: apiToken,
  });

  return {
    model: workersAI(modelId),
    provider: "cloudflare-workers-ai",
    modelId,
  };
}

/** آیا Cloudflare Workers AI پیکربندی شده است؟ */
export function isChatConfigured(): boolean {
  return getChatModel() !== null;
}
