import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

import "./globals.css";
import Background from "@/components/Background";
import ChatWidget from "@/components/chat/ChatWidget";
import NavBar from "@/components/NavBar";
import SideBar from "@/components/SideBar";
import { themeInitScript } from "@/lib/theme-init";

export const metadata: Metadata = {
  title: "FrontCoders | تیم طراحی و توسعه وب",
  description:
    "تیم FrontCoders — طراحی سایت، طراحی UI/UX، سئو و طراحی لوگو با کیفیت بالا و در زمان مقرر.",
  icons: {
    icon: "/favicon.jpg",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <section className="flex justify-center mx-auto w-full max-w-[1250px]">
          <Background />
          <section className="w-full p-5 flex flex-col place-content-center items-start gap-5 lg:grid lg:grid-cols-3 lg:auto-rows-auto">
            <NavBar />
            <SideBar />
            {children}
          </section>
        </section>
        <ChatWidget />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
