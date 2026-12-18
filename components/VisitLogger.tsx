"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

interface Hints {
  getHighEntropyValues?: (keys: string[]) => Promise<{ model?: string; platformVersion?: string; architecture?: string }>;
}
type Nav = Navigator & { userAgentData?: Hints; connection?: { effectiveType?: string; saveData?: boolean }; deviceMemory?: number };

const random = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID().replace(/-/g, "").slice(0, 12) : Math.random().toString(36).slice(2, 14));

/** A random code kept in this browser, so the owner can tell a new visitor from one who came back. It holds nothing about the person. */
function deviceCode(): { id: string; isNew: boolean } {
  try {
    const saved = window.localStorage.getItem("vedic-did");
    if (saved) return { id: saved, isNew: false };
    const id = random();
    window.localStorage.setItem("vedic-did", id);
    return { id, isNew: true };
  } catch {
    return { id: "", isNew: false };
  }
}
/** How many separate visits this browser has made: counted once per browser session. */
function countVisit(): number {
  try {
    const total = Number(window.localStorage.getItem("vedic-visits") ?? 0);
    if (window.sessionStorage.getItem("vedic-counted")) return total || 1;
    window.sessionStorage.setItem("vedic-counted", "1");
    window.localStorage.setItem("vedic-visits", String(total + 1));
    return total + 1;
  } catch {
    return 1;
  }
}
function sessionCode(): string {
  try {
    const saved = window.sessionStorage.getItem("vedic-sid");
    if (saved) return saved;
    const id = random();
    window.sessionStorage.setItem("vedic-sid", id);
    return id;
  } catch {
    return "";
  }
}

/**
 * Tells our own server that a page was opened and how long it stayed in view. Sends the page, language, where the visitor
 * came from, the screen and browser (so the owner can see which devices people use) and an anonymous device code.
 * Never sends a name, birth details or anything typed into the site.
 */
export function VisitLogger() {
  const path = usePathname();
  useEffect(() => {
    if (path.startsWith("/admin")) return;
    // A visitor whose browser says "Do Not Track" is not logged.
    if (navigator.doNotTrack === "1") return;
    let cancelled = false;
    const nav = navigator as Nav;
    const { id, isNew } = deviceCode();
    const sid = sessionCode();
    const visitNo = countVisit();
    const base = { path, d: id, sid };

    (async () => {
      let hints: { model?: string; platformVersion?: string; architecture?: string } = {};
      try { hints = (await nav.userAgentData?.getHighEntropyValues?.(["model", "platformVersion", "architecture"])) ?? {}; } catch { /* not offered */ }
      if (cancelled) return;
      const params = new URLSearchParams(window.location.search);
      const body = JSON.stringify({
        ...base,
        lang: window.localStorage.getItem("vedic-lang") ?? "en",
        ref: document.referrer,
        nw: isNew,
        vn: visitNo,
        model: hints.model ?? "",
        osv: hints.platformVersion ?? "",
        arch: hints.architecture ?? "",
        scr: `${window.screen.width}x${window.screen.height}@${window.devicePixelRatio || 1}`,
        vp: `${window.innerWidth}x${window.innerHeight}`,
        tz: Intl.DateTimeFormat().resolvedOptions().timeZone ?? "",
        bl: navigator.language ?? "",
        net: nav.connection?.effectiveType ?? "",
        mem: nav.deviceMemory ?? 0,
        cores: navigator.hardwareConcurrency ?? 0,
        touch: navigator.maxTouchPoints > 0,
        pwa: window.matchMedia("(display-mode: standalone)").matches,
        utm: [params.get("utm_source"), params.get("utm_medium"), params.get("utm_campaign")].filter(Boolean).join(" / "),
      });
      fetch("/api/visit", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } }).catch(() => {});
    })();

    // Time the page was in view, sent when the visitor leaves or switches away.
    let since = document.visibilityState === "visible" ? performance.now() : 0;
    const flush = () => {
      if (!since) return;
      const secs = Math.round((performance.now() - since) / 1000);
      since = 0;
      if (secs < 1) return;
      navigator.sendBeacon?.("/api/visit", new Blob([JSON.stringify({ ...base, k: "leave", secs: Math.min(secs, 3600) })], { type: "application/json" }));
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
      else since = performance.now();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flush);
    return () => {
      cancelled = true;
      flush();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flush);
    };
  }, [path]);
  return null;
}
