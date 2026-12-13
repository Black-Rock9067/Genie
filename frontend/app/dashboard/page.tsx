import Link from "next/link";
import { Clapperboard, Play, Sparkles, Zap } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDate, getProfile } from "@/lib/plan";
import { CREDIT_MINUTES, FREE_CREDITS, FREE_MAX_MINUTES, MAX_VIDEO_MINUTES, PRO_MONTHLY_CREDITS } from "@/lib/limits";
import { PAYMENTS_ENABLED } from "@/lib/site";
import { AppHeader } from "@/components/app-header";
import { GenieMascot } from "@/components/genie-mascot";
import { ProcessForm } from "@/components/process-form";
import { VideoThumb } from "@/components/video-thumb";

export const metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

type Row = { created_at: string; videos: { video_id: string; title: string; duration_seconds: number } | null };

function ago(iso: string) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return formatDate(iso) ?? "";
}

export default async function Dashboard() {
  const user = await requireUser();
  const supabase = await createClient();
  const [{ plan, credits, cancelScheduled, periodEnd }, { data }] = await Promise.all([
    getProfile(user.id),
    supabase.from("usage").select("created_at, videos(video_id,title,duration_seconds)").order("created_at", { ascending: false }).limit(50),
  ]);
  const rows = ((data ?? []) as unknown as Row[]).filter((r) => r.videos);
  const until = formatDate(periodEnd);
  const renewal = until ? (cancelScheduled ? `Pro ends ${until}` : `Resets ${until}`) : plan === "pro" ? "Pro plan" : "Free plan";
  const total = plan === "pro" ? PRO_MONTHLY_CREDITS : FREE_CREDITS;
  const pct = Math.max(0, Math.min(100, Math.round((credits / total) * 100)));
  const name = (user.user_metadata?.full_name as string | undefined)?.split(" ")[0] ?? user.email?.split("@")[0] ?? "there";
  const first = rows.length === 0;

  const hint =
    plan === "pro"
      ? `1 credit covers ${CREDIT_MINUTES} minutes. Videos up to ${MAX_VIDEO_MINUTES} minutes.`
      : credits > 0
        ? `${credits} free ${credits === 1 ? "video" : "videos"} left, up to ${FREE_MAX_MINUTES} minutes each.`
        : `You've used your free videos. ${PAYMENTS_ENABLED ? "Upgrade to Pro to process more." : "Paid plans are coming soon."}`;

  return (
    <>
      <AppHeader plan={plan} credits={credits} email={user.email ?? undefined} />
      <main className="relative mx-auto max-w-5xl px-4 pb-16 pt-8">
        <div aria-hidden className="pointer-events-none absolute left-1/2 top-[-4rem] -z-10 h-[280px] w-[600px] -translate-x-1/2 rounded-full bg-primary/15 blur-[100px]" />

        <section className="grid items-center gap-4 md:grid-cols-[1fr_200px]">
          <div className="space-y-4">
            <h1 className="text-balance text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
              {first ? "Welcome to Genie! Let's make your " : `Hey ${name}! What should we `}
              <span className="bg-gradient-to-r from-primary to-fuchsia-500 bg-clip-text text-transparent">{first ? "first wish." : "unlock today?"}</span>
            </h1>
            <p className="text-muted-foreground">Paste a YouTube link and get a summary, study notes, a post and a chat in seconds.</p>
            <ProcessForm />
            <p className="text-sm text-muted-foreground">{hint}</p>
          </div>
          <GenieMascot className="mx-auto hidden w-44 md:block" />
        </section>

        <section className="mt-8 grid gap-3 sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-2xl border bg-card p-4 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/10">
            <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-primary"><Clapperboard className="size-5" aria-hidden /></span>
            <div><p className="text-2xl font-bold leading-none">{rows.length}</p><p className="text-xs text-muted-foreground">Videos unlocked</p></div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border bg-card p-4 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/10 sm:col-span-2">
            <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-primary"><Zap className="size-5" aria-hidden /></span>
            <div className="flex-1">
              <p className="text-2xl font-bold leading-none">{credits} {credits === 1 ? "credit" : "credits"} <span className="text-xs font-normal text-muted-foreground">· {renewal}</span></p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-accent"><div className="meter-grow h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500" style={{ width: `${pct}%` }} /></div>
            </div>
            {PAYMENTS_ENABLED && plan === "free" && <Link href="/pricing" className="shrink-0 text-sm font-medium text-primary">Upgrade</Link>}
          </div>
        </section>

        <section className="mt-10 space-y-4">
          <h2 className="flex items-baseline justify-between text-lg font-semibold">
            Your library <span className="text-sm font-normal text-muted-foreground">{rows.length} {rows.length === 1 ? "video" : "videos"}</span>
          </h2>
          {rows.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed bg-card/50 p-10 text-center">
              <Sparkles className="mx-auto size-8 text-primary" aria-hidden />
              <p className="mt-3 font-semibold">Your library is empty</p>
              <p className="text-sm text-muted-foreground">Nothing here yet. Paste a link above to get started. Videos you unlock will show up here.</p>
            </div>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {rows.map((r, i) => (
                <li key={r.videos!.video_id} className="animate-in fade-in slide-in-from-bottom-3 fill-mode-both duration-500 motion-reduce:animate-none" style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}>
                  <Link href={`/video/${r.videos!.video_id}`} className="group block overflow-hidden rounded-2xl border bg-card transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-primary/15">
                    <VideoThumb videoId={r.videos!.video_id} className="aspect-video">
                      <span className="absolute left-1/2 top-1/2 z-10 flex size-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-white/20 text-white backdrop-blur transition-transform group-hover:scale-110">
                        <Play className="size-4 fill-current" aria-hidden />
                      </span>
                      <span className="absolute bottom-2 right-2 z-10 rounded-md bg-black/70 px-1.5 py-0.5 text-[11px] font-medium text-white">
                        {Math.max(1, Math.round(r.videos!.duration_seconds / 60))} min
                      </span>
                    </VideoThumb>
                    <div className="p-4">
                      <h3 className="line-clamp-2 text-sm font-semibold leading-snug">{r.videos!.title}</h3>
                      <p className="mt-2 text-xs text-muted-foreground">{ago(r.created_at)}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}
