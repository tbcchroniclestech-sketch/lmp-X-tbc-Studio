import { lazy, Suspense, type ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { backend } from './lib/backend'
import { AuthProvider, useAuth } from './state/auth'
import { WorkspaceProvider, useWorkspace } from './state/workspace'
import { AppShell } from './components/layout/AppShell'
import Setup from './pages/Setup'
import NotFound from './pages/NotFound'
import { Login, Signup, ForgotPassword, ResetPassword } from './pages/auth/AuthPages'
import Onboarding from './pages/Onboarding'
import { FullScreenLoader } from './components/FullScreenLoader'

const Overview = lazy(() => import('./pages/Overview'))
const Brands = lazy(() => import('./pages/brands/Brands'))
const BrandDetail = lazy(() => import('./pages/brands/BrandDetail'))
const Calendar = lazy(() => import('./pages/Calendar'))
const Projects = lazy(() => import('./pages/projects/Projects'))
const ProjectDetail = lazy(() => import('./pages/projects/ProjectDetail'))
const Tasks = lazy(() => import('./pages/Tasks'))
const Studio = lazy(() => import('./pages/studio/Studio'))
const BriefEditor = lazy(() => import('./pages/studio/BriefEditor'))
const Ideas = lazy(() => import('./pages/Ideas'))
const Assets = lazy(() => import('./pages/Assets'))
const Reports = lazy(() => import('./pages/Reports'))
const SettingsPage = lazy(() => import('./pages/Settings'))

function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <FullScreenLoader />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <>{children}</>
}

function RequireWorkspace({ children }: { children: ReactNode }) {
  const { workspace, loading } = useWorkspace()
  if (loading) return <FullScreenLoader />
  if (!workspace) return <Navigate to="/welcome" replace />
  return <>{children}</>
}

function PublicOnly({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <FullScreenLoader />
  if (user) return <Navigate to="/" replace />
  return <>{children}</>
}

const page = (el: ReactNode) => <Suspense fallback={<div className="py-24"><Loader2 className="mx-auto h-5 w-5 animate-spin text-subtle" /></div>}>{el}</Suspense>

export default function App() {
  if (!backend) return <Setup />
  return (
    <AuthProvider>
      <WorkspaceProvider>
        <Routes>
          <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
          <Route path="/signup" element={<PublicOnly><Signup /></PublicOnly>} />
          <Route path="/forgot-password" element={<PublicOnly><ForgotPassword /></PublicOnly>} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/welcome" element={<RequireAuth><Onboarding /></RequireAuth>} />
          <Route element={<RequireAuth><RequireWorkspace><AppShell /></RequireWorkspace></RequireAuth>}>
            <Route index element={page(<Overview />)} />
            <Route path="brands" element={page(<Brands />)} />
            <Route path="brands/:slug" element={page(<BrandDetail />)} />
            <Route path="calendar" element={page(<Calendar />)} />
            <Route path="projects" element={page(<Projects />)} />
            <Route path="projects/:id" element={page(<ProjectDetail />)} />
            <Route path="tasks" element={page(<Tasks />)} />
            <Route path="studio" element={page(<Studio />)} />
            <Route path="studio/:id" element={page(<BriefEditor />)} />
            <Route path="ideas" element={page(<Ideas />)} />
            <Route path="assets" element={page(<Assets />)} />
            <Route path="reports" element={page(<Reports />)} />
            <Route path="settings" element={page(<SettingsPage />)} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </WorkspaceProvider>
    </AuthProvider>
  )
}
