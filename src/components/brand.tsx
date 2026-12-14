import type { Brand } from '@/lib/types'
import { cn } from '@/lib/utils'

export function BrandLogo({ brand, size = 32, className }: { brand: Brand | null | undefined; size?: number; className?: string }) {
  if (!brand) {
    return (
      <span
        className={cn('relative inline-grid shrink-0 place-items-center rounded-[10px] bg-ink text-white', className)}
        style={{ width: size, height: size }}
        aria-hidden
      >
        <svg viewBox="0 0 24 24" className="h-[55%] w-[55%]" fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="3" y="3" width="8" height="8" rx="2" /><rect x="13" y="3" width="8" height="8" rx="4" />
          <rect x="3" y="13" width="8" height="8" rx="4" /><rect x="13" y="13" width="8" height="8" rx="2" />
        </svg>
      </span>
    )
  }
  return (
    <span
      className={cn('inline-grid shrink-0 place-items-center overflow-hidden rounded-[10px] border border-black/5', brand.tokens.texture === 'grain' && 'grain', className)}
      style={{ width: size, height: size, background: brand.tokens.paper }}
    >
      {brand.logo_url
        ? <img src={brand.logo_url} alt="" className="h-full w-full object-contain p-[8%]" loading="lazy" />
        : <span className="text-[11px] font-bold" style={{ color: brand.tokens.ink }}>{brand.short_name}</span>}
    </span>
  )
}

/** Small coloured tag that identifies a record's brand (colour + text, never colour alone). */
export function BrandTag({ brand, className }: { brand: Brand | null | undefined; className?: string }) {
  if (!brand) return null
  return (
    <span
      className={cn('inline-flex h-6 items-center gap-1.5 rounded-full border px-2 text-[11.5px] font-semibold', className)}
      style={{ borderColor: `${brand.tokens.primary}55`, background: brand.tokens.soft, color: brand.tokens.ink }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: brand.tokens.primary }} />
      {brand.short_name}
    </span>
  )
}
