"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, Check, Copy, Download, ScrollText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { createClient } from "@/lib/supabase/client";
import { download, slug } from "@/lib/export";

/** Loads the stored transcript on demand (row-level security limits it to videos you processed). */
export function TranscriptPanel({ videoId, title }: { videoId: string; title: string }) {
  const toast = useToast();
  const [text, setText] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [copied, setCopied] = useState(false);
  const started = useRef(false);

  const load = useCallback(async () => {
    setError(false);
    const { data, error } = await createClient().from("videos").select("transcript").eq("video_id", videoId).maybeSingle();
    if (error || !data) setError(true);
    else setText(data.transcript as string);
  }, [videoId]);

  useEffect(() => {
    if (!started.current) { started.current = true; void load(); }
  }, [load]);

  if (error)
    return (
      <div role="alert" className="flex flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-destructive-soft p-5">
        <p className="flex items-center gap-2 text-sm font-medium text-destructive"><AlertCircle className="size-4" aria-hidden /> Couldn&apos;t load the transcript.</p>
        <Button variant="outline" size="sm" onClick={() => { setText(null); void load(); }}>Try again</Button>
      </div>
    );
  if (text === null)
    return (
      <div className="space-y-3 rounded-xl border bg-card p-6" role="status" aria-label="Loading transcript">
        {[100, 95, 100, 70, 90, 60].map((w, i) => <Skeleton key={i} className="h-3.5" style={{ width: `${w}%` }} />)}
      </div>
    );

  const words = text.trim().split(/\s+/).length;
  return (
    <section className="space-y-4" aria-label="Transcript">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold"><ScrollText className="size-5 text-primary" aria-hidden /> Transcript <span className="text-sm font-normal text-muted-foreground">{words.toLocaleString("en-IN")} words</span></h2>
        <div className="flex gap-2">
          <Button
            variant="outline" size="sm"
            onClick={async () => {
              try { await navigator.clipboard.writeText(text); setCopied(true); toast.success("Transcript copied."); setTimeout(() => setCopied(false), 1500); }
              catch { toast.error("Couldn't access the clipboard."); }
            }}
          >
            {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy"}
          </Button>
          <Button variant="outline" size="sm" onClick={() => { download(`${slug(title)}-transcript.txt`, text, "text/plain"); toast.success("Transcript downloaded."); }}><Download /> Download</Button>
        </div>
      </div>
      <div className="scroll-thin max-h-[60dvh] overflow-y-auto whitespace-pre-wrap rounded-xl border bg-card p-5 text-[15px] leading-7 text-foreground/85 shadow-[var(--shadow-card)] sm:p-7" tabIndex={0}>
        {text}
      </div>
    </section>
  );
}
