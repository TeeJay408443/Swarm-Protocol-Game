import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useSupabase } from '../../hooks/useSupabase'
import { useToast } from '../ui/ToastContainer'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'
import ValidatedInput from '../ui/ValidatedInput'
import { saveOperativeProfile, useOperativeProfile } from '../../services/scores'
import { loginAccount, logoutAccount, registerAccount, signInWithGoogle } from '../../services/auth'
import { useShopState } from '../../services/shop'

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
    label: 'Armory & Shop',
    matchPaths: ['/armory', '/shop'],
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
      },
      {
        to: '/shop',
        label: 'Supply Shop & Crates',
        description: 'Open crates and browse the rotating Battle Coin shop'
      }
    ]
  },
  {
    id: 'intel',
    label: 'Intel',
    matchPaths: ['/codex', '/profile'],
    items: [
      {
        to: '/codex',
        label: 'Codex',
        description: 'Heroes, enemies, weapons, and Overdrive Evolutions'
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
  const { user, firebaseUser } = useSupabase()
  const toast = useToast()
  const { shopState } = useShopState(user?.id)

  const operativeProfile = useOperativeProfile(user?.id)
  const [openDropdown, setOpenDropdown] = useState<NavDropdownGroup['id'] | null>(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [showLocalForm, setShowLocalForm] = useState(false)
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [operativeName, setOperativeName] = useState('')
  const [authError, setAuthError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const navRef = useRef<HTMLElement>(null)
  const closeTimeoutRef = useRef<number | null>(null)

  const displayName =
    (user?.user_metadata?.username as string | undefined) ||
    (user?.email ? user.email.split('@')[0] : operativeProfile.username)

  const isHqActive = location.pathname === '/hq' || location.pathname === '/'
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

  const handleSignOut = async () => {
    await logoutAccount()
    toast.info('Signed out of Tactical Command')
    setAuthModalOpen(false)
  }

  const handleGoogleSignIn = async () => {
    setAuthError(null)
    setSubmitting(true)
    try {
      const res = await signInWithGoogle()
      if (!res.success || !res.user) {
        const msg = res.error || 'Could not sign in with Google.'
        setAuthError(msg)
        toast.error(msg)
        return
      }
      const callsign =
        (res.user.user_metadata?.username as string | undefined) ||
        res.user.email?.split('@')[0] ||
        'Operative'
      saveOperativeProfile({ username: callsign }, res.user.id)
      if (res.warning) {
        toast.warning(res.warning)
      } else {
        toast.success(`Signed in with Google as ${callsign}`)
      }
      setAuthModalOpen(false)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in with Google.'
      setAuthError(msg)
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setAuthError(null)

    if (!email.trim() || password.length < 6) {
      const msg = 'Enter a valid email and password (6+ characters).'
      setAuthError(msg)
      toast.error(msg)
      return
    }

    setSubmitting(true)
    try {
      if (authMode === 'signin') {
        const res = await loginAccount({ identifier: email.trim(), password })
        if (!res.success || !res.user) {
          const msg = res.error || 'Failed to sign in.'
          setAuthError(msg)
          toast.error(msg)
        } else {
          const callsign =
            (res.user.user_metadata?.username as string | undefined) ||
            res.user.email?.split('@')[0] ||
            'Operative'
          saveOperativeProfile({ username: callsign }, res.user.id)
          toast.success(`Authenticated as ${callsign}`)
          setEmail('')
          setPassword('')
          setAuthModalOpen(false)
        }
      } else {
        const callsign = operativeName.trim() || email.trim().split('@')[0]
        const res = await registerAccount({
          username: callsign,
          email: email.trim(),
          password
        })
        if (!res.success || !res.user) {
          const msg = res.error || 'Could not create account.'
          setAuthError(msg)
          toast.error(msg)
        } else {
          saveOperativeProfile({ username: callsign }, res.user.id)
          toast.success(`Operative account created! Welcome, ${callsign}.`)
          setOperativeName('')
          setEmail('')
          setPassword('')
          setAuthModalOpen(false)
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to process account request.'
      setAuthError(msg)
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <header className="bg-[#0F1733]/95 backdrop-blur-md border-b border-white/10 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between gap-8 h-16">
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
            className="hidden md:flex items-center gap-2 lg:gap-4"
            aria-label="Primary navigation"
          >
            <Link
              to="/hq"
              className={`px-3.5 py-2 rounded-lg transition-colors text-sm font-semibold whitespace-nowrap shrink-0 ${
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
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg transition-colors text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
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
              to="/leaderboards"
              className={`px-3.5 py-2 rounded-lg transition-colors text-sm font-semibold whitespace-nowrap shrink-0 ${
                isLeaderboardsActive
                  ? 'bg-sky-400/18 text-sky-200'
                  : 'text-slate-300 hover:text-white hover:bg-white/8'
              }`}
            >
              Leaderboards
            </Link>
          </nav>

          {/* Zone 3: Wallet & Primary Operative Action */}
          <div className="hidden md:flex items-center gap-3 shrink-0">
            <Link
              to="/shop"
              className="text-xs font-bold text-amber-300 hover:text-amber-200 transition-colors tabular-nums whitespace-nowrap shrink-0"
              title="Battle Coins available in Shop"
            >
              {shopState.balance.toLocaleString()} Coins
            </Link>
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="px-4 py-2 rounded-lg bg-sky-400/15 hover:bg-sky-400/25 border border-sky-300/35 text-xs font-semibold text-sky-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Operative account settings"
            >
              {user ? displayName : `${displayName} · Sign In`}
            </button>
          </div>

          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 text-gray-300 hover:text-cyan-accent rounded focus:outline-none focus:ring-2 focus:ring-cyan-accent"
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
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false)
                  setAuthModalOpen(true)
                }}
                className="px-3 py-1.5 rounded-lg bg-sky-400/15 border border-sky-300/35 text-xs font-semibold text-sky-100"
              >
                {user ? displayName : 'Sign In / Account'}
              </button>
            </div>
          </nav>
        )}
      </div>

      {/* Operative Auth / Callsign Modal */}
      <Modal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        title={user ? 'Operative Session' : 'Operative Identity'}
        size="sm"
      >
        {user ? (
          <div className="space-y-4">
            <div className="bg-slate-800 rounded p-4 space-y-1">
              <p className="text-xs text-gray-400">
                Signed in ({firebaseUser?.uid === user.id ? 'Google Cloud Sync' : 'Local Account'})
              </p>
              <p className="text-white font-semibold">{user.email}</p>
            </div>
            <div className="flex justify-end space-x-2">
              <Button variant="secondary" onClick={() => setAuthModalOpen(false)}>
                Close
              </Button>
              <Button variant="danger" onClick={handleSignOut}>
                Sign Out
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-cyan-950/50 border border-cyan-400/40 space-y-3">
              <p className="text-xs text-cyan-100 leading-relaxed">
                Sign in with Google to sync your Battle Coins, Armory gear, Hero unlocks, and global profile across devices.
              </p>
              <Button
                type="button"
                variant="primary"
                size="sm"
                className="w-full"
                disabled={submitting}
                onClick={handleGoogleSignIn}
              >
                {submitting ? 'Connecting Google...' : 'Continue with Google (Cloud Sync)'}
              </Button>
            </div>

            {authError && !showLocalForm && (
              <div className="px-3 py-2 rounded bg-red-950/60 border border-alert-red text-red-200 text-xs">
                {authError}
              </div>
            )}

            <div className="pt-2 border-t border-slate-700/80 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowLocalForm((prev) => !prev)
                  setAuthError(null)
                }}
                className="text-xs text-gray-400 hover:text-cyan-accent transition-colors cursor-pointer"
              >
                {showLocalForm
                  ? '▾ Hide Browser-Only Account'
                  : '▸ Offline / Browser-Only Account'}
              </button>
              <Link
                to="/login"
                onClick={() => setAuthModalOpen(false)}
                className="text-xs text-cyan-accent hover:underline shrink-0"
              >
                Open Log In Tab
              </Link>
            </div>

            {showLocalForm && (
              <form onSubmit={handleAuthSubmit} className="space-y-4 pt-1">
                <p className="text-[11px] text-amber-200/90 bg-amber-950/40 border border-amber-400/35 rounded px-2.5 py-2">
                  Browser-only accounts do not sync across devices. Use Google Sign-In above for cross-device saves.
                </p>
                <div className="flex space-x-2 mb-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={authMode === 'signin' ? 'primary' : 'secondary'}
                    onClick={() => {
                      setAuthMode('signin')
                      setAuthError(null)
                    }}
                  >
                    Sign In
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={authMode === 'signup' ? 'primary' : 'secondary'}
                    onClick={() => {
                      setAuthMode('signup')
                      setAuthError(null)
                    }}
                  >
                    Create Local
                  </Button>
                </div>
                {authError && (
                  <div className="px-3 py-2 rounded bg-red-950/60 border border-alert-red text-red-200 text-xs">
                    {authError}
                  </div>
                )}
                {authMode === 'signup' && (
                  <ValidatedInput
                    name="operative_name"
                    label="Callsign"
                    value={operativeName}
                    onChange={setOperativeName}
                    placeholder="NovaStriker"
                    rules={[
                      { type: 'required', message: 'Callsign is required' },
                      { type: 'minLength', value: 3, message: 'Please enter 3-20 characters' },
                      { type: 'maxLength', value: 20, message: 'Please enter 3-20 characters' }
                    ]}
                  />
                )}
                <ValidatedInput
                  name="auth_email"
                  label={authMode === 'signin' ? 'Email or Callsign' : 'Email'}
                  type={authMode === 'signup' ? 'email' : 'text'}
                  value={email}
                  onChange={setEmail}
                  placeholder="operative@swarm.io"
                  rules={[{ type: 'required', message: 'Email or callsign is required' }]}
                />
                <ValidatedInput
                  name="auth_password"
                  label="Password"
                  type="password"
                  value={password}
                  onChange={setPassword}
                  placeholder="Minimum 6 characters"
                  rules={[
                    { type: 'required', message: 'Password is required' },
                    { type: 'minLength', value: 6, message: 'At least 6 characters' }
                  ]}
                />

                <div className="flex justify-end space-x-2 pt-2">
                  <Button type="button" variant="ghost" onClick={() => setAuthModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="secondary" disabled={submitting}>
                    {submitting
                      ? 'Processing...'
                      : authMode === 'signin'
                        ? 'Sign In (Local)'
                        : 'Create (Local)'}
                  </Button>
                </div>
              </form>
            )}
          </div>
        )}
      </Modal>
    </header>
  )
}

export default Header
