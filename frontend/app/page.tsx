import Link from "next/link";
import { ArrowRight, BookOpen, Briefcase, Check, ChevronDown, GraduationCap, Link2, Lock, Sparkles, Video as VideoIcon, WandSparkles, Wand2 } from "lucide-react";
import { getOptionalUser } from "@/lib/current-user";
import { LoginForm } from "@/components/login-form";
import { PAYMENTS_ENABLED, SITE_NAME, SITE_URL } from "@/lib/site";
import { PricingCards } from "@/components/pricing-cards";
import { getBilling } from "@/lib/region";
import { FREE_CREDITS, FREE_MAX_MINUTES, MAX_VIDEO_MINUTES } from "@/lib/limits";
import { HeroPreview } from "@/components/hero-preview";
import { HeroForm } from "@/components/hero-form";
import { SampleOutput } from "@/components/sample-output";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

// Only the home page points search engines at the site root; other pages keep their own address.
export const metadata = { alternates: { canonical: "/" } };

const STEPS = [
  { icon: Link2, title: "Paste the link", text: "Add any public YouTube video with captions." },
  { icon: WandSparkles, title: "Analyze with AI", text: "We read the transcript and understand the content." },
  { icon: BookOpen, title: "Get useful outputs", text: "Summary, study notes, posts and a chat assistant." },
];

const USE_CASES = [
  { icon: GraduationCap, title: "Students", text: "Turn lectures and tutorials into clear notes, quick summaries and revision material." },
  { icon: VideoIcon, title: "Creators", text: "Repurpose video insights into ready-to-edit LinkedIn posts, blog drafts and content ideas." },
  { icon: Briefcase, title: "Professionals", text: "Stay on top of industry talks, research and expert insights without watching every minute." },
];

const FAQ = [
  ["How does Genie work?", "Paste a YouTube link. Genie fetches the video's transcript, then uses AI to write a summary, study notes, a LinkedIn post and a blog post, and lets you chat with the video."],
  ["Is the AI answer really based on the video?", "Outputs and chat answers are generated from the video's transcript, not from the open web. AI can still make mistakes, so review anything important before you publish it."],
  ["What types of videos work best?", `Public YouTube videos that have captions (including auto-generated ones). Up to ${PAYMENTS_ENABLED ? `${FREE_MAX_MINUTES} minutes on Free and ${MAX_VIDEO_MINUTES} minutes on Pro` : `${FREE_MAX_MINUTES} minutes`}.`],
  ["What do I get for free?", `${FREE_CREDITS} videos, once, when you sign up. Re-opening a video you already processed never costs anything.`],
  ...(PAYMENTS_ENABLED ? [["Can I upgrade or cancel anytime?", "Yes. Upgrade from the pricing page and cancel whenever you like. See the refund policy for details."]] : []),
  ["Is my data safe and private?", "Your library and conversations are only visible to your account, and we only process the video links you submit. Contact us any time to ask for your data to be deleted."],
];

// Structured data so search engines can show Genie as a free web app.
const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: SITE_NAME,
  url: SITE_URL,
  applicationCategory: "ProductivityApplication",
  operatingSystem: "Web",
  description: "Paste a YouTube link and get a summary, study notes, a LinkedIn/blog post and a chat with the video.",
  offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
};

