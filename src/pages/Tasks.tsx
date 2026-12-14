import { useMemo, useState } from 'react'
import { CheckSquare, Plus } from 'lucide-react'
import type { Priority, Task } from '@/lib/types'
import { PRIORITIES } from '@/lib/constants'
import { isoDay, prettyDay } from '@/lib/utils'
import { useWorkspace } from '@/state/workspace'
import { useScopedRows } from '@/state/data'
import { Button } from '@/components/ui/Button'
import { EmptyState, FilterSelect, PageHeader, SearchInput, Segmented } from '@/components/ui/misc'
import { QuickAddTask, TaskList } from '@/components/tasks'
import { TaskForm } from '@/components/forms/forms'

type View = 'today' | 'upcoming' | 'all' | 'completed'
const prioRank: Record<Priority, number> = { urgent: 0, high: 1, medium: 2, low: 3 }

export default function Tasks() {
  const { canEdit } = useWorkspace()
  const { data: tasks, isLoading } = useScopedRows('tasks')
  const [view, setView] = useState<View>('today')
  const [prio, setPrio] = useState<Priority | 'all'>('all')
  const [q, setQ] = useState('')
  const [form, setForm] = useState<{ open: boolean; initial?: Partial<Task> }>({ open: false })
  const today = isoDay()

  const base = useMemo(() => tasks.filter((t) => (prio === 'all' || t.priority === prio) && (!q || `${t.title} ${t.description ?? ''}`.toLowerCase().includes(q.toLowerCase()))), [tasks, prio, q])
  const sets = useMemo(() => {
    const open = base.filter((t) => !t.completed)
    const sort = (a: Task, b: Task) => (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999') || prioRank[a.priority] - prioRank[b.priority]
    return {
      today: open.filter((t) => t.due_date && t.due_date <= today).sort(sort),
      upcoming: open.filter((t) => t.due_date && t.due_date > today).sort(sort),
      all: open.sort(sort),
      completed: base.filter((t) => t.completed).sort((a, b) => (b.completed_at ?? '').localeCompare(a.completed_at ?? '')),
    }
  }, [base, today])

  const list = sets[view]
  const groups = useMemo(() => {
    if (view !== 'upcoming') return null
    const m = new Map<string, Task[]>()
    for (const t of list) m.set(t.due_date!, [...(m.get(t.due_date!) ?? []), t])
    return [...m.entries()]
  }, [list, view])

  const edit = (t: Task) => setForm({ open: true, initial: t })

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader eyebrow="Do" title="Tasks" description="What needs doing, by when, for which brand."
        actions={canEdit && <Button icon={<Plus className="h-4 w-4" />} onClick={() => setForm({ open: true, initial: { due_date: view === 'today' ? today : null } })}>New task</Button>}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Segmented id="task-view" value={view} onChange={setView} className="overflow-x-auto" options={[
            { value: 'today', label: 'Today', count: sets.today.length },
            { value: 'upcoming', label: 'Upcoming', count: sets.upcoming.length },
            { value: 'all', label: 'All Tasks', count: sets.all.length },
            { value: 'completed', label: 'Completed', count: sets.completed.length },
          ]} />
          <div className="flex flex-1 items-center gap-2">
            <SearchInput value={q} onChange={setQ} placeholder="Search tasks" className="flex-1" />
            <FilterSelect label="Priority" value={prio} onChange={setPrio} options={PRIORITIES} />
          </div>
        </div>
      </PageHeader>

      {view !== 'completed' && <div className="mb-3"><QuickAddTask dueDate={view === 'today' ? today : null} /></div>}

      {isLoading ? <div className="card h-64 animate-pulse" /> : list.length === 0 ? (
        <EmptyState icon={<CheckSquare className="h-5 w-5" />}
          title={{ today: 'Nothing due today.', upcoming: 'No upcoming deadlines.', all: 'No open tasks.', completed: 'Nothing completed yet.' }[view]}
          body={view === 'today' ? 'Overdue tasks also show here, so you are fully caught up.' : undefined} />
      ) : groups ? (
        <div className="flex flex-col gap-4">
          {groups.map(([day, ts]) => (
            <section key={day} className="card p-3">
              <h3 className="mb-1 px-3 pt-1 text-[12.5px] font-semibold text-subtle">{prettyDay(day, true)}</h3>
              <TaskList tasks={ts} onEdit={edit} />
            </section>
          ))}
        </div>
      ) : (
        <div className="card p-2"><TaskList tasks={list} onEdit={edit} /></div>
      )}

      <TaskForm open={form.open} initial={form.initial} onClose={() => setForm({ open: false })} />
    </div>
  )
}
