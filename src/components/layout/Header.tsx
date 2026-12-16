import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useSupabase } from '../../hooks/useSupabase'
import { useOperativeProfile, usePlayerTelemetry } from '../../services/scores'
import { useShopState } from '../../services/shop'
import { useUpgradeTreeTransition } from '../../context/UpgradeTreeTransitionContext'
import { SettingsButton } from '../ui/SettingsModal'

interface NavDropdownItem {
  to: string
  label: string
  description: string
}

interface NavDropdownGroup {
  id: 'play' | 'armory' | 'intel'
  label: string
  matchPaths: string[]
  items: NavDropdownItem[]
}

const NAV_DROPDOWNS: NavDropdownGroup[] = [
  {
    id: 'play',
    label: 'Play',
    matchPaths: ['/play'],
    items: [
      {
        to: '/play',
        label: 'Arena Campaign',
        description: 'Deploy into Carbon Sector, Astral Citadel, and Molten Starforge'
      },
      {
        to: '/play?mode=boss_rush',
        label: 'Boss Rush',
        description: '5-stage sequential boss gauntlet with intermission drafts'
      },
      {
        to: '/play?mode=practice',
        label: 'Boss Practice',
        description: 'Zero-risk practice fights against unlocked campaign bosses'
      }
    ]
  },
  {
    id: 'armory',
    label: 'Armory',
    matchPaths: ['/armory'],
    items: [
      {
        to: '/armory?tab=inventory',
        label: 'Inventory & Presets',
        description: 'Equip weapons, accessories, and 1-click saved preset slots'
      },
      {
        to: '/armory?tab=forge',
        label: 'Fusion Forge',
        description: 'Combine duplicate gear copies into higher star tiers'
      },
      {
        to: '/armory?tab=crafting',
        label: 'Boss Crafting & Journal',
        description: 'Forge mythic gear using materials dropped by Arena bosses'
      },
      {
        to: '/armory?tab=loadouts',
        label: 'Saved Loadouts',
        description: 'Configure hero and starter weapon templates'
      }
    ]
  },
  {
    id: 'intel',
    label: 'Intel',
    matchPaths: ['/codex', '/profile', '/changelogs'],
    items: [
      {
        to: '/codex',
        label: 'Codex',
        description: 'Heroes, enemies, weapons, and Overdrive Evolutions'
      },
      {
        to: '/changelogs',
        label: 'Changelogs',
        description: 'Patch notes, new game modes, gear, and balance updates'
      },
      {
        to: '/profile',
        label: 'Operative Profile',
        description: 'Lifetime telemetry, medals, and milestone history'
      }
    ]
  }
]

