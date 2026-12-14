"use client";

import { track } from "@vercel/analytics";

/** Records that a feature was used. Only the kind of action and the language are sent: never names, dates, places or results. */
export function logEvent(name: string, details: Record<string, string> = {}) {
  try {
    track(name, details);
  } catch {
    // Analytics must never get in the way of the page.
  }
}
