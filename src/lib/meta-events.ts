"use client";

import { accessToken } from "@/lib/supabase/browser";

/**
 * Meta events from the browser. Each one goes out twice with the same event_id:
 * through the Pixel (fbq) and through our server's Conversions API
 * (lib/meta-capi.ts), so Meta counts it once and matches it better.
 *
 * Purchase, InitiateCheckout and Lead are sent by the server routes that do the
 * real work (payments, enquiry); the browser only fires the Pixel half with the
 * id that route uses. ViewContent and AddToCart have no server work of their
 * own, so they go to /api/meta/events.
 */

type FbqParams = Record<string, unknown>;

/** An id for one event, shared by the Pixel and the server. */
export function newEventId(prefix: string) {
  const rand = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
  return `${prefix}_${rand}`.replace(/[^A-Za-z0-9_-]/g, "");
}

/** The Pixel half. Does nothing where the Pixel isn't loaded (development, ad blockers). */
export function pixelEvent(name: string, params: FbqParams, eventId: string) {
  try {
    window.fbq?.("track", name, params, { eventID: eventId });
  } catch {
    /* never let ads measurement break the page */
  }
}

/** Template events (ViewContent, AddToCart): Pixel plus server, same id. */
export async function trackTemplateEvent(
  name: "ViewContent" | "AddToCart",
  template: { slug: string; name: string; pricePaise: number },
  eventId = newEventId(name === "ViewContent" ? "view" : "cart"),
) {
  pixelEvent(
    name,
    { content_ids: [template.slug], content_name: template.name, content_type: "product", value: template.pricePaise / 100, currency: "INR" },
    eventId,
  );
  // Signed in? Let the server add the account's email for better matching.
  const token = await accessToken().catch(() => null);
  void fetch("/api/meta/events", {
    method: "POST",
    keepalive: true,
    headers: { "content-type": "application/json", ...(token && { authorization: `Bearer ${token}` }) },
    body: JSON.stringify({ event_name: name, event_id: eventId, event_source_url: window.location.href, template_slug: template.slug }),
  }).catch(() => {});
}
