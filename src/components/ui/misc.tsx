import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion'
import { MoreHorizontal } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from './Button'

export function Badge({ children, className, dot }: { children: ReactNode; className?: string; dot?: string }) {
  return (
    <span className={cn('inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-medium whitespace-nowrap', className ?? 'bg-sand text-subtle')}>
      {dot && <span className="h-1.5 w-1.5 rounded-full" style={{ background: dot }} />}
      {children}
    </span>
  )
}

export function EmptyState({ icon, title, body, action, className }: {
  icon?: ReactNode; title: string; body?: ReactNode; action?: ReactNode; className?: string
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center rounded-[var(--radius-card)] border border-dashed border-line-strong bg-paper/60 px-6 py-12 text-center', className)}>
      {icon && <div className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-sand text-subtle">{icon}</div>}
      <p className="font-display text-2xl text-ink">{title}</p>
      {body && <p className="mt-1.5 max-w-sm text-sm text-subtle">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-xl bg-sand', className)} />
}

export function Progress({ value, color = 'var(--brand)', className, label }: { value: number; color?: string; className?: string; label?: string }) {
  const v = Math.max(0, Math.min(100, Math.round(value)))
  return (
    <div className={cn('h-1.5 w-full overflow-hidden rounded-full bg-sand', className)} role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <motion.div className="h-full rounded-full" style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${v}%` }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} />
    </div>
  )
}

/** Count-up number that animates once on first view. */
export function CountUp({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const reduce = useReducedMotion()
  const [n, setN] = useState(reduce ? value : 0)
  useEffect(() => {
    if (!inView || reduce) { setN(value); return }
    let raf = 0; const start = performance.now(); const from = 0
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 700)
      setN(Math.round(from + (value - from) * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [inView, value, reduce])
  return <span ref={ref} className={cn('tabular', className)}>{n.toLocaleString('en-IN')}</span>
}

/** Staggered reveal for lists/grids. */
export const stagger = {
  container: { hidden: {}, show: { transition: { staggerChildren: 0.045, delayChildren: 0.04 } } },
  item: {
    hidden: { opacity: 0, y: 14 },
    show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const } },
  },
}

export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}

export function Segmented<T extends string>({ value, onChange, options, className, id = 'seg' }: {
  value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode; count?: number }[]; className?: string; id?: string
}) {
  return (
    <div role="tablist" className={cn('inline-flex w-fit max-w-full items-center gap-0.5 overflow-x-auto rounded-xl border border-line bg-paper p-1 scrollbar-thin', className)}>
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={cn('relative h-8 shrink-0 whitespace-nowrap rounded-lg px-3 text-[13px] font-medium transition-colors', active ? 'text-ink' : 'text-subtle hover:text-ink')}
          >
            {active && <motion.span layoutId={`${id}-pill`} className="absolute inset-0 rounded-lg bg-sand" transition={{ type: 'spring', damping: 30, stiffness: 400 }} />}
            <span className="relative inline-flex items-center gap-1.5">
              {o.label}
              {o.count !== undefined && <span className="tabular text-[11px] text-subtle">{o.count}</span>}
            </span>
          </button>
        )
      })}
    </div>
  )
}

export function Menu({ items, label = 'More actions', align = 'right' }: {
  items: ({ label: string; icon?: ReactNode; onClick: () => void; danger?: boolean } | null)[]
  label?: string
  align?: 'left' | 'right'
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [open])
  return (
    <div className="relative" ref={ref} onClick={(e) => e.stopPropagation()}>
      <Button variant="ghost" size="icon-sm" aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <MoreHorizontal className="h-4 w-4" />
      </Button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.14 }}
            className={cn('absolute z-30 mt-1 min-w-[180px] origin-top rounded-xl border border-line bg-paper p-1 shadow-[var(--shadow-lift)]', align === 'right' ? 'right-0' : 'left-0')}
          >
            {items.filter(Boolean).map((it) => (
              <button
                key={it!.label}
                role="menuitem"
                onClick={() => { setOpen(false); it!.onClick() }}
                className={cn('flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] hover:bg-sand', it!.danger ? 'text-danger' : 'text-ink')}
              >
                {it!.icon}{it!.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function PageHeader({ eyebrow, title, description, actions, children }: {
  eyebrow?: ReactNode; title: string; description?: ReactNode; actions?: ReactNode; children?: ReactNode
}) {
  const words = title.split(' ')
  return (
    <header className="mb-7 flex flex-col gap-5 md:mb-9">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
          <h1 className="font-display text-[40px] leading-[1.02] text-ink sm:text-[52px]" aria-label={title}>
            {words.map((w, i) => (
              <span key={i} className="inline-block overflow-hidden pb-1 align-bottom" aria-hidden>
                <motion.span
                  className="inline-block"
                  initial={{ y: '105%' }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.6, delay: 0.04 * i, ease: [0.22, 1, 0.36, 1] }}
                >
                  {w}{i < words.length - 1 ? ' ' : ''}
                </motion.span>
              </span>
            ))}
          </h1>
          {description && (
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="mt-2 max-w-2xl text-[15px] text-subtle">
              {description}
            </motion.p>
          )}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </header>
  )
}

export function SearchInput({ value, onChange, placeholder = 'Search…', className }: {
  value: string; onChange: (v: string) => void; placeholder?: string; className?: string
}) {
  return (
    <div className={cn('relative', className)}>
      <svg className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
      </svg>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-10 w-full rounded-xl border border-line bg-paper pl-9 pr-3 text-sm outline-none transition hover:border-line-strong focus:border-navy/60 focus:ring-4 focus:ring-navy/10"
      />
    </div>
  )
}

export function FilterSelect<T extends string>({ value, onChange, options, label }: {
  value: T | 'all'; onChange: (v: T | 'all') => void; options: { value: T; label: string }[]; label: string
}) {
  return (
    <label className="relative inline-flex">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T | 'all')}
        className={cn(
          'h-10 cursor-pointer appearance-none rounded-xl border bg-paper pl-3 pr-8 text-[13px] font-medium outline-none transition hover:border-line-strong focus:ring-4 focus:ring-navy/10',
          value === 'all' ? 'border-line text-subtle' : 'border-ink/30 text-ink',
        )}
      >
        <option value="all">{label}: All</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <svg className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-subtle" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden><path d="m6 9 6 6 6-6" /></svg>
    </label>
  )
}
