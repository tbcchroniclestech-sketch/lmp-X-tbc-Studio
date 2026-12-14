import { useEffect, useState, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, CircleDashed, LogOut, UserPlus } from 'lucide-react'
import type { Role } from '@/lib/types'
import { backend } from '@/lib/backend'
import { env } from '@/lib/env'
import { ROLES } from '@/lib/constants'
import { errorMessage, initials } from '@/lib/utils'
import { useAuth } from '@/state/auth'
import { useWorkspace } from '@/state/workspace'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/Field'
import { PageHeader, Reveal } from '@/components/ui/misc'
import { useConfirm } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'

function Card({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <Reveal className="card grid gap-5 p-6 md:grid-cols-[240px_1fr]">
      <div><h2 className="font-display text-[26px] leading-tight">{title}</h2>{description && <p className="mt-1 text-[13px] text-subtle">{description}</p>}</div>
      <div>{children}</div>
    </Reveal>
  )
}

export default function Settings() {
  const { user } = useAuth()
  const { workspace, isAdmin, refresh } = useWorkspace()
  const qc = useQueryClient()
  const toast = useToast()
  const confirm = useConfirm()
  const profile = useQuery({ queryKey: ['profile', user?.id], queryFn: () => backend!.getProfile(), enabled: !!user })
  const members = useQuery({ queryKey: ['members', workspace?.id], queryFn: () => backend!.listMembers(workspace!.id), enabled: !!workspace })

  const [name, setName] = useState(''); const [title, setTitle] = useState('')
  const [pw, setPw] = useState(''); const [pw2, setPw2] = useState('')
  const [wsName, setWsName] = useState('')
  const [invite, setInvite] = useState(''); const [role, setRole] = useState<Role>('editor')
  const [busy, setBusy] = useState<string | null>(null)
  useEffect(() => { if (profile.data) { setName(profile.data.full_name ?? ''); setTitle(profile.data.job_title ?? '') } }, [profile.data])
  useEffect(() => { if (workspace) setWsName(workspace.name) }, [workspace])

  const run = async (key: string, fn: () => Promise<unknown>, ok: string) => {
    setBusy(key)
    try { await fn(); toast(ok) } catch (e) { toast(errorMessage(e), 'error') } finally { setBusy(null) }
  }

  const integrations = [
    { name: 'Supabase (database, auth, storage)', ok: backend?.kind === 'supabase', detail: backend?.kind === 'supabase' ? new URL(env.supabaseUrl).host : 'Preview mode — not connected' },
    { name: 'Instagram / Meta insights', ok: false, detail: 'Not connected — reports show internal workflow data only' },
    { name: 'YouTube Analytics', ok: false, detail: 'Not connected' },
    { name: 'AI writing assistant', ok: false, detail: 'Not configured — needs a server-side API key and a cost estimate first' },
  ]

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader eyebrow="Configure" title="Settings" />
      <div className="flex flex-col gap-4">
        <Card title="Your profile" description={user?.email}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" htmlFor="s-name"><Input id="s-name" value={name} onChange={(e) => setName(e.target.value)} /></Field>
            <Field label="Role / title" htmlFor="s-title"><Input id="s-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Social Media Manager" /></Field>
          </div>
          <div className="mt-4 flex justify-end"><Button loading={busy === 'profile'} onClick={() => run('profile', async () => { await backend!.updateProfile({ full_name: name.trim() || null, job_title: title.trim() || null }); await qc.invalidateQueries({ queryKey: ['profile'] }) }, 'Profile saved')}>Save profile</Button></div>
        </Card>

        <Card title="Password" description="At least 8 characters.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="New password" htmlFor="s-pw"><Input id="s-pw" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
            <Field label="Confirm" htmlFor="s-pw2"><Input id="s-pw2" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></Field>
          </div>
          <div className="mt-4 flex justify-end">
            <Button variant="secondary" disabled={!pw} loading={busy === 'pw'} onClick={() => run('pw', async () => {
              if (pw.length < 8) throw new Error('Use at least 8 characters.'); if (pw !== pw2) throw new Error('Passwords don’t match.')
              await backend!.auth.updatePassword(pw); setPw(''); setPw2('')
            }, 'Password updated')}>Update password</Button>
          </div>
        </Card>

        <Card title="Workspace" description="Shared by everyone on the team.">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <Field label="Workspace name" htmlFor="s-ws" className="flex-1"><Input id="s-ws" value={wsName} onChange={(e) => setWsName(e.target.value)} disabled={!isAdmin} /></Field>
            {isAdmin && <Button variant="secondary" loading={busy === 'ws'} disabled={!wsName.trim() || wsName === workspace?.name} onClick={() => run('ws', async () => { await backend!.renameWorkspace(workspace!.id, wsName.trim()); await refresh() }, 'Workspace renamed')}>Rename</Button>}
          </div>
        </Card>

        <Card title="Members" description="Teammates sign up first, then an owner or admin adds them here by email.">
          <ul className="mb-4 flex flex-col divide-y divide-line rounded-xl border border-line">
            {(members.data ?? []).map((m) => {
              const me = m.user_id === user?.id
              const nm = m.profile?.full_name || m.profile?.email || 'Member'
              return (
                <li key={m.user_id} className="flex items-center gap-3 px-3 py-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-navy text-[11px] font-semibold text-white">{initials(nm)}</span>
                  <span className="min-w-0 flex-1"><span className="block truncate text-[13.5px] font-medium">{nm}{me && ' (you)'}</span><span className="block truncate text-[12px] text-subtle">{m.profile?.email}</span></span>
                  {isAdmin && !me && m.role !== 'owner' ? (
                    <>
                      <select value={m.role} aria-label={`Role for ${nm}`} onChange={(e) => run('role', async () => { await backend!.updateMemberRole(workspace!.id, m.user_id, e.target.value as Role); await members.refetch() }, 'Role updated')} className="h-8 rounded-lg border border-line bg-paper px-2 text-[12.5px]">
                        {ROLES.filter((r) => r.value !== 'owner').map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                      </select>
                      <Button size="sm" variant="ghost" className="text-danger" onClick={async () => { if (await confirm({ title: `Remove ${nm}?`, body: 'They lose access to this workspace immediately.', confirmLabel: 'Remove', danger: true })) run('rm', async () => { await backend!.removeMember(workspace!.id, m.user_id); await members.refetch() }, 'Member removed') }}>Remove</Button>
                    </>
                  ) : <span className="text-[12.5px] capitalize text-subtle">{m.role}</span>}
                </li>
              )
            })}
          </ul>
          {isAdmin && (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <Field label="Add by email" htmlFor="s-inv" className="flex-1"><Input id="s-inv" type="email" value={invite} onChange={(e) => setInvite(e.target.value)} placeholder="teammate@example.com" /></Field>
              <Select aria-label="Role" value={role} onChange={(e) => setRole(e.target.value as Role)} className="sm:w-36">{ROLES.filter((r) => r.value !== 'owner').map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}</Select>
              <Button icon={<UserPlus className="h-4 w-4" />} disabled={!invite.trim()} loading={busy === 'inv'} onClick={() => run('inv', async () => { await backend!.addMember(workspace!.id, invite.trim(), role); setInvite(''); await members.refetch() }, 'Member added')}>Add</Button>
            </div>
          )}
          <p className="mt-3 text-[12px] text-subtle">{ROLES.map((r) => `${r.label}: ${r.hint}`).join(' · ')}</p>
        </Card>

        <Card title="Integrations" description="What this workspace is actually connected to.">
          <ul className="flex flex-col gap-2">
            {integrations.map((i) => (
              <li key={i.name} className="flex items-start gap-3 rounded-xl border border-line px-3 py-2.5">
                {i.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 text-ok" /> : <CircleDashed className="mt-0.5 h-4 w-4 text-muted" />}
                <span><span className="block text-[13.5px] font-medium">{i.name}</span><span className="block text-[12px] text-subtle">{i.detail}</span></span>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Session">
          <Button variant="secondary" icon={<LogOut className="h-4 w-4" />} onClick={() => backend?.auth.signOut()}>Log out</Button>
        </Card>
      </div>
    </div>
  )
}
