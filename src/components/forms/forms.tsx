import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import type { ContentItem, ID, Idea, Project, Task } from '@/lib/types'
import {
  CONTENT_STATUSES, FORMATS, IDEA_STATUSES, PLATFORMS, PRIORITIES, PROJECT_STATUSES,
} from '@/lib/constants'
import { safeUrl } from '@/lib/utils'
import { useWorkspace } from '@/state/workspace'
import { useMutations, useRows } from '@/state/data'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'

/* --------------------------------------------------------------------- */
/* shared bits                                                           */
/* --------------------------------------------------------------------- */
function useDraft<T extends object>(initial: T, open: boolean) {
  const [draft, setDraft] = useState<T>(initial)
  // reset each time the form opens with a different record
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (open) setDraft(initial) }, [open])
  const set = <K extends keyof T>(k: K, v: T[K]) => setDraft((d) => ({ ...d, [k]: v }))
  return [draft, set, setDraft] as const
}

export function BrandSelect({ value, onChange, disabled }: { value: ID; onChange: (id: ID) => void; disabled?: boolean }) {
  const { brands } = useWorkspace()
  return (
    <Field label="Brand" htmlFor="f-brand" required>
      <Select id="f-brand" value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} required>
        <option value="" disabled>Choose a brand</option>
        {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
      </Select>
    </Field>
  )
}

const empty = (s: string | null | undefined) => (s && s.trim() ? s.trim() : null)

function FormModal({ open, onClose, title, description, onSubmit, busy, submitLabel, children, size = 'lg', extraFooter }: {
  open: boolean; onClose: () => void; title: string; description?: string; onSubmit: () => void; busy: boolean
  submitLabel: string; children: ReactNode; size?: 'md' | 'lg'; extraFooter?: ReactNode
}) {
  const submit = (e: FormEvent) => { e.preventDefault(); onSubmit() }
  return (
    <Modal
      open={open} onClose={onClose} title={title} description={description} size={size}
      footer={<>
        {extraFooter && <div className="mr-auto">{extraFooter}</div>}
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit" form="record-form" loading={busy}>{submitLabel}</Button>
      </>}
    >
      <form id="record-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">{children}</form>
    </Modal>
  )
}

/* --------------------------------------------------------------------- */
/* Content item                                                          */
/* --------------------------------------------------------------------- */
export type ContentDraft = Partial<ContentItem>

