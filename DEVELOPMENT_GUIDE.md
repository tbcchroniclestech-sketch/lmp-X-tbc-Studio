# Development Guide

## Architecture

```
src/
  main.tsx                 data router, React Query, motion config, toasts, confirm dialog
  App.tsx                  routes + guards (auth → workspace → shell); pages are lazy-loaded
  index.css                Tailwind v4 @theme design tokens (LMP palette, status, chart series)
  lib/
    env.ts                 reads VITE_ vars; preview-mode flag
    types.ts               row types for every table (TableMap)
    constants.ts           platforms, formats, statuses, priorities, templates, evidence labels
    utils.ts               dates, formatting, URL safety
    backend/
      types.ts             the Backend contract (auth, workspaces, generic CRUD, storage)
      supabase.ts          production implementation
      memory.ts            preview-only, in-tab implementation (never persists)
      index.ts             picks supabase → preview → null (setup screen)
  state/
    auth.tsx               session + password-recovery redirect
    workspace.tsx          current workspace, brands, brand switcher, brand CSS variables
    data.ts                useRows / useScopedRows / useMutations (optimistic) + projectProgress
  data/
    brandSeed.ts           researched brand profiles + research notes (inserted once per workspace)
    seedWorkspace.ts       writes the seed through the Backend
  components/
    ui/                    Button, Field/Input/Select/Textarea/Checkbox, Modal + confirm, Toast, misc (Badge, Segmented, Menu, PageHeader, Progress, CountUp, Reveal…)
    layout/                AppShell (sidebar, mobile drawer, page transition), BrandSwitcher
    forms/forms.tsx        Content, Project, Task, Idea forms (shared by every page)
    content.tsx            ContentDetail drawer, ContentRow, StatusBadge, PlatformIcon
    tasks.tsx              TaskRow, TaskList, QuickAddTask
    brand.tsx              BrandLogo, BrandTag
    ProjectCover.tsx       signed-URL hook + cover renderer
  pages/                   one file (or folder) per module
supabase/migrations/       SQL (source of truth for the schema)
```

### Data flow

1. `useRows(table)` loads every row of a table in the current workspace (paged in 1,000s) and caches it with React Query under `[table, workspaceId]`.
2. `useScopedRows(table)` applies the brand switcher on top.
3. `useMutations(table)` provides `create`, `update` and `remove`. Updates and removes are optimistic (instant drag-and-drop and checkboxes), roll back on error, and invalidate the table and `activity_logs` on settle.
4. Pages never call Supabase directly. Everything goes through `backend`, so the same UI runs in preview mode and in production.

This "load the workspace, filter in memory" model suits an internal team (thousands of rows). If a table grows past roughly 10k rows, add a server-side filtered method to `Backend` (e.g. `listRange('content_items', ws, from, to)`) and switch that page to it.

### Design system

- **Light-first.** Tokens are in `src/index.css` (`@theme`): ivory `#F7F5F1`, white, terracotta `#C77F72`, navy `#183B78`, charcoal `#25282D`, muted `#777`, border `#E9E3DC`. `subtle #5E6168` is used for small secondary text because `#777` on ivory is only 4.2:1.
- **Type.** Instrument Serif for display (editorial page titles and numbers) and Inter Tight for UI. Both are self-hosted via `@fontsource`, so no third-party font requests are made.
- **Brand context.** `WorkspaceProvider` sets `--brand`, `--brand-ink` and `--brand-soft` from the selected brand's `tokens`, so accents shift to TBC pink in the TBC view. TBC surfaces (brand cards, hero, voice guide) render with TBC's own ink, pink and paper, and LMP colours are never applied to TBC creatives.
- **Charts.** Series colours `--color-series-lmp #2B56A6` and `--color-series-tbc #C8516D` passed the palette validator (lightness band, chroma, CVD separation, contrast). Status colours are reserved for state.
- **Motion** (Framer Motion, honouring `prefers-reduced-motion` via `MotionConfig`):
  - word-by-word title reveals
  - staggered card reveals
  - a spring nav indicator and brand switcher
  - modal and drawer springs
  - count-up KPIs
  - animated progress bars
  - parallax on the overview hero
  - layout animations on lists

  GSAP was not added because Framer Motion covers everything with one dependency.

## Conventions

- One `Backend` call per user intent. Show errors with `toast(errorMessage(e), 'error')`.
- Forms trim strings, turn empty strings into `null`, and validate links with `safeUrl()` (http/https only).
- Dates are stored as `date` (`yyyy-MM-dd`, local) plus optional `time`. Use `isoDay()` and `parseDay()`, never `new Date('yyyy-MM-dd')`, which parses as UTC.
- Interactive elements are real `<button>` or `<a>` elements with labels; modals trap focus and close on Esc.
- No generated content. Templates provide structure markers only. Any future AI feature must call a server-side function with a configured key and show usage and cost.

## Adding a new brand

**Through the app (no code):** the brand switcher and every module are data-driven. An admin can insert a brand from SQL:

```sql
insert into brands (workspace_id, name, short_name, slug, tagline, logo_url, tokens, instagram_url, sort_order)
values ('<workspace-id>', 'New Brand', 'NB', 'new-brand', 'Tagline', '/brands/new-brand.png',
  '{"primary":"#0F766E","secondary":"#111827","ink":"#111827","paper":"#F5F5F4","soft":"#CCFBF1","chart":"#0F766E","displayFont":"Instrument Serif","bodyFont":"Inter Tight","texture":"none"}',
  'https://instagram.com/…', 3);
insert into brand_profiles (workspace_id, brand_id) select workspace_id, id from brands where slug = 'new-brand';
```

Then fill the profile and research from the Brands page (research notes are editable in the UI). Put the logo in `public/brands/`, or upload it to the Asset Library and use its path.

**As a default for new workspaces:** add a `BrandSeed` object to `src/data/brandSeed.ts` and include it in `BRAND_SEEDS`.

If the new brand's chart colour sits next to existing series, run it through the dataviz palette validator and keep CVD ΔE ≥ 8.

## Adding a feature

1. **Schema.** Add a new migration with the table, `workspace_id` + `brand_id`, the composite FK to `brands`, RLS (copy the loop in the init migration) and optionally an activity trigger.
2. **Types.** Add the row interface to `types.ts` and register it in `TableMap`.
3. **Memory backend.** Add defaults and FK set-null rules to `memory.ts`, so preview mode behaves the same.
4. **UI.** Create a page in `src/pages`, add a lazy route in `App.tsx` and a nav entry in `AppShell.tsx` (`NAV`).
5. **Data.** Use `useScopedRows` and `useMutations`, which gives brand filtering, optimistic updates and activity refresh for free.

## Local workflow

```bash
npm install
cp .env.example .env.local   # Supabase URL + anon key
npm run dev
npm run typecheck
npm run build && npm run preview
```

To exercise the UI without a database, run with no `.env.local` and choose **Explore in preview mode**.
