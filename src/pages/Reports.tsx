import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { eachMonthOfInterval, format, startOfMonth, subMonths } from 'date-fns'
import { Info, Table2, BarChart3 } from 'lucide-react'
import type { Brand, ContentItem } from '@/lib/types'
import { CONTENT_STATUSES, FORMATS, PLATFORMS, PROJECT_STATUSES } from '@/lib/constants'
import { cn, isoDay } from '@/lib/utils'
import { useWorkspace } from '@/state/workspace'
import { projectProgress, useRows, useScopedRows } from '@/state/data'
import { CountUp, PageHeader, Progress, Reveal, Segmented } from '@/components/ui/misc'
import { BrandTag } from '@/components/brand'

type Period = 'month' | 'quarter' | 'year' | 'all'
const periodStart = (p: Period) => p === 'all' ? '0000-01-01' : isoDay(startOfMonth(subMonths(new Date(), p === 'month' ? 0 : p === 'quarter' ? 2 : 11)))
const dateOf = (c: ContentItem) => c.publish_date ?? c.created_at.slice(0, 10)

function Bars({ rows, color = 'var(--color-series-lmp)' }: { rows: { label: string; value: number }[]; color?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <ul className="flex flex-col gap-2.5">
      {rows.map((r, i) => (
        <li key={r.label} className="grid grid-cols-[110px_1fr_36px] items-center gap-3 text-[13px]" title={`${r.label}: ${r.value}`}>
          <span className="truncate text-subtle">{r.label}</span>
          <span className="h-3 rounded-full bg-sand/70">
            <motion.span className="block h-3 rounded-full" style={{ background: color }}
              initial={{ width: 0 }} whileInView={{ width: `${(r.value / max) * 100}%` }} viewport={{ once: true }}
              transition={{ duration: 0.7, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }} />
          </span>
          <span className="tabular text-right font-medium text-ink">{r.value}</span>
        </li>
      ))}
    </ul>
  )
}

