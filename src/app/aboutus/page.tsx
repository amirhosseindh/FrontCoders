import type { Metadata } from "next";
import AboutUsContent from "@/components/AboutUsContent";

export const metadata: Metadata = {
  title: "درباره ما | FrontCoders",
  description: "آشنایی با اعضای تیم FrontCoders و تخصص‌های ما.",
};

export default function AboutUsPage() {
  return <AboutUsContent />;
}
