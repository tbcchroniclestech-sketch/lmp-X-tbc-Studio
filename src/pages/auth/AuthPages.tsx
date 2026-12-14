import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, MailCheck } from 'lucide-react'
import { backend } from '@/lib/backend'
import { errorMessage } from '@/lib/utils'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { PreviewBanner } from '@/components/layout/AppShell'
import { useAuth } from '@/state/auth'

const WORDS = ['Plan.', 'Write.', 'Shoot.', 'Schedule.', 'Ship.']

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-ivory">
      <PreviewBanner />
      <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
        {/* editorial panel */}
        <section className="relative hidden overflow-hidden border-r border-line bg-paper lg:flex lg:flex-col lg:justify-between lg:p-12">
          <div className="flex items-center gap-2.5">
            <img src="/favicon.svg" alt="" className="h-9 w-9" />
            <span className="font-display text-2xl">LMP Social Studio</span>
          </div>
          <div>
            <p className="eyebrow mb-5">One workspace · every brand</p>
            <h2 className="font-display text-[68px] leading-[0.95] text-ink xl:text-[84px]">
              {WORDS.map((w, i) => (
                <motion.span
                  key={w}
                  className="block"
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 + i * 0.09, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                  style={{ color: i === 4 ? 'var(--color-terracotta-deep)' : undefined, fontStyle: i % 2 ? 'italic' : undefined }}
                >
                  {w}
                </motion.span>
              ))}
            </h2>
            <p className="mt-6 max-w-md text-[15px] text-subtle">One Workspace. Every Brand. Better Content. The internal studio for LMP Co-working Lounge and The Baroda Chronicles.</p>
          </div>
          <div className="flex items-center gap-4">
            <motion.div initial={{ opacity: 0, rotate: -6 }} animate={{ opacity: 1, rotate: -4 }} transition={{ delay: 0.7 }} className="rounded-2xl border border-line bg-ivory p-3">
              <img src="/brands/lmp-logo.png" alt="LMP Co-working Lounge logo" className="h-16 w-16 object-contain" />
            </motion.div>
            <motion.div initial={{ opacity: 0, rotate: 6 }} animate={{ opacity: 1, rotate: 3 }} transition={{ delay: 0.8 }} className="overflow-hidden rounded-2xl border border-line">
              <img src="/brands/tbc-logo.jpg" alt="The Baroda Chronicles logo" className="h-[88px] w-[88px] object-cover" />
            </motion.div>
          </div>
          <div aria-hidden className="pointer-events-none absolute -bottom-40 -right-40 h-[460px] w-[460px] rounded-full bg-terracotta-soft/70 blur-2xl" />
        </section>

        {/* form */}
        <section className="flex items-center justify-center px-5 py-12 sm:px-10">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }} className="w-full max-w-[400px]">
            <div className="mb-8 flex items-center gap-2.5 lg:hidden">
              <img src="/favicon.svg" alt="" className="h-8 w-8" />
              <span className="font-display text-xl">LMP Social Studio</span>
            </div>
            <h1 className="font-display text-[44px] leading-none text-ink">{title}</h1>
            {subtitle && <p className="mt-2 text-[15px] text-subtle">{subtitle}</p>}
            <div className="mt-8">{children}</div>
          </motion.div>
        </section>
      </div>
    </div>
  )
}

function useSubmit(fn: () => Promise<void>) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const run = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setError(null)
    try { await fn() } catch (err) { setError(errorMessage(err)) } finally { setBusy(false) }
  }
  return { busy, error, run }
}

export function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const navigate = useNavigate()
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/'
  const { busy, error, run } = useSubmit(async () => { await backend!.auth.signIn(email.trim(), password); navigate(from, { replace: true }) })
  return (
    <AuthLayout title="Welcome back." subtitle="Sign in to your studio.">
      <form onSubmit={run} className="flex flex-col gap-4" noValidate>
        <Field label="Email" htmlFor="email"><Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Password" htmlFor="password">
          <Input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <div className="-mt-1 text-right"><Link to="/forgot-password" className="text-[13px] text-subtle underline-offset-2 hover:text-ink hover:underline">Forgot password?</Link></div>
        {error && <p className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger" role="alert">{error}</p>}
        <Button type="submit" size="lg" loading={busy} disabled={!email || !password}>Sign in <ArrowRight className="h-4 w-4" /></Button>
        <p className="text-center text-sm text-subtle">New to the team? <Link to="/signup" className="font-medium text-ink underline-offset-2 hover:underline">Create an account</Link></p>
      </form>
    </AuthLayout>
  )
}

