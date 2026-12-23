"use client";

/* eslint-disable @next/next/no-img-element -- one tiny local sticker */
import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { promo } from "@/config/promo";
import { paymentsOn } from "@/lib/razorpay-checkout";
import { useCountdown } from "./use-countdown";

/** The rose of the site's main buttons (.btn-rose). */
const ROSE = "#b83d52";

/** A white die-cut edge, like every other sticker on the site. */
const dieCut = {
  filter: "drop-shadow(1.5px 0 0 #fff) drop-shadow(-1.5px 0 0 #fff) drop-shadow(0 1.5px 0 #fff) drop-shadow(0 -1.5px 0 #fff) drop-shadow(0 3px 4px rgb(27 18 21 / 0.25))",
};

/**
 * The offer strip above the navbar: the flower cat, a paper coupon with the
 * code (tap to copy) and how long is left. It's in the page from the first
 * paint so nothing jumps, and the small script hides it straight away for
 * anyone who comes after the offer has ended.
 */
export function OfferBar() {
  const left = useCountdown();
  if (left === null || !paymentsOn()) return null;
  return (
    <>
      <script
        dangerouslySetInnerHTML={{ __html: `if(Date.now()>=${Date.parse(promo.endsAt)})document.documentElement.dataset.offerEnded=""` }}
      />
      <div data-offer-bar className="h-14">
        <div className="fixed inset-x-0 top-0 z-50 h-14 text-white" style={{ backgroundColor: ROSE }}>
          {/* A scalloped edge, like the flap of a paper bag. */}
          <div
            aria-hidden
            className="absolute inset-x-0 top-full h-1.5"
            style={{ background: `radial-gradient(circle at 50% 0, ${ROSE} 5.5px, transparent 6px) 50% 0 / 12px 6px repeat-x` }}
          />
          <div className="mx-auto flex h-full max-w-2xl items-center justify-between gap-2 px-3 sm:justify-center sm:gap-7">
            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <img
                src="/a/s/m-flower-cat-cut.webp"
                alt=""
                width={160}
                height={160}
                style={dieCut}
                className="relative top-1 z-10 size-12 -rotate-6 object-contain max-[359px]:hidden sm:size-14"
              />
              <p className="leading-none">
                <span className="block text-base/none font-semibold tracking-tight sm:text-lg/none">{promo.percentOff}% off,</span>
                <span className="type-accent mt-0.5 block text-[17px] leading-none sm:text-xl/none">with love</span>
              </p>
            </div>
            <CopyCode />
            <p role="timer" aria-label={left ? `Offer ends in ${left}` : "Offer countdown"} className="shrink-0 text-right leading-none sm:text-left">
              <span aria-hidden className="type-accent block text-[15px] sm:text-[17px]">
                ends in
              </span>
              <span aria-hidden className="mt-1 block min-w-[5.4rem] text-sm/none font-semibold tabular-nums sm:text-base/none">
                {left ?? "\u00a0"}
              </span>
            </p>
          </div>
        </div>
      </div>
    </>
  );
}

/** The code on a little paper coupon with punched sides. Tap to copy. */
function CopyCode() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(promo.code);
    } catch {
      return; // Blocked (some in-app browsers): the code is right there to read.
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1800);
  };
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? "Code copied" : `Copy code ${promo.code}`}
      className="relative flex h-9 shrink-0 items-center rounded-lg bg-paper text-ink shadow-[0_6px_14px_-6px_rgb(27_18_21/0.45)] transition-transform duration-300 ease-out -rotate-2 hover:rotate-0 hover:scale-[1.03] active:scale-95"
    >
      <span aria-hidden className="absolute -left-1 top-1/2 size-2 -translate-y-1/2 rounded-full" style={{ backgroundColor: ROSE }} />
      <span aria-hidden className="absolute -right-1 top-1/2 size-2 -translate-y-1/2 rounded-full" style={{ backgroundColor: ROSE }} />
      <span className="pl-3 pr-2 text-sm font-bold max-[359px]:pr-3 tracking-wide sm:pl-4 sm:pr-3 sm:text-base">{promo.code}</span>
      <span className="grid h-full place-items-center border-l max-[359px]:hidden border-dashed border-ink/30 pl-2 pr-2.5 text-rose-deep sm:pl-2.5 sm:pr-3">
        {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      </span>
      <span role="status" className="sr-only">
        {copied ? "Code copied" : ""}
      </span>
    </button>
  );
}
