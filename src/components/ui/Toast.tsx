import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, CheckCircle2, Info } from 'lucide-react'

type Tone = 'success' | 'error' | 'info'
type Toast = { id: number; tone: Tone; message: string }
const Ctx = createContext<(message: string, tone?: Tone) => void>(() => {})
export const useToast = () => useContext(Ctx)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([])
  const push = useCallback((message: string, tone: Tone = 'success') => {
    const id = Date.now() + Math.random()
    setItems((s) => [...s.slice(-3), { id, tone, message }])
    setTimeout(() => setItems((s) => s.filter((t) => t.id !== id)), tone === 'error' ? 6500 : 3200)
  }, [])
  const icon = { success: <CheckCircle2 className="h-4 w-4 text-ok" />, error: <AlertCircle className="h-4 w-4 text-danger" />, info: <Info className="h-4 w-4 text-navy" /> }
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:items-end sm:pr-6" aria-live="polite">
        <AnimatePresence>
          {items.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              className="pointer-events-auto flex max-w-sm items-start gap-2.5 rounded-2xl border border-line bg-paper px-4 py-3 text-sm text-ink shadow-[var(--shadow-lift)]"
              role={t.tone === 'error' ? 'alert' : 'status'}
            >
              <span className="mt-0.5">{icon[t.tone]}</span>
              <span>{t.message}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  )
}
