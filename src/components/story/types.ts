import type { AccentFont, BirthdayPalette, PhotoTone } from "@/components/experiences/birthday/types";
import type { FontId } from "./font-catalog";
import type { StoryFont } from "./gift-fonts";
import type { AnyStickerId, StickerPlacement } from "./stickers";

/**
 * A story is a gift told one scene at a time. Every scene is a small game with
 * one gesture; finishing it unlocks the next page. Templates are recipes of
 * scenes with their own words, palette and music.
 *
 * Copy fields accept `{to}` (recipient) and `{from}` (sender) placeholders and
 * `*stars*` for the highlighted words.
 */

export type StoryPalette = BirthdayPalette;
export type StoryLevel = "little" | "classic" | "grand";
export type MelodyId = "birthday" | "lullaby" | "waltz" | "sunny";

/** A song the sender picked: a streaming link, an uploaded file, or both. */
export type Track = {
  /** YouTube, Spotify, Apple Music, or a direct audio URL. */
  link?: string;
  /** Uploaded audio as a data URL. */
  file?: string;
  fileName?: string;
  /** Title extracted from video/audio metadata. */
  title?: string;
  /** Extracted YouTube video ID. */
  youtubeId?: string;
};

/** A message in a chat scene. With `replies` (one per line), the chat waits for the reader to pick one, and it shows as their reply. */
export type ChatLine = { text: string; replies?: string };

/** Individual child layer position on canvas and locked status (locked by default). */
export type LayerPosition = {
  x?: number;
  y?: number;
  locked?: boolean;
};

/** Shared headline block most scenes start with, plus per-scene studio settings. */
type Heading = {
  /** Hidden in the studio: skipped when the gift plays. */
  hidden?: boolean;
  /** Colours that apply to this scene only; the rest come from the story. */
  palette?: Partial<StoryPalette>;
  eyebrow?: string;
  title: string;
  /** What to do, in a few words. Shown until the scene is done. */
  hint?: string;
  /** Shown once the scene is done. */
  done?: string;
  /** Little animated stickers dotted around the page. */
  stickers?: StickerPlacement[];
  /** A sticker that pops up once the page is finished. */
  reaction?: AnyStickerId;
  /** Website gifts: the short name for this section in the menu. */
  nav?: string;
  /** A font per field on this page, keyed by field name; `list` covers every item in the page's list. */
  fonts?: Partial<Record<string, FontId>>;
  /** Position offsets and lock states for child layers on this page (locked by default). */
  positions?: Record<string, LayerPosition>;
};

export type Photo = {
  caption: string;
  tone: PhotoTone;
  /** An uploaded photo (data URL or /public path); otherwise a soft placeholder. */
  src?: string;
  /** Handwritten under the caption, e.g. "Dec '24". */
  date?: string;
};

/**
 * One frame of a reel. `title` is the big thing on the frame: the cover line, the
 * number on a stat ("1,284" or "214 hrs" counts up), the heading of a top list or
 * photo, or the quote itself.
 */
export type ReelSlide = {
  kind: "cover" | "stat" | "top" | "photo" | "quote";
  /** Small label at the top of the frame, e.g. "Voice notes sent". */
  label?: string;
  title: string;
  /** A line under the big part. */
  note?: string;
  /** Top lists: one entry per line. */
  lines?: string;
  /** Photo frames: an uploaded photo (otherwise a soft placeholder in `tone`). */
  photo?: string;
  tone?: PhotoTone;
};

