import type { CSSProperties } from "react";
import type { Story } from "./types";

/**
 * A texture laid over the whole gift: aged parchment (fibres, tea stains, darker
 * edges) or a VHS tape (scanlines and a soft vignette). Pure CSS and one tiny SVG
 * noise tile, never animated, and it never takes a tap.
 */

const fibres =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .36  0 0 0 0 .25  0 0 0 0 .1  0 0 0 .45 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

const looks: Record<NonNullable<Story["surface"]>, CSSProperties> = {
  parchment: {
    backgroundImage: [
      "radial-gradient(ellipse 55% 40% at 18% 12%, rgba(130,86,30,.13), transparent 70%)",
      "radial-gradient(ellipse 45% 35% at 88% 78%, rgba(120,76,24,.15), transparent 70%)",
      "radial-gradient(ellipse 120% 90% at 50% 50%, transparent 55%, rgba(92,60,22,.26) 100%)",
      fibres,
    ].join(", "),
    mixBlendMode: "multiply",
    opacity: 0.9,
  },
  vhs: {
    backgroundImage: [
      "repeating-linear-gradient(to bottom, rgba(0,0,0,.18) 0 1px, transparent 1px 3px)",
      "radial-gradient(ellipse 110% 85% at 50% 50%, transparent 55%, rgba(0,0,0,.45) 100%)",
    ].join(", "),
    opacity: 0.55,
  },
};

export function Surface({ kind }: { kind?: Story["surface"] }) {
  if (!kind || !looks[kind]) return null;
  return <div aria-hidden data-surface={kind} className="pointer-events-none fixed inset-0 z-30" style={looks[kind]} />;
}
