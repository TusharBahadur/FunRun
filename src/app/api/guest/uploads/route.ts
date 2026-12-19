import { NextResponse } from "next/server";
import { allow, clientIp } from "@/lib/rate-limit";
import { paymentsEnabled } from "@/lib/razorpay";
import { getAdmin, MEDIA_BUCKET } from "@/lib/supabase/admin";

/** Most photos and songs one gift can carry: plenty for any template. */
const MAX_FILES = 40;
const NAME = /^\d{2}\.(jpg|png|webp|gif|mp3|m4a|aac|wav|ogg|webm|flac|opus)$/;

const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

/**
 * One-time upload slots for someone paying without signing in: their photos go
 * to "guest/<day>/<upload id>", and move into their account once they've paid
 * (see POST /api/gifts). Slots that never became a gift are cleared by the daily cron.
 * Body: { names: ["01.jpg", "02.mp3", …] }. Returns { folder, uploads: [{ path, token }] }.
 */
export async function POST(request: Request) {
  if (!paymentsEnabled()) return fail(403, "Please sign in to make your gift live.");
  let body: { names?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return fail(400, "That request didn't make sense.");
  }
  const names = Array.isArray(body.names) ? body.names : [];
  if (!names.length || names.length > MAX_FILES || !names.every((n) => typeof n === "string" && NAME.test(n)) || new Set(names).size !== names.length) {
    return fail(400, "Those files can't be uploaded.");
  }
  // Enough for a few tries at a gift, not for using us as free file hosting.
  if (!(await allow("guest-upload", clientIp(request), 60 * 60, 8))) return fail(429, "Too many tries. Please wait a little, or sign in.");

  const folder = `guest/${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}`;
  const storage = getAdmin().storage.from(MEDIA_BUCKET);
  const uploads: { path: string; token: string }[] = [];
  for (const name of names as string[]) {
    const { data, error } = await storage.createSignedUploadUrl(`${folder}/${name}`);
    if (error || !data) {
      console.error("[guest/uploads]", error?.message);
      return fail(500, "Couldn't get your photos ready. Please try again.");
    }
    uploads.push({ path: data.path, token: data.token });
  }
  return NextResponse.json({ folder, uploads });
}
