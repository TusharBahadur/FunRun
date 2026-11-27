import type { StoryPalette } from "@/components/story/types";
import { occasionTracks, storyTemplate } from "./shared";

/**
 * Collector editions: "inspired by" a feeling, never a show or a book. Original
 * names, original houses, no logos, no catchphrases, no character art.
 */

/** A faded VHS label: beige, navy, tomato and mustard. */
const tape: StoryPalette = {
  bg: "#f3ead8",
  fg: "#1f2a44",
  accent: "#c8402b",
  cream: "#fffaf0",
  pink: "#f6c3b4",
  gold: "#e3a93a",
  ink: "#1f2a44",
};

/** Aged parchment, iron-gall ink, oxblood wax. */
const parchment: StoryPalette = {
  bg: "#eee2c6",
  fg: "#2e2317",
  accent: "#7f2424",
  cream: "#f8f0dc",
  pink: "#e3c4a2",
  gold: "#b4873a",
  ink: "#2e2317",
};

export const fandomStories = [
  /* ── Previously, On Us…: a 90s sitcom about your friendship, on tape. ── */
  storyTemplate({
    slug: "previously-on-us",
    name: "Previously, On Us…",
    occasion: "best-friends",
    collection: "fandom",
    level: "classic",
    priceTier: "collector",
    surface: "vhs",
    description: "Your friendship as a 90s sitcom on tape: a “previously on” recap, a casting quiz that tells them which character they are, and a vote to renew for next season.",
    palette: tape,
    motif: "polaroid",
    preview: { kicker: "Season 6 · Episode 1", title: "Previously, on us…", signoff: "Recorded on tape" },
    recipient: "Zoya",
    sender: "Aman",
    melody: "sunny",
    track: occasionTracks.friendship.teraYaarHoonMain,
    scenes: [
      {
        type: "reel",
        eyebrow: "Previously…",
        title: "Last time, *on us.*",
        hint: "Tap the right side · hold to pause",
        done: "Roll the opening credits.",
        stamp: "S06 · E01",
        seconds: 5,
        slides: [
          { kind: "cover", label: "A comedy about two idiots", title: "Previously, *on us.*", note: "Filmed in front of a live studio audience of zero." },
          { kind: "stat", label: "Seasons on air", title: "6", note: "Renewed every year. Ratings: questionable." },
          {
            kind: "top",
            label: "Fan-favourite episodes",
            title: "The *classics*",
            lines: "Ep. 1: Burnt Maggi\nEp. 4: Missed the last metro\nEp. 9: The fake ID (allegedly)\nEp. 12: Cried at a dog video\nEp. 20: Nothing happened. Great episode.",
          },
          { kind: "quote", label: "Running joke", title: "Okay but hear me out.", note: "Always followed by the worst idea of the week." },
          { kind: "stat", label: "Times we said we’d start the gym", title: "62", note: "Times we went: see you next season." },
          { kind: "cover", label: "Coming up", title: "Season *7.*", note: "Same cast. Even less supervision." },
        ],
      },
      {
        type: "quiz",
        eyebrow: "Casting call",
        title: "Which character *are you?*",
        hint: "Answer honestly. We’ll know.",
        done: "Typecast, as always.",
        questions: [
          {
            q: "It’s Friday night. You’re…",
            options: ["Already planning Saturday", "Ordering food for everyone", "Starting drama in the group chat", "Asleep by 10, proudly"],
            reply: "The writers are taking notes.",
          },
          {
            q: "Your job on every group trip?",
            options: ["The itinerary", "The snacks", "Getting us lost, then telling the story", "Guarding the bags"],
            reply: "Iconic behaviour.",
          },
          {
            q: "Pick your line",
            options: ["“I made a spreadsheet.”", "“Are you finishing that?”", "“Okay but hear me out.”", "“I’m going home.”"],
            reply: "That’s going on a T-shirt.",
          },
        ],
        results: [
          { title: "The Planner", text: "Holds the whole show together with a colour-coded calendar and sheer will." },
          { title: "The Snack One", text: "Always hungry, never in a rush, somehow gets the biggest laughs." },
          { title: "The Chaos Agent", text: "Every plot twist is your fault. The ratings thank you." },
          { title: "The Sensible One", text: "The voice of reason nobody listens to. Secretly the fan favourite." },
        ],
      },
      {
        type: "question",
        eyebrow: "Network decision",
        title: "Renew for *season 7?*",
        question: "Will you be in season 7 with me?",
        yes: "Obviously",
        no: "Cancel it",
        after: "Renewed. Contract signed. No take-backs.",
      },
      {
        type: "letter",
        eyebrow: "Behind the scenes",
        title: "Off camera, *for real.*",
        greeting: "{to},",
        paragraphs: [
          "Every comedy needs one person who makes the bad days funny. Ours is you.",
          "Thanks for every terrible plan, every 3am call, and every time you laughed so hard you snorted.",
          "I don’t know what season 7 has in store. I know who I want in the cast.",
        ],
        signoff: "Your co-star, {from}",
      },
    ],
  }),

  /* ── The Admission Letter: accepted to a (made-up) academy of quietly magical people. ── */
  storyTemplate({
    slug: "admission-letter",
    name: "The Admission Letter",
    occasion: "birthday",
    collection: "fandom",
    level: "grand",
    priceTier: "collector",
    surface: "parchment",
    description: "A sealed letter on parchment: they’ve been accepted to Larkspur Academy. Break the wax, find their house, follow the map to their birthday.",
    palette: parchment,
    motif: "stamp",
    preview: { kicker: "Office of Admissions", title: "You’ve been accepted.", signoff: "Larkspur Academy" },
    recipient: "Riya",
    sender: "Neel",
    melody: "waltz",
    track: occasionTracks.birthday.goldenHour,
    scenes: [
      {
        type: "seal",
        eyebrow: "Delivered by a very tired pigeon",
        title: "A letter with *your name.*",
        hint: "Press and hold the seal",
        note: "For {to}. Not to be opened before your birthday. (Fine. Open it.)",
        monogram: "LA",
        done: "The wax gave up.",
      },
      {
        type: "letter",
        eyebrow: "Office of Admissions",
        title: "You’ve been *accepted.*",
        greeting: "Dear {to},",
        meta: "Larkspur Academy · Year of 2026",
        paragraphs: [
          "We are delighted to tell you that you have been accepted to Larkspur Academy, on account of being, frankly, magical.",
          "Your application was approved after careful review of your laugh, your snack-sharing record and the way you make every room better.",
          "Term begins on your birthday. Attendance is compulsory. Cake will be provided.",
        ],
        signoff: "With great enthusiasm, {from}, Head of Admissions (self-appointed)",
      },
      {
        type: "quiz",
        eyebrow: "House assignment",
        title: "Which house *gets you?*",
        hint: "Four questions. No wrong answers.",
        done: "The house has decided.",
        questions: [
          {
            q: "A door says ‘Do not open’. You…",
            options: ["Open it. Obviously.", "Guard it for whoever needs it", "Read the fine print first", "Leave a snack outside it"],
            reply: "Noted in your permanent record.",
          },
          {
            q: "Your study spot is…",
            options: ["Wherever the noise is", "The same corner, always", "Deep in the library stacks", "The garden, with tea"],
            reply: "The houses are arguing over you.",
          },
          {
            q: "Your best spell would be…",
            options: ["Instant courage", "Never losing your people", "Knowing everything, instantly", "Making anyone feel at home"],
            reply: "Ambitious. We love it.",
          },
          {
            q: "Pick a midnight snack",
            options: ["Spicy, obviously", "Whatever we’re sharing", "Something you read about", "Warm milk and biscuits"],
            reply: "And the house is…",
          },
        ],
        results: [
          { title: "Emberwick", text: "Brave, loud and first through every door. Your common room is never quiet." },
          { title: "Tidewell", text: "Steady and loyal. The one everyone calls when it actually matters." },
          { title: "Galecrest", text: "Curious to the core. You’ve already read the syllabus. Twice." },
          { title: "Rootmoor", text: "Kind, warm and secretly the strongest. Every other house wants you." },
        ],
      },
      {
        type: "map",
        eyebrow: "Your first-year map",
        title: "Find your way *around.*",
        hint: "Tap the glowing pin",
        pins: [
          { place: "The Long Library", when: "Week one", memory: "Where you’ll fall asleep on a book about naps." },
          { place: "The Kitchens", when: "Every night", memory: "Strictly off limits. You’ll be there by Tuesday." },
          { place: "The Bell Tower", when: "Your birthday", memory: "Everyone who loves you is waiting at the top. Go." },
        ],
      },
      {
        type: "coupon",
        eyebrow: "Your supply list",
        title: "One item *required.*",
        hint: "Tear along the dotted line",
        offer: "One birthday cake, any size",
        terms: "Bring your own candles · wishes are compulsory",
        done: "Supplies acquired.",
      },
    ],
  }),
];
