import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PAYMENTS_ENABLED, PRO_PRICE_INR } from "@/lib/site";
import { CREDIT_MINUTES, FREE_CREDITS, FREE_MAX_MINUTES, MAX_VIDEO_MINUTES, PRO_MONTHLY_CREDITS } from "@/lib/limits";

const FREE = [`${FREE_CREDITS} videos, one time`, `Videos up to ${FREE_MAX_MINUTES} minutes`, "Summary, notes, LinkedIn/blog post", "Chat with the video"];
const PRO = [`${PRO_MONTHLY_CREDITS} credits every month`, `1 credit covers ${CREDIT_MINUTES} minutes of video`, `Videos up to ${MAX_VIDEO_MINUTES} minutes`, "Everything in Free", "Cancel anytime"];

function Plan({ name, price, per, features, cta, highlight }: { name: string; price: string; per?: string; features: string[]; cta: ReactNode; highlight?: boolean }) {
  return (
    <Card className={highlight ? "border-primary shadow-md" : ""}>
      <CardHeader>
        <CardTitle>{name}</CardTitle>
        <p className="text-3xl font-bold">{price}<span className="text-base font-normal text-muted-foreground">{per}</span></p>
      </CardHeader>
      <CardContent className="space-y-4">
        <ul className="space-y-2 text-sm">
          {features.map((f) => (
            <li key={f} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-primary" />{f}</li>
          ))}
        </ul>
        {cta}
      </CardContent>
    </Card>
  );
}

export function PricingCards({ freeCta, proCta }: { freeCta: ReactNode; proCta: ReactNode }) {
  return (
    <div className={PAYMENTS_ENABLED ? "grid gap-4 md:grid-cols-2" : "mx-auto grid max-w-sm gap-4"}>
      <Plan name="Free" price="₹0" features={FREE} cta={freeCta} />
      {PAYMENTS_ENABLED && <Plan name="Pro" price={`₹${PRO_PRICE_INR}`} per="/month" features={PRO} cta={proCta} highlight />}
    </div>
  );
}
