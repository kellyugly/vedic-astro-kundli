import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PAGES } from "@/lib/site";

export const metadata: Metadata = {
  title: PAGES["/horoscope"].title,
  description: PAGES["/horoscope"].description,
  alternates: { canonical: "/horoscope" },
  openGraph: { type: "website", siteName: "Vedic Astro", title: PAGES["/horoscope"].title, description: PAGES["/horoscope"].description, url: "/horoscope" },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
