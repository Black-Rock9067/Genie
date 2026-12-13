import Link from "next/link";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";

const LINKS = [
  ["/#how", "How it works"],
  ["/#features", "Features"],
  ["/pricing", "Pricing"],
  ["/#faq", "FAQ"],
] as const;

export function SiteHeader({ signedIn }: { signedIn: boolean }) {
  return (
    <header className="sticky top-0 z-30 border-b border-border/60 bg-background/75 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Logo />
        <nav aria-label="Main" className="flex items-center gap-1 text-sm">
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href} className="hidden rounded-lg px-3 py-2 font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground md:block">
              {label}
            </Link>
          ))}
          <Link href="/pricing" className="rounded-lg px-3 py-2 font-medium text-muted-foreground hover:text-foreground md:hidden">Pricing</Link>
          <Button asChild size="sm" className="ml-1 rounded-lg shadow-md shadow-primary/25">
            <Link href={signedIn ? "/dashboard" : "/login"}>{signedIn ? "Dashboard" : "Sign in"}</Link>
          </Button>
        </nav>
      </div>
    </header>
  );
}
