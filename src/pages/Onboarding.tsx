import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { CheckCircle2 } from 'lucide-react'
import { backend } from '@/lib/backend'
import { errorMessage } from '@/lib/utils'
import { seedWorkspace } from '@/data/seedWorkspace'
import { useWorkspace } from '@/state/workspace'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { AuthLayout } from './auth/AuthPages'
import { FullScreenLoader } from '@/components/FullScreenLoader'

export default function Onboarding() {
  const { workspace, loading, setWorkspaceId } = useWorkspace()
  const [name, setName] = useState('LMP Social Studio')
  const [busy, setBusy] = useState(false)
  const [step, setStep] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const qc = useQueryClient()
  const navigate = useNavigate()

  if (loading) return <FullScreenLoader />
  if (workspace && !busy) return <Navigate to="/" replace />

  const create = async () => {
    setBusy(true); setError(null)
    try {
      setStep('Creating workspace…')
      const id = await backend!.createWorkspace(name.trim() || 'LMP Social Studio')
      setStep('Loading brand research for LMP and TBC…')
      await seedWorkspace(backend!, id)
      setWorkspaceId(id)
      await qc.invalidateQueries()
      navigate('/', { replace: true })
    } catch (e) {
      setError(errorMessage(e)); setBusy(false); setStep(null)
    }
  }

  return (
    <AuthLayout title="Set up your studio." subtitle="Create the shared workspace. Teammates who sign up later can be added from Settings → Members.">
      <div className="flex flex-col gap-4">
        <Field label="Workspace name" htmlFor="ws"><Input id="ws" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} /></Field>
        <div className="rounded-2xl border border-line bg-paper p-4 text-sm text-subtle">
          <p className="mb-2 font-medium text-ink">This will add:</p>
          <ul className="flex flex-col gap-1.5">
            {['LMP Co-working Lounge — brand profile + research', 'The Baroda Chronicles — brand profile + research', 'You as the workspace owner'].map((t) => (
              <li key={t} className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-ok" />{t}</li>
            ))}
          </ul>
          <p className="mt-3 text-xs">No sample posts, tasks or numbers are invented — your calendar starts empty.</p>
        </div>
        {error && <p className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger" role="alert">{error}</p>}
        <Button size="lg" onClick={create} loading={busy}>{step ?? 'Create workspace'}</Button>
        <button onClick={() => backend?.auth.signOut()} className="text-sm text-subtle hover:text-ink">Sign out</button>
      </div>
    </AuthLayout>
  )
}
