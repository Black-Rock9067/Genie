"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, CalendarDays, ChevronLeft, ChevronRight, CheckCircle2, FileText, FolderOpen, LayoutGrid, List, MessageSquare, PenLine, Play, Plus, SearchX, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { VideoThumb } from "@/components/video-thumb";
import { VideoRowMenu } from "@/components/video-row-menu";
import { clock, timeAgo } from "@/lib/format";
import type { LibraryItem } from "@/lib/app-data";
import { cn } from "@/lib/utils";

type Tab = "all" | "notes" | "posts" | "conversations";
const PAGE_SIZE = 9;
const TABS: { id: Tab; label: string; icon: typeof Video; href: string }[] = [
  { id: "all", label: "All videos", icon: Video, href: "/library" },
  { id: "notes", label: "Notes", icon: BookOpen, href: "/library?tab=notes" },
  { id: "posts", label: "Posts", icon: PenLine, href: "/library?tab=posts" },
  { id: "conversations", label: "Conversations", icon: MessageSquare, href: "/library?tab=conversations" },
];
const EMPTY: Record<Tab, { title: string; text: string }> = {
  all: { title: "Your library is empty", text: "Videos you analyse will show up here, ready to revisit." },
  notes: { title: "No study notes yet", text: "Open a video and its Study notes tab to create notes." },
  posts: { title: "No posts yet", text: "Open a video and use the LinkedIn post or Blog post tab to draft one." },
  conversations: { title: "No conversations yet", text: "Open a video and ask the AI chat a question." },
};
const RANGES = { all: "All time", today: "Today", week: "Last 7 days", month: "Last 30 days" } as const;
const SORTS = { recent: "Recent", oldest: "Oldest", title: "Title A–Z", length: "Longest" } as const;

const selectCls =
  "h-10 appearance-none rounded-lg border border-input bg-card pl-3 pr-8 text-sm font-medium shadow-xs transition-colors hover:border-ring/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring bg-[url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%235f6580' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")] bg-[length:16px] bg-[right_0.5rem_center] bg-no-repeat";

