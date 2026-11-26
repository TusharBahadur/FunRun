import { createHash, randomUUID } from "node:crypto";
import { siteConfig } from "@/config/site";
import { clientIp } from "@/lib/rate-limit";

/**
 * Meta Conversions API, server side only (the access token must never reach
 * the browser). Sends the same events the Pixel sends from the browser, with
 * the same event_id, so Meta keeps one of each (deduplication) and fills in
 * what the browser missed (ad blockers, closed tabs, iOS).
 *
 * Off until META_CAPI_ACCESS_TOKEN is set (Events Manager → the tynitales_pixel
 * dataset → Settings → Conversions API → Generate access token).
 * META_DATASET_ID is that dataset's ID; it defaults to the Pixel ID, which is
 * the same thing for a Pixel's dataset. META_TEST_EVENT_CODE sends everything
 * to Events Manager → Test events instead of counting it.
 *
 * Call from inside `after()` so Meta's response time never slows a page.
 */

const GRAPH_VERSION = process.env.META_GRAPH_VERSION || "v24.0";

export type MetaEventName = "Purchase" | "InitiateCheckout" | "AddToCart" | "ViewContent" | "Lead";

export type MetaCustomData = {
  value?: number;
  currency?: string;
  content_ids?: string[];
  content_name?: string;
  content_type?: "product";
  num_items?: number;
  order_id?: string;
};

/** What we know about the person, before hashing. All optional; more means better matching. */
export type MetaPerson = { email?: string | null; phone?: string | null; externalId?: string | null };

export function capiEnabled() {
  return !!process.env.META_CAPI_ACCESS_TOKEN;
}

const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");

/** Meta's rules: trimmed, lowercase, then SHA-256. */
function hashEmail(email?: string | null) {
  const e = email?.trim().toLowerCase();
  return e && e.includes("@") ? sha256(e) : undefined;
}

/** Digits only, with the country code. A bare 10-digit number is taken as Indian (+91). */
function hashPhone(phone?: string | null) {
  let digits = phone?.replace(/\D/g, "") ?? "";
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  if (digits.length === 10) digits = `91${digits}`;
  return digits.length >= 8 ? sha256(digits) : undefined;
}

function cookie(request: Request, name: string) {
  const raw = request.headers.get("cookie");
  if (!raw) return undefined;
  for (const part of raw.split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) {
      const v = part.slice(i + 1).trim();
      try {
        return decodeURIComponent(v);
      } catch {
        return v;
      }
    }
  }
  return undefined;
}

/**
 * The page the event happened on. The browser says which page; we only accept
 * one of our own, and otherwise fall back to the Referer, then the home page.
 */
function sourceUrl(request: Request, claimed?: string | null) {
  const own = (u: string | null | undefined) => {
    if (!u) return null;
    try {
      const url = new URL(u);
      const host = url.hostname;
      const ours = host === new URL(request.url).hostname || host === new URL(siteConfig.url).hostname || host.endsWith(`.${new URL(siteConfig.url).hostname}`);
      return ours && /^https?:$/.test(url.protocol) ? url.toString().slice(0, 1000) : null;
    } catch {
      return null;
    }
  };
  return own(claimed) ?? own(request.headers.get("referer")) ?? siteConfig.url;
}

/** _fbc as the Pixel sets it, or made from ?fbclid= in the page address (Meta's documented format). */
function clickId(request: Request, url: string) {
  const fromCookie = cookie(request, "_fbc");
  if (fromCookie) return fromCookie;
  try {
    const fbclid = new URL(url).searchParams.get("fbclid");
    return fbclid ? `fb.1.${Date.now()}.${fbclid}` : undefined;
  } catch {
    return undefined;
  }
}

/** An id for an event the browser didn't name (it then has no Pixel twin to match). */
export function newServerEventId(prefix: string) {
  return `${prefix}_${randomUUID()}`;
}

/** Event ids are made by us (see lib/meta-events.ts); anything else is refused. */
export function validEventId(id: unknown): id is string {
  return typeof id === "string" && /^[A-Za-z0-9_-]{6,100}$/.test(id);
}

export async function sendMetaEvent(
  request: Request,
  event: {
    name: MetaEventName;
    id: string;
    /** The page address the browser reported; checked to be ours. */
    url?: string | null;
    person?: MetaPerson;
    custom?: MetaCustomData;
  },
) {
  const token = process.env.META_CAPI_ACCESS_TOKEN;
  if (!token) return;
  const dataset = process.env.META_DATASET_ID || siteConfig.metaPixelId;

  const url = sourceUrl(request, event.url);
  const ip = clientIp(request);
  const userAgent = request.headers.get("user-agent");
  const em = hashEmail(event.person?.email);
  const ph = hashPhone(event.person?.phone);
  const externalId = event.person?.externalId ? sha256(event.person.externalId) : undefined;

  const user_data: Record<string, unknown> = {
    ...(em && { em: [em] }),
    ...(ph && { ph: [ph] }),
    ...(externalId && { external_id: [externalId] }),
    ...(ip !== "unknown" && { client_ip_address: ip }),
    ...(userAgent && { client_user_agent: userAgent.slice(0, 500) }),
  };
  const fbp = cookie(request, "_fbp");
  const fbc = clickId(request, url);
  if (fbp) user_data.fbp = fbp;
  if (fbc) user_data.fbc = fbc;

  const body: Record<string, unknown> = {
    data: [
      {
        event_name: event.name,
        event_time: Math.floor(Date.now() / 1000),
        event_id: event.id,
        event_source_url: url,
        action_source: "website",
        user_data,
        ...(event.custom && { custom_data: event.custom }),
      },
    ],
  };
  if (process.env.META_TEST_EVENT_CODE) body.test_event_code = process.env.META_TEST_EVENT_CODE;

  try {
    const res = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(dataset)}/events?access_token=${encodeURIComponent(token)}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      const json = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      console.error("[meta-capi]", event.name, res.status, json.error?.message);
    }
  } catch (e) {
    console.error("[meta-capi]", event.name, (e as Error).message);
  }
}

/** Template slug → the product fields Meta's catalog-style events use. */
export function productData(t: { slug: string; name: string; pricePaise: number }): MetaCustomData {
  return { content_ids: [t.slug], content_name: t.name, content_type: "product", value: t.pricePaise / 100, currency: "INR" };
}
