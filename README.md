# AI Engineering Course: learning platform

A documentation-style website for the [AI Engineering Course](https://github.com/amitshekhariitbhu/ai-engineering-course).
The course structure (22 modules, 349 lessons) is **read from the GitHub repository's README**, not hardcoded.
Lesson articles are fetched from their original blog posts and rendered inside the site.

## Run it locally

Requires Node.js 18.18+ (20+ recommended).

```bash
npm install
npm run dev          # http://localhost:3000
```

Production:

```bash
npm run build && npm start
```

Other commands:

| Command | What it does |
| --- | --- |
| `npm run sync` | Re-reads the GitHub README and regenerates `data/course.json` |
| `npm run check-links` | Requests every lesson URL and reports any that fail (needs internet) |
| `npm test` | Runs the offline tests (article extractor/sanitizer, progress store) |
| `npm run typecheck` | TypeScript check |

## Keeping the course up to date

The upstream repository keeps growing (it already has far more lessons than its own intro text says).
To pick up new modules or lessons:

```bash
npm run sync && npm run build
```

`scripts/sync-course.mjs` parses the README's module headings, numbered lesson lists, per-lesson summaries and
"Videos and more resources" blocks, and **cross-checks its lesson counts against the README's own
"Curriculum at a Glance" table** (it prints a warning on any mismatch). To add something by hand instead, edit
`data/course.json`; the UI reads only from `src/lib/course.ts`.

## How lessons are displayed

For each blog lesson the server (never the browser):

1. checks the publisher's `robots.txt` and skips the page if it is disallowed,
2. downloads the article HTML (12 s timeout, 4 MB cap, identifying `User-Agent`),
3. extracts the article body, removes site chrome/forms/scripts, and **sanitizes it against an allow-list**
   (`sanitize-html`; only KaTeX styling and YouTube iframes are let through),
4. re-highlights code blocks with Shiki (light and dark themes), rewrites image/link URLs, and builds a table of contents,
5. caches the result for 24 h (`ARTICLE_REVALIDATE_SECONDS`). Failures are never cached.

Links between lessons are rewritten to stay inside the site; everything else opens in a new tab.
If an article cannot be loaded, the page shows the reason, a link to the original, and the lesson summary and outline
taken from the course repository (nothing is invented). Video and repository entries (Module 0 and 21) are embedded
or linked appropriately.

**Articles are fetched live and are not stored in this project.** Every lesson shows attribution and a link to the
original. Set `ARTICLE_EMBED=false` (see `.env.example`) for a link-only deployment.

## Features

- Sidebar with expandable modules, lesson icons, current-lesson highlight, per-module progress, independent scrolling, mobile drawer
- Lesson viewer: breadcrumbs, previous/next across module boundaries, "On this page" table of contents, reading-progress bar, copy buttons on code
- Search (press `/` or `Ctrl/⌘ K`): titles, module names and each lesson's outline from the README
- Mark lessons complete, overall and per-module progress, resume where you left off (all in `localStorage`)
- Light/dark theme (no flash on load), responsive layout, shareable lesson URLs of the form `/learn/<blog-slug>` (for example `/learn/math-behind-gradient-descent`)

## Project structure

```
data/course.json            generated course structure (source of truth for the UI)
scripts/                    sync, link check, tests
src/lib/course.ts           the only module that reads course data
src/lib/article/            fetch (robots, cache) → extract/sanitize → highlight
src/lib/progress-store.ts   localStorage store (useSyncExternalStore)
src/components/             CourseSidebar, ModuleAccordion, CourseSearch, LessonContent, LessonNavigation, …
src/app/                    routes: /, /module/[num], /learn/[slug], /search-index.json
```

## Known limitations

- **Real-site rendering is untested.** The environment this was built in could not reach `outcomeschool.com`, so the
  extractor was verified against realistic fixtures (including hostile HTML), not the live pages. If the live markup
  differs, adjust the selectors at the top of `src/lib/article/extract.ts`; the fallback view keeps every lesson usable meanwhile.
- Math is supported only when the source page ships server-rendered KaTeX. Diagrams drawn by client-side JavaScript on the
  original page will not appear (use "View the original").
- Search covers titles, module names and README outlines, not full article text.
- UI components follow the shadcn/ui conventions (`cn`, variants) but are hand-written; the shadcn CLI needs network access
  to its registry. You can swap them with `npx shadcn@latest add` later.
- Confirm you have permission to display the publisher's articles inline before deploying publicly.
