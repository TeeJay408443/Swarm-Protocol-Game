import React from 'react'

interface ErrorBoundaryState {
  hasError: boolean
  errorMessage: string
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, errorMessage: '' }
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const raw = error instanceof Error ? error.message : 'An unexpected error occurred.'
    let friendly = raw
    try {
      const parsed = JSON.parse(raw) as { error?: string; operationType?: string; path?: string }
      if (parsed && parsed.error && parsed.operationType) {
        friendly = `Cloud sync permission error (${parsed.operationType} on ${parsed.path || 'database'}): ${parsed.error}`
      }
    } catch {
      // Keep original error message
    }
    return { hasError: true, errorMessage: friendly }
  }

  componentDidCatch(error: unknown): void {
    console.error('Application ErrorBoundary caught:', error)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-slate-900 border border-rose-500/50 rounded-2xl p-6 space-y-4 shadow-2xl">
            <h2 className="text-xl font-bold text-rose-300">System Recovery Required</h2>
            <p className="text-sm text-slate-300 break-words">{this.state.errorMessage}</p>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, errorMessage: '' })}
                className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm cursor-pointer"
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm cursor-pointer"
              >
                Reload Page
              </button>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary
