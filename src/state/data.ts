import { useMemo } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { backend } from '@/lib/backend'
import type { ID, Insert, Patch, TableMap, TableName } from '@/lib/types'
import { errorMessage } from '@/lib/utils'
import { useToast } from '@/components/ui/Toast'
import { useWorkspace } from './workspace'

/** All rows of a table in the current workspace. */
export function useRows<K extends TableName>(table: K) {
  const { workspace } = useWorkspace()
  return useQuery({
    queryKey: [table, workspace?.id],
    queryFn: () => backend!.list(table, workspace!.id),
    enabled: !!workspace && !!backend,
  })
}

/** Rows filtered to the brand chosen in the brand switcher ("All brands" = everything). */
export function useScopedRows<K extends Exclude<TableName, 'activity_logs'>>(table: K) {
  const q = useRows(table)
  const { activeBrandId } = useWorkspace()
  const data = useMemo(() => {
    const rows = (q.data ?? []) as (TableMap[K] & { brand_id: ID })[]
    return activeBrandId === 'all' ? rows : rows.filter((r) => r.brand_id === activeBrandId)
  }, [q.data, activeBrandId])
  return { ...q, data, all: (q.data ?? []) as TableMap[K][] }
}

export function useMutations<K extends TableName>(table: K) {
  const qc = useQueryClient()
  const toast = useToast()
  const { workspace } = useWorkspace()
  const key = [table, workspace?.id]
  const settle = () => {
    qc.invalidateQueries({ queryKey: key })
    qc.invalidateQueries({ queryKey: ['activity_logs', workspace?.id] })
  }
  const onError = (e: unknown) => toast(errorMessage(e), 'error')

  const create = useMutation({
    mutationFn: (row: Omit<Insert<K>, 'workspace_id'>) => backend!.insert(table, { ...row, workspace_id: workspace!.id } as Insert<K>),
    onSuccess: (row) => qc.setQueryData<TableMap[K][]>(key, (old) => [...(old ?? []), row]),
    onError, onSettled: settle,
  })

  const update = useMutation({
    mutationFn: ({ id, patch }: { id: ID; patch: Patch<K> }) => backend!.update(table, id, patch),
    // optimistic: calendar drag & task checkboxes feel instant
    onMutate: async ({ id, patch }) => {
      await qc.cancelQueries({ queryKey: key })
      const prev = qc.getQueryData<TableMap[K][]>(key)
      qc.setQueryData<TableMap[K][]>(key, (old) => (old ?? []).map((r) => ((r as { id: ID }).id === id ? { ...r, ...patch } : r)))
      return { prev }
    },
    onError: (e, _v, ctx) => { if (ctx?.prev) qc.setQueryData(key, ctx.prev); onError(e) },
    onSettled: settle,
  })

  const remove = useMutation({
    mutationFn: (id: ID) => backend!.remove(table, id),
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: key })
      const prev = qc.getQueryData<TableMap[K][]>(key)
      qc.setQueryData<TableMap[K][]>(key, (old) => (old ?? []).filter((r) => (r as { id: ID }).id !== id))
      return { prev }
    },
    onError: (e, _v, ctx) => { if (ctx?.prev) qc.setQueryData(key, ctx.prev); onError(e) },
    onSettled: () => { settle(); qc.invalidateQueries({ queryKey: [table === 'projects' ? 'content_items' : 'tasks', workspace?.id] }) },
  })

  return { create, update, remove }
}

/** Campaign progress: manual override, else share of done tasks + published content. */
export function projectProgress(
  projectId: ID,
  override: number | null,
  tasks: { project_id: ID | null; completed: boolean }[],
  content: { project_id: ID | null; status: string }[],
) {
  const t = tasks.filter((x) => x.project_id === projectId)
  const c = content.filter((x) => x.project_id === projectId)
  const total = t.length + c.length
  const done = t.filter((x) => x.completed).length + c.filter((x) => x.status === 'published').length
  return {
    value: override ?? (total ? (done / total) * 100 : 0),
    done, total, tasks: t.length, tasksDone: t.filter((x) => x.completed).length,
    content: c.length, published: c.filter((x) => x.status === 'published').length,
    manual: override !== null && override !== undefined,
  }
}
