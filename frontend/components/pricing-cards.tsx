import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { PAYMENTS_ENABLED } from "@/lib/site";
import { CREDIT_MINUTES, FREE_CREDITS, FREE_MAX_MINUTES, MAX_VIDEO_MINUTES, PRO_MONTHLY_CREDITS } from "@/lib/limits";
import { cn } from "@/lib/utils";

const FREE = [`${FREE_CREDITS} videos, one time`, `Videos up to ${FREE_MAX_MINUTES} minutes`, "Summary, study notes, LinkedIn and blog posts", "Transcript and AI chat", "Copy and export"];
const PRO = [`${PRO_MONTHLY_CREDITS} credits every month`, `1 credit covers ${CREDIT_MINUTES} minutes of video`, `Videos up to ${MAX_VIDEO_MINUTES} minutes`, "Unused credits expire at the end of each month", "Everything in Free", "Cancel anytime in one click"];

function Plan({ name, tagline, price, per, note, features, cta, highlight }: { name: string; tagline: string; price: string; per?: string; note: string; features: string[]; cta: ReactNode; highlight?: boolean }) {
  return (
    <div className={cn("relative flex flex-col rounded-2xl border bg-card p-6 shadow-[var(--shadow-card)] sm:p-7", highlight && "border-primary/40 ring-1 ring-primary/30")}>
      <h3 className="text-xl font-semibold">{name}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{tagline}</p>
      <p className="mt-5 text-4xl font-bold tracking-tight">{price}<span className="text-base font-normal text-muted-foreground">{per}</span></p>
      <p className="mt-1 text-xs text-muted-foreground">{note}</p>
      <ul className="my-6 flex-1 space-y-3 text-sm">
        {features.map((f) => (
          <li key={f} className="flex gap-2.5"><span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-success-soft text-success"><Check className="size-3" strokeWidth={3} /></span>{f}</li>
        ))}
      </ul>
      {cta}
    </div>
  );
}

export function PricingCards({ freeCta, proCta, proPrice, symbol }: { freeCta: ReactNode; proCta: ReactNode; proPrice: string; symbol: string }) {
  return (
    <div className={PAYMENTS_ENABLED ? "grid gap-5 md:grid-cols-2" : "mx-auto grid max-w-sm gap-4"}>
      <Plan name="Free" tagline="Try Genie with the essentials." price={`${symbol}0`} per="/month" note="No card needed. Never charged." features={FREE} cta={freeCta} />
      {PAYMENTS_ENABLED && <Plan name="Pro" tagline="For serious learners, creators and professionals." price={proPrice} per="/month" note="Billed monthly. Renews automatically until you cancel. No setup or hidden fees." features={PRO} cta={proCta} highlight />}
    </div>
  );
}
