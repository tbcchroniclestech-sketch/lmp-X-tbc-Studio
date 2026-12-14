-- =====================================================================
-- LMP SOCIAL STUDIO — initial schema
-- Multi-brand social media workspace (LMP Co-working Lounge + TBC)
--
-- Isolation model
--   * Every row belongs to exactly one workspace (workspace_id).
--   * Every brand-related row also belongs to exactly one brand, and the
--     (brand_id, workspace_id) pair is enforced with a composite foreign key,
--     so a row can never point at a brand from another workspace.
--   * Links between brand-related rows (content -> campaign, content -> asset,
--     task -> campaign ...) use composite keys that include brand_id, so a TBC
--     reel can never be attached to an LMP campaign or asset.
--   * Row Level Security: members of a workspace can read it; owners, admins
--     and editors can write; viewers are read-only.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Generic helpers
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- Profiles (1:1 with auth.users)
-- ---------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text,
  full_name   text check (char_length(full_name) <= 120),
  job_title   text check (char_length(job_title) <= 120),
  avatar_url  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Workspaces & membership
-- ---------------------------------------------------------------------
create table public.workspaces (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 80),
  created_by  uuid references auth.users(id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger workspaces_updated_at before update on public.workspaces
  for each row execute function public.set_updated_at();

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  role         text not null default 'editor' check (role in ('owner','admin','editor','viewer')),
  created_at   timestamptz not null default now(),
  primary key (workspace_id, user_id)
);
create index workspace_members_user_idx on public.workspace_members(user_id);

-- Membership checks. SECURITY DEFINER so policies on workspace_members do
-- not recurse into themselves.
create or replace function public.is_member(ws uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.workspace_members m
                 where m.workspace_id = ws and m.user_id = auth.uid());
$$;

create or replace function public.can_edit(ws uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.workspace_members m
                 where m.workspace_id = ws and m.user_id = auth.uid()
                   and m.role in ('owner','admin','editor'));
$$;

create or replace function public.is_admin(ws uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.workspace_members m
                 where m.workspace_id = ws and m.user_id = auth.uid()
                   and m.role in ('owner','admin'));
$$;

create or replace function public.shares_workspace(other uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.workspace_members a
                 join public.workspace_members b on a.workspace_id = b.workspace_id
                 where a.user_id = auth.uid() and b.user_id = other);
$$;

-- ---------------------------------------------------------------------
-- Brands
-- ---------------------------------------------------------------------
create table public.brands (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces(id) on delete cascade,
  name          text not null check (char_length(name) between 1 and 120),
  short_name    text not null check (char_length(short_name) between 1 and 24),
  slug          text not null check (slug ~ '^[a-z0-9-]{2,40}$'),
  tagline       text,
  description   text,
  logo_url      text,
  tokens        jsonb not null default '{}'::jsonb,
  instagram_url text,
  youtube_url   text,
  website_url   text,
  sort_order    int not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (workspace_id, slug),
  unique (id, workspace_id)
);
create trigger brands_updated_at before update on public.brands
  for each row execute function public.set_updated_at();

create table public.brand_profiles (
  id              uuid primary key default gen_random_uuid(),
  workspace_id    uuid not null,
  brand_id        uuid not null unique,
  overview        jsonb not null default '{}'::jsonb,
  identity        jsonb not null default '{}'::jsonb,
  social_strategy jsonb not null default '{}'::jsonb,
  opportunities   jsonb not null default '{}'::jsonb,
  recommendations jsonb not null default '[]'::jsonb,
  researched_on   date,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  foreign key (brand_id, workspace_id) references public.brands(id, workspace_id) on delete cascade
);
create trigger brand_profiles_updated_at before update on public.brand_profiles
  for each row execute function public.set_updated_at();

