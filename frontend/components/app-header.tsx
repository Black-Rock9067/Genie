import Link from "next/link";
import { PAYMENTS_ENABLED } from "@/lib/site";
import { Logo } from "@/components/logo";
import { SignOutButton } from "@/components/sign-out-button";

export function AppHeader({ plan, credits }: { plan?: "free" | "pro"; credits?: number }) {
  return (
    <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
        <Logo href="/dashboard" />
        <div className="flex items-center gap-2">
          {plan && (
            <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-medium uppercase text-accent-foreground">{plan}</span>
          )}
          {credits !== undefined && (
            <span className="text-sm text-muted-foreground">{credits} {credits === 1 ? "credit" : "credits"}</span>
          )}
          {PAYMENTS_ENABLED && plan && (
            <Link href="/pricing" className="text-sm font-medium text-primary">{plan === "free" ? "Upgrade" : "Plan"}</Link>
          )}
          <SignOutButton />
        </div>
      </div>
    </header>
  );
}
