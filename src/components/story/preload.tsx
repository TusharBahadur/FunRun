"use client";

import { useEffect, useMemo, useState } from "react";
import { stickerImage } from "./stickers";
import type { Story } from "./types";

/** Fields that hold a sticker id (board sticker or upload), not a URL. */
const STICKER_KEYS = new Set(["id", "reaction", "caller", "party"]);
const IMAGE_URL = /^(\/a\/[ps]\/|https:\/\/[^\s]+\.(webp|jpe?g|png|gif|avif)(\?|$)|https:\/\/[^\s]+\/storage\/v1\/object\/)/i;

/** Every picture a gift shows (photos, stickers, reactions), so it can be loaded before it starts. */
export function storyImages(story: Story): string[] {
  const urls = new Set<string>();
  const walk = (v: unknown, key?: string) => {
    if (typeof v === "string") {
      if (v.startsWith("data:")) return; // already in memory
      if (key && STICKER_KEYS.has(key)) {
        const src = stickerImage(v);
        if (src && !src.startsWith("data:")) urls.add(src);
      } else if (IMAGE_URL.test(v)) {
        urls.add(v);
      }
      return;
    }
    if (Array.isArray(v)) return v.forEach((x) => walk(x, key));
    if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, k);
  };
  walk(story.scenes.filter((s) => !s.hidden));
  return [...urls];
}

/** Resolves when the image is downloaded and decoded (or failed: a broken image shouldn't hold the gift up). */
function loadImage(src: string) {
  return new Promise<void>((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      img.decode().then(resolve, resolve);
    };
    img.onerror = () => resolve();
    img.src = src;
  });
}

/** Never keep anyone waiting longer than this on a slow connection: start with what's there. */
const MAX_WAIT_MS = 12_000;

/** Loads every picture in the gift. `ready` turns true when all are in, or after MAX_WAIT_MS. */
export function useStoryPreload(story: Story, enabled: boolean) {
  const urls = useMemo(() => (enabled ? storyImages(story) : []), [story, enabled]);
  const key = urls.join("|");
  const [state, setState] = useState({ key: "", loaded: 0, ready: false });

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    let loaded = 0;
    const finish = () => alive && setState({ key, loaded: urls.length, ready: true });
    const timer = window.setTimeout(finish, MAX_WAIT_MS);
    // A few at a time, so the first pages' pictures aren't stuck behind the last pages'.
    const queue = [...urls];
    const worker = async () => {
      for (let src = queue.shift(); src; src = queue.shift()) {
        await loadImage(src);
        loaded += 1;
        if (alive) setState((s) => (s.ready ? s : { key, loaded, ready: false }));
      }
    };
    Promise.all(Array.from({ length: 6 }, worker)).then(() => {
      window.clearTimeout(timer);
      finish();
    });
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
    // urls is derived from key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled]);

  if (!enabled) return { ready: true, loaded: 0, total: 0 };
  const current = state.key === key;
  return { ready: urls.length === 0 || (current && state.ready), loaded: current ? state.loaded : 0, total: urls.length };
}

/** The screen shown while the gift's pictures load, in the gift's own colours. */
export function GiftLoading({ story, label, loaded, total }: { story: Story; label: string; loaded: number; total: number }) {
  const { bg, fg, accent } = story.palette;
  const pct = total ? Math.round((loaded / total) * 100) : 0;
  return (
    <main
      className="grid min-h-svh place-items-center px-6 text-center"
      style={{ backgroundColor: bg, color: fg }}
      aria-busy="true"
      aria-live="polite"
    >
      <div className="w-full max-w-[14rem]">
        <p className="type-display text-xl font-semibold">{label}</p>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full" style={{ backgroundColor: `color-mix(in srgb, ${fg} 12%, transparent)` }}>
          <div
            className="h-full rounded-full transition-[width] duration-300 ease-out"
            style={{ width: `${Math.max(pct, 6)}%`, backgroundColor: accent }}
          />
        </div>
        <p className="mt-2 text-xs opacity-60">Getting the photos and stickers ready</p>
      </div>
    </main>
  );
}
