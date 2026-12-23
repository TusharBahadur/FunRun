/**
 * MADE-UP ratings and Bestseller tags, only to see how they'd look on the cards.
 * They show under `pnpm dev` and nowhere else: in a production build this
 * always returns null. Never show these to buyers; swap in real ratings first.
 */
const STARS = [4.6, 4.4, 4.3, 4.9];
const BESTSELLERS = [
  "candle", "secret-santa", "sealed-with-love", "still-you", "make-a-wish", "little-sorry", "for-maa", "birthday-page",
  "paper-hearts", "midnight-notes", "the-party", "our-corner", "our-2026-replayed", "for-papa", "you-get-me", "partner-in-crime",
];

export type SampleRating = { stars: number; count: string; bestseller: boolean };

export function sampleRating(slug: string): SampleRating | null {
  if (process.env.NODE_ENV !== "development") return null;
  // The same template always gets the same numbers, so cards don't flicker.
  let h = 0;
  for (const c of slug) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const n = 500 + (h % 1500);
  return {
    stars: STARS[h % STARS.length],
    count: n < 1000 ? String(n) : `${(n / 1000).toFixed(1)}k`,
    bestseller: BESTSELLERS.includes(slug),
  };
}
