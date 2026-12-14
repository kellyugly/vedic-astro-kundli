import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PAGES } from "@/lib/site";

export const metadata: Metadata = {
  title: PAGES["/how-we-calculate"].title,
  description: PAGES["/how-we-calculate"].description,
  alternates: { canonical: "/how-we-calculate" },
  openGraph: { type: "website", siteName: "Vedic Astro", title: PAGES["/how-we-calculate"].title, description: PAGES["/how-we-calculate"].description, url: "/how-we-calculate" },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
