import { getLibraryPage } from "@/lib/app-data";
import { libraryHref, parseLibraryQuery, type SearchParams } from "@/lib/library";
import { Pagination } from "@/components/pagination";
import { ExportList } from "@/components/export-list";

export const metadata = { title: "Exports" };
export const dynamic = "force-dynamic";

export default async function ExportsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = parseLibraryQuery({ page: (await searchParams).page });
  const { items, total, page } = await getLibraryPage(query);
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Exports</h1>
        <p className="mt-1 text-muted-foreground">Download everything youtube-bot wrote for a video as one Markdown file. For a single document as PDF, use Export inside the video.</p>
      </header>
      <ExportList items={items} />
      <Pagination page={page} total={total} hrefFor={(n) => libraryHref({ ...query, page: n }, "/exports")} />
    </div>
  );
}
