import { Loader2 } from 'lucide-react'

export function FullScreenLoader({ label = 'Loading your studio…' }: { label?: string }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-ivory" role="status">
      <div className="flex flex-col items-center gap-3 text-subtle">
        <Loader2 className="h-6 w-6 animate-spin text-terracotta" />
        <span className="text-sm">{label}</span>
      </div>
    </div>
  )
}
