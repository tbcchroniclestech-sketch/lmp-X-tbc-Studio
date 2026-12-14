# Deployment Guide

Target: **GitHub → Vercel (auto-deploy on push) + Supabase (Postgres, Auth, Storage)**.

## 1. Supabase

1. Create a project at <https://supabase.com> (region: Mumbai `ap-south-1` is closest to Vadodara).
2. **SQL Editor → New query**, then run the files in `supabase/migrations/` **in filename order**: `20261214000000_init.sql` first, then `20261214000100_harden_functions.sql`. Together they create:
   - all tables, constraints, triggers and RLS policies
   - the private `assets` storage bucket and its policies
   - the `create_workspace` and `add_workspace_member` RPCs
   - locked-down function permissions: trigger functions can't be called through the API, and the security helpers are signed-in only
3. **Authentication → URL Configuration:**
   - **Site URL:** your production URL, e.g. `https://lmp-social-studio.vercel.app` (or your custom domain)
   - **Redirect URLs:** add `https://<your-domain>/**`, plus `http://localhost:5173/**` for local work
4. **Authentication → Providers → Email:** keep "Confirm email" on.
5. **Authentication → Emails (SMTP):** Supabase's built-in mailer is rate-limited (a few emails per hour). Before inviting the team, add custom SMTP (Resend, Postmark, SES, Zoho…) so confirmation and password-reset mails arrive reliably.
6. **Project Settings → API:** copy the **Project URL** and the **anon / publishable key**. ⚠️ Do **not** copy the `service_role` or secret key anywhere in this project.

### First login

1. Open the deployed site → **Create an account** → confirm the email → sign in.
2. The **Set up your studio** screen creates the workspace and loads the LMP and TBC brand profiles and research into the database. The first user becomes **owner**.
3. Teammates sign up, then the owner adds them in **Settings → Members** with role editor, viewer or admin.
4. Once the team is in, consider **Authentication → Sign In / Providers → disable "Allow new users to sign up"**. Data is already isolated by RLS, but this keeps the tool internal.

## 2. Environment variables

| Variable | Where | Value |
|---|---|---|
| `VITE_SUPABASE_URL` | Vercel (Production, Preview, Development) + `.env.local` | `https://<ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | same | anon / publishable key |
| `VITE_SITE_URL` | optional | canonical URL used in auth emails; defaults to the current origin |

Every `VITE_` variable is embedded in the browser bundle. That is safe for the anon key because RLS enforces access, and it is **never** safe for a service-role key.

Vite reads these **at build time**: after changing them in Vercel, **redeploy**.

## 3. GitHub

```bash
git remote add origin https://github.com/tbcchroniclestech-sketch/lmp-x-tbc-studio.git
git push -u origin main
```

`.gitignore` excludes `node_modules`, `dist`, `.env*` (except `.env.example`) and `.vercel`.

## 4. Vercel

1. <https://vercel.com/new> → **Import** `lmp-x-tbc-studio`.
2. Framework preset **Vite**. Build `npm run build`, output `dist` (already set in `vercel.json`).
3. Add the environment variables from §2 → **Deploy**.
4. Every push to `main` now deploys to production, and every other branch or PR gets a preview URL.

`vercel.json` already provides:

- **SPA rewrites:** any path without a file extension serves `index.html`, so `/calendar`, `/projects/<id>` and `/reset-password` survive refreshes and direct visits. Unknown routes render the in-app 404.
- **Immutable caching** for hashed `/assets/*`.
- **Security headers:** `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy` and `Permissions-Policy`.

### Custom domain

Vercel → Project → **Settings → Domains** → add e.g. `studio.lmpcoworking.com` → create the CNAME it shows (`cname.vercel-dns.com`) at your DNS provider. HTTPS certificates are automatic. Then update Supabase **Site URL / Redirect URLs** to the new domain.

## 5. Go-live checklist

- [ ] Migration ran without errors (Table Editor shows 13 tables; Storage shows the `assets` bucket)
- [ ] Vercel env vars set for Production, then redeployed
- [ ] Sign up → confirmation email arrives → login works
- [ ] Workspace created; Brands shows LMP and TBC with research
- [ ] Create, edit and delete content; drag between days on the calendar
- [ ] Upload an image in Asset Library; preview loads; delete removes it
- [ ] Refresh on `/calendar` and `/projects/<id>` (no 404)
- [ ] Forgot password → email → `/reset-password` → new password works
- [ ] Second account in another workspace cannot see the first one's data
- [ ] Mobile: menu, brand switcher and calendar list view

## 6. Troubleshooting

| Symptom | Cause / fix |
|---|---|
| "Setup required" screen on the live site | Env vars missing at build time → add them and redeploy |
| "new row violates row-level security policy" | User is a viewer, or not a member of the workspace |
| Reset or confirm links go to localhost | Set Supabase **Site URL** / Redirect URLs to the production domain |
| Upload fails "Bucket not found" | Migration's storage section didn't run → re-run the `storage.buckets` insert and policies |
| Emails not arriving | Built-in SMTP rate limit → configure custom SMTP |
