import { useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CalendarPlus, ExternalLink, ImagePlus, Paperclip, Pencil, Target, Trash2 } from 'lucide-react'
import type { ContentItem, Task } from '@/lib/types'
import { backend } from '@/lib/backend'
import { ASSET_CATEGORIES, PRIORITIES, PROJECT_STATUSES, label } from '@/lib/constants'
import { differenceInCalendarDays } from 'date-fns'
import { errorMessage, hostname, isoDay, parseDay, prettyDay, uid } from '@/lib/utils'
import { useWorkspace } from '@/state/workspace'
import { projectProgress, useMutations, useRows } from '@/state/data'
import { Button } from '@/components/ui/Button'
import { Badge, EmptyState, Progress, Reveal } from '@/components/ui/misc'
import { useConfirm } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { BrandTag } from '@/components/brand'
import { ProjectCover } from '@/components/ProjectCover'
import { ContentDetail, ContentRow } from '@/components/content'
import { QuickAddTask, TaskList } from '@/components/tasks'
import { ContentForm, ProjectForm, TaskForm } from '@/components/forms/forms'

export default function ProjectDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { brandById, canEdit, workspace } = useWorkspace()
  const projects = useRows('projects')
  const tasks = useRows('tasks').data ?? []
  const content = useRows('content_items').data ?? []
  const assets = useRows('assets').data ?? []
  const { update, remove } = useMutations('projects')
  const confirm = useConfirm()
  const toast = useToast()
  const fileRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [edit, setEdit] = useState(false)
  const [taskEdit, setTaskEdit] = useState<Task | null>(null)
  const [openItem, setOpenItem] = useState<ContentItem | null>(null)
  const [contentForm, setContentForm] = useState<{ open: boolean; initial?: Partial<ContentItem> }>({ open: false })

  const p = projects.data?.find((x) => x.id === id)
  if (projects.isLoading) return <div className="card h-80 animate-pulse" />
  if (!p) return <EmptyState title="Campaign not found." body="It may have been deleted." action={<Link to="/projects" className="text-sm font-medium underline">Back to projects</Link>} />

  const brand = brandById(p.brand_id)
  const pr = projectProgress(p.id, p.progress_override, tasks, content)
  const pTasks = tasks.filter((t) => t.project_id === p.id).sort((a, b) => Number(a.completed) - Number(b.completed) || (a.due_date ?? '9').localeCompare(b.due_date ?? '9'))
  const pContent = content.filter((c) => c.project_id === p.id).sort((a, b) => (a.publish_date ?? '9').localeCompare(b.publish_date ?? '9'))
  const pAssets = assets.filter((a) => a.project_id === p.id)
  const st = PROJECT_STATUSES.find((s) => s.value === p.status)!
  const prio = PRIORITIES.find((s) => s.value === p.priority)!
  const daysLeft = p.end_date ? differenceInCalendarDays(parseDay(p.end_date), new Date()) : null

  const uploadCover = async (file: File) => {
    if (!file.type.startsWith('image/')) return toast('Choose an image file.', 'error')
    if (file.size > 10 * 1024 * 1024) return toast('Cover images must be under 10 MB.', 'error')
    setUploading(true)
    try {
      const path = `${workspace!.id}/${p.brand_id}/covers/${uid()}-${file.name.replace(/[^\w.-]+/g, '_')}`
      await backend!.storage.upload(path, file)
      const old = p.cover_path
      await update.mutateAsync({ id: p.id, patch: { cover_path: path } })
      if (old) backend!.storage.remove(old).catch(() => {})
      toast('Cover updated')
    } catch (e) { toast(errorMessage(e), 'error') } finally { setUploading(false) }
  }

  const del = async () => {
    if (await confirm({ title: 'Delete this campaign?', body: 'Its tasks, content and assets are kept but unlinked from the campaign.', confirmLabel: 'Delete campaign', danger: true })) {
      await remove.mutateAsync(p.id); navigate('/projects')
    }
  }

  return (
    <div>
      <Link to="/projects" className="mb-4 inline-flex items-center gap-1.5 text-[13px] text-subtle hover:text-ink"><ArrowLeft className="h-4 w-4" /> Projects</Link>

      <div className="card mb-6 overflow-hidden">
        <div className="relative">
          <ProjectCover project={p} brand={brand} className="h-40 sm:h-52" />
          {canEdit && (
            <>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && uploadCover(e.target.files[0])} />
              <Button variant="secondary" size="sm" className="absolute right-4 top-4 bg-paper/90 backdrop-blur" loading={uploading} icon={<ImagePlus className="h-3.5 w-3.5" />} onClick={() => fileRef.current?.click()}>Cover</Button>
            </>
          )}
        </div>
        <div className="flex flex-col gap-5 p-5 sm:p-7 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2"><BrandTag brand={brand} /><Badge className={st.tone}>{st.label}</Badge><Badge className={prio.tone}>{prio.label} priority</Badge></div>
            <h1 className="font-display text-[40px] leading-[1.02] sm:text-[52px]">{p.name}</h1>
            {p.objective && <p className="mt-2 flex items-start gap-2 text-[15px] text-ink"><Target className="mt-1 h-4 w-4 shrink-0 text-[var(--brand)]" style={{ color: brand?.tokens.primary }} />{p.objective}</p>}
          </div>
          {canEdit && (
            <div className="flex shrink-0 gap-2">
              <Button variant="ghost" icon={<Trash2 className="h-4 w-4" />} onClick={del} className="text-danger hover:text-danger">Delete</Button>
              <Button variant="secondary" icon={<Pencil className="h-4 w-4" />} onClick={() => setEdit(true)}>Edit</Button>
            </div>
          )}
        </div>
        <div className="grid grid-cols-2 border-t border-line sm:grid-cols-4">
          {[
            ['Progress', `${Math.round(pr.value)}%${pr.manual ? ' (manual)' : ''}`],
            ['Dates', `${p.start_date ? prettyDay(p.start_date) : '—'} → ${p.end_date ? prettyDay(p.end_date) : '—'}`],
            ['Deadline', daysLeft === null ? 'No end date' : daysLeft < 0 ? `${-daysLeft} days over` : daysLeft === 0 ? 'Ends today' : `${daysLeft} days left`],
            ['Work', `${pr.tasksDone}/${pr.tasks} tasks · ${pr.published}/${pr.content} posts`],
          ].map(([k, v]) => (
            <div key={k} className="border-line p-4 [&:not(:last-child)]:border-r max-sm:[&:nth-child(2)]:border-r-0 max-sm:[&:nth-child(-n+2)]:border-b">
              <p className="eyebrow mb-1">{k}</p><p className="text-[14px] font-medium">{v}</p>
            </div>
          ))}
        </div>
        <div className="px-5 pb-5 sm:px-7"><Progress value={pr.value} color={brand?.tokens.primary} label="Campaign progress" /></div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <Reveal className="card p-5 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between"><h2 className="font-display text-[26px]">Tasks</h2><span className="text-[12px] text-subtle">{pr.tasksDone} of {pr.tasks} done</span></div>
          <QuickAddTask brandId={p.brand_id} projectId={p.id} />
          <div className="mt-2">
            {pTasks.length ? <TaskList tasks={pTasks} onEdit={setTaskEdit} showBrand={false} showProject={false} /> : <p className="py-6 text-center text-sm text-subtle">No tasks yet.</p>}
          </div>
        </Reveal>

        <Reveal className="card p-5 lg:col-span-5" delay={0.05}>
          <h2 className="mb-2 font-display text-[26px]">Brief</h2>
          {p.description ? <p className="whitespace-pre-wrap text-[14px] leading-relaxed">{p.description}</p> : <p className="text-sm text-muted">No description.</p>}
          <h3 className="eyebrow mb-2 mt-5">Reference links</h3>
          {p.reference_links.length ? (
            <ul className="flex flex-col gap-1.5">
              {p.reference_links.map((l) => <li key={l}><a href={l} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-navy hover:underline"><ExternalLink className="h-3.5 w-3.5" />{hostname(l)}</a></li>)}
            </ul>
          ) : <p className="text-sm text-muted">None added.</p>}
        </Reveal>

        <Reveal className="card p-5 lg:col-span-7">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-display text-[26px]">Content</h2>
            {canEdit && <Button size="sm" variant="secondary" icon={<CalendarPlus className="h-3.5 w-3.5" />} onClick={() => setContentForm({ open: true, initial: { brand_id: p.brand_id, project_id: p.id, publish_date: isoDay() } })}>Plan content</Button>}
          </div>
          {pContent.length ? pContent.map((c) => <ContentRow key={c.id} item={c} onClick={() => setOpenItem(c)} />) : <p className="py-6 text-center text-sm text-subtle">No content linked yet.</p>}
        </Reveal>

        <Reveal className="card p-5 lg:col-span-5" delay={0.05}>
          <div className="mb-2 flex items-center justify-between"><h2 className="font-display text-[26px]">Assets</h2><Link to="/assets" className="text-[12.5px] font-medium text-subtle hover:text-ink">Asset Library →</Link></div>
          {pAssets.length ? (
            <ul className="flex flex-col gap-1">
              {pAssets.map((a) => <li key={a.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-ivory"><Paperclip className="h-3.5 w-3.5 text-subtle" /><span className="flex-1 truncate">{a.name}</span><span className="text-[11.5px] text-subtle">{label(ASSET_CATEGORIES, a.category)}</span></li>)}
            </ul>
          ) : <p className="py-6 text-center text-sm text-subtle">Upload files in the Asset Library and link them to this campaign.</p>}
        </Reveal>
      </div>

      <ProjectForm open={edit} onClose={() => setEdit(false)} initial={p} />
      <TaskForm open={!!taskEdit} onClose={() => setTaskEdit(null)} initial={taskEdit ?? undefined} />
      <ContentDetail item={openItem} onClose={() => setOpenItem(null)} onEdit={(c) => { setOpenItem(null); setContentForm({ open: true, initial: c }) }} />
      <ContentForm open={contentForm.open} initial={contentForm.initial} onClose={() => setContentForm({ open: false })} />
    </div>
  )
}
