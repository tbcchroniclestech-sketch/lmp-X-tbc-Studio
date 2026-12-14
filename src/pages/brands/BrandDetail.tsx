import { useMemo, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, Copy, ExternalLink, Globe, Camera, Pencil, Plus, Trash2, MonitorPlay } from 'lucide-react'
import type { Brand, BrandProfile, Evidence, ListItem, ResearchEntry, ResearchSection } from '@/lib/types'
import { EVIDENCE, PRIORITIES, RESEARCH_SECTIONS, label } from '@/lib/constants'
import { format } from 'date-fns'
import { cn, hostname, parseDay, prettyDay, safeUrl } from '@/lib/utils'
import { useWorkspace } from '@/state/workspace'
import { useMutations, useRows } from '@/state/data'
import { Badge, EmptyState, FilterSelect, Menu, Segmented } from '@/components/ui/misc'
import { Button } from '@/components/ui/Button'
import { Modal, useConfirm } from '@/components/ui/Modal'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { useToast } from '@/components/ui/Toast'
import { BrandLogo } from '@/components/brand'

type Tab = 'overview' | 'identity' | 'strategy' | 'opportunities' | 'competitors' | 'recommendations' | 'research'

const EvidenceBadge = ({ e }: { e: Evidence }) => {
  const ev = EVIDENCE.find((x) => x.value === e)!
  return <Badge className={ev.tone}><span title={ev.hint}>{ev.label}</span></Badge>
}

function Section({ title, evidence, children, className }: { title: string; evidence?: Evidence; children: ReactNode; className?: string }) {
  return (
    <section className={cn('card p-5 sm:p-6', className)}>
      <div className="mb-3 flex flex-wrap items-center gap-2"><h3 className="font-display text-[24px] leading-tight">{title}</h3>{evidence && <EvidenceBadge e={evidence} />}</div>
      {children}
    </section>
  )
}
const Bullets = ({ items }: { items?: string[] }) => items?.length
  ? <ul className="flex flex-col gap-2 text-[14px] leading-relaxed">{items.map((i) => <li key={i} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--brand)]" />{i}</li>)}</ul>
  : <p className="text-sm text-muted">Not documented yet.</p>
const Cards = ({ items }: { items?: ListItem[] }) => items?.length
  ? <ul className="grid gap-3 sm:grid-cols-2">{items.map((i) => <li key={i.title} className="rounded-xl border border-line bg-ivory/60 p-4"><p className="text-[14px] font-semibold">{i.title}</p>{i.description && <p className="mt-1 text-[13px] leading-relaxed text-subtle">{i.description}</p>}</li>)}</ul>
  : <p className="text-sm text-muted">Not documented yet.</p>

function ResearchList({ entries, brand }: { entries: ResearchEntry[]; brand: Brand }) {
  const { canEdit } = useWorkspace()
  const { remove } = useMutations('brand_research')
  const confirm = useConfirm()
  const [edit, setEdit] = useState<Partial<ResearchEntry> | null>(null)
  return (
    <>
      {canEdit && <div className="mb-3 flex justify-end"><Button size="sm" variant="secondary" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => setEdit({ brand_id: brand.id, section: 'content', evidence: 'observation' })}>Add research note</Button></div>}
      {entries.length === 0 ? <EmptyState title="No notes here." body="Add findings as you learn more about this brand." /> : (
        <ul className="flex flex-col gap-3">
          {entries.map((r) => {
            const url = safeUrl(r.source_url)
            return (
              <motion.li layout key={r.id} className="card p-5">
                <div className="mb-1.5 flex flex-wrap items-center gap-2">
                  <EvidenceBadge e={r.evidence} />
                  <span className="text-[12px] text-subtle">{label(RESEARCH_SECTIONS, r.section)}{r.captured_on && ` · ${prettyDay(r.captured_on, true)}`}</span>
                  {canEdit && <span className="ml-auto"><Menu items={[
                    { label: 'Edit', icon: <Pencil className="h-3.5 w-3.5" />, onClick: () => setEdit(r) },
                    { label: 'Delete', icon: <Trash2 className="h-3.5 w-3.5" />, danger: true, onClick: async () => { if (await confirm({ title: 'Delete research note?', body: r.title, confirmLabel: 'Delete', danger: true })) remove.mutate(r.id) } },
                  ]} /></span>}
                </div>
                <p className="text-[15px] font-semibold">{r.title}</p>
                <p className="mt-1 whitespace-pre-wrap text-[14px] leading-relaxed text-subtle">{r.body}</p>
                {(r.source_label || url) && (
                  <p className="mt-2 text-[12px] text-subtle">Source: {url ? <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-navy hover:underline">{r.source_label ?? hostname(url)}<ExternalLink className="h-3 w-3" /></a> : r.source_label}</p>
                )}
              </motion.li>
            )
          })}
        </ul>
      )}
      <ResearchForm entry={edit} onClose={() => setEdit(null)} />
    </>
  )
}

