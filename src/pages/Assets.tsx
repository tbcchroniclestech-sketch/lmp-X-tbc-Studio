import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Download, ExternalLink, File, FileText, Film, Image as ImageIcon, Link2, Plus, Trash2, UploadCloud, X } from 'lucide-react'
import type { Asset, AssetCategory, ID } from '@/lib/types'
import { backend } from '@/lib/backend'
import { ASSET_CATEGORIES, label } from '@/lib/constants'
import { ago, bytes, cn, errorMessage, hostname, safeUrl, uid } from '@/lib/utils'
import { useWorkspace } from '@/state/workspace'
import { useMutations, useRows, useScopedRows } from '@/state/data'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { EmptyState, FilterSelect, PageHeader, SearchInput, Segmented, stagger } from '@/components/ui/misc'
import { Modal, useConfirm } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { BrandLogo, BrandTag } from '@/components/brand'
import { BrandSelect } from '@/components/forms/forms'
import { useFileUrl } from '@/components/ProjectCover'

const MAX = 50 * 1024 * 1024
const guess = (f: File): AssetCategory =>
  f.type.startsWith('image/') ? 'image' : f.type.startsWith('video/') ? 'video'
    : /pdf|word|document|sheet|presentation|text/.test(f.type) ? 'document' : 'campaign_file'

function AssetThumb({ asset, className }: { asset: Asset; className?: string }) {
  const isImg = asset.mime_type?.startsWith('image/')
  const isVid = asset.mime_type?.startsWith('video/')
  const url = useFileUrl(isImg || isVid ? asset.storage_path : null).data
  const Icon = asset.category === 'link' || !asset.storage_path ? Link2 : isVid ? Film : isImg ? ImageIcon : asset.mime_type?.includes('pdf') ? FileText : File
  return (
    <div className={cn('relative grid place-items-center overflow-hidden bg-sand', className)}>
      {isImg && url ? <img src={url} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
        : isVid && url ? <video src={url} className="absolute inset-0 h-full w-full object-cover" muted preload="metadata" />
          : <Icon className="h-8 w-8 text-subtle" strokeWidth={1.5} />}
      {isVid && <span className="absolute bottom-2 left-2 rounded-md bg-ink/70 px-1.5 py-0.5 text-[10px] font-semibold text-white">VIDEO</span>}
    </div>
  )
}

function UploadModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { activeBrandId, brands, workspace } = useWorkspace()
  const projects = useRows('projects').data ?? []
  const { create } = useMutations('assets')
  const toast = useToast()
  const [mode, setMode] = useState<'file' | 'link'>('file')
  const [brand, setBrand] = useState<ID>('')
  const [project, setProject] = useState<ID>('')
  const [files, setFiles] = useState<File[]>([])
  const [category, setCategory] = useState<AssetCategory | 'auto'>('auto')
  const [linkName, setLinkName] = useState('')
  const [linkUrl, setLinkUrl] = useState('')
  const [notes, setNotes] = useState('')
  const [tags, setTags] = useState('')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [over, setOver] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    setBrand(activeBrandId !== 'all' ? activeBrandId : brands.length === 1 ? brands[0].id : '')
    setProject(''); setFiles([]); setCategory('auto'); setLinkName(''); setLinkUrl(''); setNotes(''); setTags(''); setMode('file'); setProgress('')
  }, [open, activeBrandId, brands])

  const add = (list: FileList | null) => {
    if (!list) return
    const arr = [...list]
    const tooBig = arr.filter((f) => f.size > MAX)
    if (tooBig.length) toast(`${tooBig.map((f) => f.name).join(', ')} is over 50 MB and was skipped.`, 'error')
    setFiles((f) => [...f, ...arr.filter((x) => x.size <= MAX)])
  }
  const tagList = tags.split(',').map((t) => t.trim()).filter(Boolean)

  const submit = async () => {
    if (!brand) return toast('Choose a brand.', 'error')
    setBusy(true)
    try {
      if (mode === 'link') {
        const url = safeUrl(linkUrl)
        if (!url) throw new Error('Enter a valid link.')
        await create.mutateAsync({ brand_id: brand, project_id: project || null, name: linkName.trim() || hostname(url), category: category === 'auto' ? 'link' : category, external_url: url, notes: notes || null, tags: tagList })
      } else {
        if (!files.length) throw new Error('Add at least one file.')
        for (const [i, f] of files.entries()) {
          setProgress(`Uploading ${i + 1} of ${files.length}…`)
          const path = `${workspace!.id}/${brand}/${uid()}-${f.name.replace(/[^\w.-]+/g, '_')}`
          await backend!.storage.upload(path, f)
          try {
            await create.mutateAsync({ brand_id: brand, project_id: project || null, name: f.name, category: category === 'auto' ? guess(f) : category, storage_path: path, mime_type: f.type || null, size_bytes: f.size, notes: notes || null, tags: tagList })
          } catch (e) { await backend!.storage.remove(path).catch(() => {}); throw e }
        }
      }
      toast(mode === 'link' ? 'Link saved' : `${files.length} file${files.length > 1 ? 's' : ''} uploaded`)
      onClose()
    } catch (e) { toast(errorMessage(e), 'error') } finally { setBusy(false); setProgress('') }
  }

  return (
    <Modal open={open} onClose={() => !busy && onClose()} title="Add to library" size="lg"
      footer={<><Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button><Button onClick={submit} loading={busy}>{progress || (mode === 'file' ? 'Upload' : 'Save link')}</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><Segmented id="up-mode" value={mode} onChange={setMode} options={[{ value: 'file', label: 'Upload files' }, { value: 'link', label: 'External link' }]} /></div>
        <BrandSelect value={brand} onChange={(v) => { setBrand(v); setProject('') }} />
        <Field label="Campaign" htmlFor="up-proj">
          <Select id="up-proj" value={project} onChange={(e) => setProject(e.target.value)} disabled={!brand}>
            <option value="">No campaign</option>{projects.filter((p) => p.brand_id === brand).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        </Field>
        {mode === 'file' ? (
          <div className="sm:col-span-2">
            <div
              onDragOver={(e: DragEvent) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
              onDrop={(e: DragEvent) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files) }}
              onClick={() => input.current?.click()} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && input.current?.click()}
              className={cn('flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition', over ? 'border-[var(--brand)] bg-[var(--brand-soft)]' : 'border-line-strong hover:bg-ivory')}
            >
              <UploadCloud className="h-7 w-7 text-subtle" />
              <p className="text-sm font-medium">Drop files here or click to browse</p>
              <p className="text-[12px] text-subtle">Images, videos, PDFs, documents · up to 50 MB each · stored privately in Supabase Storage</p>
              <input ref={input} type="file" multiple className="hidden" onChange={(e) => { add(e.target.files); e.target.value = '' }} />
            </div>
            {files.length > 0 && (
              <ul className="mt-3 flex flex-col gap-1">
                {files.map((f, i) => (
                  <li key={i} className="flex items-center gap-2 rounded-lg bg-ivory px-3 py-1.5 text-[13px]">
                    <File className="h-3.5 w-3.5 text-subtle" /><span className="flex-1 truncate">{f.name}</span><span className="text-subtle">{bytes(f.size)}</span>
                    <button onClick={() => setFiles((x) => x.filter((_, j) => j !== i))} aria-label={`Remove ${f.name}`} className="text-subtle hover:text-ink"><X className="h-3.5 w-3.5" /></button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <>
            <Field label="Link" htmlFor="up-url" required><Input id="up-url" type="url" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder="https://drive.google.com/…" /></Field>
            <Field label="Name" htmlFor="up-name"><Input id="up-name" value={linkName} onChange={(e) => setLinkName(e.target.value)} placeholder="Shown in the library" /></Field>
          </>
        )}
        <Field label="Category" htmlFor="up-cat">
          <Select id="up-cat" value={category} onChange={(e) => setCategory(e.target.value as AssetCategory | 'auto')}>
            <option value="auto">{mode === 'file' ? 'Detect from file type' : 'External link'}</option>
            {ASSET_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </Select>
        </Field>
        <Field label="Tags" htmlFor="up-tags" hint="Comma separated"><Input id="up-tags" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="thumbnail, diwali" /></Field>
        <Field label="Notes" htmlFor="up-notes" className="sm:col-span-2"><Textarea id="up-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
      </div>
    </Modal>
  )
}

function AssetDetail({ asset, onClose }: { asset: Asset | null; onClose: () => void }) {
  const { brandById, canEdit } = useWorkspace()
  const projects = useRows('projects').data ?? []
  const { update, remove } = useMutations('assets')
  const confirm = useConfirm()
  const toast = useToast()
  const url = useFileUrl(asset?.storage_path).data
  const [name, setName] = useState(''); const [notes, setNotes] = useState(''); const [project, setProject] = useState(''); const [category, setCategory] = useState<AssetCategory>('image')
  useEffect(() => { if (asset) { setName(asset.name); setNotes(asset.notes ?? ''); setProject(asset.project_id ?? ''); setCategory(asset.category) } }, [asset])
  if (!asset) return null
  const href = asset.storage_path ? url : safeUrl(asset.external_url)
  const isImg = asset.mime_type?.startsWith('image/'); const isVid = asset.mime_type?.startsWith('video/')
  const dirty = name !== asset.name || notes !== (asset.notes ?? '') || project !== (asset.project_id ?? '') || category !== asset.category

  const del = async () => {
    if (!(await confirm({ title: 'Delete asset?', body: asset.storage_path ? 'The file is permanently removed from storage.' : 'The link is removed from the library.', confirmLabel: 'Delete', danger: true }))) return
    try {
      if (asset.storage_path) await backend!.storage.remove(asset.storage_path)
      await remove.mutateAsync(asset.id); toast('Asset deleted'); onClose()
    } catch (e) { toast(errorMessage(e), 'error') }
  }

  return (
    <Modal open onClose={onClose} title={asset.name} size="lg" description={<span className="flex items-center gap-2 pt-1"><BrandTag brand={brandById(asset.brand_id)} /> {label(ASSET_CATEGORIES, asset.category)} · {asset.size_bytes ? bytes(asset.size_bytes) : 'link'} · added {ago(asset.created_at)}</span>}
      footer={<>
        {canEdit && <Button variant="ghost" className="mr-auto text-danger hover:text-danger" icon={<Trash2 className="h-4 w-4" />} onClick={del}>Delete</Button>}
        {href && <a href={href} target="_blank" rel="noopener noreferrer" download={asset.storage_path ? asset.name : undefined} className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-paper px-4 text-sm font-medium">{asset.storage_path ? <><Download className="h-4 w-4" />Download</> : <><ExternalLink className="h-4 w-4" />Open link</>}</a>}
        {canEdit && <Button disabled={!dirty} loading={update.isPending} onClick={() => update.mutate({ id: asset.id, patch: { name: name.trim() || asset.name, notes: notes || null, project_id: project || null, category } }, { onSuccess: () => toast('Saved') })}>Save</Button>}
      </>}>
      <div className="grid gap-5 md:grid-cols-[1.2fr_1fr]">
        <div className="overflow-hidden rounded-2xl border border-line bg-sand">
          {isImg && url ? <img src={url} alt={asset.name} className="max-h-[420px] w-full object-contain" />
            : isVid && url ? <video src={url} controls className="max-h-[420px] w-full" />
              : <AssetThumb asset={asset} className="aspect-video" />}
        </div>
        <div className="flex flex-col gap-3">
          <Field label="Name" htmlFor="ad-name"><Input id="ad-name" value={name} onChange={(e) => setName(e.target.value)} readOnly={!canEdit} /></Field>
          <Field label="Category" htmlFor="ad-cat"><Select id="ad-cat" value={category} onChange={(e) => setCategory(e.target.value as AssetCategory)} disabled={!canEdit}>{ASSET_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</Select></Field>
          <Field label="Campaign" htmlFor="ad-proj"><Select id="ad-proj" value={project} onChange={(e) => setProject(e.target.value)} disabled={!canEdit}><option value="">No campaign</option>{projects.filter((p) => p.brand_id === asset.brand_id).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>
          <Field label="Notes" htmlFor="ad-notes"><Textarea id="ad-notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} readOnly={!canEdit} /></Field>
          {asset.tags.length > 0 && <p className="flex flex-wrap gap-1">{asset.tags.map((t) => <span key={t} className="rounded-full bg-sand px-2 py-0.5 text-[11.5px] text-subtle">#{t}</span>)}</p>}
          {asset.external_url && <p className="break-all text-[12px] text-subtle">{asset.external_url}</p>}
        </div>
      </div>
    </Modal>
  )
}

export default function Assets() {
  const { brands, activeBrand, brandById, canEdit } = useWorkspace()
  const { data: assets, isLoading } = useScopedRows('assets')
  const projects = useRows('projects').data ?? []
  const [params, setParams] = useSearchParams()
  const [upload, setUpload] = useState(params.get('upload') === '1')
  const [open, setOpen] = useState<Asset | null>(null)
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<AssetCategory | 'all'>('all')
  const [proj, setProj] = useState<string | 'all'>('all')
  useEffect(() => { if (params.get('upload')) setParams({}, { replace: true }) }, [params, setParams])

  const list = useMemo(() => assets.filter((a) =>
    (cat === 'all' || a.category === cat) && (proj === 'all' || a.project_id === proj) &&
    (!q || `${a.name} ${a.notes ?? ''} ${a.tags.join(' ')}`.toLowerCase().includes(q.toLowerCase())),
  ).sort((a, b) => b.created_at.localeCompare(a.created_at)), [assets, cat, proj, q])
  const scopedBrands = activeBrand ? [activeBrand] : brands
  const scopedProjects = projects.filter((p) => !activeBrand || p.brand_id === activeBrand.id)

  return (
    <div>
      <PageHeader eyebrow="Store" title="Asset Library" description="Logos, footage, references and campaign files — organised by brand and campaign."
        actions={canEdit && <Button icon={<Plus className="h-4 w-4" />} onClick={() => setUpload(true)}>Add asset</Button>}>
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput value={q} onChange={setQ} placeholder="Search names, notes, tags" className="min-w-[200px] flex-1 sm:max-w-xs" />
          <FilterSelect label="Category" value={cat} onChange={setCat} options={ASSET_CATEGORIES} />
          {scopedProjects.length > 0 && <FilterSelect label="Campaign" value={proj} onChange={setProj} options={scopedProjects.map((p) => ({ value: p.id, label: p.name }))} />}
        </div>
      </PageHeader>

      <section className="mb-8">
        <p className="eyebrow mb-3">Official logos</p>
        <div className="flex flex-wrap gap-3">
          {scopedBrands.map((b) => b.logo_url && (
            <a key={b.id} href={b.logo_url} download className="card group flex items-center gap-3 p-3 pr-5 transition hover:shadow-[var(--shadow-lift)]">
              <BrandLogo brand={b} size={52} />
              <span><span className="block text-[13.5px] font-semibold">{b.name}</span><span className="flex items-center gap-1 text-[12px] text-subtle group-hover:text-ink"><Download className="h-3 w-3" /> Download original</span></span>
            </a>
          ))}
        </div>
      </section>

      {isLoading ? <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="card aspect-square animate-pulse" />)}</div>
        : list.length === 0 ? (
          <EmptyState icon={<UploadCloud className="h-5 w-5" />} title={assets.length ? 'No assets match.' : 'Nothing uploaded yet.'} body="Upload images, videos and documents, or save links to Drive folders and references."
            action={canEdit && !assets.length && <Button onClick={() => setUpload(true)}>Upload the first file</Button>} />
        ) : (
          <motion.div variants={stagger.container} initial="hidden" animate="show" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {list.map((a) => (
              <motion.button key={a.id} variants={stagger.item} onClick={() => setOpen(a)} whileHover={{ y: -3 }} className="card group overflow-hidden text-left">
                <AssetThumb asset={a} className="aspect-[4/3] transition duration-500 group-hover:scale-[1.04]" />
                <div className="p-3">
                  <p className="truncate text-[13px] font-medium">{a.name}</p>
                  <p className="mt-1 flex items-center justify-between gap-2 text-[11.5px] text-subtle"><span className="truncate">{label(ASSET_CATEGORIES, a.category)}</span><span className="shrink-0">{brandById(a.brand_id)?.short_name}</span></p>
                </div>
              </motion.button>
            ))}
          </motion.div>
        )}
      <UploadModal open={upload} onClose={() => setUpload(false)} />
      <AssetDetail asset={open} onClose={() => setOpen(null)} />
    </div>
  )
}
