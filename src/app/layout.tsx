import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Fraunces, IBM_Plex_Mono, Inter_Tight, Kalam } from "next/font/google";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { GoogleAnalytics } from "@/components/analytics/google-analytics";
import { MetaPixel } from "@/components/analytics/meta-pixel";
import { Providers } from "@/components/providers";
import { siteConfig } from "@/config/site";
import "./globals.css";

/*
 * The TyniTales type system: three families, one job each, plus a handwriting
 * face used only inside gifts. Hindi text falls
 * back to the device's own Devanagari font (every modern phone ships one).
 * See .claude/skills/tynitales-typography/SKILL.md before adding anything.
 */

// Voice: headlines, body and interface.
// Fonts: only the latin files are preloaded (they cover nearly every page).
// latin-ext (the ₹ sign) and devanagari still load on their own, the moment a
// page actually uses one of those characters.
const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

// Heart: the wordmark, highlighted words and gift card text. One variable file
// covers every serif look (classic, soft, playful) through its SOFT/WONK/opsz axes.
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["SOFT", "WONK", "opsz"],
  // Not preloaded: with its axes the two files are ~264 KB, which on a slow
  // phone held back the first paint (LCP). Text shows in a size-matched
  // fallback serif for a moment, then swaps in.
  preload: false,
});

// Accent words and the wordmark on every page: the same Fraunces italic, but
// only its weight and optical-size axes (no SOFT/WONK, which only the gifts'
// serif looks use). A fraction of the size, so it can be preloaded and the
// hero's rotating words show in the right font from the start, not swap in.
const frauncesAccent = Fraunces({
  variable: "--font-fraunces-accent",
  subsets: ["latin"],
  style: ["italic"],
  axes: ["opsz"],
  preload: true,
});

// Utility: small uppercase labels only.
const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  preload: false, // tiny labels only; swaps in a moment later
});

// Hand: handwritten captions, notes and signatures inside gifts — the human touch.
// Also writes Hindi.
const kalam = Kalam({
  variable: "--font-kalam",
  subsets: ["latin", "latin-ext", "devanagari"],
  weight: ["400", "700"],
  preload: false, // only used inside gifts; not worth delaying every page for
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.name} — ${siteConfig.tagline}`,
    template: `%s · ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  openGraph: { type: "website", siteName: siteConfig.name, locale: "en_IN" },
  twitter: { card: "summary_large_image" },
  // Set these in Vercel to verify the site in Google Search Console and Bing
  // Webmaster Tools (the "HTML tag" method: paste only the content="…" value).
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION } : undefined,
  },
};

export const viewport: Viewport = {
  themeColor: "#f5efe6",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${interTight.variable} ${fraunces.variable} ${frauncesAccent.variable} ${plexMono.variable} ${kalam.variable} antialiased`}
    >
      <body className="min-h-svh bg-cream font-sans text-ink">
        <Providers>{children}</Providers>
        {/* Real-visitor performance data in the Vercel dashboard (Speed Insights). */}
        <SpeedInsights />
        {/* Visits and page views in Google Analytics, once NEXT_PUBLIC_GA_ID is set. */}
        {/* Reads the current path, so it needs its own Suspense boundary to keep pages prerenderable. */}
        <Suspense fallback={null}>
          <GoogleAnalytics />
        </Suspense>
        {/* Meta Pixel: page views for Facebook/Instagram ads. */}
        <MetaPixel />
        <div
          aria-hidden
          // A full-screen layer over everything costs phones every frame; the 5% grain is barely visible there anyway.
          className="grain pointer-events-none fixed inset-0 z-[70] hidden opacity-[0.05] md:block"
        />
      </body>
    </html>
  );
}
