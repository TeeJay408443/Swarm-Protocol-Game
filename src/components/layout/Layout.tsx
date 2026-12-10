import { Outlet, useLocation } from 'react-router-dom'
import { Header } from './Header'
import { Footer } from './Footer'
import { useUpgradeTreeTransition } from '../../context/UpgradeTreeTransitionContext'

export function Layout() {
  const location = useLocation()
  const { phase } = useUpgradeTreeTransition()

  const isFrontPage = location.pathname === '/hq' || location.pathname === '/'
  const isPlayRoute = location.pathname === '/play'
  const isUpgradeTreeRoute = location.pathname === '/upgrade-tree'

  const mainTransitionClass =
    phase === 'zooming_out'
      ? 'scale-[0.84] opacity-15 transition-all duration-[380ms] ease-in origin-center'
      : isUpgradeTreeRoute
        ? 'animate-upgrade-tree-zoom-in origin-center'
        : 'animate-screen-enter'

  return (
    <div className="min-h-screen bg-slate-carbon text-white flex flex-col overflow-x-hidden">
      <Header />
      <main className="flex-grow flex flex-col">
        <div
          key={location.pathname}
          className={`${mainTransitionClass} flex-grow flex flex-col`}
        >
          <Outlet />
        </div>
      </main>
      {!isFrontPage && !isPlayRoute && !isUpgradeTreeRoute && <Footer />}
    </div>
  )
}

export default Layout
