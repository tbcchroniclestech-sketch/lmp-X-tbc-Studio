import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { backend } from '@/lib/backend'
import type { SessionUser } from '@/lib/types'

type AuthState = { user: SessionUser | null; loading: boolean }
const Ctx = createContext<AuthState>({ user: null, loading: true })
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ user: null, loading: true })
  const navigate = useNavigate()

  useEffect(() => {
    if (!backend) { setState({ user: null, loading: false }); return }
    let alive = true
    backend.auth.getUser().then((user) => alive && setState({ user, loading: false })).catch(() => alive && setState({ user: null, loading: false }))
    const off = backend.auth.onChange((user, event) => {
      setState({ user, loading: false })
      if (event === 'PASSWORD_RECOVERY') navigate('/reset-password', { replace: true })
    })
    return () => { alive = false; off() }
  }, [navigate])

  return <Ctx.Provider value={state}>{children}</Ctx.Provider>
}
