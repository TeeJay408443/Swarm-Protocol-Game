/**
 * Developer Panel Overlay
 * Strictly visible and accessible ONLY when signed in as 408443@guhsd.net.
 */

import React, { useEffect, useMemo, useState } from 'react'
import { useSupabase } from '../../hooks/useSupabase'
import { useToast } from './ToastContainer'
import { signInWithGoogle } from '../../services/auth'
import { SHOP_CATALOG, useShopState } from '../../services/shop'
import { UNLOCKABLE_HEROES } from '../../config/unlockableHeroes'
import {
  DEV_AUTHORIZED_EMAIL,
  dispatchDevAction,
  grantDevCoins,
  isDevAuthorizedEmail,
  resetDevSettings,
  updateDevSettings,
  useDevSettings
} from '../../services/devTools'
import {
  devDeleteAccountScores,
  devDeleteCloudAccount,
  devGiftGearToAccount,
  devModifyAccountCoins,
  devRenameAccount,
  devResetAccountStats,
  devSendRemoteCommand,
  devSetAccountStatus,
  devUnlockHeroForAccount,
  fetchGlobalOperatives,
  subscribeGlobalOperatives,
  type GlobalOperativeSummary
} from '../../services/cloudSync'
import {
  DEV_SPAWNABLE_ENEMIES,
  getDevSpawnableEnemyById,
  AVATAR_OF_EMPTINESS_ID,
  SECRET_DEVOURER_OF_GODS_ID
} from '../../config/arenas'
import { EXO_MECHS_ENCOUNTER_ID } from '../../config/exoMechs'
import { TWIN_HAND_BOSS_ID } from '../../config/twinHandBoss'
import {
  EXO_MECH_WIKI_AUDIO_ATTRIBUTION,
  EXO_MECH_WIKI_SOUND_CUES
} from '../../services/AudioService'

const DAMAGE_PRESETS = [1, 2, 5, 10, 50, 100, 1000]
const HEALTH_MULT_PRESETS = [1, 2, 5, 10]
const COIN_PRESETS = [1000, 10000, 100000]
const SPAWN_COUNT_PRESETS = [1, 5, 10]

type DevPanelTab = 'combat' | 'accounts'

