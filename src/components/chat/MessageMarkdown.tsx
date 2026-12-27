"use client";

import { memo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * رندر امن Markdown پاسخ‌های دستیار.
 *
 * - بدون dangerouslySetInnerHTML (XSS-safe)
 * - پشتیبانی از جدول، لیست، لینک داخلی و بلوک کد (GFM)
 * - بلوک‌های کد LTR می‌مانند تا کد خوانا بماند، بقیه متن از RTL صفحه پیروی می‌کند.
 */
const MessageMarkdown = memo(function MessageMarkdown({ text }: { text: string }) {
  return (
    <div dir="auto" className="chat-markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children, ...props }) => {
            const isExternal =
              href?.startsWith("http://") || href?.startsWith("https://");
            return (
              <a
                href={href}
                {...(isExternal
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
                className="font-medium text-teal-700 underline underline-offset-2 hover:text-teal-800 dark:text-teal-300 dark:hover:text-teal-200"
                {...props}
              >
                {children}
              </a>
            );
          },
          code: ({ className, children, ...props }) => {
            const isBlock = Boolean(className);
            if (isBlock) {
              return (
                <code dir="ltr" className={className} {...props}>
                  {children}
                </code>
              );
            }
            return (
              <code
                dir="ltr"
                className="rounded bg-slate-200/70 px-1 py-0.5 font-mono text-[0.85em] dark:bg-slate-700/70"
                {...props}
              >
                {children}
              </code>
            );
          },
          pre: ({ children }) => (
            <pre
              dir="ltr"
              className="my-2 overflow-x-auto rounded-lg bg-slate-900 p-3 text-left font-mono text-[13px] leading-6 text-slate-100 dark:bg-black/60"
            >
              {children}
            </pre>
          ),
          ul: ({ children }) => (
            <ul className="my-2 list-disc space-y-1 ps-5">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="my-2 list-decimal space-y-1 ps-5">{children}</ol>
          ),
          p: ({ children }) => <p className="my-1.5 leading-7">{children}</p>,
          h1: ({ children }) => (
            <h3 className="mb-1 mt-3 text-base font-bold">{children}</h3>
          ),
          h2: ({ children }) => (
            <h3 className="mb-1 mt-3 text-base font-bold">{children}</h3>
          ),
          h3: ({ children }) => (
            <h4 className="mb-1 mt-2 font-bold">{children}</h4>
          ),
          table: ({ children }) => (
            <span className="my-2 block overflow-x-auto">
              <table className="w-full border-collapse text-sm">{children}</table>
            </span>
          ),
          th: ({ children }) => (
            <th className="border border-slate-300 bg-slate-100 px-2 py-1 text-start font-semibold dark:border-slate-600 dark:bg-slate-800">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border border-slate-300 px-2 py-1 dark:border-slate-600">
              {children}
            </td>
          ),
          blockquote: ({ children }) => (
            <blockquote className="my-2 border-r-2 border-teal-600 ps-3 text-slate-600 dark:border-teal-400 dark:text-slate-300">
              {children}
            </blockquote>
          ),
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
});

export default MessageMarkdown;
