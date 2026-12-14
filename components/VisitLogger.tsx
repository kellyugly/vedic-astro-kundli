"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** Tells our own server that a page was opened. Sends the page, the language and where the visitor came from: nothing else. */
export function VisitLogger() {
  const path = usePathname();
  useEffect(() => {
    if (path.startsWith("/admin")) return;
    const body = JSON.stringify({ path, lang: window.localStorage.getItem("vedic-lang") ?? "en", ref: document.referrer });
    fetch("/api/visit", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } }).catch(() => {});
  }, [path]);
  return null;
}
