# FrontCoders

A Persian (RTL) portfolio and services website for the **FrontCoders** team — web design, UI/UX design, SEO, and logo design.

Built with **Next.js 15 (App Router)**, **React 19**, **TypeScript**, and **Tailwind CSS 3**.

## Tech Stack

- Next.js 15 App Router and React 19
- TypeScript (strict mode)
- Tailwind CSS 3
- Cloudflare Workers AI through a server-side API route
- Cloudflare Turnstile for chatbot and contact-form abuse protection
- Upstash Redis for distributed rate limiting
- EmailJS for contact-form delivery
- Vercel Analytics and Speed Insights

## Features

- Home, Services, About Us, and Contact Us pages
- Responsive Persian RTL layout
- Light/dark theme
- Animated background, project slider, and technology showcase
- Contact form with validation and anti-spam protection
- Streaming AI chatbot with server-side input validation
- Chat rate limits: 10 requests/minute and 100 requests/day per IP
- Production rate limiting fails closed if Upstash is missing or unavailable

## Requirements

- Node.js 20 or later
- npm

## Local setup

```bash
npm ci
cp .env.example .env.local
npm run dev
```

On Windows PowerShell, copy the environment template with:

```powershell
Copy-Item .env.example .env.local
```

Fill in the values in `.env.local`. Never commit `.env.local` or real credentials.

## Environment variables

| Variable | Required | Purpose |
|---|---:|---|
| `CLOUDFLARE_ACCOUNT_ID` | For AI replies | Cloudflare account ID |
| `CLOUDFLARE_API_TOKEN` | For AI replies | Server-side Workers AI token |
| `CLOUDFLARE_MODEL` | No | Optional model override |
| `UPSTASH_REDIS_REST_URL` | Production | Upstash Redis REST URL |
| `UPSTASH_REDIS_REST_TOKEN` | Production | Upstash Redis REST token |
| `TURNSTILE_SECRET_KEY` | Production | Turnstile secret key (server only) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Production | Turnstile site key (public) |
| `NEXT_PUBLIC_EMAILJS_SERVICE_ID` | Contact form | EmailJS service ID |
| `NEXT_PUBLIC_EMAILJS_TEMPLATE_ID` | Contact form | EmailJS template ID |
| `NEXT_PUBLIC_EMAILJS_PUBLIC_KEY` | Contact form | EmailJS public key |

The `.env.example` file contains empty placeholders only. The `NEXT_PUBLIC_*` values are intentionally public and must not contain secrets.

### Cloudflare Turnstile

1. Create a Turnstile widget in the Cloudflare dashboard.
2. Add the production domain(s) and any local development hostname to the widget's allowed hostnames.
3. Put the site key in `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and the secret in `TURNSTILE_SECRET_KEY`.
4. Set both variables in Vercel for every environment where the challenge is enabled.

The server verifies each one-time token before it calls the AI provider. A missing or invalid token is rejected in production.

### Upstash Redis

Create a Redis database in Upstash and set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` in Vercel. The app allows 10 chat/contact-verification requests per minute and 100 per day per client IP. In production, requests are rejected if Redis is not configured or cannot be reached; there is deliberately no in-memory fallback because Vercel instances do not share memory.

### EmailJS

Configure the EmailJS service and template, then set the three `NEXT_PUBLIC_EMAILJS_*` variables. In the EmailJS dashboard, restrict the allowed origins/domains to your actual production website domain(s) and local development domain if needed. The public key is designed for browser use; never put the EmailJS private key or other server secrets in a `NEXT_PUBLIC_*` variable.

## Commands

```bash
npm run dev
npm run typecheck
npm run lint
npm run build
npm run start
```

## Deployment on Vercel

1. Import this repository into Vercel.
2. Set the environment variables listed above in **Project Settings → Environment Variables**.
3. Ensure the Turnstile widget allows the exact production hostnames.
4. Ensure EmailJS allows the exact website origin.
5. Add the custom domain in **Vercel → Settings → Domains** and use the DNS records Vercel displays for that domain. Do not copy DNS values from another project or an old guide.
6. Deploy and verify the site, chatbot, and contact form.

## Project structure

```
src/
  app/
    api/chat/route.ts
    api/verify-turnstile/route.ts
    api/health/route.ts
    aboutus/page.tsx
    contactus/page.tsx
    services/page.tsx
    page.tsx
    layout.tsx
  components/
    chat/
    TurnstileWidget.tsx
    ContactUsForm.tsx
    ...
  lib/chat/
    model.ts
    rate-limit.ts
    turnstile.ts
    site-knowledge.ts
public/
  manifest.json
  robots.txt
  favicon.jpg
```

## Security notes

- The AI provider credentials and Turnstile secret are read only on the server.
- Chat requests are size-limited and accept only bounded user/assistant text messages.
- Turnstile verification happens before a request is passed to the AI model.
- Distributed Upstash limits are enforced per IP; missing Redis causes a production denial rather than a local-memory fallback.
- EmailJS public credentials are not secrets. Domain restrictions must be configured in EmailJS itself.
- Never commit `.env.local`, API tokens, private keys, or production secrets.
