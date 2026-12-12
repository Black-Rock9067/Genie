"use client";

import { useEffect, useRef, useState } from "react";
import { Link2, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

// Static example content only: nothing here calls the API or costs a credit.
const TABS = [
  {
    id: "summary",
    label: "Summary",
    text:
      "A practical guide to building habits that last. Tiny, consistent actions beat motivation, and the right environment makes good behaviour the easy one.\n\n- Start with a two-minute version of the habit\n- Attach it to something you already do daily\n- Track streaks, but never miss twice",
  },
  {
    id: "notes",
    label: "Study notes",
    text:
      "Why habits fail\n- The goal is too big to start\n- Motivation fades, systems stay\n\nThe method\n1. Shrink it to two minutes\n2. Anchor it to a daily routine\n3. Track streaks and never miss twice\n\nKey number: 2 minutes is the starting size",
  },
  {
    id: "post",
    label: "LinkedIn post",
    text:
      "Most people fail at habits because they aim too big.\n\nI just watched a 40-minute talk that changed how I think about it:\n\n- Make it tiny (two minutes)\n- Anchor it to an existing routine\n- Never miss twice\n\nWhat's one habit you could shrink today?\n\n#habits #productivity",
  },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function HeroPreview() {
  const [tab, setTab] = useState<TabId>("summary");
  const [running, setRunning] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  function run() {
    if (running) return;
    setRunning(true);
    timer.current = setTimeout(() => setRunning(false), 900);
  }

  const active = TABS.find((t) => t.id === tab)!;

  return (
    <div className="relative rounded-2xl border bg-card/60 p-2 shadow-2xl shadow-primary/10 backdrop-blur-xl sm:p-3">
      <div className="overflow-hidden rounded-xl border bg-background text-left">
        {/* window bar */}
        <div className="flex items-center justify-between border-b bg-muted/50 px-4 py-2.5">
          <div className="flex items-center gap-1.5" aria-hidden>
            <span className="size-2.5 rounded-full bg-border" />
            <span className="size-2.5 rounded-full bg-border" />
            <span className="size-2.5 rounded-full bg-border" />
          </div>
          <span className="rounded-md border bg-background px-2 py-0.5 text-[11px] font-medium text-muted-foreground">Example output</span>
        </div>

        <div className="space-y-4 p-4 sm:p-6">
          {/* link row */}
          <div className="flex flex-col gap-3 rounded-xl border bg-muted/30 p-3 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 items-center gap-2.5 text-sm text-muted-foreground">
              <Link2 className="size-4 shrink-0 text-primary" aria-hidden />
              <span className="truncate">youtube.com/watch?v=habits-that-last</span>
            </div>
            <button
              type="button"
              onClick={run}
              disabled={running}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-70"
            >
              {running ? (
                <>
                  <span className="size-3.5 animate-spin rounded-full border-2 border-primary-foreground/40 border-t-primary-foreground" aria-hidden />
                  Reading transcript…
                </>
              ) : (
                <>
                  <Sparkles className="size-3.5" aria-hidden />
                  Replay demo
                </>
              )}
            </button>
          </div>

          {/* tabs */}
          <div role="tablist" aria-label="Example outputs" className="flex flex-wrap gap-2">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  "rounded-md border px-3 py-1.5 text-xs font-medium transition-colors",
                  tab === t.id
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-border bg-muted/40 text-muted-foreground hover:text-foreground"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* output */}
          <div role="tabpanel" className="min-h-[190px] rounded-xl border bg-card p-4 text-sm leading-relaxed" aria-live="polite">
            {running ? (
              <div className="space-y-2.5" aria-label="Generating example">
                <div className="h-3 w-11/12 animate-pulse rounded bg-muted" />
                <div className="h-3 w-full animate-pulse rounded bg-muted" />
                <div className="h-3 w-4/5 animate-pulse rounded bg-muted" />
                <div className="h-3 w-2/3 animate-pulse rounded bg-muted" />
              </div>
            ) : (
              <p key={active.id} className="animate-in fade-in whitespace-pre-wrap duration-300">{active.text}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
