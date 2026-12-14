import { useQuery } from '@tanstack/react-query'
import { backend } from '@/lib/backend'
import type { Brand, Project } from '@/lib/types'
import { cn } from '@/lib/utils'

/** Signed URL for a private storage object (cached for 50 minutes). */
export function useFileUrl(path: string | null | undefined) {
  return useQuery({
    queryKey: ['file-url', path],
    queryFn: () => backend!.storage.url(path!),
    enabled: !!path,
    staleTime: 50 * 60 * 1000,
  })
}

export function ProjectCover({ project, brand, className }: { project: Project; brand?: Brand; className?: string }) {
  const url = useFileUrl(project.cover_path).data
  const t = brand?.tokens
  return (
    <div className={cn('relative overflow-hidden', t?.texture === 'grain' && 'grain', className)} style={{ background: t?.paper ?? '#EFEAE3' }}>
      {url ? (
        <img src={url} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
      ) : (
        <>
          <div className="absolute -right-6 -top-10 h-36 w-36 rounded-full opacity-90" style={{ background: t?.primary }} />
          <div className="absolute -bottom-12 left-6 h-28 w-28 rounded-[28px] rotate-12 opacity-90" style={{ background: t?.secondary }} />
          <p className="absolute bottom-3 right-4 font-display text-[40px] leading-none opacity-15" style={{ color: t?.ink }}>{brand?.short_name}</p>
        </>
      )}
    </div>
  )
}
