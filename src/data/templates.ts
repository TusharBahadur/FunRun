import type { BirthdayTierId } from "@/components/experiences/birthday/tiers";
import type { Story, StoryLevel } from "@/components/story/types";
import type { CollectionId, OccasionId, PriceTier } from "@/config/site";
import { storyTemplates } from "./stories";

/**
 * Static seed data. The shape mirrors the future `templates` table so the
 * data layer in `src/lib/templates.ts` can swap to a database without
 * touching any UI.
 */

export type Motif = "hearts" | "stars" | "sun" | "polaroid" | "stamp" | "bloom" | "cake" | "ring";

/** Full-screen gift experiences: the original birthday one, and scene-by-scene stories. */
export type Experience = "birthday" | "story";

export interface Template {
  slug: string;
  name: string;
  occasion: OccasionId;
  description: string;
  /** Which price tier (classic / seasonal / collector) this template sells at. */
  priceTier: PriceTier;
  /** Price in paise (INR), from the tier. The payment order and the publish check charge this. */
  pricePaise: number;
  isNew?: boolean;
  /** A group across occasions, e.g. "fandom" for the collector editions. */
  collection?: CollectionId;
  palette: { bg: string; fg: string; accent: string };
  motif: Motif;
  preview: { kicker: string; title: string; signoff: string };
  /** Set when the template has a full gift experience the recipient opens. */
  experience?: Experience;
  /** Which birthday tier this template is (sets its features and price). */
  tier?: BirthdayTierId;
  /** Extra colours the full experience needs beyond the card palette. */
  experiencePalette?: { cream: string; pink: string; gold: string; ink: string };
  /** Story templates: which size (little / classic / grand) and the scenes. Size doesn't change the price; the tier does. */
  level?: StoryLevel;
  story?: Story;
}

export const templates: Template[] = storyTemplates;
