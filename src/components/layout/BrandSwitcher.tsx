import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronsUpDown } from 'lucide-react'
import { useWorkspace } from '@/state/workspace'
import { BrandLogo } from '@/components/brand'
import { cn } from '@/lib/utils'

export function BrandSwitcher({ compact = false }: { compact?: boolean }) {
  const { brands, activeBrand, activeBrandId, setActiveBrandId } = useWorkspace()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [open])

  const options = [{ id: 'all' as const, name: 'All Brands', sub: `${brands.length} brands combined`, brand: null }, ...brands.map((b) => ({ id: b.id, name: b.name, sub: b.tagline ?? '', brand: b }))]

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Switch brand"
        className={cn(
          'group flex w-full items-center gap-3 rounded-2xl border border-line bg-paper text-left transition hover:border-line-strong hover:shadow-[var(--shadow-soft)]',
          compact ? 'h-10 px-2' : 'p-2.5',
        )}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={activeBrandId} initial={{ scale: 0.6, opacity: 0, rotate: -12 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} exit={{ scale: 0.6, opacity: 0 }} transition={{ type: 'spring', damping: 18, stiffness: 320 }}>
            {activeBrand ? <BrandLogo brand={activeBrand} size={compact ? 28 : 36} /> : (
              <span className="relative inline-flex" style={{ width: compact ? 34 : 44, height: compact ? 28 : 36 }}>
                {brands.slice(0, 2).map((b, i) => (
                  <BrandLogo key={b.id} brand={b} size={compact ? 26 : 32} className={cn('absolute ring-2 ring-paper', i === 0 ? 'left-0 top-0' : 'right-0 bottom-0')} />
                ))}
              </span>
            )}
          </motion.span>
        </AnimatePresence>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13.5px] font-semibold text-ink">{activeBrand?.name ?? 'All Brands'}</span>
          {!compact && <span className="block truncate text-[11.5px] text-subtle">{activeBrand ? 'Brand workspace' : 'Combined view'}</span>}
        </span>
        <ChevronsUpDown className="h-4 w-4 shrink-0 text-subtle transition group-hover:text-ink" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            aria-label="Brands"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="absolute left-0 right-0 z-40 mt-2 min-w-[260px] origin-top rounded-2xl border border-line bg-paper p-1.5 shadow-[var(--shadow-lift)]"
          >
            {options.map((o) => {
              const active = o.id === activeBrandId
              return (
                <li key={o.id}>
                  <button
                    role="option"
                    aria-selected={active}
                    onClick={() => { setActiveBrandId(o.id); setOpen(false) }}
                    className="relative flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left"
                  >
                    {active && <motion.span layoutId="brand-opt" className="absolute inset-0 rounded-xl bg-sand" transition={{ type: 'spring', damping: 30, stiffness: 400 }} />}
                    <span className="relative"><BrandLogo brand={o.brand} size={32} /></span>
                    <span className="relative min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-semibold text-ink">{o.name}</span>
                      <span className="block truncate text-[11.5px] text-subtle">{o.sub}</span>
                    </span>
                    {active && <Check className="relative h-4 w-4 text-ink" />}
                  </button>
                </li>
              )
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}
