import "server-only";
import { cache } from "react";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/plan";
import { PAGE_SIZE, type LibraryQuery, type Tab } from "@/lib/library";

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

export type LibraryPage = {
  items: LibraryItem[];
  /** How many videos match the filters, and the (clamped) page these items are. */
  total: number;
  page: number;
  counts: Record<Tab, number>;
};

const DAY = 86_400_000;
const RANGE_DAYS = { all: 0, today: 1, week: 7, month: 30 } as const;

/** One page of the user's videos, filtered and sorted by the database (row-level security scopes it). */
export async function getLibraryPage(query: Partial<LibraryQuery> = {}, size = PAGE_SIZE): Promise<LibraryPage> {
  await getUser();
  const supabase = await createClient();
  const days = RANGE_DAYS[query.range ?? "all"];
  const { data, error } = await supabase.rpc("library_page", {
    p_tab: query.tab ?? "all",
    p_query: query.q ?? "",
    p_since: days ? new Date(Date.now() - days * DAY).toISOString() : null,
    p_sort: query.sort ?? "recent",
    p_page: query.page ?? 1,
    p_size: size,
  });
  // Fail loudly: an empty library here would look like lost data.
  if (error) throw new Error(`Could not load the library: ${error.message}`);
  return data as LibraryPage;
}

/** The newest few videos for the search palette. Per-request cache: the layout calls it once. */
export const getRecentVideos = cache(async (): Promise<{ videoId: string; title: string }[]> => {
  await getUser();
  const supabase = await createClient();
  const { data } = await supabase.from("usage").select("videos(video_id,title)").order("created_at", { ascending: false }).limit(8);
  return ((data ?? []) as unknown as { videos: { video_id: string; title: string } | null }[])
    .flatMap((r) => (r.videos ? [{ videoId: r.videos.video_id, title: r.videos.title }] : []));
});

export async function getVideoCount(): Promise<number> {
  await getUser();
  const supabase = await createClient();
  const { count } = await supabase.from("usage").select("id", { count: "exact", head: true });
  return count ?? 0;
}

export function firstName(user: { email?: string; user_metadata?: Record<string, unknown> }) {
  const full = user.user_metadata?.full_name;
  return (typeof full === "string" && full.split(" ")[0]) || user.email?.split("@")[0] || "there";
}
