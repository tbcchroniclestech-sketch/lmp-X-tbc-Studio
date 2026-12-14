import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js'
import { env } from '../env'
import type { Member, Profile, Role, SessionUser, TableName, Workspace } from '../types'
import type { Backend } from './types'

const BUCKET = 'assets'
const PAGE = 1000

const toUser = (u: User | null | undefined): SessionUser | null =>
  u ? { id: u.id, email: u.email ?? '', full_name: (u.user_metadata?.full_name as string | undefined) ?? null } : null

function check<T = unknown>(res: { data?: unknown; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data as T
}

export function createSupabaseBackend(): Backend {
  const sb: SupabaseClient = createClient(env.supabaseUrl, env.supabaseAnonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' },
  })

  const uidOrThrow = async () => {
    const { data } = await sb.auth.getUser()
    if (!data.user) throw new Error('Your session has expired. Please sign in again.')
    return data.user.id
  }

  return {
    kind: 'supabase',

    auth: {
      async getUser() {
        const { data } = await sb.auth.getSession()
        return toUser(data.session?.user)
      },
      onChange(cb) {
        const { data } = sb.auth.onAuthStateChange((event, session) => cb(toUser(session?.user), event))
        return () => data.subscription.unsubscribe()
      },
      async signIn(email, password) {
        check(await sb.auth.signInWithPassword({ email, password }))
      },
      async signUp(email, password, fullName) {
        const data = check<{ session: unknown }>(await sb.auth.signUp({
          email, password,
          options: { data: { full_name: fullName }, emailRedirectTo: `${env.siteUrl}/` },
        }))
        return { needsConfirmation: !data.session }
      },
      async signOut() { check(await sb.auth.signOut()) },
      async requestPasswordReset(email) {
        check(await sb.auth.resetPasswordForEmail(email, { redirectTo: `${env.siteUrl}/reset-password` }))
      },
      async updatePassword(password) { check(await sb.auth.updateUser({ password })) },
    },

    async getProfile() {
      const id = await uidOrThrow()
      return check(await sb.from('profiles').select('*').eq('id', id).maybeSingle()) as Profile | null
    },
    async updateProfile(patch) {
      const id = await uidOrThrow()
      return check(await sb.from('profiles').update(patch).eq('id', id).select('*').single()) as Profile
    },

    async listWorkspaces() {
      const id = await uidOrThrow()
      const rows = check(await sb.from('workspace_members')
        .select('role, workspaces(id, name, created_at)').eq('user_id', id)) as unknown as
        { role: Role; workspaces: { id: string; name: string; created_at: string } | null }[]
      return rows.filter((r) => r.workspaces).map((r) => ({ ...r.workspaces!, role: r.role })) as Workspace[]
    },
    async createWorkspace(name) {
      return check(await sb.rpc('create_workspace', { p_name: name })) as string
    },
    async renameWorkspace(id, name) {
      check(await sb.from('workspaces').update({ name }).eq('id', id))
    },
    async listMembers(workspaceId) {
      const members = check(await sb.from('workspace_members').select('*').eq('workspace_id', workspaceId)) as Member[]
      const ids = members.map((m) => m.user_id)
      const profiles = ids.length
        ? (check(await sb.from('profiles').select('*').in('id', ids)) as Profile[]) : []
      return members.map((m) => ({ ...m, profile: profiles.find((p) => p.id === m.user_id) }))
    },
    async addMember(workspaceId, email, role) {
      check(await sb.rpc('add_workspace_member', { p_workspace: workspaceId, p_email: email, p_role: role }))
    },
    async updateMemberRole(workspaceId, userId, role) {
      check(await sb.from('workspace_members').update({ role }).eq('workspace_id', workspaceId).eq('user_id', userId))
    },
    async removeMember(workspaceId, userId) {
      check(await sb.from('workspace_members').delete().eq('workspace_id', workspaceId).eq('user_id', userId))
    },

    async list(table, workspaceId) {
      if (table === 'activity_logs') {
        return check(await sb.from(table).select('*').eq('workspace_id', workspaceId)
          .order('created_at', { ascending: false }).limit(300)) as never
      }
      const out: unknown[] = []
      for (let from = 0; ; from += PAGE) {
        const rows = check(await sb.from(table).select('*').eq('workspace_id', workspaceId)
          .order('created_at', { ascending: true }).range(from, from + PAGE - 1)) as unknown[]
        out.push(...rows)
        if (rows.length < PAGE) break
      }
      return out as never
    },
    async insert(table, row) {
      return check(await sb.from(table).insert(row).select('*').single()) as never
    },
    async insertMany(table, rows) {
      if (!rows.length) return []
      return check(await sb.from(table).insert(rows).select('*')) as never
    },
    async update(table, id, patch) {
      const { id: _i, workspace_id: _w, created_at: _c, updated_at: _u, ...clean } = patch as Record<string, unknown>
      void _i; void _w; void _c; void _u
      return check(await sb.from(table).update(clean).eq('id', id).select('*').single()) as never
    },
    async remove(table: TableName, id) {
      check(await sb.from(table).delete().eq('id', id))
    },

    storage: {
      async upload(path, file) {
        check(await sb.storage.from(BUCKET).upload(path, file, { upsert: false, contentType: file.type || undefined, cacheControl: '3600' }))
        return path
      },
      async url(path) {
        const data = check<{ signedUrl: string }>(await sb.storage.from(BUCKET).createSignedUrl(path, 60 * 60))
        return data.signedUrl
      },
      async remove(path) { check(await sb.storage.from(BUCKET).remove([path])) },
    },
  }
}
