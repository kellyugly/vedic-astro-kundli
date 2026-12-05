import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Vedic Astro Kundli — Obsidian Dashboard",
  description:
    "Sidereal (Lahiri) Vedic kundli with North/South Indian charts, Photon place search, and numerology.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
    >
      <body className="obsidian-bg obsidian-grid min-h-full flex flex-col">
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
