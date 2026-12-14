"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Menu, X } from "lucide-react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";

const LINKS = [
  { href: "/#how", label: "How it works" },
  { href: "/#outputs", label: "Features" },
  { href: "/#use-cases", label: "Use cases" },
  { href: "/pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
];

export function SiteHeader({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />
        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <Link key={l.label} href={l.href} className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">{l.label}</Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          {!signedIn && <Link href="/login" className="hidden rounded-lg px-3 py-2 text-sm font-medium hover:bg-muted sm:block">Log in</Link>}
          <Button asChild size="sm" className="hidden sm:inline-flex">
            <Link href={signedIn ? "/dashboard" : "/login"}>{signedIn ? "Open dashboard" : "Get started free"} <ArrowRight /></Link>
          </Button>
          <button type="button" onClick={() => setOpen((o) => !o)} className="flex size-10 items-center justify-center rounded-lg hover:bg-muted md:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-nav">
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Mobile" className="border-t bg-background px-4 pb-4 pt-2 animate-in fade-in slide-in-from-top-1 duration-150 md:hidden">
          {LINKS.map((l) => (
            <Link key={l.label} href={l.href} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-3 text-base font-medium hover:bg-muted">{l.label}</Link>
          ))}
          <Button asChild className="mt-2 w-full" size="lg"><Link href={signedIn ? "/dashboard" : "/login"}>{signedIn ? "Open dashboard" : "Get started free"}</Link></Button>
          {!signedIn && <Link href="/login" onClick={() => setOpen(false)} className="mt-1 block rounded-lg px-3 py-3 text-center text-base font-medium hover:bg-muted">Log in</Link>}
        </nav>
      )}
    </header>
  );
}
