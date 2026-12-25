import { getLibraryPage } from "@/lib/app-data";
import { parseLibraryQuery, type SearchParams } from "@/lib/library";
import { LibraryView } from "@/components/library-view";

export const metadata = { title: "Library" };
export const dynamic = "force-dynamic";

export default async function LibraryPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = parseLibraryQuery(await searchParams);
  const data = await getLibraryPage(query);
  return <LibraryView data={data} query={{ ...query, page: data.page }} />;
}
