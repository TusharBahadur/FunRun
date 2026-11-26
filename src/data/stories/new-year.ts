import type { StoryPalette } from "@/components/story/types";
import { demoPhoto as photo, occasionTracks, storyTemplate } from "./shared";

/**
 * A late-night cinema: espresso dark, a burnt vermilion and marigold. The
 * accent is deep enough that cream text on it (buttons) and it on the dark
 * page (highlights) both stay readable.
 */
const replayed: StoryPalette = {
  bg: "#1d1613",
  fg: "#f6eee2",
  accent: "#d9481f",
  cream: "#f6eee2",
  pink: "#ffc2ad",
  gold: "#f2c14e",
  ink: "#1d1613",
};

export const newYearStories = [
  /* ── Our 2026, Replayed: the year in tap-through frames, a pop quiz, the honest bit, then next season. ── */
  storyTemplate({
    slug: "our-2026-replayed",
    name: "Our 2026, Replayed",
    occasion: "new-year",
    level: "classic",
    priceTier: "seasonal",
    description: "Your year together as a highlights reel: the numbers, the top five chaotic moments, the inside joke, then a countdown to 2027.",
    palette: replayed,
    motif: "stars",
    preview: { kicker: "Now showing", title: "Our 2026, replayed.", signoff: "A highlights reel" },
    recipient: "Meher",
    sender: "Arjun",
    melody: "sunny",
    track: occasionTracks.friendship.photograph,
    scenes: [
      {
        type: "reel",
        eyebrow: "Now showing",
        title: "Twelve months. *One reel.*",
        hint: "Tap the right side · hold to pause",
        done: "That’s a wrap.",
        stamp: "2026 · Replayed",
        seconds: 5,
        slides: [
          { kind: "cover", label: "{from} & {to} present", title: "Our 2026, *replayed.*", note: "Rated U/A for unhinged." },
          { kind: "stat", label: "Voice notes sent", title: "1,284", note: "Average length: one podcast episode." },
          { kind: "stat", label: "Chai breaks taken", title: "312", note: "Productive ones: zero. Worth it: all of them." },
          {
            kind: "top",
            label: "Top five",
            title: "Most *chaotic* moments",
            lines: "The 3am Maggi summit\nWrong train, right people\nThe cake that collapsed\nThat one wedding\nYou, in general",
          },
          { kind: "photo", label: "Frame of the year", title: "The day nothing went to plan and it was perfect.", note: "Somewhere off the highway, March", photo: photo("road-trip"), tone: "sun" },
          { kind: "stat", label: "Times we said “just one more episode”", title: "47", note: "It was never one." },
          { kind: "quote", label: "Inside joke of the year", title: "Bas paanch minute mein pahunch rahi hoon.", note: "Said weekly. True once." },
          { kind: "stat", label: "Fights about the AC", title: "26°", note: "We settled on 26. Nothing was settled." },
          { kind: "cover", label: "Coming soon", title: "Season *2027.*", note: "Same cast. Bigger budget. More Maggi." },
        ],
        stickers: [{ id: "sparkles", at: "tr" }],
      },
      {
        type: "quiz",
        eyebrow: "Pop quiz · 2026 edition",
        title: "Were you *paying attention?*",
        hint: "Pick your answers",
        done: "Full marks. Obviously.",
        questions: [
          {
            q: "Who said “I’m ready” and was not ready?",
            options: ["{to}", "{from}", "Both, every single time"],
            reply: "Both. We’ve made our peace with it.",
          },
          {
            q: "Our most-ordered food this year was…",
            options: ["Momos", "3am Maggi", "Whatever had free delivery"],
            reply: "Free delivery won. Free delivery always wins.",
          },
          {
            q: "The best day of the year was…",
            options: ["The trip", "That random Tuesday", "Honestly, most of them"],
            reply: "Most of them. Gross, I know.",
          },
        ],
      },
      {
        type: "letter",
        eyebrow: "Okay, real talk",
        title: "Thank you for *this year.*",
        greeting: "Hey {to},",
        paragraphs: [
          "Every app sent me a year-in-review. None of them had the good parts, so I made my own.",
          "This year had a lot going on. You were the bit that made it make sense: the voice notes, the bad ideas, the chai that went cold because we were busy laughing.",
          "Whatever 2027 has planned, I want the same co-star.",
        ],
        signoff: "Yours, still, {from}",
        photo: photo("chai-hands"),
      },
      {
        type: "countdown",
        eyebrow: "Season 2027",
        title: "Here’s to *the next one.*",
        date: "2027-01-01",
        caption: "Same cast. New season. Don’t be late.",
      },
    ],
  }),
];
