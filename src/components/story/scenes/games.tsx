"use client";

import { AnimatePresence, motion } from "motion/react";
import { Cake, Check, Flower2, Gem, Heart, Star, Sun, type LucideIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Accented } from "@/components/experiences/birthday/accented";
import { EASE_OUT } from "@/lib/motion";
import { PhotoFill } from "@/components/experiences/birthday/photo-fill";
import { Backdrop, Paper, SceneShell, StoryButton, StudioAlso, StudioHit, StudioPager, Tape, usePickedItem, useStory, useStudioEdit, type SceneProps } from "../scene-kit";
import { Sticker } from "../stickers";
import type { Scene } from "../types";

type S<T extends Scene["type"]> = Extract<Scene, { type: T }>;

/* ───────────── Quiz: every answer is right, every reply is cheeky ───────────── */

export function QuizScene({ scene, done, onDone }: SceneProps<S<"quiz">>) {
  const { palette, fill } = useStory();
  const studio = useStudioEdit();
  const pickedQuestion = usePickedItem(["questions", "q", "options", "reply"]);
  const [played, setIndex] = useState(done ? scene.questions.length - 1 : 0);
  const [answer, setPicked] = useState<number | null>(done ? 0 : null);
  // Studio: the question being edited, with its reply showing and no answer chosen.
  const index = studio ? Math.min(pickedQuestion ?? 0, scene.questions.length - 1) : played;
  const picked = studio ? null : answer;
  const q = scene.questions[index];
  const last = index === scene.questions.length - 1;
  // Sorting quizzes: how many answers went to each result (A → first result, B → second…).
  const results = scene.results?.filter((r) => r.title.trim()) ?? [];
  const [tally, setTally] = useState<number[]>([]);
  const pickedResult = usePickedItem(["results"]);
  const winner = results.length
    ? studio
      ? Math.min(pickedResult ?? 0, results.length - 1)
      : tally.reduce((best, n, i) => (i < results.length && n > (tally[best] ?? 0) ? i : best), 0)
    : null;
  const showResult = results.length > 0 && (studio ? true : last && picked !== null) && winner !== null;

  function pick(i: number) {
    if (picked !== null) return;
    setPicked(i);
    setTally((t) => {
      const next = [...t];
      next[i] = (next[i] ?? 0) + 1;
      return next;
    });
    if (last) onDone();
  }

  const letters = ["A", "B", "C", "D"];

  return (
    <SceneShell eyebrow={scene.eyebrow} title={scene.title} hint={scene.hint} doneText={scene.done} done={done} layout="stack">
      <AnimatePresence mode="wait">
        <motion.div
          key={index}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.35, ease: EASE_OUT }}
          className="w-[min(92vw,400px)]"
        >
          <Paper className="px-5 py-5 text-left sm:px-6 sm:py-6">
            <div className="flex items-center justify-between gap-3">
              <p className="type-label opacity-55">
                {index + 1} of {scene.questions.length}
              </p>
              <div className="flex gap-1.5" aria-hidden>
                {scene.questions.map((_, i) => (
                  <span
                    key={i}
                    className="h-1.5 rounded-full"
                    style={{
                      width: i === index ? 16 : 6,
                      backgroundColor: i <= index ? palette.accent : `${palette.ink}18`,
                    }}
                  />
                ))}
              </div>
            </div>
            <StudioHit field="q" item={index}>
              <p className="type-heading mt-3 text-[1.15rem] leading-snug sm:text-xl">{fill(q.q)}</p>
            </StudioHit>
            <StudioHit field="options" item={index} className="mt-4">
              <div className="grid gap-2">
                {q.options.map((opt, i) => {
                  const chosen = picked === i;
                  const faded = picked !== null && !chosen;
                  return (
                    <motion.button
                      key={i}
                      type="button"
                      onClick={() => pick(i)}
                      whileTap={picked === null ? { scale: 0.98 } : undefined}
                      className="flex w-full items-center gap-3 rounded-[1.15rem] px-3 py-3 text-left transition-colors"
                      style={{
                        backgroundColor: chosen ? `${palette.accent}1f` : "#fff",
                        boxShadow: chosen ? `inset 0 0 0 2px ${palette.accent}` : `inset 0 0 0 1px ${palette.ink}12`,
                        color: palette.ink,
                        opacity: faded ? 0.42 : 1,
                      }}
                    >
                      <span
                        className="grid size-8 shrink-0 place-items-center rounded-full text-[12px] font-semibold"
                        style={{
                          backgroundColor: chosen ? palette.accent : `${palette.ink}0d`,
                          color: chosen ? palette.cream : palette.ink,
                        }}
                      >
                        {chosen ? <Check className="size-4" strokeWidth={2.6} /> : letters[i]}
                      </span>
                      <span className="text-[15px] font-medium leading-snug">{fill(opt)}</span>
                    </motion.button>
                  );
                })}
              </div>
            </StudioHit>
            {(picked !== null || studio) && (
              <StudioHit field="reply" item={index} className="mt-4">
                <motion.p
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="type-hand rounded-2xl px-4 py-3 text-lg leading-snug"
                  style={{ backgroundColor: `${palette.pink}99`, color: palette.accent }}
                >
                  {fill(q.reply)}
                </motion.p>
              </StudioHit>
            )}
            {showResult && winner !== null && (
              <StudioHit field="results" item={winner} className="mt-4">
                <motion.div
                  initial={studio ? false : { opacity: 0, y: 10, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: studio ? 0 : 0.5, duration: 0.5, ease: EASE_OUT }}
                  className="rounded-2xl px-4 py-4 text-center"
                  style={{ backgroundColor: palette.ink, color: palette.cream }}
                >
                  <p className="type-label text-[10px] opacity-70">{studio && results.length > 1 ? `Result ${winner + 1} of ${results.length}` : "Your result"}</p>
                  <p className="type-display mt-1 text-[1.7rem] font-semibold leading-tight" style={{ color: palette.gold }}>
                    {fill(results[winner].title)}
                  </p>
                  <p className="mt-1.5 text-[14px] leading-snug opacity-85">{fill(results[winner].text)}</p>
                </motion.div>
              </StudioHit>
            )}
            {picked !== null && !last && (
              <button
                type="button"
                onClick={() => {
                  setIndex(index + 1);
                  setPicked(null);
                }}
                className="mt-4 flex h-11 w-full items-center justify-center rounded-full text-[13px] font-semibold uppercase tracking-[0.14em] transition-transform active:scale-[0.98]"
                style={{ backgroundColor: palette.ink, color: palette.cream }}
              >
                Next question
              </button>
            )}
          </Paper>
        </motion.div>
      </AnimatePresence>
      <StudioPager count={scene.questions.length} field="questions" current={index} />
    </SceneShell>
  );
}

