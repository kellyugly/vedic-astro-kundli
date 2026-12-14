import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { SkipLink } from "@/components/SkipLink";
import { VisitLogger } from "@/components/VisitLogger";
import { PAGES, SITE_URL } from "@/lib/site";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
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
  metadataBase: new URL(SITE_URL),
  title: { default: `Vedic Astro — ${PAGES["/"].title}`, template: "%s · Vedic Astro" },
  description: PAGES["/"].description,
  applicationName: "Vedic Astro",
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: "Vedic Astro", title: `Vedic Astro — ${PAGES["/"].title}`, description: PAGES["/"].description },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#6d1f2b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <SkipLink />
        <SiteHeader />
        <div className="flex-1">{children}</div>
        <SiteFooter />
        {/* Counts visits for the owner in Vercel; no cookies, no birth details. */}
        <Analytics />
        <VisitLogger />
        <SpeedInsights />
      </body>
    </html>
  );
}