function ResearchForm({ entry, onClose }: { entry: Partial<ResearchEntry> | null; onClose: () => void }) {
  const { create, update } = useMutations('brand_research')
  const [d, setD] = useState<Partial<ResearchEntry>>({})
  const [key, setKey] = useState<string | null>(null)
  const k = entry ? entry.id ?? 'new' : null
  if (k !== key) { setKey(k); setD(entry ?? {}) }
  const save = async () => {
    if (!d.title?.trim() || !d.brand_id) return
    const row = { brand_id: d.brand_id, section: d.section as ResearchSection, evidence: d.evidence as Evidence, title: d.title.trim(), body: d.body ?? '', source_label: d.source_label || null, source_url: safeUrl(d.source_url) ?? null, captured_on: d.captured_on || null }
    if (entry?.id) await update.mutateAsync({ id: entry.id, patch: row }); else await create.mutateAsync(row)
    onClose()
  }
  return (
    <Modal open={!!entry} onClose={onClose} title={entry?.id ? 'Edit research note' : 'New research note'} size="lg"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={() => save().catch(() => {})} loading={create.isPending || update.isPending} disabled={!d.title?.trim()}>Save</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Section" htmlFor="r-sec"><Select id="r-sec" value={d.section} onChange={(e) => setD({ ...d, section: e.target.value as ResearchSection })}>{RESEARCH_SECTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</Select></Field>
        <Field label="Evidence type" htmlFor="r-ev" hint={EVIDENCE.find((x) => x.value === d.evidence)?.hint}><Select id="r-ev" value={d.evidence} onChange={(e) => setD({ ...d, evidence: e.target.value as Evidence })}>{EVIDENCE.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</Select></Field>
        <Field label="Title" htmlFor="r-title" required className="sm:col-span-2"><Input id="r-title" value={d.title ?? ''} onChange={(e) => setD({ ...d, title: e.target.value })} /></Field>
        <Field label="Finding" htmlFor="r-body" className="sm:col-span-2"><Textarea id="r-body" rows={4} value={d.body ?? ''} onChange={(e) => setD({ ...d, body: e.target.value })} /></Field>
        <Field label="Source name" htmlFor="r-sl"><Input id="r-sl" value={d.source_label ?? ''} onChange={(e) => setD({ ...d, source_label: e.target.value })} /></Field>
        <Field label="Source link" htmlFor="r-su"><Input id="r-su" type="url" value={d.source_url ?? ''} onChange={(e) => setD({ ...d, source_url: e.target.value })} /></Field>
        <Field label="Captured on" htmlFor="r-cap"><Input id="r-cap" type="date" value={d.captured_on ?? ''} onChange={(e) => setD({ ...d, captured_on: e.target.value })} /></Field>
      </div>
    </Modal>
  )
}

function EditBrand({ brand, open, onClose }: { brand: Brand; open: boolean; onClose: () => void }) {
  const { update } = useMutations('brands')
  const toast = useToast()
  const [d, setD] = useState(brand)
  const [was, setWas] = useState(open)
  if (open !== was) { setWas(open); if (open) setD(brand) }
  const save = async () => {
    await update.mutateAsync({ id: brand.id, patch: { tagline: d.tagline, description: d.description, instagram_url: safeUrl(d.instagram_url), youtube_url: safeUrl(d.youtube_url), website_url: safeUrl(d.website_url), tokens: d.tokens } })
    toast('Brand updated'); onClose()
  }
  const tok = (k: 'primary' | 'secondary' | 'ink' | 'paper' | 'soft', v: string) => setD({ ...d, tokens: { ...d.tokens, [k]: v } })
  return (
    <Modal open={open} onClose={onClose} title={`Edit ${brand.short_name}`} size="lg"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={() => save().catch(() => {})} loading={update.isPending}>Save</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Tagline" htmlFor="eb-tag" className="sm:col-span-2"><Input id="eb-tag" value={d.tagline ?? ''} onChange={(e) => setD({ ...d, tagline: e.target.value })} /></Field>
        <Field label="Description" htmlFor="eb-desc" className="sm:col-span-2"><Textarea id="eb-desc" value={d.description ?? ''} onChange={(e) => setD({ ...d, description: e.target.value })} /></Field>
        <Field label="Instagram URL" htmlFor="eb-ig"><Input id="eb-ig" value={d.instagram_url ?? ''} onChange={(e) => setD({ ...d, instagram_url: e.target.value })} /></Field>
        <Field label="YouTube URL" htmlFor="eb-yt"><Input id="eb-yt" value={d.youtube_url ?? ''} onChange={(e) => setD({ ...d, youtube_url: e.target.value })} /></Field>
        <Field label="Website" htmlFor="eb-web" className="sm:col-span-2"><Input id="eb-web" value={d.website_url ?? ''} onChange={(e) => setD({ ...d, website_url: e.target.value })} /></Field>
        <fieldset className="sm:col-span-2">
          <legend className="mb-2 text-[13px] font-medium">Brand design tokens (used for this brand’s accents in the app)</legend>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {(['primary', 'secondary', 'ink', 'paper', 'soft'] as const).map((k) => (
              <label key={k} className="flex items-center gap-2 rounded-xl border border-line p-2 text-[12px] capitalize">
                <input type="color" value={d.tokens[k]} onChange={(e) => tok(k, e.target.value)} className="h-7 w-7 cursor-pointer rounded border-0 bg-transparent p-0" />{k}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
    </Modal>
  )
}

export default function BrandDetail() {
  const { slug } = useParams()
  const { brands, canEdit } = useWorkspace()
  const profiles = useRows('brand_profiles')
  const research = useRows('brand_research').data ?? []
  const toast = useToast()
  const [tab, setTab] = useState<Tab>('overview')
  const [evFilter, setEvFilter] = useState<Evidence | 'all'>('all')
  const [secFilter, setSecFilter] = useState<ResearchSection | 'all'>('all')
  const [edit, setEdit] = useState(false)
  const brand = brands.find((b) => b.slug === slug)
  const p = profiles.data?.find((x) => x.brand_id === brand?.id) as BrandProfile | undefined
  const entries = useMemo(() => research.filter((r) => r.brand_id === brand?.id).sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at)), [research, brand?.id])

  if (!brand) return <EmptyState title="Brand not found." action={<Link to="/brands" className="text-sm font-medium underline">All brands</Link>} />
  const t = brand.tokens
  const by = (s: ResearchSection) => entries.filter((r) => r.section === s)
  const facts = entries.filter((r) => r.evidence === 'verified' && (r.section === 'performance' || r.section === 'overview'))
  const filtered = entries.filter((r) => (evFilter === 'all' || r.evidence === evFilter) && (secFilter === 'all' || r.section === secFilter))

  return (
    <div>
      <Link to="/brands" className="mb-4 inline-flex items-center gap-1.5 text-[13px] text-subtle hover:text-ink"><ArrowLeft className="h-4 w-4" /> Brands</Link>

      {/* brand-owned hero: rendered in the brand's own tokens */}
      <header className={cn('relative mb-6 overflow-hidden rounded-[28px] border border-black/5 p-7 sm:p-10', t.texture === 'grain' && 'grain')} style={{ background: t.paper, color: t.ink }}>
        <motion.div aria-hidden className="absolute -right-32 -top-32 h-56 w-56 rounded-full sm:-right-24 sm:-top-24 sm:h-80 sm:w-80" style={{ background: t.primary }} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 0.95 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} />
        <motion.div aria-hidden className="absolute right-24 top-40 hidden h-24 w-24 rounded-[26px] md:block" style={{ background: t.secondary }} initial={{ rotate: 0, opacity: 0 }} animate={{ rotate: 18, opacity: 1 }} transition={{ duration: 0.9, delay: 0.1 }} />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-end">
          <BrandLogo brand={brand} size={112} className="rounded-3xl bg-white shadow-sm" />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] opacity-70">{p?.overview.industry}</p>
            <h1 className="mt-1 font-display text-[46px] leading-[1] sm:text-[64px]">{brand.name}</h1>
            <p className="mt-2 max-w-2xl text-[15px] italic opacity-80">“{brand.tagline}”</p>
            <div className="mt-4 flex flex-wrap items-center gap-3 text-[13px]">
              {brand.instagram_url && <a href={brand.instagram_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1 hover:bg-white"><Camera className="h-3.5 w-3.5" />Instagram</a>}
              {brand.youtube_url && <a href={brand.youtube_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1 hover:bg-white"><MonitorPlay className="h-3.5 w-3.5" />YouTube</a>}
              {brand.website_url && <a href={brand.website_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1 hover:bg-white"><Globe className="h-3.5 w-3.5" />{hostname(brand.website_url)}</a>}
              {canEdit && <button onClick={() => setEdit(true)} className="inline-flex items-center gap-1.5 rounded-full border border-current/20 px-3 py-1 opacity-80 hover:opacity-100"><Pencil className="h-3.5 w-3.5" />Edit brand</button>}
            </div>
          </div>
        </div>
        {p?.researched_on && <p className="relative mt-6 text-[11.5px] opacity-60">Research captured {format(parseDay(p.researched_on), 'd MMMM yyyy')} from public sources. Figures are snapshots, not live analytics.</p>}
      </header>

      <div className="sticky top-[60px] z-20 -mx-1 mb-6 overflow-x-auto bg-ivory/90 px-1 py-2 backdrop-blur lg:top-0">
        <Segmented id="brand-tab" value={tab} onChange={setTab} options={[
          { value: 'overview', label: 'Overview' }, { value: 'identity', label: 'Identity' }, { value: 'strategy', label: 'Social strategy' },
          { value: 'opportunities', label: 'Opportunities' }, { value: 'competitors', label: 'Competitors', count: by('competitor').length },
          { value: 'recommendations', label: 'Recommendations' }, { value: 'research', label: 'Research log', count: entries.length },
        ]} />
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
          {!p ? <EmptyState title="No profile yet." body="This brand has no stored profile." /> : (
            <>
              {tab === 'overview' && (
                <div className="grid gap-4 lg:grid-cols-12">
                  <Section title="What the business does" className="lg:col-span-7">
                    <p className="text-[15px] leading-relaxed">{p.overview.description}</p>
                    <p className="eyebrow mb-2 mt-5">Positioning</p><p className="text-[14px] leading-relaxed">{p.overview.positioning}</p>
                  </Section>
                  <Section title="Public snapshot" evidence="verified" className="lg:col-span-5">
                    <ul className="flex flex-col gap-3">{facts.slice(0, 5).map((f) => <li key={f.id}><p className="text-[13.5px] font-semibold">{f.title}</p><p className="text-[13px] leading-relaxed text-subtle">{f.body}</p></li>)}</ul>
                  </Section>
                  <Section title="Products & services" className="lg:col-span-6"><Bullets items={p.overview.services} /></Section>
                  <Section title="Target audience" evidence="observation" className="lg:col-span-6"><Bullets items={p.overview.audience} /></Section>
                  <Section title="Problems it solves" evidence="observation" className="lg:col-span-6"><Bullets items={p.overview.problems} /></Section>
                  <Section title="What makes it different" className="lg:col-span-6"><Bullets items={p.overview.differentiators} /></Section>
                </div>
              )}
              {tab === 'identity' && (
                <div className="grid gap-4 lg:grid-cols-12">
                  <Section title="Official logo" className="lg:col-span-5">
                    <div className={cn('mb-4 grid place-items-center rounded-2xl p-6', t.texture === 'grain' && 'grain')} style={{ background: t.paper }}>
                      {brand.logo_url && <img src={brand.logo_url} alt={`${brand.name} logo`} className="max-h-56 object-contain" />}
                    </div>
                    <p className="text-[13.5px] leading-relaxed text-subtle">{p.identity.logoNotes}</p>
                  </Section>
                  <Section title="Colour palette" className="lg:col-span-7">
                    <ul className="grid gap-3 sm:grid-cols-2">
                      {p.identity.palette?.map((c) => (
                        <li key={c.hex + c.name} className="flex items-center gap-3 rounded-xl border border-line p-2.5">
                          <button onClick={() => navigator.clipboard?.writeText(c.hex).then(() => toast(`${c.hex} copied`))} className="group relative h-14 w-14 shrink-0 rounded-lg border border-black/10" style={{ background: c.hex }} aria-label={`Copy ${c.hex}`}>
                            <Copy className="absolute inset-0 m-auto h-4 w-4 text-white opacity-0 mix-blend-difference transition group-hover:opacity-100" />
                          </button>
                          <span className="min-w-0"><span className="block text-[13.5px] font-semibold">{c.name} <span className="font-mono text-[12px] font-normal text-subtle">{c.hex}</span></span><span className="block text-[12px] text-subtle">{c.role}</span>{c.source && <span className="block text-[11px] text-muted">{c.source}</span>}</span>
                        </li>
                      ))}
                    </ul>
                  </Section>
                  <Section title="Typography" evidence="recommendation" className="lg:col-span-5">
                    <p className="font-display text-[34px] leading-tight">Aa — Display</p><p className="text-[13px] text-subtle">{p.identity.typography?.display}</p>
                    <p className="mt-4 text-[20px] font-semibold">Aa — Body</p><p className="text-[13px] text-subtle">{p.identity.typography?.body}</p>
                    {p.identity.typography?.notes && <p className="mt-4 text-[13px] leading-relaxed">{p.identity.typography.notes}</p>}
                  </Section>
                  <Section title="Visual direction" evidence="recommendation" className="lg:col-span-7"><Bullets items={p.identity.visualDirection} /></Section>
                  <Section title="Personality" evidence="observation" className="lg:col-span-5"><div className="flex flex-wrap gap-2">{p.identity.personality?.map((x) => <span key={x} className="rounded-full px-3 py-1 text-[13px] font-medium" style={{ background: t.soft, color: t.ink }}>{x}</span>)}</div></Section>
                  <Section title="Tone of voice" evidence="observation" className="lg:col-span-7"><Bullets items={p.identity.tone} /></Section>
                </div>
              )}
              {tab === 'strategy' && (
                <div className="grid gap-4 lg:grid-cols-12">
                  <Section title="Platforms" className="lg:col-span-12">
                    <ul className="grid gap-3 md:grid-cols-3">{p.social_strategy.platforms?.map((x) => (
                      <li key={x.name} className="rounded-xl border border-line p-4"><p className="text-[14px] font-semibold">{x.name}</p>{x.handle && <p className="text-[13px] text-subtle">{x.url ? <a href={x.url} target="_blank" rel="noopener noreferrer" className="hover:underline">{x.handle}</a> : x.handle}</p>}<p className="mt-2 text-[13px]">{x.role}</p></li>
                    ))}</ul>
                  </Section>
                  <Section title="Content pillars" evidence="observation" className="lg:col-span-7"><Cards items={p.social_strategy.pillars} /></Section>
                  <Section title="Marketing objectives" evidence="observation" className="lg:col-span-5"><Bullets items={p.social_strategy.objectives} /></Section>
                  <Section title="Formats" evidence="verified" className="lg:col-span-4"><Bullets items={p.social_strategy.formats} /></Section>
                  <Section title="Communication" evidence="observation" className="lg:col-span-4"><Bullets items={p.social_strategy.communication} /></Section>
                  <Section title="Engagement approach" evidence="observation" className="lg:col-span-4"><Bullets items={p.social_strategy.engagement} /></Section>
                  <Section title="Gaps found" evidence="observation" className="lg:col-span-12">
                    <ul className="grid gap-3 md:grid-cols-2">{by('gap').map((g) => <li key={g.id} className="rounded-xl bg-ivory p-4"><p className="text-[14px] font-semibold">{g.title}</p><p className="mt-1 text-[13px] text-subtle">{g.body}</p></li>)}</ul>
                  </Section>
                </div>
              )}
              {tab === 'opportunities' && (
                <div className="grid gap-4 lg:grid-cols-2">
                  {([['Reel concepts', p.opportunities.reels], ['Educational content', p.opportunities.educational], ['Promotional content', p.opportunities.promotional],
                    ['Behind the scenes', p.opportunities.behindTheScenes], ['Storytelling', p.opportunities.storytelling], ['Campaign ideas', p.opportunities.campaigns]] as const).map(([k, v]) => (
                    <Section key={k} title={k} evidence="recommendation"><Cards items={v as ListItem[] | undefined} /></Section>
                  ))}
                </div>
              )}
              {tab === 'competitors' && <ResearchList entries={by('competitor')} brand={brand} />}
              {tab === 'recommendations' && (
                <div className="flex flex-col gap-3">
                  {p.recommendations.map((r, i) => {
                    const pr = PRIORITIES.find((x) => x.value === r.priority)!
                    return (
                      <motion.div key={r.title} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="card flex gap-4 p-5">
                        <span className="font-display text-[40px] leading-none text-muted tabular">{String(i + 1).padStart(2, '0')}</span>
                        <div className="min-w-0"><div className="mb-1 flex flex-wrap items-center gap-2"><p className="text-[16px] font-semibold">{r.title}</p><Badge className={pr.tone}>{pr.label}</Badge></div><p className="text-[14px] leading-relaxed text-subtle">{r.detail}</p></div>
                      </motion.div>
                    )
                  })}
                  {by('recommendation').length > 0 && <ResearchList entries={by('recommendation')} brand={brand} />}
                </div>
              )}
              {tab === 'research' && (
                <div>
                  <div className="mb-4 flex flex-wrap items-center gap-2">
                    <FilterSelect label="Evidence" value={evFilter} onChange={setEvFilter} options={EVIDENCE} />
                    <FilterSelect label="Section" value={secFilter} onChange={setSecFilter} options={RESEARCH_SECTIONS} />
                    <span className="text-[12.5px] text-subtle">{filtered.length} notes</span>
                  </div>
                  <ResearchList entries={filtered} brand={brand} />
                </div>
              )}
            </>
          )}
        </motion.div>
      </AnimatePresence>
      <EditBrand brand={brand} open={edit} onClose={() => setEdit(false)} />
    </div>
  )
}
