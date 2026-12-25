# Erasmus Mundus & European Mobility Explorer

A fast, local-first web app for exploring, comparing and checking eligibility for Erasmus Mundus Joint Masters (EMJM), MSCA Doctoral Networks, EIT Master School programmes, Erasmus Mundus Design Measures (EMDM) and Erasmus+ traineeships.

Built with Next.js 15 (App Router, React 19), TypeScript, Tailwind CSS v4, shadcn/ui-style components and Lucide icons. All pages are statically generated; personal data (profile, tracker) stays in the browser's `localStorage`.

## What's in it

| Page | What it does |
| --- | --- |
| **Find programmes** (`/`) | Search all 215 programmes, pick a closing month from the bar chart, a subject or a scholarship filter, and sort by deadline, "My chances" or name. Filters are kept in the URL. |
| **Deadlines** (`/deadlines`) | Every known date grouped by month and day, for all programmes, those with a scholarship, or your own list. |
| **Match my CV** (`/cv-match`) | Reads a CV in the browser and suggests the 5 closest programmes. |
| **Can I apply?** (`/eligibility`) | Four short steps, then what the general Erasmus Mundus rules mean for you and the open joint masters in your subject area. The rule-by-rule check (green, amber, red, can't tell) is a preview, because only 11 programmes have rules and those are sample data. |
| **My list** (`/tracker`) | Saved programmes, soonest deadline first, each with a document checklist, notes and motivation letter ideas. |
| **Compare** (`/compare`) | 2 to 5 programmes side by side. Rows with no data are hidden until asked for. Shareable via `?ids=a,b,c`. |
| **What is Erasmus?** (`/about`) | Beginner's guide. |
| **Programme page** (`/programs/[id]`) | Deadline, funding and chances first, then every known detail. Missing details are listed as things to check on the official site. |

### Design

Colours and type live in `src/app/globals.css`. Yellow (`--sign`) marks dates and saved items, ink blue carries text and actions. The typeface is Atkinson Hyperlegible Next, self-hosted, chosen for legibility. Dark mode follows the system setting. Show facts through `src/lib/program-info.ts` so wording stays the same on every page.

## Data honesty

The seed is `data/seed/erasmus-mundus-programmes-2026-12-25.csv` (215 rows: the 199 from the 24 Nov 2026 export plus 16 found in the EACEA catalogue on 25 Dec 2026). It only has acronym, title, type, field, "new for 2027", next deadline, scholarship status, whether the row was hand-checked, and website.

- Anything the CSV doesn't carry is `null` in the schema and is shown as not known, never guessed. The eligibility engine treats unknown rules as unknown, never as a pass.
- The 11 hand-checked programmes have **sample** enrichment in `data/enrichment/sample-demo-programs.json` so the comparison matrix and eligibility engine can be demonstrated. These values are illustrative, are **not verified**, and are badged **Sample data** everywhere they appear. Partner institutions are generic placeholders ("Sample partner A").
- Each section of a programme records its provenance (`catalogue`, `hand_checked`, `sample`, `crawler`, `unknown`) in `data_quality.sections`.

To replace sample data with real data, check the official site and put the values in a new enrichment file with `"provenance": "hand_checked"`.

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # unit tests (import, eligibility engine, deadlines, crawler parsers)
npm run build      # rebuilds data/programs.json, then the static site
```

## Data pipeline

```
data/seed/*.csv ──┐
                  ├─► npm run data:build ─► data/programs.json ─► app
data/enrichment/*.json ┘
```

- `npm run data:build` reads the newest CSV in `data/seed/` (or `-- --csv path`) and applies every enrichment file. Enrichment can never overwrite a programme's id or provenance.
- `npm run crawl` refreshes data:
  - fetches the EACEA catalogue page and reports programmes that are new or missing compared with the seed;
  - visits each programme website (respecting `robots.txt`, 4 concurrent requests, 1.5 s per-host delay), records broken links, and extracts candidate deadlines (classified as scholarship / self-funded / unspecified) and IELTS/TOEFL minimums;
  - writes a review queue to `data/crawl/report-<date>.json`.
  - With `-- --write-enrichment` it also writes `data/enrichment/crawler-<date>.json` for unambiguous findings on non-hand-checked programmes. These show as **Not reviewed yet** in the UI.
  - Options: `--only deai,cde`, `--skip-sites`, `--catalogue-html saved-page.html`.
- `.github/workflows/refresh.yml` runs the crawler weekly and uploads the report as a workflow artifact.

The catalogue parser has only been tested against fixtures: the EACEA site was not reachable from the build environment. If the live layout differs, the crawler says so ("Parsed fewer than 20 entries") rather than silently producing an empty diff; adjust `parseCatalogue()` in `src/lib/crawl-extract.ts`.

## Unified schema

`src/lib/types.ts` defines the `Program` type, following the spec: identity, consortium, mobility tracks, funding, deadlines (scholarship vs self-funded vs open date), eligibility criteria, document checklist (transcripts, degree, CV, motivation letter prompts, references, language tests and waivers), alternative pathways, and `data_quality` provenance.

## Not built yet

- Supabase/pgvector semantic matching. The engine is deterministic and rule-based; a database is not needed at the current size (the whole dataset is ~550 KB of JSON).
- Real requirement data beyond the CSV. This needs hand-checking or a reviewed crawler run.
- Applicant-volume or admission-rate data. The 10% nationality advisory therefore suggests related programmes in the same field instead of claiming better odds.

Not an official EU service. Always confirm requirements and deadlines on each programme's official website.
