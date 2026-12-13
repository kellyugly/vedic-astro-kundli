import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PAGES } from "@/lib/site";

export const metadata: Metadata = {
  title: PAGES["/vastu"].title,
  description: PAGES["/vastu"].description,
  alternates: { canonical: "/vastu" },
  openGraph: { type: "website", siteName: "Vedic Astro", title: PAGES["/vastu"].title, description: PAGES["/vastu"].description, url: "/vastu" },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
