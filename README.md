# LMP Social Studio

**One Workspace. Every Brand. Better Content.**

LMP Social Studio is the internal social media workspace for **LMP Co-working Lounge** and **The Baroda Chronicles (TBC)**. Content calendar, campaigns, tasks, briefs, ideas, assets, brand intelligence and reports live in one place, with each brand's data and visual identity kept separate.

It is a browser app (React + TypeScript + Vite + Tailwind), backed by **Supabase** (Postgres, Auth, Storage, Row Level Security) and deployed on **Vercel**.

## Modules

| Module | What it does |
|---|---|
| **Overview** | Asymmetric bento dashboard covering today's focus, KPIs (all counted from stored records), upcoming content, active campaigns, per-brand workflow performance, recent activity and quick actions |
| **Brands** | Brand intelligence profiles: overview, identity (logo, measured palette, type), social strategy, opportunities, competitors, recommendations and an editable research log with evidence labels |
| **Content Calendar** | Month, week and list views; drag-and-drop rescheduling; an unscheduled tray; filters by brand, platform and status; search; a detail drawer with duplicate, delete, reschedule and pipeline status |
| **Projects** | Campaigns with cover image, objective, dates, priority, status and auto or manual progress, plus linked tasks, content, assets and reference links. Grid and list views. |
| **Tasks** | Today, Upcoming, All and Completed views; quick add; priorities; brand and campaign links |
| **Content Studio** | Briefs built from templates (reel script, talking head, educational, promotional, storytelling, YouTube). Templates supply structure only and never generated copy. The brand voice guide sits beside the editor, and a brief can be sent to the calendar. |
| **Idea Bank** | Capture ideas, shortlist them, and convert them into a scheduled content item or a campaign |
| **Asset Library** | Real uploads to a private Supabase Storage bucket, plus external links. Preview, search, filters, categories and campaign links. |
| **Reports** | Content planned and published, breakdowns by platform, format and pipeline, monthly publishing by brand (chart + table), campaign progress and task completion. No reach or engagement figures are fabricated. |
| **Settings** | Profile, password, workspace name, members and roles, integration status |

The **brand switcher** (All Brands / LMP / TBC) filters every module and re-tints accents with the selected brand's own tokens.

## Quick start (local)

```bash
npm install
cp .env.example .env.local      # add your Supabase URL + anon key
npm run dev                     # http://localhost:5173
```

Without Supabase credentials the app shows a **setup screen** and an optional **preview mode**. Preview mode keeps data in the tab's memory only, so nothing is saved, and it is clearly labelled.

```bash
npm run build      # type-check + production build to dist/
npm run preview    # serve the production build
```

## Documentation

- [`DEPLOYMENT_GUIDE.md`](DEPLOYMENT_GUIDE.md): Supabase setup, Vercel, environment variables, custom domain, go-live checklist
- [`DATABASE_SCHEMA.md`](DATABASE_SCHEMA.md): tables, relationships, RLS and storage security
- [`DEVELOPMENT_GUIDE.md`](DEVELOPMENT_GUIDE.md): architecture, conventions, adding brands and features
- [`BRAND_RESEARCH_REPORT.md`](BRAND_RESEARCH_REPORT.md): the research behind both brand profiles
- [`.env.example`](.env.example): required environment variables

## Security at a glance

- Only the public Supabase **anon** key is used in the browser. The service-role key is never referenced.
- Every table has Row Level Security. Workspace members can read; owners, admins and editors can write; viewers are read-only.
- Composite foreign keys make cross-brand links impossible: a TBC post can't be attached to an LMP campaign or asset.
- Files live in a private bucket, scoped by workspace path and served through short-lived signed URLs.

## Stack

React 19 · TypeScript · Vite 8 · Tailwind CSS 4 · Framer Motion · TanStack Query · React Router 7 · Lucide · date-fns · Supabase JS 2
