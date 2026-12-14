import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Briefcase, CalendarClock, Camera, Copy, ExternalLink, FolderKanban, Globe, MonitorPlay, Paperclip, Pencil, ThumbsUp, Trash2 } from 'lucide-react'
import type { ContentItem, Platform } from '@/lib/types'
import { CONTENT_STATUSES, FORMATS, label } from '@/lib/constants'
import { cn, hostname, prettyDay, prettyTime, safeUrl } from '@/lib/utils'
import { useWorkspace } from '@/state/workspace'
import { useMutations, useRows } from '@/state/data'
import { Modal, useConfirm } from './ui/Modal'
import { Button } from './ui/Button'
import { Badge } from './ui/misc'
import { Input } from './ui/Field'
import { BrandTag } from './brand'
import { useToast } from './ui/Toast'

export const PlatformIcon = ({ platform, className }: { platform: Platform; className?: string }) => {
  // generic glyphs (not platform logos); the platform name is always shown or announced alongside
  const I = { instagram: Camera, youtube: MonitorPlay, facebook: ThumbsUp, linkedin: Briefcase, custom: Globe }[platform]
  return <I className={cn('h-3.5 w-3.5', className)} aria-label={platform} />
}

export const StatusBadge = ({ status }: { status: ContentItem['status'] }) => {
  const s = CONTENT_STATUSES.find((x) => x.value === status)!
  return <Badge className={s.tone} dot={s.dot}>{s.label}</Badge>
}

