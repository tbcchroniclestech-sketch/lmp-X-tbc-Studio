import type { ActivityLog, Member, Profile, Role, SessionUser, TableName, Workspace } from '../types'
import { uid } from '../utils'
import type { Backend } from './types'

/**
 * PREVIEW-ONLY backend. Holds everything in this browser tab's memory so the
 * interface can be explored before Supabase is configured. Nothing is saved:
 * a refresh wipes it. The UI shows a permanent banner while this is active.
 */
export function createMemoryBackend(): Backend {
  const user: SessionUser = { id: uid(), email: 'preview@lmp-social-studio.local', full_name: 'Preview User' }
  let profile: Profile = { id: user.id, email: user.email, full_name: user.full_name ?? null, job_title: null, avatar_url: null }
  let signedIn = true
  const listeners = new Set<(u: SessionUser | null, e: string) => void>()
  const workspaces: Workspace[] = []
  const members: Member[] = []
  const tables = new Map<string, Record<string, unknown>[]>()
  const files = new Map<string, string>()
  let logId = 1

  const tbl = (t: string) => { if (!tables.has(t)) tables.set(t, []); return tables.get(t)! }
  const now = () => new Date().toISOString()
  const label = (r: Record<string, unknown>) => String(r.title ?? r.name ?? r.topic ?? 'Untitled')
  const kind: Record<string, string> = {
    content_items: 'content', content_briefs: 'brief', projects: 'campaign', tasks: 'task', ideas: 'idea', assets: 'asset',
  }
  const log = (t: string, action: ActivityLog['action'], r: Record<string, unknown>, summary: string) => {
    if (!kind[t]) return
    tbl('activity_logs').unshift({
      id: logId++, workspace_id: r.workspace_id, brand_id: action === 'deleted' ? null : r.brand_id, actor_id: user.id,
      entity_type: kind[t], entity_id: r.id, action, summary, created_at: now(),
    })
  }
  const defaults: Record<string, Record<string, unknown>> = {
    projects: { priority: 'medium', status: 'planning', reference_links: [], progress_override: null },
    content_items: { status: 'idea' },
    tasks: { priority: 'medium', completed: false, completed_at: null },
    ideas: { status: 'new' },
    content_briefs: { template: 'blank', status: 'draft', reference_links: [] },
    assets: { tags: [] },
    brand_research: { sort_order: 0 },
  }
  const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v))

  const insertOne = (t: string, row: Record<string, unknown>) => {
    const r: Record<string, unknown> = {
      id: uid(), created_at: now(), updated_at: now(), created_by: user.id, ...(defaults[t] ?? {}), ...row,
    }
    if (t === 'tasks' && r.completed && !r.completed_at) r.completed_at = now()
    tbl(t).push(r)
    log(t, 'created', r, `Created ${kind[t]} "${label(r)}"`)
    return clone(r)
  }

  return {
    kind: 'memory',
    auth: {
      async getUser() { return signedIn ? user : null },
      onChange(cb) { listeners.add(cb); return () => listeners.delete(cb) },
      async signIn() { signedIn = true; listeners.forEach((l) => l(user, 'SIGNED_IN')) },
      async signUp() { signedIn = true; listeners.forEach((l) => l(user, 'SIGNED_IN')); return { needsConfirmation: false } },
      async signOut() { signedIn = false; listeners.forEach((l) => l(null, 'SIGNED_OUT')) },
      async requestPasswordReset() { /* preview: no email is sent */ },
      async updatePassword() { /* preview */ },
    },
    async getProfile() { return { ...profile } },
    async updateProfile(patch) { profile = { ...profile, ...patch }; return { ...profile } },

    async listWorkspaces() { return workspaces.map((w) => ({ ...w })) },
    async createWorkspace(name) {
      const id = uid()
      workspaces.push({ id, name, created_at: now(), role: 'owner' })
      members.push({ workspace_id: id, user_id: user.id, role: 'owner', created_at: now() })
      return id
    },
    async renameWorkspace(id, name) { const w = workspaces.find((x) => x.id === id); if (w) w.name = name },
    async listMembers(ws) {
      return members.filter((m) => m.workspace_id === ws).map((m) => ({ ...m, profile: m.user_id === user.id ? profile : undefined }))
    },
    async addMember() { throw new Error('Inviting teammates needs Supabase — it is not available in preview mode.') },
    async updateMemberRole(ws, userId, role: Role) {
      const m = members.find((x) => x.workspace_id === ws && x.user_id === userId); if (m) m.role = role
    },
    async removeMember() { throw new Error('Not available in preview mode.') },

    async list(table: TableName, ws) {
      return clone(tbl(table).filter((r) => r.workspace_id === ws)) as never
    },
    async insert(table, row) { return insertOne(table, row as Record<string, unknown>) as never },
    async insertMany(table, rows) { return rows.map((r) => insertOne(table, r as Record<string, unknown>)) as never },
    async update(table, id, patch) {
      const r = tbl(table).find((x) => x.id === id)
      if (!r) throw new Error('Record not found')
      const before = { ...r }
      Object.assign(r, patch, { updated_at: now() })
      if (table === 'tasks') {
        if (r.completed && !before.completed) { r.completed_at = now(); log(table, 'completed', r, `Completed task "${label(r)}"`) }
        else if (!r.completed) r.completed_at = null
        if (r.completed === before.completed) log(table, 'updated', r, `Updated task "${label(r)}"`)
      } else if ('status' in r && r.status !== before.status) {
        log(table, 'status_changed', r, `Moved ${kind[table]} "${label(r)}" to ${String(r.status).replace(/_/g, ' ')}`)
      } else log(table, 'updated', r, `Updated ${kind[table]} "${label(r)}"`)
      return clone(r) as never
    },
    async remove(table, id) {
      const list = tbl(table)
      const i = list.findIndex((x) => x.id === id)
      if (i < 0) return
      const [r] = list.splice(i, 1)
      log(table, 'deleted', r, `Deleted ${kind[table]} "${label(r)}"`)
      // emulate ON DELETE SET NULL for links
      const fk: Record<string, [string, string][]> = {
        projects: [['content_items', 'project_id'], ['tasks', 'project_id'], ['assets', 'project_id'], ['content_briefs', 'project_id'], ['ideas', 'converted_project_id']],
        content_items: [['tasks', 'content_item_id'], ['content_briefs', 'content_item_id'], ['ideas', 'converted_content_id']],
        assets: [['content_items', 'asset_id']],
      }
      for (const [t, col] of fk[table] ?? []) tbl(t).forEach((x) => { if (x[col] === id) x[col] = null })
    },

    storage: {
      async upload(path, file) { files.set(path, URL.createObjectURL(file)); return path },
      async url(path) { const u = files.get(path); if (!u) throw new Error('File not found'); return u },
      async remove(path) { const u = files.get(path); if (u) URL.revokeObjectURL(u); files.delete(path) },
    },
  }
}