export function LibraryView({ items, tab }: { items: LibraryItem[]; tab: Tab }) {
  const [range, setRange] = useState<keyof typeof RANGES>("all");
  const [sort, setSort] = useState<keyof typeof SORTS>("recent");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const counts = useMemo(() => ({
    all: items.length,
    notes: items.filter((i) => i.outputs.includes("notes")).length,
    posts: items.filter((i) => i.outputs.includes("post") || i.outputs.includes("blog")).length,
    conversations: items.filter((i) => i.chatCount > 0).length,
  }), [items]);

  const visible = useMemo(() => {
    const now = Date.now();
    const cutoff = { all: 0, today: now - 86_400_000, week: now - 7 * 86_400_000, month: now - 30 * 86_400_000 }[range];
    const q = query.trim().toLowerCase();
    const list = items.filter((i) => {
      if (tab === "notes" && !i.outputs.includes("notes")) return false;
      if (tab === "posts" && !(i.outputs.includes("post") || i.outputs.includes("blog"))) return false;
      if (tab === "conversations" && i.chatCount === 0) return false;
      if (new Date(i.createdAt).getTime() < cutoff) return false;
      return !q || i.title.toLowerCase().includes(q);
    });
    return list.sort((a, b) =>
      sort === "oldest" ? +new Date(a.createdAt) - +new Date(b.createdAt)
      : sort === "title" ? a.title.localeCompare(b.title)
      : sort === "length" ? b.durationSeconds - a.durationSeconds
      : +new Date(b.createdAt) - +new Date(a.createdAt));
  }, [items, tab, range, sort, query]);

  useEffect(() => setPage(1), [tab, range, sort, query]);
  const pages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const slice = visible.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const filtered = range !== "all" || query.trim() !== "";

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <FolderOpen className="mt-1 size-9 text-foreground" strokeWidth={1.5} aria-hidden />
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Library</h1>
            <p className="mt-1 text-muted-foreground">Your processed videos, notes and AI conversations in one place.</p>
          </div>
        </div>
        <Button asChild><Link href="/new"><Plus /> New video</Link></Button>
      </header>

      <nav aria-label="Library sections" className="scroll-thin flex gap-1 overflow-x-auto rounded-xl bg-muted/70 p-1 sm:w-fit">
        {TABS.map(({ id, label, icon: Icon, href }) => (
          <Link
            key={id}
            href={href}
            aria-current={tab === id ? "page" : undefined}
            className={cn("inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors", tab === id ? "bg-card text-accent-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
          >
            <Icon className="size-4" aria-hidden /> {label}
            <span className="rounded-full bg-muted px-1.5 text-xs tabular-nums">{counts[id]}</span>
          </Link>
        ))}
      </nav>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <CalendarDays className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <select aria-label="Filter by date" value={range} onChange={(e) => setRange(e.target.value as keyof typeof RANGES)} className={cn(selectCls, "pl-9")}>
            {Object.entries(RANGES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter by title…"
          aria-label="Filter videos by title"
          className="h-10 min-w-0 flex-1 rounded-lg border border-input bg-card px-3 text-sm shadow-xs transition-colors placeholder:text-muted-foreground hover:border-ring/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:max-w-xs"
        />
        <div className="ml-auto flex items-center gap-2">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="hidden sm:inline">Sort:</span>
            <select aria-label="Sort videos" value={sort} onChange={(e) => setSort(e.target.value as keyof typeof SORTS)} className={selectCls}>
              {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <div className="flex rounded-lg border bg-card p-0.5 shadow-xs" role="group" aria-label="View">
            {([["grid", LayoutGrid, "Grid view"], ["list", List, "List view"]] as const).map(([v, Icon, l]) => (
              <button key={v} type="button" onClick={() => setView(v)} aria-label={l} aria-pressed={view === v} className={cn("flex size-9 items-center justify-center rounded-md transition-colors", view === v ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground")}>
                <Icon className="size-[18px]" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {visible.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 border-dashed px-6 py-16 text-center shadow-none">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-accent text-primary">{filtered ? <SearchX className="size-7" aria-hidden /> : <FolderOpen className="size-7" aria-hidden />}</span>
          <h2 className="text-lg font-semibold">{filtered ? "No videos match your filters" : EMPTY[tab].title}</h2>
          <p className="max-w-sm text-sm text-muted-foreground">{filtered ? "Try a different search or time range." : EMPTY[tab].text}</p>
          {filtered ? (
            <Button variant="outline" onClick={() => { setRange("all"); setQuery(""); }}>Clear filters</Button>
          ) : (
            <Button asChild><Link href={tab === "all" ? "/new" : "/library"}>{tab === "all" ? <><Plus /> Analyse a video</> : "See all videos"}</Link></Button>
          )}
        </Card>
      ) : (
        <ul className={cn("grid gap-4", view === "grid" ? "lg:grid-cols-2" : "grid-cols-1")}>
          {slice.map((v) => (
            <li key={v.videoId} className="min-w-0">
              <div className={cn("group relative flex h-full rounded-xl border bg-card p-3 shadow-[var(--shadow-card)] transition-all duration-150 hover:border-ring/50 hover:shadow-[var(--shadow-pop)]", view === "grid" ? "gap-3.5 max-sm:flex-col sm:items-start" : "items-center gap-4")}>
                <Link href={`/video/${v.videoId}`} className="absolute inset-0 z-10 rounded-xl" aria-label={`Open ${v.title}`} />
                <VideoThumb videoId={v.videoId} className={cn("aspect-video shrink-0 rounded-lg", view === "grid" ? "w-full sm:w-40" : "w-32 sm:w-44")}>
                  <span className="absolute bottom-1.5 right-1.5 z-[5] rounded bg-black/75 px-1.5 py-0.5 text-[11px] font-medium text-white">{clock(v.durationSeconds)}</span>
                  <span className="absolute left-1/2 top-1/2 z-[5] flex size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-primary opacity-0 shadow transition-opacity group-hover:opacity-100"><Play className="ml-0.5 size-4 fill-current" aria-hidden /></span>
                </VideoThumb>
                <div className="min-w-0 flex-1 space-y-2">
                  <h2 className="line-clamp-2 text-[15px] font-semibold leading-snug group-hover:text-primary">{v.title}</h2>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-muted-foreground">
                    <Badge variant="success"><CheckCircle2 aria-hidden /> Processed</Badge>
                    <span>{timeAgo(v.createdAt)}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {v.outputs.includes("summary") && <Badge variant="neutral"><FileText aria-hidden /> Summary</Badge>}
                    {v.outputs.includes("notes") && <Badge variant="neutral"><BookOpen aria-hidden /> Notes</Badge>}
                    {(v.outputs.includes("post") || v.outputs.includes("blog")) && <Badge variant="neutral"><PenLine aria-hidden /> Post</Badge>}
                    {v.chatCount > 0 && <Badge variant="neutral"><MessageSquare aria-hidden /> {Math.ceil(v.chatCount / 2)} {Math.ceil(v.chatCount / 2) === 1 ? "chat" : "chats"}</Badge>}
                  </div>
                </div>
                <div className="relative z-20 shrink-0 max-sm:absolute max-sm:right-2 max-sm:top-2 max-sm:rounded-lg max-sm:bg-card/90">
                  <VideoRowMenu videoId={v.videoId} title={v.title} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {visible.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
          <p>Showing {(current - 1) * PAGE_SIZE + 1}–{Math.min(current * PAGE_SIZE, visible.length)} of {visible.length} {visible.length === 1 ? "video" : "videos"}</p>
          {pages > 1 && (
            <nav aria-label="Pagination" className="flex items-center gap-1">
              <Button variant="outline" size="icon-sm" onClick={() => setPage(current - 1)} disabled={current === 1} aria-label="Previous page"><ChevronLeft /></Button>
              {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                <Button key={n} variant={n === current ? "soft" : "ghost"} size="icon-sm" onClick={() => setPage(n)} aria-label={`Page ${n}`} aria-current={n === current ? "page" : undefined} className={n === current ? "font-semibold" : ""}>{n}</Button>
              ))}
              <Button variant="outline" size="icon-sm" onClick={() => setPage(current + 1)} disabled={current === pages} aria-label="Next page"><ChevronRight /></Button>
            </nav>
          )}
        </div>
      )}
    </div>
  );
}
