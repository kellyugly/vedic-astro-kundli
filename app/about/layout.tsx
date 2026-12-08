import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PAGES } from "@/lib/site";

export const metadata: Metadata = {
  title: PAGES["/about"].title,
  description: PAGES["/about"].description,
  alternates: { canonical: "/about" },
  openGraph: { type: "website", siteName: "Vedic Astro", title: PAGES["/about"].title, description: PAGES["/about"].description, url: "/about" },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
