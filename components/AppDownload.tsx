"use client";

import { useSyncExternalStore } from "react";
import { useT } from "@/lib/i18n";

const never = () => () => {};
/** The app adds this to the browser name, so it doesn't offer itself for download. */
const insideApp = () => navigator.userAgent.includes("VedicAstroApp");

export function AppDownload({ className = "border-white/40 text-white hover:bg-white/10" }: { className?: string }) {
  const { t } = useT();
  const hidden = useSyncExternalStore(never, insideApp, () => false);
  if (hidden) return null;
  return (
    <a href="/vedic-astro.apk" download className={`inline-flex min-h-11 items-center justify-center rounded-full border px-5 text-sm font-semibold print:hidden ${className}`}>
      {t("Download the Android app")}
    </a>
  );
}
