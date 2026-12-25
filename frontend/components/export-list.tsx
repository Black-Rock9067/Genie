"use client";
import { useState } from "react";
import Link from "next/link";
import { Download, FileDown, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { VideoThumb } from "@/components/video-thumb";
import { buildVideoMarkdown, download, slug } from "@/lib/export";
import { clock, timeAgo } from "@/lib/format";
import type { LibraryItem } from "@/lib/app-data";

export function ExportList({ items }: { items: LibraryItem[] }) {
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);

  async function run(v: LibraryItem) {
    setBusy(v.videoId);
    try {
      const md = await buildVideoMarkdown(v.videoId, v.title);
      if (!md) toast.error("Nothing to export yet. Open this video first so youtube-bot can write its summary.");
      else { download(`${slug(v.title)}.md`, md); toast.success("Markdown file downloaded."); }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Export failed. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  if (items.length === 0)
    return (
      <Card className="flex flex-col items-center gap-3 border-dashed px-6 py-16 text-center shadow-none">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-accent text-primary"><FileDown className="size-7" aria-hidden /></span>
        <h2 className="text-lg font-semibold">Nothing to export yet</h2>
        <p className="max-w-sm text-sm text-muted-foreground">Analyse a video and its summary, notes and posts will be available to download here.</p>
        <Button asChild><Link href="/new"><Plus /> Analyse a video</Link></Button>
      </Card>
    );

  return (
    <Card className="divide-y overflow-hidden">
      {items.map((v) => (
        <div key={v.videoId} className="flex items-center gap-4 p-4">
          <VideoThumb videoId={v.videoId} className="aspect-video w-24 shrink-0 rounded-lg sm:w-32" />
          <div className="min-w-0 flex-1">
            <Link href={`/video/${v.videoId}`} className="line-clamp-2 font-semibold leading-snug hover:text-primary">{v.title}</Link>
            <p className="mt-1 text-sm text-muted-foreground">{clock(v.durationSeconds)} · {timeAgo(v.createdAt)} · {v.outputs.length} {v.outputs.length === 1 ? "output" : "outputs"}</p>
          </div>
          <Button variant="outline" size="sm" loading={busy === v.videoId} disabled={busy !== null} onClick={() => run(v)} aria-label={`Download ${v.title} as Markdown`}>
            {busy !== v.videoId && <Download />} <span className="hidden sm:inline">Markdown</span>
          </Button>
        </div>
      ))}
    </Card>
  );
}
