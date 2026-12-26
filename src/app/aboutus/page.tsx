import type { Metadata } from "next";
import AboutUsContent from "@/components/AboutUsContent";

export const metadata: Metadata = {
  title: "درباره ما | FrontEndCoders",
  description: "آشنایی با اعضای تیم FrontEndCoders و تخصص‌های ما.",
};

export default function AboutUsPage() {
  return <AboutUsContent />;
}
