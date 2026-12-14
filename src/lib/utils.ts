import { clsx, type ClassValue } from 'clsx'
import { format, formatDistanceToNowStrict, isToday, isTomorrow, isYesterday, parseISO } from 'date-fns'

export const cn = (...v: ClassValue[]) => clsx(v)

export const uid = () =>
  (crypto as Crypto & { randomUUID?: () => string }).randomUUID?.() ??
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  })

/** yyyy-MM-dd in local time */
export const isoDay = (d: Date = new Date()) => format(d, 'yyyy-MM-dd')
export const parseDay = (s: string) => parseISO(s)

export const prettyDay = (s: string | null | undefined, withYear = false) => {
  if (!s) return 'No date'
  const d = parseISO(s)
  if (isToday(d)) return 'Today'
  if (isTomorrow(d)) return 'Tomorrow'
  if (isYesterday(d)) return 'Yesterday'
  return format(d, withYear ? 'd MMM yyyy' : 'EEE, d MMM')
}
export const prettyTime = (t: string | null | undefined) => {
  if (!t) return ''
  const [h, m] = t.split(':').map(Number)
  const d = new Date(); d.setHours(h, m)
  return format(d, 'h:mm a')
}
export const ago = (s: string) => formatDistanceToNowStrict(parseISO(s), { addSuffix: true })

export const bytes = (n: number | null | undefined) => {
  if (!n && n !== 0) return '—'
  const u = ['B', 'KB', 'MB', 'GB']
  let i = 0; let v = n
  while (v >= 1024 && i < u.length - 1) { v /= 1024; i++ }
  return `${v.toFixed(v < 10 && i > 0 ? 1 : 0)} ${u[i]}`
}

export const initials = (s: string | null | undefined) =>
  (s ?? '?').split(/\s+|@/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('')

export const safeUrl = (u: string | null | undefined) => {
  if (!u) return null
  try {
    const url = new URL(u.startsWith('http') ? u : `https://${u}`)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : null
  } catch { return null }
}

export const hostname = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, '') } catch { return u } }

export const errorMessage = (e: unknown) =>
  e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : 'Something went wrong'

export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)

export const pluralize = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
