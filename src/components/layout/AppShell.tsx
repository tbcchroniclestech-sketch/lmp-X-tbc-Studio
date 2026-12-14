import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  BarChart3, CalendarDays, CheckSquare, FolderKanban, Images, Layers, LayoutDashboard, Lightbulb, LogOut, Menu as MenuIcon,
  PenTool, Settings, X,
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { backend } from '@/lib/backend'
import { previewMode } from '@/lib/env'
import { cn, initials } from '@/lib/utils'
import { useAuth } from '@/state/auth'
import { useWorkspace } from '@/state/workspace'
import { BrandSwitcher } from './BrandSwitcher'

export const NAV = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/brands', label: 'Brands', icon: Layers },
  { to: '/calendar', label: 'Content Calendar', icon: CalendarDays },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/tasks', label: 'Tasks', icon: CheckSquare },
  { to: '/studio', label: 'Content Studio', icon: PenTool },
  { to: '/ideas', label: 'Idea Bank', icon: Lightbulb },
  { to: '/assets', label: 'Asset Library', icon: Images },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
]

function Wordmark() {
  return (
    <div className="flex items-center gap-2.5 px-1">
      <img src="/favicon.svg" alt="" className="h-8 w-8" />
      <div className="leading-none">
        <p className="font-display text-[21px] text-ink">Social Studio</p>
        <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-terracotta-deep">by LMP</p>
      </div>
    </div>
  )
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Main" className="flex flex-col gap-0.5">
      {NAV.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) => cn(
            'group relative flex h-10 items-center gap-3 rounded-xl px-3 text-[14px] font-medium transition-colors',
            isActive ? 'text-ink' : 'text-subtle hover:text-ink',
          )}
        >
          {({ isActive }) => (
            <>
              {isActive && (
                <motion.span layoutId="nav-active" className="absolute inset-0 rounded-xl border border-line bg-paper shadow-[var(--shadow-soft)]" transition={{ type: 'spring', damping: 32, stiffness: 420 }} />
              )}
              <Icon className={cn('relative h-[18px] w-[18px] transition-transform duration-200 group-hover:scale-110', isActive && 'text-[var(--brand)]')} strokeWidth={1.9} />
              <span className="relative">{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}

function UserFooter() {
  const { user } = useAuth()
  const { workspace } = useWorkspace()
  const profile = useQuery({ queryKey: ['profile', user?.id], queryFn: () => backend!.getProfile(), enabled: !!user })
  const name = profile.data?.full_name || user?.email || ''
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-paper/70 p-2.5">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-navy text-[12px] font-semibold text-white">{initials(name)}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-semibold text-ink">{name}</p>
        <p className="truncate text-[11.5px] capitalize text-subtle">{workspace?.name} · {workspace?.role}</p>
      </div>
      <button
        onClick={() => backend?.auth.signOut()}
        className="grid h-8 w-8 place-items-center rounded-lg text-subtle transition hover:bg-sand hover:text-ink"
        aria-label="Log out"
        title="Log out"
      >
        <LogOut className="h-4 w-4" />
      </button>
    </div>
  )
}

export function PreviewBanner() {
  if (backend?.kind !== 'memory') return null
  return (
    <div className="relative z-40 flex items-center justify-center gap-x-3 bg-ink px-4 py-2 text-center text-[12px] text-white sm:text-[12.5px] lg:sticky lg:top-0">
      <span className="font-semibold">Preview mode</span>
      <span className="hidden text-white/75 sm:inline">Supabase is not connected — nothing you add here is saved, and a refresh clears it.</span>
      <span className="text-white/75 sm:hidden">Not saved</span>
      <button onClick={() => previewMode.exit()} className="underline underline-offset-2 hover:text-terracotta-soft">Exit preview</button>
    </div>
  )
}

export function AppShell() {
  const [drawer, setDrawer] = useState(false)
  const location = useLocation()
  useEffect(() => { setDrawer(false); window.scrollTo({ top: 0 }) }, [location.pathname])

  return (
    <div className="min-h-dvh">
      <PreviewBanner />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-paper focus:px-3 focus:py-2">Skip to content</a>

      {/* desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col gap-5 border-r border-line bg-ivory px-4 pb-4 pt-6 lg:flex" style={backend?.kind === 'memory' ? { top: 36 } : undefined}>
        <Wordmark />
        <BrandSwitcher />
        <div className="scrollbar-thin -mx-1 flex-1 overflow-y-auto px-1"><NavList /></div>
        <UserFooter />
      </aside>

      {/* mobile top bar */}
      <div className="sticky top-0 z-30 flex items-center gap-2 border-b border-line bg-ivory/90 px-4 py-2.5 backdrop-blur lg:hidden">
        <button onClick={() => setDrawer(true)} className="grid h-10 w-10 place-items-center rounded-xl border border-line bg-paper" aria-label="Open menu">
          <MenuIcon className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1"><BrandSwitcher compact /></div>
      </div>

      <AnimatePresence>
        {drawer && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div className="absolute inset-0 bg-ink/30" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} />
            <motion.aside
              className="absolute inset-y-0 left-0 flex w-[86%] max-w-[320px] flex-col gap-5 bg-ivory px-4 pb-4 pt-5"
              initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ type: 'spring', damping: 32, stiffness: 340 }}
            >
              <div className="flex items-center justify-between"><Wordmark /><button onClick={() => setDrawer(false)} aria-label="Close menu" className="grid h-9 w-9 place-items-center rounded-lg hover:bg-sand"><X className="h-5 w-5" /></button></div>
              <div className="flex-1 overflow-y-auto"><NavList onNavigate={() => setDrawer(false)} /></div>
              <UserFooter />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <main id="main" className="lg:pl-[264px]">
        <motion.div
          key={location.pathname.split('/')[1] || 'home'}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto w-full max-w-[1320px] px-4 pb-20 pt-6 sm:px-6 lg:px-10 lg:pt-10"
        >
          <Outlet />
        </motion.div>
      </main>
    </div>
  )
}