create table public.brand_research (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null,
  brand_id      uuid not null,
  section       text not null check (section in
                  ('overview','identity','audience','content','performance','social_strategy',
                   'opportunity','gap','competitor','recommendation')),
  title         text not null,
  body          text not null default '',
  evidence      text not null check (evidence in ('verified','observation','recommendation','unavailable')),
  source_label  text,
  source_url    text,
  captured_on   date,
  sort_order    int not null default 0,
  created_by    uuid default auth.uid() references auth.users(id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  foreign key (brand_id, workspace_id) references public.brands(id, workspace_id) on delete cascade
);
create index brand_research_brand_idx on public.brand_research(brand_id, section);
create trigger brand_research_updated_at before update on public.brand_research
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Projects / campaigns
-- ---------------------------------------------------------------------
create table public.projects (
  id               uuid primary key default gen_random_uuid(),
  workspace_id     uuid not null,
  brand_id         uuid not null,
  name             text not null check (char_length(name) between 1 and 160),
  description      text,
  objective        text,
  cover_path       text,
  start_date       date,
  end_date         date,
  priority         text not null default 'medium' check (priority in ('low','medium','high','urgent')),
  status           text not null default 'planning' check (status in ('planning','active','on_hold','completed','archived')),
  progress_override int check (progress_override between 0 and 100),
  reference_links  text[] not null default '{}',
  created_by       uuid default auth.uid() references auth.users(id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (end_date is null or start_date is null or end_date >= start_date),
  unique (id, brand_id),
  foreign key (brand_id, workspace_id) references public.brands(id, workspace_id) on delete cascade
);
create index projects_ws_idx on public.projects(workspace_id, brand_id);
create trigger projects_updated_at before update on public.projects
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Assets (files in Storage, or external links)
-- ---------------------------------------------------------------------
create table public.assets (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null,
  brand_id      uuid not null,
  project_id    uuid,
  name          text not null check (char_length(name) between 1 and 200),
  category      text not null check (category in ('logo','image','video','reference','campaign_file','document','link')),
  storage_path  text,
  external_url  text,
  mime_type     text,
  size_bytes    bigint,
  notes         text,
  tags          text[] not null default '{}',
  created_by    uuid default auth.uid() references auth.users(id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check (storage_path is not null or external_url is not null),
  unique (id, brand_id),
  foreign key (brand_id, workspace_id) references public.brands(id, workspace_id) on delete cascade,
  foreign key (project_id, brand_id) references public.projects(id, brand_id) on delete set null (project_id)
);
create index assets_ws_idx on public.assets(workspace_id, brand_id);
create trigger assets_updated_at before update on public.assets
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Content calendar items
-- ---------------------------------------------------------------------
create table public.content_items (
  id               uuid primary key default gen_random_uuid(),
  workspace_id     uuid not null,
  brand_id         uuid not null,
  project_id       uuid,
  asset_id         uuid,
  title            text not null check (char_length(title) between 1 and 200),
  platform         text not null check (platform in ('instagram','youtube','facebook','linkedin','custom')),
  custom_platform  text,
  format           text not null check (format in ('reel','post','carousel','story','youtube_video','youtube_short')),
  publish_date     date,
  publish_time     time,
  caption          text,
  hook             text,
  creative_brief   text,
  reference_url    text,
  status           text not null default 'idea' check (status in
                     ('idea','planning','in_progress','ready_for_review','approved','scheduled','published')),
  published_at     timestamptz,
  created_by       uuid default auth.uid() references auth.users(id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (id, brand_id),
  foreign key (brand_id, workspace_id) references public.brands(id, workspace_id) on delete cascade,
  foreign key (project_id, brand_id) references public.projects(id, brand_id) on delete set null (project_id),
  foreign key (asset_id, brand_id) references public.assets(id, brand_id) on delete set null (asset_id)
);
create index content_items_ws_idx on public.content_items(workspace_id, brand_id, publish_date);
create trigger content_items_updated_at before update on public.content_items
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Tasks
-- ---------------------------------------------------------------------
create table public.tasks (
  id               uuid primary key default gen_random_uuid(),
  workspace_id     uuid not null,
  brand_id         uuid not null,
  project_id       uuid,
  content_item_id  uuid,
  title            text not null check (char_length(title) between 1 and 200),
  description      text,
  due_date         date,
  priority         text not null default 'medium' check (priority in ('low','medium','high','urgent')),
  completed        boolean not null default false,
  completed_at     timestamptz,
  created_by       uuid default auth.uid() references auth.users(id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  foreign key (brand_id, workspace_id) references public.brands(id, workspace_id) on delete cascade,
  foreign key (project_id, brand_id) references public.projects(id, brand_id) on delete set null (project_id),
  foreign key (content_item_id, brand_id) references public.content_items(id, brand_id) on delete set null (content_item_id)
);
create index tasks_ws_idx on public.tasks(workspace_id, brand_id, due_date);
create trigger tasks_updated_at before update on public.tasks
  for each row execute function public.set_updated_at();

create or replace function public.tasks_completed_at()
returns trigger language plpgsql as $$
begin
  if new.completed and (tg_op = 'INSERT' or not old.completed) then
    new.completed_at := coalesce(new.completed_at, now());
  elsif not new.completed then
    new.completed_at := null;
  end if;
  return new;
end $$;
create trigger tasks_completed_at before insert or update on public.tasks
  for each row execute function public.tasks_completed_at();

-- ---------------------------------------------------------------------
-- Idea bank
-- ---------------------------------------------------------------------
create table public.ideas (
  id                    uuid primary key default gen_random_uuid(),
  workspace_id          uuid not null,
  brand_id              uuid not null,
  title                 text not null check (char_length(title) between 1 and 200),
  description           text,
  category              text,
  platform              text check (platform in ('instagram','youtube','facebook','linkedin','custom')),
  format                text check (format in ('reel','post','carousel','story','youtube_video','youtube_short')),
  hook                  text,
  reference_url         text,
  notes                 text,
  status                text not null default 'new' check (status in ('new','shortlisted','converted','archived')),
  converted_content_id  uuid,
  converted_project_id  uuid,
  created_by            uuid default auth.uid() references auth.users(id) on delete set null,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  foreign key (brand_id, workspace_id) references public.brands(id, workspace_id) on delete cascade,
  foreign key (converted_content_id, brand_id) references public.content_items(id, brand_id) on delete set null (converted_content_id),
  foreign key (converted_project_id, brand_id) references public.projects(id, brand_id) on delete set null (converted_project_id)
);
create index ideas_ws_idx on public.ideas(workspace_id, brand_id);
create trigger ideas_updated_at before update on public.ideas
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Content Studio briefs
-- ---------------------------------------------------------------------
create table public.content_briefs (
  id               uuid primary key default gen_random_uuid(),
  workspace_id     uuid not null,
  brand_id         uuid not null,
  project_id       uuid,
  content_item_id  uuid,
  template         text not null default 'blank' check (template in
                     ('blank','reel_script','talking_head','educational','promotional','storytelling','youtube_video')),
  topic            text not null check (char_length(topic) between 1 and 200),
  objective        text,
  target_audience  text,
  format           text check (format in ('reel','post','carousel','story','youtube_video','youtube_short')),
  hook             text,
  main_message     text,
  script           text,
  cta              text,
  caption          text,
  hashtags         text,
  reference_links  text[] not null default '{}',
  status           text not null default 'draft' check (status in ('draft','in_review','approved')),
  created_by       uuid default auth.uid() references auth.users(id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  foreign key (brand_id, workspace_id) references public.brands(id, workspace_id) on delete cascade,
  foreign key (project_id, brand_id) references public.projects(id, brand_id) on delete set null (project_id),
  foreign key (content_item_id, brand_id) references public.content_items(id, brand_id) on delete set null (content_item_id)
);
create index content_briefs_ws_idx on public.content_briefs(workspace_id, brand_id);
create trigger content_briefs_updated_at before update on public.content_briefs
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Activity log (written only by triggers)
-- ---------------------------------------------------------------------
create table public.activity_logs (
  id            bigint generated always as identity primary key,
  workspace_id  uuid not null references public.workspaces(id) on delete cascade,
  brand_id      uuid references public.brands(id) on delete set null,
  actor_id      uuid references auth.users(id) on delete set null,
  entity_type   text not null,
  entity_id     uuid,
  action        text not null check (action in ('created','updated','deleted','completed','status_changed')),
  summary       text not null,
  created_at    timestamptz not null default now()
);
create index activity_logs_ws_idx on public.activity_logs(workspace_id, created_at desc);

create or replace function public.log_activity()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  rec     jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  prev    jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) else null end;
  label   text  := coalesce(rec->>'title', rec->>'name', rec->>'topic', 'Untitled');
  kind    text  := case tg_table_name
                     when 'content_items' then 'content'
                     when 'content_briefs' then 'brief'
                     when 'projects' then 'campaign'
                     when 'tasks' then 'task'
                     when 'ideas' then 'idea'
                     when 'assets' then 'asset'
                     else tg_table_name end;
  act     text;
  msg     text;
begin
  if tg_op = 'INSERT' then
    act := 'created';  msg := format('Created %s "%s"', kind, label);
  elsif tg_op = 'DELETE' then
    act := 'deleted';  msg := format('Deleted %s "%s"', kind, label);
  elsif tg_table_name = 'tasks' and (rec->>'completed')::boolean and not (prev->>'completed')::boolean then
    act := 'completed'; msg := format('Completed task "%s"', label);
  elsif rec ? 'status' and rec->>'status' is distinct from prev->>'status' then
    act := 'status_changed';
    msg := format('Moved %s "%s" to %s', kind, label, replace(rec->>'status', '_', ' '));
  else
    -- ignore no-op updates (only updated_at changed)
    if (rec - 'updated_at') = (prev - 'updated_at') then return null; end if;
    act := 'updated';  msg := format('Updated %s "%s"', kind, label);
  end if;

  insert into public.activity_logs (workspace_id, brand_id, actor_id, entity_type, entity_id, action, summary)
  values ((rec->>'workspace_id')::uuid,
          case when tg_op = 'DELETE' then null else (rec->>'brand_id')::uuid end,
          auth.uid(), kind, (rec->>'id')::uuid, act, msg);
  return null;
end $$;

do $$
declare t text;
begin
  foreach t in array array['projects','content_items','tasks','ideas','content_briefs','assets'] loop
    execute format('create trigger %I_activity after insert or update or delete on public.%I
                    for each row execute function public.log_activity()', t, t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- RPCs
-- ---------------------------------------------------------------------

-- Create a workspace and make the caller its owner.
create or replace function public.create_workspace(p_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare ws uuid;
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;
  insert into public.workspaces (name, created_by) values (p_name, auth.uid()) returning id into ws;
  insert into public.workspace_members (workspace_id, user_id, role) values (ws, auth.uid(), 'owner');
  return ws;
end $$;

-- Add an existing user (they must have signed up) to a workspace.
create or replace function public.add_workspace_member(p_workspace uuid, p_email text, p_role text default 'editor')
returns uuid language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  if not public.is_admin(p_workspace) then raise exception 'Only owners and admins can add members'; end if;
  if p_role not in ('admin','editor','viewer') then raise exception 'Invalid role'; end if;
  select id into uid from auth.users where lower(email) = lower(trim(p_email));
  if uid is null then raise exception 'No account found for %. Ask them to sign up first.', p_email; end if;
  insert into public.workspace_members (workspace_id, user_id, role) values (p_workspace, uid, p_role)
  on conflict (workspace_id, user_id) do update set role = excluded.role;
  return uid;
end $$;

revoke all on function public.create_workspace(text) from public, anon;
revoke all on function public.add_workspace_member(uuid, text, text) from public, anon;
grant execute on function public.create_workspace(text) to authenticated;
grant execute on function public.add_workspace_member(uuid, text, text) to authenticated;

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.profiles          enable row level security;
alter table public.workspaces        enable row level security;
alter table public.workspace_members enable row level security;
alter table public.brands            enable row level security;
alter table public.brand_profiles    enable row level security;
alter table public.brand_research    enable row level security;
alter table public.projects          enable row level security;
alter table public.assets            enable row level security;
alter table public.content_items     enable row level security;
alter table public.tasks             enable row level security;
alter table public.ideas             enable row level security;
alter table public.content_briefs    enable row level security;
alter table public.activity_logs     enable row level security;

-- profiles
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.shares_workspace(id));
create policy profiles_insert on public.profiles for insert to authenticated
  with check (id = auth.uid());
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- workspaces
create policy workspaces_select on public.workspaces for select to authenticated
  using (public.is_member(id));
create policy workspaces_update on public.workspaces for update to authenticated
  using (public.is_admin(id)) with check (public.is_admin(id));

-- workspace_members
create policy members_select on public.workspace_members for select to authenticated
  using (public.is_member(workspace_id));
create policy members_update on public.workspace_members for update to authenticated
  using (public.is_admin(workspace_id) and role <> 'owner')
  with check (public.is_admin(workspace_id) and role <> 'owner');
create policy members_delete on public.workspace_members for delete to authenticated
  using ((public.is_admin(workspace_id) and role <> 'owner') or (user_id = auth.uid() and role <> 'owner'));

-- brands: editors manage content, only admins create/delete brands
create policy brands_select on public.brands for select to authenticated using (public.is_member(workspace_id));
create policy brands_insert on public.brands for insert to authenticated with check (public.is_admin(workspace_id));
create policy brands_update on public.brands for update to authenticated
  using (public.can_edit(workspace_id)) with check (public.can_edit(workspace_id));
create policy brands_delete on public.brands for delete to authenticated using (public.is_admin(workspace_id));

-- every other brand-scoped table: members read, editors write
do $$
declare t text;
begin
  foreach t in array array['brand_profiles','brand_research','projects','assets','content_items','tasks','ideas','content_briefs'] loop
    execute format('create policy %I_select on public.%I for select to authenticated using (public.is_member(workspace_id))', t, t);
    execute format('create policy %I_insert on public.%I for insert to authenticated with check (public.can_edit(workspace_id))', t, t);
    execute format('create policy %I_update on public.%I for update to authenticated using (public.can_edit(workspace_id)) with check (public.can_edit(workspace_id))', t, t);
    execute format('create policy %I_delete on public.%I for delete to authenticated using (public.can_edit(workspace_id))', t, t);
  end loop;
end $$;

-- activity log: read-only for members (rows come from the trigger)
create policy activity_select on public.activity_logs for select to authenticated using (public.is_member(workspace_id));

-- No anonymous access to anything
revoke all on all tables in schema public from anon;

-- ---------------------------------------------------------------------
-- Storage: private "assets" bucket, path = <workspace_id>/<brand_id>/<file>
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('assets', 'assets', false, 52428800)
on conflict (id) do nothing;

create or replace function public.workspace_from_path(path text)
returns uuid language plpgsql immutable as $$
begin
  return split_part(path, '/', 1)::uuid;
exception when others then
  return null;
end $$;

create policy assets_read on storage.objects for select to authenticated
  using (bucket_id = 'assets' and public.is_member(public.workspace_from_path(name)));
create policy assets_write on storage.objects for insert to authenticated
  with check (bucket_id = 'assets' and public.can_edit(public.workspace_from_path(name)));
create policy assets_update on storage.objects for update to authenticated
  using (bucket_id = 'assets' and public.can_edit(public.workspace_from_path(name)));
create policy assets_delete on storage.objects for delete to authenticated
  using (bucket_id = 'assets' and public.can_edit(public.workspace_from_path(name)));
