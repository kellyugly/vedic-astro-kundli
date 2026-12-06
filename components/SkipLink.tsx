"use client";

import { useT } from "@/lib/i18n";

export function SkipLink() {
  const { t } = useT();
  return (
    <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-full focus:bg-[#6d1f2b] focus:px-4 focus:py-2 focus:text-white">
      {t("Skip to content")}
    </a>
  );
}
