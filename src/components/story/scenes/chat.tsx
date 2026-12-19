"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { EASE_OUT } from "@/lib/motion";
import { SceneShell, StudioHit, useStory, useStudioEdit, type SceneProps } from "../scene-kit";
import type { ChatLine, Scene } from "../types";

type S<T extends Scene["type"]> = Extract<Scene, { type: T }>;

/* ───────────── Chat: a scripted conversation, one message at a time ─────────────
 * Their messages arrive after a few "typing" dots. A message with replies waits
 * for the reader to tap one; it shows as their own bubble and the chat carries
 * on. The last message (and its reply, if it has any) finishes the page. */

const replyList = (line: ChatLine) =>
  (line.replies ?? "")
    .split("\n")
    .map((r) => r.trim())
    .filter(Boolean)
    .slice(0, 3);

export function ChatScene({ scene, done, onDone }: SceneProps<S<"chat">>) {
  const { palette, fill } = useStory();
  const studio = useStudioEdit();
  const reduced = useReducedMotion();
  const lines = scene.messages;
  const all = done || !!studio;
  const [shown, setShown] = useState(all ? lines.length : 0);
  // The reply the reader picked under each message (by message index).
  const [picks, setPicks] = useState<Record<number, string>>({});
  const finished = useRef(done);
  const scroller = useRef<HTMLDivElement>(null);

  const visible = all ? lines.length : shown;
  const lastShown = lines[visible - 1];
  const waiting = !all && visible > 0 && !!lastShown && replyList(lastShown).length > 0 && picks[visible - 1] === undefined;
  const typing = !all && !waiting && visible < lines.length;

  // Next message after a beat of "typing", unless we're waiting on their reply.
  useEffect(() => {
    if (!typing) return;
    const next = lines[visible];
    const ms = reduced ? 350 : Math.min(700 + next.text.length * 18, 2000);
    const id = window.setTimeout(() => setShown(visible + 1), visible === 0 ? 500 : ms);
    return () => window.clearTimeout(id);
  }, [typing, visible, lines, reduced]);

  // Everything said (and answered): the page is done. (onDone is a new function
  // every render, so it's read from a ref rather than re-arming the timer.)
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  });
  const complete = !all && !typing && !waiting && visible >= lines.length;
  useEffect(() => {
    if (!complete || finished.current) return;
    finished.current = true;
    window.setTimeout(() => onDoneRef.current(), 500);
  }, [complete]);

  // Keep the newest message in view.
  useEffect(() => {
    const el = scroller.current;
    if (!el || studio) return;
    el.scrollTo({ top: el.scrollHeight, behavior: reduced ? "auto" : "smooth" });
  }, [visible, picks, typing, studio, reduced]);

  const initial = (fill(scene.contact).trim()[0] ?? "?").toUpperCase();

  return (
    <SceneShell eyebrow={scene.eyebrow} title={scene.title} hint={scene.hint} doneText={scene.done} done={done} layout="stack">
      <div
        className="flex h-[min(58svh,540px)] w-[min(92vw,380px)] flex-col overflow-hidden rounded-[1.6rem] text-left shadow-[0_30px_60px_-30px_rgba(0,0,0,.55)]"
        style={{ backgroundColor: palette.cream, color: palette.ink }}
      >
        {/* Header: who's texting */}
        <div className="flex items-center gap-3 px-4 py-3" style={{ backgroundColor: palette.ink, color: palette.cream }}>
          <span aria-hidden className="type-heading grid size-9 shrink-0 place-items-center rounded-full text-base" style={{ backgroundColor: palette.accent, color: palette.cream }}>
            {initial}
          </span>
          <div className="min-w-0">
            <StudioHit field="contact">
              <p className="type-heading truncate text-[15px]">{fill(scene.contact)}</p>
            </StudioHit>
            <p className="type-label text-[10px] opacity-70">{typing ? "typing…" : fill(scene.status ?? "online")}</p>
          </div>
        </div>

        {/* Messages */}
        <div ref={scroller} data-lenis-prevent className="flex flex-1 flex-col gap-2 overflow-y-auto px-3 py-4" aria-live="polite">
          {lines.slice(0, visible).map((line, i) => {
            const replies = replyList(line);
            const picked = picks[i] ?? (all && replies.length ? replies[0] : undefined);
            return (
              <div key={i} className="flex flex-col gap-2">
                <motion.div
                  initial={all ? false : { opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.3, ease: EASE_OUT }}
                  className="max-w-[82%] self-start"
                >
                  <StudioHit field="messages" item={i}>
                    <p className="rounded-[1.1rem] rounded-bl-md px-3.5 py-2.5 text-[15px] leading-snug" style={{ backgroundColor: "#fff", boxShadow: `0 1px 0 ${palette.ink}14` }}>
                      {fill(line.text)}
                    </p>
                  </StudioHit>
                </motion.div>
                {picked !== undefined && (
                  <motion.p
                    initial={all ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, ease: EASE_OUT }}
                    className="max-w-[78%] self-end rounded-[1.1rem] rounded-br-md px-3.5 py-2.5 text-[15px] leading-snug"
                    style={{ backgroundColor: palette.accent, color: palette.cream }}
                  >
                    {fill(picked)}
                  </motion.p>
                )}
              </div>
            );
          })}
          <AnimatePresence>
            {typing && (
              <motion.span
                key="typing"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex w-fit items-center gap-1 rounded-[1.1rem] rounded-bl-md px-3.5 py-3"
                style={{ backgroundColor: "#fff" }}
                role="status"
                aria-label="typing"
              >
                {[0, 1, 2].map((d) => (
                  <span
                    key={d}
                    className="tt-loop size-1.5 rounded-full"
                    style={{ backgroundColor: palette.ink, opacity: 0.45, animation: `tt-float-y 1s ease-in-out ${d * 0.15}s infinite` }}
                  />
                ))}
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        {/* Their reply chips, when the chat is waiting on them */}
        <AnimatePresence>
          {waiting && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              className="flex flex-wrap justify-end gap-2 border-t px-3 py-3"
              style={{ borderColor: `${palette.ink}14` }}
            >
              {replyList(lastShown).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setPicks((p) => ({ ...p, [visible - 1]: r }))}
                  className="min-h-10 rounded-full px-4 py-2 text-[14px] font-medium transition-transform active:scale-95"
                  style={{ boxShadow: `inset 0 0 0 1.5px ${palette.accent}`, color: palette.ink }}
                >
                  {fill(r)}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </SceneShell>
  );
}
