"use client";

import { usePathname } from "next/navigation";
import { useT } from "@/lib/i18n";
import { logEvent } from "@/lib/analytics";
import { SITE_URL } from "@/lib/site";

/** Opens WhatsApp with this page's link. The link carries no birth details. */
export function WhatsAppShare({ className = "", message = "Free Kundli, marriage matching and daily rashifal" }: { className?: string; message?: string }) {
  const { t } = useT();
  const path = usePathname();
  const link = SITE_URL + (path === "/" ? "" : path);
  const text = `${t(message)}\n${link}`;
  return (
    <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" onClick={() => logEvent("whatsapp_share", { page: path })}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#0f7a3d] px-5 text-sm font-semibold text-white hover:brightness-110 print:hidden ${className}`}>
      <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5 fill-current"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2c0 1.3 1 2.6 1.1 2.8s1.9 2.9 4.6 4.1c1.7.7 2.4.8 3.2.6.5-.1 1.5-.6 1.7-1.2s.2-1.1.2-1.2-.2-.2-.4-.3Z"/></svg>
      {t("Share on WhatsApp")}
    </a>
  );
}
