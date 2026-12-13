import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PAGES } from "@/lib/site";

export const metadata: Metadata = {
  title: PAGES["/muhurat"].title,
  description: PAGES["/muhurat"].description,
  alternates: { canonical: "/muhurat" },
  openGraph: { type: "website", siteName: "Vedic Astro", title: PAGES["/muhurat"].title, description: PAGES["/muhurat"].description, url: "/muhurat" },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
