# FrontEndCoders

A Persian (RTL) portfolio and services website for the **FrontEndCoders** team — web design, UI/UX design, SEO, and logo design.

Built with **Next.js 15 (App Router)**, **TypeScript**, and **Tailwind CSS 3**.

## Tech Stack

- **Next.js 15** — App Router, Server Components by default
- **React 19**
- **TypeScript** (strict mode)
- **Tailwind CSS 3** — with `darkMode: "class"`
- **EmailJS** (`@emailjs/browser`) — contact form delivery, no backend required

## Features

- Four pages: Home, Services, About Us, and Contact Us
- Persistent sidebar layout with team introduction and copy-email button
- Light / dark theme toggle (saved to `localStorage`, no flash on load)
- Animated mouse-tracking gradient background
- Project slider and technology showcase on the home page
- Accessible FAQ accordion (keyboard navigation supported)
- Contact form with validation, sending via EmailJS
- Fully responsive, RTL (`lang="fa" dir="rtl"`)

## Getting Started

### Prerequisites

- Node.js 18.18 or later
- npm

### Installation

```bash
npm install
```

### Environment Variables

The contact form uses EmailJS. Copy the example file and fill in your own values:

```bash
cp .env.example .env.local
```

`.env.local` (never commit this file):

```env
NEXT_PUBLIC_EMAILJS_SERVICE_ID=your_service_id
NEXT_PUBLIC_EMAILJS_TEMPLATE_ID=your_template_id
NEXT_PUBLIC_EMAILJS_PUBLIC_KEY=your_public_key
```

> `.env.example` contains empty placeholders only — no real keys. Real secrets must live only in `.env.local`, which is ignored by Git.

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
npm run build
npm run start
```

### Type Check and Lint

```bash
npm run typecheck
npm run lint
```

## Project Structure

```
src/
  app/
    layout.tsx            # Root layout (NavBar + SideBar + Background)
    page.tsx              # Home page (/)
    services/page.tsx     # /services
    aboutus/page.tsx      # /aboutus
    contactus/page.tsx    # /contactus
    globals.css           # Tailwind directives + slowShift keyframes
  components/
    NavBar.tsx            # Client — navigation, mobile menu, theme toggle
    SideBar.tsx           # Client — team intro, copy-email button
    Background.tsx        # Client — animated mouse gradient
    Faq.tsx               # Client — FAQ accordion
    HomeContent.tsx       # Client — project slider, skills, services
    ServicesContent.tsx   # Server — services + FAQ
    AboutUsContent.tsx    # Server — about the team
    ContactUsForm.tsx     # Client — contact form (EmailJS)
  assets/                 # Images carried over from the original project
  lib/
    theme-init.ts         # Inline script to prevent theme flash (FOUC)
public/
  favicon.jpg
  manifest.json
  robots.txt
```

## Routes

| Route        | Page       |
|--------------|------------|
| `/`          | Home       |
| `/services`  | Services   |
| `/aboutus`   | About Us   |
| `/contactus` | Contact Us |

## Deployment

This project is ready to deploy on [Vercel](https://vercel.com):

1. Push the repository to GitHub.
2. Import it in Vercel (**Add New → Project**).
3. Add the three `NEXT_PUBLIC_EMAILJS_*` variables under **Settings → Environment Variables**.
4. Deploy.
5. Connect your custom domain under **Settings → Domains** and point DNS to Vercel (A record `76.76.21.21`, CNAME `www` → `cname.vercel-dns.com`).

After connecting a custom domain, also allow that origin in your EmailJS account settings, otherwise the contact form will be blocked.

## Notes on the Migration

This project was migrated from Create React App (JavaScript) to Next.js + TypeScript:

- `react-router-dom` was replaced by the App Router file-based routing.
- Interactive components are marked with `"use client"`; the rest are Server Components.
- The deprecated `emailjs-com` package was replaced with `@emailjs/browser`, and credentials moved to environment variables.
- Images are rendered with `next/image`.
- Dark mode uses the `dark` class on `<html>` with an inline init script to avoid a flash of the wrong theme.
