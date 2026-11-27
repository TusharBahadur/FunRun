import type { StoryPalette } from "@/components/story/types";
import { occasionTracks, storyTemplate } from "./shared";

/** Snowy paper, pine ink, cranberry ribbon. */
const pine: StoryPalette = {
  bg: "#f4efe4",
  fg: "#173a32",
  accent: "#b8283a",
  cream: "#fffaf1",
  pink: "#f2c9c3",
  gold: "#d9a43a",
  ink: "#173a32",
};

export const christmasStories = [
  /* ── Secret Santa Reveal: a mystery elf texts, three clues, then the unwrap where you own up. ── */
  storyTemplate({
    slug: "secret-santa",
    name: "Secret Santa Reveal",
    occasion: "christmas",
    level: "grand",
    priceTier: "seasonal",
    description: "A mystery elf texts them, three clues narrow it down, then they unwrap the reveal: it was you. Ends with their actual present.",
    palette: pine,
    motif: "stars",
    preview: { kicker: "1 new message", title: "Your Secret Santa is…", signoff: "A mystery in 6 pages" },
    recipient: "Ira",
    sender: "Kabir",
    melody: "sunny",
    track: occasionTracks.friendship.countOnMe,
    scenes: [
      {
        type: "chat",
        eyebrow: "1 new message",
        title: "Someone’s *texting you.*",
        hint: "Tap a reply to keep going",
        done: "Suspicious. Very suspicious.",
        contact: "Elf No. 3",
        status: "online · probably",
        messages: [
          { text: "Ho ho hello, {to}." },
          { text: "I’m your Secret Santa’s assistant. Unpaid. Underappreciated.", replies: "Who sent you?\nIs this a scam?" },
          { text: "Rude. But fair." },
          { text: "Your Secret Santa wants to stay secret. For now." },
          { text: "Crack three clues and you get a name. Deal?", replies: "Deal\nObviously, deal" },
          { text: "Good. Clue one is loading. No peeking." },
        ],
      },
      {
        type: "quiz",
        eyebrow: "Clue 1 of 3",
        title: "How well do they *know you?*",
        hint: "Pick your answers",
        done: "Clue unlocked: they pay attention.",
        questions: [
          {
            q: "Your Secret Santa knows your chai order is…",
            options: ["Kadak, less sugar", "Whatever the office machine makes", "Coffee. Traitor."],
            reply: "They’ve definitely watched you make it.",
          },
          {
            q: "They’ve seen you survive which meeting?",
            options: ["The one that could’ve been an email", "The 6pm Friday one", "All of them, barely"],
            reply: "Clue: they sit close enough to hear you sigh.",
          },
          {
            q: "Their gift is…",
            options: ["Thoughtful", "Edible", "Both, if it survives the trip"],
            reply: "Correct. They’re showing off.",
          },
        ],
      },
      {
        type: "scratch",
        eyebrow: "Clue 2 of 3",
        title: "Scratch for a *hint.*",
        hint: "Scratch the card",
        reveal: "They’ve borrowed your charger. Twice.",
        sub: "And given it back once.",
        done: "That narrows it down.",
      },
      {
        type: "question",
        eyebrow: "Clue 3 of 3",
        title: "Last chance to *back out.*",
        question: "Do you really want to know who it is?",
        yes: "Tell me!",
        no: "No",
        after: "Final clue: they’re the one who made you this. Unwrap it.",
      },
      {
        type: "unwrap",
        eyebrow: "The reveal",
        title: "Your Secret Santa *is…*",
        hint: "Tap to unwrap",
        taps: 5,
        inside: "It’s me, {from}!",
        insideSub: "Merry Christmas, {to}. You were never getting a boring gift.",
        done: "Surprise!",
      },
      {
        type: "coupon",
        eyebrow: "Your actual present",
        title: "One *Christmas treat*, on me.",
        hint: "Tear along the dotted line",
        offer: "One hot chocolate run + the good biscuits",
        terms: "Valid till 31 Dec · Santa hat compulsory",
        done: "Booked. No take-backs.",
      },
    ],
  }),
];
