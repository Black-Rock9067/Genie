import type { ReactNode } from "react";
import { Check, Crown, Gift } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PAYMENTS_ENABLED, PRO_PRICE_INR } from "@/lib/site";
import { CREDIT_MINUTES, FREE_CREDITS, FREE_MAX_MINUTES, MAX_VIDEO_MINUTES, PRO_MONTHLY_CREDITS } from "@/lib/limits";

const FREE = [`${FREE_CREDITS} videos, one time`, `Videos up to ${FREE_MAX_MINUTES} minutes`, "Summary, notes, LinkedIn/blog post", "Chat with the video"];
const PRO = [`${PRO_MONTHLY_CREDITS} credits every month`, `1 credit covers ${CREDIT_MINUTES} minutes of video`, `Videos up to ${MAX_VIDEO_MINUTES} minutes`, "Everything in Free", "Cancel anytime"];

function Plan({ name, price, per, features, cta, highlight }: { name: string; price: string; per?: string; features: string[]; cta: ReactNode; highlight?: boolean }) {
  const card = (
    <Card className={highlight ? "h-full border-transparent shadow-xl shadow-primary/10 transition-transform hover:-translate-y-0.5" : "h-full transition-all hover:-translate-y-0.5 hover:shadow-md"}>
      <CardHeader className="p-6 pb-4">
        <CardTitle className="flex items-center gap-2">{highlight ? <Crown className="size-4 text-primary" aria-hidden /> : <Gift className="size-4 text-primary" aria-hidden />}{name}</CardTitle>
        <p className="text-4xl font-bold tracking-tight">{price}<span className="text-base font-normal text-muted-foreground">{per}</span></p>
      </CardHeader>
      <CardContent className="space-y-5 p-6 pt-0">
        <ul className="space-y-2.5 text-sm">
          {features.map((f, i) => (
            <li key={f} className="flex gap-2.5">
              <span style={{ "--d": `${200 + i * 90}ms` } as React.CSSProperties} className="pop-in mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"><Check className="size-3" /></span>
              {f}
            </li>
          ))}
        </ul>
        {cta}
      </CardContent>
    </Card>
  );

  if (!highlight) return card;
  return (
    <div className="relative rounded-xl bg-gradient-to-b from-primary via-primary/50 to-primary/10 p-px">
      <span className="absolute -top-3 left-1/2 z-10 -translate-x-1/2 rounded-full bg-primary px-3 py-0.5 text-xs font-semibold text-primary-foreground shadow-sm ring-pulse">Most popular</span>
      {card}
    </div>
  );
}

export function PricingCards({ freeCta, proCta }: { freeCta: ReactNode; proCta: ReactNode }) {
  return (
    <div className={PAYMENTS_ENABLED ? "grid gap-5 md:grid-cols-2" : "mx-auto grid max-w-sm gap-4"}>
      <Plan name="Free" price="₹0" features={FREE} cta={freeCta} />
      {PAYMENTS_ENABLED && <Plan name="Pro" price={`₹${PRO_PRICE_INR}`} per="/month" features={PRO} cta={proCta} highlight />}
    </div>
  );
}
