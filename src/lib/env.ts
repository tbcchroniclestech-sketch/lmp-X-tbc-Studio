const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim()
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim()

export const env = {
  supabaseUrl: url ?? '',
  supabaseAnonKey: anonKey ?? '',
  siteUrl: ((import.meta.env.VITE_SITE_URL as string | undefined)?.trim() || window.location.origin).replace(/\/$/, ''),
}

/** True only when both public Supabase values are present and look valid. */
export const isSupabaseConfigured =
  !!env.supabaseUrl && /^https:\/\/.+/.test(env.supabaseUrl) && !!env.supabaseAnonKey && !env.supabaseAnonKey.startsWith('your-')

const PREVIEW_KEY = 'lmp-studio:preview'
/** Preview mode = in-memory data for exploring the UI before Supabase is connected. Never persisted. */
export const previewMode = {
  get active() {
    try { return !isSupabaseConfigured && sessionStorage.getItem(PREVIEW_KEY) === '1' } catch { return false }
  },
  enter() { try { sessionStorage.setItem(PREVIEW_KEY, '1') } catch { /* ignore */ } window.location.assign('/') },
  exit() { try { sessionStorage.removeItem(PREVIEW_KEY) } catch { /* ignore */ } window.location.assign('/') },
}
