"use client";

import { animate, AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Accented } from "@/components/experiences/birthday/accented";
import { PhotoFill } from "@/components/experiences/birthday/photo-fill";
import { EASE_OUT } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { SceneShell, StudioHit, StudioPager, Tape, usePickedItem, useStory, useStudioEdit, type SceneProps } from "../scene-kit";
import type { ReelSlide, Scene, StoryPalette } from "../types";

type S<T extends Scene["type"]> = Extract<Scene, { type: T }>;

/* ───────────── Reel: a year (or anything) told in tap-through frames ─────────────
 * A strip of film, not an app screen: sprocket holes down both edges, a frame
 * number and a stamp in the corners, one solid colour per frame from the
 * story's palette. Tap the right side for the next frame, the left to go back,
 * hold anywhere to pause. Frames move on by themselves unless the visitor
 * prefers reduced motion. Watching to the last frame finishes the page. */

const HOLD_MS = 180;

/** Each frame's colours, in turn. Text is always ink, except on the ink frame. */
function frameColours(palette: StoryPalette) {
  return [
    { bg: palette.accent, fg: palette.ink },
    { bg: palette.gold, fg: palette.ink },
    { bg: palette.cream, fg: palette.ink },
    { bg: palette.pink, fg: palette.ink },
    { bg: palette.ink, fg: palette.cream },
  ];
}

