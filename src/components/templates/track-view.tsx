"use client";

import { useEffect } from "react";
import { trackTemplateEvent } from "@/lib/meta-events";

/** Meta ViewContent for a template page (Pixel and Conversions API, one event id). Renders nothing. */
export function TrackTemplateView({ slug, name, pricePaise }: { slug: string; name: string; pricePaise: number }) {
  useEffect(() => {
    void trackTemplateEvent("ViewContent", { slug, name, pricePaise });
  }, [slug, name, pricePaise]);
  return null;
}
