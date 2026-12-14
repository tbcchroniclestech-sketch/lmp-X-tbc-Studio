import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { backend } from '@/lib/backend'
import type { Brand, ID, Workspace } from '@/lib/types'
import { useAuth } from './auth'

const WS_KEY = 'lmp-studio:workspace'
const BRAND_KEY = 'lmp-studio:brand'

type WorkspaceState = {
  workspaces: Workspace[]
  workspace: Workspace | null
  setWorkspaceId: (id: ID) => void
  loading: boolean
  brands: Brand[]
  brandById: (id: ID | null | undefined) => Brand | undefined
  /** 'all' or a brand id */
  activeBrandId: 'all' | ID
  activeBrand: Brand | null
  setActiveBrandId: (id: 'all' | ID) => void
  canEdit: boolean
  isAdmin: boolean
  refresh: () => Promise<void>
}

const Ctx = createContext<WorkspaceState | null>(null)
export const useWorkspace = () => {
  const v = useContext(Ctx)
  if (!v) throw new Error('useWorkspace outside provider')
  return v
}

const read = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const write = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* ignore */ } }

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const qc = useQueryClient()
  const [wsId, setWsId] = useState<ID | null>(() => read(WS_KEY))
  const [activeBrandId, setActive] = useState<'all' | ID>(() => read(BRAND_KEY) ?? 'all')

  const wsQuery = useQuery({
    queryKey: ['workspaces', user?.id],
    queryFn: () => backend!.listWorkspaces(),
    enabled: !!user && !!backend,
  })
  const workspaces = useMemo(() => wsQuery.data ?? [], [wsQuery.data])
  const workspace = workspaces.find((w) => w.id === wsId) ?? workspaces[0] ?? null

  const brandsQuery = useQuery({
    queryKey: ['brands', workspace?.id],
    queryFn: () => backend!.list('brands', workspace!.id),
    enabled: !!workspace,
  })
  const brands = useMemo(
    () => [...(brandsQuery.data ?? [])].sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name)),
    [brandsQuery.data],
  )
  const activeBrand = activeBrandId === 'all' ? null : brands.find((b) => b.id === activeBrandId) ?? null

  // fall back to "All brands" if the stored brand no longer exists
  useEffect(() => {
    if (activeBrandId !== 'all' && brandsQuery.isSuccess && !activeBrand) setActive('all')
  }, [activeBrandId, activeBrand, brandsQuery.isSuccess])

  // brand context recolours accents across the app
  useEffect(() => {
    const root = document.documentElement
    const t = activeBrand?.tokens
    root.style.setProperty('--brand', t?.primary ?? '#C77F72')
    root.style.setProperty('--brand-ink', t?.ink ?? '#25282D')
    root.style.setProperty('--brand-soft', t?.soft ?? '#F4E6E2')
  }, [activeBrand])

  const setWorkspaceId = useCallback((id: ID) => { setWsId(id); write(WS_KEY, id) }, [])
  const setActiveBrandId = useCallback((id: 'all' | ID) => { setActive(id); write(BRAND_KEY, id) }, [])
  const brandById = useCallback((id: ID | null | undefined) => brands.find((b) => b.id === id), [brands])
  const refresh = useCallback(async () => { await qc.invalidateQueries() }, [qc])

  const value: WorkspaceState = {
    workspaces, workspace, setWorkspaceId,
    loading: wsQuery.isLoading || (!!workspace && brandsQuery.isLoading),
    brands, brandById, activeBrandId: activeBrand ? activeBrand.id : 'all', activeBrand, setActiveBrandId,
    canEdit: !!workspace && workspace.role !== 'viewer',
    isAdmin: !!workspace && (workspace.role === 'owner' || workspace.role === 'admin'),
    refresh,
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
