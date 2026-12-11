import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Card } from '../../ui/Card'
import { Button } from '../../ui/Button'
import { Badge } from '../../ui/Badge'
import ValidatedInput from '../../ui/ValidatedInput'
import { useToast } from '../../ui/ToastContainer'
import { useSupabase } from '../../../hooks/useSupabase'
import { heroes } from '../../../db/seedData'
import {
  listSavedAccounts,
  loginAccount,
  logoutAccount,
  registerAccount,
  signInWithGoogle,
  type PublicAccountSummary
} from '../../../services/auth'
import {
  saveOperativeProfile,
  usePlayerTelemetry
} from '../../../services/scores'
import {
  subscribeGlobalOperatives,
  useAccountStatus,
  type GlobalOperativeSummary
} from '../../../services/cloudSync'

type AuthTab = 'login' | 'register'

export function LoginView() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const toast = useToast()
  const { user, firebaseUser } = useSupabase()
  const accountStatus = useAccountStatus(user?.id)
  const telemetry = usePlayerTelemetry(user?.id)

  const [mode, setMode] = useState<AuthTab>('login')
  const [identifier, setIdentifier] = useState('')
  const [loginPassword, setLoginPassword] = useState('')

  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [registerPassword, setRegisterPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [favoriteHero, setFavoriteHero] = useState(heroes[0].id)

  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [savedAccounts, setSavedAccounts] = useState<PublicAccountSummary[]>(() => listSavedAccounts())
  const [globalOperatives, setGlobalOperatives] = useState<GlobalOperativeSummary[]>([])
  const [showSwitchForm, setShowSwitchForm] = useState(false)
  const [showLocalForm, setShowLocalForm] = useState(true)

  useEffect(() => {
    if (searchParams.get('local') === '1') {
      setShowLocalForm(true)
      setMode('login')
    }
  }, [searchParams])

  useEffect(() => {
    setSavedAccounts(listSavedAccounts())
  }, [user?.id])

  useEffect(() => {
    const unsub = subscribeGlobalOperatives(false, (accounts) => {
      setGlobalOperatives(accounts)
    })
    return unsub
  }, [user?.id])

  const isCloudAccount = Boolean(user && firebaseUser?.uid === user.id)

  const activeCallsign =
    (user?.user_metadata?.username as string | undefined) ||
    user?.email?.split('@')[0] ||
    'Guest Operative'

  const handleGoogleSignIn = async () => {
    setErrorMsg(null)
    setSubmitting(true)
    try {
      const result = await signInWithGoogle()
      if (!result.success || !result.user) {
        const msg = result.error || 'Could not complete Google Sign-In.'
        setErrorMsg(msg)
        toast.error(msg)
        return
      }
      const signedCallsign =
        (result.user.user_metadata?.username as string | undefined) ||
        result.user.email?.split('@')[0] ||
        'Operative'
      saveOperativeProfile({ username: signedCallsign }, result.user.id)
      setSavedAccounts(listSavedAccounts())
      setShowSwitchForm(false)
      if (result.warning) {
        toast.warning(result.warning)
      } else {
        toast.success(`Signed in with Google! Welcome, ${signedCallsign}.`)
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in with Google.'
      setErrorMsg(msg)
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    if (registerPassword !== confirmPassword) {
      const msg = 'Passwords do not match.'
      setErrorMsg(msg)
      toast.error(msg)
      return
    }

    setSubmitting(true)
    try {
      const result = await registerAccount({
        username,
        email,
        password: registerPassword,
        favoriteHero
      })

      if (!result.success || !result.user) {
        const msg = result.error || 'Could not create account.'
        setErrorMsg(msg)
        toast.error(msg)
        return
      }

      saveOperativeProfile({ username: username.trim() }, result.user.id)
      setSavedAccounts(listSavedAccounts())
      setUsername('')
      setEmail('')
      setRegisterPassword('')
      setConfirmPassword('')
      setShowSwitchForm(false)
      toast.success(`Local account created on this device! Welcome, ${result.user.user_metadata?.username || username.trim()}.`)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to create account.'
      setErrorMsg(msg)
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    setSubmitting(true)
    try {
      const result = await loginAccount({
        identifier,
        password: loginPassword
      })

      if (!result.success || !result.user) {
        const msg = result.error || 'Invalid credentials.'
        setErrorMsg(msg)
        toast.error(msg)
        return
      }

      const signedCallsign =
        (result.user.user_metadata?.username as string | undefined) ||
        result.user.email?.split('@')[0] ||
        'Operative'
      saveOperativeProfile({ username: signedCallsign }, result.user.id)
      setSavedAccounts(listSavedAccounts())
      setIdentifier('')
      setLoginPassword('')
      setShowSwitchForm(false)
      toast.success(`Welcome back, ${signedCallsign}!`)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in.'
      setErrorMsg(msg)
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const handleSignOut = async () => {
    await logoutAccount()
    setShowSwitchForm(false)
    setMode('login')
    toast.info('Signed out of Tactical Command.')
  }

  const prefillAccountLogin = (acct: PublicAccountSummary) => {
    setMode('login')
    setIdentifier(acct.email)
    setLoginPassword('')
    setErrorMsg(null)
    setShowSwitchForm(true)
    setShowLocalForm(true)
  }

  const cloudRoster = globalOperatives.filter((g) => g.source === 'cloud')

  return (
    <div className="min-h-screen bg-slate-carbon text-white p-6">
      <header className="max-w-5xl mx-auto mb-8">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-4xl font-bold text-cyan-accent">LOG IN &amp; ACCOUNTS</h1>
          {cloudRoster.length > 0 && (
            <Badge variant="success" size="sm">
              {cloudRoster.length} Cloud Operative{cloudRoster.length === 1 ? '' : 's'}
            </Badge>
          )}
        </div>
        <p className="text-gray-400 mt-2">
          Sign in with Google to save progress across devices and appear on global rosters.
        </p>
      </header>

      <main className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {user && !showSwitchForm ? (
            <Card className="bg-gray-900 border-cyan-accent/40">
              {accountStatus.status === 'suspended' && (
                <div className="mb-4 px-4 py-3 rounded bg-red-950/70 border border-alert-red text-red-200 text-sm">
                  <strong>Account Suspended by Command:</strong>{' '}
                  {accountStatus.devNote || 'Combat deployment is currently restricted for this account.'}
                </div>
              )}

              {!isCloudAccount && (
                <div className="mb-4 px-4 py-3 rounded bg-amber-950/50 border border-amber-400/50 text-amber-100 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <span>
                    <strong>This-Device-Only Account:</strong> Progress on this local account is stored only in this browser and will not sync to other devices.
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    disabled={submitting}
                    onClick={handleGoogleSignIn}
                    className="shrink-0"
                  >
                    Switch to Google Cloud Sync
                  </Button>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gray-800">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-cyan-accent to-hazard-gold flex items-center justify-center text-2xl font-bold text-slate-950 shrink-0">
                    {activeCallsign.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-2xl font-bold text-white">{activeCallsign}</h2>
                      <Badge variant={isCloudAccount ? 'success' : 'warning'} size="sm">
                        {isCloudAccount ? 'Google Cloud Sync' : 'Browser-Local Only'}
                      </Badge>
                      {accountStatus.status === 'suspended' && (
                        <Badge variant="danger" size="sm">Suspended</Badge>
                      )}
                    </div>
                    <p className="text-xs font-mono text-cyan-accent font-semibold tabular-nums mt-0.5">
                      Level {Math.max(1, Math.floor(telemetry.level || 1))}
                    </p>
                    <p className="text-sm text-gray-400 mt-0.5">{user.email}</p>
                  </div>
                </div>

                <Button variant="danger" size="sm" onClick={handleSignOut}>
                  Sign Out
                </Button>
              </div>

              <div className="grid grid-cols-3 gap-3 my-6">
                <div className="bg-gray-800 rounded p-3 text-center">
                  <p className="text-xs text-gray-400">Runs</p>
                  <p className="text-xl font-bold text-white tabular-nums">{telemetry.total_games}</p>
                </div>
                <div className="bg-gray-800 rounded p-3 text-center">
                  <p className="text-xs text-gray-400">Best Wave</p>
                  <p className="text-xl font-bold text-cyan-accent tabular-nums">{telemetry.highest_wave}</p>
                </div>
                <div className="bg-gray-800 rounded p-3 text-center">
                  <p className="text-xs text-gray-400">Best Score</p>
                  <p className="text-xl font-bold text-hazard-gold tabular-nums">
                    {telemetry.highest_score.toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <Button variant="primary" onClick={() => navigate('/play')}>
                  Deploy Now
                </Button>
                <Button variant="secondary" onClick={() => navigate('/armory')}>
                  Open Armory
                </Button>
                <Button variant="secondary" onClick={() => navigate('/profile')}>
                  View Profile
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setShowSwitchForm(true)
                    setShowLocalForm(true)
                    setMode('login')
                  }}
                >
                  Switch Account
                </Button>
              </div>
            </Card>
          ) : (
            <Card className="bg-gray-900">
              <div className="p-5 rounded-xl bg-gradient-to-r from-cyan-950/80 via-slate-900 to-indigo-950/80 border border-cyan-400/50 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-cyan-200">
                        Sign in with Google (Cross-Device Cloud Sync)
                      </h2>
                      <Badge variant="success" size="sm">Recommended</Badge>
                    </div>
                    <p className="text-xs text-gray-300 mt-1 leading-relaxed">
                      Saves your Battle Coins, Armory gear, Hero unlocks, Arena progress, and leaderboard account across devices.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="primary"
                    disabled={submitting}
                    onClick={handleGoogleSignIn}
                    className="shrink-0"
                  >
                    {submitting ? 'Connecting Google...' : 'Continue with Google'}
                  </Button>
                </div>
              </div>

              {errorMsg && !showLocalForm && (
                <div className="mt-4 px-4 py-3 rounded bg-red-950/60 border border-alert-red text-red-200 text-sm">
                  {errorMsg}
                </div>
              )}

              <div className="mt-6 pt-5 border-t border-gray-800 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowLocalForm((prev) => !prev)
                    setErrorMsg(null)
                  }}
                  className="text-xs font-semibold text-gray-400 hover:text-cyan-accent transition-colors cursor-pointer"
                >
                  {showLocalForm
                    ? '▾ Hide Offline / Browser-Only Account Options'
                    : '▸ Use Offline / Browser-Only Account (Does Not Sync Across Devices)'}
                </button>

                {user && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowSwitchForm(false)}
                  >
                    Back to Active Account
                  </Button>
                )}
              </div>

              {showLocalForm && (
                <div className="mt-4 space-y-4">
                  <div className="px-4 py-3 rounded bg-amber-950/40 border border-amber-400/40 text-amber-100 text-xs leading-relaxed">
                    <strong>Offline Browser-Only Storage:</strong> Email/password accounts are saved only in this browser&apos;s local storage. They cannot be logged into or seen from other devices — use <strong>Continue with Google</strong> above for cross-device accounts.
                  </div>

                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={mode === 'login' ? 'primary' : 'secondary'}
                      onClick={() => {
                        setMode('login')
                        setErrorMsg(null)
                      }}
                    >
                      Log In (This Device)
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={mode === 'register' ? 'primary' : 'secondary'}
                      onClick={() => {
                        setMode('register')
                        setErrorMsg(null)
                      }}
                    >
                      Create Local Account
                    </Button>
                  </div>

                  {errorMsg && (
                    <div className="px-4 py-3 rounded bg-red-950/60 border border-alert-red text-red-200 text-sm">
                      {errorMsg}
                    </div>
                  )}

                  {mode === 'register' ? (
                    <form onSubmit={handleRegister} className="space-y-4">
                      <ValidatedInput
                        name="register_username"
                        label="Operative Callsign"
                        value={username}
                        onChange={setUsername}
                        placeholder="e.g. NovaStriker"
                        rules={[
                          { type: 'required', message: 'Callsign is required' },
                          { type: 'minLength', value: 3, message: 'At least 3 characters' },
                          { type: 'maxLength', value: 20, message: 'Maximum 20 characters' }
                        ]}
                      />

                      <ValidatedInput
                        name="register_email"
                        label="Email Address"
                        type="email"
                        value={email}
                        onChange={setEmail}
                        placeholder="operative@swarm.io"
                        rules={[{ type: 'required', message: 'Email is required' }]}
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <ValidatedInput
                          name="register_password"
                          label="Password"
                          type="password"
                          value={registerPassword}
                          onChange={setRegisterPassword}
                          placeholder="Minimum 6 characters"
                          rules={[
                            { type: 'required', message: 'Password is required' },
                            { type: 'minLength', value: 6, message: 'Minimum 6 characters' }
                          ]}
                        />

                        <ValidatedInput
                          name="register_confirm_password"
                          label="Confirm Password"
                          type="password"
                          value={confirmPassword}
                          onChange={setConfirmPassword}
                          placeholder="Re-enter password"
                          rules={[{ type: 'required', message: 'Please confirm your password' }]}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="register_hero"
                          className="block text-sm font-medium text-gray-300 mb-1"
                        >
                          Preferred Hero Unit
                        </label>
                        <select
                          id="register_hero"
                          value={favoriteHero}
                          onChange={(e) => setFavoriteHero(e.target.value)}
                          className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white focus:outline-none focus:border-cyan-accent"
                        >
                          {heroes.map((hero) => (
                            <option key={hero.id} value={hero.id}>
                              {hero.name} ({hero.archetype})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="pt-2">
                        <Button
                          type="submit"
                          variant="secondary"
                          disabled={submitting}
                          className="w-full"
                        >
                          {submitting ? 'Creating Account...' : 'Create Browser-Only Account'}
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <form onSubmit={handleLogin} className="space-y-4">
                      <ValidatedInput
                        name="login_identifier"
                        label="Email or Callsign (This Device)"
                        value={identifier}
                        onChange={setIdentifier}
                        placeholder="operative@swarm.io or NovaStriker"
                        rules={[{ type: 'required', message: 'Email or callsign is required' }]}
                      />

                      <ValidatedInput
                        name="login_password"
                        label="Password"
                        type="password"
                        value={loginPassword}
                        onChange={setLoginPassword}
                        placeholder="Enter your password"
                        rules={[{ type: 'required', message: 'Password is required' }]}
                      />

                      <div className="pt-2">
                        <Button
                          type="submit"
                          variant="secondary"
                          disabled={submitting}
                          className="w-full"
                        >
                          {submitting ? 'Signing In...' : 'Log In (This Device Only)'}
                        </Button>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card className="bg-gray-900">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-lg font-semibold text-cyan-accent">
                Global Cloud Accounts ({cloudRoster.length})
              </h3>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => navigate('/leaderboards')}
              >
                Roster →
              </Button>
            </div>
            {cloudRoster.length === 0 ? (
              <p className="text-sm text-gray-400">
                No cloud operative profiles synced yet. Sign in with Google to publish your account across devices.
              </p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {cloudRoster.slice(0, 12).map((acct) => {
                  const isMe = user?.id === acct.id
                  const heroName = heroes.find((h) => h.id === acct.favoriteHero)?.name || 'Vanguard Blade'
                  return (
                    <div
                      key={acct.id}
                      className={`p-2.5 rounded border ${
                        isMe
                          ? 'bg-cyan-accent/10 border-cyan-accent/60'
                          : 'bg-gray-800/75 border-gray-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate">
                            {acct.username}
                          </p>
                          <p className="text-[11px] text-gray-400 truncate">
                            Lv.{acct.level} · W{acct.highestWave} · {heroName}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-bold text-hazard-gold tabular-nums">
                            {acct.highestScore.toLocaleString()}
                          </p>
                          {isMe ? (
                            <Badge variant="success" size="sm">You</Badge>
                          ) : (
                            <Badge variant="secondary" size="sm">Cloud</Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </Card>

          <Card className="bg-gray-900">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-300 mb-3">
              Saved Local Accounts ({savedAccounts.length})
            </h3>
            {savedAccounts.length === 0 ? (
              <p className="text-xs text-gray-400">
                No local accounts on this browser yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {savedAccounts.map((acct) => {
                  const isCurrent = user?.id === acct.id
                  const heroName = heroes.find((h) => h.id === acct.favoriteHero)?.name || 'Vanguard Blade'
                  const isFbCurrent = firebaseUser?.uid === acct.id
                  return (
                    <div
                      key={acct.id}
                      className={`p-3 rounded border ${
                        isCurrent
                          ? 'bg-cyan-accent/10 border-cyan-accent/60'
                          : 'bg-gray-800/80 border-gray-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-white truncate">{acct.username}</p>
                          <p className="text-xs text-gray-400 truncate">{acct.email}</p>
                          <p className="text-xs text-gray-500 mt-0.5">{heroName}</p>
                        </div>
                        {isCurrent ? (
                          <Badge variant="success" size="sm">Online</Badge>
                        ) : isFbCurrent ? (
                          <Badge variant="secondary" size="sm">Google</Badge>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() => prefillAccountLogin(acct)}
                          >
                            Log In
                          </Button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </Card>

          <Card className="bg-gray-900">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-hazard-gold mb-2">
              Cross-Device Sync Info
            </h3>
            <ul className="text-xs text-gray-300 space-y-2">
              <li>• Sign in with Google on any device to sync Coins, Armory gear, Hero unlocks &amp; Arena progress</li>
              <li>• Cloud Operatives appear globally across all devices in Rankings → Global Accounts</li>
              <li>• Guest progress is automatically migrated the first time you sign in with Google</li>
            </ul>
          </Card>
        </div>
      </main>
    </div>
  )
}

export default LoginView
