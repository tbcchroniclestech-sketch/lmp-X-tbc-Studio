import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, useScroll, useTransform } from 'framer-motion'
import { addDays, endOfMonth, format, startOfMonth } from 'date-fns'
import {
  ArrowUpRight, CalendarPlus, CheckCircle2, Clock, FileText, FolderPlus, Lightbulb, ListPlus, Upload, Activity, AlertTriangle,
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import type { ContentItem, Task } from '@/lib/types'
import { backend } from '@/lib/backend'
import { PRIORITIES, PROJECT_STATUSES } from '@/lib/constants'
import { ago, cn, isoDay, prettyDay, prettyTime } from '@/lib/utils'
import { useAuth } from '@/state/auth'
import { useWorkspace } from '@/state/workspace'
import { projectProgress, useMutations, useRows, useScopedRows } from '@/state/data'
import { Badge, CountUp, EmptyState, Progress, stagger } from '@/components/ui/misc'
import { Checkbox } from '@/components/ui/Field'
import { BrandLogo, BrandTag } from '@/components/brand'
import { ContentDetail, ContentRow, PlatformIcon } from '@/components/content'
import { ContentForm, ProjectForm, TaskForm, IdeaForm } from '@/components/forms/forms'

const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening' }

function Tile({ label, value, icon, hint, to }: { label: string; value: number; icon: React.ReactNode; hint?: string; to: string }) {
  return (
    <motion.div variants={stagger.item}>
      <Link to={to} className="card group flex h-full flex-col justify-between gap-4 p-4 transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]">
        <div className="flex min-h-[34px] items-start justify-between gap-2 text-subtle">
          <span className="text-[12.5px] font-medium leading-snug">{label}</span>
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-sand transition group-hover:bg-[var(--brand-soft)] group-hover:text-ink">{icon}</span>
        </div>
        <div>
          <CountUp value={value} className="font-display text-[44px] leading-none text-ink" />
          <p className="mt-1 h-4 text-[11.5px] text-subtle">{hint ?? '\u00A0'}</p>
        </div>
      </Link>
    </motion.div>
  )
}

function Panel({ title, action, children, className }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <motion.section variants={stagger.item} className={cn('card flex flex-col p-5', className)}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-display text-[26px] leading-none text-ink">{title}</h2>
        {action}
      </div>
      <div className="flex-1">{children}</div>
    </motion.section>
  )
}

const MoreLink = ({ to, children }: { to: string; children: React.ReactNode }) => (
  <Link to={to} className="inline-flex items-center gap-1 text-[12.5px] font-medium text-subtle hover:text-ink">{children}<ArrowUpRight className="h-3.5 w-3.5" /></Link>
)

