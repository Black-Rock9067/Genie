import Link from "next/link";
import { getOptionalUser } from "@/lib/current-user";
import { PricingCards } from "@/components/pricing-cards";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { SubscribeButton } from "@/components/subscribe-button";
import { formatDate, getProfile } from "@/lib/plan";
import { PAYMENTS_ENABLED } from "@/lib/site";

export const metadata = { title: "Pricing" };
export const dynamic = "force-dynamic";

export default async function PricingPage() {
  const user = await getOptionalUser();
  const profile = user ? await getProfile(user.id) : null;
  return (
    <>
      <SiteHeader signedIn={!!user} />
      <main className="mx-auto max-w-3xl space-y-6 px-4 pt-8">
        <div className="space-y-2 text-center"><h1 className="text-3xl font-bold tracking-tight">Simple, honest pricing</h1><p className="text-muted-foreground">{PAYMENTS_ENABLED ? "Start free. Upgrade when you need more." : "Free while we launch. Paid plans are coming soon."}</p></div>
        <PricingCards
          freeCta={<Button asChild variant="outline" className="w-full"><Link href={user ? "/dashboard" : "/login"}>{user ? "Open dashboard" : "Start free"}</Link></Button>}
          proCta={user ? <SubscribeButton isPro={profile?.plan === "pro"} cancelScheduled={profile?.cancelScheduled} periodEnd={formatDate(profile?.periodEnd ?? null)} /> : <Button asChild className="w-full"><Link href="/login?next=/pricing">Sign in to go Pro</Link></Button>}
        />
      </main>
      <SiteFooter />
    </>
  );
}
