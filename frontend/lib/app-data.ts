import "server-only";
import { cache } from "react";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/plan";

export type OutputKind = "summary" | "notes" | "post" | "blog" | "image";

export type LibraryItem = {
  videoId: string;
  title: string;
  durationSeconds: number;
  createdAt: string;
  outputs: OutputKind[];
  chatCount: number;
};

/** Per-request cache: the layout and the page share one query. */
export const getUser = cache(requireUser);
export const getAccount = cache(async () => getProfile((await getUser()).id));

type UsageRow = { created_at: string; videos: { video_id: string; title: string; duration_seconds: number } | null };

/** Everything the user has processed, with which outputs and conversations exist (row-level security scopes it). */
export const getLibrary = cache(async (): Promise<LibraryItem[]> => {
  await getUser();
  const supabase = await createClient();
  const [usage, outputs, chats] = await Promise.all([
    supabase.from("usage").select("created_at, videos(video_id,title,duration_seconds)").order("created_at", { ascending: false }).limit(500),
    supabase.from("outputs").select("video_id,type"),
    supabase.from("chats").select("video_id"),
  ]);
  const outputsBy = new Map<string, OutputKind[]>();
  for (const o of (outputs.data ?? []) as { video_id: string; type: OutputKind }[]) {
    outputsBy.set(o.video_id, [...(outputsBy.get(o.video_id) ?? []), o.type]);
  }
  const chatsBy = new Map<string, number>();
  for (const c of (chats.data ?? []) as { video_id: string }[]) chatsBy.set(c.video_id, (chatsBy.get(c.video_id) ?? 0) + 1);

  return ((usage.data ?? []) as unknown as UsageRow[])
    .filter((r) => r.videos)
    .map((r) => ({
      videoId: r.videos!.video_id,
      title: r.videos!.title,
      durationSeconds: r.videos!.duration_seconds,
      createdAt: r.created_at,
      outputs: outputsBy.get(r.videos!.video_id) ?? [],
      chatCount: chatsBy.get(r.videos!.video_id) ?? 0,
    }));
});

export function firstName(user: { email?: string; user_metadata?: Record<string, unknown> }) {
  const full = user.user_metadata?.full_name;
  return (typeof full === "string" && full.split(" ")[0]) || user.email?.split("@")[0] || "there";
}
