import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PAGES } from "@/lib/site";

export const metadata: Metadata = {
  title: PAGES["/guna-milan"].title,
  description: PAGES["/guna-milan"].description,
  alternates: { canonical: "/guna-milan" },
  openGraph: { title: PAGES["/guna-milan"].title, description: PAGES["/guna-milan"].description, url: "/guna-milan" },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
