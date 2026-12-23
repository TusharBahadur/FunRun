"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { promo } from "@/config/promo";
import { paymentsOn } from "@/lib/razorpay-checkout";
import { useCountdown } from "./use-countdown";

/**
 * The offer strip above the navbar: a tear-off coupon with the code (tap to
 * copy) and a boxed countdown. It's in the page from the first paint so nothing
 * jumps, and the small script hides it straight away for anyone who comes after
 * the offer has ended.
 */
export function OfferBar() {
  const left = useCountdown();
  if (left === null || !paymentsOn()) return null;
  const [, days = "0", hours = "", mins = "", secs = ""] = left?.match(/^(?:(\d+)d )?(\d+):(\d+):(\d+)$/) ?? [];
  const boxes = [
    { value: left ? days : "", unit: "d" },
    { value: hours, unit: "h" },
    { value: mins, unit: "m" },
    { value: secs, unit: "s" },
  ];
  return (
    <>
      <script
        dangerouslySetInnerHTML={{ __html: `if(Date.now()>=${Date.parse(promo.endsAt)})document.documentElement.dataset.offerEnded=""` }}
      />
      <div data-offer-bar className="h-14">
        <div className="fixed inset-x-0 top-0 z-50 h-14 bg-wine text-cream">
          <div className="mx-auto flex h-[calc(100%-4px)] max-w-3xl items-center justify-between gap-2 px-3 sm:justify-center sm:gap-6">
            <p className="shrink-0 leading-none">
              <span className="block text-[10px] text-cream/75 sm:text-xs">{promo.label}</span>
              <span className="mt-1 block text-[17px] font-bold tracking-tight text-gold">{promo.percentOff}% off</span>
            </p>
            <CopyCode />
            <p role="timer" aria-label={left ? `Offer ends in ${left}` : "Offer countdown"} className="flex shrink-0 items-center gap-1">
              <span aria-hidden className="mr-1 hidden text-xs text-cream/75 sm:inline">
                Ends in
              </span>
              {boxes.map((b) => (
                <span
                  key={b.unit}
                  aria-hidden
                  className="flex h-8 w-[1.95rem] items-baseline max-[359px]:w-7 justify-center rounded-md bg-cream/12 pt-1.5 text-[13px] font-semibold tabular-nums sm:w-9 sm:text-sm"
                >
                  {b.value}
                  <span className="text-[9px] font-normal text-cream/70">{b.unit}</span>
                </span>
              ))}
            </p>
          </div>
          {/* A ribbon edge, like the end of wrapping paper. */}
          <div
            aria-hidden
            className="h-1 bg-[repeating-linear-gradient(115deg,var(--color-gold)_0_10px,var(--color-cream)_10px_20px,var(--color-rose)_20px_30px)]"
          />
        </div>
      </div>
    </>
  );
}

/** The code on a little paper ticket with punched sides. Tap to copy. */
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
      className="relative flex h-9 shrink-0 items-center rounded-md bg-cream text-ink transition-transform duration-300 ease-out hover:-rotate-1 hover:scale-[1.03] active:scale-95"
    >
      <span aria-hidden className="absolute -left-1 top-1/2 size-2 -translate-y-1/2 rounded-full bg-wine" />
      <span aria-hidden className="absolute -right-1 top-1/2 size-2 -translate-y-1/2 rounded-full bg-wine" />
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
