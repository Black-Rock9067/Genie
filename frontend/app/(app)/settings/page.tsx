import Link from "next/link";
import { LogOut } from "lucide-react";
import { firstName, getAccount, getLibrary, getUser } from "@/lib/app-data";
import { formatDate } from "@/lib/plan";
import { CREDIT_MINUTES, FREE_CREDITS, PRO_MONTHLY_CREDITS } from "@/lib/limits";
import { PAYMENTS_ENABLED, SUPPORT_EMAIL } from "@/lib/site";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SignOutButton } from "@/components/sign-out-button";
import { CookieSettingsButton } from "@/components/cookie-settings-button";

export const metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 py-3.5 first:pt-0 last:pb-0">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium">{children}</dd>
    </div>
  );
}

export default async function SettingsPage() {
  const user = await getUser();
  const [{ plan, credits, cancelScheduled, periodEnd }, library] = await Promise.all([getAccount(), getLibrary()]);
  const until = formatDate(periodEnd);
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="mt-1 text-muted-foreground">Your account, plan and usage.</p>
      </header>

      <Card className="p-5 sm:p-6">
        <h2 className="mb-4 font-semibold">Account</h2>
        <dl className="divide-y">
          <Row label="Name">{firstName(user)}</Row>
          <Row label="Email">{user.email}</Row>
          <Row label="Videos analysed">{library.length}</Row>
        </dl>
      </Card>

      <Card className="p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold">Plan and credits</h2>
          <Badge variant={plan === "pro" ? "brand" : "neutral"}>{plan === "pro" ? "Pro" : "Free"}</Badge>
        </div>
        <dl className="divide-y">
          <Row label="Credits left">{credits} of {plan === "pro" ? PRO_MONTHLY_CREDITS : FREE_CREDITS}</Row>
          {plan === "pro" && <Row label="1 credit covers">{CREDIT_MINUTES} minutes of video</Row>}
          {until && <Row label={cancelScheduled ? "Pro ends" : "Credits reset"}>{until}</Row>}
        </dl>
        {PAYMENTS_ENABLED && (
          <Button asChild className="mt-5" variant={plan === "free" ? "default" : "outline"}>
            <Link href="/pricing">{plan === "free" ? "Upgrade to Pro" : "Manage plan"}</Link>
          </Button>
        )}
      </Card>

      <Card className="p-5 sm:p-6">
        <h2 className="mb-1 font-semibold">Help and legal</h2>
        <p className="mb-4 text-sm text-muted-foreground">Questions, refunds or data requests: <a className="font-medium text-primary hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a></p>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-primary">
          <Link href="/privacy" className="hover:underline">Privacy</Link>
          <Link href="/terms" className="hover:underline">Terms</Link>
          <Link href="/refund" className="hover:underline">Refunds</Link>
          <Link href="/cookies" className="hover:underline">Cookies</Link>
          <CookieSettingsButton className="hover:underline" />
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <h2 className="mb-1 font-semibold">Your data</h2>
        <p className="mb-4 text-sm text-muted-foreground">You can ask for a copy of your data or for your account and all its content to be deleted. We reply within 30 days.</p>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-primary">
          <a className="hover:underline" href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Delete my Genie account")}&body=${encodeURIComponent(`Please delete my account (${user.email ?? "my account"}) and all associated data.`)}`}>Request account deletion</a>
          <a className="hover:underline" href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Export my Genie data")}`}>Request a copy of my data</a>
        </div>
      </Card>

      <Card className="flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6">
        <div><h2 className="font-semibold">Sign out</h2><p className="text-sm text-muted-foreground">You can sign back in with Google any time.</p></div>
        <SignOutButton><LogOut /> Sign out</SignOutButton>
      </Card>
    </div>
  );
}
