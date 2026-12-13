import Link from "next/link";
import { Zap } from "lucide-react";
import { PAYMENTS_ENABLED } from "@/lib/site";
import { Logo } from "@/components/logo";
import { SignOutButton } from "@/components/sign-out-button";

export function AppHeader({ plan, credits, email }: { plan?: "free" | "pro"; credits?: number; email?: string }) {
  const initial = (email?.trim()[0] ?? "G").toUpperCase();
  return (
    <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Logo href="/dashboard" />
        <div className="flex items-center gap-2 sm:gap-3">
          {credits !== undefined && (
            <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground">
              <Zap className="size-3.5 text-primary" aria-hidden />
              {credits} {credits === 1 ? "credit" : "credits"}
            </span>
          )}
          {plan && (
            <span className="hidden rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase text-primary sm:inline">{plan}</span>
          )}
          {PAYMENTS_ENABLED && plan && (
            <Link href="/pricing" className="text-sm font-medium text-primary">{plan === "free" ? "Upgrade" : "Plan"}</Link>
          )}
          <span
            aria-hidden
            className="hidden size-8 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 text-sm font-bold text-white sm:flex"
          >
            {initial}
          </span>
          <SignOutButton />
        </div>
      </div>
    </header>
  );
}
