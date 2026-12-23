/**
 * The promo code running now. The countdown on the site and the server's check
 * read the same `endsAt`, so the code really does stop working when the timer
 * hits zero. To run another offer later, change these values.
 */
export const promo = {
  code: "TYNI50",
  percentOff: 50,
  label: "Christmas offer",
  /** Midnight at the end of Christmas Day, India time. */
  endsAt: "2026-12-26T00:00:00+05:30",
} as const;

const clean = (code: unknown) => (typeof code === "string" ? code.trim().toUpperCase() : "");

export function promoLive(now: number = Date.now()) {
  return now < Date.parse(promo.endsAt);
}

/** Is this the code, however they typed it? (Says nothing about whether it's still running.) */
export function isPromoCode(code: unknown) {
  return clean(code) === promo.code;
}

/** The price with the code applied, in paise. Never under ₹1, Razorpay's minimum. */
export function discounted(pricePaise: number) {
  return Math.max(100, Math.round((pricePaise * (100 - promo.percentOff)) / 100));
}

/**
 * What an order had to be paid, going by the code our server wrote on it when
 * it was made. No end-date check: an order started in time still counts if the
 * payment finishes just after midnight.
 */
export function owedPaise(pricePaise: number, notes?: Record<string, string> | null) {
  return isPromoCode(notes?.promo) ? discounted(pricePaise) : pricePaise;
}

/** Time left as "2d 05:12:09", or null once it's over. */
export function timeLeft(now: number) {
  const s = Math.floor((Date.parse(promo.endsAt) - now) / 1000);
  if (s <= 0) return null;
  const two = (n: number) => String(n).padStart(2, "0");
  const days = Math.floor(s / 86_400);
  return `${days ? `${days}d ` : ""}${two(Math.floor((s % 86_400) / 3600))}:${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}`;
}
