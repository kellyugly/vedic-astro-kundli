import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PAGES } from "@/lib/site";

export const metadata: Metadata = {
  title: PAGES["/baby-names"].title,
  description: PAGES["/baby-names"].description,
  alternates: { canonical: "/baby-names" },
  openGraph: { type: "website", siteName: "Vedic Astro", title: PAGES["/baby-names"].title, description: PAGES["/baby-names"].description, url: "/baby-names" },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
