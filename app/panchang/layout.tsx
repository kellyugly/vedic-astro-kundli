import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PAGES } from "@/lib/site";

export const metadata: Metadata = {
  title: PAGES["/panchang"].title,
  description: PAGES["/panchang"].description,
  alternates: { canonical: "/panchang" },
  openGraph: { type: "website", siteName: "Vedic Astro", title: PAGES["/panchang"].title, description: PAGES["/panchang"].description, url: "/panchang" },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