export function ContentDetail({ item, onClose, onEdit }: { item: ContentItem | null; onClose: () => void; onEdit: (c: ContentItem) => void }) {
  const { brandById, canEdit } = useWorkspace()
  const { update, remove, create } = useMutations('content_items')
  const projects = useRows('projects').data ?? []
  const assets = useRows('assets').data ?? []
  const confirm = useConfirm()
  const toast = useToast()
  const [date, setDate] = useState<string>('')
  const [time, setTime] = useState<string>('')

  if (!item) return <Modal open={false} onClose={onClose} title="">{null}</Modal>
  const brand = brandById(item.brand_id)
  const project = projects.find((p) => p.id === item.project_id)
  const asset = assets.find((a) => a.id === item.asset_id)
  const ref = safeUrl(item.reference_url)

  const duplicate = async () => {
    const { id: _id, created_at: _c, updated_at: _u, workspace_id: _w, created_by: _b, published_at: _p, ...rest } = item
    void _id; void _c; void _u; void _w; void _b; void _p
    await create.mutateAsync({ ...rest, title: `${item.title} (copy)`, status: item.status === 'published' ? 'planning' : item.status })
    toast('Duplicated')
    onClose()
  }
  const del = async () => {
    if (await confirm({ title: 'Delete this content?', body: `“${item.title}” will be removed from the calendar. Tasks and briefs linked to it are kept.`, confirmLabel: 'Delete', danger: true })) {
      await remove.mutateAsync(item.id); toast('Deleted'); onClose()
    }
  }
  const reschedule = async () => {
    await update.mutateAsync({ id: item.id, patch: { publish_date: date || item.publish_date, publish_time: time || item.publish_time } })
    toast('Rescheduled'); setDate(''); setTime('')
  }

  return (
    <Modal open={!!item} onClose={onClose} side title={item.title}
      description={<span className="flex flex-wrap items-center gap-2 pt-1"><BrandTag brand={brand} /><StatusBadge status={item.status} /></span>}
      footer={canEdit ? <>
        <Button variant="ghost" className="mr-auto text-danger hover:text-danger" icon={<Trash2 className="h-4 w-4" />} onClick={del}>Delete</Button>
        <Button variant="secondary" icon={<Copy className="h-4 w-4" />} onClick={duplicate} loading={create.isPending}>Duplicate</Button>
        <Button icon={<Pencil className="h-4 w-4" />} onClick={() => onEdit(item)}>Edit</Button>
      </> : undefined}
    >
      <div className="flex flex-col gap-6">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          <div><dt className="eyebrow mb-1">Platform</dt><dd className="flex items-center gap-1.5 capitalize"><PlatformIcon platform={item.platform} />{item.platform === 'custom' ? item.custom_platform ?? 'Custom' : item.platform}</dd></div>
          <div><dt className="eyebrow mb-1">Format</dt><dd>{label(FORMATS, item.format)}</dd></div>
          <div><dt className="eyebrow mb-1">Publishing</dt><dd>{prettyDay(item.publish_date, true)}{item.publish_time && ` · ${prettyTime(item.publish_time)}`}</dd></div>
          <div><dt className="eyebrow mb-1">Campaign</dt><dd>{project ? <Link className="inline-flex items-center gap-1 underline-offset-2 hover:underline" to={`/projects/${project.id}`}><FolderKanban className="h-3.5 w-3.5" />{project.name}</Link> : '—'}</dd></div>
          <div className="col-span-2"><dt className="eyebrow mb-1">Asset</dt><dd>{asset ? <span className="inline-flex items-center gap-1.5"><Paperclip className="h-3.5 w-3.5" />{asset.name}</span> : '—'}</dd></div>
        </dl>

        {canEdit && (
          <section>
            <p className="eyebrow mb-2">Move along the pipeline</p>
            <div className="flex flex-wrap gap-1.5">
              {CONTENT_STATUSES.map((s) => (
                <button key={s.value}
                  onClick={() => update.mutate({ id: item.id, patch: { status: s.value, published_at: s.value === 'published' ? new Date().toISOString() : null } })}
                  className={cn('h-8 rounded-lg border px-2.5 text-[12.5px] font-medium transition',
                    item.status === s.value ? 'border-ink bg-ink text-white' : 'border-line bg-paper text-subtle hover:border-line-strong hover:text-ink')}
                >{s.label}</button>
              ))}
            </div>
          </section>
        )}

        {canEdit && (
          <section className="rounded-2xl border border-line bg-ivory p-4">
            <p className="eyebrow mb-2 flex items-center gap-1.5"><CalendarClock className="h-3.5 w-3.5" /> Reschedule</p>
            <div className="flex flex-wrap items-center gap-2">
              <Input type="date" aria-label="New date" className="w-auto" value={date || item.publish_date || ''} onChange={(e) => setDate(e.target.value)} />
              <Input type="time" aria-label="New time" className="w-auto" value={time || item.publish_time?.slice(0, 5) || ''} onChange={(e) => setTime(e.target.value)} />
              <Button size="sm" variant="secondary" onClick={reschedule} disabled={!date && !time}>Apply</Button>
            </div>
          </section>
        )}

        {[['Hook', item.hook], ['Caption', item.caption], ['Creative brief', item.creative_brief]].map(([k, v]) => (
          <section key={k}>
            <p className="eyebrow mb-1.5">{k}</p>
            {v ? <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-ink">{v}</p> : <p className="text-sm text-muted">Not written yet.</p>}
          </section>
        ))}
        {ref && (
          <a href={ref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-medium text-navy hover:underline">
            <ExternalLink className="h-4 w-4" /> Reference · {hostname(ref)}
          </a>
        )}
      </div>
    </Modal>
  )
}

/** Compact row used in lists and dashboards. */
export function ContentRow({ item, onClick, showDate = true }: { item: ContentItem; onClick: () => void; showDate?: boolean }) {
  const { brandById } = useWorkspace()
  const brand = brandById(item.brand_id)
  return (
    <button onClick={onClick} className="group flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-ivory">
      <span className="h-9 w-1 shrink-0 rounded-full" style={{ background: brand?.tokens.primary }} aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-medium text-ink group-hover:underline group-hover:underline-offset-2">{item.title}</span>
        <span className="mt-0.5 flex items-center gap-1.5 text-[12px] text-subtle">
          <PlatformIcon platform={item.platform} /> {label(FORMATS, item.format)}
          {showDate && <> · {prettyDay(item.publish_date)}{item.publish_time && ` ${prettyTime(item.publish_time)}`}</>}
        </span>
      </span>
      <span className="hidden sm:block"><BrandTag brand={brand} /></span>
      <StatusBadge status={item.status} />
    </button>
  )
}
