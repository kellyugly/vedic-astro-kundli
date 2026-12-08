import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PAGES } from "@/lib/site";

export const metadata: Metadata = {
  title: PAGES["/matching"].title,
  description: PAGES["/matching"].description,
  alternates: { canonical: "/matching" },
  openGraph: { type: "website", siteName: "Vedic Astro", title: PAGES["/matching"].title, description: PAGES["/matching"].description, url: "/matching" },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
