import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PAGES } from "@/lib/site";

export const metadata: Metadata = {
  title: PAGES["/pandit-checks"].title,
  description: PAGES["/pandit-checks"].description,
  alternates: { canonical: "/pandit-checks" },
  openGraph: { title: PAGES["/pandit-checks"].title, description: PAGES["/pandit-checks"].description, url: "/pandit-checks" },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
