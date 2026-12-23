import { after, NextResponse } from "next/server";
import { owedPaise } from "@/config/promo";
import { editableUntil, GIFT_SCHEMA_VERSION, giftSlug } from "@/lib/gift-links";
import { isError, readPassword, readStory, readUnlockAt, str } from "@/lib/gift-input";
import { hashPassword } from "@/lib/gift-secrets";
import { GUEST_FOLDER, moveGuestUploads, readEmail, sendGiftLink, userForEmail } from "@/lib/guest-checkout";
import { getAdmin, userFromRequest } from "@/lib/supabase/admin";
import { markRefunded, markUsed, recordPaid, unusedPayment } from "@/lib/payments-ledger";
import { capturedPayment, fetchOrder, paymentsEnabled, readProof, signatureMatches } from "@/lib/razorpay";
import { getTemplateBySlug } from "@/lib/templates";

/** Gifts a sender can publish per day: generous for real use, stops runaway scripts. */
const DAILY_LIMIT = 20;

type Body = {
  templateSlug?: unknown;
  name?: unknown;
  link?: unknown;
  unlockAt?: unknown;
  mediaFolder?: unknown;
  schemaVersion?: unknown;
  password?: unknown;
  story?: unknown;
  /** Razorpay's { razorpay_order_id, razorpay_payment_id, razorpay_signature }, when payments are on. */
  payment?: unknown;
  /** Paying without signing in: the email the account is made from. */
  email?: unknown;
};

const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

/**
 * Publishes a gift: saves it and returns its share link. The link never
 * expires; the sender can still change the gift for a few days (see PATCH /api/gifts/[slug]).
 *
 * Signed in, it's saved to that account. Not signed in, it needs `email` and a
 * payment made with that email (see POST /api/payments/order): the account for
 * that email is found or made here, without signing anyone in, and the gift is
 * saved to it. They sign in with the same email later to see or change it.
 */
