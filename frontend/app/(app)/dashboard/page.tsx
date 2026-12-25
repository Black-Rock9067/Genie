import Link from "next/link";
import { ArrowRight, BookOpen, Clapperboard, FileText, MessageSquare, PenLine, Play, Sparkles, Zap } from "lucide-react";
import { firstName, getAccount, getLibrary, getUser } from "@/lib/app-data";
import { formatDate } from "@/lib/plan";
import { clock, timeAgo } from "@/lib/format";
import { CREDIT_MINUTES, FREE_CREDITS, FREE_MAX_MINUTES, MAX_VIDEO_MINUTES, PRO_MONTHLY_CREDITS } from "@/lib/limits";
import { PAYMENTS_ENABLED } from "@/lib/site";
import { ProcessForm } from "@/components/process-form";
import { VideoThumb } from "@/components/video-thumb";
import { VideoRowMenu } from "@/components/video-row-menu";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Overview" };
export const dynamic = "force-dynamic";

const QUICK = [
  { icon: FileText, title: "Summarize videos", text: "Get key takeaways quickly", href: "/new" },
  { icon: BookOpen, title: "Create study notes", text: "Structured, easy to review", href: "/library?tab=notes" },
  { icon: PenLine, title: "Generate posts", text: "LinkedIn and blog ready", href: "/library?tab=posts" },
  { icon: MessageSquare, title: "Chat with the video", text: "Ask questions with sources", href: "/library?tab=conversations" },
] as const;

