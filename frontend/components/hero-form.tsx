"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Landing-page URL box. Hands the link to the real /new flow (signing in first if needed). */
export function HeroForm({ signedIn }: { signedIn: boolean }) {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);

  function go(e: React.FormEvent) {
    e.preventDefault();
    const value = url.trim();
    if (value && !/(youtube\.com|youtu\.be)/i.test(value)) {
      setError("Paste a youtube.com or youtu.be link.");
      return;
    }
    const target = value ? `/new?url=${encodeURIComponent(value)}` : "/new";
    router.push(signedIn ? target : `/login?next=${encodeURIComponent(target)}`);
  }

  return (
    <form onSubmit={go} className="w-full max-w-xl space-y-2" noValidate>
      <div className="flex flex-col gap-2 rounded-2xl border bg-card p-2 shadow-[var(--shadow-card)] sm:flex-row">
        <div className="relative flex-1">
          <Link2 className="pointer-events-none absolute left-3 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            value={url}
            onChange={(e) => { setUrl(e.target.value); setError(null); }}
            inputMode="url"
            autoComplete="off"
            placeholder="Paste a YouTube URL (e.g. https://youtube.com/watch?v=…)"
            aria-label="YouTube URL"
            aria-invalid={!!error || undefined}
            className="h-12 w-full rounded-xl bg-transparent pl-10 pr-3 text-[15px] outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
          />
        </div>
        <Button type="submit" size="lg" className="h-12 rounded-xl">Analyze video <ArrowRight /></Button>
      </div>
      {error && <p role="alert" className="px-2 text-sm text-destructive">{error}</p>}
    </form>
  );
}
