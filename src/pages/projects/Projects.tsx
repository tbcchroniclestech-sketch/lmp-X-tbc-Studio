import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { FolderKanban, LayoutGrid, List, Plus } from 'lucide-react'
import type { ProjectStatus } from '@/lib/types'
import { PRIORITIES, PROJECT_STATUSES } from '@/lib/constants'
import { prettyDay } from '@/lib/utils'
import { useWorkspace } from '@/state/workspace'
import { projectProgress, useRows, useScopedRows } from '@/state/data'
import { Button } from '@/components/ui/Button'
import { Badge, EmptyState, FilterSelect, PageHeader, Progress, SearchInput, Segmented, stagger } from '@/components/ui/misc'
import { BrandTag } from '@/components/brand'
import { ProjectCover } from '@/components/ProjectCover'
import { ProjectForm } from '@/components/forms/forms'

export default function Projects() {
  const { brandById, canEdit } = useWorkspace()
  const { data: projects, isLoading } = useScopedRows('projects')
  const tasks = useRows('tasks').data ?? []
  const content = useRows('content_items').data ?? []
  const [layout, setLayout] = useState<'grid' | 'list'>('grid')
  const [status, setStatus] = useState<ProjectStatus | 'all'>('all')
  const [q, setQ] = useState('')
  const [form, setForm] = useState(false)

  const list = useMemo(() => projects
    .filter((p) => (status === 'all' ? p.status !== 'archived' : p.status === status) && (!q || `${p.name} ${p.description ?? ''}`.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => {
      const order = ['active', 'planning', 'on_hold', 'completed', 'archived']
      return order.indexOf(a.status) - order.indexOf(b.status) || (a.end_date ?? '9').localeCompare(b.end_date ?? '9')
    }), [projects, status, q])

  return (
    <div>
      <PageHeader eyebrow="Campaigns" title="Projects" description="Campaigns group content, tasks, assets and references for one brand."
        actions={canEdit && <Button icon={<Plus className="h-4 w-4" />} onClick={() => setForm(true)}>New campaign</Button>}>
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput value={q} onChange={setQ} placeholder="Search campaigns" className="min-w-[200px] flex-1 sm:max-w-xs" />
          <FilterSelect label="Status" value={status} onChange={setStatus} options={PROJECT_STATUSES} />
          <div className="ml-auto">
            <Segmented id="proj-layout" value={layout} onChange={setLayout} options={[
              { value: 'grid', label: <><LayoutGrid className="h-3.5 w-3.5" /><span className="sr-only">Grid</span></> },
              { value: 'list', label: <><List className="h-3.5 w-3.5" /><span className="sr-only">List</span></> },
            ]} />
          </div>
        </div>
      </PageHeader>

      {isLoading ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="card h-72 animate-pulse" />)}</div>
        : list.length === 0 ? (
          <EmptyState icon={<FolderKanban className="h-5 w-5" />} title={projects.length ? 'No campaigns match.' : 'No campaigns yet.'}
            body="Create a campaign to track objectives, deadlines and everything that ships for it."
            action={canEdit && !projects.length && <Button onClick={() => setForm(true)}>Create the first campaign</Button>} />
        ) : layout === 'grid' ? (
          <motion.div variants={stagger.container} initial="hidden" animate="show" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((p) => {
              const brand = brandById(p.brand_id)
              const pr = projectProgress(p.id, p.progress_override, tasks, content)
              const st = PROJECT_STATUSES.find((s) => s.value === p.status)!
              return (
                <motion.div key={p.id} variants={stagger.item} whileHover={{ y: -4 }} transition={{ type: 'spring', damping: 22, stiffness: 300 }}>
                  <Link to={`/projects/${p.id}`} className="card group block overflow-hidden transition-shadow hover:shadow-[var(--shadow-lift)]">
                    <ProjectCover project={p} brand={brand} className="h-32 transition-transform duration-500 group-hover:scale-[1.03]" />
                    <div className="p-5">
                      <div className="mb-2 flex items-center gap-2"><BrandTag brand={brand} /><Badge className={st.tone}>{st.label}</Badge></div>
                      <h3 className="font-display text-[26px] leading-tight text-ink">{p.name}</h3>
                      {p.objective && <p className="mt-1 line-clamp-2 text-[13px] text-subtle">{p.objective}</p>}
                      <div className="mt-4 flex items-center justify-between text-[12px] text-subtle">
                        <span>{p.start_date ? prettyDay(p.start_date) : 'No start'} → {p.end_date ? prettyDay(p.end_date) : 'open'}</span>
                        <span className="tabular font-medium text-ink">{Math.round(pr.value)}%</span>
                      </div>
                      <Progress className="mt-2" value={pr.value} color={brand?.tokens.primary} label="Progress" />
                      <p className="mt-2 text-[11.5px] text-subtle">{pr.tasksDone}/{pr.tasks} tasks · {pr.published}/{pr.content} content published</p>
                    </div>
                  </Link>
                </motion.div>
              )
            })}
          </motion.div>
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead><tr className="border-b border-line text-[11px] uppercase tracking-wider text-subtle">
                {['Campaign', 'Brand', 'Status', 'Priority', 'Dates', 'Progress'].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}
              </tr></thead>
              <tbody>
                {list.map((p) => {
                  const brand = brandById(p.brand_id)
                  const pr = projectProgress(p.id, p.progress_override, tasks, content)
                  const st = PROJECT_STATUSES.find((s) => s.value === p.status)!
                  const prio = PRIORITIES.find((s) => s.value === p.priority)!
                  return (
                    <tr key={p.id} className="border-b border-line/70 last:border-none hover:bg-ivory/70">
                      <td className="px-4 py-3"><Link to={`/projects/${p.id}`} className="font-medium text-ink hover:underline">{p.name}</Link></td>
                      <td className="px-4 py-3"><BrandTag brand={brand} /></td>
                      <td className="px-4 py-3"><Badge className={st.tone}>{st.label}</Badge></td>
                      <td className="px-4 py-3"><Badge className={prio.tone}>{prio.label}</Badge></td>
                      <td className="px-4 py-3 text-subtle">{p.start_date ? prettyDay(p.start_date) : '—'} → {p.end_date ? prettyDay(p.end_date) : '—'}</td>
                      <td className="w-48 px-4 py-3"><div className="flex items-center gap-2"><Progress value={pr.value} color={brand?.tokens.primary} label="Progress" /><span className="tabular w-9 text-right text-[12px]">{Math.round(pr.value)}%</span></div></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      <ProjectForm open={form} onClose={() => setForm(false)} />
    </div>
  )
}