function greeting() {
  const hour = Number(new Date().toLocaleString("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }));
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

export default async function Dashboard() {
  const user = await getUser();
  const [{ plan, credits, cancelScheduled, periodEnd }, library] = await Promise.all([getAccount(), getLibrary()]);
  const until = formatDate(periodEnd);
  const total = plan === "pro" ? PRO_MONTHLY_CREDITS : FREE_CREDITS;
  const pct = Math.max(0, Math.min(100, Math.round((credits / total) * 100)));
  const recent = library.slice(0, 4);
  const first = library.length === 0;

  const hint =
    plan === "pro"
      ? `1 credit covers ${CREDIT_MINUTES} minutes. Videos up to ${MAX_VIDEO_MINUTES} minutes.`
      : credits > 0
        ? `${credits} free ${credits === 1 ? "video" : "videos"} left, up to ${FREE_MAX_MINUTES} minutes each.`
        : `You've used your free videos. ${PAYMENTS_ENABLED ? "Upgrade to Pro to process more." : "Paid plans are coming soon."}`;

  return (
    <div className="space-y-8">
      <header>
        <p className="text-lg text-muted-foreground">{greeting()}, {firstName(user)}!</p>
        <h1 className="mt-1 text-balance text-3xl font-bold tracking-tight sm:text-4xl">What would you like to learn today?</h1>
      </header>

      <Card className="p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-[#ff0033] text-white"><Play className="ml-0.5 size-3.5 fill-current" aria-hidden /></span>
          <h2 className="text-lg font-semibold">YouTube URL</h2>
        </div>
        <ProcessForm />
        <p className="mt-3 text-sm text-muted-foreground">{hint}</p>
      </Card>

      <section aria-label="Quick actions" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {QUICK.map(({ icon: Icon, title, text, href }) => (
          <Link key={title} href={href} className="group flex items-center gap-4 rounded-xl border bg-card p-4 shadow-[var(--shadow-card)] transition-all duration-150 hover:-translate-y-0.5 hover:border-ring/40 hover:shadow-[var(--shadow-pop)]">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-accent text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground"><Icon className="size-5" aria-hidden /></span>
            <span className="min-w-0">
              <span className="block font-semibold">{title}</span>
              <span className="block text-sm text-muted-foreground">{text}</span>
            </span>
          </Link>
        ))}
      </section>

      <section aria-label="Usage" className="grid gap-4 sm:grid-cols-3">
        <Card className="flex items-center gap-4 p-5">
          <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-primary"><Clapperboard className="size-5" aria-hidden /></span>
          <div><p className="text-2xl font-bold leading-none tabular-nums">{library.length}</p><p className="mt-1 text-sm text-muted-foreground">Videos analysed</p></div>
        </Card>
        <Card className="flex items-center gap-4 p-5 sm:col-span-2">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-primary"><Zap className="size-5" aria-hidden /></span>
          <div className="min-w-0 flex-1">
            <p className="text-2xl font-bold leading-none tabular-nums">{credits} <span className="text-sm font-normal text-muted-foreground">{credits === 1 ? "credit" : "credits"} left · {until ? (cancelScheduled ? `Pro ends ${until}` : `Resets ${until}`) : plan === "pro" ? "Pro plan" : "Free plan"}</span></p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-[width] duration-700" style={{ width: `${pct}%` }} /></div>
          </div>
          {PAYMENTS_ENABLED && plan === "free" && <Button asChild variant="soft" size="sm" className="shrink-0"><Link href="/pricing">Upgrade</Link></Button>}
        </Card>
      </section>

      <section aria-labelledby="recent" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 id="recent" className="text-xl font-semibold">Recent activity</h2>
          {!first && <Link href="/library" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">View library <ArrowRight className="size-4" aria-hidden /></Link>}
        </div>

        {first ? (
          <Card className="p-6 sm:p-8">
            <div className="flex flex-col gap-6 md:flex-row md:items-center">
              <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-accent text-primary"><Sparkles className="size-7" aria-hidden /></span>
              <div className="flex-1">
                <h3 className="text-lg font-semibold">Welcome to youtube-bot. Let&apos;s analyse your first video.</h3>
                <ol className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
                  {[["1", "Paste a link", "Any public YouTube video with captions."], ["2", "Wait a few seconds", "We read the transcript and write your summary."], ["3", "Explore", "Switch between notes, posts, transcript and chat."]].map(([n, t, d]) => (
                    <li key={n} className="flex gap-3">
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{n}</span>
                      <span><span className="block font-medium">{t}</span><span className="text-muted-foreground">{d}</span></span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </Card>
        ) : (
          <Card className="divide-y overflow-hidden">
            {recent.map((v) => (
              <div key={v.videoId} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:flex-nowrap">
                <Link href={`/video/${v.videoId}`} className="group flex min-w-0 flex-1 items-center gap-4">
                  <VideoThumb videoId={v.videoId} className="aspect-video w-28 shrink-0 rounded-lg sm:w-32">
                    <span className="absolute bottom-1.5 right-1.5 z-10 rounded bg-black/75 px-1.5 py-0.5 text-[11px] font-medium text-white">{clock(v.durationSeconds)}</span>
                  </VideoThumb>
                  <span className="min-w-0">
                    <span className="line-clamp-2 font-semibold leading-snug group-hover:text-primary">{v.title}</span>
                    <span className="mt-1 block text-sm text-muted-foreground">Processed {timeAgo(v.createdAt).toLowerCase()}</span>
                  </span>
                </Link>
                <div className="ml-auto hidden items-center gap-2 lg:flex">
                  {([["summary", "Summary", FileText, "bg-accent text-accent-foreground"], ["notes", "Notes", BookOpen, "bg-success-soft text-success"]] as const).map(([t, l, Icon, cls]) =>
                    v.outputs.includes(t) ? (
                      <Link key={t} href={`/video/${v.videoId}?tab=${t}`} className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-opacity hover:opacity-80 ${cls}`}><Icon className="size-4" aria-hidden /> {l}</Link>
                    ) : null
                  )}
                  <Link href={`/video/${v.videoId}?tab=chat`} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-success-soft px-3 text-sm font-medium text-success transition-opacity hover:opacity-80"><MessageSquare className="size-4" aria-hidden /> Chat</Link>
                </div>
                <Button asChild variant="outline" size="sm"><Link href={`/video/${v.videoId}`}>Open</Link></Button>
                <VideoRowMenu videoId={v.videoId} title={v.title} />
              </div>
            ))}
          </Card>
        )}
      </section>
    </div>
  );
}
