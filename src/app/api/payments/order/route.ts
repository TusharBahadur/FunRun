import { after, NextResponse } from "next/server";
import { discounted, isPromoCode, owedPaise, promo, promoLive } from "@/config/promo";
import { str } from "@/lib/gift-input";
import { productData, sendMetaEvent } from "@/lib/meta-capi";
import { readEmail } from "@/lib/guest-checkout";
import { markRefunded, unusedPayment } from "@/lib/payments-ledger";
import { allow, clientIp } from "@/lib/rate-limit";
import { capturedPayment, createOrder, fetchOrder, paymentsEnabled, RazorpayError } from "@/lib/razorpay";
import { userFromRequest } from "@/lib/supabase/admin";
import { getTemplateBySlug } from "@/lib/templates";

const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

/**
 * Starts a payment for one gift: a Razorpay order for the template's price,
 * less the promo code if they used one. The price and the discount are worked
 * out here, never taken from the browser.
 * Body: { templateSlug, pageUrl?, email?, promo? }. Signed in, the order is for that
 * account; not signed in, `email` is required and the account is made from it
 * once the gift is paid for and saved (see POST /api/gifts). Returns { order_id, amount, currency, key_id }, or
 * { already_paid: true } when they paid for this template before and the gift never saved.
 * A new order also sends Meta an InitiateCheckout, id `checkout_<order_id>`
 * (the browser's Pixel uses the same id).
 */
export async function POST(request: Request) {
  if (!paymentsEnabled()) return fail(503, "Payments aren't switched on.");
  const hasToken = !!request.headers.get("authorization");
  const user = hasToken ? await userFromRequest(request) : null;
  if (hasToken && !user) return fail(401, "Please sign in again.");

  let body: { templateSlug?: unknown; pageUrl?: unknown; email?: unknown; promo?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return fail(400, "That request didn't make sense.");
  }
  const guestEmail = user ? null : readEmail(body.email);
  if (!user && !guestEmail) return fail(400, "Please check your email address.");
  // Orders are free to make, but each one is a call to Razorpay: keep scripts off it.
  if (!user && !(await allow("guest-order", clientIp(request), 60 * 60, 12))) return fail(429, "Too many tries. Please wait a little and try again.");

  const template = await getTemplateBySlug(str(body.templateSlug, 80));
  if (!template) return fail(400, "That template doesn't exist.");
  if (template.pricePaise < 100) return fail(400, "This gift doesn't need a payment.");

  // Already paid for this template, but the gift never saved? Use that payment, don't charge again.
  const earlier = user ? await unusedPayment(user.id, template.slug).catch(() => null) : null;
  if (earlier) {
    // Only if it still counts: refunded since means they pay again. (It may have been paid with a promo code.)
    const still = await fetchOrder(earlier.order_id)
      .then((o) => capturedPayment(earlier.order_id, owedPaise(template.pricePaise, o.notes)))
      .catch(() => undefined);
    if (still === undefined) return fail(502, "Couldn't check your earlier payment. Please try again; you won't be charged twice.");
    if (still) return NextResponse.json({ already_paid: true, order_id: earlier.order_id });
    await markRefunded(earlier.order_id);
  }

  // After the check above, so someone who has already paid is never stopped by an ended code.
  const usingPromo = body.promo !== undefined && body.promo !== null && body.promo !== "";
  if (usingPromo && !isPromoCode(body.promo)) return fail(400, "That promo code isn’t valid.");
  if (usingPromo && !promoLive()) return fail(400, `${promo.code} has ended. Remove the code to pay the usual price.`);
  const amount = usingPromo ? discounted(template.pricePaise) : template.pricePaise;

  try {
    const order = await createOrder({
      amount,
      currency: "INR",
      receipt: `tt_${Date.now().toString(36)}_${user ? user.id.slice(0, 8) : "guest"}`,
      // Checked again when the gift is published: same person (or email), same template, the price less any code.
      notes: {
        ...(user ? { user_id: user.id } : { email: guestEmail! }),
        template_slug: template.slug,
        ...(usingPromo && { promo: promo.code }),
      },
    });
    const pageUrl = typeof body.pageUrl === "string" ? body.pageUrl : null;
    after(() =>
      sendMetaEvent(request, {
        name: "InitiateCheckout",
        id: `checkout_${order.id}`,
        url: pageUrl,
        person: user ? { email: user.email, phone: user.phone, externalId: user.id } : { email: guestEmail! },
        custom: { ...productData({ ...template, pricePaise: amount }), num_items: 1 },
      }),
    );
    return NextResponse.json({ order_id: order.id, amount: order.amount, currency: order.currency, key_id: process.env.RAZORPAY_KEY_ID });
  } catch (e) {
    if (e instanceof RazorpayError) return fail(e.status, e.message);
    console.error("[payments/order]", e);
    return fail(500, "Couldn't start the payment. Please try again.");
  }
}
