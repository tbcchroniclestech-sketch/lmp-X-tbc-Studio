import { useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CalendarDays, Pencil, Plus, Trash2, FolderKanban } from 'lucide-react'
import type { ID, Task } from '@/lib/types'
import { PRIORITIES } from '@/lib/constants'
import { cn, isoDay, prettyDay } from '@/lib/utils'
import { useWorkspace } from '@/state/workspace'
import { useMutations, useRows } from '@/state/data'
import { Checkbox } from './ui/Field'
import { Badge, Menu } from './ui/misc'
import { BrandTag } from './brand'
import { useConfirm } from './ui/Modal'

export function TaskRow({ task, onEdit, showBrand = true, showProject = true }: {
  task: Task; onEdit: (t: Task) => void; showBrand?: boolean; showProject?: boolean
}) {
  const { brandById, canEdit } = useWorkspace()
  const { update, remove } = useMutations('tasks')
  const projects = useRows('projects').data ?? []
  const confirm = useConfirm()
  const brand = brandById(task.brand_id)
  const project = projects.find((p) => p.id === task.project_id)
  const prio = PRIORITIES.find((p) => p.value === task.priority)!
  const today = isoDay()
  const overdue = !task.completed && task.due_date && task.due_date < today

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -16, transition: { duration: 0.18 } }}
      className="group flex items-start gap-3 rounded-xl px-3 py-2.5 transition hover:bg-ivory"
    >
      <Checkbox className="mt-0.5" checked={task.completed} onChange={(v) => canEdit && update.mutate({ id: task.id, patch: { completed: v } })} label={`Mark “${task.title}” ${task.completed ? 'not done' : 'done'}`} tone={brand?.tokens.primary} />
      <button className="min-w-0 flex-1 text-left" onClick={() => canEdit && onEdit(task)}>
        <span className={cn('block text-[14px] font-medium transition', task.completed ? 'text-muted line-through decoration-1' : 'text-ink')}>{task.title}</span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px] text-subtle">
          {task.due_date && <span className={cn('inline-flex items-center gap-1', overdue && 'font-medium text-danger')}><CalendarDays className="h-3 w-3" />{prettyDay(task.due_date)}</span>}
          {showProject && project && <span className="inline-flex items-center gap-1"><FolderKanban className="h-3 w-3" />{project.name}</span>}
          {task.description && <span className="line-clamp-1 max-w-[40ch]">{task.description}</span>}
        </span>
      </button>
      <div className="flex shrink-0 items-center gap-2">
        {!task.completed && <Badge className={prio.tone}>{prio.label}</Badge>}
        {showBrand && <span className="hidden sm:block"><BrandTag brand={brand} /></span>}
        {canEdit && (
          <Menu items={[
            { label: 'Edit', icon: <Pencil className="h-3.5 w-3.5" />, onClick: () => onEdit(task) },
            { label: 'Delete', icon: <Trash2 className="h-3.5 w-3.5" />, danger: true, onClick: async () => {
              if (await confirm({ title: 'Delete task?', body: `“${task.title}” will be permanently removed.`, confirmLabel: 'Delete', danger: true })) remove.mutate(task.id)
            } },
          ]} />
        )}
      </div>
    </motion.li>
  )
}

export function TaskList({ tasks, onEdit, showBrand, showProject }: { tasks: Task[]; onEdit: (t: Task) => void; showBrand?: boolean; showProject?: boolean }) {
  return (
    <ul className="flex flex-col">
      <AnimatePresence initial={false}>
        {tasks.map((t) => <TaskRow key={t.id} task={t} onEdit={onEdit} showBrand={showBrand} showProject={showProject} />)}
      </AnimatePresence>
    </ul>
  )
}

/** One-line quick add. Needs a brand: uses the given one or the active brand. */
export function QuickAddTask({ brandId, projectId, dueDate }: { brandId?: ID | null; projectId?: ID | null; dueDate?: string | null }) {
  const { activeBrandId, brands, canEdit } = useWorkspace()
  const { create } = useMutations('tasks')
  const [title, setTitle] = useState('')
  const [brand, setBrand] = useState<ID>(brandId ?? (activeBrandId !== 'all' ? activeBrandId : ''))
  if (!canEdit) return null
  const effectiveBrand = brandId ?? (activeBrandId !== 'all' ? activeBrandId : brand)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !effectiveBrand) return
    create.mutate({ title: title.trim(), brand_id: effectiveBrand, project_id: projectId ?? null, due_date: dueDate ?? null, priority: 'medium' })
    setTitle('')
  }
  return (
    <form onSubmit={submit} className="flex items-center gap-2 rounded-xl border border-dashed border-line-strong bg-paper/60 px-3 py-1.5 focus-within:border-navy/50">
      <Plus className="h-4 w-4 shrink-0 text-subtle" />
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a task and press Enter" aria-label="New task title"
        className="h-8 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted" />
      {!brandId && activeBrandId === 'all' && (
        <select value={brand} onChange={(e) => setBrand(e.target.value)} aria-label="Brand for new task" className="h-8 rounded-lg border border-line bg-paper px-2 text-[12.5px]">
          <option value="" disabled>Brand…</option>
          {brands.map((b) => <option key={b.id} value={b.id}>{b.short_name}</option>)}
        </select>
      )}
      <button type="submit" disabled={!title.trim() || !effectiveBrand} className="h-8 rounded-lg bg-ink px-3 text-[12.5px] font-medium text-white disabled:opacity-40">Add</button>
    </form>
  )
}
