"use client";

import { useEffect, useState } from "react";
import { timeLeft } from "@/config/promo";

/**
 * The offer's countdown, ticking every second. `undefined` until the page has
 * loaded (the server can't know the visitor's "now"), `null` once it's over.
 */
export function useCountdown() {
  const [left, setLeft] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    const tick = () => setLeft(timeLeft(Date.now()));
    const first = setTimeout(tick, 0);
    const every = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(every);
    };
  }, []);
  return left;
}
