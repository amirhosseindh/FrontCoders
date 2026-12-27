import type { Metadata } from "next";
import ContactUsForm from "@/components/ContactUsForm";

export const metadata: Metadata = {
  title: "تماس با ما | FrontCoders",
  description: "برای شروع پروژه طراحی سایت یا سئو با تیم FrontCoders در تماس باشید.",
};

export default function ContactUsPage() {
  return <ContactUsForm />;
}
