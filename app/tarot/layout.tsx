import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PAGES } from "@/lib/site";

export const metadata: Metadata = {
  title: PAGES["/tarot"].title,
  description: PAGES["/tarot"].description,
  alternates: { canonical: "/tarot" },
  openGraph: { type: "website", siteName: "Vedic Astro", title: PAGES["/tarot"].title, description: PAGES["/tarot"].description, url: "/tarot" },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
