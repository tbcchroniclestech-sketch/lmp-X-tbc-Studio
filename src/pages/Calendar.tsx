import { useMemo, useState, type DragEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  addMonths, addWeeks, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, isToday,
  startOfMonth, startOfWeek, subMonths, subWeeks,
} from 'date-fns'
import { CalendarDays, ChevronLeft, ChevronRight, GripVertical, Inbox, Plus } from 'lucide-react'
import type { ContentItem, ContentStatus, Platform } from '@/lib/types'
import { CONTENT_STATUSES, PLATFORMS } from '@/lib/constants'
import { cn, isoDay, parseDay, prettyDay, prettyTime } from '@/lib/utils'
import { useWorkspace } from '@/state/workspace'
import { useMutations, useScopedRows } from '@/state/data'
import { Button } from '@/components/ui/Button'
import { EmptyState, FilterSelect, PageHeader, SearchInput, Segmented } from '@/components/ui/misc'
import { ContentDetail, ContentRow, PlatformIcon } from '@/components/content'
import { ContentForm } from '@/components/forms/forms'
import { useToast } from '@/components/ui/Toast'

type View = 'month' | 'week' | 'list'
const WEEK = { weekStartsOn: 1 as const }

export default function Calendar() {
  const { brands, brandById, activeBrand, canEdit } = useWorkspace()
  const { data: rows, isLoading } = useScopedRows('content_items')
  const { update } = useMutations('content_items')
  const toast = useToast()

  const [view, setView] = useState<View>(() => (window.innerWidth < 640 ? 'list' : 'month'))
  const [cursor, setCursor] = useState(new Date())
  const [q, setQ] = useState('')
  const [platform, setPlatform] = useState<Platform | 'all'>('all')
  const [status, setStatus] = useState<ContentStatus | 'all'>('all')
  const [brandFilter, setBrandFilter] = useState<string | 'all'>('all')
  const [open, setOpen] = useState<ContentItem | null>(null)
  const [form, setForm] = useState<{ open: boolean; initial?: Partial<ContentItem> }>({ open: false })
  const [dropDay, setDropDay] = useState<string | null>(null)
  const [selectedDay, setSelectedDay] = useState<string>(isoDay())

  const items = useMemo(() => rows.filter((c) =>
    (platform === 'all' || c.platform === platform) &&
    (status === 'all' || c.status === status) &&
    (activeBrand || brandFilter === 'all' || c.brand_id === brandFilter) &&
    (!q || `${c.title} ${c.caption ?? ''} ${c.hook ?? ''}`.toLowerCase().includes(q.toLowerCase())),
  ), [rows, platform, status, brandFilter, activeBrand, q])

  const byDay = useMemo(() => {
    const m = new Map<string, ContentItem[]>()
    for (const c of items) if (c.publish_date) m.set(c.publish_date, [...(m.get(c.publish_date) ?? []), c])
    for (const v of m.values()) v.sort((a, b) => (a.publish_time ?? '99') < (b.publish_time ?? '99') ? -1 : 1)
    return m
  }, [items])
  const unscheduled = items.filter((c) => !c.publish_date)

  const range = view === 'week'
    ? eachDayOfInterval({ start: startOfWeek(cursor, WEEK), end: endOfWeek(cursor, WEEK) })
    : eachDayOfInterval({ start: startOfWeek(startOfMonth(cursor), WEEK), end: endOfWeek(endOfMonth(cursor), WEEK) })

  const move = (dir: 1 | -1) => setCursor((c) => view === 'week' ? (dir > 0 ? addWeeks(c, 1) : subWeeks(c, 1)) : dir > 0 ? addMonths(c, 1) : subMonths(c, 1))
  const title = view === 'week'
    ? `${format(range[0], 'd MMM')} – ${format(range[6], 'd MMM yyyy')}`
    : format(cursor, 'MMMM yyyy')

  /* drag & drop */
  const onDragStart = (e: DragEvent, c: ContentItem) => {
    e.dataTransfer.setData('text/content-id', c.id)
    e.dataTransfer.effectAllowed = 'move'
  }
  const onDrop = (e: DragEvent, day: string) => {
    e.preventDefault(); setDropDay(null)
    const id = e.dataTransfer.getData('text/content-id')
    const item = rows.find((r) => r.id === id)
    if (!item || item.publish_date === day) return
    update.mutate({ id, patch: { publish_date: day } }, { onSuccess: () => toast(`Moved to ${format(parseDay(day), 'EEE d MMM')}`) })
  }
  const dropProps = (day: string) => canEdit ? {
    onDragOver: (e: DragEvent) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; if (dropDay !== day) setDropDay(day) },
    onDragLeave: () => setDropDay((d) => (d === day ? null : d)),
    onDrop: (e: DragEvent) => onDrop(e, day),
  } : {}

  const Chip = ({ c, compact }: { c: ContentItem; compact?: boolean }) => {
    const b = brandById(c.brand_id)
    const st = CONTENT_STATUSES.find((s) => s.value === c.status)!
    return (
      <button
        draggable={canEdit}
        onDragStart={(e) => onDragStart(e, c)}
        onClick={(e) => { e.stopPropagation(); setOpen(c) }}
        className={cn('group/chip flex w-full gap-1.5 rounded-lg border px-1.5 text-left text-[12px] leading-tight transition hover:shadow-[var(--shadow-soft)]',
          compact ? 'items-start py-1 [&>span:first-child]:mt-1' : 'items-center py-1.5', canEdit && 'cursor-grab active:cursor-grabbing', c.status === 'published' && 'opacity-70')}
        style={{ background: b?.tokens.soft, borderColor: `${b?.tokens.primary}40`, color: b?.tokens.ink }}
        title={`${c.title} · ${b?.short_name} · ${st.label}`}
      >
        <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: st.dot }} aria-hidden />
        {!compact && <PlatformIcon platform={c.platform} className="h-3 w-3 shrink-0 opacity-70" />}
        <span className={cn('min-w-0 flex-1 font-medium', compact ? 'line-clamp-2 break-words' : 'truncate')}>{c.title}</span>
        {!compact && c.publish_time && <span className="shrink-0 text-[10.5px] opacity-70">{prettyTime(c.publish_time).replace(':00', '')}</span>}
      </button>
    )
  }

  const newOn = (day: string) => canEdit && setForm({ open: true, initial: { publish_date: day } })

  return (
    <div>
      <PageHeader eyebrow="Plan" title="Content Calendar" description="Every post, reel and video across brands. Drag items between days to reschedule."
        actions={canEdit && <Button icon={<Plus className="h-4 w-4" />} onClick={() => setForm({ open: true, initial: { publish_date: isoDay() } })}>New content</Button>}>
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <Segmented id="cal-view" value={view} onChange={setView} options={[{ value: 'month', label: 'Month' }, { value: 'week', label: 'Week' }, { value: 'list', label: 'List' }]} />
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <SearchInput value={q} onChange={setQ} placeholder="Search titles, captions, hooks" className="min-w-[200px] flex-1 xl:max-w-xs" />
            {!activeBrand && <FilterSelect label="Brand" value={brandFilter} onChange={setBrandFilter} options={brands.map((b) => ({ value: b.id, label: b.short_name }))} />}
            <FilterSelect label="Platform" value={platform} onChange={setPlatform} options={PLATFORMS} />
            <FilterSelect label="Status" value={status} onChange={setStatus} options={CONTENT_STATUSES} />
          </div>
        </div>
      </PageHeader>

      {view !== 'list' && (
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <Button variant="secondary" size="icon-sm" onClick={() => move(-1)} aria-label="Previous"><ChevronLeft className="h-4 w-4" /></Button>
            <Button variant="secondary" size="icon-sm" onClick={() => move(1)} aria-label="Next"><ChevronRight className="h-4 w-4" /></Button>
            <Button variant="ghost" size="sm" onClick={() => { setCursor(new Date()); setSelectedDay(isoDay()) }}>Today</Button>
          </div>
          <AnimatePresence mode="wait">
            <motion.h2 key={title} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="font-display text-[28px] leading-none">{title}</motion.h2>
          </AnimatePresence>
          <span className="hidden w-[120px] text-right text-[12px] text-subtle sm:block">{items.filter((c) => c.publish_date && range.some((d) => isoDay(d) === c.publish_date)).length} items</span>
        </div>
      )}

      {isLoading ? <div className="card h-[520px] animate-pulse" /> : view === 'list' ? (
        items.length === 0 ? (
          <EmptyState icon={<CalendarDays className="h-5 w-5" />} title="Nothing planned yet." body="Add the first post, reel or video — it will appear on the calendar." action={canEdit && <Button onClick={() => setForm({ open: true })}>New content</Button>} />
        ) : (
          <div className="card divide-y divide-line overflow-hidden">
            {[...byDay.keys()].sort().map((day) => (
              <section key={day} className="px-3 py-3 sm:px-4">
                <h3 className={cn('mb-1 px-2 text-[12.5px] font-semibold', day === isoDay() ? 'text-[var(--brand)]' : 'text-subtle')}>{prettyDay(day, true)} · {format(parseDay(day), 'EEEE')}</h3>
                {byDay.get(day)!.map((c) => <ContentRow key={c.id} item={c} onClick={() => setOpen(c)} showDate={false} />)}
              </section>
            ))}
            {unscheduled.length > 0 && (
              <section className="px-3 py-3 sm:px-4">
                <h3 className="mb-1 px-2 text-[12.5px] font-semibold text-subtle">Unscheduled</h3>
                {unscheduled.map((c) => <ContentRow key={c.id} item={c} onClick={() => setOpen(c)} />)}
              </section>
            )}
          </div>
        )
      ) : (
        <div className="grid gap-4 xl:grid-cols-[1fr_260px]">
          <div className="card overflow-hidden">
            <div className="grid grid-cols-7 border-b border-line bg-ivory/60">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="px-2 py-2 text-center text-[11px] font-semibold uppercase tracking-wider text-subtle">{d}</div>)}
            </div>
            <div className={cn('grid grid-cols-7', view === 'week' ? 'min-h-[460px]' : '')}>
              {range.map((d) => {
                const day = isoDay(d)
                const list = byDay.get(day) ?? []
                const muted = view === 'month' && !isSameMonth(d, cursor)
                const sel = day === selectedDay
                return (
                  <div key={day}
                    {...dropProps(day)}
                    onClick={() => { setSelectedDay(day); if (window.innerWidth >= 640) newOn(day) }}
                    className={cn('group relative flex flex-col gap-1 border-b border-r border-line p-1.5 transition-colors [&:nth-child(7n)]:border-r-0',
                      view === 'month' ? 'min-h-[64px] sm:min-h-[118px]' : 'min-h-[420px]',
                      muted && 'bg-ivory/50', dropDay === day && 'bg-[var(--brand-soft)] ring-2 ring-inset ring-[var(--brand)]',
                      canEdit && 'cursor-pointer hover:bg-ivory/70', sel && 'max-sm:bg-[var(--brand-soft)]')}
                  >
                    <div className="flex items-center justify-between">
                      <span className={cn('grid h-6 min-w-6 place-items-center rounded-full px-1 text-[12px] tabular',
                        isToday(d) ? 'bg-ink font-semibold text-white' : muted ? 'text-muted' : 'text-ink')}>
                        {view === 'week' ? format(d, 'd MMM') : format(d, 'd')}
                      </span>
                      {canEdit && <Plus className="hidden h-3.5 w-3.5 text-subtle opacity-0 transition group-hover:opacity-100 sm:block" aria-hidden />}
                    </div>
                    {/* desktop chips */}
                    <div className="hidden flex-col gap-1 sm:flex">
                      {(view === 'week' ? list : list.slice(0, 3)).map((c) => <Chip key={c.id} c={c} compact={view === 'month'} />)}
                      {view === 'month' && list.length > 3 && (
                        <button onClick={(e) => { e.stopPropagation(); setView('week'); setCursor(d) }} className="px-1 text-left text-[11px] font-medium text-subtle hover:text-ink">+{list.length - 3} more</button>
                      )}
                    </div>
                    {/* mobile dots */}
                    <div className="flex flex-wrap gap-0.5 sm:hidden">
                      {list.slice(0, 4).map((c) => <span key={c.id} className="h-1.5 w-1.5 rounded-full" style={{ background: brandById(c.brand_id)?.tokens.primary }} />)}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* side: selected day (mobile) + unscheduled tray */}
          <aside className="flex flex-col gap-4">
            <div className="card p-4 sm:hidden">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="font-display text-xl">{prettyDay(selectedDay, true)}</h3>
                {canEdit && <Button size="sm" variant="secondary" onClick={() => newOn(selectedDay)} icon={<Plus className="h-3.5 w-3.5" />}>Add</Button>}
              </div>
              {(byDay.get(selectedDay) ?? []).length ? (byDay.get(selectedDay) ?? []).map((c) => <ContentRow key={c.id} item={c} onClick={() => setOpen(c)} showDate={false} />)
                : <p className="py-3 text-sm text-subtle">Nothing on this day.</p>}
            </div>
            <div className="card p-4">
              <h3 className="mb-1 flex items-center gap-2 text-[14px] font-semibold"><Inbox className="h-4 w-4 text-subtle" /> Unscheduled <span className="tabular text-subtle">{unscheduled.length}</span></h3>
              <p className="mb-3 text-[12px] text-subtle">Drag onto a day to schedule.</p>
              <div className="flex max-h-[420px] flex-col gap-1.5 overflow-y-auto scrollbar-thin">
                {unscheduled.length === 0 && <p className="text-[12.5px] text-muted">Everything has a date.</p>}
                {unscheduled.map((c) => (
                  <div key={c.id} className="flex items-center gap-1">
                    {canEdit && <GripVertical className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden />}
                    <Chip c={c} />
                  </div>
                ))}
              </div>
            </div>
            <div className="card p-4 text-[12px] text-subtle">
              <p className="mb-2 font-semibold text-ink">Legend</p>
              <div className="flex flex-col gap-1.5">
                {(activeBrand ? [activeBrand] : brands).map((b) => <span key={b.id} className="flex items-center gap-2"><span className="h-3 w-3 rounded" style={{ background: b.tokens.soft, border: `1px solid ${b.tokens.primary}` }} />{b.name}</span>)}
                <span className="mt-1 flex flex-wrap gap-x-3 gap-y-1">{CONTENT_STATUSES.map((s) => <span key={s.value} className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full" style={{ background: s.dot }} />{s.label}</span>)}</span>
              </div>
            </div>
          </aside>
        </div>
      )}

      <ContentDetail item={open} onClose={() => setOpen(null)} onEdit={(c) => { setOpen(null); setForm({ open: true, initial: c }) }} />
      <ContentForm open={form.open} initial={form.initial} onClose={() => setForm({ open: false })} />
    </div>
  )
}

