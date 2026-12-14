import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useBlocker, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CalendarPlus, Check, Copy, Save, Trash2 } from 'lucide-react'
import type { ContentBrief } from '@/lib/types'
import { BRIEF_STATUSES, BRIEF_TEMPLATES, FORMATS, label } from '@/lib/constants'
import { ago, safeUrl } from '@/lib/utils'
import { useWorkspace } from '@/state/workspace'
import { useMutations, useRows } from '@/state/data'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { EmptyState } from '@/components/ui/misc'
import { useConfirm } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { BrandLogo } from '@/components/brand'
import { ContentForm } from '@/components/forms/forms'
import { TEMPLATE_ICONS } from './Studio'

type Draft = Omit<ContentBrief, 'reference_links'> & { links: string }
const toDraft = (b: ContentBrief): Draft => ({ ...b, links: b.reference_links.join('\n') })

export default function BriefEditor() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { brandById, canEdit } = useWorkspace()
  const briefs = useRows('content_briefs')
  const projects = useRows('projects').data ?? []
  const profiles = useRows('brand_profiles').data ?? []
  const { update, remove } = useMutations('content_briefs')
  const confirm = useConfirm()
  const toast = useToast()
  const brief = briefs.data?.find((b) => b.id === id)
  const [d, setD] = useState<Draft | null>(null)
  const [dirty, setDirty] = useState(false)
  const [toCalendar, setToCalendar] = useState(false)

  useEffect(() => { if (brief && !d) setD(toDraft(brief)) }, [brief, d])
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => { setD((x) => (x ? { ...x, [k]: v } : x)); setDirty(true) }

  const save = useCallback(async (silent = false) => {
    if (!d || !canEdit) return
    if (!d.topic.trim()) { toast('The topic cannot be empty.', 'error'); return }
    const patch = {
      topic: d.topic.trim(), objective: d.objective, target_audience: d.target_audience, format: d.format || null, hook: d.hook,
      main_message: d.main_message, script: d.script, cta: d.cta, caption: d.caption, hashtags: d.hashtags, status: d.status,
      project_id: d.project_id || null, reference_links: d.links.split(/\s+/).map((l) => safeUrl(l)).filter(Boolean) as string[],
    }
    await update.mutateAsync({ id: d.id, patch })
    setDirty(false)
    if (!silent) toast('Brief saved')
  }, [d, canEdit, update, toast])

  // Ctrl/⌘+S
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key === 's') { e.preventDefault(); save() } }
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey)
  }, [save])
  // warn on unsaved changes
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault() } }
    window.addEventListener('beforeunload', h); return () => window.removeEventListener('beforeunload', h)
  }, [dirty])
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname)
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    confirm({ title: 'Leave without saving?', body: 'Your latest edits to this brief will be lost.', confirmLabel: 'Discard changes', danger: true })
      .then((ok) => (ok ? blocker.proceed() : blocker.reset()))
  }, [blocker, confirm])

  const brand = brandById(brief?.brand_id)
  const voice = profiles.find((p) => p.brand_id === brief?.brand_id)
  const template = BRIEF_TEMPLATES.find((t) => t.value === brief?.template)
  const brandProjects = useMemo(() => projects.filter((p) => p.brand_id === brief?.brand_id), [projects, brief?.brand_id])

  if (briefs.isLoading) return <div className="card h-96 animate-pulse" />
  if (!brief || !d) return <EmptyState title="Brief not found." action={<Link to="/studio" className="text-sm font-medium underline">Back to Content Studio</Link>} />

  const Icon = TEMPLATE_ICONS[brief.template]
  const hashtagCount = (d.hashtags?.match(/#[\p{L}\p{N}_]+/gu) ?? []).length
  const copyCaption = async () => {
    const text = [d.caption, d.hashtags].filter(Boolean).join('\n\n')
    try { await navigator.clipboard.writeText(text); toast('Caption copied') } catch { toast('Copy failed — select the text manually.', 'error') }
  }
  const del = async () => {
    if (await confirm({ title: 'Delete this brief?', body: 'This cannot be undone.', confirmLabel: 'Delete', danger: true })) {
      setDirty(false); await remove.mutateAsync(brief.id); navigate('/studio')
    }
  }
  const ro = !canEdit

  return (
    <div>
      <Link to="/studio" className="mb-4 inline-flex items-center gap-1.5 text-[13px] text-subtle hover:text-ink"><ArrowLeft className="h-4 w-4" /> Content Studio</Link>
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 flex-1">
          <p className="eyebrow mb-2 flex items-center gap-1.5"><Icon className="h-3.5 w-3.5" /> {template?.label} · {brand?.name}</p>
          <input value={d.topic} onChange={(e) => set('topic', e.target.value)} readOnly={ro} aria-label="Topic"
            className="w-full bg-transparent font-display text-[40px] leading-[1.05] outline-none placeholder:text-muted sm:text-[52px]" />
          <p className="mt-1 text-[12.5px] text-subtle">{dirty ? 'Unsaved changes' : `Saved ${ago(brief.updated_at)}`}</p>
        </div>
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" className="text-danger hover:text-danger" icon={<Trash2 className="h-4 w-4" />} onClick={del}>Delete</Button>
            <Button variant="secondary" icon={brief.content_item_id ? <Check className="h-4 w-4" /> : <CalendarPlus className="h-4 w-4" />} onClick={() => setToCalendar(true)} disabled={!!brief.content_item_id}>
              {brief.content_item_id ? 'On calendar' : 'Send to calendar'}
            </Button>
            <Button icon={<Save className="h-4 w-4" />} onClick={() => save()} loading={update.isPending} disabled={!dirty}>Save</Button>
          </div>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-5">
          <section className="card grid gap-4 p-5 sm:grid-cols-2">
            <Field label="Objective" htmlFor="b-obj" hint={template?.prompts.objective}><Input id="b-obj" readOnly={ro} value={d.objective ?? ''} onChange={(e) => set('objective', e.target.value)} placeholder="Awareness, enquiries, saves…" /></Field>
            <Field label="Target audience" htmlFor="b-aud"><Input id="b-aud" readOnly={ro} value={d.target_audience ?? ''} onChange={(e) => set('target_audience', e.target.value)} /></Field>
            <Field label="Content format" htmlFor="b-fmt">
              <Select id="b-fmt" disabled={ro} value={d.format ?? ''} onChange={(e) => set('format', (e.target.value || null) as Draft['format'])}>
                <option value="">Not set</option>{FORMATS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
              </Select>
            </Field>
            <Field label="Status" htmlFor="b-status">
              <Select id="b-status" disabled={ro} value={d.status} onChange={(e) => set('status', e.target.value as Draft['status'])}>
                {BRIEF_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </Select>
            </Field>
            <Field label="Hook" htmlFor="b-hook" className="sm:col-span-2" hint={template?.prompts.hook}><Textarea id="b-hook" readOnly={ro} rows={2} value={d.hook ?? ''} onChange={(e) => set('hook', e.target.value)} /></Field>
            <Field label="Main message" htmlFor="b-msg" className="sm:col-span-2" hint={template?.prompts.main_message}><Textarea id="b-msg" readOnly={ro} rows={2} value={d.main_message ?? ''} onChange={(e) => set('main_message', e.target.value)} /></Field>
          </section>

          <section className="card p-5">
            <Field label="Script" htmlFor="b-script" hint="Template markers are only structure — replace them with your own words.">
              <Textarea id="b-script" readOnly={ro} rows={12} value={d.script ?? ''} onChange={(e) => set('script', e.target.value)} className="font-mono text-[13px] leading-6" />
            </Field>
          </section>

          <section className="card grid gap-4 p-5">
            <Field label="CTA" htmlFor="b-cta" hint={template?.prompts.cta}><Input id="b-cta" readOnly={ro} value={d.cta ?? ''} onChange={(e) => set('cta', e.target.value)} /></Field>
            <Field label="Caption" htmlFor="b-cap" hint={<span className={(d.caption?.length ?? 0) > 2200 ? 'text-danger' : ''}>{(d.caption?.length ?? 0).toLocaleString()} / 2,200 characters</span>}>
              <Textarea id="b-cap" readOnly={ro} rows={5} value={d.caption ?? ''} onChange={(e) => set('caption', e.target.value)} />
            </Field>
            <Field label="Hashtags" htmlFor="b-tags" hint={<span className={hashtagCount > 30 ? 'text-danger' : ''}>{hashtagCount} hashtags {hashtagCount > 30 && '— Instagram allows 30'}</span>}>
              <Textarea id="b-tags" readOnly={ro} rows={2} value={d.hashtags ?? ''} onChange={(e) => set('hashtags', e.target.value)} placeholder="#vadodara #coworking" />
            </Field>
            <div className="flex justify-end"><Button variant="secondary" size="sm" icon={<Copy className="h-3.5 w-3.5" />} onClick={copyCaption} disabled={!d.caption && !d.hashtags}>Copy caption + hashtags</Button></div>
            <Field label="Reference links" htmlFor="b-links" hint="One per line."><Textarea id="b-links" readOnly={ro} rows={2} value={d.links} onChange={(e) => set('links', e.target.value)} placeholder="https://…" /></Field>
          </section>
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-8 lg:self-start">
          <section className="card p-4">
            <Field label="Campaign" htmlFor="b-proj">
              <Select id="b-proj" disabled={ro} value={d.project_id ?? ''} onChange={(e) => set('project_id', e.target.value || null)}>
                <option value="">No campaign</option>{brandProjects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
            </Field>
            {brief.format && <p className="mt-3 text-[12px] text-subtle">Format: {label(FORMATS, brief.format)}</p>}
          </section>
          {voice && brand && (
            <section className={`card overflow-hidden ${brand.tokens.texture === 'grain' ? 'grain' : ''}`} style={{ background: brand.tokens.paper }}>
              <div className="flex items-center gap-2.5 border-b border-black/5 p-4"><BrandLogo brand={brand} size={30} /><p className="text-[13.5px] font-semibold" style={{ color: brand.tokens.ink }}>{brand.short_name} voice guide</p></div>
              <div className="flex flex-col gap-3 p-4 text-[12.5px]" style={{ color: brand.tokens.ink }}>
                {voice.identity.tone?.length ? <div><p className="eyebrow mb-1">Tone</p><ul className="list-disc pl-4 leading-relaxed">{voice.identity.tone.map((t) => <li key={t}>{t}</li>)}</ul></div> : null}
                {voice.identity.personality?.length ? <div><p className="eyebrow mb-1">Personality</p><p>{voice.identity.personality.join(' · ')}</p></div> : null}
                {voice.social_strategy.pillars?.length ? <div><p className="eyebrow mb-1">Content pillars</p><ul className="leading-relaxed">{voice.social_strategy.pillars.map((p) => <li key={p.title}>— {p.title}</li>)}</ul></div> : null}
                <Link to={`/brands/${brand.slug}`} className="font-medium underline underline-offset-2">Full brand profile →</Link>
              </div>
            </section>
          )}
        </aside>
      </div>

      <ContentForm
        open={toCalendar}
        onClose={() => setToCalendar(false)}
        initial={{
          brand_id: brief.brand_id, title: d.topic, format: d.format ?? 'reel', hook: d.hook, caption: [d.caption, d.hashtags].filter(Boolean).join('\n\n') || null,
          creative_brief: [d.main_message && `Main message: ${d.main_message}`, d.script && `Script:\n${d.script}`, d.cta && `CTA: ${d.cta}`].filter(Boolean).join('\n\n') || null,
          project_id: d.project_id, status: 'planning',
        }}
        onSaved={(row) => { update.mutate({ id: brief.id, patch: { content_item_id: row.id } }); toast('Added to the calendar') }}
      />
    </div>
  )
}
