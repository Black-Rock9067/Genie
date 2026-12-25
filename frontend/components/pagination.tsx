import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PAGE_SIZE } from "@/lib/library";

/** "Showing 1–9 of 20 videos" plus page links. Renders nothing for an empty list. */
export function Pagination({ page, total, hrefFor }: { page: number; total: number; hrefFor: (page: number) => string }) {
  if (total === 0) return null;
  const pages = Math.ceil(total / PAGE_SIZE);
  const arrow = (to: number, label: string, icon: React.ReactNode) =>
    to < 1 || to > pages ? (
      <Button variant="outline" size="icon-sm" disabled aria-label={label}>{icon}</Button>
    ) : (
      <Button asChild variant="outline" size="icon-sm"><Link href={hrefFor(to)} prefetch={false} aria-label={label}>{icon}</Link></Button>
    );
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
      <p>Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total} {total === 1 ? "video" : "videos"}</p>
      {pages > 1 && (
        <nav aria-label="Pagination" className="flex flex-wrap items-center gap-1">
          {arrow(page - 1, "Previous page", <ChevronLeft />)}
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <Button key={n} asChild variant={n === page ? "soft" : "ghost"} size="icon-sm" className={n === page ? "font-semibold" : ""}>
              <Link href={hrefFor(n)} prefetch={false} aria-label={`Page ${n}`} aria-current={n === page ? "page" : undefined}>{n}</Link>
            </Button>
          ))}
          {arrow(page + 1, "Next page", <ChevronRight />)}
        </nav>
      )}
    </div>
  );
}