/* ───────────── Memory match ───────────── */

const ICONS: Record<S<"match">["symbols"][number], LucideIcon> = {
  heart: Heart,
  star: Star,
  cake: Cake,
  sun: Sun,
  ring: Gem,
  flower: Flower2,
};

export function MatchScene({ scene, done, onDone }: SceneProps<S<"match">>) {
  const { palette } = useStory();
  const board = useRef<HTMLDivElement>(null);
  // A fixed shuffle, so the board is the same for everyone.
  const cards = useMemo(() => {
    const pairs = scene.symbols.flatMap((s) => [s, s]);
    return pairs.map((s, i) => ({ s, k: (i * 7 + 3) % pairs.length })).sort((a, b) => a.k - b.k).map((c) => c.s);
  }, [scene.symbols]);
  const [matched, setMatched] = useState<boolean[]>(() => cards.map(() => done));
  const [open, setOpen] = useState<number[]>([]);

  function flip(i: number) {
    if (matched[i] || open.includes(i) || open.length === 2) return;
    const next = [...open, i];
    setOpen(next);
    if (next.length === 2) {
      const [a, b] = next;
      if (cards[a] === cards[b]) {
        const m = matched.map((v, j) => v || j === a || j === b);
        setTimeout(() => {
          setMatched(m);
          setOpen([]);
          if (m.every(Boolean)) {
            onDone();
          }
        }, 350);
      } else setTimeout(() => setOpen([]), 800);
    }
  }

  return (
    <SceneShell eyebrow={scene.eyebrow} title={scene.title} hint={scene.hint} doneText={scene.done} done={done}>
      <StudioHit field="symbols">
      <div ref={board} className="grid grid-cols-3 gap-3 [perspective:800px]">
        {cards.map((s, i) => {
          const Icon = ICONS[s];
          const up = matched[i] || open.includes(i);
          return (
            <motion.button
              key={i}
              type="button"
              onClick={() => flip(i)}
              className="relative size-[min(26vw,96px)] rounded-2xl"
              style={{ transformStyle: "preserve-3d" }}
              animate={{ rotateY: up ? 180 : 0, scale: matched[i] ? 0.94 : 1 }}
              transition={{ duration: 0.45, ease: EASE_OUT }}
              aria-label={up ? s : "Hidden card"}
            >
              <span
                className="absolute inset-0 grid place-items-center rounded-2xl [backface-visibility:hidden]"
                style={{ backgroundColor: palette.accent, color: palette.cream }}
              >
                ✦
              </span>
              <span
                className="absolute inset-0 grid place-items-center rounded-2xl [backface-visibility:hidden] [transform:rotateY(180deg)]"
                style={{ backgroundColor: palette.cream, color: palette.accent }}
              >
                <Icon className="size-9" strokeWidth={1.8} />
              </span>
            </motion.button>
          );
        })}
      </div>
      </StudioHit>
    </SceneShell>
  );
}

