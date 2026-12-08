import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PAGES } from "@/lib/site";

export const metadata: Metadata = {
  title: PAGES["/numerology"].title,
  description: PAGES["/numerology"].description,
  alternates: { canonical: "/numerology" },
  openGraph: { type: "website", siteName: "Vedic Astro", title: PAGES["/numerology"].title, description: PAGES["/numerology"].description, url: "/numerology" },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
