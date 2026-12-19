import { after, NextResponse } from "next/server";
import { str } from "@/lib/gift-input";
import { productData, sendMetaEvent } from "@/lib/meta-capi";
import { readEmail } from "@/lib/guest-checkout";
import { markRefunded, unusedPayment } from "@/lib/payments-ledger";
import { allow, clientIp } from "@/lib/rate-limit";
import { capturedPayment, createOrder, paymentsEnabled, RazorpayError } from "@/lib/razorpay";
import { userFromRequest } from "@/lib/supabase/admin";
import { getTemplateBySlug } from "@/lib/templates";

const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

/**
 * Starts a payment for one gift: a Razorpay order for the template's price.
 * The price comes from the template, never from the browser.
 * Body: { templateSlug, pageUrl?, email? }. Signed in, the order is for that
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

  let body: { templateSlug?: unknown; pageUrl?: unknown; email?: unknown };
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
  if (earlier && earlier.amount_paise >= template.pricePaise) {
    // Only if it still counts: refunded since means they pay again.
    const still = await capturedPayment(earlier.order_id, template.pricePaise).catch(() => undefined);
    if (still === undefined) return fail(502, "Couldn't check your earlier payment. Please try again; you won't be charged twice.");
    if (still) return NextResponse.json({ already_paid: true, order_id: earlier.order_id });
    await markRefunded(earlier.order_id);
  }

  try {
    const order = await createOrder({
      amount: template.pricePaise,
      currency: "INR",
      receipt: `tt_${Date.now().toString(36)}_${user ? user.id.slice(0, 8) : "guest"}`,
      // Checked again when the gift is published: same person (or email), same template, same price.
      notes: user ? { user_id: user.id, template_slug: template.slug } : { email: guestEmail!, template_slug: template.slug },
    });
    const pageUrl = typeof body.pageUrl === "string" ? body.pageUrl : null;
    after(() =>
      sendMetaEvent(request, {
        name: "InitiateCheckout",
        id: `checkout_${order.id}`,
        url: pageUrl,
        person: user ? { email: user.email, phone: user.phone, externalId: user.id } : { email: guestEmail! },
        custom: { ...productData(template), num_items: 1 },
      }),
    );
    return NextResponse.json({ order_id: order.id, amount: order.amount, currency: order.currency, key_id: process.env.RAZORPAY_KEY_ID });
  } catch (e) {
    if (e instanceof RazorpayError) return fail(e.status, e.message);
    console.error("[payments/order]", e);
    return fail(500, "Couldn't start the payment. Please try again.");
  }
}