export function ReelScene({ scene, done, onDone }: SceneProps<S<"reel">>) {
  const { palette, fill } = useStory();
  const studio = useStudioEdit();
  const picked = usePickedItem(["slides"]);
  const reduced = useReducedMotion();
  const count = scene.slides.length;
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);
  const holdTimer = useRef<number | null>(null);
  const finished = useRef(done);

  // Studio: the frame being edited is on screen, and nothing plays by itself.
  const index = studio ? Math.min(picked ?? 0, count - 1) : Math.min(at, count - 1);
  const slide = scene.slides[index];
  const autoplay = !studio && !reduced && count > 0;
  const seconds = Math.min(Math.max(scene.seconds ?? 5, 2), 15);
  const colours = frameColours(palette);
  const c = colours[index % colours.length];

  function finish() {
    if (finished.current) return;
    finished.current = true;
    onDone();
  }

  // The frame number lives in a ref too, so two quick taps in one render both count.
  const atRef = useRef(0);
  function go(delta: number) {
    const to = atRef.current + delta;
    if (to < 0) return;
    if (to >= count) {
      finish();
      return;
    }
    atRef.current = to;
    setAt(to);
    if (to === count - 1 && !autoplay) finish();
  }

  // A single frame (or reduced motion on the last one): reaching it is the whole watch.
  useEffect(() => {
    if (studio) return;
    if (count <= 1) finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, studio]);

  useEffect(() => () => {
    if (holdTimer.current) window.clearTimeout(holdTimer.current);
  }, []);

  function onPointerDown() {
    if (studio) return;
    holdTimer.current = window.setTimeout(() => setHeld(true), HOLD_MS);
  }

  function onPointerUp(e: PointerEvent<HTMLDivElement>) {
    if (studio) return;
    if (holdTimer.current) window.clearTimeout(holdTimer.current);
    holdTimer.current = null;
    if (held) {
      setHeld(false);
      return;
    }
    const box = e.currentTarget.getBoundingClientRect();
    go(e.clientX - box.left < box.width / 3 ? -1 : 1);
  }

  function onPointerCancel() {
    if (holdTimer.current) window.clearTimeout(holdTimer.current);
    holdTimer.current = null;
    setHeld(false);
  }

  if (!slide) {
    return (
      <SceneShell eyebrow={scene.eyebrow} title={scene.title} hint={scene.hint} doneText={scene.done} done={done} layout="stack">
        <p className="type-label opacity-60">Add a frame to play the reel.</p>
      </SceneShell>
    );
  }

  return (
    <SceneShell eyebrow={scene.eyebrow} title={scene.title} hint={scene.hint} doneText={scene.done} done={done} layout="stack">
      <div
        role="group"
        aria-roledescription="reel"
        aria-label={`Frame ${index + 1} of ${count}`}
        className="relative aspect-[9/16] h-[min(62svh,600px)] max-w-[86vw] touch-manipulation select-none overflow-hidden rounded-[1.6rem] shadow-[0_30px_60px_-30px_rgba(0,0,0,.6)]"
        style={{ backgroundColor: c.bg, color: c.fg, transition: "background-color .5s, color .5s" }}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onPointerLeave={onPointerCancel}
        onContextMenu={(e) => e.preventDefault()}
      >
        <Sprockets colour={palette.bg} />

        {/* Progress: one bar per frame. The live one fills with a CSS animation; its end moves on. */}
        <div className="absolute inset-x-7 top-4 z-20 flex gap-1" aria-hidden>
          {scene.slides.map((_, i) => (
            <span key={i} className="h-[3px] flex-1 overflow-hidden rounded-full" style={{ backgroundColor: `${c.fg}33` }}>
              <span
                key={i === index ? `live-${index}` : "still"}
                className="block h-full origin-left rounded-full"
                style={{
                  backgroundColor: c.fg,
                  transform: i < index || (i === index && !autoplay) ? "scaleX(1)" : i > index ? "scaleX(0)" : undefined,
                  animation: i === index && autoplay ? `tt-reel-fill ${seconds}s linear forwards` : undefined,
                  animationPlayState: held ? "paused" : "running",
                }}
                onAnimationEnd={i === index && autoplay ? () => go(1) : undefined}
              />
            </span>
          ))}
        </div>

        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={index}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.35, ease: EASE_OUT }}
            className="absolute inset-0 flex flex-col px-9 pb-14 pt-12 text-left"
          >
            <StudioHit field="slides" item={index} className="flex h-full flex-col">
              <Frame slide={slide} fg={c.fg} accent={index % colours.length === 4 ? palette.pink : palette.ink} fill={fill} studio={!!studio} />
            </StudioHit>
          </motion.div>
        </AnimatePresence>

        {/* Film edge marks: frame number and the stamp. */}
        <div className="type-label pointer-events-none absolute inset-x-7 bottom-4 z-20 flex justify-between text-[10px] tabular-nums opacity-70" aria-hidden>
          <span>{held ? "Paused" : `${String(index + 1).padStart(2, "0")}/${String(count).padStart(2, "0")}`}</span>
          {scene.stamp && (
            <StudioHit field="stamp" as="span">
              {fill(scene.stamp)}
            </StudioHit>
          )}
        </div>

        {/* Keyboard and screen readers get real buttons; fingers get the whole frame. */}
        {!studio && (
          <>
            <button type="button" onClick={() => go(-1)} className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-1/2 focus:z-30 focus:rounded-full focus:bg-black/60 focus:px-3 focus:py-2 focus:text-white" aria-label="Previous frame">
              Back
            </button>
            <button type="button" onClick={() => go(1)} className="sr-only focus:not-sr-only focus:absolute focus:right-3 focus:top-1/2 focus:z-30 focus:rounded-full focus:bg-black/60 focus:px-3 focus:py-2 focus:text-white" aria-label="Next frame">
              Next
            </button>
          </>
        )}
      </div>
      <StudioPager count={count} field="slides" current={index} />
    </SceneShell>
  );
}

/** Sprocket holes down both edges, cut in the page colour. */
function Sprockets({ colour }: { colour: string }) {
  const holes = {
    backgroundImage: `linear-gradient(to bottom, ${colour} 0 9px, transparent 9px 100%)`,
    backgroundSize: "100% 22px",
    backgroundRepeat: "repeat-y",
  } as const;
  return (
    <>
      <span aria-hidden className="pointer-events-none absolute bottom-3 left-2 top-3 z-10 w-[7px] rounded-[2px] opacity-90" style={holes} />
      <span aria-hidden className="pointer-events-none absolute bottom-3 right-2 top-3 z-10 w-[7px] rounded-[2px] opacity-90" style={holes} />
    </>
  );
}