export default function Overview() {
  const { user } = useAuth()
  const { brands, activeBrand, activeBrandId, brandById, workspace, canEdit } = useWorkspace()
  const profile = useQuery({ queryKey: ['profile', user?.id], queryFn: () => backend!.getProfile(), enabled: !!user })
  const content = useScopedRows('content_items').data
  const tasks = useScopedRows('tasks').data
  const projects = useScopedRows('projects').data
  const allContent = useRows('content_items').data ?? []
  const allTasks = useRows('tasks').data ?? []
  const logs = useRows('activity_logs').data ?? []
  const taskMut = useMutations('tasks')
  const navigate = useNavigate()

  const [openItem, setOpenItem] = useState<ContentItem | null>(null)
  const [editItem, setEditItem] = useState<ContentItem | undefined>()
  const [form, setForm] = useState<null | 'content' | 'task' | 'project' | 'idea'>(null)

  const today = isoDay()
  const in7 = isoDay(addDays(new Date(), 7))
  const mStart = isoDay(startOfMonth(new Date())); const mEnd = isoDay(endOfMonth(new Date()))

  const stats = useMemo(() => {
    const pending = tasks.filter((t) => !t.completed)
    return {
      brands: activeBrand ? 1 : brands.length,
      activeCampaigns: projects.filter((p) => p.status === 'active').length,
      scheduled: content.filter((c) => c.status === 'scheduled').length,
      pending: pending.length,
      deadlines: pending.filter((t) => t.due_date && t.due_date >= today && t.due_date <= in7).length
        + projects.filter((p) => p.end_date && p.end_date >= today && p.end_date <= in7 && p.status !== 'completed' && p.status !== 'archived').length,
      completed: tasks.filter((t) => t.completed && t.completed_at && t.completed_at.slice(0, 10) >= mStart).length
        + content.filter((c) => c.status === 'published' && (c.publish_date ?? c.published_at?.slice(0, 10) ?? '') >= mStart).length,
    }
  }, [tasks, projects, content, brands.length, activeBrand, today, in7, mStart])

  const focusTasks = tasks.filter((t) => !t.completed && t.due_date && t.due_date <= today)
    .sort((a, b) => (a.due_date! < b.due_date! ? -1 : 1)).slice(0, 6)
  const todayContent = content.filter((c) => c.publish_date === today && c.status !== 'published')
  const upcoming = content.filter((c) => c.publish_date && c.publish_date >= today && c.publish_date <= isoDay(addDays(new Date(), 14)) && c.status !== 'published')
    .sort((a, b) => `${a.publish_date}${a.publish_time ?? ''}` < `${b.publish_date}${b.publish_time ?? ''}` ? -1 : 1).slice(0, 7)
  const activeCampaigns = projects.filter((p) => p.status === 'active' || p.status === 'planning')
    .sort((a, b) => (a.end_date ?? '9') < (b.end_date ?? '9') ? -1 : 1).slice(0, 4)
  const scopedLogs = logs.filter((l) => activeBrandId === 'all' || l.brand_id === activeBrandId || (!l.brand_id && activeBrandId === 'all')).slice(0, 8)

  const heroRef = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] })
  const blobY = useTransform(scrollYProgress, [0, 1], [0, 60])

  const name = (profile.data?.full_name || user?.email || '').split(/[\s@]/)[0]
  const toggleTask = (t: Task) => taskMut.update.mutate({ id: t.id, patch: { completed: !t.completed } })

  return (
    <div>
      {/* hero */}
      <div ref={heroRef} className="relative mb-8 overflow-hidden">
        <motion.div aria-hidden style={{ y: blobY }} className="pointer-events-none absolute -right-10 -top-24 h-72 w-72 rounded-full opacity-60 blur-3xl" >
          <div className="h-full w-full rounded-full" style={{ background: 'var(--brand-soft)' }} />
        </motion.div>
        <p className="eyebrow mb-2">{format(new Date(), 'EEEE, d MMMM yyyy')} · {activeBrand?.name ?? workspace?.name}</p>
        <h1 className="relative font-display text-[44px] leading-[1] text-ink sm:text-[60px]">
          <motion.span initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} className="block">
            {greet()}{name ? `, ${name}` : ''}.
          </motion.span>
          <motion.span initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.08, ease: [0.22, 1, 0.36, 1] }} className="block italic text-subtle">
            {focusTasks.length + todayContent.length === 0 ? 'Nothing is overdue.' : `${focusTasks.length + todayContent.length} things need you today.`}
          </motion.span>
        </h1>
      </div>

      <motion.div variants={stagger.container} initial="hidden" animate="show" className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Today's focus */}
        <Panel title="Today’s focus" className="lg:col-span-7 lg:row-span-2" action={<MoreLink to="/tasks">All tasks</MoreLink>}>
          {focusTasks.length === 0 && todayContent.length === 0 ? (
            <EmptyState className="border-none bg-transparent py-8" icon={<CheckCircle2 className="h-5 w-5" />} title="Clear desk." body="No tasks due or overdue and nothing publishing today." />
          ) : (
            <ul className="flex flex-col gap-1">
              {todayContent.map((c) => (
                <li key={c.id}>
                  <button onClick={() => setOpenItem(c)} className="flex w-full items-center gap-3 rounded-xl bg-[var(--brand-soft)]/60 px-3 py-2.5 text-left transition hover:bg-[var(--brand-soft)]">
                    <span className="grid h-7 w-7 place-items-center rounded-lg bg-paper"><PlatformIcon platform={c.platform} /></span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-medium">{c.title}</span><span className="text-[12px] text-subtle">Publishing today{c.publish_time && ` at ${prettyTime(c.publish_time)}`}</span></span>
                    <BrandTag brand={brandById(c.brand_id)} />
                  </button>
                </li>
              ))}
              {focusTasks.map((t) => {
                const overdue = t.due_date! < today
                const prio = PRIORITIES.find((p) => p.value === t.priority)!
                return (
                  <li key={t.id} className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-ivory">
                    <Checkbox checked={t.completed} onChange={() => toggleTask(t)} label={`Complete ${t.title}`} tone={brandById(t.brand_id)?.tokens.primary} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-medium">{t.title}</span>
                      <span className={cn('flex items-center gap-1 text-[12px]', overdue ? 'text-danger' : 'text-subtle')}>
                        {overdue && <AlertTriangle className="h-3 w-3" />}{overdue ? `Overdue · ${prettyDay(t.due_date)}` : 'Due today'}
                      </span>
                    </span>
                    <Badge className={prio.tone}>{prio.label}</Badge>
                    <span className="hidden sm:block"><BrandTag brand={brandById(t.brand_id)} /></span>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>

        {/* KPI tiles */}
        <motion.div variants={stagger.container} className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:col-span-5 lg:row-span-2">
          <Tile label="Active brands" value={stats.brands} icon={<BrandLogo brand={null} size={16} className="!rounded-[4px]" />} to="/brands" />
          <Tile label="Active campaigns" value={stats.activeCampaigns} icon={<FolderPlus className="h-3.5 w-3.5" />} to="/projects" />
          <Tile label="Scheduled" value={stats.scheduled} icon={<CalendarPlus className="h-3.5 w-3.5" />} hint="content items" to="/calendar" />
          <Tile label="Pending tasks" value={stats.pending} icon={<ListPlus className="h-3.5 w-3.5" />} to="/tasks" />
          <Tile label="Deadlines" value={stats.deadlines} icon={<Clock className="h-3.5 w-3.5" />} hint="next 7 days" to="/tasks" />
          <Tile label="Completed" value={stats.completed} icon={<CheckCircle2 className="h-3.5 w-3.5" />} hint={`this month · ${format(new Date(), 'MMM')}`} to="/reports" />
        </motion.div>

        {/* Upcoming content */}
        <Panel title="Upcoming content" className="lg:col-span-7" action={<MoreLink to="/calendar">Calendar</MoreLink>}>
          {upcoming.length === 0 ? (
            <EmptyState className="border-none bg-transparent py-8" icon={<CalendarPlus className="h-5 w-5" />} title="Nothing in the next 14 days." body="Plan a post and it will show up here."
              action={canEdit ? <button onClick={() => setForm('content')} className="text-sm font-medium text-ink underline underline-offset-2">Plan content</button> : undefined} />
          ) : (
            <div className="flex flex-col">{upcoming.map((c) => <ContentRow key={c.id} item={c} onClick={() => setOpenItem(c)} />)}</div>
          )}
        </Panel>

        {/* Quick actions */}
        <Panel title="Quick actions" className="lg:col-span-5">
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: 'Plan content', icon: CalendarPlus, on: () => setForm('content') },
              { label: 'Add task', icon: ListPlus, on: () => setForm('task') },
              { label: 'New campaign', icon: FolderPlus, on: () => setForm('project') },
              { label: 'Save an idea', icon: Lightbulb, on: () => setForm('idea') },
              { label: 'Write a brief', icon: FileText, on: () => navigate('/studio?new=1') },
              { label: 'Upload asset', icon: Upload, on: () => navigate('/assets?upload=1') },
            ].map((a) => (
              <button key={a.label} disabled={!canEdit} onClick={a.on}
                className="group flex items-center gap-2.5 rounded-xl border border-line bg-ivory/60 px-3 py-3 text-left text-[13.5px] font-medium text-ink transition hover:-translate-y-0.5 hover:border-line-strong hover:bg-paper disabled:opacity-50">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-paper text-subtle transition group-hover:bg-[var(--brand)] group-hover:text-white"><a.icon className="h-4 w-4" /></span>
                {a.label}
              </button>
            ))}
          </div>
        </Panel>

        {/* Active campaigns */}
        <Panel title="Active campaigns" className="lg:col-span-5" action={<MoreLink to="/projects">All projects</MoreLink>}>
          {activeCampaigns.length === 0 ? (
            <EmptyState className="border-none bg-transparent py-8" icon={<FolderPlus className="h-5 w-5" />} title="No live campaigns." body="Group content and tasks under a campaign to track progress." />
          ) : (
            <ul className="flex flex-col gap-4">
              {activeCampaigns.map((p) => {
                const pr = projectProgress(p.id, p.progress_override, allTasks, allContent)
                const brand = brandById(p.brand_id)
                const st = PROJECT_STATUSES.find((s) => s.value === p.status)!
                return (
                  <li key={p.id}>
                    <Link to={`/projects/${p.id}`} className="group block">
                      <div className="mb-1.5 flex items-center gap-2">
                        <span className="min-w-0 flex-1 truncate text-[14px] font-medium group-hover:underline group-hover:underline-offset-2">{p.name}</span>
                        <Badge className={st.tone}>{st.label}</Badge>
                        <span className="tabular w-10 text-right text-[12.5px] text-subtle">{Math.round(pr.value)}%</span>
                      </div>
                      <Progress value={pr.value} color={brand?.tokens.primary} label={`${p.name} progress`} />
                      <p className="mt-1 text-[11.5px] text-subtle">{brand?.short_name} · {p.end_date ? `ends ${prettyDay(p.end_date)}` : 'no end date'} · {pr.done}/{pr.total} done</p>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>

        {/* Brand performance (workflow only) */}
        <Panel title="Brand performance" className="lg:col-span-7" action={<span className="text-[11.5px] text-subtle">Internal workflow · {format(new Date(), 'MMMM')}</span>}>
          <div className="grid gap-3 sm:grid-cols-2">
            {(activeBrand ? [activeBrand] : brands).map((b) => {
              const bc = allContent.filter((c) => c.brand_id === b.id)
              const bt = allTasks.filter((t) => t.brand_id === b.id)
              const published = bc.filter((c) => c.status === 'published' && (c.publish_date ?? '') >= mStart && (c.publish_date ?? '') <= mEnd).length
              const planned = bc.filter((c) => (c.publish_date ?? '') >= mStart && (c.publish_date ?? '') <= mEnd).length
              const pipeline = bc.filter((c) => !['published', 'scheduled'].includes(c.status)).length
              const rate = bt.length ? (bt.filter((t) => t.completed).length / bt.length) * 100 : 0
              return (
                <Link key={b.id} to={`/brands/${b.slug}`} className={cn('group rounded-2xl border border-line p-4 transition hover:shadow-[var(--shadow-soft)]', b.tokens.texture === 'grain' && 'grain')} style={{ background: `${b.tokens.paper}` }}>
                  <div className="mb-3 flex items-center gap-2.5">
                    <BrandLogo brand={b} size={30} />
                    <span className="text-[14px] font-semibold" style={{ color: b.tokens.ink }}>{b.name}</span>
                  </div>
                  <dl className="grid grid-cols-3 gap-2">
                    {[['Published', `${published}/${planned}`], ['In pipeline', pipeline], ['Tasks done', `${Math.round(rate)}%`]].map(([k, v]) => (
                      <div key={k}><dt className="text-[11px] text-subtle">{k}</dt><dd className="tabular font-display text-[26px] leading-tight" style={{ color: b.tokens.ink }}>{v}</dd></div>
                    ))}
                  </dl>
                  <Progress className="mt-3" value={planned ? (published / planned) * 100 : 0} color={b.tokens.primary} label={`${b.short_name} published vs planned this month`} />
                </Link>
              )
            })}
          </div>
          <p className="mt-3 text-[11.5px] text-subtle">Counts come from this workspace only. Reach, impressions and followers are not shown because no social analytics account is connected.</p>
        </Panel>

        {/* Recent activity */}
        <Panel title="Recent activity" className="lg:col-span-12">
          {scopedLogs.length === 0 ? (
            <p className="py-6 text-center text-sm text-subtle">Activity appears here as your team creates and updates work.</p>
          ) : (
            <ol className="grid gap-x-8 sm:grid-cols-2">
              {scopedLogs.map((l) => (
                <li key={l.id} className="flex items-start gap-3 border-b border-line/70 py-2.5 last:border-none">
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-sand text-subtle"><Activity className="h-3.5 w-3.5" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13.5px] text-ink">{l.summary}</span>
                    <span className="text-[11.5px] text-subtle">{ago(l.created_at)}{l.brand_id && ` · ${brandById(l.brand_id)?.short_name ?? ''}`}</span>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </motion.div>

      <ContentDetail item={openItem} onClose={() => setOpenItem(null)} onEdit={(c) => { setOpenItem(null); setEditItem(c); setForm('content') }} />
      <ContentForm open={form === 'content'} onClose={() => { setForm(null); setEditItem(undefined) }} initial={editItem ?? { publish_date: today }} />
      <TaskForm open={form === 'task'} onClose={() => setForm(null)} initial={{ due_date: today }} />
      <ProjectForm open={form === 'project'} onClose={() => setForm(null)} />
      <IdeaForm open={form === 'idea'} onClose={() => setForm(null)} />
    </div>
  )
}
