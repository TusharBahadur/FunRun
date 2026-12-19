"use client";

import { pinSticker } from "@/components/story/stickers";
import type { Story } from "@/components/story/types";
import { GIFT_SCHEMA_VERSION } from "@/lib/gift-links";
import { accessToken, getSupabase } from "@/lib/supabase/browser";

export const MEDIA_BUCKET = "gift-media";

/** Browsers name a few types loosely; the storage bucket only accepts the standard names. */
const NORMALIZE: Record<string, string> = {
  "image/jpg": "image/jpeg",
  "audio/mp3": "audio/mpeg",
  "audio/m4a": "audio/mp4",
  "audio/x-flac": "audio/flac",
};

export const EXTENSION: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/aac": "aac",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/ogg": "ogg",
  "audio/webm": "webm",
  "audio/flac": "flac",
  "audio/opus": "opus",
};

export class NeedsSignIn extends Error {
  constructor() {
    super("Please sign in to make your gift live.");
  }
}

export type Published = { slug: string; unlockAt: string; editUntil: string; hasPassword: boolean };

/**
 * Gets a gift ready to save: drops hidden pages, pins stickers to today's
 * exact image, and uploads photos and songs (which live inside the draft as
 * data URLs), swapping in their web links.
 */
async function prepareStory(story: Story, onProgress?: (done: number, total: number) => void, guest = false) {
  const supabase = getSupabase();
  let userId: string | undefined;
  if (!guest) {
    const { data } = await supabase.auth.getSession();
    userId = data.session?.user.id;
    if (!userId) throw new NeedsSignIn();
  }

  const finalStory: Story = mapStrings({ ...story, scenes: story.scenes.filter((s) => !s.hidden) }, pinSticker);

  const inline = new Set<string>();
  collectDataUrls(finalStory, inline);
  const files = [...inline].map((dataUrl, i) => {
    const { blob, type } = dataUrlToBlob(dataUrl);
    const ext = EXTENSION[type];
    if (!ext) throw new Error("One of your files is a type we can't publish. Try a JPG photo or an MP3 song.");
    return { dataUrl, blob, type, name: `${String(i + 1).padStart(2, "0")}.${ext}` };
  });

  // Signed in, photos go straight to their own folder. Paying without signing
  // in, the server hands out one-time upload slots, and moves the photos into
  // their account once they've paid.
  let folder = `${userId}/${crypto.randomUUID()}`;
  const slots = new Map<string, string>();
  if (guest && files.length) {
    const res = await fetch("/api/guest/uploads", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ names: files.map((f) => f.name) }),
    });
    const json = (await res.json().catch(() => ({}))) as { folder?: string; uploads?: { path: string; token: string }[]; error?: string };
    if (!res.ok || !json.folder || !json.uploads) throw new Error(json.error ?? "Couldn't get your photos ready. Please try again.");
    folder = json.folder;
    for (const u of json.uploads) slots.set(u.path, u.token);
  }

  const links = new Map<string, string>();
  onProgress?.(0, files.length);
  let done = 0;
  // A few at a time: quick on good connections, gentle on patchy mobile data.
  await runLimited(files, 3, async ({ dataUrl, blob, type, name }) => {
    const path = `${folder}/${name}`;
    const bucket = supabase.storage.from(MEDIA_BUCKET);
    const options = { contentType: type, upsert: false, cacheControl: "31536000" };
    const slot = slots.get(path);
    if (guest && !slot) throw new Error("A photo didn't upload. Please try again.");
    const { error } = slot ? await bucket.uploadToSignedUrl(path, slot, blob, options) : await bucket.upload(path, blob, options);
    if (error) throw new Error(/size|exceed/i.test(error.message) ? "One file is over 5 MB. Try a smaller photo or song." : "A photo didn't upload. Check your connection and try again.");
    links.set(dataUrl, bucket.getPublicUrl(path).data.publicUrl);
    onProgress?.(++done, files.length);
  });

  const token = guest ? undefined : ((await accessToken()) ?? undefined);
  if (!guest && !token) throw new NeedsSignIn();
  return { story: mapStrings(finalStory, (v) => links.get(v) ?? v), folder: files.length ? folder : undefined, token };
}

