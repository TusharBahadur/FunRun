// Server-only: paying for a gift with just an email, no sign-in first.
import { siteConfig } from "@/config/site";
import { formatDay, giftPath } from "@/lib/gift-links";
import { getAdmin, MEDIA_BUCKET } from "@/lib/supabase/admin";

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** A typed email, trimmed and lowercased (Supabase stores them lowercased), or null if it isn't one. */
export function readEmail(value: unknown) {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  return email.length <= 200 && EMAIL.test(email) ? email : null;
}

/** Guest uploads go to "guest/<day>/<upload id>" until the gift is paid for (see moveGuestUploads). */
export const GUEST_FOLDER = /^guest\/\d{4}-\d{2}-\d{2}\/[0-9a-f-]{36}$/;

/**
 * The account for this email: the existing one, or a new one made now.
 * Nobody is signed in by this. To see or change their gifts later they sign in
 * with the same email (a code is sent to it) or with Google on that address.
 */
export async function userForEmail(email: string): Promise<{ id: string; email: string }> {
  const db = getAdmin();
  const { data, error } = await db.auth.admin.createUser({ email, email_confirm: true });
  if (data?.user) return { id: data.user.id, email };
  if (error && error.code !== "email_exists" && error.status !== 422) throw error;

  // Already has an account: find it. The admin API's filter matches part of the
  // address, so pick the exact one.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  const res = await fetch(`${url}/auth/v1/admin/users?filter=${encodeURIComponent(email)}&per_page=100`, {
    headers: { apikey: key ?? "", authorization: `Bearer ${key}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`account lookup failed (${res.status})`);
  const json = (await res.json()) as { users?: { id: string; email?: string }[] };
  const found = json.users?.find((u) => u.email?.toLowerCase() === email);
  if (!found) throw new Error("account lookup found nothing");
  return { id: found.id, email };
}

/**
 * Moves a guest's photos into their account's folder ("<user id>/<upload id>"),
 * so they're theirs like any other upload (account deletion clears them), and
 * points the gift at the new links. Safe to run twice: files already moved are
 * simply not found again.
 */
export async function moveGuestUploads<T>(folder: string, userId: string, story: T) {
  const storage = getAdmin().storage.from(MEDIA_BUCKET);
  const target = `${userId}/${folder.split("/").pop()}`;
  const { data: files, error } = await storage.list(folder, { limit: 1000 });
  if (error) throw error;
  for (const f of files ?? []) {
    const { error: moveError } = await storage.move(`${folder}/${f.name}`, `${target}/${f.name}`);
    if (moveError) throw moveError;
  }
  const from = storage.getPublicUrl(folder).data.publicUrl;
  const to = storage.getPublicUrl(target).data.publicUrl;
  const moved = JSON.parse(JSON.stringify(story).split(`${from}/`).join(`${to}/`)) as T;
  return { story: moved, folder: target };
}

/**
 * Emails a guest their gift link, so they have it even if they close the page.
 * Only once our own domain is the sender (ENQUIRY_FROM set, as for enquiries):
 * Resend's test sender can't mail strangers. Never throws.
 */
export async function sendGiftLink(p: { email: string; slug: string; recipient: string; editUntil: Date }) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.ENQUIRY_FROM;
  if (!key || !from) return;
  const link = `${siteConfig.url}${giftPath(p.slug)}`;
  const until = formatDay(p.editUntil.toISOString());
  const text = [
    `Your gift for ${p.recipient} is live 🎁`,
    "",
    `Send them this link: ${link}`,
    "",
    `Want to change something? You can until ${until}. Go to ${siteConfig.url}, tap Sign in and use this email (${p.email}). We'll send you a code, and all your gifts will be there.`,
    "",
    `Questions? Just reply to this email.`,
    "— TyniTales",
  ].join("\n");
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const html = `<div style="font-family:system-ui,sans-serif;font-size:16px;line-height:1.5;color:#2b2522;max-width:480px">
<p style="font-size:20px;font-weight:600">Your gift for ${esc(p.recipient)} is live 🎁</p>
<p>Send them this link:</p>
<p><a href="${esc(link)}" style="display:inline-block;background:#2b2522;color:#fff;padding:12px 20px;border-radius:14px;text-decoration:none">${esc(link.replace(/^https:\/\//, ""))}</a></p>
<p style="color:#6b625d;font-size:14px">Want to change something? You can until ${esc(until)}. Go to <a href="${siteConfig.url}">tynitales.com</a>, tap Sign in and use this email (${esc(p.email)}). We'll send you a code, and all your gifts will be there.</p>
<p style="color:#6b625d;font-size:14px">Questions? Just reply to this email.<br>— TyniTales</p></div>`;
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [p.email],
        reply_to: process.env.ENQUIRY_TO || siteConfig.contact.email,
        subject: `Your gift for ${p.recipient} is live 🎁`,
        text,
        html,
      }),
    });
  } catch (e) {
    console.warn("[guest] gift link email failed", (e as Error).message);
  }
}