export function ContentForm({ open, onClose, initial, onSaved }: {
  open: boolean; onClose: () => void; initial?: ContentDraft; onSaved?: (row: ContentItem) => void
}) {
  const { activeBrandId, brands } = useWorkspace()
  const { create, update } = useMutations('content_items')
  const projects = useRows('projects').data ?? []
  const assets = useRows('assets').data ?? []
  const editing = !!initial?.id
  const defaults: ContentDraft = {
    brand_id: activeBrandId !== 'all' ? activeBrandId : brands.length === 1 ? brands[0].id : '',
    title: '', platform: 'instagram', format: 'reel', status: 'planning', publish_date: null, publish_time: null,
    caption: '', hook: '', creative_brief: '', reference_url: '', project_id: null, asset_id: null, custom_platform: '',
    ...initial,
  }
  const [d, set] = useDraft<ContentDraft>(defaults, open)
  const [error, setError] = useState<string | null>(null)
  const brandProjects = useMemo(() => projects.filter((p) => p.brand_id === d.brand_id), [projects, d.brand_id])
  const brandAssets = useMemo(() => assets.filter((a) => a.brand_id === d.brand_id), [assets, d.brand_id])

  const save = async () => {
    setError(null)
    if (!d.brand_id) return setError('Choose a brand.')
    if (!d.title?.trim()) return setError('Give the content a title.')
    if (d.reference_url && !safeUrl(d.reference_url)) return setError('Reference must be a valid link.')
    const row = {
      brand_id: d.brand_id, title: d.title.trim(), platform: d.platform!, format: d.format!, status: d.status!,
      custom_platform: d.platform === 'custom' ? empty(d.custom_platform) : null,
      publish_date: d.publish_date || null, publish_time: d.publish_time || null,
      caption: empty(d.caption), hook: empty(d.hook), creative_brief: empty(d.creative_brief),
      reference_url: d.reference_url ? safeUrl(d.reference_url) : null,
      project_id: d.project_id || null, asset_id: d.asset_id || null,
      published_at: d.status === 'published' ? (d.published_at ?? new Date().toISOString()) : null,
    }
    const saved = editing
      ? await update.mutateAsync({ id: initial!.id!, patch: row })
      : await create.mutateAsync(row)
    onSaved?.(saved)
    onClose()
  }

  const captionLen = d.caption?.length ?? 0
  return (
    <FormModal open={open} onClose={onClose} title={editing ? 'Edit content' : 'New content'} onSubmit={() => save().catch(() => {})}
      busy={create.isPending || update.isPending} submitLabel={editing ? 'Save changes' : 'Add to calendar'}>
      <BrandSelect value={d.brand_id ?? ''} onChange={(v) => { set('brand_id', v); set('project_id', null); set('asset_id', null) }} disabled={editing} />
      <Field label="Status" htmlFor="f-status">
        <Select id="f-status" value={d.status} onChange={(e) => set('status', e.target.value as ContentItem['status'])}>
          {CONTENT_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </Select>
      </Field>
      <Field label="Title" htmlFor="f-title" required className="sm:col-span-2">
        <Input id="f-title" value={d.title ?? ''} onChange={(e) => set('title', e.target.value)} placeholder="e.g. LMP Ka Thappa — Episode 4" maxLength={200} />
      </Field>
      <Field label="Platform" htmlFor="f-platform">
        <Select id="f-platform" value={d.platform} onChange={(e) => set('platform', e.target.value as ContentItem['platform'])}>
          {PLATFORMS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
        </Select>
      </Field>
      {d.platform === 'custom' ? (
        <Field label="Custom platform" htmlFor="f-cp"><Input id="f-cp" value={d.custom_platform ?? ''} onChange={(e) => set('custom_platform', e.target.value)} placeholder="e.g. WhatsApp Channel" /></Field>
      ) : (
        <Field label="Format" htmlFor="f-format">
          <Select id="f-format" value={d.format} onChange={(e) => set('format', e.target.value as ContentItem['format'])}>
            {FORMATS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </Select>
        </Field>
      )}
      {d.platform === 'custom' && (
        <Field label="Format" htmlFor="f-format2" className="sm:col-span-2">
          <Select id="f-format2" value={d.format} onChange={(e) => set('format', e.target.value as ContentItem['format'])}>
            {FORMATS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </Select>
        </Field>
      )}
      <Field label="Publishing date" htmlFor="f-date"><Input id="f-date" type="date" value={d.publish_date ?? ''} onChange={(e) => set('publish_date', e.target.value || null)} /></Field>
      <Field label="Publishing time" htmlFor="f-time"><Input id="f-time" type="time" value={d.publish_time?.slice(0, 5) ?? ''} onChange={(e) => set('publish_time', e.target.value || null)} /></Field>
      <Field label="Campaign" htmlFor="f-proj" hint={!d.brand_id ? 'Choose a brand first' : brandProjects.length ? undefined : 'No campaigns for this brand yet'}>
        <Select id="f-proj" value={d.project_id ?? ''} onChange={(e) => set('project_id', e.target.value || null)} disabled={!d.brand_id}>
          <option value="">No campaign</option>
          {brandProjects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </Select>
      </Field>
      <Field label="Asset" htmlFor="f-asset" hint={d.brand_id && !brandAssets.length ? 'Upload files in the Asset Library' : undefined}>
        <Select id="f-asset" value={d.asset_id ?? ''} onChange={(e) => set('asset_id', e.target.value || null)} disabled={!d.brand_id}>
          <option value="">No asset</option>
          {brandAssets.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </Select>
      </Field>
      <Field label="Hook" htmlFor="f-hook" className="sm:col-span-2" hint="The first line or first second — what stops the scroll.">
        <Input id="f-hook" value={d.hook ?? ''} onChange={(e) => set('hook', e.target.value)} />
      </Field>
      <Field label="Caption" htmlFor="f-caption" className="sm:col-span-2"
        hint={<span className={captionLen > 2200 ? 'text-danger' : ''}>{captionLen.toLocaleString()} / 2,200 characters (Instagram limit)</span>}>
        <Textarea id="f-caption" rows={4} value={d.caption ?? ''} onChange={(e) => set('caption', e.target.value)} />
      </Field>
      <Field label="Creative brief" htmlFor="f-brief" className="sm:col-span-2">
        <Textarea id="f-brief" rows={3} value={d.creative_brief ?? ''} onChange={(e) => set('creative_brief', e.target.value)} placeholder="Shots, props, talent, audio, on-screen text…" />
      </Field>
      <Field label="Reference link" htmlFor="f-ref" className="sm:col-span-2">
        <Input id="f-ref" type="url" inputMode="url" value={d.reference_url ?? ''} onChange={(e) => set('reference_url', e.target.value)} placeholder="https://…" />
      </Field>
      {error && <p className="sm:col-span-2 rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger" role="alert">{error}</p>}
    </FormModal>
  )
}

/* --------------------------------------------------------------------- */
/* Project / campaign                                                    */
/* --------------------------------------------------------------------- */
export function ProjectForm({ open, onClose, initial, onSaved }: {
  open: boolean; onClose: () => void; initial?: Partial<Project>; onSaved?: (p: Project) => void
}) {
  const { activeBrandId, brands } = useWorkspace()
  const { create, update } = useMutations('projects')
  const editing = !!initial?.id
  const [d, set] = useDraft<Partial<Project> & { links: string; manual: boolean }>({
    brand_id: activeBrandId !== 'all' ? activeBrandId : brands.length === 1 ? brands[0].id : '',
    name: '', description: '', objective: '', start_date: null, end_date: null, priority: 'medium', status: 'planning',
    progress_override: null, ...initial,
    links: (initial?.reference_links ?? []).join('\n'), manual: initial?.progress_override != null,
  }, open)
  const [error, setError] = useState<string | null>(null)

  const save = async () => {
    setError(null)
    if (!d.brand_id) return setError('Choose a brand.')
    if (!d.name?.trim()) return setError('Name the campaign.')
    if (d.start_date && d.end_date && d.end_date < d.start_date) return setError('End date is before the start date.')
    const links = d.links.split(/\s+/).map((l) => safeUrl(l)).filter(Boolean) as string[]
    const row = {
      brand_id: d.brand_id, name: d.name.trim(), description: empty(d.description), objective: empty(d.objective),
      start_date: d.start_date || null, end_date: d.end_date || null, priority: d.priority!, status: d.status!,
      progress_override: d.manual ? Math.max(0, Math.min(100, Number(d.progress_override ?? 0))) : null,
      reference_links: links,
    }
    const saved = editing ? await update.mutateAsync({ id: initial!.id!, patch: row }) : await create.mutateAsync(row)
    onSaved?.(saved); onClose()
  }

  return (
    <FormModal open={open} onClose={onClose} title={editing ? 'Edit campaign' : 'New campaign'} onSubmit={() => save().catch(() => {})}
      busy={create.isPending || update.isPending} submitLabel={editing ? 'Save changes' : 'Create campaign'}>
      <BrandSelect value={d.brand_id ?? ''} onChange={(v) => set('brand_id', v)} disabled={editing} />
      <Field label="Status" htmlFor="p-status">
        <Select id="p-status" value={d.status} onChange={(e) => set('status', e.target.value as Project['status'])}>
          {PROJECT_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </Select>
      </Field>
      <Field label="Campaign name" htmlFor="p-name" required className="sm:col-span-2">
        <Input id="p-name" value={d.name ?? ''} onChange={(e) => set('name', e.target.value)} maxLength={160} />
      </Field>
      <Field label="Objective" htmlFor="p-obj" className="sm:col-span-2" hint="One measurable outcome, e.g. “20 tour enquiries in January”.">
        <Input id="p-obj" value={d.objective ?? ''} onChange={(e) => set('objective', e.target.value)} />
      </Field>
      <Field label="Description" htmlFor="p-desc" className="sm:col-span-2">
        <Textarea id="p-desc" rows={3} value={d.description ?? ''} onChange={(e) => set('description', e.target.value)} />
      </Field>
      <Field label="Start date" htmlFor="p-start"><Input id="p-start" type="date" value={d.start_date ?? ''} onChange={(e) => set('start_date', e.target.value || null)} /></Field>
      <Field label="End date" htmlFor="p-end"><Input id="p-end" type="date" value={d.end_date ?? ''} onChange={(e) => set('end_date', e.target.value || null)} /></Field>
      <Field label="Priority" htmlFor="p-prio">
        <Select id="p-prio" value={d.priority} onChange={(e) => set('priority', e.target.value as Project['priority'])}>
          {PRIORITIES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </Select>
      </Field>
      <Field label="Progress" htmlFor="p-manual" hint={d.manual ? 'Manual value' : 'Calculated from tasks done + content published'}>
        <div className="flex h-10 items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-subtle">
            <input id="p-manual" type="checkbox" checked={d.manual} onChange={(e) => set('manual', e.target.checked)} className="h-4 w-4 accent-[var(--brand)]" />
            Set manually
          </label>
          {d.manual && <Input type="number" min={0} max={100} className="w-24" value={d.progress_override ?? 0} onChange={(e) => set('progress_override', Number(e.target.value))} aria-label="Progress percent" />}
        </div>
      </Field>
      <Field label="Reference links" htmlFor="p-links" className="sm:col-span-2" hint="One link per line.">
        <Textarea id="p-links" rows={2} value={d.links} onChange={(e) => set('links', e.target.value)} placeholder="https://…" />
      </Field>
      {error && <p className="sm:col-span-2 rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger" role="alert">{error}</p>}
    </FormModal>
  )
}

/* --------------------------------------------------------------------- */
/* Task                                                                  */
/* --------------------------------------------------------------------- */
export function TaskForm({ open, onClose, initial }: { open: boolean; onClose: () => void; initial?: Partial<Task> }) {
  const { activeBrandId, brands } = useWorkspace()
  const { create, update } = useMutations('tasks')
  const projects = useRows('projects').data ?? []
  const editing = !!initial?.id
  const [d, set] = useDraft<Partial<Task>>({
    brand_id: activeBrandId !== 'all' ? activeBrandId : brands.length === 1 ? brands[0].id : '',
    title: '', description: '', due_date: null, priority: 'medium', project_id: null, completed: false, ...initial,
  }, open)
  const [error, setError] = useState<string | null>(null)
  const brandProjects = projects.filter((p) => p.brand_id === d.brand_id)

  const save = async () => {
    setError(null)
    if (!d.brand_id) return setError('Choose a brand.')
    if (!d.title?.trim()) return setError('Describe the task.')
    const row = {
      brand_id: d.brand_id, title: d.title.trim(), description: empty(d.description), due_date: d.due_date || null,
      priority: d.priority!, project_id: d.project_id || null, completed: !!d.completed,
    }
    if (editing) await update.mutateAsync({ id: initial!.id!, patch: row }); else await create.mutateAsync(row)
    onClose()
  }

  return (
    <FormModal open={open} onClose={onClose} title={editing ? 'Edit task' : 'New task'} size="md" onSubmit={() => save().catch(() => {})}
      busy={create.isPending || update.isPending} submitLabel={editing ? 'Save' : 'Add task'}>
      <Field label="Task" htmlFor="t-title" required className="sm:col-span-2"><Input id="t-title" value={d.title ?? ''} onChange={(e) => set('title', e.target.value)} maxLength={200} /></Field>
      <BrandSelect value={d.brand_id ?? ''} onChange={(v) => { set('brand_id', v); set('project_id', null) }} />
      <Field label="Campaign" htmlFor="t-proj">
        <Select id="t-proj" value={d.project_id ?? ''} onChange={(e) => set('project_id', e.target.value || null)} disabled={!d.brand_id}>
          <option value="">No campaign</option>
          {brandProjects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </Select>
      </Field>
      <Field label="Due date" htmlFor="t-due"><Input id="t-due" type="date" value={d.due_date ?? ''} onChange={(e) => set('due_date', e.target.value || null)} /></Field>
      <Field label="Priority" htmlFor="t-prio">
        <Select id="t-prio" value={d.priority} onChange={(e) => set('priority', e.target.value as Task['priority'])}>
          {PRIORITIES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </Select>
      </Field>
      <Field label="Description" htmlFor="t-desc" className="sm:col-span-2"><Textarea id="t-desc" rows={3} value={d.description ?? ''} onChange={(e) => set('description', e.target.value)} /></Field>
      {error && <p className="sm:col-span-2 rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger" role="alert">{error}</p>}
    </FormModal>
  )
}

/* --------------------------------------------------------------------- */
/* Idea                                                                  */
/* --------------------------------------------------------------------- */
export function IdeaForm({ open, onClose, initial }: { open: boolean; onClose: () => void; initial?: Partial<Idea> }) {
  const { activeBrandId, brands } = useWorkspace()
  const { create, update } = useMutations('ideas')
  const editing = !!initial?.id
  const [d, set] = useDraft<Partial<Idea>>({
    brand_id: activeBrandId !== 'all' ? activeBrandId : brands.length === 1 ? brands[0].id : '',
    title: '', description: '', category: '', platform: 'instagram', format: 'reel', hook: '', reference_url: '', notes: '', status: 'new', ...initial,
  }, open)
  const [error, setError] = useState<string | null>(null)

  const save = async () => {
    setError(null)
    if (!d.brand_id) return setError('Choose a brand.')
    if (!d.title?.trim()) return setError('Give the idea a title.')
    if (d.reference_url && !safeUrl(d.reference_url)) return setError('Reference must be a valid link.')
    const row = {
      brand_id: d.brand_id, title: d.title.trim(), description: empty(d.description), category: empty(d.category),
      platform: d.platform || null, format: d.format || null, hook: empty(d.hook),
      reference_url: d.reference_url ? safeUrl(d.reference_url) : null, notes: empty(d.notes), status: d.status!,
    }
    if (editing) await update.mutateAsync({ id: initial!.id!, patch: row }); else await create.mutateAsync(row)
    onClose()
  }

  return (
    <FormModal open={open} onClose={onClose} title={editing ? 'Edit idea' : 'New idea'} onSubmit={() => save().catch(() => {})}
      busy={create.isPending || update.isPending} submitLabel={editing ? 'Save' : 'Save idea'}>
      <Field label="Idea" htmlFor="i-title" required className="sm:col-span-2"><Input id="i-title" value={d.title ?? ''} onChange={(e) => set('title', e.target.value)} maxLength={200} /></Field>
      <BrandSelect value={d.brand_id ?? ''} onChange={(v) => set('brand_id', v)} />
      <Field label="Category" htmlFor="i-cat" hint="e.g. Office humour, Heritage, Promo">
        <Input id="i-cat" value={d.category ?? ''} onChange={(e) => set('category', e.target.value)} list="idea-cats" />
      </Field>
      <Field label="Platform" htmlFor="i-plat">
        <Select id="i-plat" value={d.platform ?? ''} onChange={(e) => set('platform', (e.target.value || null) as Idea['platform'])}>
          <option value="">Any</option>
          {PLATFORMS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
        </Select>
      </Field>
      <Field label="Format" htmlFor="i-fmt">
        <Select id="i-fmt" value={d.format ?? ''} onChange={(e) => set('format', (e.target.value || null) as Idea['format'])}>
          <option value="">Any</option>
          {FORMATS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
        </Select>
      </Field>
      <Field label="Hook" htmlFor="i-hook" className="sm:col-span-2"><Input id="i-hook" value={d.hook ?? ''} onChange={(e) => set('hook', e.target.value)} /></Field>
      <Field label="Description" htmlFor="i-desc" className="sm:col-span-2"><Textarea id="i-desc" rows={3} value={d.description ?? ''} onChange={(e) => set('description', e.target.value)} /></Field>
      <Field label="Reference" htmlFor="i-ref"><Input id="i-ref" type="url" value={d.reference_url ?? ''} onChange={(e) => set('reference_url', e.target.value)} placeholder="https://…" /></Field>
      <Field label="Status" htmlFor="i-status">
        <Select id="i-status" value={d.status} onChange={(e) => set('status', e.target.value as Idea['status'])}>
          {IDEA_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </Select>
      </Field>
      <Field label="Notes" htmlFor="i-notes" className="sm:col-span-2"><Textarea id="i-notes" rows={2} value={d.notes ?? ''} onChange={(e) => set('notes', e.target.value)} /></Field>
      {error && <p className="sm:col-span-2 rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger" role="alert">{error}</p>}
    </FormModal>
  )
}
