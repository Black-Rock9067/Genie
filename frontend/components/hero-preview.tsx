import { BookOpen, Check, FileText, MessageSquare, PenLine, Play, ScrollText } from "lucide-react";
import { Linkedin } from "@/components/icons";

/** A static picture of the product for the landing page (sample content, not live data). */
export function HeroPreview() {
  const tabs = [[FileText, "Summary", true], [BookOpen, "Study notes"], [Linkedin, "LinkedIn"], [PenLine, "Blog"], [ScrollText, "Transcript"], [MessageSquare, "AI chat"]] as const;
  return (
    <div className="relative" role="img" aria-label="Preview of the youtube-bot video workspace with a summary and key takeaways">
      <div className="absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-br from-primary/15 via-transparent to-fuchsia-400/10 blur-2xl" aria-hidden />
      <div className="overflow-hidden rounded-2xl border bg-card shadow-[var(--shadow-pop)]">
        <div className="flex items-center gap-1.5 border-b bg-muted/50 px-4 py-2.5" aria-hidden>
          <span className="size-2.5 rounded-full bg-[#ff5f57]" /><span className="size-2.5 rounded-full bg-[#febc2e]" /><span className="size-2.5 rounded-full bg-[#28c840]" />
          <span className="ml-3 text-xs font-medium text-muted-foreground">Video workspace</span>
        </div>
        <div className="space-y-4 p-4 sm:p-5" aria-hidden>
          <div className="flex gap-3">
            <div className="relative flex aspect-video w-32 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-700 sm:w-40">
              <span className="flex size-9 items-center justify-center rounded-full bg-white/95 text-primary"><Play className="ml-0.5 size-4 fill-current" /></span>
              <span className="absolute bottom-1.5 right-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-white">14:28</span>
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold leading-snug">How to Build Better Habits (Science-Backed Guide)</p>
              <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-medium text-success"><Check className="size-3" strokeWidth={3} /> Processed</p>
            </div>
          </div>
          <div className="flex gap-1 overflow-hidden border-b">
            {tabs.map(([Icon, label, active]) => (
              <span key={label} className={`-mb-px flex shrink-0 items-center gap-1.5 border-b-2 px-2.5 py-2 text-xs font-medium ${active ? "border-primary text-primary" : "border-transparent text-muted-foreground"}`}><Icon className="size-3.5" />{label}</span>
            ))}
          </div>
          <div className="space-y-3">
            <p className="text-sm font-semibold">Video summary</p>
            <p className="text-[13px] leading-6 text-muted-foreground">A practical guide to building good habits and breaking bad ones. It explains the habit loop, why it works, and the small strategies that make new behaviours stick.</p>
            <ul className="space-y-2 text-[13px]">
              {["Habits follow a simple loop: cue, routine, reward.", "Make good habits easier and bad habits harder.", "Focus on consistency, not motivation."].map((t) => (
                <li key={t} className="flex gap-2"><span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-success-soft text-success"><Check className="size-2.5" strokeWidth={3} /></span>{t}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">Sample output</p>
    </div>
  );
}
