"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";

import Logo from "@/assets/img/logo.png";

type Theme = "dark" | "light";

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
}

const desktopLinkClass = (isActive: boolean) =>
  `w-36 flex justify-center gap-2 px-2 py-2 rounded-[0.25rem] hover:bg-slate-100 hover:text-black dark:text-white dark:hover:bg-slate-800 ${
    isActive ? "text-black bg-slate-100 dark:bg-slate-800" : "text-slate-500"
  }`;

const mobileLinkClass = (isActive: boolean) =>
  `flex gap-2 px-2 py-2 rounded-md hover:bg-slate-100 hover:text-black dark:text-white dark:hover:bg-slate-800 ${
    isActive ? "text-black bg-slate-100 dark:bg-slate-800" : "text-slate-500"
  }`;

function HomeIcon() {
  return (
    <svg className="w-6" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24">
      <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m4 12 8-8 8 8M6 10.5V19a1 1 0 0 0 1 1h3v-3a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v3h3a1 1 0 0 0 1-1v-8.5" />
    </svg>
  );
}

function CodeIcon() {
  return (
    <svg className="w-6" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24">
      <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m8 8-4 4 4 4m8 0 4-4-4-4m-2-3-4 14" />
    </svg>
  );
}

function AboutIcon() {
  return (
    <svg className="w-6" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24">
      <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0 0a8.949 8.949 0 0 0 4.951-1.488A3.987 3.987 0 0 0 13 16h-2a3.987 3.987 0 0 0-3.951 3.512A8.948 8.948 0 0 0 12 21Zm3-11a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
    </svg>
  );
}

function ContactIcon() {
  return (
    <svg className="w-6" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24">
      <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 9h5m3 0h2M7 12h2m3 0h5M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-6.616a1 1 0 0 0-.67.257l-2.88 2.592A.5.5 0 0 1 8 18.477V17a1 1 0 0 0-1-1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />
    </svg>
  );
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "صفحه اصلی", icon: <HomeIcon /> },
  { href: "/services", label: "خدمات", icon: <CodeIcon /> },
  { href: "/aboutus", label: "درباره ما", icon: <AboutIcon /> },
  { href: "/contactus", label: "تماس با ما", icon: <ContactIcon /> },
];

function SunIcon() {
  return (
    <svg className="w-6 h-6 text-yellow-400 rotate-180 transition-transform duration-300" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24">
      <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 5V3m0 18v-2M7.05 7.05 5.636 5.636m12.728 12.728L16.95 16.95M5 12H3m18 0h-2M7.05 16.95l-1.414 1.414M18.364 5.636 16.95 7.05M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg className="w-6 h-6 transition-transform duration-300" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24">
      <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 21a9 9 0 0 1-.5-17.986V3c-.354.966-.5 1.911-.5 3a9 9 0 0 0 9 9c.239 0 .254.018.488 0A9.004 9.004 0 0 1 12 21Z" />
    </svg>
  );
}

export default function NavBar() {
  const pathname = usePathname();
  const [menuToggle, setMenuToggle] = useState(false);
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("theme") as Theme | null;
    if (savedTheme === "dark" || savedTheme === "light") {
      setTheme(savedTheme);
      return;
    }
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    setTheme(prefersDark ? "dark" : "light");
  }, []);

  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    window.localStorage.setItem("theme", theme);
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  const menuOpen = () => setMenuToggle(true);
  const menuClose = () => setMenuToggle(false);

  return (
    <section className="w-full h-16 shadow-[0_8px_25px_rgba(0,0,0,0.25)] bg-white px-3 flex justify-between items-center rounded-2xl lg:col-start-1 lg:col-end-4 lg:row-start-1 lg:row-end-2 dark:bg-slate-900">
      <ul className="hidden lg:flex lg:justify-center lg:gap-1">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href;
          return (
            <li key={item.href}>
              <Link href={item.href} className={desktopLinkClass(isActive)}>
                {item.icon}
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="تغییر تم"
            className="p-2 mr-6 rounded-full transition-all duration-300"
          >
            {theme === "dark" ? <SunIcon /> : <MoonIcon />}
          </button>
        </li>
      </ul>

      {/* mobile menu button */}
      <section onClick={menuOpen} className="cursor-pointer lg:hidden" role="button" aria-label="باز کردن منو">
        <svg className="lg:hidden dark:text-white" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="40" height="40" fill="none" viewBox="0 0 24 24">
          <path stroke="currentColor" strokeLinecap="round" strokeWidth="2" d="M5 7h14M5 12h14M5 17h14" />
        </svg>
      </section>

      <section
        className={`fixed left-0 top-0 w-screen min-h-screen z-40 bg-slate-500 opacity-50 lg:hidden ${
          !menuToggle && "hidden"
        }`}
        onClick={menuClose}
      />

      <section
        className={`fixed top-0 right-0 w-72 min-h-screen z-50 bg-white dark:bg-slate-900 duration-500 transform ease-in-out px-5 lg:hidden ${
          menuToggle ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <section className="flex justify-center items-center">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="تغییر تم"
            className="p-2 ml-6 rounded-full transition-all duration-300"
          >
            {theme === "dark" ? <SunIcon /> : <MoonIcon />}
          </button>

          <span className="dark:text-white">FrontEndCoders</span>
          <Image className="w-20 h-auto" src={Logo} alt="logo" />
        </section>

        <ul className="flex justify-center flex-col gap-5 text-right mt-8">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            return (
              <li key={item.href}>
                <Link href={item.href} onClick={menuClose} className={mobileLinkClass(isActive)}>
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* logo */}
      <section className="flex justify-center items-center gap-2">
        <h1 className="dark:text-white">FrontEndCoders</h1>
        <Image className="w-20 h-auto" src={Logo} alt="logo" />
      </section>
    </section>
  );
}
