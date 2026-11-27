import type { StoryPalette } from "@/components/story/types";
import { demoPhoto as photo, occasionTracks, storyTemplate } from "./shared";

/** Thermal-paper beige, faded ink, a rust stamp. */
const thermal: StoryPalette = {
  bg: "#efe8dc",
  fg: "#3b2b1f",
  accent: "#a9472a",
  cream: "#fffaf1",
  pink: "#f0cdb8",
  gold: "#d39b3a",
  ink: "#3b2b1f",
};

export const thankYouStories = [
  /* ── The Gratitude Receipt: everything they did, printed and itemised, with a scratch-off last line. ── */
  storyTemplate({
    slug: "gratitude-receipt",
    name: "The Gratitude Receipt",
    occasion: "thank-you",
    level: "classic",
    priceTier: "seasonal",
    description: "Print them a receipt of everything they did for you, with a scratch-off balance at the bottom, then the thank-you you never said out loud.",
    palette: thermal,
    motif: "stamp",
    preview: { kicker: "Itemised, finally", title: "Everything I owe you.", signoff: "Total: unpayable" },
    recipient: "Nisha",
    sender: "Dev",
    melody: "lullaby",
    track: occasionTracks.family.aashiyan,
    scenes: [
      {
        type: "receipt",
        eyebrow: "Itemised, finally",
        title: "Everything I *owe you.*",
        hint: "Tap to print, then scratch the last line",
        store: "The {to} Gratitude Co.",
        items: [
          { name: "2am pep talks", qty: "38" },
          { name: "Borrowed charger, never returned", qty: "1" },
          { name: "Showing up without being asked", qty: "∞" },
          { name: "Laughing at my worst jokes", qty: "412" },
          { name: "Patience", qty: "400 units" },
          { name: "Keeping my secrets", qty: "All of them" },
        ],
        total: "Unpayable",
        footer: "Non-refundable. Non-transferable. Kept forever.",
        secret: "Balance due: one very long hug",
        done: "Paid in full. Never.",
      },
      {
        type: "deck",
        eyebrow: "The fine print",
        title: "Things I *never said.*",
        hint: "Swipe through",
        cards: [
          "You made this year feel lighter than it was.",
          "You never once made me feel like a burden.",
          "You remember the small stuff. I noticed.",
          "I’d pick you as my person every single time.",
        ],
      },
      {
        type: "letter",
        eyebrow: "Okay, the real thank-you",
        title: "Thank you, *properly.*",
        greeting: "{to},",
        paragraphs: [
          "I say thanks a lot. Usually for chai, sometimes for a lift. This one is for everything else.",
          "For every time you picked up, every time you made me laugh when I didn’t want to, and every time you believed me before I believed myself.",
          "I can’t pay you back. I’m going to keep trying anyway.",
        ],
        signoff: "Forever in your debt (literally), {from}",
        photo: photo("misty-chai"),
      },
      {
        type: "coupon",
        eyebrow: "A down payment",
        title: "Dinner’s *on me.*",
        hint: "Tear along the dotted line",
        offer: "One thank-you dinner, your pick",
        terms: "No splitting the bill · dessert included",
        done: "Finally, a payment.",
      },
    ],
  }),
];
