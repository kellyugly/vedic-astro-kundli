/** Where the site lives and how each page is described to search engines and link previews. */

export const SITE_URL = "https://vedic-astro-kundli.vercel.app";

export const PAGES: Record<string, { title: string; description: string }> = {
  "/": {
    title: "Free Kundli, Guna Milan and Panchang",
    description: "Free birth chart, 36 Guna Milan, pandit checks, daily rashifal, numerology and tarot, calculated with the Swiss Ephemeris. English, Hindi, Marathi and Kannada.",
  },
  "/horoscope": {
    title: "Daily Rashifal by Moon sign (Vedic)",
    description: "Today's and tomorrow's rashifal for all twelve Moon signs, from real planet transits (Gochara) by Hindu Vedic astrology.",
  },
  "/numerology": {
    title: "Numerology: Mulank, Bhagyank, name number and Lo Shu grid",
    description: "Your Mulank, Bhagyank, name numbers, Lo Shu grid and yearly cycle, with every sum shown, in English, Hindi, Marathi and Kannada.",
  },
  "/tarot": {
    title: "Tarot reading: 22 Major Arcana",
    description: "Draw cards from the 22 Major Arcana in one-card, three-card and relationship spreads, with upright and reversed meanings.",
  },
  "/matching": {
    title: "Kundli Matching: full wedding consultation report",
    description: "Complete kundli matching for a couple: 36 Guna Milan, Manglik check, pandit checks, charts, karmic links, numerology and remedies.",
  },
  "/guna-milan": {
    title: "36 Guna Milan (Ashta Koota) score",
    description: "The eight koota scores out of 36, with dosha cancellation (bhanga) rules shown openly.",
  },
  "/pandit-checks": {
    title: "Pandit checks: Manglik, Rajju, Vedha and more",
    description: "The extra checks a pandit makes beside Guna Milan: Manglik, Rajju, Vedha, Mahendra, Stree Deergha and life periods.",
  },
  "/about": {
    title: "About, accuracy and privacy",
    description: "How the calculations are made, what astrology can and cannot tell you, and how your details are handled.",
  },
};
