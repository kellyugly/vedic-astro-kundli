import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PAGES } from "@/lib/site";

export const metadata: Metadata = {
  title: PAGES["/get-app"].title,
  description: PAGES["/get-app"].description,
  alternates: { canonical: "/get-app" },
  openGraph: { type: "website", siteName: "Vedic Astro", title: PAGES["/get-app"].title, description: PAGES["/get-app"].description, url: "/get-app" },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
