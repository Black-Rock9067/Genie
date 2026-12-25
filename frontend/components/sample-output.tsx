"use client";
import { Linkedin } from "@/components/icons";
import { useState } from "react";
import { BookOpen, Check, FileText, MessageSquare, PenLine, ScrollText } from "lucide-react";
import { cn } from "@/lib/utils";

const SAMPLES = [
  {
    id: "summary", label: "Summary", icon: FileText,
    body: (
      <>
        <p>A practical, science-backed guide to building good habits and breaking bad ones. The video explains the habit loop, why it works, and the actionable strategies that make positive habits stick.</p>
        <ul className="mt-4 space-y-2.5">
          {["Habits follow a simple loop: cue, routine, reward.", "Design your environment so good habits become the default.", "Focus on consistency, not motivation."].map((t) => (
            <li key={t} className="flex gap-2.5"><span className="mt-1 flex size-4 shrink-0 items-center justify-center rounded-full bg-success-soft text-success"><Check className="size-2.5" strokeWidth={3} /></span>{t}</li>
          ))}
        </ul>
      </>
    ),
  },
  {
    id: "notes", label: "Study notes", icon: BookOpen,
    body: (
      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">The habit loop</p>
        <ul className="space-y-2"><li>• Cue: the trigger that starts the behaviour.</li><li>• Routine: the behaviour itself.</li><li>• Reward: the payoff that makes you repeat it.</li></ul>
        <p className="pt-2 text-xs font-semibold uppercase tracking-wider text-primary">Making it stick</p>
        <ul className="space-y-2"><li>• Start with a version so small it feels easy.</li><li>• Attach the new habit to one you already have.</li></ul>
      </div>
    ),
  },
  {
    id: "post", label: "LinkedIn post", icon: Linkedin,
    body: (
      <div className="space-y-3">
        <p className="font-semibold">Motivation gets you started. Systems keep you going.</p>
        <p>I just broke down a science-backed guide to habits. Three ideas I&apos;m taking with me:</p>
        <ul className="space-y-1.5"><li>→ Every habit runs on cue, routine, reward.</li><li>→ Shape your environment before you rely on willpower.</li><li>→ Start tiny. Consistency beats intensity.</li></ul>
        <p>What&apos;s one habit you&apos;re building this month?</p>
        <p className="text-primary">#habits #productivity #learning</p>
      </div>
    ),
  },
  {
    id: "blog", label: "Blog post", icon: PenLine,
    body: (
      <div className="space-y-3">
        <p className="text-lg font-bold">Why Small Habits Beat Big Goals</p>
        <p>Most of us try to change by force of will. The research says there&apos;s a better way: build a loop that runs on its own.</p>
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">Start with the cue</p>
        <p>Every habit begins with a trigger. Make the good cue obvious and the bad one invisible…</p>
      </div>
    ),
  },
  {
    id: "transcript", label: "Transcript", icon: ScrollText,
    body: <p className="text-muted-foreground">So today we&apos;re going to talk about habits, and specifically why most people fail at building them. The first thing to understand is that a habit is just an automatic behaviour that your brain has learned to run without thinking about it. Every habit, good or bad, follows the same three-part loop…</p>,
  },
  {
    id: "chat", label: "AI chat", icon: MessageSquare,
    body: (
      <div className="space-y-3">
        <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-accent px-4 py-2.5 text-accent-foreground">What are the key steps to build a lasting habit?</p>
        <div className="max-w-[90%] space-y-1.5">
          <p>The video outlines four steps:</p>
          <ol className="list-inside list-decimal space-y-1"><li>Start small with a tiny version of the habit.</li><li>Attach it to an existing routine.</li><li>Make it easy to do.</li><li>Track it and celebrate small wins.</li></ol>
          <p className="text-muted-foreground">The main idea is consistency, not perfection.</p>
        </div>
      </div>
    ),
  },
] as const;

/** Interactive example on the landing page: switch between the output types youtube-bot creates (sample content). */
export function SampleOutput() {
  const [active, setActive] = useState<(typeof SAMPLES)[number]["id"]>("summary");
  const current = SAMPLES.find((s) => s.id === active)!;
  return (
    <div className="grid gap-4 overflow-hidden rounded-2xl border bg-card p-3 shadow-[var(--shadow-card)] md:grid-cols-[220px_1fr] md:p-4">
      <div role="tablist" aria-label="Output types" aria-orientation="vertical" className="scroll-thin flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
        {SAMPLES.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            role="tab"
            id={`tab-${id}`}
            aria-selected={active === id}
            aria-controls="sample-panel"
            tabIndex={active === id ? 0 : -1}
            type="button"
            onClick={() => setActive(id)}
            onKeyDown={(e) => {
              const i = SAMPLES.findIndex((s) => s.id === active);
              const n = e.key === "ArrowDown" || e.key === "ArrowRight" ? i + 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? i - 1 : null;
              if (n === null) return;
              e.preventDefault();
              const next = SAMPLES[(n + SAMPLES.length) % SAMPLES.length];
              setActive(next.id);
              document.getElementById(`tab-${next.id}`)?.focus();
            }}
            className={cn("flex shrink-0 items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors", active === id ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}
          >
            <Icon className="size-4" aria-hidden /> {label}
          </button>
        ))}
      </div>
      <div id="sample-panel" role="tabpanel" aria-labelledby={`tab-${active}`} className="min-h-72 rounded-xl border bg-background p-5 text-[15px] leading-7 sm:p-6">
        <div key={active} className="animate-in fade-in duration-200">{current.body}</div>
        <p className="mt-5 border-t pt-3 text-xs text-muted-foreground">Sample output. Yours is generated from the video you paste.</p>
      </div>
    </div>
  );
}
