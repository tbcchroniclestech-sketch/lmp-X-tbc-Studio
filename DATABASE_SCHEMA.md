# Database Schema & Security

The schema is defined in `supabase/migrations/20261214000000_init.sql`, with function hardening in `20261214000100_harden_functions.sql`. It was validated on PostgreSQL 16 against stubs of Supabase's `auth` and `storage` schemas, together with an RLS test suite (see *Verification* below).

## Entity map

```
auth.users ─1:1─ profiles
     │
     └─< workspace_members >─ workspaces
                                  │
                                  └─< brands ─1:1─ brand_profiles
                                        │
                                        ├─< brand_research
                                        ├─< projects (campaigns)
                                        │      ▲   ▲   ▲   ▲
                                        ├─< assets ──┘   │   │   (project_id, brand_id)
                                        ├─< content_items ┘   │   (project_id, asset_id → same brand)
                                        ├─< tasks ────────────┘   (project_id, content_item_id → same brand)
                                        ├─< ideas                 (converted_content_id / converted_project_id → same brand)
                                        └─< content_briefs        (project_id, content_item_id → same brand)

activity_logs (written by triggers on projects, content_items, tasks, ideas, content_briefs, assets)
```

## Tables

| Table | Purpose | Key columns |
|---|---|---|
| `profiles` | One per auth user; created by trigger on sign-up | `id` = `auth.users.id`, `email`, `full_name`, `job_title` |
| `workspaces` | A shared studio | `name`, `created_by` |
| `workspace_members` | Membership and role | PK `(workspace_id, user_id)`, `role` ∈ owner / admin / editor / viewer |
| `brands` | A brand inside a workspace | `slug` (unique per workspace), `tokens` jsonb (colours, fonts, texture), social links, `logo_url` |
| `brand_profiles` | Structured brand intelligence (1 per brand) | `overview`, `identity`, `social_strategy`, `opportunities` (jsonb), `recommendations` (jsonb array), `researched_on` |
| `brand_research` | Individual research findings | `section`, `title`, `body`, `evidence` ∈ verified / observation / recommendation / unavailable, `source_label`, `source_url`, `captured_on` |
| `projects` | Campaigns | `objective`, `cover_path`, `start_date`, `end_date`, `priority`, `status`, `progress_override` (0–100 or null = auto), `reference_links text[]` |
| `assets` | Files in Storage or external links | `category`, `storage_path` or `external_url` (one required), `mime_type`, `size_bytes`, `tags text[]`, `project_id` |
| `content_items` | Calendar entries | `platform`, `custom_platform`, `format`, `publish_date`, `publish_time`, `caption`, `hook`, `creative_brief`, `reference_url`, `project_id`, `asset_id`, `status`, `published_at` |
| `tasks` | To-dos | `due_date`, `priority`, `completed`, `completed_at` (set by trigger), `project_id`, `content_item_id` |
| `ideas` | Idea bank | `category`, `platform`, `format`, `hook`, `reference_url`, `notes`, `status`, `converted_content_id`, `converted_project_id` |
| `content_briefs` | Content Studio briefs | `template`, `topic`, `objective`, `target_audience`, `format`, `hook`, `main_message`, `script`, `cta`, `caption`, `hashtags`, `reference_links`, `status`, `content_item_id` |
| `activity_logs` | Read-only audit feed | `entity_type`, `entity_id`, `action` ∈ created / updated / deleted / completed / status_changed, `summary`, `actor_id` |

Enumerations are `CHECK` constraints on `text` columns, so a new value is a one-line migration with no enum juggling.

## Brand isolation (no cross-brand leakage)

1. **Every brand-scoped row carries `workspace_id` and `brand_id`.** A composite FK `(brand_id, workspace_id) → brands(id, workspace_id)` guarantees the brand belongs to the same workspace.
2. **Links between rows include `brand_id`.** For example, `content_items (project_id, brand_id) → projects (id, brand_id)`, and the same pattern applies to assets, tasks, briefs and ideas. Postgres therefore rejects attaching a TBC reel to an LMP campaign.
3. **Deleting a campaign or asset** uses `ON DELETE SET NULL (project_id)` (PG15+ column-list syntax). Linked rows are unlinked but keep their brand.
4. **Deleting a brand** cascades to all of its rows.

## Row Level Security

All 13 public tables have RLS enabled. Helper functions are `SECURITY DEFINER` with a fixed `search_path`, so policies on `workspace_members` don't recurse.

| Helper | True when the caller… |
|---|---|
| `is_member(ws)` | belongs to workspace `ws` |
| `can_edit(ws)` | is owner / admin / editor of `ws` |
| `is_admin(ws)` | is owner / admin of `ws` |
| `shares_workspace(user)` | shares any workspace with `user` |

| Table | select | insert | update | delete |
|---|---|---|---|---|
| profiles | self or co-member | self | self | — |
| workspaces | member | via `create_workspace()` RPC only | admin | — |
| workspace_members | member | via `add_workspace_member()` RPC | admin (not on owners) | admin (not owners) or self (not owner) |
| brands | member | admin | editor+ | admin |
| brand_profiles, brand_research, projects, assets, content_items, tasks, ideas, content_briefs | member | editor+ | editor+ | editor+ |
| activity_logs | member | trigger only | — | — |

The `anon` role has no table privileges.

### RPCs

- `create_workspace(p_name)` creates a workspace and makes the caller its **owner**.
- `add_workspace_member(p_workspace, p_email, p_role)` is admin-only. It adds an existing account by email with role admin, editor or viewer.

## Storage

- Bucket **`assets`**: private, with a 50 MB per-file limit.
- Object path: `<workspace_id>/<brand_id>/<uuid>-<filename>`. Project covers use `<workspace_id>/<brand_id>/covers/…`.
- Policies on `storage.objects`: members can read; editors and above can upload, update and delete. The workspace comes from the first path segment via `workspace_from_path()`, which returns null for malformed paths, so access is denied.
- The app reads files through **signed URLs** valid for 1 hour.

## Triggers

- `on_auth_user_created` creates the profile row.
- `*_updated_at` maintains `updated_at`.
- `tasks_completed_at` sets and clears `completed_at`.
- `*_activity` writes human-readable entries to `activity_logs` (for example, "Moved content 'Cabin walkthrough' to scheduled"). No-op updates are ignored.

## Verification

The migration and policies were exercised on local Postgres 16 with `auth.uid()` stubbed per user. The test confirmed that:

- A TBC content item pointing at an LMP campaign is rejected by FK.
- A second user's workspace sees 0 brands, content, logs or files from the first.
- Inserting into another workspace is rejected by RLS.
- An own-workspace row pointing at a foreign brand is rejected by FK.
- Updates to another workspace's rows affect 0 rows.
- A viewer can read but not insert or update.
- Activity logs record create, status-change and complete events.
- Deleting a campaign unlinks content and keeps its brand.

## Changing the schema

Add a new timestamped file in `supabase/migrations/`. Never edit an applied migration. Run it in the Supabase SQL editor (or `supabase db push`), then update `src/lib/types.ts` and, if needed, `src/lib/constants.ts`.
