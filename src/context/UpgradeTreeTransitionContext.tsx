import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

export type UpgradeTreeTransitionPhase = 'idle' | 'zooming_out' | 'zooming_in'

interface UpgradeTreeTransitionContextValue {
  phase: UpgradeTreeTransitionPhase
  enterUpgradeTree: () => void
}

const UpgradeTreeTransitionContext = createContext<UpgradeTreeTransitionContextValue>({
  phase: 'idle',
  enterUpgradeTree: () => {}
})

const ZOOM_OUT_DURATION_MS = 380
const ZOOM_IN_DURATION_MS = 520

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function UpgradeTreeTransitionProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [phase, setPhase] = useState<UpgradeTreeTransitionPhase>('idle')
  const timersRef = useRef<number[]>([])

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id)
    }
    timersRef.current = []
  }, [])

  useEffect(() => {
    return () => {
      clearTimers()
    }
  }, [clearTimers])

  const enterUpgradeTree = useCallback(() => {
    if (prefersReducedMotion()) {
      setPhase('idle')
      navigate('/upgrade-tree')
      return
    }

    clearTimers()
    if (location.pathname === '/upgrade-tree') {
      // Quick zoom-in pulse if already inside the tab
      setPhase('zooming_in')
      const t = window.setTimeout(() => setPhase('idle'), ZOOM_IN_DURATION_MS)
      timersRef.current.push(t)
      return
    }

    setPhase('zooming_out')
    const midTimer = window.setTimeout(() => {
      navigate('/upgrade-tree')
      setPhase('zooming_in')

      const endTimer = window.setTimeout(() => {
        setPhase('idle')
      }, ZOOM_IN_DURATION_MS)
      timersRef.current.push(endTimer)
    }, ZOOM_OUT_DURATION_MS)

    timersRef.current.push(midTimer)
  }, [clearTimers, location.pathname, navigate])

  const veilOpacity =
    phase === 'zooming_out' ? 'opacity-100' : phase === 'zooming_in' ? 'opacity-0' : 'opacity-0'

  return (
    <UpgradeTreeTransitionContext.Provider value={{ phase, enterUpgradeTree }}>
      {children}
      {/* Full-viewport fade-to-black veil synchronized with zoom-out / zoom-in */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 z-[95] bg-[#04060B] pointer-events-none transition-opacity ${
          phase === 'zooming_out'
            ? 'duration-[360ms] ease-in'
            : phase === 'zooming_in'
              ? 'duration-[480ms] ease-out'
              : 'duration-150'
        } ${veilOpacity}`}
      />
    </UpgradeTreeTransitionContext.Provider>
  )
}

export function useUpgradeTreeTransition() {
  return useContext(UpgradeTreeTransitionContext)
}
