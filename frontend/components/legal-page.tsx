import type { ReactNode } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { BUSINESS_NAME, SUPPORT_EMAIL } from "@/lib/site";

export const LEGAL_UPDATED = "19 December 2026";

/** Shared shell for the policy pages: header, readable prose styles, contact block, footer. */
export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <SiteHeader signedIn={false} />
      <main className="mx-auto max-w-3xl space-y-4 px-4 pt-6 text-[15px] leading-relaxed [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5 [&_a:not(.no-underline)]:underline [&_table]:w-full [&_table]:text-left [&_table]:text-sm [&_th]:border-b [&_th]:py-2 [&_th]:pr-3 [&_th]:font-semibold [&_td]:border-b [&_td]:py-2 [&_td]:pr-3 [&_td]:align-top">
        <h1 className="text-3xl font-bold">{title}</h1>
        <p className="text-sm text-muted-foreground">Last updated: {LEGAL_UPDATED}</p>
        {children}
        <h2>Contact</h2>
        <p>{BUSINESS_NAME} — <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a></p>
      </main>
      <SiteFooter />
    </>
  );
}
