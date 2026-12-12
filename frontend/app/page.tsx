import Link from "next/link";
import { ArrowRight, Captions, FileText, Link2, ListChecks, MessageSquare, PenLine, Play, Sparkles, WandSparkles } from "lucide-react";
import { Reveal } from "@/components/reveal";
import { UseCaseMarquee } from "@/components/use-case-marquee";
import { getOptionalUser } from "@/lib/current-user";
import { LoginForm } from "@/components/login-form";
import { PAYMENTS_ENABLED } from "@/lib/site";
import { PricingCards } from "@/components/pricing-cards";
import { FREE_CREDITS, FREE_MAX_MINUTES, MAX_VIDEO_MINUTES } from "@/lib/limits";
import { HeroPreview } from "@/components/hero-preview";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { GradientButton } from "@/components/ui/gradient-button";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

const STEPS = [
  [Link2, "Paste a link", "Any public YouTube video with captions."],
  [Captions, "We read the transcript", "Fast, and cached, so repeat videos are instant."],
  [WandSparkles, "Get your content", "Summary, notes and a post — then chat with the video."],
] as const;

const FEATURES = [
  { icon: FileText, title: "Summary", text: "The key takeaways in under a minute of reading." },
  { icon: ListChecks, title: "Study notes", text: "Structured sections with definitions, steps and numbers." },
  { icon: PenLine, title: "LinkedIn / blog post", text: "A ready-to-edit draft with a hook and hashtags." },
  { icon: MessageSquare, title: "Chat with the video", text: "Answers come only from the transcript, never invented." },
];

const FAQ = [
  ["Which videos work?", `Public YouTube videos that have captions (including auto-generated ones). Up to ${PAYMENTS_ENABLED ? `${FREE_MAX_MINUTES} minutes on Free and ${MAX_VIDEO_MINUTES} minutes on Pro` : `${FREE_MAX_MINUTES} minutes`}.`],
  ["What do I get for free?", `${FREE_CREDITS} videos, once, when you sign up. Re-opening a video you already processed never costs anything.`],
  ...(PAYMENTS_ENABLED ? [["Can I cancel Pro?", "Yes, any time. See the refund policy for details."]] : []),
  ["Is the AI always right?", "No. Outputs are generated from the transcript and can contain mistakes — review before publishing."],
];

// Staggered entrance (tw-animate-css). Disabled automatically for reduced-motion users.
const reveal = "animate-in fade-in slide-in-from-bottom-3 fill-mode-both duration-700 motion-reduce:animate-none";

