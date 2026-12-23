"use client";

import { Music2, Pause, Play, Upload, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Track } from "@/components/story/types";
import { getTrackPlayable, hasTrack, playTrackAudio, type Stopper } from "@/components/story/gift-music";
import { cn } from "@/lib/utils";
import { audioToDataUrl } from "./draft-store";

/**
 * A song for the gift: an uploaded audio file (MP3, under 4 MB).
 *
 * Pasting links (YouTube or direct audio) is switched off for now: iPhones won't
 * start a YouTube player that the recipient hasn't tapped, so those songs stayed
 * silent there. A song that already is a link (a template's default song, an older
 * draft) still shows here and still plays; it can be removed or replaced by an upload.
 */
export function TrackField({
  value,
  onChange,
  roomy,
  highlight,
  label = "Song",
}: {
  value?: Track;
  onChange: (next: Track | undefined) => void;
  roomy?: boolean;
  highlight?: boolean;
  label?: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const testStopper = useRef<Stopper | null>(null);
  const track = value ?? {};
  // The newest props, for work that finishes later (a file read).
  // Calling an older onChange would write back the gift as it was when the work began,
  // wiping every change made since (it once replaced whole drafts with the template).
  const latest = useRef({ onChange, track });
  useEffect(() => {
    latest.current = { onChange, track };
  });

  // Stop test audio on unmount
  useEffect(() => () => {
    testStopper.current?.stop();
    testStopper.current = null;
  }, []);

  function stopTest() {
    testStopper.current?.stop();
    testStopper.current = null;
    setTesting(false);
  }

  function patch(next: Track) {
    const clean: Track = {
      link: next.link?.trim() || undefined,
      file: next.file,
      fileName: next.file ? next.fileName : undefined,
      title: next.title,
      youtubeId: next.link ? next.youtubeId : undefined,
    };
    latest.current.onChange(hasTrack(clean) ? clean : undefined);
  }

  function toggleTest() {
    if (testing) {
      stopTest();
      return;
    }
    const stopper = playTrackAudio(track, {
      loop: false,
      onEnd: () => setTesting(false),
      onStop: () => setTesting(false),
    });
    if (stopper) {
      testStopper.current = stopper;
      setTesting(true);
    }
  }

  const hasSong = hasTrack(track);
  const canPlay = !!getTrackPlayable(track);
  const songName = track.file
    ? track.fileName || "Your song"
    : track.title || "The song it comes with";

  return (
    <div className="space-y-2.5">
      <p className={cn(roomy ? "type-heading text-base font-semibold text-ink" : "type-label text-muted", highlight && "text-rose-deep")}>
        {label}
      </p>

      {hasSong && (
        <div className="flex items-center gap-3 rounded-2xl border border-line/80 bg-paper p-3 shadow-xs">
          <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-rose-pale text-rose-deep">
            <Music2 className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-ink">{songName}</p>
            <p className="text-[11px] font-medium text-muted">{track.file ? "Uploaded" : "Comes with this design"}</p>
          </div>
          {canPlay && (
            <button
              type="button"
              onClick={toggleTest}
              className="btn btn-ink flex shrink-0 items-center gap-1.5 px-3 py-1.5 text-xs"
            >
              {testing ? <Pause className="size-3.5 fill-current" /> : <Play className="ml-0.5 size-3.5 fill-current" />}
              {testing ? "Stop" : "Play"}
            </button>
          )}
          <button
            type="button"
            aria-label="Remove this song"
            onClick={() => {
              setError(null);
              stopTest();
              onChange(undefined);
            }}
            className="grid size-8 shrink-0 place-items-center rounded-full text-rose-deep hover:bg-rose-pale"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      <label className={cn("btn btn-paper inline-flex items-center gap-2 px-4", roomy ? "h-12 text-sm" : "h-10 text-sm")}>
        <Upload className="size-4" />
        {hasSong ? "Upload a different song" : "Upload a song"}
        <input
          type="file"
          accept="audio/mpeg,audio/mp3,.mp3,audio/*,.m4a,.aac,.wav"
          className="sr-only"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            setError(null);
            stopTest();
            try {
              const dataUrl = await audioToDataUrl(file);
              // An upload replaces the song entirely, including a template's linked song.
              patch({ file: dataUrl, fileName: file.name });
            } catch (err) {
              setError(err instanceof Error ? err.message : "Couldn't add that song.");
            }
          }}
        />
      </label>

      <p className={roomy ? "text-sm leading-snug text-muted" : "text-xs text-muted"}>
        An MP3 under 4 MB. It plays inside the gift on every phone, iPhones included.
      </p>
      {error && <p className="text-sm text-rose-deep">{error}</p>}
    </div>
  );
}
