import Link from "next/link";
import { Logo } from "@/components/logo";
import { BUSINESS_NAME, SUPPORT_EMAIL } from "@/lib/site";

const COLS = [
  { title: "Product", links: [["/#how", "How it works"], ["/#features", "Features"], ["/pricing", "Pricing"], ["/#faq", "FAQ"]] },
  { title: "Legal", links: [["/privacy", "Privacy"], ["/terms", "Terms"], ["/refund", "Refunds"]] },
] as const;

export function SiteFooter() {
  return (
    <footer className="border-t bg-muted/30">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-[1.5fr_1fr_1fr]">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-xs text-sm text-muted-foreground">Turn any YouTube video into a summary, study notes, a post and a chat.</p>
          <a className="inline-block text-sm font-medium text-primary hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
        </div>
        {COLS.map((c) => (
          <nav key={c.title} aria-label={c.title} className="space-y-3 text-sm">
            <p className="font-semibold">{c.title}</p>
            <ul className="space-y-2 text-muted-foreground">
              {c.links.map(([href, label]) => (
                <li key={href}><Link className="transition-colors hover:text-foreground" href={href}>{label}</Link></li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t">
        <p className="mx-auto max-w-6xl px-4 py-5 text-xs text-muted-foreground">© {new Date().getFullYear()} {BUSINESS_NAME}. All rights reserved.</p>
      </div>
    </footer>
  );
}
