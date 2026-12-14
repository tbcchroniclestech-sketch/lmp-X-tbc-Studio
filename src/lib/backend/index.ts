import { isSupabaseConfigured, previewMode } from '../env'
import { createMemoryBackend } from './memory'
import { createSupabaseBackend } from './supabase'
import type { Backend } from './types'

export type { Backend }

/** null → no backend available: the app shows the setup screen. */
export const backend: Backend | null = isSupabaseConfigured
  ? createSupabaseBackend()
  : previewMode.active
    ? createMemoryBackend()
    : null