export const DevPanel: React.FC = () => {
  const { user, firebaseUser } = useSupabase()
  const toast = useToast()
  const { authorized, settings, runStatus } = useDevSettings(user?.email)
  const { shopState } = useShopState(user?.id)

  const [isOpen, setIsOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<DevPanelTab>('combat')
  const [coinInput, setCoinInput] = useState('5000')
  const [damageInput, setDamageInput] = useState(String(settings.damageMultiplier))
  const [customHealthInput, setCustomHealthInput] = useState('1000')
  const [waveInput, setWaveInput] = useState('15')
  const [selectedEnemyId, setSelectedEnemyId] = useState<string>(
    DEV_SPAWNABLE_ENEMIES[0]?.id || 'ene_01'
  )
  const [spawnCount, setSpawnCount] = useState<number>(1)

  // Global accounts state
  const [accounts, setAccounts] = useState<GlobalOperativeSummary[]>([])
  const [accountSearch, setAccountSearch] = useState('')
  const [selectedAccountId, setSelectedAccountId] = useState<string>('')
  const [acctLoading, setAcctLoading] = useState(false)
  const [acctBusy, setAcctBusy] = useState(false)
  const [acctCoinInput, setAcctCoinInput] = useState('10000')
  const [acctRenameInput, setAcctRenameInput] = useState('')
  const [acctGearId, setAcctGearId] = useState<string>(SHOP_CATALOG[0]?.id || '')
  const [acctGearStars, setAcctGearStars] = useState<number>(0)
  const [acctHeroId, setAcctHeroId] = useState<string>(UNLOCKABLE_HEROES[0]?.id || 'hero_07')
  const [acctNoteInput, setAcctNoteInput] = useState('')
  const [broadcastMsgInput, setBroadcastMsgInput] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const isDevSession = Boolean(user && authorized && isDevAuthorizedEmail(user.email))

  useEffect(() => {
    if (!isOpen || !isDevSession) return

    let active = true
    setAcctLoading(true)
    fetchGlobalOperatives(true)
      .then((list) => {
        if (active) setAccounts(list)
      })
      .finally(() => {
        if (active) setAcctLoading(false)
      })

    const unsub = subscribeGlobalOperatives(true, (list) => {
      if (active) {
        setAccounts(list)
        setAcctLoading(false)
      }
    })

    return () => {
      active = false
      unsub()
    }
  }, [isOpen, isDevSession, firebaseUser?.uid])

  useEffect(() => {
    if (accounts.length === 0) {
      setSelectedAccountId('')
      return
    }
    if (!selectedAccountId || !accounts.some((a) => a.id === selectedAccountId)) {
      setSelectedAccountId(accounts[0].id)
    }
  }, [accounts, selectedAccountId])

  const selectedAccount = useMemo(
    () => accounts.find((a) => a.id === selectedAccountId) || null,
    [accounts, selectedAccountId]
  )

  useEffect(() => {
    if (selectedAccount) {
      setAcctRenameInput(selectedAccount.username)
      setAcctNoteInput(selectedAccount.devNote)
      setConfirmDeleteId(null)
    }
  }, [selectedAccount?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const filteredAccounts = useMemo(() => {
    const q = accountSearch.trim().toLowerCase()
    if (!q) return accounts
    return accounts.filter(
      (a) =>
        a.username.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q)
    )
  }, [accounts, accountSearch])

  // Strict authorization gate: never render or expose Dev Panel to any other user/guest
  if (!isDevSession || !user) {
    return null
  }

  const refreshAccountsNow = async () => {
    setAcctLoading(true)
    try {
      const list = await fetchGlobalOperatives(true)
      setAccounts(list)
      toast.info(`Synced ${list.length} operative account${list.length === 1 ? '' : 's'}`)
    } finally {
      setAcctLoading(false)
    }
  }

  const runAccountOp = async (
    op: () => Promise<{ success: boolean; message?: string; error?: string }>
  ) => {
    setAcctBusy(true)
    try {
      const res = await op()
      if (res.success) {
        toast.success(res.message || 'Account updated')
        const refreshed = await fetchGlobalOperatives(true)
        setAccounts(refreshed)
      } else if (res.error) {
        toast.error(res.error)
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Account action failed')
    } finally {
      setAcctBusy(false)
    }
  }

  const handleConnectGoogleAdmin = async () => {
    const res = await signInWithGoogle()
    if (res.success) {
      toast.success('Connected Google Admin cloud sync')
    } else if (res.error) {
      toast.error(res.error)
    }
  }

  const handleGrantCoins = (amount: number) => {
    const res = grantDevCoins(user.id, user.email, amount)
    if (res.success) {
      toast.success(`Dev: +${amount.toLocaleString()} Battle Coins granted`)
    } else if (res.error) {
      toast.error(res.error)
    }
  }

  const handleSetDamageMultiplier = (mult: number) => {
    const safeMult = Math.max(1, Math.min(10000, Number(mult) || 1))
    setDamageInput(String(safeMult))
    const res = updateDevSettings(user.email, { damageMultiplier: safeMult })
    if (res.success) {
      toast.info(`Dev: Damage Multiplier set to ${res.settings.damageMultiplier}x`)
    }
  }

  const handleSetHealthMultiplier = (mult: number) => {
    const safeMult = Math.max(1, Math.min(1000, Number(mult) || 1))
    const res = updateDevSettings(user.email, { healthMultiplier: safeMult })
    if (res.success) {
      dispatchDevAction(user.email, { type: 'apply_health_multiplier', multiplier: safeMult })
      toast.info(`Dev: Max Health Multiplier set to ${res.settings.healthMultiplier}x`)
    }
  }

  const handleWaveJump = (mode: 'delta' | 'set', value: number) => {
    const target = Math.max(1, Math.floor(value))
    if (runStatus.isInRun) {
      dispatchDevAction(user.email, { type: 'skip_wave', mode, value })
      toast.success(
        mode === 'delta'
          ? `Dev: Skipped +${value} wave${value > 1 ? 's' : ''}`
          : `Dev: Warped to Wave ${target}`
      )
    } else if (mode === 'set') {
      updateDevSettings(user.email, { startingWaveOverride: target })
      toast.info(`Dev: Next run will start on Wave ${target}`)
    } else {
      const nextWave = Math.max(1, settings.startingWaveOverride + value)
      updateDevSettings(user.email, { startingWaveOverride: nextWave })
      toast.info(`Dev: Starting Wave set to ${nextWave}`)
    }
  }

  const selectedSpawnOption = getDevSpawnableEnemyById(selectedEnemyId) || DEV_SPAWNABLE_ENEMIES[0]

  const handleSpawnEnemy = (enemyId: string, requestedCount = 1) => {
    if (!runStatus.isInRun) {
      toast.warning('Start an Arena run first to spawn enemies.')
      return
    }
    const target = getDevSpawnableEnemyById(enemyId)
    if (!target) return
    const safeCount = target.isBoss ? 1 : Math.max(1, Math.min(25, Math.floor(requestedCount)))
    const res = dispatchDevAction(user.email, {
      type: 'spawn_enemy',
      enemyId: target.id,
      count: safeCount
    })
    if (res.success) {
      if (target.isSecretDevOnly) {
        setIsOpen(false)
      } else {
        toast.success(
          `Dev: Spawned ${safeCount > 1 ? `${safeCount}× ` : ''}${target.name}`
        )
      }
    } else if (res.error) {
      toast.error(res.error)
    }
  }

  return (
    <>
      {/* Floating Dev Trigger Button (bottom-left so it never overlaps audio/D-pad) */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="fixed bottom-4 left-4 z-50 px-3.5 py-2 rounded-full bg-slate-950/95 hover:bg-slate-900 border-2 border-emerald-400 text-emerald-300 font-mono font-bold text-xs shadow-[0_0_20px_rgba(52,211,153,0.35)] flex items-center gap-2 transition-all cursor-pointer"
        aria-label="Open Developer Panel"
        title={`Developer Console (${DEV_AUTHORIZED_EMAIL})`}
      >
        <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
        <span>DEV PANEL</span>
        {settings.damageMultiplier > 1 && (
          <span className="text-amber-300">{settings.damageMultiplier}x DMG</span>
        )}
        {settings.godMode && <span className="text-cyan-300">GOD</span>}
      </button>

      {isOpen && (
        <div
          className={`fixed bottom-16 left-4 z-50 ${
            activeTab === 'accounts' ? 'w-[410px]' : 'w-[360px]'
          } max-w-[calc(100vw-2rem)] max-h-[82vh] overflow-y-auto bg-slate-950/95 backdrop-blur-md border-2 border-emerald-400/80 rounded-2xl shadow-[0_0_40px_rgba(16,185,129,0.28)] p-4 text-white`}
          role="dialog"
          aria-label="Developer Control Panel"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-2 pb-3 mb-3 border-b border-slate-800">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-widest text-emerald-400">
                Authorized Dev Console
              </div>
              <h3 className="text-base font-extrabold text-white leading-tight">
                {user.email}
              </h3>
              <div className="text-[11px] text-slate-400 mt-0.5 font-mono">
                {runStatus.isInRun
                  ? `ACTIVE RUN • WAVE ${runStatus.currentWave} (${runStatus.areaId})`
                  : `STANDBY • START WAVE ${settings.startingWaveOverride}`}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="px-2 py-1 text-xs rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold"
              aria-label="Close Developer Panel"
            >
              ✕
            </button>
          </div>

          {/* Panel Mode Switcher */}
          <div className="grid grid-cols-2 gap-1.5 mb-3 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('combat')}
              className={`px-2.5 py-1.5 rounded-lg font-bold border transition-colors ${
                activeTab === 'combat'
                  ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                  : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              Combat &amp; Overrides
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('accounts')}
              className={`px-2.5 py-1.5 rounded-lg font-bold border transition-colors ${
                activeTab === 'accounts'
                  ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                  : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              Accounts ({accounts.length})
            </button>
          </div>

          {activeTab === 'combat' ? (
            <div className="space-y-4 text-xs">
              {/* 1. Coins Injector */}
              <section className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-300 uppercase tracking-wider">
                    1. Battle Coins
                  </span>
                  <span className="font-mono text-amber-200">
                    Wallet: {shopState.balance.toLocaleString()}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {COIN_PRESETS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => handleGrantCoins(amt)}
                      className="px-2 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-amber-200 font-mono font-bold transition-colors"
                    >
                      +{(amt / 1000).toLocaleString()}K
                    </button>
                  ))}
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    min={1}
                    value={coinInput}
                    onChange={(e) => setCoinInput(e.target.value)}
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono focus:outline-none focus:border-amber-400"
                    placeholder="Amount"
                    aria-label="Custom coin grant amount"
                  />
                  <button
                    type="button"
                    onClick={() => handleGrantCoins(Math.max(1, Number(coinInput) || 0))}
                    className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold transition-colors"
                  >
                    Give Coins
                  </button>
                </div>
              </section>

              {/* 2. Damage Multiplier */}
              <section className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-rose-300 uppercase tracking-wider">
                    2. Damage Multiplier
                  </span>
                  <span className="font-mono font-bold text-rose-200">
                    {settings.damageMultiplier}x
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {DAMAGE_PRESETS.map((mult) => (
                    <button
                      key={mult}
                      type="button"
                      onClick={() => handleSetDamageMultiplier(mult)}
                      className={`px-2 py-1 rounded-lg font-mono font-bold border transition-colors ${
                        settings.damageMultiplier === mult
                          ? 'bg-rose-500 text-white border-rose-300'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                      }`}
                    >
                      {mult}x
                    </button>
                  ))}
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    step="0.5"
                    value={damageInput}
                    onChange={(e) => setDamageInput(e.target.value)}
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono focus:outline-none focus:border-rose-400"
                    aria-label="Custom damage multiplier"
                  />
                  <button
                    type="button"
                    onClick={() => handleSetDamageMultiplier(Number(damageInput))}
                    className="px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-extrabold transition-colors"
                  >
                    Apply DMG
                  </button>
                </div>
              </section>

              {/* 3. Health Controls */}
              <section className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-300 uppercase tracking-wider">
                    3. Health &amp; God Mode
                  </span>
                  <span className="font-mono text-emerald-200">
                    Max HP: {settings.healthMultiplier}x
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      dispatchDevAction(user.email, { type: 'heal_full' })
                      toast.success('Dev: Restored 100% HP')
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-200 font-bold"
                  >
                    Full Heal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const nextGod = !settings.godMode
                      updateDevSettings(user.email, { godMode: nextGod })
                      toast.info(`Dev: Invincibility ${nextGod ? 'ENABLED' : 'DISABLED'}`)
                    }}
                    className={`px-2.5 py-1.5 rounded-lg font-bold border transition-colors ${
                      settings.godMode
                        ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                    }`}
                  >
                    {settings.godMode ? 'God Mode: ON' : 'God Mode: OFF'}
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {HEALTH_MULT_PRESETS.map((mult) => (
                    <button
                      key={mult}
                      type="button"
                      onClick={() => handleSetHealthMultiplier(mult)}
                      className={`px-2.5 py-1 rounded-lg font-mono font-bold border transition-colors ${
                        settings.healthMultiplier === mult
                          ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                      }`}
                    >
                      {mult}x HP
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      const bonus = Math.max(1, Number(customHealthInput) || 500)
                      dispatchDevAction(user.email, { type: 'add_max_health', amount: bonus })
                      toast.success(`Dev: +${bonus} Max & Current HP`)
                    }}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600/30 hover:bg-emerald-600/50 border border-emerald-400/50 text-emerald-200 font-bold"
                  >
                    +Max HP
                  </button>
                </div>

                <div className="flex gap-1.5">
                  <input
                    type="number"
                    min={1}
                    value={customHealthInput}
                    onChange={(e) => setCustomHealthInput(e.target.value)}
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono focus:outline-none focus:border-emerald-400"
                    aria-label="Custom health value"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const amt = Math.max(1, Number(customHealthInput) || 100)
                      dispatchDevAction(user.email, { type: 'set_health', amount: amt })
                      toast.info(`Dev: Health set to ${amt}`)
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold transition-colors"
                  >
                    Set HP
                  </button>
                </div>
              </section>

              {/* 4. Wave Skips */}
              <section className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-cyan-300 uppercase tracking-wider">
                    4. Wave Skips
                  </span>
                  <span className="font-mono text-cyan-200">
                    {runStatus.isInRun ? `Now: W${runStatus.currentWave}` : `Start: W${settings.startingWaveOverride}`}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleWaveJump('delta', 1)}
                    className="px-2.5 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/50 text-cyan-200 font-bold"
                  >
                    +1 Wave
                  </button>
                  <button
                    type="button"
                    onClick={() => handleWaveJump('delta', 5)}
                    className="px-2.5 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/50 text-cyan-200 font-bold"
                  >
                    +5 Waves
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[5, 10, 15, 20, 21].map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => handleWaveJump('set', w)}
                      className={`px-2 py-1 rounded-lg font-mono font-bold border transition-colors ${
                        w === 15 || w === 20
                          ? 'bg-amber-500/25 hover:bg-amber-500/40 text-amber-200 border-amber-400/60'
                          : w >= 21
                            ? 'bg-purple-500/25 hover:bg-purple-500/40 text-purple-200 border-purple-400/60'
                            : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                      }`}
                    >
                      W{w}
                    </button>
                  ))}
                </div>

                <div className="flex gap-1.5">
                  <input
                    type="number"
                    min={1}
                    max={999}
                    value={waveInput}
                    onChange={(e) => setWaveInput(e.target.value)}
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono focus:outline-none focus:border-cyan-400"
                    aria-label="Target wave number"
                  />
                  <button
                    type="button"
                    onClick={() => handleWaveJump('set', Math.max(1, Number(waveInput) || 1))}
                    className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold transition-colors"
                  >
                    Skip to Wave
                  </button>
                </div>
              </section>

              {/* 5. Spawn Enemy & Secret Calamity Boss */}
              <section className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-fuchsia-300 uppercase tracking-wider">
                    5. Spawn Enemy
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    {runStatus.isInRun ? 'Arena Ready' : 'Requires Active Run'}
                  </span>
                </div>

                <select
                  value={selectedEnemyId}
                  onChange={(e) => {
                    const nextId = e.target.value
                    setSelectedEnemyId(nextId)
                    const nextOpt = getDevSpawnableEnemyById(nextId)
                    if (nextOpt?.isBoss) setSpawnCount(1)
                  }}
                  aria-label="Select enemy to spawn"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-fuchsia-400"
                >
                  {(['Area 1', 'Area 2', 'Area 3', 'Bosses', 'Secret Boss'] as const).map((group) => (
                    <optgroup key={group} label={group}>
                      {DEV_SPAWNABLE_ENEMIES.filter((item) => item.group === group).map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name} ({item.category})
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>

                <div className="flex items-center gap-1.5">
                  {!selectedSpawnOption.isBoss &&
                    SPAWN_COUNT_PRESETS.map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setSpawnCount(cnt)}
                        className={`px-2 py-1.5 rounded-lg font-mono font-bold border transition-colors ${
                          spawnCount === cnt
                            ? 'bg-fuchsia-500 text-slate-950 border-fuchsia-300'
                            : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                        }`}
                      >
                        {cnt}x
                      </button>
                    ))}
                  <button
                    type="button"
                    onClick={() => handleSpawnEnemy(selectedEnemyId, spawnCount)}
                    className="flex-1 px-3 py-1.5 rounded-lg bg-fuchsia-500 hover:bg-fuchsia-400 text-slate-950 font-extrabold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Spawn {selectedSpawnOption.isBoss ? 'Boss' : `${spawnCount}x Enemy`}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleSpawnEnemy(EXO_MECHS_ENCOUNTER_ID, 1)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 hover:bg-slate-900 border border-rose-400/70 text-rose-200 font-bold tracking-wide transition-colors cursor-pointer whitespace-nowrap"
                >
                  Summon Exo Mechs (Secret Encounter)
                </button>
                <div className="rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-[10px] leading-relaxed text-slate-400">
                  <div>
                    Audio: <a
                      href={EXO_MECH_WIKI_AUDIO_ATTRIBUTION.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-cyan-300 underline underline-offset-2"
                    >
                      {EXO_MECH_WIKI_AUDIO_ATTRIBUTION.credit}
                    </a>
                    {' · '}
                    <a
                      href={EXO_MECH_WIKI_AUDIO_ATTRIBUTION.licenseUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-cyan-300 underline underline-offset-2"
                    >
                      {EXO_MECH_WIKI_AUDIO_ATTRIBUTION.license}
                    </a>
                    {' · Non-commercial use · Share adaptations alike'}
                  </div>
                  <div className="mt-1 flex max-h-12 flex-wrap gap-x-2 overflow-y-auto">
                    {[...new Set(Object.values(EXO_MECH_WIKI_SOUND_CUES))].map((file) => (
                      <a
                        key={file}
                        href={`https://calamitymod.wiki.gg/wiki/File:${encodeURIComponent(file)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-slate-500 underline underline-offset-2 hover:text-cyan-300"
                      >
                        {file}
                      </a>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleSpawnEnemy(SECRET_DEVOURER_OF_GODS_ID, 1)}
                  className="w-full px-3 py-2 rounded-lg bg-gradient-to-r from-cyan-950 via-indigo-950 to-fuchsia-950 hover:from-cyan-900 hover:to-fuchsia-900 border border-cyan-400/70 text-cyan-200 font-bold tracking-wide transition-colors cursor-pointer whitespace-nowrap"
                >
                  Summon Devourer of Gods (Secret Boss)
                </button>
                <button
                  type="button"
                  onClick={() => handleSpawnEnemy(AVATAR_OF_EMPTINESS_ID, 1)}
                  className="w-full px-3 py-2 rounded-lg bg-gradient-to-r from-rose-950 via-slate-950 to-violet-950 hover:from-rose-900 hover:to-violet-900 border border-rose-400/70 text-rose-100 font-bold tracking-wide transition-colors cursor-pointer whitespace-nowrap"
                >
                  Summon Avatar of Emptiness (Secret Boss)
                </button>
                <button
                  type="button"
                  onClick={() => handleSpawnEnemy(TWIN_HAND_BOSS_ID, 1)}
                  className="w-full px-3 py-2 rounded-lg bg-gradient-to-r from-rose-950 via-slate-950 to-amber-950 hover:from-rose-900 hover:to-amber-900 border border-amber-400/70 text-amber-100 font-bold tracking-wide transition-colors cursor-pointer whitespace-nowrap"
                >
                  Summon Archon Malakor (Twin-Hand Boss)
                </button>
              </section>

              {/* Footer Reset */}
              <div className="flex justify-between items-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    resetDevSettings(user.email)
                    dispatchDevAction(user.email, { type: 'apply_health_multiplier', multiplier: 1 })
                    setDamageInput('1')
                    toast.info('Dev overrides reset to defaults')
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                >
                  Reset Defaults
                </button>
                <span className="text-[10px] font-mono text-slate-500">
                  Restricted: {DEV_AUTHORIZED_EMAIL}
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              {(!firebaseUser || !firebaseUser.emailVerified) && (
                <div className="rounded-xl border border-amber-400/50 bg-amber-950/35 p-2.5 space-y-2">
                  <p className="text-[11px] text-amber-200 leading-snug">
                    Google Firebase session is not connected yet. Sign in with Google ({DEV_AUTHORIZED_EMAIL}) to read private emails and modify accounts on other devices.
                  </p>
                  <button
                    type="button"
                    onClick={handleConnectGoogleAdmin}
                    className="w-full px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold transition-colors"
                  >
                    Connect Google Admin Sync
                  </button>
                </div>
              )}

              {/* Search & Refresh */}
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={accountSearch}
                  onChange={(e) => setAccountSearch(e.target.value)}
                  placeholder="Search callsign, email, or UID..."
                  aria-label="Search accounts"
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-cyan-400"
                />
                <button
                  type="button"
                  onClick={refreshAccountsNow}
                  disabled={acctLoading}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-cyan-200 font-bold"
                >
                  {acctLoading ? '...' : 'Sync'}
                </button>
              </div>

              {/* Accounts List */}
              <div className="max-h-40 overflow-y-auto space-y-1.5 pr-0.5">
                {filteredAccounts.length === 0 ? (
                  <div className="text-center py-4 text-slate-400 bg-slate-900/70 rounded-xl border border-slate-800">
                    No operative accounts matched.
                  </div>
                ) : (
                  filteredAccounts.map((acct) => {
                    const isSelected = acct.id === selectedAccountId
                    return (
                      <button
                        key={acct.id}
                        type="button"
                        onClick={() => setSelectedAccountId(acct.id)}
                        className={`w-full text-left p-2 rounded-xl border transition-colors ${
                          isSelected
                            ? 'bg-cyan-950/60 border-cyan-400'
                            : 'bg-slate-900/80 hover:bg-slate-800/80 border-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-white truncate">{acct.username}</span>
                          <div className="flex items-center gap-1 shrink-0">
                            <span
                              className={`text-[9px] font-mono px-1.5 py-0.5 rounded uppercase ${
                                acct.source === 'cloud'
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                                  : 'bg-slate-800 text-slate-300 border border-slate-600'
                              }`}
                            >
                              {acct.source}
                            </span>
                            {acct.status === 'suspended' && (
                              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-rose-500/25 text-rose-200 border border-rose-400/50">
                                SUSPENDED
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400 mt-0.5">
                          <span className="truncate font-mono">{acct.email || acct.id}</span>
                          <span className="text-amber-300 font-mono shrink-0">
                            {acct.balance.toLocaleString()}c
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                          Best {acct.highestScore.toLocaleString()} · W{acct.highestWave} · {acct.totalGames} runs
                        </div>
                      </button>
                    )
                  })
                )}
              </div>

              {/* Selected Account Interactions */}
              {selectedAccount && (
                <div className="space-y-3 pt-2 border-t border-slate-800">
                  <div className="bg-slate-900/90 border border-slate-700 rounded-xl p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="font-bold text-cyan-200 text-sm">{selectedAccount.username}</div>
                        <div className="text-[10px] font-mono text-slate-400 truncate max-w-[230px]">
                          {selectedAccount.email || selectedAccount.id}
                        </div>
                      </div>
                      <div className="text-right font-mono">
                        <div className="text-amber-300 font-bold">{selectedAccount.balance.toLocaleString()}c</div>
                        <div className="text-[10px] text-slate-400">Lv.{selectedAccount.level}</div>
                      </div>
                    </div>
                  </div>

                  {/* Coins Management */}
                  <section className="bg-slate-900/90 border border-slate-800 rounded-xl p-2.5 space-y-2">
                    <div className="font-bold text-amber-300 uppercase tracking-wider text-[11px]">
                      Coins Interaction
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {COIN_PRESETS.map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          disabled={acctBusy}
                          onClick={() =>
                            runAccountOp(() =>
                              devModifyAccountCoins(selectedAccount, user.email, 'add', amt)
                            )
                          }
                          className="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-amber-200 font-mono font-bold"
                        >
                          +{(amt / 1000).toLocaleString()}K
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-1">
                      <input
                        type="number"
                        min={0}
                        value={acctCoinInput}
                        onChange={(e) => setAcctCoinInput(e.target.value)}
                        aria-label="Target account coin amount"
                        className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono"
                      />
                      <button
                        type="button"
                        disabled={acctBusy}
                        onClick={() =>
                          runAccountOp(() =>
                            devModifyAccountCoins(
                              selectedAccount,
                              user.email,
                              'add',
                              Math.max(1, Number(acctCoinInput) || 0)
                            )
                          )
                        }
                        className="px-2 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold"
                      >
                        Give
                      </button>
                      <button
                        type="button"
                        disabled={acctBusy}
                        onClick={() =>
                          runAccountOp(() =>
                            devModifyAccountCoins(
                              selectedAccount,
                              user.email,
                              'deduct',
                              Math.max(1, Number(acctCoinInput) || 0)
                            )
                          )
                        }
                        className="px-2 py-1 rounded-lg bg-rose-500/80 hover:bg-rose-400 text-white font-bold"
                      >
                        Take
                      </button>
                      <button
                        type="button"
                        disabled={acctBusy}
                        onClick={() =>
                          runAccountOp(() =>
                            devModifyAccountCoins(
                              selectedAccount,
                              user.email,
                              'set',
                              Math.max(0, Number(acctCoinInput) || 0)
                            )
                          )
                        }
                        className="px-2 py-1 rounded-lg bg-slate-700 hover:bg-slate-600 text-white font-bold"
                      >
                        Set
                      </button>
                    </div>
                  </section>

                  {/* Rename Callsign */}
                  <section className="bg-slate-900/90 border border-slate-800 rounded-xl p-2.5 space-y-1.5">
                    <div className="font-bold text-cyan-300 uppercase tracking-wider text-[11px]">
                      Callsign Rename
                    </div>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        maxLength={24}
                        value={acctRenameInput}
                        onChange={(e) => setAcctRenameInput(e.target.value)}
                        aria-label="New operative callsign"
                        className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-white"
                      />
                      <button
                        type="button"
                        disabled={acctBusy}
                        onClick={() =>
                          runAccountOp(() =>
                            devRenameAccount(selectedAccount, user.email, acctRenameInput)
                          )
                        }
                        className="px-2.5 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold"
                      >
                        Rename
                      </button>
                    </div>
                  </section>

                  {/* Gift Gear & Unlock Hero */}
                  <section className="bg-slate-900/90 border border-slate-800 rounded-xl p-2.5 space-y-2">
                    <div className="font-bold text-purple-300 uppercase tracking-wider text-[11px]">
                      Gift Gear &amp; Unlock Heroes
                    </div>
                    <div className="flex gap-1.5">
                      <select
                        value={acctGearId}
                        onChange={(e) => setAcctGearId(e.target.value)}
                        aria-label="Select gear to gift"
                        className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-white"
                      >
                        {SHOP_CATALOG.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name} ({item.rarity})
                          </option>
                        ))}
                      </select>
                      <select
                        value={acctGearStars}
                        onChange={(e) => setAcctGearStars(Number(e.target.value))}
                        aria-label="Gift gear stars"
                        className="w-14 px-1.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-amber-300 font-mono"
                      >
                        {[0, 1, 2, 3, 4, 5].map((s) => (
                          <option key={s} value={s}>
                            {s}★
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={acctBusy}
                        onClick={() =>
                          runAccountOp(() =>
                            devGiftGearToAccount(selectedAccount, user.email, acctGearId, acctGearStars)
                          )
                        }
                        className="px-2.5 py-1 rounded-lg bg-purple-500 hover:bg-purple-400 text-white font-bold shrink-0"
                      >
                        Gift
                      </button>
                    </div>

                    <div className="flex gap-1.5">
                      <select
                        value={acctHeroId}
                        onChange={(e) => setAcctHeroId(e.target.value)}
                        aria-label="Select hero to unlock"
                        className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-white"
                      >
                        {UNLOCKABLE_HEROES.map((hero) => (
                          <option key={hero.id} value={hero.id}>
                            {hero.name} ({hero.archetype})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={acctBusy}
                        onClick={() =>
                          runAccountOp(() =>
                            devUnlockHeroForAccount(selectedAccount, user.email, acctHeroId)
                          )
                        }
                        className="px-2.5 py-1 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white font-bold shrink-0"
                      >
                        Unlock Hero
                      </button>
                    </div>
                  </section>

                  {/* Live Combat & Broadcast */}
                  <section className="bg-slate-900/90 border border-slate-800 rounded-xl p-2.5 space-y-2">
                    <div className="font-bold text-emerald-300 uppercase tracking-wider text-[11px]">
                      Live Boost &amp; Broadcast
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      <button
                        type="button"
                        disabled={acctBusy}
                        onClick={() =>
                          runAccountOp(() =>
                            devSendRemoteCommand(selectedAccount, user.email, 'heal_full', 0)
                          )
                        }
                        className="px-1.5 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-200 font-bold"
                      >
                        Heal
                      </button>
                      <button
                        type="button"
                        disabled={acctBusy}
                        onClick={() =>
                          runAccountOp(() =>
                            devSendRemoteCommand(selectedAccount, user.email, 'add_max_health', 500)
                          )
                        }
                        className="px-1.5 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-200 font-bold"
                      >
                        +500 HP
                      </button>
                      <button
                        type="button"
                        disabled={acctBusy}
                        onClick={() =>
                          runAccountOp(() =>
                            devSendRemoteCommand(selectedAccount, user.email, 'skip_wave', 15)
                          )
                        }
                        className="px-1.5 py-1 rounded bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/50 text-cyan-200 font-bold"
                      >
                        W15
                      </button>
                      <button
                        type="button"
                        disabled={acctBusy}
                        onClick={() =>
                          runAccountOp(() =>
                            devSendRemoteCommand(selectedAccount, user.email, 'skip_wave', 20)
                          )
                        }
                        className="px-1.5 py-1 rounded bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/50 text-cyan-200 font-bold"
                      >
                        W20
                      </button>
                    </div>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        maxLength={180}
                        value={broadcastMsgInput}
                        onChange={(e) => setBroadcastMsgInput(e.target.value)}
                        placeholder="Send alert toast to account..."
                        aria-label="Broadcast alert message"
                        className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-white"
                      />
                      <button
                        type="button"
                        disabled={acctBusy || !broadcastMsgInput.trim()}
                        onClick={() => {
                          const msg = broadcastMsgInput.trim()
                          setBroadcastMsgInput('')
                          runAccountOp(() =>
                            devSendRemoteCommand(
                              selectedAccount,
                              user.email,
                              'broadcast_message',
                              0,
                              msg
                            )
                          )
                        }}
                        className="px-2.5 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-bold"
                      >
                        Alert
                      </button>
                    </div>
                  </section>

                  {/* Moderation & Cleanup */}
                  <section className="bg-slate-900/90 border border-rose-900/50 rounded-xl p-2.5 space-y-2">
                    <div className="font-bold text-rose-300 uppercase tracking-wider text-[11px]">
                      Moderation &amp; Cleanup
                    </div>
                    <input
                      type="text"
                      maxLength={180}
                      value={acctNoteInput}
                      onChange={(e) => setAcctNoteInput(e.target.value)}
                      placeholder="Command reason / dev note (optional)"
                      aria-label="Moderation note"
                      className="w-full px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-white"
                    />
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        disabled={acctBusy}
                        onClick={() =>
                          runAccountOp(() =>
                            devSetAccountStatus(
                              selectedAccount,
                              user.email,
                              selectedAccount.status === 'suspended' ? 'active' : 'suspended',
                              acctNoteInput
                            )
                          )
                        }
                        className={`px-2 py-1.5 rounded-lg font-bold border ${
                          selectedAccount.status === 'suspended'
                            ? 'bg-emerald-500/20 hover:bg-emerald-500/35 border-emerald-400/60 text-emerald-200'
                            : 'bg-rose-500/20 hover:bg-rose-500/35 border-rose-400/60 text-rose-200'
                        }`}
                      >
                        {selectedAccount.status === 'suspended' ? 'Unsuspend' : 'Suspend'}
                      </button>
                      <button
                        type="button"
                        disabled={acctBusy}
                        onClick={() =>
                          runAccountOp(() => devResetAccountStats(selectedAccount, user.email))
                        }
                        className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-bold"
                      >
                        Reset Stats
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        disabled={acctBusy}
                        onClick={() =>
                          runAccountOp(() => devDeleteAccountScores(selectedAccount, user.email))
                        }
                        className="px-2 py-1.5 rounded-lg bg-orange-950/60 hover:bg-orange-900/70 border border-orange-500/50 text-orange-200 font-bold"
                      >
                        Delete Scores
                      </button>
                      {selectedAccount.source === 'cloud' && (
                        confirmDeleteId === selectedAccount.id ? (
                          <button
                            type="button"
                            disabled={acctBusy}
                            onClick={() => {
                              setConfirmDeleteId(null)
                              runAccountOp(() => devDeleteCloudAccount(selectedAccount, user.email))
                            }}
                            className="px-2 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-extrabold"
                          >
                            Confirm Delete?
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={acctBusy}
                            onClick={() => setConfirmDeleteId(selectedAccount.id)}
                            className="px-2 py-1.5 rounded-lg bg-rose-950/70 hover:bg-rose-900/80 border border-rose-500/50 text-rose-200 font-bold"
                          >
                            Delete Cloud Acct
                          </button>
                        )
                      )}
                    </div>
                  </section>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </>
  )
}

export default DevPanel
