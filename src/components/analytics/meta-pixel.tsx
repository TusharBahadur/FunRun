"use client";

import { Suspense, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { siteConfig } from "@/config/site";

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    __ttMetaStart?: () => void;
  }
}

const PIXEL_ID = siteConfig.metaPixelId;

/** Gift pages, opened by the person receiving a gift: never tracked. */
const PRIVATE = /^\/(for|g|preview|studio\/frame)(\/|$)/;
const PRIVATE_SOURCE = PRIVATE.toString();

/**
 * Meta (Facebook) Pixel. Loads after the page is interactive, counts the first
 * page view, then one more for every client-side navigation (the App Router
 * doesn't reload the page, so the snippet alone would only see the first one).
 * Production only, so local development doesn't add fake visits.
 *
 * Never on gift pages (/for/…, /g/…, /preview/…): those are opened by the
 * person receiving a gift, and their links carry that person's name. The
 * Pixel only loads and counts once someone is on one of our own pages.
 */
export function MetaPixel() {
  if (process.env.NODE_ENV !== "production") return null;

  return (
    <>
      <Script id="meta-pixel" strategy="afterInteractive">
        {`window.__ttMetaStart=function(){!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${PIXEL_ID}');};if(!${PRIVATE_SOURCE}.test(location.pathname)){window.__ttMetaStart();fbq('track','PageView');}`}
      </Script>
      {/* usePathname can suspend on routes with request-time params (cacheComponents). */}
      <Suspense fallback={null}>
        <PageViewTracker />
      </Suspense>
    </>
  );
}

function PageViewTracker() {
  const pathname = usePathname();
  const first = useRef(true);

  useEffect(() => {
    const wasFirst = first.current;
    first.current = false;
    if (PRIVATE.test(pathname)) return;
    // Arrived on a gift page first, then moved to one of ours: start the Pixel now.
    if (!window.fbq) {
      window.__ttMetaStart?.();
      // __ttMetaStart defines fbq, which TypeScript can't see.
      (window.fbq as Window["fbq"])?.("track", "PageView");
      return;
    }
    // The first view is counted by the snippet itself.
    if (wasFirst) return;
    window.fbq("track", "PageView");
  }, [pathname]);

  return null;
}
