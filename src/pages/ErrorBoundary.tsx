import { Component, type ReactNode } from 'react'

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) { return { error } }
  componentDidCatch(error: Error) { console.error('[LMP Social Studio]', error) }
  render() {
    if (!this.state.error) return this.props.children
    const chunk = /Loading chunk|dynamically imported module|Failed to fetch/i.test(this.state.error.message)
    return (
      <div className="grid min-h-dvh place-items-center bg-ivory px-6">
        <div className="max-w-md text-center">
          <p className="eyebrow mb-3">Something broke</p>
          <h1 className="font-display text-5xl text-ink">{chunk ? 'A new version is live.' : 'That wasn’t supposed to happen.'}</h1>
          <p className="mt-3 text-sm text-subtle">
            {chunk ? 'Reload to get the latest version of Social Studio.' : 'Your data is safe. Reload the page; if it keeps happening, tell the team what you were doing.'}
          </p>
          <pre className="mt-4 max-h-28 overflow-auto rounded-xl bg-sand p-3 text-left text-[11px] text-subtle">{this.state.error.message}</pre>
          <button onClick={() => window.location.reload()} className="mt-6 h-10 rounded-xl bg-ink px-5 text-sm font-medium text-white">Reload</button>
        </div>
      </div>
    )
  }
}