async function send(url: string, method: "POST" | "PATCH", token: string | undefined, body: unknown, fallback: string): Promise<Published> {
  const res = await fetch(url, {
    method,
    headers: token ? { "content-type": "application/json", authorization: `Bearer ${token}` } : { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as Partial<Published> & { error?: string };
  if (res.status === 401) throw new NeedsSignIn();
  if (!res.ok || !json.slug) throw new Error(json.error ?? fallback);
  return json as Published;
}

/** Makes a gift live and gets its link. `password` is optional. */
export async function publishGift({
  templateSlug,
  name,
  story,
  link,
  unlockAt,
  password,
  onProgress,
  pay,
  email,
}: {
  templateSlug: string;
  name: string;
  story: Story;
  link: string;
  unlockAt?: string;
  password?: string;
  onProgress?: (done: number, total: number) => void;
  /** Takes payment once photos are up and just before the gift is saved (payments on). No token when paying without signing in. */
  pay?: (token: string | undefined) => Promise<unknown>;
  /** Paying without signing in: the gift is saved to this email's account (made if new). */
  email?: string;
}): Promise<Published> {
  const ready = await prepareStory(story, onProgress, !!email);
  const payment = pay ? await pay(ready.token) : undefined;
  return send(
    "/api/gifts",
    "POST",
    ready.token,
    { templateSlug, name, link, unlockAt, password: password || undefined, mediaFolder: ready.folder, schemaVersion: GIFT_SCHEMA_VERSION, story: ready.story, payment, email },
    "Couldn't make the gift live. Please try again.",
  );
}

/**
 * Saves changes to a gift that's already live (allowed for 7 days). The link
 * stays the same. `password`: undefined keeps it, null removes it, a string sets it.
 */
export async function updateGift({
  slug,
  name,
  story,
  unlockAt,
  password,
  onProgress,
}: {
  slug: string;
  name: string;
  story: Story;
  unlockAt?: string;
  password?: string | null;
  onProgress?: (done: number, total: number) => void;
}): Promise<Published> {
  const ready = await prepareStory(story, onProgress);
  return send(`/api/gifts/${slug}`, "PATCH", ready.token, { name, unlockAt, password, story: ready.story }, "Couldn't save your changes. Please try again.");
}

export function collectDataUrls(value: unknown, out: Set<string>) {
  if (typeof value === "string") {
    if (value.startsWith("data:")) out.add(value);
  } else if (Array.isArray(value)) {
    for (const v of value) collectDataUrls(v, out);
  } else if (value && typeof value === "object") {
    for (const v of Object.values(value)) collectDataUrls(v, out);
  }
}

export function mapStrings<T>(value: T, fn: (s: string) => string): T {
  if (typeof value === "string") return fn(value) as T;
  if (Array.isArray(value)) return value.map((v) => mapStrings(v, fn)) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, mapStrings(v, fn)])) as T;
  }
  return value;
}

export function dataUrlToBlob(dataUrl: string) {
  const comma = dataUrl.indexOf(",");
  const meta = dataUrl.slice(5, comma); // after "data:"
  const raw = meta.split(";")[0].toLowerCase();
  const type = NORMALIZE[raw] ?? raw;
  const payload = dataUrl.slice(comma + 1);
  let bytes: Uint8Array;
  if (/;base64$/i.test(meta)) {
    const bin = atob(payload);
    bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  } else {
    bytes = new TextEncoder().encode(decodeURIComponent(payload));
  }
  return { blob: new Blob([bytes as BlobPart], { type }), type };
}

async function runLimited<T>(items: T[], limit: number, work: (item: T, index: number) => Promise<void>) {
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      await work(items[i], i);
    }
  });
  await Promise.all(workers);
}
