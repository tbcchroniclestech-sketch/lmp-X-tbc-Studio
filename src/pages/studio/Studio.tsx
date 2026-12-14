import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { BookOpen, Clapperboard, FileText, Megaphone, MessageSquareQuote, Mic, Plus, Sparkles, MonitorPlay } from 'lucide-react'
import type { BriefStatus, BriefTemplate } from '@/lib/types'
import { BRIEF_STATUSES, BRIEF_TEMPLATES, FORMATS, label } from '@/lib/constants'
import { ago, cn } from '@/lib/utils'
import { useWorkspace } from '@/state/workspace'
import { useMutations, useScopedRows } from '@/state/data'
import { Button } from '@/components/ui/Button'
import { Badge, EmptyState, FilterSelect, PageHeader, SearchInput, stagger } from '@/components/ui/misc'
import { Modal } from '@/components/ui/Modal'
import { Field, Input } from '@/components/ui/Field'
import { BrandSelect } from '@/components/forms/forms'
import { BrandTag } from '@/components/brand'

export const TEMPLATE_ICONS: Record<BriefTemplate, typeof FileText> = {
  reel_script: Clapperboard, talking_head: Mic, educational: BookOpen, promotional: Megaphone,
  storytelling: MessageSquareQuote, youtube_video: MonitorPlay, blank: FileText,
}