function MonthlyChart({ months, brands, content }: { months: Date[]; brands: Brand[]; content: ContentItem[] }) {
  const [hover, setHover] = useState<number | null>(null)
  const [table, setTable] = useState(false)
  const data = months.map((m) => {
    const key = format(m, 'yyyy-MM')
    const per = brands.map((b) => content.filter((c) => c.brand_id === b.id && c.status === 'published' && (c.publish_date ?? c.published_at ?? '').startsWith(key)).length)
    return { m, per, total: per.reduce((a, b) => a + b, 0) }
  })
  const max = Math.max(1, ...data.map((d) => d.total))
  const H = 180
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-4">
        <div className="flex flex-wrap items-center gap-4 text-[12.5px] text-subtle">
          {brands.map((b) => <span key={b.id} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: b.tokens.chart }} />{b.name}</span>)}
        </div>
        <button onClick={() => setTable((t) => !t)} className="ml-auto inline-flex items-center gap-1.5 text-[12.5px] font-medium text-subtle hover:text-ink">
          {table ? <><BarChart3 className="h-3.5 w-3.5" />Chart</> : <><Table2 className="h-3.5 w-3.5" />Table</>}
        </button>
      </div>
      {table ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead><tr className="border-b border-line text-[11px] uppercase tracking-wider text-subtle"><th className="py-2 pr-4">Month</th>{brands.map((b) => <th key={b.id} className="py-2 pr-4">{b.short_name}</th>)}<th className="py-2">Total</th></tr></thead>
            <tbody>{data.map((d) => <tr key={d.m.toISOString()} className="border-b border-line/60"><td className="py-1.5 pr-4">{format(d.m, 'MMM yyyy')}</td>{d.per.map((v, i) => <td key={i} className="tabular py-1.5 pr-4">{v}</td>)}<td className="tabular py-1.5 font-medium">{d.total}</td></tr>)}</tbody>
          </table>
        </div>
      ) : (
        <div className="relative">
          {/* recessive grid */}
          <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col justify-between" style={{ height: H }}>
            {(max >= 2 && max % 2 === 0 ? [max, max / 2, 0] : [max, 0]).map((v, i) => <div key={i} className="flex items-center gap-2 border-t border-line/70 text-[10.5px] text-muted"><span className="-mt-3 bg-paper pr-1 tabular">{v}</span></div>)}
          </div>
          <div className="relative flex items-end gap-1.5 pl-6 sm:gap-3" style={{ height: H }} onMouseLeave={() => setHover(null)}>
            {data.map((d, i) => (
              <div key={i} className="relative flex h-full flex-1 flex-col justify-end" onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0} aria-label={`${format(d.m, 'MMMM yyyy')}: ${d.total} published`}>
                <div className="flex flex-col-reverse gap-[2px]">
                  {d.per.map((v, j) => v > 0 && (
                    <motion.div key={j} className={cn('w-full', j === d.per.length - 1 || d.per.slice(j + 1).every((x) => x === 0) ? 'rounded-t-[4px]' : '')}
                      style={{ background: brands[j].tokens.chart, opacity: hover === null || hover === i ? 1 : 0.45 }}
                      initial={{ height: 0 }} whileInView={{ height: (v / max) * (H - 8) }} viewport={{ once: true }}
                      transition={{ duration: 0.6, delay: i * 0.03, ease: [0.22, 1, 0.36, 1] }} />
                  ))}
                </div>
                {hover === i && (
                  <div className="absolute bottom-full left-1/2 z-10 mb-2 w-max -translate-x-1/2 rounded-xl border border-line bg-paper px-3 py-2 text-[12px] shadow-[var(--shadow-lift)]">
                    <p className="mb-1 font-semibold">{format(d.m, 'MMMM yyyy')}</p>
                    {brands.map((b, j) => <p key={b.id} className="flex items-center gap-1.5 text-subtle"><span className="h-2 w-2 rounded-sm" style={{ background: b.tokens.chart }} />{b.short_name}: <span className="tabular font-medium text-ink">{d.per[j]}</span></p>)}
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="mt-2 flex gap-1.5 pl-6 sm:gap-3">{data.map((d, i) => <span key={i} className="flex-1 text-center text-[10.5px] text-subtle">{format(d.m, 'MMM')}</span>)}</div>
        </div>
      )}
    </div>
  )
}

export default function Reports() {
  const { brands, activeBrand, brandById } = useWorkspace()
  const { data: content } = useScopedRows('content_items')
  const { data: tasks } = useScopedRows('tasks')
  const { data: projects } = useScopedRows('projects')
  const allTasks = useRows('tasks').data ?? []
  const allContent = useRows('content_items').data ?? []
  const [period, setPeriod] = useState<Period>('quarter')
  const start = periodStart(period)

  const m = useMemo(() => {
    const c = content.filter((x) => dateOf(x) >= start)
    const t = tasks.filter((x) => (x.due_date ?? x.created_at.slice(0, 10)) >= start)
    return {
      planned: c.length,
      published: c.filter((x) => x.status === 'published').length,
      scheduled: c.filter((x) => x.status === 'scheduled').length,
      taskRate: t.length ? Math.round((t.filter((x) => x.completed).length / t.length) * 100) : 0,
      tasksDone: t.filter((x) => x.completed).length, tasksTotal: t.length,
      byPlatform: PLATFORMS.map((p) => ({ label: p.label, value: c.filter((x) => x.platform === p.value).length })),
      byFormat: FORMATS.map((f) => ({ label: f.label, value: c.filter((x) => x.format === f.value).length })),
      byStatus: CONTENT_STATUSES.map((s) => ({ label: s.label, value: c.filter((x) => x.status === s.value).length })),
    }
  }, [content, tasks, start])

  const months = eachMonthOfInterval({ start: subMonths(startOfMonth(new Date()), 11), end: startOfMonth(new Date()) })
  const chartBrands = activeBrand ? [activeBrand] : brands

  return (
    <div>
      <PageHeader eyebrow="Measure" title="Reports" description="Workflow statistics from this workspace — what was planned, shipped and finished.">
        <Segmented id="period" value={period} onChange={setPeriod} options={[
          { value: 'month', label: 'This month' }, { value: 'quarter', label: 'Last 3 months' }, { value: 'year', label: '12 months' }, { value: 'all', label: 'All time' },
        ]} />
      </PageHeader>

      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-line bg-paper px-4 py-3 text-[13px] text-subtle">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-navy" />
        <p>No Instagram, YouTube or Meta analytics account is connected, so reach, impressions, engagement and follower growth are not shown. Every number below is counted from records in this workspace.</p>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          ['Content planned', m.planned, 'dated in period'],
          ['Published', m.published, `${m.planned ? Math.round((m.published / m.planned) * 100) : 0}% of planned`],
          ['Scheduled', m.scheduled, 'ready to go out'],
          ['Task completion', m.taskRate, `${m.tasksDone} of ${m.tasksTotal} tasks`],
        ].map(([k, v, h], i) => (
          <Reveal key={k as string} delay={i * 0.05} className="card p-5">
            <p className="text-[12.5px] font-medium text-subtle">{k}</p>
            <p className="mt-3 font-display text-[48px] leading-none"><CountUp value={v as number} />{k === 'Task completion' && <span className="text-[28px]">%</span>}</p>
            <p className="mt-1 text-[11.5px] text-subtle">{h}</p>
          </Reveal>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <Reveal className="card p-5 lg:col-span-12">
          <h2 className="mb-1 font-display text-[26px]">Monthly publishing activity</h2>
          <p className="mb-4 text-[12.5px] text-subtle">Content marked Published, by publishing month · last 12 months</p>
          <MonthlyChart months={months} brands={chartBrands} content={content} />
        </Reveal>
        <Reveal className="card p-5 lg:col-span-4"><h2 className="mb-4 font-display text-[24px]">By platform</h2><Bars rows={m.byPlatform} /></Reveal>
        <Reveal className="card p-5 lg:col-span-4" delay={0.05}><h2 className="mb-4 font-display text-[24px]">By format</h2><Bars rows={m.byFormat} /></Reveal>
        <Reveal className="card p-5 lg:col-span-4" delay={0.1}><h2 className="mb-4 font-display text-[24px]">Pipeline</h2><Bars rows={m.byStatus} color="var(--color-ink)" /></Reveal>

        <Reveal className="card p-5 lg:col-span-7">
          <h2 className="mb-4 font-display text-[24px]">Campaign progress</h2>
          {projects.filter((p) => p.status !== 'archived').length === 0 ? <p className="py-6 text-center text-sm text-subtle">No campaigns yet.</p> : (
            <ul className="flex flex-col gap-4">
              {projects.filter((p) => p.status !== 'archived').map((p) => {
                const pr = projectProgress(p.id, p.progress_override, allTasks, allContent)
                const st = PROJECT_STATUSES.find((s) => s.value === p.status)!
                return (
                  <li key={p.id}>
                    <div className="mb-1.5 flex items-center gap-2 text-[13.5px]"><span className="flex-1 truncate font-medium">{p.name}</span><span className="text-[12px] text-subtle">{st.label}</span><span className="tabular w-10 text-right">{Math.round(pr.value)}%</span></div>
                    <Progress value={pr.value} color={brandById(p.brand_id)?.tokens.primary} label={p.name} />
                  </li>
                )
              })}
            </ul>
          )}
        </Reveal>
        <Reveal className="card p-5 lg:col-span-5" delay={0.05}>
          <h2 className="mb-4 font-display text-[24px]">Task completion by brand</h2>
          <ul className="flex flex-col gap-4">
            {chartBrands.map((b) => {
              const t = allTasks.filter((x) => x.brand_id === b.id && (x.due_date ?? x.created_at.slice(0, 10)) >= start)
              const done = t.filter((x) => x.completed).length
              return (
                <li key={b.id}>
                  <div className="mb-1.5 flex items-center justify-between"><BrandTag brand={b} /><span className="tabular text-[12.5px] text-subtle">{done}/{t.length}</span></div>
                  <Progress value={t.length ? (done / t.length) * 100 : 0} color={b.tokens.chart} label={`${b.name} task completion`} />
                </li>
              )
            })}
          </ul>
        </Reveal>
      </div>
    </div>
  )
}
