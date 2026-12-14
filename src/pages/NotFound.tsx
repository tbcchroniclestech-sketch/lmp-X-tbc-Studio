import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'

export default function NotFound() {
  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden bg-ivory px-6">
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full bg-terracotta-soft"
        animate={{ scale: [1, 1.06, 1] }} transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
      />
      <div className="relative max-w-lg text-center">
        <p className="eyebrow mb-4">Error 404</p>
        <h1 className="font-display text-[88px] leading-none text-ink sm:text-[120px]">Off-calendar.</h1>
        <p className="mx-auto mt-4 max-w-sm text-[15px] text-subtle">This page isn’t scheduled anywhere. It may have been moved, deleted, or never published.</p>
        <div className="mt-8 flex justify-center gap-2">
          <Link to="/" className="inline-flex h-11 items-center rounded-xl bg-ink px-5 text-sm font-medium text-white">Back to Overview</Link>
          <Link to="/calendar" className="inline-flex h-11 items-center rounded-xl border border-line bg-paper px-5 text-sm font-medium text-ink">Open Calendar</Link>
        </div>
      </div>
    </div>
  )
}