function Frame({
  slide,
  fg,
  accent,
  fill,
  studio,
}: {
  slide: ReelSlide;
  fg: string;
  accent: string;
  fill: (t: string) => string;
  studio: boolean;
}) {
  const label = slide.label ? fill(slide.label) : null;
  const note = slide.note ? fill(slide.note) : null;

  const Label = label ? <p className="type-label text-[11px] opacity-75">{label}</p> : null;
  const Note = note ? <p className="type-copy mt-3 text-[12px] opacity-80">{note}</p> : null;

  switch (slide.kind) {
    case "cover":
      return (
        <div className="flex h-full flex-col justify-end">
          {Label}
          <h2 className="type-display mt-3 text-balance text-[clamp(2.6rem,12vw,4.2rem)] leading-[0.92]">
            <Accented text={fill(slide.title)} color={accent} face="sans" />
          </h2>
          {Note}
        </div>
      );
    case "stat":
      return (
        <div className="flex h-full flex-col justify-center">
          {Label}
          <CountUp text={fill(slide.title)} still={studio} />
          {Note}
        </div>
      );
    case "top": {
      const lines = (slide.lines ?? "").split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 5);
      return (
        <div className="flex h-full flex-col justify-center">
          {Label}
          <h2 className="type-heading mt-2 text-balance text-[clamp(1.5rem,6.5vw,2rem)]">
            <Accented text={fill(slide.title)} color={accent} face="sans" />
          </h2>
          <ol className="mt-5 space-y-3">
            {lines.map((line, i) => (
              <motion.li
                key={i}
                initial={studio ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 + i * 0.12, duration: 0.4, ease: EASE_OUT }}
                className="flex items-baseline gap-3 border-b pb-2"
                style={{ borderColor: `${fg}26` }}
              >
                <span className="type-label shrink-0 text-[11px] tabular-nums opacity-60">{String(i + 1).padStart(2, "0")}</span>
                <span className="type-heading text-[1.05rem] leading-snug">{fill(line)}</span>
              </motion.li>
            ))}
          </ol>
          {Note}
        </div>
      );
    }
    case "photo":
      return (
        <div className="flex h-full flex-col">
          {Label}
          <div className="relative mx-auto mt-4 w-[82%] -rotate-2 p-2 pb-8 shadow-[0_18px_30px_-18px_rgba(0,0,0,.55)]" style={{ backgroundColor: "#fbf8f3" }}>
            <Tape className="-top-3 left-1/2 -translate-x-1/2 rotate-[-4deg]" />
            <div className="aspect-[4/5] w-full overflow-hidden">
              <PhotoFill src={slide.photo} tone={slide.tone ?? "sun"} alt={fill(slide.title)} className="size-full" iconClassName="size-10" />
            </div>
          </div>
          <p className="type-hand mt-5 text-balance text-[1.55rem] leading-tight">{fill(slide.title)}</p>
          {Note}
        </div>
      );
    case "quote":
      return (
        <div className="flex h-full flex-col justify-center">
          {Label}
          <span aria-hidden className="font-serif -mb-6 mt-2 text-[6rem] leading-none" style={{ color: accent, opacity: accent === fg ? 0.3 : 0.9 }}>
            “
          </span>
          <p className="type-hand text-balance text-[clamp(1.7rem,7.5vw,2.3rem)] leading-[1.15]">{fill(slide.title)}</p>
          {Note}
        </div>
      );
  }
}

/** "1,284", "214 hrs" or "3am": numbers count up from zero, anything else shows as written. */
function CountUp({ text, still }: { text: string; still: boolean }) {
  const match = /^([\d,]+)(.*)$/.exec(text.trim());
  const target = match ? Number(match[1].replace(/,/g, "")) : NaN;
  const rest = match ? match[2] : "";
  const [n, setN] = useState(still || !Number.isFinite(target) ? target : 0);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (still || reduced || !Number.isFinite(target)) return;
    const c = animate(0, target, { duration: 1.4, ease: EASE_OUT, delay: 0.15, onUpdate: (x) => setN(Math.round(x)) });
    return () => c.stop();
  }, [target, still, reduced]);

  const shown = still || reduced ? target : n;
  return (
    <p className={cn("type-display mt-3 font-semibold tabular-nums leading-[0.9]", text.length > 7 ? "text-[clamp(2.8rem,13vw,4.4rem)]" : "text-[clamp(3.6rem,17vw,5.6rem)]")}>
      {Number.isFinite(target) ? (
        <>
          {shown.toLocaleString("en-IN")}
          <span className="text-[0.45em] font-medium">{rest}</span>
        </>
      ) : (
        text
      )}
    </p>
  );
}
