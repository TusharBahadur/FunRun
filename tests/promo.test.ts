// The promo code: the discount, who it applies to, and that it really ends.
import assert from "node:assert/strict";
import { test } from "node:test";
import { discounted, isPromoCode, owedPaise, promo, promoLive, timeLeft } from "../src/config/promo.ts";

const end = Date.parse(promo.endsAt);

test("the code halves the price, to the paisa", () => {
  assert.equal(discounted(9900), 4950);
  assert.equal(discounted(150), 100); // Razorpay's minimum
});

test("typed loosely still works, anything else doesn't", () => {
  assert.equal(isPromoCode(" tyni50 "), true);
  for (const bad of ["TYNI5", "TYNI500", "", null, undefined, 50, {}]) assert.equal(isPromoCode(bad), false);
});

test("it ends at midnight after 25 December in India", () => {
  assert.equal(new Date(end).toISOString(), "2026-12-25T18:30:00.000Z");
  assert.equal(promoLive(end - 1), true);
  assert.equal(promoLive(end), false);
});

test("only orders our server marked get the lower price", () => {
  assert.equal(owedPaise(9900, { promo: "TYNI50" }), 4950);
  assert.equal(owedPaise(9900, { promo: "FAKE" }), 9900);
  assert.equal(owedPaise(9900, {}), 9900);
  assert.equal(owedPaise(9900, null), 9900);
});

test("the countdown", () => {
  assert.equal(timeLeft(end - 1000), "00:00:01");
  assert.equal(timeLeft(end - (2 * 86_400 + 5 * 3600 + 12 * 60 + 9) * 1000), "2d 05:12:09");
  assert.equal(timeLeft(end), null);
});