/* ───────────── Connect the stars into a heart ───────────── */

const HEART_STARS: [number, number][] = [
  [150, 250], [92, 196], [58, 138], [70, 82], [116, 62], [150, 98], [184, 62], [230, 82], [242, 138], [208, 196],
];

export function StarsScene({ scene, done, onDone }: SceneProps<S<"stars">>) {
  const { palette, fill } = useStory();
  const studio = useStudioEdit();
  const [count, setCount] = useState(done ? HEART_STARS.length : 0);
  const sky = useRef<HTMLDivElement>(null);
  const complete = count >= HEART_STARS.length;

  function tap(i: number) {
    if (i !== count) return;
    const n = count + 1;
    setCount(n);
    if (n === HEART_STARS.length) {
      onDone();
    }
  }

  const points = HEART_STARS.slice(0, count);
  const path = points.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ") + (complete ? " Z" : "");

  return (
    <div style={{ color: "#f4ecff" }}>
      <Backdrop color="radial-gradient(circle at 50% 30%, #2a1f4d, #0d0a1a 70%)">
        {Array.from({ length: 40 }).map((_, i) => (
          <span
            key={i}
            className="absolute size-0.5 rounded-full bg-white"
            style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 100}%`, opacity: 0.3 + ((i * 7) % 5) / 10 }}
          />
        ))}
      </Backdrop>
      <SceneShell eyebrow={scene.eyebrow} title={complete && !studio ? scene.reveal : scene.title} hint={scene.hint} doneText={scene.done} done={done} tone="dark">
        <div ref={sky} className="relative w-[min(86vw,300px)]">
          <svg viewBox="0 0 300 300" className="h-auto w-full overflow-visible">
            <motion.path
              d={path}
              fill={complete ? palette.accent : "none"}
              fillOpacity={complete ? 0.35 : 0}
              stroke={palette.gold}
              strokeWidth={2}
              strokeLinejoin="round"
              transition={{ duration: 0.6 }}
            />
            {HEART_STARS.map(([x, y], i) => {
              const lit = i < count;
              const next = i === count;
              return (
                <g key={i} onClick={() => tap(i)} className={next ? "cursor-pointer" : ""} role={next ? "button" : undefined} aria-label={next ? `Star ${i + 1}` : undefined}>
                  <circle cx={x} cy={y} r={22} fill="transparent" />
                  {next && (
                    <motion.circle cx={x} cy={y} r={14} fill="none" stroke={palette.gold} strokeWidth={1.5} animate={{ r: [10, 18, 10], opacity: [0.8, 0, 0.8] }} transition={{ duration: 1.4, repeat: Infinity }} />
                  )}
                  <path
                    d="M0 -1 C0.1 -0.3 0.3 -0.1 1 0 C0.3 0.1 0.1 0.3 0 1 C-0.1 0.3 -0.3 0.1 -1 0 C-0.3 -0.1 -0.1 -0.3 0 -1Z"
                    transform={`translate(${x} ${y}) scale(${lit ? 9 : 6})`}
                    fill={lit ? palette.gold : "#ffffff"}
                    opacity={lit || next ? 1 : 0.55}
                  />
                </g>
              );
            })}
          </svg>
        </div>
        <StudioAlso label="Headline once the heart is drawn" field="reveal">
          <p className="type-display text-balance text-3xl">
            <Accented text={fill(scene.reveal)} color={palette.pink} face="sans" />
          </p>
        </StudioAlso>
      </SceneShell>
    </div>
  );
}

/* ───────────── "Will you…?": the No button runs away ───────────── */

export function QuestionScene({ scene, done, onDone }: SceneProps<S<"question">>) {
  const { palette, fill, celebrate } = useStory();
  const studio = useStudioEdit();
  const [dodges, setDodges] = useState(0);
  // Starts beside "Yes" (offset from its place in the row), then runs off when they reach for it.
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const yes = useRef<HTMLButtonElement>(null);

  function dodge() {
    const n = dodges + 1;
    setDodges(n);
    const angle = n * 2.4;
    setPos({ x: Math.round(Math.cos(angle) * 90 - 50), y: Math.round(Math.sin(angle) * 60) });
  }

  const noLabels = [scene.no, "Are you sure?", "Really sure?", "Think again", "Okay, try Yes", "Yes is right there"];

  if (studio) {
    return (
      <SceneShell eyebrow={scene.eyebrow} title={scene.title} hint={scene.hint} doneText={scene.done} done={done}>
        <StudioHit field="question">
          <p className="max-w-sm text-2xl font-medium leading-snug">{fill(scene.question)}</p>
        </StudioHit>
        <div className="mt-10 flex items-center justify-center gap-4">
          <StudioHit field="yes">
            <span className="flex h-14 items-center rounded-full px-10 text-lg font-semibold" style={{ backgroundColor: palette.accent, color: palette.cream }}>
              {fill(scene.yes)}
            </span>
          </StudioHit>
          <StudioHit field="no">
            <span className="flex h-11 items-center rounded-full border px-5 text-sm" style={{ borderColor: `${palette.fg}40` }}>
              {fill(scene.no)}
            </span>
          </StudioHit>
        </div>
        <StudioAlso label="After they say yes" field="after">
          <p className="type-display text-[1.7rem] font-semibold leading-tight" style={{ color: palette.accent }}>
            {fill(scene.after)}
          </p>
        </StudioAlso>
      </SceneShell>
    );
  }

  return (
    <SceneShell eyebrow={scene.eyebrow} title={scene.title} hint={scene.hint} doneText={scene.done} done={done}>
      {done ? (
        <motion.p initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="type-display text-[1.8rem] font-semibold leading-tight" style={{ color: palette.accent }}>
          {fill(scene.after)}
        </motion.p>
      ) : (
        <>
          <p className="max-w-sm text-2xl font-medium leading-snug">{fill(scene.question)}</p>
          <div className="relative mt-12 flex h-40 w-full max-w-sm items-center justify-center gap-4">
            <motion.button
              ref={yes}
              type="button"
              onClick={() => {
                onDone();
                celebrate(yes.current);
              }}
              animate={{ scale: 1 + Math.min(dodges, 6) * 0.12 }}
              className="z-10 h-14 rounded-full px-10 text-lg font-semibold"
              style={{ backgroundColor: palette.accent, color: palette.cream }}
            >
              {fill(scene.yes)}
            </motion.button>
            <motion.button
              type="button"
              onPointerEnter={(e) => e.pointerType === "mouse" && dodge()}
              onPointerDown={dodge}
              onClick={(e) => e.preventDefault()}
              animate={{ x: pos.x, y: pos.y }}
              transition={{ type: "spring", stiffness: 500, damping: 25 }}
              className="relative z-20 h-11 shrink-0 whitespace-nowrap rounded-full border px-5 text-sm font-medium shadow-sm"
              style={{ backgroundColor: palette.cream, color: palette.ink, borderColor: `${palette.fg}30` }}
            >
              {noLabels[Math.min(dodges, noLabels.length - 1)]}
            </motion.button>
          </div>
        </>
      )}
    </SceneShell>
  );
}

/* ───────────── Ring box ───────────── */

export function RingboxScene({ scene, done, onDone }: SceneProps<S<"ringbox">>) {
  const { palette, fill, celebrate } = useStory();
  const box = useRef<HTMLButtonElement>(null);

  return (
    <SceneShell eyebrow={scene.eyebrow} title={scene.title} hint={scene.hint} doneText={scene.done} done={done}>
      <motion.button
        ref={box}
        type="button"
        onClick={() => {
          if (done) return;
          onDone();
          setTimeout(() => celebrate(box.current), 500);
        }}
        className="relative h-[200px] w-[200px] [perspective:700px]"
        aria-label="Open the box"
        animate={done ? {} : { y: [0, -6, 0] }}
        transition={{ duration: 1.6, repeat: done ? 0 : Infinity }}
      >
        {/* Base */}
        <div className="absolute inset-x-6 bottom-6 h-24 rounded-2xl" style={{ backgroundColor: palette.accent, boxShadow: "inset 0 -10px 0 rgba(27,18,21,.18)" }}>
          <div className="absolute inset-x-5 top-3 h-12 rounded-xl" style={{ backgroundColor: palette.fg, opacity: 0.85 }} />
          {/* Ring */}
          <motion.div
            className="absolute left-1/2 top-0 -translate-x-1/2"
            initial={false}
            animate={done ? { y: -46, opacity: 1 } : { y: 6, opacity: 0 }}
            transition={{ delay: 0.3, type: "spring", bounce: 0.5 }}
          >
            <svg width="70" height="70" viewBox="0 0 70 70" aria-hidden>
              <circle cx="35" cy="44" r="18" fill="none" stroke={palette.gold} strokeWidth="6" />
              <path d="M35 8 l10 10 -10 10 -10 -10z" fill="#e8f6ff" stroke="#9bd7ff" strokeWidth="2" />
              <motion.path d="M54 10 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#fff" animate={{ scale: [0.6, 1.2, 0.6] }} transition={{ duration: 1.2, repeat: Infinity }} />
            </svg>
          </motion.div>
        </div>
        {/* Lid */}
        <motion.div
          className="absolute inset-x-5 top-[54px] h-14 origin-bottom rounded-2xl"
          style={{ backgroundColor: palette.accent, transformStyle: "preserve-3d", boxShadow: "inset 0 -8px 0 rgba(255,255,255,.12)" }}
          animate={done ? { rotateX: 110, y: -10 } : { rotateX: 0 }}
          transition={{ duration: 0.7, ease: EASE_OUT }}
        />
      </motion.button>
      {done && (
        <StudioHit field="question" className="mt-6">
          <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }} className="type-display text-[1.7rem] font-semibold leading-tight" style={{ color: palette.accent }}>
            {fill(scene.question)}
          </motion.p>
        </StudioHit>
      )}
    </SceneShell>
  );
}

/* ───────────── Bouquet: add flowers to the vase ───────────── */

function flowerSpots(n: number): [number, number, number][] {
  const count = Math.max(0, Math.round(n));
  return Array.from({ length: count }, (_, i) => {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const angle = (t - 0.5) * Math.min(84, 28 + count * 4);
    const reach = 54 + (i % 2) * 14 + Math.min(count, 10) * 1.6;
    const x = 120 + Math.sin((angle * Math.PI) / 180) * reach;
    const y = 126 - Math.cos((angle * Math.PI) / 180) * (reach * 0.82) + (i % 3) * 3;
    return [x, y, angle];
  });
}

export function BouquetScene({ scene, done, onDone }: SceneProps<S<"bouquet">>) {
  const { palette, fill } = useStory();
  const total = Math.max(0, Math.round(scene.flowers));
  const spots = useMemo(() => flowerSpots(total), [total]);
  const [count, setCount] = useState(done ? total : 0);
  const vase = useRef<HTMLDivElement>(null);
  const colors = [palette.accent, palette.pink, palette.gold, palette.cream];

  useEffect(() => {
    setCount(done ? total : (n) => Math.min(n, total));
  }, [total, done]);

  function add() {
    const n = count + 1;
    setCount(n);
    if (n >= total) {
      onDone();
    }
  }

  return (
    <SceneShell eyebrow={scene.eyebrow} title={scene.title} hint={scene.hint} doneText={scene.done} done={done}>
      <div ref={vase} className="relative w-[240px]">
        <StudioHit field="flowers">
        <svg viewBox="0 0 240 280" className="h-auto w-full overflow-visible" aria-hidden>
          {spots.slice(0, count).map(([x, y, r], i) => (
            <motion.g key={i} initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", bounce: 0.5 }} style={{ originX: `${x}px`, originY: `${y}px` }}>
              <path d={`M${x} ${y + 6} Q ${x + r * 0.3} ${y + 70}, 120 190`} stroke="#3f7a4a" strokeWidth={3} fill="none" />
              {Array.from({ length: 6 }).map((_, p) => (
                <ellipse key={p} cx={x} cy={y - 12} rx={7} ry={13} fill={colors[i % colors.length]} transform={`rotate(${p * 60 + r} ${x} ${y})`} />
              ))}
              <circle cx={x} cy={y} r={7} fill={i % 2 ? palette.gold : palette.fg} />
            </motion.g>
          ))}
          <path d="M80 180 h80 l-10 90 h-60z" fill={palette.cream} stroke={palette.fg} strokeOpacity={0.2} strokeWidth={2} />
          <path d="M84 206 h72" stroke={palette.accent} strokeWidth={4} opacity={0.6} />
        </svg>
        </StudioHit>
        {done && (
          <motion.div initial={{ opacity: 0, rotate: 0, y: 10 }} animate={{ opacity: 1, rotate: -6, y: 0 }} className="absolute -right-10 bottom-10">
            <StudioHit field="card">
              <Paper className="px-3 py-2">
                <p className="type-hand text-lg leading-tight" style={{ color: palette.accent }}>
                  {fill(scene.card)}
                </p>
              </Paper>
            </StudioHit>
          </motion.div>
        )}
      </div>
      {count < total && (
        <div className="mt-4 flex flex-col items-center gap-2">
          <StoryButton onClick={add}>Add a flower</StoryButton>
          <span className="type-label opacity-60 tabular-nums">
            {count} / {total}
          </span>
        </div>
      )}
    </SceneShell>
  );
}

/* ───────────── Winner: a polaroid of them, tap to cover it in hearts ───────────── */

const HEARTS = 3;
const HEART_SPOTS = [
  { left: "12%", top: "14%", rotate: -16, size: 28 },
  { left: "68%", top: "20%", rotate: 12, size: 22 },
  { left: "48%", top: "66%", rotate: -8, size: 32 },
] as const;

export function AwardScene({ scene, done, onDone }: SceneProps<S<"award">>) {
  const { palette, fill, celebrate, to } = useStory();
  const studio = useStudioEdit();
  const card = useRef<HTMLButtonElement>(null);
  const [taps, setTaps] = useState(done ? HEARTS : 0);
  const shown = studio ? HEARTS : taps;

  function tap() {
    if (taps >= HEARTS) return;
    const n = taps + 1;
    setTaps(n);
    if (n === HEARTS) {
      celebrate(card.current);
      onDone();
    }
  }

  return (
    <SceneShell layout="stack" eyebrow={scene.eyebrow} title={scene.title} hint={scene.hint} doneText={scene.done} done={done}>
      <StudioHit field="photo" className="relative">
        <motion.button
          ref={card}
          type="button"
          onClick={tap}
          aria-label={shown < HEARTS ? "Tap the photo" : fill("{to}")}
          initial={{ rotate: 8, scale: 0.86, opacity: 0 }}
          animate={{ rotate: -2.5, scale: 1, opacity: 1 }}
          whileTap={{ scale: 0.97, rotate: 0 }}
          transition={{ type: "spring", bounce: 0.42 }}
          className="relative w-[min(68vw,260px)] bg-white p-3 pb-[4.25rem] text-left shadow-[0_28px_48px_-24px_rgba(27,18,21,.5)] outline-none"
        >
          <Tape className="-top-3 left-1/2 w-16 -translate-x-1/2 rotate-2" />
          <div className="relative aspect-[4/5] overflow-hidden">
            <PhotoFill src={scene.photo} tone="rose" alt={to} iconClassName="size-12" className="size-full" />
            {HEART_SPOTS.map((spot, i) =>
              i < shown ? (
                <motion.span
                  key={i}
                  className="absolute"
                  style={{ left: spot.left, top: spot.top }}
                  initial={{ scale: 0, rotate: 0, opacity: 0 }}
                  animate={{ scale: 1, rotate: spot.rotate, opacity: 1 }}
                  transition={{ type: "spring", bounce: 0.55 }}
                >
                  <Heart className="fill-current drop-shadow-[0_4px_8px_rgba(27,18,21,.25)]" style={{ color: palette.accent, width: spot.size, height: spot.size }} />
                </motion.span>
              ) : null,
            )}
          </div>
          <StudioHit field="engraving" as="span" className="absolute inset-x-3 bottom-3">
            <span className="type-display block text-center text-[0.95rem] font-semibold leading-snug" style={{ color: palette.ink }}>
              {fill(scene.engraving)}
            </span>
          </StudioHit>
        </motion.button>
        <div className="pointer-events-none absolute -right-5 -top-6 size-16 rotate-12">
          <Sticker id="crown" className="size-16" />
        </div>
      </StudioHit>
    </SceneShell>
  );
}

/* ───────────── Map: tap each pin along the way ───────────── */

export function MapScene({ scene, done, onDone }: SceneProps<S<"map">>) {
  const { palette, fill } = useStory();
  const studio = useStudioEdit();
  const pickedPin = usePickedItem(["pins", "place", "when", "memory"]);
  const n = scene.pins.length;
  const [visited, setVisited] = useState(done ? n : 0);
  const [opened, setActive] = useState<number | null>(done ? n - 1 : null);
  // Studio: the place being edited is the one open.
  const active = studio ? Math.min(pickedPin ?? 0, n - 1) : opened;

  const spots = scene.pins.map((_, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1);
    return { x: 40 + t * 240, y: 150 + Math.sin(t * Math.PI * 2.2) * 70 };
  });
  const d = spots.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ");

  function visit(i: number) {
    if (i > visited) return;
    setActive(i);
    if (i === visited) {
      const v = visited + 1;
      setVisited(v);
      if (v === n) onDone();
    }
  }

  const pin = active !== null ? scene.pins[active] : null;
  return (
    <SceneShell eyebrow={scene.eyebrow} title={scene.title} hint={scene.hint} doneText={scene.done} done={done}>
      <div className="relative w-[min(92vw,340px)]">
        <svg viewBox="0 0 320 300" className="h-auto w-full overflow-visible rounded-[1.4rem]" style={{ backgroundColor: palette.cream }}>
          <path d={d} fill="none" stroke={palette.fg} strokeOpacity={0.25} strokeWidth={3} strokeDasharray="2 9" strokeLinecap="round" />
          {spots.map((p, i) => {
            const seen = i < visited;
            const next = i === visited;
            return (
              <g
                key={i}
                onClick={() => visit(i)}
                className={seen || next || studio ? "cursor-pointer" : ""}
                role="button"
                aria-label={seen || next ? scene.pins[i].place : "Locked"}
                data-studio-field={studio ? "pins" : undefined}
                data-studio-item={studio ? i : undefined}
              >
                <circle cx={p.x} cy={p.y} r={22} fill="transparent" />
                {next && <motion.circle cx={p.x} cy={p.y} r={16} fill={palette.accent} opacity={0.25} animate={{ r: [10, 20, 10] }} transition={{ duration: 1.4, repeat: Infinity }} />}
                <path
                  d={`M${p.x} ${p.y + 2} c-10 -12 -12 -18 -12 -22 a12 12 0 0 1 24 0 c0 4 -2 10 -12 22z`}
                  fill={seen ? palette.accent : next ? palette.gold : `${palette.fg}30`}
                />
                <circle cx={p.x} cy={p.y - 20} r={4} fill={palette.cream} />
              </g>
            );
          })}
        </svg>
        <AnimatePresence mode="wait">
          {pin && (
            <motion.div key={active} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4">
              <Paper className="px-5 py-4 text-left">
                <p className="type-label flex flex-wrap gap-1 text-[10px] opacity-60">
                  <StudioHit as="span" field="when" item={active ?? undefined}>{fill(pin.when)}</StudioHit>
                  <span>·</span>
                  <StudioHit as="span" field="place" item={active ?? undefined}>{fill(pin.place)}</StudioHit>
                </p>
                <StudioHit field="memory" item={active ?? undefined} className="mt-1.5">
                  <p className="text-[1.05rem] leading-snug">{fill(pin.memory)}</p>
                </StudioHit>
              </Paper>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </SceneShell>
  );
}
