import { after, NextResponse } from "next/server";
import { sendMetaEvent } from "@/lib/meta-capi";
import { fetchOrder, fetchPayment, readProof, signatureMatches } from "@/lib/razorpay";
import { userFromRequest } from "@/lib/supabase/admin";
import { getTemplateBySlug } from "@/lib/templates";

const fail = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status });

/**
 * Checks a payment Razorpay's checkout reported: the signature must match
 * HMAC-SHA256(order_id|payment_id) with our key secret. Nothing is marked paid
 * here: publishing the gift (POST /api/gifts) checks the same proof again and
 * records the payment with the gift.
 *
 * A confirmed payment also sends Meta a Purchase, id `purchase_<order_id>` (the
 * browser's Pixel uses the same id, so Meta counts it once). Amount and
 * template come from Razorpay's order, email and phone from the payment.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400, "That request didn't make sense.");
  }
  const proof = readProof(body);
  if (!proof) return fail(400, "Missing payment details.");
  if (!signatureMatches(proof.orderId, proof.paymentId, proof.signature)) return fail(400, "We couldn't confirm that payment.");

  const claimedUrl = (body as { pageUrl?: unknown }).pageUrl;
  const pageUrl = typeof claimedUrl === "string" ? claimedUrl : null;
  after(async () => {
    try {
      const [order, payment, user] = await Promise.all([
        fetchOrder(proof.orderId),
        fetchPayment(proof.paymentId).catch(() => null),
        userFromRequest(request).catch(() => null),
      ]);
      const slug = order.notes?.template_slug;
      const template = slug ? await getTemplateBySlug(slug) : null;
      await sendMetaEvent(request, {
        name: "Purchase",
        id: `purchase_${proof.orderId}`,
        url: pageUrl,
        person: {
          email: payment?.email || user?.email,
          phone: payment?.contact || user?.phone,
          externalId: user?.id ?? order.notes?.user_id,
        },
        custom: {
          value: (order.amount_paid || order.amount) / 100,
          currency: order.currency,
          order_id: proof.orderId,
          num_items: 1,
          ...(slug && { content_ids: [slug], content_type: "product" as const }),
          ...(template && { content_name: template.name }),
        },
      });
    } catch (e) {
      console.error("[meta-capi] purchase", (e as Error).message);
    }
  });
  return NextResponse.json({ ok: true });
}
