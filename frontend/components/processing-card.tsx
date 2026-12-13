"use client";
import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { GenieMascot } from "@/components/genie-mascot";

const STEPS = ["Link checked", "Reading the transcript", "Writing the summary and notes", "Getting everything ready"];

/** Purely visual progress while the real request runs; steps advance on a timer. */
export function ProcessingCard() {
  const [active, setActive] = useState(1);
  useEffect(() => {
    const t = setInterval(() => setActive((a) => Math.min(a + 1, STEPS.length - 1)), 6000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="animate-in fade-in slide-in-from-bottom-2 rounded-2xl border bg-card p-6 text-center duration-500" role="status" aria-live="polite">
      <GenieMascot className="mx-auto w-28" />
      <h2 className="mt-2 text-xl font-bold">Your genie is reading the video…</h2>
      <p className="text-sm text-muted-foreground">Usually 10 to 30 seconds. Please keep this page open.</p>
      <ol className="mx-auto mt-5 max-w-sm space-y-2 text-left">
        {STEPS.map((s, i) => (
          <li key={s} className="flex items-center gap-3 rounded-xl border bg-background px-3.5 py-2.5 text-sm font-medium">
            {i < active ? (
              <span className="flex size-5 items-center justify-center rounded-full bg-emerald-500 text-white"><Check className="size-3" /></span>
            ) : i === active ? (
              <span className="size-5 animate-spin rounded-full border-[3px] border-accent border-t-primary" />
            ) : (
              <span className="size-5 rounded-full bg-accent" />
            )}
            <span className={i > active ? "text-muted-foreground" : ""}>{s}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
