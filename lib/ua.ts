/** A reading of the browser's user-agent text (plus what the browser itself reports): device, model, system and browser. */

export interface ParsedUA {
  device: string;
  os: string;
  osVersion: string;
  browser: string;
  browserVersion: string;
  /** The model code the user-agent text gives (Android phones), if any. */
  model: string;
  bot: boolean;
}

export function parseUserAgent(ua: string): ParsedUA {
  const bot = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|monitor/i.test(ua);
  const device = /ipad|tablet/i.test(ua) ? "Tablet" : /mobi|android|iphone/i.test(ua) ? "Phone" : "Computer";
  const os = /android/i.test(ua) ? "Android" : /iphone|ipad|ipod/i.test(ua) ? "iOS" : /windows/i.test(ua) ? "Windows" : /mac os/i.test(ua) ? "macOS" : /cros/i.test(ua) ? "ChromeOS" : /linux/i.test(ua) ? "Linux" : "Other";
  const browser = /VedicAstroApp/.test(ua) ? "Android app" : /edg(e|a|ios)?\//i.test(ua) ? "Edge" : /samsungbrowser/i.test(ua) ? "Samsung Internet" : /firefox|fxios/i.test(ua) ? "Firefox" : /opr\/|opera/i.test(ua) ? "Opera" : /crios|chrome/i.test(ua) ? "Chrome" : /safari/i.test(ua) ? "Safari" : "Other";
  const first = (re: RegExp) => re.exec(ua)?.[1] ?? "";
  const browserVersion = browser === "Edge" ? first(/edg(?:e|a|ios)?\/([\d.]+)/i)
    : browser === "Samsung Internet" ? first(/samsungbrowser\/([\d.]+)/i)
    : browser === "Firefox" ? first(/(?:firefox|fxios)\/([\d.]+)/i)
    : browser === "Opera" ? first(/opr\/([\d.]+)/i)
    : browser === "Chrome" ? first(/(?:crios|chrome)\/([\d.]+)/i)
    : browser === "Safari" ? first(/version\/([\d.]+)/i) : "";
  const osVersion = os === "Android" ? first(/android ([\d.]+)/i)
    : os === "iOS" ? first(/os ([\d_]+) like mac/i).replace(/_/g, ".")
    : os === "Windows" ? first(/windows nt ([\d.]+)/i) : "";
  // Chrome hides the model as "K" in newer versions; the page then sends it separately.
  const model = os === "Android" ? first(/android [\d.]+; ([^;)]+?)(?: build|[;)])/i).trim().replace(/^K$/, "") : "";
  return { device, os, osVersion, browser, browserVersion: browserVersion.split(".")[0], model, bot };
}

const SAMSUNG: Record<string, string> = {
  "S918": "Galaxy S23 Ultra", "S916": "Galaxy S23+", "S911": "Galaxy S23", "S908": "Galaxy S22 Ultra", "S906": "Galaxy S22+", "S901": "Galaxy S22",
  "S928": "Galaxy S24 Ultra", "S926": "Galaxy S24+", "S921": "Galaxy S24", "A546": "Galaxy A54 5G", "A536": "Galaxy A53 5G", "A346": "Galaxy A34 5G",
  "A556": "Galaxy A55 5G", "A256": "Galaxy A25 5G", "A155": "Galaxy A15", "M146": "Galaxy M14 5G", "M346": "Galaxy M34 5G",
};

/** A friendly name for an Android model code ("SM-S918B" becomes "Samsung Galaxy S23 Ultra"). */
export function androidName(model: string): string {
  const m = model.trim();
  if (!m) return "";
  const samsung = /^SM-([A-Z]\d{3})/i.exec(m);
  if (samsung) return `Samsung ${SAMSUNG[samsung[1].toUpperCase()] ?? m}`;
  if (/^pixel/i.test(m)) return `Google ${m}`;
  if (/^RMX/i.test(m)) return `Realme ${m}`;
  if (/^(CPH|PH[A-Z]\d)/i.test(m)) return `OPPO / OnePlus ${m}`;
  if (/^(Redmi|POCO|Mi |M\d{4}[A-Z]|\d{5}[A-Z0-9]{3,})/i.test(m)) return /^(Redmi|POCO|Mi )/i.test(m) ? `Xiaomi ${m}` : `Xiaomi ${m}`;
  if (/^(V\d{4}|vivo)/i.test(m)) return /^vivo/i.test(m) ? m : `vivo ${m}`;
  if (/^(moto|XT\d)/i.test(m)) return `Motorola ${m}`;
  if (/^(infinix|X\d{3,4}[A-Z]?$)/i.test(m)) return `Infinix ${m}`;
  if (/^tecno/i.test(m)) return m;
  if (/^itel/i.test(m)) return m;
  if (/^nokia/i.test(m)) return m;
  if (/^(IN20|KB20|LE21|NE22|CPH)/i.test(m)) return `OnePlus ${m}`;
  return m;
}

/** An iPhone does not name its model; the screen size narrows it down. The result is a guess and says so. */
export function iphoneGuess(width: number, height: number, ratio: number): string {
  const w = Math.min(width, height);
  const h = Math.max(width, height);
  const key = `${w}x${h}@${Math.round(ratio)}`;
  const table: Record<string, string> = {
    "320x568@2": "iPhone SE (1st gen) / 5s",
    "375x667@2": "iPhone 6 / 7 / 8 / SE (2nd or 3rd gen)",
    "414x736@3": "iPhone 6 / 7 / 8 Plus",
    "375x812@3": "iPhone X / XS / 11 Pro / 12 mini / 13 mini",
    "414x896@2": "iPhone XR / 11",
    "414x896@3": "iPhone XS Max / 11 Pro Max",
    "390x844@3": "iPhone 12 / 12 Pro / 13 / 13 Pro / 14",
    "428x926@3": "iPhone 12 Pro Max / 13 Pro Max / 14 Plus",
    "393x852@3": "iPhone 14 Pro / 15 / 15 Pro / 16",
    "430x932@3": "iPhone 14 Pro Max / 15 Plus / 15 Pro Max / 16 Plus",
    "402x874@3": "iPhone 16 Pro",
    "440x956@3": "iPhone 16 Pro Max",
  };
  return table[key] ?? "iPhone";
}

/** One line naming the device as well as it can be known. */
export function deviceName(v: { device: string; os: string; model?: string; scr?: string }): string {
  if (v.os === "Android" && v.model) return androidName(v.model);
  if (v.os === "iOS" && v.scr) {
    const m = /^(\d+)x(\d+)@([\d.]+)$/.exec(v.scr);
    if (m && v.device === "Phone") return iphoneGuess(Number(m[1]), Number(m[2]), Number(m[3]));
    if (v.device === "Tablet") return "iPad";
  }
  if (v.os === "iOS") return v.device === "Tablet" ? "iPad" : "iPhone";
  if (v.os === "macOS") return "Mac";
  if (v.os === "Windows") return "Windows PC";
  if (v.os === "Linux" || v.os === "ChromeOS") return `${v.os} computer`;
  return `${v.device} · ${v.os}`;
}
