import { after, NextResponse } from "next/server";
import { capiEnabled, productData, sendMetaEvent, validEventId } from "@/lib/meta-capi";
import { allow, clientIp } from "@/lib/rate-limit";
import { userFromRequest } from "@/lib/supabase/admin";
import { getTemplateBySlug } from "@/lib/templates";

const ALLOWED = new Set(["ViewContent", "AddToCart"]);

/**
 * The server half of the browser's ViewContent and AddToCart (lib/meta-events.ts),
 * sent on to Meta's Conversions API with the same event_id as the Pixel.
 * Body: { event_name, event_id, event_source_url, template_slug }.
 * The value comes from the template, never from the browser.
 * Always answers 204 at once; the work happens after the response.
 */
export async function POST(request: Request) {
  if (!capiEnabled()) return new NextResponse(null, { status: 204 });

  let body: { event_name?: unknown; event_id?: unknown; event_source_url?: unknown; template_slug?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  const name = typeof body.event_name === "string" && ALLOWED.has(body.event_name) ? (body.event_name as "ViewContent" | "AddToCart") : null;
  const slug = typeof body.template_slug === "string" ? body.template_slug.slice(0, 80) : "";
  if (!name || !validEventId(body.event_id) || !slug) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  const eventId = body.event_id;
  const url = typeof body.event_source_url === "string" ? body.event_source_url : null;

  after(async () => {
    // Plenty for real browsing; stops one visitor flooding the dataset with fake views.
    if (!(await allow("meta-event", clientIp(request), 60 * 60, 300))) return;
    const template = await getTemplateBySlug(slug);
    if (!template) return;
    const user = await userFromRequest(request).catch(() => null);
    await sendMetaEvent(request, {
      name,
      id: eventId,
      url,
      person: user ? { email: user.email, phone: user.phone, externalId: user.id } : undefined,
      custom: productData(template),
    });
  });
  return new NextResponse(null, { status: 204 });
}
