import { forwardRef, useEffect, useImperativeHandle, useRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

const base =
  'w-full rounded-xl border border-line bg-paper px-3.5 text-sm text-ink placeholder:text-muted/80 ' +
  'transition-[border,box-shadow] duration-150 outline-none ' +
  'hover:border-line-strong focus:border-navy/60 focus:ring-4 focus:ring-navy/10 disabled:bg-sand/50 disabled:text-subtle'

export function Field({ label, hint, error, children, className, htmlFor, required }: {
  label?: string; hint?: ReactNode; error?: string | null; children: ReactNode; className?: string; htmlFor?: string; required?: boolean
}) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={htmlFor} className="text-[13px] font-medium text-ink">
          {label}{required && <span className="text-terracotta-deep"> *</span>}
        </label>
      )}
      {children}
      {error ? <p className="text-xs text-danger" role="alert">{error}</p> : hint ? <p className="text-xs text-subtle">{hint}</p> : null}
    </div>
  )
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...p }, ref) {
  return <input ref={ref} className={cn(base, 'h-10', className)} {...p} />
})

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { autoGrow?: boolean }>(
  function Textarea({ className, autoGrow = true, onInput, ...p }, ref) {
    const inner = useRef<HTMLTextAreaElement>(null)
    useImperativeHandle(ref, () => inner.current!)
    const grow = () => {
      const el = inner.current
      if (!el || !autoGrow) return
      el.style.height = 'auto'
      el.style.height = `${Math.min(el.scrollHeight + 2, 640)}px`
    }
    useEffect(grow, [p.value, autoGrow])
    return (
      <textarea
        ref={inner}
        rows={p.rows ?? 3}
        onInput={(e) => { grow(); onInput?.(e) }}
        className={cn(base, 'py-2.5 leading-relaxed resize-y min-h-[44px]', className)}
        {...p}
      />
    )
  },
)

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select({ className, children, ...p }, ref) {
  return (
    <div className="relative">
      <select ref={ref} className={cn(base, 'h-10 appearance-none pr-9 cursor-pointer', className)} {...p}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" aria-hidden />
    </div>
  )
})

export function Checkbox({ checked, onChange, label, className, tone = 'var(--brand)' }: {
  checked: boolean; onChange: (v: boolean) => void; label: string; className?: string; tone?: string
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={(e) => { e.stopPropagation(); onChange(!checked) }}
      className={cn(
        'grid h-5 w-5 shrink-0 place-items-center rounded-md border transition-all duration-200',
        checked ? 'border-transparent scale-100' : 'border-line-strong bg-paper hover:border-subtle',
        className,
      )}
      style={checked ? { background: tone } : undefined}
    >
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden>
        <path
          d="M3.5 8.5l3 3 6-7"
          fill="none"
          stroke="white"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ strokeDasharray: 16, strokeDashoffset: checked ? 0 : 16, transition: 'stroke-dashoffset 220ms ease-out' }}
        />
      </svg>
    </button>
  )
}