export default async function Home() {
  const user = await getOptionalUser();
  const cta = user ? "/dashboard" : "/login";
  return (
    <>
      <SiteHeader signedIn={!!user} />
      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <div className="hero-grid absolute inset-0" />
            <div className="absolute left-1/2 top-[-6rem] h-[340px] w-[640px] -translate-x-1/2 rounded-full bg-primary/20 blur-[110px]" />
          </div>
          <div className="mx-auto flex max-w-5xl flex-col items-center px-4 pb-16 pt-14 text-center md:pb-24 md:pt-20">
            <p className={`${reveal} inline-flex items-center gap-1.5 rounded-full border bg-background/70 px-3.5 py-1.5 text-xs font-medium text-primary backdrop-blur`}>
              <Sparkles className="size-3.5 ring-pulse rounded-full" aria-hidden />
              <span className="shimmer-text">2 videos free</span>
            </p>
            <h1 style={{ animationDelay: "80ms" }} className={`${reveal} mt-6 max-w-3xl text-balance text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl md:text-6xl`}>
              Turn any YouTube video into{" "}
              <span className="bg-gradient-to-r from-primary via-violet-500 to-fuchsia-500 bg-clip-text text-transparent">notes, a post, and a chat.</span>
            </h1>
            <p style={{ animationDelay: "160ms" }} className={`${reveal} mt-6 max-w-2xl text-pretty text-lg text-muted-foreground md:text-xl`}>
              Paste a link. Get a summary, study notes and a ready-to-post LinkedIn draft — then ask the video questions.
            </p>
            <div style={{ animationDelay: "240ms" }} className={`${reveal} mt-8 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row sm:gap-4`}>
              <GradientButton asChild size="lg" className="group w-full sm:w-auto">
                <Link href={cta}>{user ? "Go to dashboard" : "Get started free"} <ArrowRight className="transition-transform group-hover:translate-x-1" /></Link>
              </GradientButton>
              <Button asChild size="lg" variant="outline" className="w-full rounded-xl bg-background/70 backdrop-blur sm:w-auto">
                <a href="#demo">See an example</a>
              </Button>
            </div>
            <p style={{ animationDelay: "300ms" }} className={`${reveal} mt-4 text-xs text-muted-foreground`}>No card needed. Sign in with Google in seconds.</p>
            <div id="demo" style={{ animationDelay: "380ms" }} className={`${reveal} mt-12 w-full max-w-3xl scroll-mt-24 md:mt-16`}>
              <div className="relative">
                <div aria-hidden className="pointer-events-none absolute -left-4 -top-6 hidden sm:block"><span style={{ "--d": "0s", "--r": "-8deg" } as React.CSSProperties} className="float-y flex size-12 items-center justify-center rounded-2xl border bg-card text-red-500 shadow-lg"><Play className="size-5 fill-current" /></span></div>
                <div aria-hidden className="pointer-events-none absolute -right-5 top-10 hidden sm:block"><span style={{ "--d": "1.2s", "--r": "8deg" } as React.CSSProperties} className="float-y flex size-12 items-center justify-center rounded-2xl border bg-card text-primary shadow-lg"><MessageSquare className="size-5" /></span></div>
                <div aria-hidden className="pointer-events-none absolute -bottom-5 -left-6 hidden sm:block"><span style={{ "--d": "2.4s", "--r": "6deg" } as React.CSSProperties} className="float-y flex size-12 items-center justify-center rounded-2xl border bg-card text-fuchsia-500 shadow-lg"><PenLine className="size-5" /></span></div>
                <HeroPreview />
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 pb-4"><Reveal><UseCaseMarquee /></Reveal></section>

        {/* How it works */}
        <section className="mx-auto max-w-5xl space-y-10 px-4 py-14">
          <div className="space-y-2 text-center">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">How it works</h2>
            <p className="text-muted-foreground">From link to finished content in three steps.</p>
          </div>
          <ol className="relative grid gap-4 md:grid-cols-3">
            <div aria-hidden className="line-grow absolute left-[16%] right-[16%] top-9 hidden h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent md:block" />
            {STEPS.map(([Icon, t, d], i) => (
              <Reveal as="li" key={t} delay={i * 120} className="icon-wiggle relative space-y-3 rounded-2xl border bg-card p-5 transition-all hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10">
                <span className="relative flex size-9 items-center justify-center rounded-full bg-gradient-to-br from-primary to-violet-500 text-primary-foreground shadow-md shadow-primary/30"><Icon className="size-4" aria-hidden /><span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-background text-[10px] font-bold text-primary ring-1 ring-primary/30">{i + 1}</span></span>
                <div className="space-y-1"><p className="font-semibold">{t}</p><p className="text-sm text-muted-foreground">{d}</p></div>
              </Reveal>
            ))}
          </ol>
        </section>

        {/* Features */}
        <section className="mx-auto max-w-5xl space-y-10 px-4 pb-14">
          <div className="space-y-2 text-center">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Everything from one link</h2>
            <p className="text-muted-foreground">One paste, four ways to use the video.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, text }, i) => (
              <Reveal key={title} delay={i * 100} className="icon-wiggle group relative space-y-3 overflow-hidden rounded-2xl border bg-card p-5 transition-all hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10">
                <div aria-hidden className="pointer-events-none absolute -right-8 -top-8 size-24 rounded-full bg-primary/10 blur-2xl transition-opacity group-hover:opacity-100 md:opacity-0" />
                <span className="relative flex size-10 items-center justify-center rounded-xl bg-accent text-primary ring-1 ring-primary/10 transition-transform group-hover:scale-110"><Icon className="size-5" /></span>
                <p className="relative font-semibold">{title}</p>
                <p className="relative text-sm text-muted-foreground">{text}</p>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="mx-auto max-w-3xl space-y-8 px-4 pb-14 pt-2">
          <div className="space-y-2 text-center">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Simple pricing</h2>
            <p className="text-muted-foreground">Start free. Upgrade only when you need more.</p>
          </div>
          <PricingCards
            freeCta={<Button asChild variant="outline" className="w-full"><Link href={cta}>Start free</Link></Button>}
            proCta={<GradientButton asChild className="w-full"><Link href={user ? "/pricing" : "/login?next=/pricing"}>Go Pro</Link></GradientButton>}
          />
        </section>

        {/* FAQ */}
        <section className="mx-auto max-w-3xl space-y-4 px-4 pb-14">
          <h2 className="text-center text-2xl font-bold tracking-tight sm:text-3xl">Questions</h2>
          <div className="divide-y rounded-2xl border bg-card">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group p-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium marker:hidden [&::-webkit-details-marker]:hidden">
                  {q}
                  <span aria-hidden className="text-lg leading-none text-muted-foreground transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-2 text-sm text-muted-foreground">{a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Final call to action + sign-up */}
        <section className="relative overflow-hidden px-4 pb-20 pt-6">
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-full bg-gradient-to-t from-accent/60 to-transparent" />
          <div className="mx-auto max-w-md">
            <Card className="shadow-xl shadow-primary/10">
              <CardContent className="space-y-4 p-6">
                {user ? (
                  <>
                    <h2 className="text-lg font-semibold">Welcome back</h2>
                    <GradientButton asChild size="lg" className="w-full"><Link href="/dashboard">Go to dashboard</Link></GradientButton>
                  </>
                ) : (
                  <>
                    <h2 className="text-lg font-semibold">Start free in 10 seconds</h2>
                    <LoginForm />
                    <p className="text-xs text-muted-foreground">No card needed. By continuing you accept the <Link className="underline" href="/terms">Terms</Link> and <Link className="underline" href="/privacy">Privacy Policy</Link>.</p>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
