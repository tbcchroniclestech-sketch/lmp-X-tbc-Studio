import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowUpRight, Globe, Camera, MonitorPlay } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useWorkspace } from '@/state/workspace'
import { useRows } from '@/state/data'
import { PageHeader, stagger } from '@/components/ui/misc'
import { BrandLogo } from '@/components/brand'

export default function Brands() {
  const { brands } = useWorkspace()
  const profiles = useRows('brand_profiles').data ?? []
  const research = useRows('brand_research').data ?? []
  const content = useRows('content_items').data ?? []
  const projects = useRows('projects').data ?? []

  return (
    <div>
      <PageHeader eyebrow="Brand intelligence" title="Brands" description="Each brand keeps its own identity, voice and research. Open one to see its full profile." />
      <motion.div variants={stagger.container} initial="hidden" animate="show" className="grid gap-5 lg:grid-cols-2">
        {brands.map((b) => {
          const p = profiles.find((x) => x.brand_id === b.id)
          const t = b.tokens
          const r = research.filter((x) => x.brand_id === b.id)
          return (
            <motion.div key={b.id} variants={stagger.item} whileHover={{ y: -4 }} transition={{ type: 'spring', damping: 22, stiffness: 280 }}>
              <Link to={`/brands/${b.slug}`} className={cn('group relative block overflow-hidden rounded-[28px] border border-black/5 p-7 shadow-[var(--shadow-soft)] transition-shadow hover:shadow-[var(--shadow-lift)] sm:p-9', t.texture === 'grain' && 'grain')} style={{ background: t.paper, color: t.ink }}>
                <div aria-hidden className="absolute -right-16 -top-16 h-56 w-56 rounded-full opacity-90 transition-transform duration-700 group-hover:scale-110" style={{ background: t.primary }} />
                <div aria-hidden className="absolute -right-4 top-24 hidden h-20 w-20 rounded-[22px] rotate-12 sm:block transition-transform duration-700 group-hover:rotate-45" style={{ background: t.secondary }} />
                <div className="relative">
                  <BrandLogo brand={b} size={84} className="mb-8 rounded-2xl bg-white shadow-sm" />
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] opacity-70">{p?.overview.industry?.split('(')[0].split('/')[0].trim()}</p>
                  <h2 className="mt-1 font-display text-[44px] leading-[1] sm:text-[56px]">{b.name}</h2>
                  <p className="mt-3 max-w-md text-[15px] italic opacity-80">“{b.tagline}”</p>
                  <div className="mt-8 grid grid-cols-3 gap-4 border-t border-black/10 pt-5">
                    {[['Research notes', r.length], ['Campaigns', projects.filter((x) => x.brand_id === b.id).length], ['Content items', content.filter((x) => x.brand_id === b.id).length]].map(([k, v]) => (
                      <div key={k as string}><p className="font-display text-[34px] leading-none tabular">{v}</p><p className="mt-1 text-[11.5px] opacity-70">{k}</p></div>
                    ))}
                  </div>
                  <div className="mt-6 flex items-center gap-3 text-[12.5px] opacity-80">
                    {b.instagram_url && <span className="inline-flex items-center gap-1"><Camera className="h-3.5 w-3.5" />Instagram</span>}
                    {b.youtube_url && <span className="inline-flex items-center gap-1"><MonitorPlay className="h-3.5 w-3.5" />YouTube</span>}
                    {b.website_url && <span className="inline-flex items-center gap-1"><Globe className="h-3.5 w-3.5" />Website</span>}
                    <span className="ml-auto inline-flex items-center gap-1 font-semibold">Open profile <ArrowUpRight className="h-4 w-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></span>
                  </div>
                </div>
              </Link>
            </motion.div>
          )
        })}
      </motion.div>
    </div>
  )
}
