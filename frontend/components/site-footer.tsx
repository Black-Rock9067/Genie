import Link from "next/link";
import { Logo } from "@/components/logo";
import { BUSINESS_NAME, SUPPORT_EMAIL } from "@/lib/site";
import { CookieSettingsButton } from "@/components/cookie-settings-button";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t bg-card">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 text-sm text-muted-foreground sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2">
          <Logo />
          <p>© {new Date().getFullYear()} {BUSINESS_NAME}. Contact: <a className="underline hover:text-foreground" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a></p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
          <Link className="hover:text-foreground" href="/pricing">Pricing</Link>
          <Link className="hover:text-foreground" href="/privacy">Privacy</Link>
          <Link className="hover:text-foreground" href="/terms">Terms</Link>
          <Link className="hover:text-foreground" href="/refund">Refunds</Link>
          <Link className="hover:text-foreground" href="/cookies">Cookies</Link>
          <CookieSettingsButton className="hover:text-foreground" />
        </nav>
      </div>
    </footer>
  );
}
