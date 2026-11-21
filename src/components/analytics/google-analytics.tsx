"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Google Analytics 4, only when NEXT_PUBLIC_GA_ID is set (e.g. "G-XXXXXXXXXX" in Vercel).
 *
 * Kept privacy-light on purpose:
 * - Gift pages (/for/…, /g/…) are never tracked: their links carry the recipient's name.
 * - Only the path is sent, never the query string (draft ids, ?to=Maya&from=Sam).
 * - Google signals and ad personalisation are off.
 */
const GA_ID = process.env.NEXT_PUBLIC_GA_ID;
const PRIVATE = /^\/(for|g|preview)(\/|$)/;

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
    w.gtag("config", GA_ID, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false });
  }
  return w.gtag;
}

export function GoogleAnalytics() {
  const pathname = usePathname();

  useEffect(() => {
    if (!GA_ID || !pathname || PRIVATE.test(pathname)) return;
    gtag()("event", "page_view", {
      page_path: pathname,
      page_location: window.location.origin + pathname,
      page_title: document.title,
    });
  }, [pathname]);

  if (!GA_ID) return null;
  return <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />;
}
