import { getLibrary } from "@/lib/app-data";
import { LibraryView } from "@/components/library-view";

export const metadata = { title: "Library" };
export const dynamic = "force-dynamic";

export default async function LibraryPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  const items = await getLibrary();
  return <LibraryView items={items} tab={tab === "notes" || tab === "posts" || tab === "conversations" ? tab : "all"} />;
}
