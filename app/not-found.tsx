"use client";

import Link from "next/link";
import { useT } from "@/lib/i18n";

export default function NotFound() {
  const { t } = useT();
  return (
    <main id="main" className="px-4 py-24 text-center">
      <h1 className="font-serif text-2xl font-semibold text-[#6d1f2b]">{t("This page does not exist.")}</h1>
      <Link href="/" className="mt-6 inline-block rounded-full bg-orange-600 px-6 py-3 font-semibold text-white">{t("Go to the home page")}</Link>
    </main>
  );
}
