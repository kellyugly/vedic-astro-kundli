/** Where the site lives and how each page is described to search engines and link previews. */

export const SITE_URL = "https://vedic-astro-kundli.vercel.app";

export const PAGES: Record<string, { title: string; description: string }> = {
  "/": {
    title: "Free Kundli, marriage matching and daily rashifal",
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
  "/panchang": {
    title: "Panchang for any date",
    description: "Tithi, nakshatra, yoga, karana, sunrise, sunset, Rahu Kaal and Abhijit Muhurat for any date, in English, Hindi, Marathi and Kannada.",
  },
  "/horoscope/outlook": {
    title: "Monthly and yearly rashifal by Moon sign",
    description: "A day-by-day calendar for the month and a whole-year outlook for each Moon sign, from real planet transits (Gochara) by Hindu Vedic astrology.",
  },
  "/muhurat": {
    title: "Muhurat finder for wedding, house entry and vehicle",
    description: "Auspicious days for a wedding, griha pravesh or a new vehicle from the Panchang: tithi, nakshatra, weekday, yoga and Bhadra, with the best time of day.",
  },
  "/baby-names": {
    title: "Baby names by birth star (nakshatra)",
    description: "Find the starting syllable for your baby's name from the Moon's nakshatra and pada at birth, in English, Hindi, Marathi and Kannada.",
  },
  "/vastu": {
    title: "Vastu Shastra room guide",
    description: "Where each room of a home fits best by Vastu Shastra, what to avoid and simple fixes: entrance, kitchen, bedroom, puja room and more.",
  },
  "/how-we-calculate": {
    title: "How we calculate: the method behind every result",
    description: "Swiss Ephemeris positions, Lahiri ayanamsa, whole-sign houses, how the 36 Guna Milan was checked, and what is calculation versus interpretation.",
  },
  "/get-app": {
    title: "Get the Vedic Astro Android app",
    description: "Download the free app: kundli, marriage matching, daily rashifal, numerology and tarot in English, Hindi, Marathi and Kannada.",
  },
  "/about": {
    title: "About, accuracy and privacy",
    description: "How the calculations are made, what astrology can and cannot tell you, and how your details are handled.",
  },
};