export async function POST(request: Request) {
  const hasToken = !!request.headers.get("authorization");
  const signedIn = hasToken ? await userFromRequest(request) : null;
  if (hasToken && !signedIn) return fail(401, "Please sign in again.");

  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return fail(400, "That request didn't make sense.");
  }
  const guestEmail = signedIn ? null : readEmail(body.email);
  if (!signedIn && !guestEmail) return fail(401, "Please sign in again.");

  const template = await getTemplateBySlug(str(body.templateSlug, 80));
  if (!template) return fail(400, "That template doesn't exist.");

  const read = readStory(body.story);
  if ("error" in read) return fail(read.status, read.error);
  let { story } = read;
  const { recipient, sender } = read;
  const name = str(body.name, 120) || `${template.name} for ${recipient}`;

  let mediaFolder = str(body.mediaFolder, 120);
  if (mediaFolder && !(signedIn ? new RegExp(`^${signedIn.id}/[0-9a-f-]{36}$`) : GUEST_FOLDER).test(mediaFolder)) return fail(400, "Bad upload folder.");

  const now = new Date();
  const asked = readUnlockAt(body.unlockAt, now);
  if (isError(asked)) return fail(asked.status, asked.error);
  const unlockAt = asked ?? now;

  const password = readPassword(body.password);
  if (isError(password)) return fail(password.status, password.error);

  // Payments on: the gift goes live only with a real, unused payment for this
  // person, this template and its price.
  const paying = paymentsEnabled() && template.pricePaise >= 100;
  // Without an account, paying is the only way in.
  if (!signedIn && !paying) return fail(401, "Please sign in to make your gift live.");
  let user: { id: string } | null = signedIn;
  let payment: { orderId: string; paymentId: string } | null = null;
  // What this gift actually cost: the template's price, or less with a promo code.
  let pricePaid = template.pricePaise;
  if (paying && user) {
    const proof = readProof(body.payment);
    const earlier = (body.payment as { reuse?: unknown } | undefined)?.reuse === true;
    if (!proof && earlier) {
      // Paid earlier but the gift never saved (tab closed, say): use that payment.
      const unused = await unusedPayment(user.id, template.slug);
      if (!unused) return fail(402, "Please pay to make your gift live.");
      // Still paid? (Not refunded since.) Ask Razorpay, not our own notes.
      const still = await fetchOrder(unused.order_id)
        .then((o) => capturedPayment(unused.order_id, owedPaise(template.pricePaise, o.notes)))
        .catch(() => undefined);
      if (still === undefined) return fail(502, "Couldn't check your payment. Please try again; you won't be charged twice.");
      if (!still) {
        await markRefunded(unused.order_id);
        return fail(402, "Please pay to make your gift live.");
      }
      payment = { orderId: unused.order_id, paymentId: still.id };
      pricePaid = still.amount;
    }
  }
  if (paying && !payment) {
    const proof = readProof(body.payment);
    if (!proof) return fail(402, "Please pay to make your gift live.");
    if (!signatureMatches(proof.orderId, proof.paymentId, proof.signature)) return fail(400, "We couldn't confirm that payment.");
    try {
      const order = await fetchOrder(proof.orderId);
      const who = signedIn ? order.notes?.user_id === signedIn.id : !!guestEmail && order.notes?.email === guestEmail;
      const ours = who && order.notes?.template_slug === template.slug;
      // The promo code, if any, is the one our server wrote on the order.
      const owed = owedPaise(template.pricePaise, order.notes);
      if (!ours || order.currency !== "INR" || order.amount < owed || order.status !== "paid") return fail(400, "That payment doesn't match this gift.");
      // The exact payment they just made, captured and not refunded.
      const paid = await capturedPayment(proof.orderId, owed);
      if (!paid || paid.id !== proof.paymentId) return fail(400, "That payment doesn't match this gift.");
      pricePaid = order.amount;
    } catch {
      return fail(502, "Couldn't check your payment. Please try again; you won't be charged twice.");
    }
    payment = { orderId: proof.orderId, paymentId: proof.paymentId };
    if (!user) {
      // Paid without signing in: their account, found or made from the email they paid with.
      try {
        user = await userForEmail(guestEmail!);
      } catch (e) {
        console.error("[gifts] guest account", (e as Error).message);
        return fail(502, "Your payment went through, but we couldn't save the gift just now. Please try again; you won't be charged twice.");
      }
    }
    // In the ledger straight away, in case the save below fails and they come back later.
    await recordPaid({ orderId: proof.orderId, paymentId: proof.paymentId, userId: user.id, templateSlug: template.slug, amountPaise: pricePaid });
  }

  if (!user) return fail(401, "Please sign in again.");
  const owner = user;

  // A guest's photos move into their account's folder now that we know whose they are.
  if (!signedIn && mediaFolder) {
    try {
      ({ story, folder: mediaFolder } = await moveGuestUploads(mediaFolder, owner.id, story));
    } catch (e) {
      console.error("[gifts] moving guest uploads", (e as Error).message);
      return fail(502, "Your payment went through, but your photos didn't save just now. Please try again; you won't be charged twice.");
    }
  }

  const db = getAdmin();

  const since = new Date(now.getTime() - 86_400_000).toISOString();
  const { count } = await db.from("gifts").select("id", { count: "exact", head: true }).eq("owner_id", owner.id).gte("created_at", since);
  // Paid gifts aren't runaway scripts: never turn away someone who has just paid.
  if (!payment && (count ?? 0) >= DAILY_LIMIT) return fail(429, "You've made a lot of gifts today. Try again tomorrow.");

  const linkName = str(body.link, 40) || recipient;
  const editUntil = editableUntil(now);
  const passwordHash = password ? await hashPassword(password) : null;

  // The random code makes clashes vanishingly rare; retry just in case.
  for (let attempt = 0; attempt < 4; attempt++) {
    const slug = giftSlug(linkName);
    const { error } = await db.from("gifts").insert({
      owner_id: owner.id,
      slug,
      template_slug: template.slug,
      name,
      recipient,
      sender,
      story,
      palette: story.palette ?? {},
      media_folder: mediaFolder || null,
      schema_version: Number.isInteger(body.schemaVersion) ? Math.min(Math.max(body.schemaVersion as number, 1), GIFT_SCHEMA_VERSION) : GIFT_SCHEMA_VERSION,
      price_paise: pricePaid,
      paid: !!payment,
      ...(payment ? { razorpay_order_id: payment.orderId, razorpay_payment_id: payment.paymentId } : {}),
      unlock_at: unlockAt.toISOString(),
      edit_until: editUntil.toISOString(),
      password_hash: passwordHash,
    });
    if (!error) {
      if (payment) await markUsed(payment.orderId, slug);
      if (!signedIn) after(() => sendGiftLink({ email: guestEmail!, slug, recipient, editUntil }));
      return NextResponse.json(
        { slug, unlockAt: unlockAt.toISOString(), editUntil: editUntil.toISOString(), hasPassword: !!passwordHash },
        { status: 201 },
      );
    }
    // One payment, one gift: the order id is unique, so a reused payment can't publish twice.
    if (error.code === "23505" && /razorpay_order_id/.test(`${error.message} ${error.details ?? ""}`)) {
      // Their own earlier try saved it but the answer never arrived (patchy data): hand back that gift.
      const { data: made } = await db
        .from("gifts")
        .select("slug, unlock_at, edit_until, password_hash")
        .eq("razorpay_order_id", payment!.orderId)
        .eq("owner_id", owner.id)
        .maybeSingle();
      if (made) return NextResponse.json({ slug: made.slug, unlockAt: made.unlock_at, editUntil: made.edit_until, hasPassword: !!made.password_hash });
      return fail(409, "That payment has already been used for a gift.");
    }
    if (error.code !== "23505") {
      console.error("[gifts] insert failed", error);
      return fail(500, "Couldn't save the gift. Please try again.");
    }
  }
  return fail(500, "Couldn't make a link. Please try again.");
}
