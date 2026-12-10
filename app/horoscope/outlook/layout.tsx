import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PAGES } from "@/lib/site";

export const metadata: Metadata = {
  title: PAGES["/horoscope/outlook"].title,
  description: PAGES["/horoscope/outlook"].description,
  alternates: { canonical: "/horoscope/outlook" },
  openGraph: { type: "website", siteName: "Vedic Astro", title: PAGES["/horoscope/outlook"].title, description: PAGES["/horoscope/outlook"].description, url: "/horoscope/outlook" },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
