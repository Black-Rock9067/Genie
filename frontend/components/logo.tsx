import Link from "next/link";
import { SITE_NAME } from "@/lib/site";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-7", className)} aria-hidden>
      <path d="M13 3c.9 6.2 3.8 9.1 10 10-6.2.9-9.1 3.8-10 10-.9-6.2-3.8-9.1-10-10 6.2-.9 9.1-3.8 10-10z" fill="currentColor" />
      <path d="M24.5 19c.4 2.7 1.600 3.900 4.300 4.300-2.700.4-3.900 1.600-4.300 4.300-.4-2.700-1.600-3.900-4.300-4.300 2.700-.4 3.900-1.600 4.300-4.300z" fill="currentColor" opacity=".75" />
    </svg>
  );
}

export function Logo({ href = "/", compact = false, className }: { href?: string; compact?: boolean; className?: string }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2 rounded-md text-xl font-bold tracking-tight text-foreground", className)} aria-label={compact ? SITE_NAME : undefined}>
      <LogoMark className="text-primary" />
      {!compact && SITE_NAME}
    </Link>
  );
}
