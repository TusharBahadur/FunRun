"use client";

import { ArrowLeft, ChevronDown, Cloud, CircleHelp, Eye, LayoutGrid, Loader2, Redo2, RotateCcw, Undo2, UserRound, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { canGoBackInApp } from "@/lib/nav-history";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { StudioFrameMessage } from "@/app/studio/frame/page";
import type { SceneType, Story } from "@/components/story/types";
import type { Template } from "@/lib/templates";
import { bindStoryNames, storyWithNames, type GiftNames } from "@/lib/gift-names";
import { useUser } from "@/lib/supabase/browser";
import { useProfile } from "@/lib/supabase/profile";
import { giftPricing } from "@/config/site";
import { formatDay, isFuture } from "@/lib/gift-links";
import { getSupabase } from "@/lib/supabase/browser";
import { SignInOptions } from "@/components/auth/sign-in-options";
import { Sheet } from "@/components/ui/sheet";
import { cn, formatInr } from "@/lib/utils";
import { AddSection } from "./add-section";
import { Canvas, type DeviceMode } from "./canvas";
import { ChangeDesign } from "./change-design";
import { Checkout, hasPendingPublish } from "./checkout";
import { freshDraft, useDraft, type Draft } from "./draft-store";
import { trackTemplateEvent } from "@/lib/meta-events";
import { copyDeviceDraftsToAccount, deleteDraft, getDraft, listDrafts, newDraftId, saveOnDevice, saveToAccount, type DraftSummary } from "@/lib/drafts";
import { SaveStatus, type SaveState } from "./save-status";
import { ImageCropProvider } from "./image-crop";
import { Inspector, type Selection } from "./inspector";
import { isLook, LOOK } from "./look";
import { LeftPanel } from "./layers";
import { MobileEditor, PageSwitcher } from "./mobile-editor";
import { MobilePreview } from "./mobile-preview";
import { NamesDialog } from "./names-dialog";
import { deleteSelected, insertScene, updateScene } from "./ops";
import { sceneSchemas } from "./schema";
import { gaEvent } from "@/components/analytics/google-analytics";
import { HelpBubble } from "@/components/help/help-bubble";
import { QuickFill } from "./quick-fill";
import { StudioTour, tourSeen, type TourStep } from "./tour";

export type StudioTemplate = { slug: string; name: string; pricePaise: number; story: Story };

/** The workspace: layers on the left, live artboards in the middle, inspector on the right. */
export function Studio({
  template,
  designs,
  seedNames,
  askNames = false,
  editSlug,
  draftId,
  quick = false,
}: {
  template: StudioTemplate;
  designs: Template[];
  /** Demo To / From from the catalog recipe, so leftover names in copy can be retokenized. */
  seedNames: GiftNames;
  askNames?: boolean;
  /** Set when a live gift is opened again to change it. */
  editSlug?: string;
  /** Set when a saved draft is opened (?draft=…). */
  draftId?: string;
  /** Start with the short guided flow (?quick=1): names, photos, song, letter. */
  quick?: boolean;
}) {
  const initial = useMemo(() => {
    const d = freshDraft(template.slug, `${template.name} for ${template.story.recipient}`, template.story);
    // Changes to a live gift are kept apart from any new draft of the same template.
    return editSlug ? { ...d, id: `edit-${editSlug}` } : d;
  }, [template, editSlug]);
  const { draft, edit, undo, redo, reset, canUndo, canRedo, edits, realEdits } = useDraft(initial);

  const save = useCallback(
    (next: Draft, tag?: string) => {
      if (tag === "names" || tag === "quick-names" || tag === "names-to" || tag === "names-from") {
        next = {
          ...next,
          story: storyWithNames(
            draft.story,
            { recipient: next.story.recipient, sender: next.story.sender },
            seedNames,
          ),
        };
      }
      edit(next, tag);
    },
    [draft.story, edit, seedNames],
  );

  // Old drafts still have demo names written into lines. Turn those into {to} / {from}.
  useEffect(() => {
    const bound = bindStoryNames(draft.story, seedNames);
    if (JSON.stringify(bound.scenes) === JSON.stringify(draft.story.scenes)) return;
    edit({ ...draft, story: { ...draft.story, scenes: bound.scenes } }, "bind-names");
    // Only when the people change: copy is retokenized, then fill() picks up the new names.
  }, [draft.story.recipient, draft.story.sender, seedNames, edit, draft]);
  const [sel, setSel] = useState<Selection>({ scene: LOOK, item: null });
  const [device, setDevice] = useState<DeviceMode>("phone");
  const [run, setRun] = useState(0);
  const [adding, setAdding] = useState(false);
  const [checkout, setCheckout] = useState(false);
  const [preview, setPreview] = useState(false);
  // The preview frame loads quietly once the studio is up, so opening it is instant.
  const [previewWarm, setPreviewWarm] = useState(false);
  // The `run` the preview frame last put on screen.
  const [previewShown, setPreviewShown] = useState(-1);
  const [names, setNames] = useState<"first" | "edit" | null>(null);
  // The first-time names question has been put to them (the tour waits for it).
  const [askedNames, setAskedNames] = useState(false);
  const [designsOpen, setDesignsOpen] = useState(false);
  const router = useRouter();
  // Signed-in senders get their saved sign-off in the "From" line of new gifts.
  const user = useUser();
  const { profile } = useProfile(user);
  /* ───────────── Drafts ───────────── */
  // The draft this gift is saved as: none until the first real change.
  const savedId = useRef<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>(null);
  const [draftLoading, setDraftLoading] = useState(!!draftId);

  // Opening a draft: the device's copy, or the account's if it's newer.
  // Used for ?draft=… on arrival and for "Continue" in the names dialog.
  // Callers put the loading veil up; this always takes it down again.
  const opening = useRef<string | null>(null);
  const openDraft = useCallback(
    (id: string, signedIn: boolean) => {
      if (opening.current === id) return;
      opening.current = id;
      savedId.current = id;
      let settled = false;
      const finish = () => {
        settled = true;
        opening.current = null;
        setDraftLoading(false);
      };
      // Never leave them staring at a spinner: after 10 s, keep editing what's on screen.
      const guard = window.setTimeout(() => !settled && finish(), 10_000);
      getDraft(id, signedIn)
        .then((found) => {
          if (settled) return;
          if (found) {
            // The editor keeps its own id (checkout remembers choices by it); the draft's is in savedId.
            reset({ ...found, id: initial.id });
            setSaveState(signedIn ? "account" : "device");
          } else {
            // Gone (sent, deleted, or made on another device): start fresh.
            savedId.current = null;
            window.history.replaceState(window.history.state, "", window.location.pathname);
            setNames("first");
          }
        })
        .catch(() => {})
        .finally(() => {
          window.clearTimeout(guard);
          if (!settled) finish();
        });
    },
    [reset, initial.id],
  );

  useEffect(() => {
    if (!draftId || draftId === savedId.current) return;
    // Still checking who's signed in: open the device's copy if that takes too long.
    if (user === undefined) {
      const t = window.setTimeout(() => openDraft(draftId, false), 6000);
      return () => window.clearTimeout(t);
    }
    openDraft(draftId, !!user);
  }, [draftId, user, openDraft]);

  // Save a second after each change. The first real change creates the draft.
  // `retry` re-runs it after a failed save.
  const [retry, setRetry] = useState(0);
  const cloudQueue = useRef<Promise<unknown>>(Promise.resolve());
  const saveSeq = useRef(0);
  useEffect(() => {
    if (editSlug || draftLoading || user === undefined) return;
    if (realEdits === 0 && !(savedId.current && edits > 0)) return;
    setSaveState("saving");
    const seq = ++saveSeq.current;
    const t = window.setTimeout(async () => {
      const isNew = !savedId.current;
      if (!savedId.current) savedId.current = newDraftId();
      const copy = { ...draft, id: savedId.current };
      const onDevice = await saveOnDevice(copy);
      // The address names the draft only once it's really saved, so a reload always finds it.
      if (isNew) {
        // Started making a gift from this template: Meta AddToCart, once per draft.
        void trackTemplateEvent("AddToCart", template, `cart_${copy.id}`);
        const url = new URL(window.location.href);
        url.searchParams.set("draft", copy.id);
        window.history.replaceState(window.history.state, "", url.pathname + url.search);
      }
      if (!user) {
        if (seq === saveSeq.current) setSaveState(onDevice ? "device" : "failed");
        return;
      }
      // One account save at a time, so an older one never lands after a newer one.
      cloudQueue.current = cloudQueue.current.then(() =>
        saveToAccount(copy, user.id).then(
          () => seq === saveSeq.current && setSaveState("account"),
          () => seq === saveSeq.current && setSaveState(onDevice ? "device" : "failed"),
        ),
      );
    }, 1000);
    return () => window.clearTimeout(t);
  }, [draft, edits, realEdits, editSlug, draftLoading, user, retry, template]);

  // Just signed in: this device's drafts go into their account too.
  const copied = useRef(false);
  useEffect(() => {
    if (!user || copied.current) return;
    copied.current = true;
    void copyDeviceDraftsToAccount(user.id);
    // Signed in mid-gift (email code, no page reload): save this one to the account now.
    if (savedId.current) setRetry((n) => n + 1);
  }, [user]);

  // Not signed in: once, a while after they start, offer to keep it safe in an account.
  const [nudge, setNudge] = useState(false);
  useEffect(() => {
    if (user !== null || saveState !== "device" || nudgeSeen()) return;
    const t = window.setTimeout(() => {
      setNudge(true);
      markNudgeSeen();
    }, 120_000);
    return () => window.clearTimeout(t);
  }, [user, saveState]);

  // Sign in from the studio (save status, nudge): stays on the page; closes once signed in.
  const [signInOpen, setSignInOpen] = useState(false);
  useEffect(() => {
    if (!user || !signInOpen) return;
    const t = window.setTimeout(() => setSignInOpen(false), 0);
    return () => window.clearTimeout(t);
  }, [user, signInOpen]);

  // A new gift from a template they already have a draft of: offer to carry on with it.
  const [resume, setResume] = useState<DraftSummary | null>(null);

  // Editing a live gift: load it from the account, then work on it like any draft.
  const [editState, setEditState] = useState<"loading" | "ready" | "missing" | null>(editSlug ? "loading" : null);
  useEffect(() => {
    if (!editSlug || user === undefined) return;
    if (user === null) {
      const id = window.setTimeout(() => setEditState("missing"), 0);
      return () => window.clearTimeout(id);
    }
    let alive = true;
    getSupabase()
      .from("gifts")
      .select("slug, name, story, unlock_at, edit_until, has_password, created_at, updated_at")
      .eq("slug", editSlug)
      .maybeSingle()
      .then(({ data }) => {
        if (!alive) return;
        if (!data?.story) return setEditState("missing");
        const live = {
          link: data.slug as string,
          slug: data.slug as string,
          unlockAt: data.unlock_at as string,
          editUntil: (data.edit_until as string | null) ?? undefined,
          hasPassword: !!data.has_password,
          publishedAt: data.created_at as string,
          paid: false as const,
        };
        reset({ ...initial, name: data.name as string, story: data.story as Story, live, updatedAt: new Date().toISOString() });
        setEditState("ready");
      });
    return () => {
      alive = false;
    };
  }, [editSlug, user, initial, reset]);
  const canSave = !!editSlug && isFuture(draft.live?.editUntil);
  const wide = useMinLg();
  const [tour, setTour] = useState(false);
  // The guided flow covers the editor until they finish it or open the full editor.
  const [quickOpen, setQuickOpen] = useState(quick && !editSlug);
  // Analytics: the big steps of making a gift (Reports → Engagement → Events in GA).
  useEffect(() => {
    if (preview) gaEvent("preview_gift", { template: template.slug });
  }, [preview, template.slug]);
  useEffect(() => {
    if (checkout) gaEvent("open_checkout", { template: template.slug });
  }, [checkout, template.slug]);
  useEffect(() => {
    if (quickOpen) gaEvent("open_fill_it_in", { template: template.slug });
  }, [quickOpen, template.slug]);
  // First visit: once the names are in, show them around.
  useEffect(() => {
    if (quickOpen || editSlug || names !== null || wide === null || (askNames && !askedNames) || tourSeen()) return;
    const id = window.setTimeout(() => setTour(true), 900);
    return () => window.clearTimeout(id);
  }, [quickOpen, editSlug, names, wide, askNames, askedNames]);

  // Back from Google sign-in mid-checkout: reopen it where they left off.
  useEffect(() => {
    if (!hasPendingPublish(initial.id)) return;
    const id = window.setTimeout(() => setCheckout(true), 300);
    return () => window.clearTimeout(id);
  }, [initial.id]);

  // Every new gift starts by asking who it's for (unless the link already said,
  // or they're back from sign-in with a gift in progress).
  const signedIn = user === undefined ? undefined : !!user;
  useEffect(() => {
    if (!askNames || signedIn === undefined || hasPendingPublish(initial.id)) return;
    let alive = true;
    listDrafts(signedIn).then((list) => {
      if (!alive) return;
      setResume(list.find((d) => d.templateSlug === template.slug) ?? null);
      window.setTimeout(() => {
        if (!alive) return;
        setNames((n) => n ?? "first");
        setAskedNames(true);
      }, 250);
    });
    return () => {
      alive = false;
    };
  }, [askNames, signedIn, initial.id, template.slug]);

  // `tag`: "quick-names" from the guided flow counts as a real change, so its draft is kept.
  function saveNames(to: string, from: string, tag = "names") {
    const { story } = draft;
    const recipient = to || story.recipient;
    const sender = from || story.sender;
    const autoName = draft.name === `${template.name} for ${story.recipient}`;
    save({ ...draft, name: autoName ? `${template.name} for ${recipient}` : draft.name, story: { ...story, recipient, sender } }, tag);
    setNames(null);
  }
  // A draft saved before the template was rewritten would hide the new version.
  const outdated = draft.base !== initial.base;
  const frames = useRef(new Map<string, HTMLIFrameElement>());
  const previewFrame = useRef<HTMLIFrameElement>(null);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  const scenes = draft.story.scenes;
  const sceneIdx = !isLook(sel.scene) && sel.scene !== null && scenes[sel.scene] ? sel.scene : 0;

  // The canvas always shows the selected page, even if it's hidden in the gift.
  const frameStory = useMemo<Story>(
    () => ({ ...draft.story, scenes: draft.story.scenes.map((s, i) => (i === sceneIdx ? { ...s, hidden: false } : s)) }),
    [draft.story, sceneIdx],
  );
  const visibleIndex = frameStory.scenes.slice(0, sceneIdx).filter((s) => !s.hidden).length;

  const postAll = useCallback(() => {
    const msg: StudioFrameMessage = {
      type: "tynitales:studio",
      story: frameStory,
      slug: template.slug,
      index: visibleIndex,
      run,
      mode: "edit",
      pick: { field: sel.field ?? null, item: sel.item },
    };
    frames.current.forEach((f) => f.contentWindow?.postMessage(msg, window.location.origin));
  }, [frameStory, template.slug, visibleIndex, run, sel.field, sel.item]);

  const postPreview = useCallback(() => {
    const msg: StudioFrameMessage = { type: "tynitales:studio", story: draft.story, slug: template.slug, index: 0, run, mode: "play" };
    previewFrame.current?.contentWindow?.postMessage(msg, window.location.origin);
  }, [draft.story, template.slug, run]);

  useEffect(() => {
    const id = setTimeout(postAll, 60);
    return () => clearTimeout(id);
  }, [postAll]);

  useEffect(() => {
    const id = window.setTimeout(() => setPreviewWarm(true), 1500);
    return () => window.clearTimeout(id);
  }, []);

  // Opening plays the gift from the start; closing empties the frame so its music stops.
  useEffect(() => {
    if (preview) {
      postPreview();
      return;
    }
    const msg: StudioFrameMessage = { type: "tynitales:studio", story: draftRef.current.story, slug: template.slug, index: 0, run, mode: "idle" };
    previewFrame.current?.contentWindow?.postMessage(msg, window.location.origin);
    // Only on open and close: the draft can't change while the preview is up.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preview]);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      if (e.data?.type === "tynitales:studio-ready") {
        postAll();
        if (preview) postPreview();
      }
      if (e.data?.type === "tynitales:studio-shown" && e.source === previewFrame.current?.contentWindow) {
        setPreviewShown(e.data.run);
      }
      // Pressing Next inside an artboard moves the selection along with it.
      if (e.data?.type === "tynitales:studio-index" && e.source !== previewFrame.current?.contentWindow) {
        let seen = -1;
        const i = frameStory.scenes.findIndex((s) => !s.hidden && ++seen === e.data.index);
        if (i >= 0 && i !== sceneIdx) setSel({ scene: i, item: null, field: null });
      }
      if (e.data?.type === "tynitales:studio-pick" && e.source !== previewFrame.current?.contentWindow) {
        let scene = sceneIdx;
        if (typeof e.data.index === "number") {
          let seen = -1;
          const i = frameStory.scenes.findIndex((s) => !s.hidden && ++seen === e.data.index);
          if (i >= 0) scene = i;
        }
        setSel({ scene, item: e.data.item ?? null, field: e.data.field ?? null });
      }
      if (e.data?.type === "tynitales:studio-position" && e.source !== previewFrame.current?.contentWindow) {
        let scene = sceneIdx;
        if (typeof e.data.index === "number") {
          let seen = -1;
          const i = frameStory.scenes.findIndex((s) => !s.hidden && ++seen === e.data.index);
          if (i >= 0) scene = i;
        }
        const curDraft = draftRef.current;
        const s = curDraft.story.scenes[scene];
        if (s) {
          const curPos = s.positions?.[e.data.key] ?? {};
          const nextPositions = {
            ...(s.positions ?? {}),
            [e.data.key]: { ...curPos, ...e.data.pos, locked: false },
          };
          edit(updateScene(curDraft, scene, { positions: nextPositions }), `${scene}-pos-${e.data.key}`);
        }
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [postAll, postPreview, preview, frameStory, sceneIdx]);

  // Keyboard: undo / redo, Escape to step out of an item to its page, Delete for the selected element.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName ?? "");
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "z" && !typing) {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
      if (mod && e.key.toLowerCase() === "y" && !typing) {
        e.preventDefault();
        redo();
      }
      if (e.key === "Escape" && !typing) setSel({ scene: sceneIdx, item: null, field: null });
      if ((e.key === "Backspace" || e.key === "Delete") && !typing && !mod) {
        const next = deleteSelected(draft, sel);
        if (!next) return;
        e.preventDefault();
        edit(next.draft);
        setSel(next.sel);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo, sceneIdx, draft, sel, edit]);

  function addScene(type: SceneType) {
    const after = sel.scene ?? scenes.length - 1;
    edit(insertScene(draft, after, sceneSchemas[type].create()));
    setSel({ scene: after + 1, item: null, field: null });
    setAdding(false);
  }

  const sceneLabel = isLook(sel.scene) ? "Look" : sceneSchemas[scenes[sceneIdx]?.type ?? "letter"].name;

  return (
    <ImageCropProvider>
      {/* Pinned to the screen and unscrollable (clip, not hidden, so scrollIntoView can't move it), so the top bar never scrolls away. */}
      <div className="fixed inset-0 flex flex-col overflow-clip bg-cream text-ink">
      {/* Top bar */}
      <header className="flex h-14 shrink-0 items-center gap-1 border-b border-line px-2 sm:gap-2 sm:px-3">
        <Link
          href={`/templates/${template.slug}`}
          aria-label="Back"
          // Back to wherever they came from (the listing, the home page…); the template's page only if the studio was opened directly.
          onClick={(e) => {
            if (canGoBackInApp()) {
              e.preventDefault();
              router.back();
            }
          }}
          className="grid size-9 place-items-center rounded-lg hover:bg-paper"
        >
          <ArrowLeft className="size-4" />
        </Link>
        <span data-tour="undo" className="flex">
          <TopButton label="Undo (⌘Z)" onClick={undo} disabled={!canUndo}>
            <Undo2 className="size-4" />
          </TopButton>
        </span>
        <SaveStatus state={saveState} onRetry={() => setRetry((n) => n + 1)} onSignIn={() => setSignInOpen(true)} />
        <span className="hidden items-center sm:flex">
          <TopButton label="Redo (⇧⌘Z)" onClick={redo} disabled={!canRedo}>
            <Redo2 className="size-4" />
          </TopButton>
          <TopButton
            label="Start over from the template"
            onClick={() => {
              if (window.confirm("Start over? This clears your changes and goes back to the original template.")) {
                reset(freshDraft(template.slug, initial.name, template.story));
                setSel({ scene: 0, item: null });
              }
            }}
          >
            <RotateCcw className="size-4" />
          </TopButton>
        </span>
        {designs.length > 0 && (
          <button
            type="button"
            onClick={() => setDesignsOpen(true)}
            aria-label="Change design"
            data-tour="design"
            className="flex h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-medium hover:bg-paper sm:rounded-full sm:border sm:border-line sm:px-3"
          >
            <LayoutGrid className="size-4 shrink-0" />
            <span className="hidden whitespace-nowrap sm:inline">Change design</span>
          </button>
        )}

        <div className="mx-auto flex min-w-0 flex-1 items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setNames("edit")}
            aria-label={`Names: for ${draft.story.recipient}, from ${draft.story.sender}`}
            data-tour="names"
            className="flex h-9 min-w-0 items-center gap-1 rounded-full px-2 text-sm font-medium hover:bg-paper sm:hidden"
          >
            <UserRound className="size-3.5 shrink-0 text-muted" />
            <span className="truncate">{draft.story.recipient}</span>
            <ChevronDown className="size-3.5 shrink-0 text-muted max-[400px]:hidden" />
          </button>
          <input
            value={draft.name}
            onChange={(e) => edit({ ...draft, name: e.target.value }, "name")}
            aria-label="Gift name"
            className="hidden w-full max-w-[280px] truncate rounded-lg bg-transparent px-2 py-1 text-center text-sm font-medium outline-none hover:bg-paper focus:bg-paper sm:block"
          />
          <span data-tour="names" className="hidden sm:inline-flex">
            <TopButton label={`Names: for ${draft.story.recipient}, from ${draft.story.sender}`} onClick={() => setNames("edit")}>
              <UserRound className="size-4" />
            </TopButton>
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            setPreview(true);
            setRun((r) => r + 1);
          }}
          data-tour="preview"
          className="btn btn-paper hidden h-9 items-center gap-1.5 px-4 text-sm sm:flex"
        >
          <Eye className="size-4" /> Preview
        </button>
        {/* Small phones: room for the name instead. The tour still opens on the first visit. */}
        <span className="flex max-[400px]:hidden">
          <TopButton label="Show me around" onClick={() => setTour(true)}>
            <CircleHelp className="size-4" />
          </TopButton>
        </span>
        <button type="button" data-tour="publish" onClick={() => setCheckout(true)} className="btn btn-rose flex h-9 shrink-0 items-center gap-2 whitespace-nowrap pl-3 pr-1.5 text-sm max-[400px]:pr-3 sm:pl-4">
          <span className="sm:hidden">{canSave ? "Save" : draft.live?.slug ? "Share" : "Publish"}</span>
          <span className="hidden sm:inline">{canSave ? "Save changes" : draft.live?.slug ? "Share link" : "Make it live"}</span>
          {/* Small phones: no room for the price; checkout shows it. */}
          {!draft.live?.slug && <span className="rounded-full bg-ink/25 px-2 py-0.5 text-xs max-[400px]:hidden">{formatInr(template.pricePaise)}</span>}
        </button>
      </header>

      {nudge && !user && (
        <div className="flex items-center gap-3 border-b border-line bg-paper px-4 py-2 text-sm">
          <Cloud className="size-4 shrink-0 text-muted" />
          <p className="flex-1">Sign in to keep this gift safe on any device.</p>
          <button type="button" onClick={() => setSignInOpen(true)} className="btn btn-ink h-8 px-4">
            Sign in
          </button>
          <button
            type="button"
            aria-label="Not now"
            onClick={() => setNudge(false)}
            className="grid size-8 place-items-center rounded-full text-muted hover:bg-cream"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      {draftLoading && (
        <div className="fixed inset-0 z-[95] grid place-items-center bg-cream/90">
          <Loader2 className="size-6 animate-spin text-muted" />
        </div>
      )}

      {editSlug && editState === "ready" && draft.live?.slug && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-paper px-4 py-2.5 text-sm">
          <p className="flex-1">
            {canSave ? (
              <>
                You’re changing a live gift. Nothing changes for {draft.story.recipient} until you press <b>Save changes</b>. You can edit until{" "}
                <b>{formatDay(draft.live.editUntil!)}</b>.
              </>
            ) : (
              <>This gift is locked in: the {giftPricing.editDays} days for changes are over. It still never expires.</>
            )}
          </p>
        </div>
      )}

      {editSlug && editState !== "ready" && (
        <div className="fixed inset-0 z-[95] grid place-items-center bg-cream/90 px-6 text-center backdrop-blur-sm">
          {editState === "missing" ? (
            <div>
              <p className="type-display text-3xl">We couldn’t open that gift.</p>
              <p className="mt-2 text-ink/70">Sign in with the account that made it, then try again from your profile.</p>
              <Link href="/profile" className="btn btn-ink mt-6 h-12 px-6">
                Go to your profile
              </Link>
            </div>
          ) : (
            <Loader2 className="size-6 animate-spin text-muted" />
          )}
        </div>
      )}

      {outdated && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-paper px-4 py-2.5 text-sm">
          <p className="flex-1">This template has new pages and words since you started editing.</p>
          <button
            type="button"
            onClick={() => {
              reset(freshDraft(template.slug, initial.name, template.story));
              setSel({ scene: 0, item: null });
            }}
            className="btn btn-ink h-8 px-4"
          >
            Use the new version
          </button>
          <button type="button" onClick={() => edit({ ...draft, base: initial.base })} className="btn btn-paper h-8 px-4">
            Keep mine
          </button>
        </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col">
        {wide === true ? (
          <div className="flex min-h-0 flex-1">
            <LeftPanel draft={draft} sel={sel} setSel={setSel} edit={save} onAddSection={() => setAdding(true)} />
            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
              <Canvas frames={frames} device={device} setDevice={setDevice} sceneLabel={sceneLabel} hidden={!!scenes[sceneIdx]?.hidden} onReplay={() => setRun((r) => r + 1)} />
            </div>
            <aside data-lenis-prevent data-tour="inspector" className="hidden w-[340px] shrink-0 overflow-y-auto border-l border-line bg-cream lg:block">
              <Inspector draft={draft} sel={sel} setSel={setSel} edit={save} />
            </aside>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col lg:hidden">
            <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto">
              <MobilePreview
                frames={frames}
                sceneLabel={sceneLabel}
                hidden={!!scenes[sceneIdx]?.hidden}
                onPreview={() => {
                  setPreview(true);
                  setRun((r) => r + 1);
                }}
              />
              <div className="sticky top-0 z-20">
                <PageSwitcher draft={draft} sel={sel} setSel={setSel} onAddSection={() => setAdding(true)} />
              </div>
              <div data-tour="m-editor">
                <MobileEditor draft={draft} edit={save} sel={sel} setSel={setSel} />
              </div>
            </div>
          </div>
        )}
      </div>

      <ChangeDesign
        open={designsOpen}
        onClose={() => setDesignsOpen(false)}
        currentSlug={template.slug}
        designs={designs}
        to={draft.story.recipient}
        from={draft.story.sender}
      />

      <AddSection
        open={adding}
        onClose={() => setAdding(false)}
        onPick={addScene}
        afterLabel={!isLook(sel.scene) && sel.scene !== null ? sceneSchemas[scenes[sel.scene].type].name : "Look"}
        palette={draft.story.palette}
      />

      <NamesDialog
        open={names !== null}
        to={names === "edit" ? draft.story.recipient : ""}
        from={names === "edit" ? draft.story.sender : (profile?.sign_off ?? "")}
        accent={draft.story.palette.accent}
        submitLabel={names === "edit" ? "Save" : "Start editing"}
        resume={names === "first" ? resume : null}
        onResume={(d) => {
          setNames(null);
          setDraftLoading(true);
          const url = new URL(window.location.href);
          url.searchParams.set("draft", d.id);
          window.history.replaceState(window.history.state, "", url.pathname + url.search);
          // Load it right here: waiting for the address change to reach the page could leave the spinner up.
          openDraft(d.id, !!user);
        }}
        onSave={saveNames}
        onClose={() => setNames(null)}
      />

      <Sheet open={signInOpen} onClose={() => setSignInOpen(false)} label="Sign in" z={100} width="w-full max-w-md">
        <div className="px-6 pb-6 pt-2 sm:pt-6">
          <h2 className="type-heading text-2xl">Keep this gift safe</h2>
          <p className="mb-5 mt-1 text-sm text-muted">Sign in and it’s saved to your account, so you can open it on any device.</p>
          <SignInOptions />
        </div>
      </Sheet>

      <Checkout
        open={checkout}
        onClose={() => setCheckout(false)}
        draft={draft}
        templateSlug={template.slug}
        templateName={template.name}
        pricePaise={template.pricePaise}
        onSaved={() => {
          router.push(`/sent/${draft.live?.slug}?saved=1`);
        }}
        onPublished={(live) => {
          // The gift is out: it's no longer a draft. Clear the editor for next time and go to its own page.
          if (savedId.current) void deleteDraft(savedId.current, !!user);
          savedId.current = null;
          reset(freshDraft(template.slug, initial.name, template.story));
          router.push(`/sent/${live.slug}`);
        }}
      />

      {quickOpen && (
        <QuickFill
          draft={draft}
          edit={edit}
          saveNames={(to, from) => saveNames(to, from, "quick-names")}
          defaultFrom={profile?.sign_off ?? ""}
          demoNames={seedNames}
          price={formatInr(template.pricePaise)}
          onPreview={() => {
            setPreview(true);
            setRun((r) => r + 1);
          }}
          onPublish={() => {
            setQuickOpen(false);
            setCheckout(true);
          }}
          onFullEditor={() => setQuickOpen(false)}
        />
      )}

      {/* The helper offers the guided flow; out of the way while anything else is open. */}
      {!quickOpen && !preview && !checkout && names === null && !tour && !editSlug && (
        <HelpBubble onQuick={() => setQuickOpen(true)} />
      )}

      <StudioTour open={tour} onClose={() => setTour(false)} steps={tourSteps(wide === true, formatInr(template.pricePaise), designs.length > 0)} />

      {/* Full-screen preview: plays exactly like the real gift. The frame is
          loaded once, in the background, and kept: opening it used to start a
          whole new page, which on a phone showed a blank screen for seconds. */}
      {(previewWarm || preview) && (
        <div
          aria-hidden={!preview}
          className={cn(
            // Phones: the gift fills the screen, exactly like a template's own preview. Wider screens: a phone-shaped frame.
            "fixed inset-0 z-[90] flex-col items-center justify-center bg-paper md:gap-3 md:bg-ink/80 md:p-4 md:backdrop-blur",
            preview ? "flex" : "hidden",
          )}
        >
          <button
            type="button"
            onClick={() => setPreview(false)}
            // Phones: a small pill floating over the gift's top corner. Wider screens: beside the frame.
            className="btn btn-paper absolute right-3 top-[calc(env(safe-area-inset-top,0px)+12px)] z-10 flex items-center gap-1 px-3 py-1.5 text-xs shadow-card md:right-4 md:top-4 md:gap-1.5 md:px-4 md:py-2 md:text-sm"
          >
            <X className="size-4" /> Close<span className="hidden md:inline"> preview</span>
          </button>
          <div className="relative size-full overflow-hidden bg-paper md:h-[min(calc(100dvh-7.5rem),844px)] md:shrink-0 md:border-ink md:w-[min(92vw,calc(min(calc(100dvh-7.5rem),844px)*390/844))] md:rounded-[2rem] md:border-[8px]">
            {/* Phones: the whole screen width, since the gift is made for a phone anyway. Wider screens: a phone-shaped frame. */}
            <iframe ref={previewFrame} src="/studio/frame" title="Preview of your gift" allow="autoplay; encrypted-media" className="size-full border-0" />
            {preview && previewShown !== run && (
              <div className="absolute inset-0 grid place-items-center bg-paper">
                <p className="flex items-center gap-2 text-sm text-muted">
                  <Loader2 className="size-4 animate-spin" /> Loading your preview…
                </p>
              </div>
            )}
          </div>
          <p className="type-label hidden text-[10px] text-paper/70 md:block">This is exactly what they’ll see</p>
        </div>
      )}
      </div>
    </ImageCropProvider>
  );
}

/** The walk-through: one short line per part of the editor. */
function tourSteps(wide: boolean, price: string, canChangeDesign: boolean): TourStep[] {
  const welcome: TourStep = { title: "Let’s make it yours", body: "A 30-second look around." };
  const names: TourStep = { target: "names", title: "Who it’s for", body: "Their name and yours, used across the gift." };
  const design: TourStep[] = canChangeDesign
    ? [{ target: "design", title: "Change design", body: "Try another look. Your names come along." }]
    : [];
  const undo: TourStep = { target: "undo", title: "Undo", body: "Take back any change. Everything saves as you go." };
  const preview: TourStep = { target: wide ? "preview" : "m-play", title: "Preview", body: "Play it exactly as they’ll see it." };
  const publish: TourStep = {
    target: "publish",
    title: wide ? "Make it live" : "Publish",
    body: `${price}, once. Pick when it opens and get a private link.`,
  };

  if (wide) {
    return [
      welcome,
      { target: "pages", title: "Pages", body: "Click to edit, drag to reorder." },
      { target: "add", title: "Add a page", body: "Quizzes, albums, coupons and more." },
      { target: "look", title: "Look", body: "Colours and fonts for the whole gift." },
      { target: "canvas", title: "Your gift", body: "Click anything on it to edit." },
      { target: "inspector", title: "Edit here", body: "Words, photos and stickers for this page." },
      names,
      ...design,
      undo,
      preview,
      publish,
    ];
  }
  return [
    welcome,
    { target: "m-preview", title: "Your gift", body: "Tap anything on it to edit." },
    { target: "m-pages", title: "Pages", body: "Switch pages, or tap the name to add one." },
    { target: "m-editor", title: "Edit here", body: "Words, photos and stickers for this page." },
    preview,
    names,
    ...design,
    undo,
    publish,
  ];
}

/** null until measured, so the first paint can follow the CSS breakpoint. */
function useMinLg() {
  const [wide, setWide] = useState<boolean | null>(null);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const apply = () => setWide(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);
  return wide;
}

function TopButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" title={label} aria-label={label} onClick={onClick} disabled={disabled} className="grid size-9 place-items-center rounded-lg hover:bg-paper disabled:opacity-30">
      {children}
    </button>
  );
}

const NUDGE_KEY = "tynitales:signin-nudge";
function nudgeSeen() {
  try {
    return localStorage.getItem(NUDGE_KEY) === "1";
  } catch {
    return true;
  }
}
function markNudgeSeen() {
  try {
    localStorage.setItem(NUDGE_KEY, "1");
  } catch {
    /* fine: it just might show again */
  }
}
