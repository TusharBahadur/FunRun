"use client";

import { Check, Copy, Heart } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { promo } from "@/config/promo";
import { paymentsOn } from "@/lib/razorpay-checkout";
import { useCountdown } from "./use-countdown";

/**
 * One slim line above the navbar: the offer, the code (tap to copy) and how
 * long is left, on the rose of the site's main buttons. It scrolls away with
 * the page, so only the navbar stays. It's there from the first paint so nothing
 * jumps, and the small script hides it straight away once the offer has ended.
 */
export function OfferBar() {
  const left = useCountdown();
  if (left === null || !paymentsOn()) return null;
  return (
    <>
      <script
        dangerouslySetInnerHTML={{ __html: `if(Date.now()>=${Date.parse(promo.endsAt)})document.documentElement.dataset.offerEnded=""` }}
      />
      <div
        data-offer-bar
        className="relative z-50 flex h-8 items-center justify-center gap-2.5 whitespace-nowrap bg-[linear-gradient(90deg,#a83348,#b83d52_30%,#b83d52_70%,#a83348)] px-3 text-[13px] leading-none text-white sm:gap-4"
      >
        <p className="flex items-center gap-1.5">
          <Heart aria-hidden className="size-3 fill-blush text-blush" />
          <span className="font-semibold">{promo.percentOff}% off</span>
          <span className="type-accent text-[15px] max-[359px]:hidden">with love</span>
        </p>
        <CopyCode />
        <p role="timer" aria-label={left ? `Offer ends in ${left}` : "Offer countdown"} className="flex items-center gap-1.5">
          <span aria-hidden className="type-accent text-[15px] max-[359px]:hidden">
            ends in
          </span>
          <span aria-hidden className="min-w-[4.7rem] font-semibold tabular-nums">
            {left}
          </span>
        </p>
      </div>
    </>
  );
}

/** The code, inline. Tap to copy. */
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
      // The invisible edge makes it easy to hit with a thumb without making the strip taller.
      className="relative flex h-[22px] items-center gap-1.5 rounded-full bg-paper px-2.5 text-xs font-bold tracking-wide text-[#a83348] transition-transform duration-300 ease-out after:absolute after:-inset-x-1 after:-inset-y-2.5 hover:scale-[1.04] active:scale-95"
    >
      {promo.code}
      {copied ? <Check aria-hidden className="size-3" /> : <Copy aria-hidden className="size-3" />}
      <span role="status" className="sr-only">
        {copied ? "Code copied" : ""}
      </span>
    </button>
  );
}