export type Scene =
  // Openers
  | ({ type: "seal" } & Heading & { note: string; /** Pressed into the wax instead of a heart, e.g. initials. Up to 3 letters. */ monogram?: string })
  | ({ type: "scratch" } & Heading & { reveal: string; sub?: string })
  | ({ type: "lights" } & Heading & { candles: number; reveal: string })
  | ({ type: "knock" } & Heading & { knocks: number; reveal: string; /** Name on the ringing phone; defaults to {from}. */ callerName?: string; /** Sticker or gif filling the phone before they pick up. */ caller?: AnyStickerId; /** Sticker or gif after the call connects. */ party?: AnyStickerId })
  | ({ type: "unwrap" } & Heading & { taps: number; inside: string; insideSub?: string })
  // Conversations
  | ({ type: "chat" } & Heading & {
      /** The name at the top of the chat, e.g. "Unknown number" or "Elf #3". */
      contact: string;
      /** Under the name, e.g. "online". */
      status?: string;
      /** Messages in order. One with replies waits for the reader to tap one. */
      messages: ChatLine[];
    })
  // About them
  | ({ type: "spotlight" } & Heading & { photo?: string; tone?: PhotoTone; tags: string[]; /** Under the photo; defaults to {to}. */ caption?: string; /** Joins the notes at the end; defaults to the "yay!" stamp, null for none. */ stamp?: AnyStickerId | null })
  | ({ type: "compliments" } & Heading & { bubbles: string[] })
  // Website sections (work as pages too)
  | ({ type: "hero" } & Heading & { subtitle?: string; photo?: string; tone?: PhotoTone })
  | ({ type: "countdown" } & Heading & { /** YYYY-MM-DD. Counts down if ahead, counts up if past. */ date: string; caption?: string })
  | ({ type: "noticed" } & Heading & { items: { title: string; text: string }[] })
  | ({ type: "gallery" } & Heading & { photos: Photo[] })
  | ({ type: "playlist" } & Heading & { songs: (Track & { title: string; note: string; src?: string; tone: PhotoTone })[] })
  // Wishes and feelings
  | ({ type: "dandelion" } & Heading)
  | ({ type: "cake" } & Heading & { age: number })
  | ({ type: "meter" } & Heading & { label: string; levels: string[] })
  // Cards, paper and keepsakes
  | ({ type: "receipt" } & Heading & { store: string; items: { name: string; qty: string }[]; total: string; footer?: string; /** A last line under foil: scratch it to finish the page. */ secret?: string })
  | ({ type: "deck" } & Heading & { cards: string[] })
  | ({ type: "album" } & Heading & { photos: Photo[]; /** Shown once every photo is thrown. */ end?: string })
  | ({ type: "coupon" } & Heading & { offer: string; terms: string; fine?: string })
  | ({ type: "jar" } & Heading & { notes: string[] })
  | ({ type: "polaroids" } & Heading & { photos: Photo[] })
  // Games
  | ({ type: "quiz" } & Heading & {
      questions: { q: string; options: string[]; reply: string }[];
      /**
       * Sorting quiz: answer A on any question counts towards the first result, B the
       * second, and so on. The result with the most answers shows at the end.
       */
      results?: { title: string; text: string }[];
    })
  | ({ type: "match" } & Heading & { symbols: ("heart" | "star" | "cake" | "sun" | "ring" | "flower")[] })
  | ({ type: "stars" } & Heading & { reveal: string })
  | ({ type: "question" } & Heading & { question: string; yes: string; no: string; after: string })
  | ({ type: "ringbox" } & Heading & { question: string })
  | ({ type: "bouquet" } & Heading & { flowers: number; card: string })
  | ({ type: "award" } & Heading & { photo?: string; engraving: string })
  | ({ type: "map" } & Heading & { pins: { place: string; when: string; memory: string }[] })
  /** Tap-through frames with progress bars: tap the right side for next, the left for back, hold to pause. */
  | ({ type: "reel" } & Heading & { slides: ReelSlide[]; /** Corner stamp on every frame, e.g. "2026 · Replayed". */ stamp?: string; /** Seconds per frame before it moves on by itself. */ seconds?: number })
  // Reading and endings
  | ({ type: "letter" } & Heading & { greeting?: string; meta?: string; paragraphs: string[]; signoff: string; /** A photo pinned to the corner of the letter. */ photo?: string })
  | ({ type: "numbers" } & Heading & { stats: { value: number; suffix?: string; label: string }[] })
  | ({ type: "wishes" } & Heading & { wishes: { name: string; message: string }[] })
  | ({ type: "voice" } & Heading & { transcript: string; seconds: number; /** Above the player; defaults to "A voice note from {from}". */ label?: string })
  | ({ type: "finale" } & Heading & { keepsake?: boolean; thankYou?: boolean; /** A little collage above the buttons. */ photos?: Photo[] });

export type SceneType = Scene["type"];

export type Story = {
  /** "pages": one game per page (default). "site": one long scrolling page. */
  format?: "pages" | "site";
  recipient: string;
  sender: string;
  melody: MelodyId;
  /** Their song, if they uploaded a file or pasted a link. Otherwise the music-box melody plays. */
  track?: Track;
  palette: StoryPalette;
  /** Graph-paper grid behind the pages. Cute, stationery, notebook. */
  paper?: boolean;
  /** A texture over the whole gift: aged parchment, or a VHS tape (scanlines). */
  surface?: "parchment" | "vhs";
  /** Highlight-font mood (see accent-moods.ts). Defaults to classic. */
  accentFont?: AccentFont;
  /** Headline, letter and caption font (see gift-fonts.ts). Defaults to classic. */
  font?: StoryFont;
  scenes: Scene[];
};

/** Scenes that are read rather than played: the next page is open right away. */
export const passiveScenes: SceneType[] = ["letter", "numbers", "wishes", "voice", "finale", "hero", "countdown", "noticed", "gallery", "playlist"];
