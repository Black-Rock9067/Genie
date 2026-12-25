# Speed-ups: design

**Intent:** make the app faster without changing what users can do.

**Approaches.** (a) Do all six changes where they act (picked). (b) Frontend only, skip Redis and the
migration: less to run, but the library still loads everything on every page. (c) Move library reads into
the Python API and cache them in Redis: more caching, but a large rewrite.

**Decisions**
- Redis: Upstash over its REST API, used only by the Python API, for reads of video details and generated
  outputs. Optional: with no keys, or if Redis fails, the API reads the database as today. Writes delete the key.
- Search: 300 ms debounce; library search runs in the database.
- Pagination: library shows 9 per page; filters, sort, tab counts run in a Postgres function (RLS applies).
  Layout, dashboard and command palette no longer load the whole library. Exports is paginated too.
- N+1: none found; the over-fetch above is the fix.
- Images: lazy-load the generated post image; store new ones as WebP; YouTube WebP thumbnails with JPEG
  fallback. Existing images are left alone.
- Brotli: Vercel already sends it for the site. No code change.

**Non-goals:** converting old images, caching auth or credit checks, UI redesign.
