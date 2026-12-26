"use client";

import { useState } from "react";
import Link from "next/link";
import Image, { type StaticImageData } from "next/image";

import figmaIcon from "@/assets/img/figma.png";
import photoshopIcon from "@/assets/img/photoshop.png";
import reactIcon from "@/assets/img/react.png";
import sassIcon from "@/assets/img/sass.png";
import tailwindcssIcon from "@/assets/img/tailwindcss.png";
import wordpressIcon from "@/assets/img/wordpress.png";
import logodesignIcon from "@/assets/img/Logo_design.svg";
import seoIcon from "@/assets/img/Seo.svg";
import uiuxIcon from "@/assets/img/Ui_Ux.svg";
import webdevelopmentIcon from "@/assets/img/Web_Development.svg";
import project1 from "@/assets/projects_pictures/frontendcoders.png";

interface Slide {
  name: string;
  pic: StaticImageData;
}

interface Skill {
  icon: StaticImageData;
  alt: string;
  label: string;
  widthClass: string;
}

interface ServiceCard {
  icon: StaticImageData;
  alt: string;
  label: string;
}

const SLIDES: Slide[] = [
  {
    name: "FrontEndCoders",
    pic: project1,
  },
];

const SKILLS: Skill[] = [
  { icon: figmaIcon, alt: "figma", label: "Figma", widthClass: "w-[48%]" },
  { icon: photoshopIcon, alt: "photoshop", label: "Photoshop", widthClass: "w-[45%]" },
  { icon: wordpressIcon, alt: "wordpress", label: "Wordpress", widthClass: "w-[45%]" },
  { icon: sassIcon, alt: "sass", label: "Sass", widthClass: "w-[45%]" },
  { icon: tailwindcssIcon, alt: "tailwind", label: "Tailwind", widthClass: "w-[45%]" },
  { icon: reactIcon, alt: "react", label: "React", widthClass: "w-[45%]" },
];

const SERVICES: ServiceCard[] = [
  { icon: uiuxIcon, alt: "ui/ux", label: "طراحی رابط کاربری" },
  { icon: webdevelopmentIcon, alt: "web_design", label: "طراحی سایت" },
  { icon: seoIcon, alt: "seo", label: "سئو" },
  { icon: logodesignIcon, alt: "logo_design", label: "طراحی لوگو" },
];

export default function HomeContent() {
  const [index, setIndex] = useState<number>(0);

  const next = () => {
    setIndex((prev) => (prev + 1) % SLIDES.length);
  };

  const prev = () => {
    setIndex((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  };

  const currentSlide = SLIDES[index];

  return (
    <>
      {/* recently projects */}
      <section className="w-full h-full shadow-[0_8px_25px_rgba(0,0,0,0.25)] bg-white rounded-2xl p-6 lg:col-start-2 lg:col-end-4 lg:row-start-2 lg:row-end-3 dark:bg-slate-900 dark:text-white">
        <h3 className="text-2xl font-semibold">پروژه های اخیر</h3>

        <section className="w-full mt-6 relative flex flex-col items-center">
          <a
            href="https://www.frontendcoders.ir"
            className="w-full h-full flex flex-col items-center gap-2"
          >
            <Image
              src={currentSlide.pic}
              alt="slide"
              className="w-full h-64 object-cover object-top rounded-lg cursor-pointer hover:opacity-80"
            />
            <p className="text-lg cursor-pointer">{currentSlide.name}</p>
          </a>

          <section className="absolute top-[-5%] w-full h-full px-2 flex justify-between items-center pointer-events-none">
            <button
              type="button"
              onClick={next}
              aria-label="اسلاید بعدی"
              className="bg-white/80 p-2 rounded-full shadow dark:bg-slate-800 pointer-events-auto"
            >
              <svg className="w-6 h-6" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24">
                <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m9 5 7 7-7 7" />
              </svg>
            </button>
            <button
              type="button"
              onClick={prev}
              aria-label="اسلاید قبلی"
              className="bg-white/80 p-2 rounded-full shadow dark:bg-slate-800 pointer-events-auto"
            >
              <svg className="w-6 h-6" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24">
                <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m15 19-7-7 7-7" />
              </svg>
            </button>
          </section>
        </section>
      </section>

      {/* skills */}
      <section className="w-full h-full shadow-[0_8px_25px_rgba(0,0,0,0.25)] bg-white rounded-2xl p-6 lg:col-start-2 lg:col-end-4 lg:row-start-3 lg:row-end-4 dark:bg-slate-900 dark:text-white">
        <h3 className="text-2xl font-semibold">تکنولوژی ها</h3>

        <section className="flex flex-wrap justify-center items-center mt-4 gap-4">
          {SKILLS.map((skill) => (
            <section
              key={skill.label}
              className={`flex flex-col ${skill.widthClass} justify-center items-center md:w-[30%]`}
            >
              <section className="rounded-lg bg-light p-3">
                <Image
                  src={skill.icon}
                  alt={skill.alt}
                  className="w-[30%] max-w-[200px] mx-auto h-auto"
                />
              </section>
              <p className="mt-1 text-lg font-medium">{skill.label}</p>
            </section>
          ))}
        </section>
      </section>

      {/* services */}
      <section className="w-full h-full shadow-[0_8px_25px_rgba(0,0,0,0.25)] bg-white rounded-2xl p-6 lg:col-start-1 lg:col-end-4 lg:row-start-4 lg:row-end-5 dark:bg-slate-900 dark:text-white">
        <section className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-2xl font-semibold">خدمات ما</h3>
          <Link
            href="/services"
            className="inline-flex items-center justify-center gap-2 border-b text-center text-base text-primary transition hover:border-b-primary"
          >
            <span> همه ی خدمات </span>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.5"
              className="h-5 w-5"
            >
              <path d="M4.167 10h11.666m-4.999 5 5-5m-5-5 5 5" />
            </svg>
          </Link>
        </section>

        <section className="mt-4 flex flex-wrap gap-5 justify-center items-center">
          {SERVICES.map((service) => (
            <section
              key={service.label}
              className="flex flex-col items-center w-full rounded-xl bg-slate-100 dark:bg-slate-800 p-4 md:w-[48%] lg:w-[23%]"
            >
              <section className="w-full h-52 rounded-lg bg-white p-6">
                <Image
                  className="object-contain w-full h-full"
                  src={service.icon}
                  alt={service.alt}
                />
              </section>
              <p className="mt-2 text-lg font-medium">{service.label}</p>
            </section>
          ))}
        </section>
      </section>
    </>
  );
}
