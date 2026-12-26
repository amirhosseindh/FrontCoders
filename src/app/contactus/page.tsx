import type { Metadata } from "next";
import ContactUsForm from "@/components/ContactUsForm";

export const metadata: Metadata = {
  title: "تماس با ما | FrontEndCoders",
  description: "برای شروع پروژه طراحی سایت یا سئو با تیم FrontEndCoders در تماس باشید.",
};

export default function ContactUsPage() {
  return <ContactUsForm />;
}
