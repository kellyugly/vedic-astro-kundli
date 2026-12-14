/** A rough reading of the browser's user-agent text: device, system and browser. */
export function parseUserAgent(ua: string): { device: string; os: string; browser: string; bot: boolean } {
  const bot = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|monitor/i.test(ua);
  const device = /ipad|tablet/i.test(ua) ? "Tablet" : /mobi|android|iphone/i.test(ua) ? "Phone" : "Computer";
  const os = /android/i.test(ua) ? "Android" : /iphone|ipad|ipod/i.test(ua) ? "iOS" : /windows/i.test(ua) ? "Windows" : /mac os/i.test(ua) ? "macOS" : /linux/i.test(ua) ? "Linux" : "Other";
  const browser = /VedicAstroApp/.test(ua) ? "Android app" : /edg\//i.test(ua) ? "Edge" : /samsungbrowser/i.test(ua) ? "Samsung Internet" : /firefox|fxios/i.test(ua) ? "Firefox" : /opr\/|opera/i.test(ua) ? "Opera" : /chrome|crios/i.test(ua) ? "Chrome" : /safari/i.test(ua) ? "Safari" : "Other";
  return { device, os, browser, bot };
}
