/** Library filters live in the URL, so the server can fetch exactly one page. */
export const PAGE_SIZE = 9;
export const TAB_IDS = ["all", "notes", "posts", "conversations"] as const;
export const RANGES = { all: "All time", today: "Today", week: "Last 7 days", month: "Last 30 days" } as const;
export const SORTS = { recent: "Recent", oldest: "Oldest", title: "Title A–Z", length: "Longest" } as const;

export type Tab = (typeof TAB_IDS)[number];
export type LibraryQuery = { tab: Tab; range: keyof typeof RANGES; sort: keyof typeof SORTS; q: string; page: number };
export type SearchParams = Record<string, string | string[] | undefined>;

export function parseLibraryQuery(params: SearchParams): LibraryQuery {
  const one = (key: string) => (typeof params[key] === "string" ? (params[key] as string) : "");
  const page = Math.floor(Number(one("page")));
  return {
    tab: TAB_IDS.find((t) => t === one("tab")) ?? "all",
    range: (Object.keys(RANGES) as LibraryQuery["range"][]).find((r) => r === one("range")) ?? "all",
    sort: (Object.keys(SORTS) as LibraryQuery["sort"][]).find((s) => s === one("sort")) ?? "recent",
    q: one("q").slice(0, 100),
    page: page >= 1 && page <= 100_000 ? page : 1,
  };
}

/** The query as a path, leaving out defaults so URLs stay short. */
export function libraryHref(query: LibraryQuery, path = "/library") {
  const params = new URLSearchParams();
  if (query.tab !== "all") params.set("tab", query.tab);
  if (query.range !== "all") params.set("range", query.range);
  if (query.sort !== "recent") params.set("sort", query.sort);
  if (query.q) params.set("q", query.q);
  if (query.page > 1) params.set("page", String(query.page));
  const s = params.toString();
  return s ? `${path}?${s}` : path;
}
