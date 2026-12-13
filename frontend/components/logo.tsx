import Link from "next/link";
import { Sparkles } from "lucide-react";
import { SITE_NAME } from "@/lib/site";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="group flex items-center gap-2.5 font-semibold tracking-tight" aria-label={`${SITE_NAME} home`}>
      <span className="flex size-8 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-primary text-white shadow-md shadow-primary/30 transition-transform group-hover:rotate-6">
        <Sparkles className="size-4" aria-hidden />
      </span>
      <span className="text-[17px]">{SITE_NAME}</span>
    </Link>
  );
}
