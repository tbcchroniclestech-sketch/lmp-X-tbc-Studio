import { motion } from 'framer-motion'
import { Database, Eye, KeyRound, Rocket } from 'lucide-react'
import { previewMode } from '@/lib/env'

const steps = [
  { icon: Database, title: 'Create a Supabase project', body: 'supabase.com → New project. Free tier is enough to start.' },
  { icon: Rocket, title: 'Run the migration', body: 'SQL Editor → paste supabase/migrations/20261214000000_init.sql → Run. It creates every table, Row Level Security policy and the private “assets” storage bucket.' },
  { icon: KeyRound, title: 'Add two environment variables', body: 'In Vercel → Project → Settings → Environment Variables add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (Project Settings → API in Supabase), then redeploy.' },
]

/** Shown when the build has no Supabase credentials. Honest: nothing is connected yet. */
export default function Setup() {
  return (
    <div className="min-h-dvh bg-ivory px-5 py-12 sm:px-10">
      <div className="mx-auto max-w-3xl">
        <div className="mb-10 flex items-center gap-2.5">
          <img src="/favicon.svg" alt="" className="h-9 w-9" />
          <span className="font-display text-2xl">LMP Social Studio</span>
        </div>
        <p className="eyebrow mb-3">Setup required</p>
        <h1 className="font-display text-[52px] leading-[1] text-ink sm:text-[64px]">Connect the database<br /><span className="italic text-terracotta-deep">to open the studio.</span></h1>
        <p className="mt-4 max-w-xl text-[15px] text-subtle">
          This deployment has no Supabase credentials yet, so there is nowhere to store accounts, content or files.
          Nothing is pretending to be connected. Three steps:
        </p>
        <ol className="mt-10 grid gap-4">
          {steps.map((s, i) => (
            <motion.li key={s.title} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.08 }} className="card flex gap-4 p-5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-terracotta-soft text-terracotta-deep"><s.icon className="h-5 w-5" /></span>
              <div>
                <p className="text-[15px] font-semibold text-ink">{i + 1}. {s.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-subtle">{s.body}</p>
              </div>
            </motion.li>
          ))}
        </ol>
        <p className="mt-6 text-sm text-subtle">Full instructions: <code className="rounded bg-sand px-1.5 py-0.5 text-[12.5px]">DEPLOYMENT_GUIDE.md</code> in the repository.</p>

        <div className="mt-12 rounded-[var(--radius-card)] border border-dashed border-line-strong p-6">
          <p className="flex items-center gap-2 text-[15px] font-semibold text-ink"><Eye className="h-4 w-4" /> Want to look around first?</p>
          <p className="mt-1 text-sm text-subtle">Preview mode runs the whole interface with the brand research loaded, but keeps data only in this browser tab. Nothing is saved and a refresh clears it.</p>
          <button onClick={() => previewMode.enter()} className="mt-4 inline-flex h-10 items-center rounded-xl bg-ink px-4 text-sm font-medium text-white">Explore in preview mode</button>
        </div>
      </div>
    </div>
  )
}
