import { BookOpen, Briefcase, GraduationCap, Mic, Newspaper, Presentation } from "lucide-react";

const ITEMS = [
  [GraduationCap, "Lectures"], [Mic, "Podcasts"], [Presentation, "Conference talks"],
  [BookOpen, "Tutorials"], [Briefcase, "Interviews"], [Newspaper, "Explainers"],
] as const;

export function UseCaseMarquee() {
  const row = ITEMS.map(([Icon, label]) => (
    <li key={label} className="flex shrink-0 items-center gap-2 rounded-full border bg-card px-4 py-2 text-sm text-muted-foreground">
      <Icon className="size-4 text-primary" aria-hidden />{label}
    </li>
  ));
  return (
    <div className="marquee-mask overflow-hidden py-2" aria-label="Works great on lectures, podcasts, talks, tutorials, interviews and explainers">
      <ul className="marquee-track flex w-max gap-3" aria-hidden>{row}{row}</ul>
    </div>
  );
}
