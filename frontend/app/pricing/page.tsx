import Link from "next/link";
import { getOptionalUser } from "@/lib/current-user";
import { PricingCards } from "@/components/pricing-cards";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { SubscribeButton } from "@/components/subscribe-button";
import { formatDate, getProfile } from "@/lib/plan";
import { PAYMENTS_ENABLED } from "@/lib/site";
import { getBilling } from "@/lib/region";

export const metadata = { title: "Pricing" };
export const dynamic = "force-dynamic";

export default async function PricingPage() {
  const user = await getOptionalUser();
  const profile = user ? await getProfile(user.id) : null;
  const region = await getBilling();
  // An existing subscriber manages their subscription where it lives, wherever they are now.
  const provider = profile?.plan === "pro" ? profile.provider : region.provider;
  return (
    <>
      <SiteHeader signedIn={!!user} />
      <main className="mx-auto max-w-4xl space-y-8 px-4 pb-4 pt-12 sm:px-6">
        <div className="space-y-2 text-center"><h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Simple, honest pricing</h1><p className="text-muted-foreground">{PAYMENTS_ENABLED ? "Start free. Upgrade when you need more." : "Free while we launch. Paid plans are coming soon."}</p></div>
        <PricingCards
          proPrice={region.price}
          symbol={region.symbol}
          freeCta={<Button asChild variant="outline" size="lg" className="w-full"><Link href={user ? "/dashboard" : "/login"}>{user ? "Open dashboard" : "Start free"}</Link></Button>}
          proCta={user ? <SubscribeButton provider={provider} price={region.price} isPro={profile?.plan === "pro"} cancelScheduled={profile?.cancelScheduled} periodEnd={formatDate(profile?.periodEnd ?? null)} /> : <Button asChild size="lg" className="w-full"><Link href="/login?next=/pricing">Sign in to go Pro</Link></Button>}
        />
      </main>
      <SiteFooter />
    </>
  );
}