function NewBrief({ open, onClose, template: initialTemplate }: { open: boolean; onClose: () => void; template?: BriefTemplate }) {
  const { activeBrandId, brands } = useWorkspace()
  const { create } = useMutations('content_briefs')
  const navigate = useNavigate()
  const [brand, setBrand] = useState('')
  const [template, setTemplate] = useState<BriefTemplate>('reel_script')
  const [topic, setTopic] = useState('')
  useEffect(() => {
    if (!open) return
    setBrand(activeBrandId !== 'all' ? activeBrandId : brands.length === 1 ? brands[0].id : '')
    setTemplate(initialTemplate ?? 'reel_script'); setTopic('')
  }, [open, activeBrandId, brands, initialTemplate])

  const go = async () => {
    if (!brand || !topic.trim()) return
    const t = BRIEF_TEMPLATES.find((x) => x.value === template)!
    const row = await create.mutateAsync({ brand_id: brand, template, topic: topic.trim(), format: t.format, script: t.scaffold || null, status: 'draft', reference_links: [] })
    onClose(); navigate(`/studio/${row.id}`)
  }
  return (
    <Modal open={open} onClose={onClose} title="New content brief" description="Pick a template for its structure. You write every word." size="lg"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={go} loading={create.isPending} disabled={!brand || !topic.trim()}>Create brief</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <BrandSelect value={brand} onChange={setBrand} />
        <Field label="Topic" htmlFor="nb-topic" required><Input id="nb-topic" value={topic} onChange={(e) => setTopic(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} placeholder="What is this piece about?" /></Field>
        <fieldset className="sm:col-span-2">
          <legend className="mb-2 text-[13px] font-medium">Template</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {BRIEF_TEMPLATES.map((t) => {
              const Icon = TEMPLATE_ICONS[t.value]
              const active = template === t.value
              return (
                <button key={t.value} type="button" onClick={() => setTemplate(t.value)} aria-pressed={active}
                  className={cn('flex items-start gap-3 rounded-xl border p-3 text-left transition', active ? 'border-ink bg-ivory shadow-[var(--shadow-soft)]' : 'border-line hover:border-line-strong')}>
                  <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-lg', active ? 'bg-ink text-white' : 'bg-sand text-subtle')}><Icon className="h-4 w-4" /></span>
                  <span><span className="block text-[13.5px] font-semibold">{t.label}</span><span className="block text-[12px] text-subtle">{t.blurb}</span></span>
                </button>
              )
            })}
          </div>
        </fieldset>
      </div>
    </Modal>
  )
}

export default function Studio() {
  const { brandById, canEdit } = useWorkspace()
  const { data: briefs, isLoading } = useScopedRows('content_briefs')
  const [params, setParams] = useSearchParams()
  const [modal, setModal] = useState<{ open: boolean; template?: BriefTemplate }>({ open: params.get('new') === '1' })
  const [status, setStatus] = useState<BriefStatus | 'all'>('all')
  const [q, setQ] = useState('')
  useEffect(() => { if (params.get('new')) setParams({}, { replace: true }) }, [params, setParams])

  const list = useMemo(() => briefs
    .filter((b) => (status === 'all' || b.status === status) && (!q || `${b.topic} ${b.main_message ?? ''} ${b.hook ?? ''}`.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at)), [briefs, status, q])

  return (
    <div>
      <PageHeader eyebrow="Write" title="Content Studio" description="Briefs, scripts and captions — structured by template, written by your team."
        actions={canEdit && <Button icon={<Plus className="h-4 w-4" />} onClick={() => setModal({ open: true })}>New brief</Button>} />

      {canEdit && (
        <section className="mb-8">
          <p className="eyebrow mb-3">Start from a template</p>
          <motion.div variants={stagger.container} initial="hidden" animate="show" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            {BRIEF_TEMPLATES.filter((t) => t.value !== 'blank').map((t) => {
              const Icon = TEMPLATE_ICONS[t.value]
              return (
                <motion.button key={t.value} variants={stagger.item} whileHover={{ y: -3 }} onClick={() => setModal({ open: true, template: t.value })}
                  className="card group flex flex-col items-start gap-3 p-4 text-left transition-shadow hover:shadow-[var(--shadow-lift)]">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-sand text-subtle transition group-hover:bg-[var(--brand)] group-hover:text-white"><Icon className="h-4 w-4" /></span>
                  <span><span className="block text-[14px] font-semibold">{t.label}</span><span className="mt-0.5 block text-[12px] leading-snug text-subtle">{t.blurb}</span></span>
                </motion.button>
              )
            })}
          </motion.div>
        </section>
      )}

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="mr-auto font-display text-[28px]">Briefs</h2>
        <SearchInput value={q} onChange={setQ} placeholder="Search briefs" className="w-full sm:w-64" />
        <FilterSelect label="Status" value={status} onChange={setStatus} options={BRIEF_STATUSES} />
      </div>

      {isLoading ? <div className="card h-48 animate-pulse" /> : list.length === 0 ? (
        <EmptyState icon={<Sparkles className="h-5 w-5" />} title={briefs.length ? 'No briefs match.' : 'No briefs yet.'} body="Pick a template above to start your first script or caption." />
      ) : (
        <motion.div variants={stagger.container} initial="hidden" animate="show" className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {list.map((b) => {
            const Icon = TEMPLATE_ICONS[b.template]
            const st = BRIEF_STATUSES.find((s) => s.value === b.status)!
            const filled = ['objective', 'target_audience', 'hook', 'main_message', 'script', 'cta', 'caption', 'hashtags'].filter((k) => (b as unknown as Record<string, string | null>)[k]?.trim()).length
            return (
              <motion.div key={b.id} variants={stagger.item}>
                <Link to={`/studio/${b.id}`} className="card group flex h-full flex-col gap-3 p-5 transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]">
                  <div className="flex items-center gap-2">
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-sand text-subtle"><Icon className="h-4 w-4" /></span>
                    <span className="text-[12px] text-subtle">{label(BRIEF_TEMPLATES, b.template)}{b.format && ` · ${label(FORMATS, b.format)}`}</span>
                    <span className="ml-auto"><Badge className={st.tone}>{st.label}</Badge></span>
                  </div>
                  <h3 className="font-display text-[24px] leading-tight group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">{b.topic}</h3>
                  {b.hook && <p className="line-clamp-2 text-[13px] italic text-subtle">“{b.hook}”</p>}
                  <div className="mt-auto flex items-center justify-between pt-2 text-[11.5px] text-subtle">
                    <BrandTag brand={brandById(b.brand_id)} />
                    <span>{filled}/8 sections · {ago(b.updated_at)}</span>
                  </div>
                </Link>
              </motion.div>
            )
          })}
        </motion.div>
      )}
      <NewBrief open={modal.open} template={modal.template} onClose={() => setModal({ open: false })} />
    </div>
  )
}
