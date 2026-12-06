"use client";

import { useT } from "@/lib/i18n";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  const { t } = useT();
  return (
    <main id="main" role="alert" className="px-4 py-24 text-center">
      <h1 className="font-serif text-2xl font-semibold text-[#6d1f2b]">{t("Something went wrong.")}</h1>
      <button type="button" onClick={() => retry()} className="mt-6 rounded-full bg-orange-600 px-6 py-3 font-semibold text-white">{t("Try again")}</button>
    </main>
  );
}