export function Header() {
  const location = useLocation()
  const { user } = useSupabase()
  const { shopState } = useShopState(user?.id)
  const { enterUpgradeTree } = useUpgradeTreeTransition()

  const operativeProfile = useOperativeProfile(user?.id)
  const telemetry = usePlayerTelemetry(user?.id)
  const accountLevel = Math.max(1, Math.floor(telemetry.level || 1))
  const [openDropdown, setOpenDropdown] = useState<NavDropdownGroup['id'] | null>(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const navRef = useRef<HTMLElement>(null)
  const closeTimeoutRef = useRef<number | null>(null)

  const displayName =
    (user?.user_metadata?.username as string | undefined) ||
    (user?.email ? user.email.split('@')[0] : operativeProfile.username)

  const isHqActive = location.pathname === '/hq' || location.pathname === '/'
  const isUpgradeTreeActive = location.pathname === '/upgrade-tree'
  const isShopActive = location.pathname === '/shop'
  const isLeaderboardsActive = location.pathname === '/leaderboards'
  const currentFullPath = `${location.pathname}${location.search}`

  const isDropdownActive = (group: NavDropdownGroup) =>
    group.matchPaths.some((prefix) => location.pathname === prefix)

  const isDropdownItemActive = (to: string) => {
    if (to === '/play') {
      return (
        location.pathname === '/play' &&
        !location.search.includes('mode=boss_rush') &&
        !location.search.includes('mode=practice')
      )
    }
    if (to.includes('?')) {
      return currentFullPath === to
    }
    return location.pathname === to
  }

  useEffect(() => {
    setOpenDropdown(null)
    setMobileMenuOpen(false)
  }, [location.pathname, location.search])

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null)
      }
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenDropdown(null)
        setMobileMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    window.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      window.removeEventListener('keydown', handleEsc)
      if (closeTimeoutRef.current !== null) {
        window.clearTimeout(closeTimeoutRef.current)
      }
    }
  }, [])

  const openGroupDropdown = (id: NavDropdownGroup['id']) => {
    if (closeTimeoutRef.current !== null) {
      window.clearTimeout(closeTimeoutRef.current)
      closeTimeoutRef.current = null
    }
    setOpenDropdown(id)
  }

  const scheduleCloseDropdown = () => {
    if (closeTimeoutRef.current !== null) {
      window.clearTimeout(closeTimeoutRef.current)
    }
    closeTimeoutRef.current = window.setTimeout(() => {
      setOpenDropdown(null)
    }, 140)
  }

  return (
    <header className="bg-[#0F1733]/95 backdrop-blur-md border-b border-white/10 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between gap-4 lg:gap-6 h-16">
          {/* Zone 1: Brand Wordmark */}
          <Link
            to="/hq"
            className="font-display text-sky-300 text-lg sm:text-xl font-extrabold tracking-wide whitespace-nowrap shrink-0 hover:text-sky-200 transition-colors"
            onClick={() => setMobileMenuOpen(false)}
          >
            SWARM PROTOCOL
          </Link>

          {/* Zone 2: Clean Grouped Dropdown Mini-Tabs */}
          <nav
            ref={navRef}
            className="hidden md:flex items-center gap-1 lg:gap-2 xl:gap-3"
            aria-label="Primary navigation"
          >
            <Link
              to="/hq"
              className={`px-2.5 lg:px-3 py-2 rounded-lg transition-colors text-sm font-semibold whitespace-nowrap shrink-0 ${
                isHqActive
                  ? 'bg-sky-400/18 text-sky-200'
                  : 'text-slate-300 hover:text-white hover:bg-white/8'
              }`}
            >
              HQ
            </Link>

            {NAV_DROPDOWNS.map((group) => {
              const active = isDropdownActive(group)
              const open = openDropdown === group.id
              return (
                <div
                  key={group.id}
                  className="relative"
                  onMouseEnter={() => openGroupDropdown(group.id)}
                  onMouseLeave={scheduleCloseDropdown}
                >
                  <button
                    type="button"
                    aria-haspopup="menu"
                    aria-expanded={open}
                    onClick={() => setOpenDropdown((prev) => (prev === group.id ? null : group.id))}
                    className={`flex items-center gap-1 px-2.5 lg:px-3 py-2 rounded-lg transition-colors text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                      active || open
                        ? 'bg-sky-400/18 text-sky-200'
                        : 'text-slate-300 hover:text-white hover:bg-white/8'
                    }`}
                  >
                    <span>{group.label}</span>
                    <span
                      aria-hidden="true"
                      className={`text-[11px] transition-transform duration-150 ${
                        open ? 'rotate-180 text-sky-300' : 'text-slate-400'
                      }`}
                    >
                      ▾
                    </span>
                  </button>

                  {open && (
                    <div
                      role="menu"
                      aria-label={`${group.label} mini-tabs`}
                      className="animate-pop-in absolute left-0 top-full mt-2 w-72 rounded-2xl border border-white/15 bg-[#111B3A]/98 p-2 shadow-[0_20px_48px_rgba(0,0,0,0.65)] backdrop-blur-xl z-50"
                    >
                      <div className="space-y-1">
                        {group.items.map((item) => {
                          const itemActive = isDropdownItemActive(item.to)
                          return (
                            <Link
                              key={item.to}
                              to={item.to}
                              role="menuitem"
                              onClick={() => setOpenDropdown(null)}
                              className={`block rounded-xl px-3.5 py-2.5 transition-colors ${
                                itemActive
                                  ? 'bg-sky-400/20 text-white'
                                  : 'text-slate-200 hover:bg-white/8 hover:text-white'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm font-semibold whitespace-nowrap">
                                  {item.label}
                                </span>
                                {itemActive && (
                                  <span className="text-[11px] font-semibold text-sky-300">
                                    Active
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 text-xs text-slate-400 leading-snug">
                                {item.description}
                              </p>
                            </Link>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )
            })}

            <Link
              to="/upgrade-tree"
              onClick={(e) => {
                e.preventDefault()
                setOpenDropdown(null)
                enterUpgradeTree()
              }}
              className={`px-2.5 lg:px-3 py-2 rounded-lg transition-colors text-sm font-semibold whitespace-nowrap shrink-0 ${
                isUpgradeTreeActive
                  ? 'bg-amber-400/18 text-amber-200 border border-amber-400/35'
                  : 'text-slate-300 hover:text-amber-200 hover:bg-white/8'
              }`}
            >
              Upgrade Tree
            </Link>

            <Link
              to="/shop"
              className={`px-2.5 lg:px-3 py-2 rounded-lg transition-colors text-sm font-semibold whitespace-nowrap shrink-0 ${
                isShopActive
                  ? 'bg-sky-400/18 text-sky-200'
                  : 'text-slate-300 hover:text-white hover:bg-white/8'
              }`}
            >
              Shop
            </Link>

            <Link
              to="/leaderboards"
              className={`px-2.5 lg:px-3 py-2 rounded-lg transition-colors text-sm font-semibold whitespace-nowrap shrink-0 ${
                isLeaderboardsActive
                  ? 'bg-sky-400/18 text-sky-200'
                  : 'text-slate-300 hover:text-white hover:bg-white/8'
              }`}
            >
              Leaderboards
            </Link>
          </nav>

          {/* Zone 3: Wallet, Operative Action & Top-Right Settings */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            <Link
              to="/shop"
              className="text-xs font-bold text-amber-300 hover:text-amber-200 transition-colors tabular-nums whitespace-nowrap shrink-0"
              title="Battle Coins available in Shop"
            >
              {shopState.balance.toLocaleString()} Coins
            </Link>
            <Link
              to="/login?local=1"
              className="max-w-[165px] px-3 py-1.5 rounded-lg bg-sky-400/15 hover:bg-sky-400/25 border border-sky-300/35 text-sky-100 transition-colors shrink-0 flex flex-col justify-center leading-tight"
              aria-label={`Go to Log In tab (${displayName}, Level ${accountLevel})`}
            >
              <span className="truncate text-xs font-semibold whitespace-nowrap">
                {user ? displayName : `${displayName} · Sign In`}
              </span>
              <span className="text-[10px] font-mono text-sky-300 tabular-nums whitespace-nowrap">
                Lv. {accountLevel}
              </span>
            </Link>
            <SettingsButton showLabelFrom="lg" />
          </div>

          {/* Mobile top-right controls (Settings + Navigation Drawer) */}
          <div className="flex md:hidden items-center gap-2 shrink-0">
            <SettingsButton showLabelFrom="sm" />
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="p-2 text-gray-300 hover:text-cyan-accent rounded focus:outline-none focus:ring-2 focus:ring-cyan-accent"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {mobileMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Drawer organized by mini-tab sections */}
        {mobileMenuOpen && (
          <nav className="md:hidden pb-4 pt-3 border-t border-white/10 space-y-4" aria-label="Mobile navigation">
            <div className="space-y-1">
              <Link
                to="/hq"
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-3 py-2 rounded-lg text-sm font-semibold ${
                  isHqActive ? 'bg-sky-400/20 text-sky-200' : 'text-slate-200 hover:bg-white/8'
                }`}
              >
                Command HQ
              </Link>
              <Link
                to="/upgrade-tree"
                onClick={(e) => {
                  e.preventDefault()
                  setMobileMenuOpen(false)
                  enterUpgradeTree()
                }}
                className={`block px-3 py-2 rounded-lg text-sm font-semibold ${
                  isUpgradeTreeActive
                    ? 'bg-amber-400/20 text-amber-200'
                    : 'text-slate-200 hover:bg-white/8'
                }`}
              >
                Upgrade Tree
              </Link>
              <Link
                to="/shop"
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-3 py-2 rounded-lg text-sm font-semibold ${
                  isShopActive ? 'bg-sky-400/20 text-sky-200' : 'text-slate-200 hover:bg-white/8'
                }`}
              >
                Shop
              </Link>
              <Link
                to="/leaderboards"
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-3 py-2 rounded-lg text-sm font-semibold ${
                  isLeaderboardsActive ? 'bg-sky-400/20 text-sky-200' : 'text-slate-200 hover:bg-white/8'
                }`}
              >
                Leaderboards
              </Link>
            </div>

            {NAV_DROPDOWNS.map((group) => (
              <div key={group.id} className="space-y-1">
                <p className="px-3 text-xs font-semibold text-slate-400">{group.label}</p>
                {group.items.map((item) => {
                  const active = isDropdownItemActive(item.to)
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`block px-3 py-2 rounded-lg text-sm font-medium ${
                        active
                          ? 'bg-sky-400/18 text-sky-200'
                          : 'text-slate-300 hover:bg-white/8 hover:text-white'
                      }`}
                    >
                      {item.label}
                    </Link>
                  )
                })}
              </div>
            ))}

            <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2 px-3">
              <span className="text-xs font-bold text-amber-300 tabular-nums">
                {shopState.balance.toLocaleString()} Coins
              </span>
              <Link
                to="/login?local=1"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-1.5 rounded-lg bg-sky-400/15 border border-sky-300/35 text-sky-100 flex flex-col justify-center leading-tight"
              >
                <span className="text-xs font-semibold whitespace-nowrap">
                  {user ? displayName : 'Sign In / Account'}
                </span>
                <span className="text-[10px] font-mono text-sky-300 tabular-nums whitespace-nowrap">
                  Lv. {accountLevel}
                </span>
              </Link>
            </div>
          </nav>
        )}
      </div>
    </header>

  )
}

export default Header
