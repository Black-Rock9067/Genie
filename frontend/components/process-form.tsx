"use client";
import { apiFetch } from "@/lib/api-client";
import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, Link2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PAYMENTS_ENABLED } from "@/lib/site";
import { cn } from "@/lib/utils";

const YT = /(youtube\.com|youtu\.be)/i;

export function ProcessForm({ className, autoFocus = false, initialUrl = "" }: { className?: string; autoFocus?: boolean; initialUrl?: string }) {
  const router = useRouter();
  const errId = useId();
  const [url, setUrl] = useState(initialUrl);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ code?: string; message: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    const value = url.trim();
    if (!YT.test(value)) {
      setError({ message: "That doesn't look like a YouTube link. Paste a youtube.com or youtu.be URL." });
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch("/api/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: value }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setError({ code: json?.error?.code, message: json?.error?.message ?? "Something went wrong. Please try again." });
        setLoading(false);
        return;
      }
      router.push(`/video/${json.video.video_id}`);
    } catch {
      setError({ message: "Network problem. Check your connection and try again." });
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className={cn("space-y-3", className)} noValidate>
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Link2 className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            type="text"
            inputMode="url"
            autoFocus={autoFocus}
            autoComplete="off"
            placeholder="Paste a YouTube video link here…"
            aria-label="YouTube link"
            aria-invalid={!!error || undefined}
            aria-describedby={error ? errId : undefined}
            value={url}
            disabled={loading}
            onChange={(e) => { setUrl(e.target.value); if (error) setError(null); }}
            className="h-12 w-full rounded-xl border border-input bg-card pl-11 pr-3 text-base transition-colors placeholder:text-muted-foreground hover:border-ring/50 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 disabled:opacity-60 aria-[invalid=true]:border-destructive md:text-[15px]"
          />
        </div>
        <Button type="submit" size="lg" className="h-12 rounded-xl px-6" loading={loading} disabled={!url.trim()}>
          {!loading && <Sparkles aria-hidden />}
          {loading ? "Analyzing…" : "Analyze video"}
        </Button>
      </div>
      {loading && (
        <div role="status" className="flex items-center gap-3 rounded-xl bg-accent/70 px-4 py-3 text-sm text-accent-foreground animate-in fade-in duration-200">
          <span className="relative flex size-2.5"><span className="absolute inline-flex size-full animate-ping rounded-full bg-primary/60" /><span className="relative inline-flex size-2.5 rounded-full bg-primary" /></span>
          Reading the transcript and writing your summary. This usually takes 10 to 30 seconds. Keep this page open.
        </div>
      )}
      {error && (
        <p id={errId} role="alert" className="flex items-start gap-2 text-sm text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            {error.message}{" "}
            {PAYMENTS_ENABLED && (error.code === "INSUFFICIENT_CREDITS" || error.code === "UPGRADE_REQUIRED") && (
              <Link href="/pricing" className="font-medium underline">See plans</Link>
            )}
          </span>
        </p>
      )}
    </form>
  );
}
