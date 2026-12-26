# FrontEndCoders — Next.js + TypeScript + Tailwind

نسخه جدید پروژه FrontEndCoders که از Create React App (JS) به **Next.js 15 (App Router) + TypeScript + Tailwind CSS 3** مهاجرت داده شده است.

## تکنولوژی‌ها

- Next.js 15 با App Router
- React 19
- TypeScript (strict)
- Tailwind CSS 3 با `darkMode: "class"`
- EmailJS با پکیج رسمی `@emailjs/browser`

## اجرا

```bash
npm install
cp .env.example .env.local
npm run dev
```

سپس مرورگر را روی http://localhost:3000 باز کنید.

## بیلد production

```bash
npm run build
npm run start
```

## تایپ‌چک و لینت

```bash
npm run typecheck
npm run lint
```

## ساختار پروژه

```
src/
  app/
    layout.tsx          # روت لایه‌اوت (NavBar + SideBar + Background ثابت)
    page.tsx            # صفحه اصلی /
    services/page.tsx   # /services
    aboutus/page.tsx    # /aboutus
    contactus/page.tsx  # /contactus
    globals.css         # Tailwind + انیمیشن slowShift
  components/
    NavBar.tsx          # Client — منو، تم روشن/تیره
    SideBar.tsx         # Client — معرفی تیم + کپی ایمیل
    Background.tsx      # Client — گرادیان متحرک با موس
    Faq.tsx             # Client — آکاردئون سوالات
    HomeContent.tsx     # Client — اسلایدر پروژه‌ها + مهارت‌ها + خدمات
    ServicesContent.tsx # Server — خدمات + سوالات
    AboutUsContent.tsx  # Server — درباره ما
    ContactUsForm.tsx   # Client — فرم تماس با EmailJS
  assets/               # تصاویر منتقل‌شده از پروژه قبلی
  lib/
    theme-init.ts       # اسکریپت جلوگیری از فلش تم (FOUC)
public/
  favicon.jpg
  manifest.json
  robots.txt
```

## نکات مهاجرت

- `react-router-dom` حذف شد و مسیرها با App Router جایگزین شدند (`/`، `/services`، `/aboutus`، `/contactus`).
- کامپوننت‌های تعاملی (`useState`/`useEffect`) با `"use client"` مشخص شده‌اند؛ بقیه Server Component هستند.
- `emailjs-com` (منسوخ) با `@emailjs/browser` جایگزین شد و کلیدها به متغیر محیطی منتقل شدند (`.env.local`).
- دارک مود با کلاس `dark` روی `<html>` کار می‌کند و قبل از رندر با یک اسکریپت inline مقدار ذخیره‌شده خوانده می‌شود تا صفحه چشمک نزند.
- عکس‌ها با `next/image` رندر می‌شوند.

## متغیرهای محیطی

فایل `.env.example` را کپی کنید و مقادیر EmailJS خودتان را وارد کنید:

```
NEXT_PUBLIC_EMAILJS_SERVICE_ID=
NEXT_PUBLIC_EMAILJS_TEMPLATE_ID=
NEXT_PUBLIC_EMAILJS_PUBLIC_KEY=
```