export function Signup() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [sent, setSent] = useState(false)
  const navigate = useNavigate()
  const { busy, error, run } = useSubmit(async () => {
    if (password.length < 8) throw new Error('Use at least 8 characters for your password.')
    const { needsConfirmation } = await backend!.auth.signUp(email.trim(), password, name.trim())
    if (needsConfirmation) setSent(true); else navigate('/welcome', { replace: true })
  })
  if (sent) {
    return (
      <AuthLayout title="Check your inbox." subtitle={<>We sent a confirmation link to <b className="text-ink">{email}</b>. Open it to activate your account, then sign in.</>}>
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-paper p-4 text-sm text-subtle"><MailCheck className="h-5 w-5 text-ok" /> The link opens Social Studio directly.</div>
        <Link to="/login" className="mt-6 inline-block text-sm font-medium text-ink underline underline-offset-2">Back to sign in</Link>
      </AuthLayout>
    )
  }
  return (
    <AuthLayout title="Join the studio." subtitle="Create your account. A workspace owner can then add you to the team.">
      <form onSubmit={run} className="flex flex-col gap-4" noValidate>
        <Field label="Full name" htmlFor="name"><Input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Work email" htmlFor="email"><Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Password" htmlFor="password" hint="At least 8 characters.">
          <Input id="password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        {error && <p className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger" role="alert">{error}</p>}
        <Button type="submit" size="lg" loading={busy} disabled={!email || !password || !name}>Create account</Button>
        <p className="text-center text-sm text-subtle">Already have an account? <Link to="/login" className="font-medium text-ink underline-offset-2 hover:underline">Sign in</Link></p>
      </form>
    </AuthLayout>
  )
}

export function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const { busy, error, run } = useSubmit(async () => { await backend!.auth.requestPasswordReset(email.trim()); setSent(true) })
  return (
    <AuthLayout title="Reset password." subtitle={sent ? undefined : 'We’ll email you a secure link to choose a new password.'}>
      {sent ? (
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-3 rounded-2xl border border-line bg-paper p-4 text-sm text-subtle">
            <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-ok" />
            If an account exists for <b className="text-ink">{email}</b>, a reset link is on its way. It expires after one hour.
          </div>
          <Link to="/login" className="text-sm font-medium text-ink underline underline-offset-2">Back to sign in</Link>
        </div>
      ) : (
        <form onSubmit={run} className="flex flex-col gap-4" noValidate>
          <Field label="Email" htmlFor="email"><Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          {error && <p className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger" role="alert">{error}</p>}
          <Button type="submit" size="lg" loading={busy} disabled={!email}>Send reset link</Button>
          <Link to="/login" className="text-center text-sm text-subtle hover:text-ink">Back to sign in</Link>
        </form>
      )}
    </AuthLayout>
  )
}

export function ResetPassword() {
  const { user, loading } = useAuth()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const navigate = useNavigate()
  const { busy, error, run } = useSubmit(async () => {
    if (password.length < 8) throw new Error('Use at least 8 characters.')
    if (password !== confirm) throw new Error('The two passwords don’t match.')
    await backend!.auth.updatePassword(password)
    navigate('/', { replace: true })
  })
  if (!loading && !user) {
    return (
      <AuthLayout title="Link expired." subtitle="This reset link is invalid or has expired. Request a new one.">
        <Link to="/forgot-password" className="inline-flex h-11 items-center rounded-xl bg-ink px-5 text-sm font-medium text-white">Request a new link</Link>
      </AuthLayout>
    )
  }
  return (
    <AuthLayout title="New password." subtitle="Choose a new password for your account.">
      <form onSubmit={run} className="flex flex-col gap-4" noValidate>
        <Field label="New password" htmlFor="pw"><Input id="pw" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        <Field label="Confirm password" htmlFor="pw2"><Input id="pw2" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} /></Field>
        {error && <p className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger" role="alert">{error}</p>}
        <Button type="submit" size="lg" loading={busy} disabled={!password || !confirm}>Update password</Button>
      </form>
    </AuthLayout>
  )
}
