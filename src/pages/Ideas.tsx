import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Archive, CalendarPlus, ExternalLink, FolderPlus, Lightbulb, Pencil, Plus, Star, Trash2 } from 'lucide-react'
import type { Idea, IdeaStatus, Platform } from '@/lib/types'
import { FORMATS, IDEA_STATUSES, PLATFORMS, label } from '@/lib/constants'
import { ago, hostname, safeUrl } from '@/lib/utils'
import { useWorkspace } from '@/state/workspace'
import { useMutations, useScopedRows } from '@/state/data'
import { Button } from '@/components/ui/Button'
import { Badge, EmptyState, FilterSelect, Menu, PageHeader, SearchInput } from '@/components/ui/misc'
import { useConfirm } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { BrandTag } from '@/components/brand'
import { PlatformIcon } from '@/components/content'
import { ContentForm, IdeaForm, ProjectForm } from '@/components/forms/forms'

export default function Ideas() {
  const { brandById, canEdit } = useWorkspace()
  const { data: ideas, isLoading } = useScopedRows('ideas')
  const { update, remove } = useMutations('ideas')
  const confirm = useConfirm()
  const toast = useToast()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<IdeaStatus | 'all'>('all')
  const [platform, setPlatform] = useState<Platform | 'all'>('all')
  const [category, setCategory] = useState<string | 'all'>('all')
  const [form, setForm] = useState<{ open: boolean; initial?: Partial<Idea> }>({ open: false })
  const [toContent, setToContent] = useState<Idea | null>(null)
  const [toProject, setToProject] = useState<Idea | null>(null)

  const categories = useMemo(() => [...new Set(ideas.map((i) => i.category).filter(Boolean) as string[])].sort(), [ideas])
  const list = useMemo(() => ideas.filter((i) =>
    (status === 'all' ? i.status !== 'archived' : i.status === status) &&
    (platform === 'all' || i.platform === platform) &&
    (category === 'all' || i.category === category) &&
    (!q || `${i.title} ${i.description ?? ''} ${i.hook ?? ''} ${i.notes ?? ''}`.toLowerCase().includes(q.toLowerCase())),
  ).sort((a, b) => Number(b.status === 'shortlisted') - Number(a.status === 'shortlisted') || b.created_at.localeCompare(a.created_at)), [ideas, status, platform, category, q])

  return (
    <div>
      <PageHeader eyebrow="Collect" title="Idea Bank" description="Every hook, format and half-idea in one place. Promote the good ones to the calendar or a campaign."
        actions={canEdit && <Button icon={<Plus className="h-4 w-4" />} onClick={() => setForm({ open: true })}>New idea</Button>}>
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput value={q} onChange={setQ} placeholder="Search ideas" className="min-w-[200px] flex-1 sm:max-w-xs" />
          <FilterSelect label="Status" value={status} onChange={setStatus} options={IDEA_STATUSES} />
          <FilterSelect label="Platform" value={platform} onChange={setPlatform} options={PLATFORMS} />
          {categories.length > 0 && <FilterSelect label="Category" value={category} onChange={setCategory} options={categories.map((c) => ({ value: c, label: c }))} />}
        </div>
      </PageHeader>
      <datalist id="idea-cats">{categories.map((c) => <option key={c} value={c} />)}</datalist>

      {isLoading ? <div className="grid gap-3 md:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="card h-48 animate-pulse" />)}</div>
        : list.length === 0 ? (
          <EmptyState icon={<Lightbulb className="h-5 w-5" />} title={ideas.length ? 'No ideas match.' : 'The bank is empty.'} body="Capture ideas the moment they show up — from a meeting, a comment or a trend."
            action={canEdit && !ideas.length && <Button onClick={() => setForm({ open: true })}>Save the first idea</Button>} />
        ) : (
          <div className="columns-1 gap-3 md:columns-2 xl:columns-3 [&>*]:mb-3">
            <AnimatePresence initial={false}>
              {list.map((i, idx) => {
                const st = IDEA_STATUSES.find((s) => s.value === i.status)!
                const ref = safeUrl(i.reference_url)
                return (
                  <motion.article key={i.id} layout initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0, transition: { delay: Math.min(idx, 10) * 0.03 } }} exit={{ opacity: 0, scale: 0.96 }}
                    className="card group break-inside-avoid p-5 transition-shadow hover:shadow-[var(--shadow-lift)]">
                    <div className="mb-2 flex items-center gap-2">
                      <BrandTag brand={brandById(i.brand_id)} />
                      <Badge className={st.tone}>{st.value === 'shortlisted' && <Star className="h-3 w-3 fill-current" />}{st.label}</Badge>
                      <span className="ml-auto">{canEdit && (
                        <Menu items={[
                          { label: 'Edit', icon: <Pencil className="h-3.5 w-3.5" />, onClick: () => setForm({ open: true, initial: i }) },
                          i.status !== 'shortlisted' ? { label: 'Shortlist', icon: <Star className="h-3.5 w-3.5" />, onClick: () => update.mutate({ id: i.id, patch: { status: 'shortlisted' } }) } : null,
                          { label: 'Schedule as content', icon: <CalendarPlus className="h-3.5 w-3.5" />, onClick: () => setToContent(i) },
                          { label: 'Turn into campaign', icon: <FolderPlus className="h-3.5 w-3.5" />, onClick: () => setToProject(i) },
                          i.status !== 'archived' ? { label: 'Archive', icon: <Archive className="h-3.5 w-3.5" />, onClick: () => update.mutate({ id: i.id, patch: { status: 'archived' } }) } : null,
                          { label: 'Delete', icon: <Trash2 className="h-3.5 w-3.5" />, danger: true, onClick: async () => {
                            if (await confirm({ title: 'Delete idea?', body: `“${i.title}”`, confirmLabel: 'Delete', danger: true })) remove.mutate(i.id)
                          } },
                        ]} />
                      )}</span>
                    </div>
                    <h3 className="font-display text-[24px] leading-tight">{i.title}</h3>
                    {i.hook && <p className="mt-2 border-l-2 pl-3 text-[13.5px] italic text-ink" style={{ borderColor: brandById(i.brand_id)?.tokens.primary }}>{i.hook}</p>}
                    {i.description && <p className="mt-2 whitespace-pre-wrap text-[13.5px] text-subtle">{i.description}</p>}
                    {i.notes && <p className="mt-2 rounded-lg bg-ivory px-3 py-2 text-[12.5px] text-subtle">{i.notes}</p>}
                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-subtle">
                      {i.platform && <span className="inline-flex items-center gap-1"><PlatformIcon platform={i.platform} />{label(PLATFORMS, i.platform)}</span>}
                      {i.format && <span>{label(FORMATS, i.format)}</span>}
                      {i.category && <span>#{i.category}</span>}
                      {ref && <a href={ref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-navy hover:underline"><ExternalLink className="h-3 w-3" />{hostname(ref)}</a>}
                      <span className="ml-auto">{ago(i.created_at)}</span>
                    </div>
                    {(i.converted_content_id || i.converted_project_id) && (
                      <p className="mt-3 border-t border-line pt-2 text-[12px] text-ok">
                        Converted → {i.converted_project_id ? <Link to={`/projects/${i.converted_project_id}`} className="underline">campaign</Link> : <Link to="/calendar" className="underline">calendar</Link>}
                      </p>
                    )}
                    {canEdit && i.status !== 'converted' && (
                      <div className="mt-3 flex gap-2 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                        <Button size="sm" variant="secondary" icon={<CalendarPlus className="h-3.5 w-3.5" />} onClick={() => setToContent(i)}>Schedule</Button>
                        <Button size="sm" variant="ghost" icon={<FolderPlus className="h-3.5 w-3.5" />} onClick={() => setToProject(i)}>Campaign</Button>
                      </div>
                    )}
                  </motion.article>
                )
              })}
            </AnimatePresence>
          </div>
        )}

      <IdeaForm open={form.open} initial={form.initial} onClose={() => setForm({ open: false })} />
      <ContentForm
        open={!!toContent}
        onClose={() => setToContent(null)}
        initial={toContent ? { brand_id: toContent.brand_id, title: toContent.title, platform: toContent.platform ?? 'instagram', format: toContent.format ?? 'reel', hook: toContent.hook, creative_brief: toContent.description, reference_url: toContent.reference_url, status: 'planning' } : undefined}
        onSaved={(row) => { if (toContent) { update.mutate({ id: toContent.id, patch: { status: 'converted', converted_content_id: row.id } }); toast('Idea scheduled as content') } }}
      />
      <ProjectForm
        open={!!toProject}
        onClose={() => setToProject(null)}
        initial={toProject ? { brand_id: toProject.brand_id, name: toProject.title, description: [toProject.description, toProject.hook && `Hook: ${toProject.hook}`].filter(Boolean).join('\n\n') || null, reference_links: toProject.reference_url ? [toProject.reference_url] : [] } : undefined}
        onSaved={(p) => { if (toProject) { update.mutate({ id: toProject.id, patch: { status: 'converted', converted_project_id: p.id } }); toast('Campaign created from idea') } }}
      />
    </div>
  )
}
