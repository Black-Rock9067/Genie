import Link from "next/link";
import { ArrowRight, Check, FileText, PenLine, MessageSquare, ListChecks, Sparkles, ShieldCheck, Zap, Link2 } from "lucide-react";
import { getOptionalUser } from "@/lib/current-user";
import { LoginForm } from "@/components/login-form";
import { PAYMENTS_ENABLED } from "@/lib/site";
import { PricingCards } from "@/components/pricing-cards";
import { FREE_CREDITS, FREE_MAX_MINUTES, MAX_VIDEO_MINUTES } from "@/lib/limits";
import { HeroPreview } from "@/components/hero-preview";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { GenieMascot } from "@/components/genie-mascot";
import { SITE_URL } from "@/lib/site";
import { Button } from "@/components/ui/button";
import { GradientButton } from "@/components/ui/gradient-button";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

const STEPS = [
  { icon: Link2, title: "Paste a link", text: "Any public YouTube video with captions." },
  { icon: Zap, title: "We read the transcript", text: "Fast, and cached, so repeat videos are instant." },
  { icon: Sparkles, title: "Get your content", text: "Summary, notes and a post — then chat with the video." },
];

const TRUST = ["No card needed", "Works with auto-captions", "Re-opening a video is free", "Answers only from the transcript"];

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Genie",
  url: SITE_URL,
  applicationCategory: "ProductivityApplication",
  operatingSystem: "Web",
  description: "Paste a YouTube link and get a summary, study notes, a LinkedIn/blog post and a chat with the video.",
  offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
};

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
  const eyebrow = "text-xs font-semibold uppercase tracking-[0.14em] text-primary";
  const card = "group relative overflow-hidden rounded-2xl border bg-card p-6 transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl hover:shadow-primary/10";
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <SiteHeader signedIn={!!user} />
      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <div className="hero-grid absolute inset-0" />
            <div className="absolute left-[10%] top-[-8rem] h-[380px] w-[620px] rounded-full bg-primary/20 blur-[120px]" />
            <div className="absolute right-[-6rem] top-24 h-[320px] w-[420px] rounded-full bg-fuchsia-400/15 blur-[120px]" />
          </div>
          <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-14 px-4 pb-20 pt-14 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,1fr)] lg:gap-10 lg:pb-28 lg:pt-36">
            <div className="text-center lg:text-left">
              <p className={`${reveal} inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-background/80 px-3.5 py-1.5 text-xs font-medium text-primary shadow-sm backdrop-blur`}>
                <Sparkles className="size-3.5" aria-hidden />
                2 videos free
              </p>
              <h1 style={{ animationDelay: "80ms" }} className={`${reveal} mt-6 text-balance text-4xl font-extrabold leading-[1.06] tracking-tight sm:text-5xl xl:text-6xl`}>
                Turn any YouTube video into{" "}
                <span className="bg-gradient-to-r from-primary via-violet-500 to-fuchsia-500 bg-clip-text text-transparent">notes, a post, and a chat.</span>
              </h1>
              <p style={{ animationDelay: "160ms" }} className={`${reveal} mx-auto mt-6 max-w-xl text-pretty text-lg text-muted-foreground lg:mx-0 lg:text-xl`}>
                Paste a link. Get a summary, study notes and a ready-to-post LinkedIn draft — then ask the video questions.
              </p>
              <div style={{ animationDelay: "240ms" }} className={`${reveal} mt-9 flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row sm:gap-4 lg:justify-start`}>
                <GradientButton asChild size="lg" className="w-full sm:w-auto">
                  <Link href={cta}>{user ? "Go to dashboard" : "Get started free"} <ArrowRight /></Link>
                </GradientButton>
                <Button asChild size="lg" variant="outline" className="w-full rounded-xl bg-background/70 backdrop-blur sm:w-auto">
                  <a href="#demo">See an example</a>
                </Button>
              </div>
              <p style={{ animationDelay: "300ms" }} className={`${reveal} mt-4 text-sm text-muted-foreground`}>No card needed. Sign in with Google in seconds.</p>
            </div>
            <div id="demo" style={{ animationDelay: "300ms" }} className={`${reveal} relative mx-auto w-full max-w-xl scroll-mt-24 lg:max-w-none`}>
              <GenieMascot className="absolute -top-[7.25rem] right-2 z-10 hidden w-28 sm:block lg:right-0" />
              <HeroPreview />
            </div>
          </div>
        </section>

        {/* Trust strip */}
        <section aria-label="Highlights" className="border-y bg-muted/30">
          <ul className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-8 gap-y-3 px-4 py-5 text-sm font-medium text-muted-foreground">
            {TRUST.map((t) => (
              <li key={t} className="flex items-center gap-2"><Check className="size-4 text-primary" aria-hidden />{t}</li>
            ))}
          </ul>
        </section>

        {/* How it works */}
        <section id="how" className="mx-auto max-w-6xl scroll-mt-20 space-y-12 px-4 py-20">
          <div className="space-y-3 text-center">
            <p className={eyebrow}>How it works</p>
            <h2 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">From link to finished content in three steps</h2>
          </div>
          <ol className="relative grid gap-5 md:grid-cols-3">
            <div aria-hidden className="absolute left-[17%] right-[17%] top-[3.25rem] hidden h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent md:block" />
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className={card}>
                <div className="flex items-center justify-between">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-violet-500 text-white shadow-md shadow-primary/30"><Icon className="size-5" aria-hidden /></span>
                  <span className="text-4xl font-extrabold text-primary/10">0{i + 1}</span>
                </div>
                <p className="mt-5 text-lg font-semibold">{title}</p>
                <p className="mt-1.5 text-sm text-muted-foreground">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-20 bg-gradient-to-b from-accent/50 to-background">
          <div className="mx-auto max-w-6xl space-y-12 px-4 py-20">
            <div className="space-y-3 text-center">
              <p className={eyebrow}>Features</p>
              <h2 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">Everything from one link</h2>
              <p className="text-muted-foreground">One paste, four ways to use the video.</p>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map(({ icon: Icon, title, text }) => (
                <div key={title} className={card}>
                  <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 size-32 rounded-full bg-primary/10 blur-2xl transition-opacity group-hover:opacity-100 md:opacity-0" />
                  <span className="relative flex size-11 items-center justify-center rounded-xl bg-accent text-primary ring-1 ring-primary/15"><Icon className="size-5" aria-hidden /></span>
                  <p className="relative mt-5 text-lg font-semibold">{title}</p>
                  <p className="relative mt-1.5 text-sm text-muted-foreground">{text}</p>
                </div>
              ))}
            </div>
            <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground"><ShieldCheck className="size-4 text-primary" aria-hidden />Your library is private to your account.</p>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="mx-auto max-w-4xl scroll-mt-20 space-y-12 px-4 py-20">
          <div className="space-y-3 text-center">
            <p className={eyebrow}>Pricing</p>
            <h2 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">Simple pricing</h2>
            <p className="text-muted-foreground">Start free. Upgrade only when you need more.</p>
          </div>
          <PricingCards
            freeCta={<Button asChild variant="outline" className="w-full"><Link href={cta}>Start free</Link></Button>}
            proCta={<GradientButton asChild className="w-full"><Link href={user ? "/pricing" : "/login?next=/pricing"}>Go Pro</Link></GradientButton>}
          />
        </section>

        {/* FAQ */}
        <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 space-y-8 px-4 pb-20">
          <div className="space-y-3 text-center">
            <p className={eyebrow}>FAQ</p>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Questions</h2>
          </div>
          <div className="divide-y overflow-hidden rounded-2xl border bg-card shadow-sm">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group p-5 open:bg-accent/30">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium marker:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                  {q}
                  <span aria-hidden className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-lg leading-none text-primary transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Final call to action + sign-up */}
        <section className="px-4 pb-24">
          <div className="relative mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-10 overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#2a0f6b] via-[#4c1d95] to-[#6d3be8] px-6 py-14 text-white shadow-2xl shadow-primary/30 sm:px-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
            <div aria-hidden className="pointer-events-none absolute -left-24 -top-24 size-72 rounded-full bg-fuchsia-500/30 blur-[90px]" />
            <div aria-hidden className="pointer-events-none absolute -bottom-24 right-0 size-72 rounded-full bg-violet-300/20 blur-[90px]" />
            <div className="relative text-center lg:text-left">
              <GenieMascot className="mx-auto mb-4 w-24 lg:mx-0" />
              <h2 className="text-balance text-3xl font-extrabold tracking-tight sm:text-4xl">Make your first wish.</h2>
              <p className="mt-3 max-w-md text-violet-100/90 max-lg:mx-auto">Paste a YouTube link and your genie turns it into a summary, notes, a post and a chat.</p>
            </div>
            <Card className="relative border-white/20 shadow-xl">
              <CardContent className="space-y-4 p-6 text-foreground">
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