export default async function Home() {
  const user = await getOptionalUser();
  const region = await getBilling();
  const signedIn = !!user;
  const cta = signedIn ? "/dashboard" : "/login";
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD).replace(/</g, "\\u003c") }} />
      <SiteHeader signedIn={signedIn} />
      <main>
        {/* Hero */}
        <section className="hero-glow">
          <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-12 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:pb-24 lg:pt-20">
            <div className="flex min-w-0 flex-col items-start gap-6">
              <p className="inline-flex items-center gap-2 rounded-full border bg-card px-3.5 py-1.5 text-xs font-semibold text-accent-foreground shadow-xs">
                <Sparkles className="size-3.5 text-primary" aria-hidden /> 2 videos free
                <span className="hidden text-muted-foreground sm:inline">· YouTube to knowledge, powered by AI</span>
              </p>
              <h1 className="text-balance text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.4rem]">
                Turn any YouTube video into <span className="text-primary">notes, posts and chat.</span>
              </h1>
              <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
                Get clear summaries, structured study notes, ready-to-use LinkedIn and blog posts, and a chat assistant that answers from the video itself.
              </p>
              <HeroForm signedIn={signedIn} />
              <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
                {["Instant summaries", "Study-ready notes", "AI chat from the transcript"].map((t) => (
                  <li key={t} className="flex items-center gap-1.5"><Check className="size-4 text-success" strokeWidth={3} aria-hidden /> {t}</li>
                ))}
              </ul>
            </div>
            <HeroPreview />
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6">
          <SectionHead eyebrow="Simple and fast" title="How Genie works" text="Turn a YouTube video into useful, actionable content in three easy steps." />
          <ol className="mt-10 grid gap-4 md:grid-cols-3">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="relative flex gap-4 rounded-2xl border bg-card p-5 shadow-[var(--shadow-card)]">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-accent text-primary"><Icon className="size-6" aria-hidden /></span>
                <div>
                  <h3 className="font-semibold"><span className="text-primary">{i + 1}.</span> {title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Interactive example */}
        <section id="outputs" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6">
          <SectionHead eyebrow="All-in-one outputs" title="Get more from every video" text="Multiple content formats, tailored for learning, creating and sharing. Try the tabs." />
          <div className="mt-10"><SampleOutput /></div>
        </section>

        {/* Use cases */}
        <section id="use-cases" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6">
          <SectionHead eyebrow="Use cases" title="Built for different goals" text="Whether you're learning, creating or working, Genie helps you do more with video content." />
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {USE_CASES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-2xl border bg-card p-6 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-pop)]">
                <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-primary"><Icon className="size-5" aria-hidden /></span>
                <h3 className="mt-4 text-lg font-semibold">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Trust */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid gap-8 rounded-2xl border bg-card p-6 shadow-[var(--shadow-card)] sm:p-8 md:grid-cols-2">
            <div>
              <h2 className="flex items-center gap-2.5 text-xl font-semibold"><Wand2 className="size-5 text-primary" aria-hidden /> Source-grounded</h2>
              <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
                {["Everything is generated from the video's own transcript.", "Chat answers come only from what was said in the video.", "You can read the full transcript next to every output."].map((t) => <li key={t} className="flex gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-success" strokeWidth={3} aria-hidden />{t}</li>)}
              </ul>
            </div>
            <div className="md:border-l md:pl-8">
              <h2 className="flex items-center gap-2.5 text-xl font-semibold"><Lock className="size-5 text-primary" aria-hidden /> Your data stays yours</h2>
              <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
                {["We only process the video links you submit.", "Your library and conversations are visible only to your account.", "Ask us any time to delete your data."].map((t) => <li key={t} className="flex gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-success" strokeWidth={3} aria-hidden />{t}</li>)}
              </ul>
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="mx-auto max-w-4xl scroll-mt-20 px-4 py-16 sm:px-6">
          <SectionHead eyebrow="Pricing" title="Simple, transparent pricing" text="Start for free and upgrade when you need more." />
          <div className="mt-10">
            <PricingCards
              proPrice={region.price}
              symbol={region.symbol}
              freeCta={<Button asChild variant="outline" size="lg" className="w-full"><Link href={cta}>Get started free</Link></Button>}
              proCta={<Button asChild size="lg" className="w-full"><Link href={signedIn ? "/pricing" : "/login?next=/pricing"}>Upgrade to Pro <ArrowRight /></Link></Button>}
            />
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-16 sm:px-6">
          <h2 className="text-center text-3xl font-bold tracking-tight">Frequently asked questions</h2>
          <div className="mt-8 divide-y rounded-2xl border bg-card shadow-[var(--shadow-card)]">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-md font-medium focus-visible:outline-2 focus-visible:outline-ring">
                  {q}
                  <ChevronDown className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Final CTA */}
        <section className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
          <div className="grid items-center gap-8 overflow-hidden rounded-3xl bg-gradient-to-br from-[#2a2a8c] via-[#3b2fb8] to-[#5b3fd9] p-8 text-white sm:p-12 md:grid-cols-[1.1fr_1fr]">
            <div>
              <h2 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">Turn video knowledge into real value</h2>
              <p className="mt-3 max-w-md text-white/80">Try Genie today and get more from the YouTube videos you watch.</p>
              {signedIn && <Button asChild size="lg" className="mt-6 bg-white text-primary hover:bg-white/90"><Link href="/dashboard">Open dashboard <ArrowRight /></Link></Button>}
            </div>
            {!signedIn && (
              <div className="rounded-2xl bg-card p-6 text-card-foreground shadow-[var(--shadow-pop)]">
                <h2 className="text-lg font-semibold">Start free in 10 seconds</h2>
                <p className="mb-4 mt-1 text-sm text-muted-foreground">No card needed. An account is created automatically.</p>
                <LoginForm />
                <p className="mt-4 text-xs text-muted-foreground">By continuing you accept the <Link className="underline" href="/terms">Terms</Link> and <Link className="underline" href="/privacy">Privacy Policy</Link>.</p>
              </div>
            )}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

function SectionHead({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="mx-auto w-fit rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">{eyebrow}</p>
      <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
      <p className="mt-3 text-muted-foreground">{text}</p>
    </div>
  );
}
