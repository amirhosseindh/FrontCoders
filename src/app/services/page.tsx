import type { Metadata } from "next";
import ServicesContent from "@/components/ServicesContent";

export const metadata: Metadata = {
  title: "خدمات | FrontCoders",
  description:
    "خدمات تیم FrontCoders: طراحی سایت، طراحی UI/UX، سئو و طراحی لوگو.",
};

export default function ServicesPage() {
  return <ServicesContent />;
}
