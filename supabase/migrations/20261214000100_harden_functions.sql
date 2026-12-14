-- Hardening after Supabase security advisor review.
-- 1) Trigger functions are never called through the API: revoke EXECUTE from every client role.
-- 2) RLS helper functions are needed by signed-in users (policies run as the caller),
--    but never by anonymous visitors.
-- 3) Pin search_path on the remaining functions.

revoke execute on function public.handle_new_user()   from public, anon, authenticated;
revoke execute on function public.log_activity()      from public, anon, authenticated;
revoke execute on function public.set_updated_at()    from public, anon, authenticated;
revoke execute on function public.tasks_completed_at() from public, anon, authenticated;

revoke execute on function public.is_member(uuid)         from public, anon;
revoke execute on function public.can_edit(uuid)          from public, anon;
revoke execute on function public.is_admin(uuid)          from public, anon;
revoke execute on function public.shares_workspace(uuid)  from public, anon;
revoke execute on function public.workspace_from_path(text) from public, anon;
grant  execute on function public.is_member(uuid)         to authenticated;
grant  execute on function public.can_edit(uuid)          to authenticated;
grant  execute on function public.is_admin(uuid)          to authenticated;
grant  execute on function public.shares_workspace(uuid)  to authenticated;
grant  execute on function public.workspace_from_path(text) to authenticated;

alter function public.set_updated_at()          set search_path = public;
alter function public.tasks_completed_at()      set search_path = public;
alter function public.workspace_from_path(text) set search_path = public;
