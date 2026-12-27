"use client";

import { useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import emailjs from "@emailjs/browser";

import Faq from "./Faq";
import TurnstileWidget from "./TurnstileWidget";

interface ContactFormData {
  name: string;
  email: string;
  subject: string;
  budget: string;
  message: string;
}

type FormStatus =
  | { type: "success" | "error"; message: string }
  | "";

const INITIAL_FORM: ContactFormData = {
  name: "",
  email: "",
  subject: "",
  budget: "",
  message: "",
};

const inputClassName =
  "w-full p-3 rounded-md border outline-none dark:bg-slate-900 dark:border-none";

export default function ContactUsForm() {
  const [formData, setFormData] = useState<ContactFormData>(INITIAL_FORM);
  const [status, setStatus] = useState<FormStatus>("");
  const [isSending, setIsSending] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaVersion, setCaptchaVersion] = useState(0);
  const captchaRequired = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) || process.env.NODE_ENV === "production";
  const honeypotRef = useRef<HTMLInputElement>(null);
  const formStartedAt = useRef(Date.now());

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const validateForm = (): string => {
    if (!formData.name.trim()) return "نام و نام خانوادگی الزامی است";
    if (!formData.email.trim()) return "ایمیل الزامی است";
    if (!/\S+@\S+\.\S+/.test(formData.email)) return "ایمیل معتبر نیست";
    if (!formData.subject.trim()) return "موضوع را وارد کنید";
    if (!formData.budget.trim()) return "بودجه را انتخاب کنید";
    if (!formData.message.trim()) return "توضیحات نمی‌تواند خالی باشد";
    if (formData.name.length > 100 || formData.subject.length > 150 || formData.message.length > 3000) return "طول یکی از فیلدها بیش از حد مجاز است";

    return "";
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (honeypotRef.current?.value || Date.now() - formStartedAt.current < 2500) return;

    const error = validateForm();
    if (error) {
      setStatus({ type: "error", message: error });
      return;
    }

    if (captchaRequired && !captchaToken) {
      setStatus({ type: "error", message: "لطفاً ابتدا تأیید امنیتی را انجام دهید." });
      return;
    }

    const serviceId = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID;
    const templateId = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID;
    const publicKey = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY;

    if (!serviceId || !templateId || !publicKey) {
      setStatus({
        type: "error",
        message:
          "تنظیمات ارسال ایمیل کامل نیست. متغیرهای NEXT_PUBLIC_EMAILJS_* را در فایل .env.local تنظیم کنید.",
      });
      return;
    }

    setIsSending(true);

    try {
      if (captchaRequired) {
        const verification = await fetch("/api/verify-turnstile", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: captchaToken }),
        });
        if (!verification.ok) {
          setCaptchaToken(null);
          setCaptchaVersion((version) => version + 1);
          throw new Error("Turnstile verification failed");
        }
      }

      await emailjs.send(
        serviceId,
        templateId,
        {
          name: formData.name,
          email: formData.email,
          subject: formData.subject,
          budget: formData.budget,
          message: formData.message,
          // aliases for templates that use different variable names
          from_name: formData.name,
          from_email: formData.email,
          reply_to: formData.email,
          to_name: "FrontCoders",
        },
        { publicKey }
      );

      setStatus({
        type: "success",
        message: "پیام شما با موفقیت ارسال شد!",
      });
      setFormData(INITIAL_FORM);
      setCaptchaToken(null);
      setCaptchaVersion((version) => version + 1);
      formStartedAt.current = Date.now();
    } catch (err) {
      setCaptchaToken(null);
      if (captchaRequired) setCaptchaVersion((version) => version + 1);
      console.error("Contact form submission failed:", err);
      setStatus({
        type: "error",
        message: "ارسال پیام ناموفق بود. لطفاً دوباره تلاش کنید.",
      });
    }    } finally {
      setIsSending(false);
    }
  };

  return (
    <section className="w-full h-full flex flex-col gap-6 shadow-[0_8px_25px_rgba(0,0,0,0.25)] bg-white p-6 rounded-2xl lg:col-start-2 lg:col-end-4 lg:row-start-2 lg:row-end-5 dark:bg-slate-900 dark:text-white">
      <h3 className="text-3xl font-semibold">تماس با ما</h3>
      <p className="text-justify text-slate-500 dark:text-slate-300">
        تیم ما اماده ی همکاری و اجرای پروژه های شما در زمینه های طراحی سایت و
        سئو در کوتاه ترین زمان ممکن اعلام امادگی میکند و همچنین برای عملی کردن
        ایده های خود روی کمک ما حساب کنید.
      </p>

      <section className="bg-slate-100 rounded-lg p-6 dark:bg-slate-800">
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <input ref={honeypotRef} type="text" name="company_website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
          <div>
            <label htmlFor="contact-name" className="block mb-1 text-sm font-medium">
              نام و نام خانوادگی
            </label>
            <input
              id="contact-name"
              type="text"
              name="name"
              className={inputClassName}
              value={formData.name}
              onChange={handleChange}
              autoComplete="name"
              maxLength={100}
            />
          </div>

          <div>
            <label htmlFor="contact-email" className="block mb-1 text-sm font-medium">
              ایمیل
            </label>
            <input
              id="contact-email"
              type="email"
              name="email"
              className={inputClassName}
              value={formData.email}
              onChange={handleChange}
              autoComplete="email"
              dir="ltr"
              maxLength={254}
            />
          </div>

          <div>
            <label htmlFor="contact-subject" className="block mb-1 text-sm font-medium">
              موضوع
            </label>
            <input
              id="contact-subject"
              type="text"
              name="subject"
              className={inputClassName}
              value={formData.subject}
              maxLength={150}
              onChange={handleChange}
            />
          </div>

          <div>
            <label htmlFor="contact-budget" className="block mb-1 text-sm font-medium">
              بودجه
            </label>
            <select
              id="contact-budget"
              name="budget"
              className="w-full bg-white cursor-pointer p-3 rounded-md border outline-none dark:bg-slate-900 dark:border-none"
              value={formData.budget}
              onChange={handleChange}
            >
              <option value="">انتخاب کنید</option>
              <option value="۱۰ میلیون">۱۰ میلیون</option>
              <option value="۱۰ تا ۱۵ میلیون">۱۰ تا ۱۵ میلیون</option>
              <option value="۱۵ تا ۲۰ میلیون">۱۵ تا ۲۰ میلیون</option>
              <option value="بیشتر از ۲۰ میلیون">بیشتر از ۲۰ میلیون</option>
            </select>
          </div>

          <div>
            <label htmlFor="contact-message" className="block mb-1 text-sm font-medium">
              توضیحات
            </label>
            <textarea
              id="contact-message"
              name="message"
              className="w-full p-3 rounded-md border h-32 resize-none outline-none dark:bg-slate-900 dark:border-none"
              value={formData.message}
              maxLength={3000}
              onChange={handleChange}
            />
          </div>

          {captchaRequired && (
            <TurnstileWidget key={captchaVersion} onToken={setCaptchaToken} />
          )}

          {status && (
            <p
              className={`text-sm p-2 rounded-md text-white ${
                status.type === "success" ? "bg-green-500" : "bg-red-500"
              }`}
            >
              {status.message}
            </p>
          )}

          <button
            type="submit"
            disabled={isSending}
            className="w-full bg-teal-700 text-white p-3 rounded-lg hover:bg-teal-800 transition disabled:opacity-60 dark:bg-slate-900 dark:hover:bg-slate-800/80"
          >
            {isSending ? "در حال ارسال..." : "ارسال فرم"}
          </button>
        </form>
      </section>

      <Faq />
    </section>
  );
}
