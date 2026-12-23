import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Paise → "₹99", or "₹49.50" when it isn't a whole rupee: always exactly what's charged. */
export function formatInr(paise: number) {
  return `₹${paise % 100 ? (paise / 100).toFixed(2) : paise / 100}`;
}
