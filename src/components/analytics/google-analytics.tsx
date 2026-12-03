"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Google Analytics 4, only when NEXT_PUBLIC_GA_ID is set (e.g. "G-XXXXXXXXXX" in Vercel).
 *
 * Kept privacy-light on purpose:
 * - Gift pages (/for/…, /g/…, /preview/…) are never tracked: their links carry the recipient’s name.
 * - Nor is /studio/frame, the editor’s preview frame: it would count every preview as a page view.
 * - Only the path is sent, never the query string (draft ids, ?to=Maya&from=Sam).
 * - Google signals is on (GA can show age, gender and interests once there are enough
 *   visitors); ad personalisation is off.
 */
const GA_ID = process.env.NEXT_PUBLIC_GA_ID;
const PRIVATE = /^\/(for|g|preview|studio\/frame)(\/|$)/;

type Gtag = (...args: unknown[]) => void;
type GaWindow = Window & { dataLayer?: unknown[]; gtag?: Gtag };

/** The standard gtag stub: queues calls until gtag.js loads, then it replays them in order. */
function gtag(): Gtag {
  const w = window as GaWindow;
  if (!w.gtag) {
    w.dataLayer = w.dataLayer || [];
    w.gtag = function () {
      // gtag.js expects the arguments object itself, not an array.
      // eslint-disable-next-line prefer-rest-params
      w.dataLayer!.push(arguments);
    };
    w.gtag("js", new Date());
    w.gtag("config", GA_ID, { send_page_view: false, allow_ad_personalization_signals: false });
  }
  return w.gtag;
}

/**
 * One action someone took, for GA's Events report (Reports → Engagement → Events).
 * Never sent from gift pages.
 */
export function gaEvent(name: string, params?: Record<string, unknown>) {
  if (!GA_ID || PRIVATE.test(window.location.pathname)) return;
  gtag()("event", name, params ?? {});
}

const templatePage = /^\/templates\/(?!for\/)([a-z0-9-]+)\/?$/;
const studioPage = /^\/studio\/(?!frame\b)([a-z0-9-]+)\/?$/;

export function GoogleAnalytics() {
  const pathname = usePathname();

  useEffect(() => {
    if (!GA_ID || !pathname) return;
    // Google's own off switch: while on a gift page, GA sends nothing at all,
    // including the automatic scroll, click and form events.
    (window as unknown as Record<string, boolean>)[`ga-disable-${GA_ID}`] = PRIVATE.test(pathname);
    if (PRIVATE.test(pathname)) return;
    gtag()("event", "page_view", {
      page_path: pathname,
      page_location: window.location.origin + pathname,
      page_title: document.title,
    });
    // Looking at one template, and starting to make one.
    const viewed = pathname.match(templatePage)?.[1];
    if (viewed) gtag()("event", "view_item", { items: [{ item_id: viewed, item_name: viewed }], template: viewed });
    const making = pathname.match(studioPage)?.[1];
    if (making) gtag()("event", "start_making", { template: making });
  }, [pathname]);

  if (!GA_ID) return null;
  // gtag.js downloads after the page is interactive, by which time the effect
  // above has already set the off switch for a gift page opened directly.
  return <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />;
}
