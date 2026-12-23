"use client";

import { promo } from "@/config/promo";
import { paymentsOn } from "@/lib/razorpay-checkout";
import { useCountdown } from "./use-countdown";

/**
 * A slim strip above the navbar: the code and how long it has left. It's in the
 * page from the first paint so nothing jumps, and the small script hides it
 * straight away for anyone who comes after the offer has ended.
 */
export function OfferBar() {
  const left = useCountdown();
  if (left === null || !paymentsOn()) return null;
  return (
    <>
      <script
        dangerouslySetInnerHTML={{ __html: `if(Date.now()>=${Date.parse(promo.endsAt)})document.documentElement.dataset.offerEnded=""` }}
      />
      <div data-offer-bar className="h-9">
        <p className="fixed inset-x-0 top-0 z-50 flex h-9 items-center justify-center gap-x-2 whitespace-nowrap bg-wine px-3 text-[12px] text-cream sm:text-sm">
          <span>
            {promo.percentOff}% off with <b className="font-semibold text-gold">{promo.code}</b>
          </span>
          <span aria-hidden className="opacity-50">
            ·
          </span>
          <span>
            ends in <span role="timer" className="inline-block min-w-[5.6rem] font-semibold tabular-nums">{left ?? ""}</span>
          </span>
        </p>
      </div>
    </>
  );
}
