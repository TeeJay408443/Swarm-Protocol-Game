/**
 * Global Cloud Sync & Dev Panel Remote Account Interaction Service
 * Synchronizes Operative accounts, wallets, Armory/Mastery vaults, and
 * remote Dev Panel commands across all devices via Cloud Firestore.
 */

import { useEffect, useState } from 'react'
import { type User as FirebaseUser } from 'firebase/auth'
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where
} from 'firebase/firestore'
import {
  auth as firebaseAuth,
  db,
  handleFirestoreError,
  isBrowserEnvironment,
  isPermissionDeniedError,
  OperationType
} from './firebase'
import {
  listSavedAccounts,
  setGoogleCallsignOverride,
  updateLocalAccountUsername
} from './auth'
import {
  applyVerifiedRemoteDevAction,
  isDevAuthorizedEmail
} from './devTools'
import {
  creditShopCoins,
  type GearEnchantId,
  getShopAccountState,
  grantShopGearItem,
  hydrateShopAccountState,
  setShopBalance
} from './shop'
import {
  getHeroUnlocksAccountState,
  hydrateHeroUnlocksState,
  setHeroUnlockedForDev
} from './heroUnlocks'
import {
  getHeroUpgradesAccountState,
  hydrateHeroUpgradesState
} from './heroUpgrades'
import {
  getHeroMasteryAccountState,
  hydrateHeroMasteryState
} from './heroMastery'
import {
  getLocalPlayerTelemetry,
  getOperativeProfile,
  hydratePlayerTelemetry,
  resetLocalPlayerTelemetry,
  saveOperativeProfile,
  type HeroAggregateStat,
  type LocalRunRecord
} from './scores'
import {
  deleteScoresByUserFromFirestore,
  sanitizeFirestoreId
} from './globalScores'

export type OperativeStatus = 'active' | 'suspended'

export interface GlobalOperativeSummary {
  id: string
  username: string
  email: string
  favoriteHero: string
  authType: 'google' | 'local'
  status: OperativeStatus
  balance: number
  totalEarned: number
  totalSpent: number
  cratesOpened: number
  equippedWeaponId: string
  equippedAccessoryIds: string[]
  unlockedHeroIds: string[]
  highestScore: number
  highestWave: number
  totalGames: number
  totalCoinsCollected: number
  totalEnemiesDefeated: number
  level: number
  totalXp: number
  devNote: string
  isPublic: boolean
  createdAt: string
  updatedAt: string
  lastLoginAt: string
  source: 'cloud' | 'local'
}

export type RemoteDevActionType =
  | 'grant_coins'
  | 'set_balance'
  | 'rename_username'
  | 'gift_gear'
  | 'unlock_hero'
  | 'heal_full'
  | 'add_max_health'
  | 'skip_wave'
  | 'broadcast_message'
  | 'set_status'
  | 'reset_stats'

export interface DevInteractionResult {
  success: boolean
  message?: string
  error?: string
}

const ACCOUNT_STATUS_KEY_PREFIX = 'swarm_protocol_account_status_'
const GUEST_MIGRATED_KEY_PREFIX = 'swarm_protocol_guest_migrated_'
const VALID_TARGETING_MODES = new Set([
  'closest',
  'weakest',
  'strongest',
  'most_dangerous',
  'random'
])
const VALID_DIFFICULTIES = new Set(['easy', 'normal', 'hard', 'expert'])

const accountStatusListeners = new Set<() => void>()
const processedActionIds = new Set<string>()
const memoryAccountStatus = new Map<string, { status: OperativeStatus; devNote: string }>()
const memoryGuestMigrated = new Set<string>()

let hydratingFromCloud = false
let syncQueue: Promise<void> = Promise.resolve()

export function isCloudHydrating(): boolean {
  return hydratingFromCloud
}

function withCloudHydration<T>(fn: () => T): T {
  const prev = hydratingFromCloud
  hydratingFromCloud = true
  try {
    return fn()
  } finally {
    hydratingFromCloud = prev
  }
}

function hasGuestBeenMigrated(accountId: string): boolean {
  if (memoryGuestMigrated.has(accountId)) return true
  try {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(`${GUEST_MIGRATED_KEY_PREFIX}${accountId}`) === '1'
    }
  } catch {
    // Ignore storage read errors
  }
  return false
}

function markGuestMigrated(accountId: string): void {
  memoryGuestMigrated.add(accountId)
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(`${GUEST_MIGRATED_KEY_PREFIX}${accountId}`, '1')
    }
  } catch {
    // Ignore storage write errors
  }
}

function migrateGuestProgressIfNeeded(accountId: string): void {
  if (!accountId || accountId === 'guest_user' || hasGuestBeenMigrated(accountId)) return

  const guestShop = getShopAccountState('guest_user')
  const guestTelemetry = getLocalPlayerTelemetry('guest_user')
  const guestProfile = getOperativeProfile('guest_user')
  const guestUnlocks = getHeroUnlocksAccountState('guest_user')
  const guestUpgrades = getHeroUpgradesAccountState('guest_user')
  const guestMastery = getHeroMasteryAccountState('guest_user')

  const hasGuestProgress =
    guestShop.balance > 0 ||
    guestShop.totalEarned > 0 ||
    guestShop.aetherShards > 0 ||
    guestShop.ownedIds.length > 0 ||
    Boolean(guestShop.equippedRelicId) ||
    Object.keys(guestShop.bossMaterials).length > 0 ||
    guestTelemetry.total_games > 0 ||
    guestTelemetry.highest_score > 0 ||
    guestTelemetry.highest_wave > 0 ||
    guestUnlocks.unlockedHeroIds.length > 0 ||
    Object.keys(guestUpgrades.levelsByHero).length > 0 ||
    Object.keys(guestMastery.roundsByHero).length > 0

  if (hasGuestProgress) {
    const targetShop = getShopAccountState(accountId)
    const targetTelemetry = getLocalPlayerTelemetry(accountId)
    const targetUnlocks = getHeroUnlocksAccountState(accountId)
    const targetUpgrades = getHeroUpgradesAccountState(accountId)
    const targetMastery = getHeroMasteryAccountState(accountId)
    const targetProfile = getOperativeProfile(accountId)

    const targetIsEmpty =
      targetShop.balance === 0 &&
      targetShop.totalEarned === 0 &&
      targetShop.aetherShards === 0 &&
      targetShop.ownedIds.length === 0 &&
      targetTelemetry.total_games === 0 &&
      targetTelemetry.highest_score === 0 &&
      targetUnlocks.unlockedHeroIds.length === 0 &&
      Object.keys(targetUpgrades.levelsByHero).length === 0 &&
      Object.keys(targetMastery.roundsByHero).length === 0

    if (targetIsEmpty) {
      withCloudHydration(() => {
        hydrateShopAccountState(accountId, {
          balance: guestShop.balance,
          totalEarned: guestShop.totalEarned,
          totalSpent: guestShop.totalSpent,
          aetherShards: guestShop.aetherShards,
          cratesOpened: guestShop.cratesOpened,
          gearStacks: guestShop.gearStacks,
          bossMaterials: guestShop.bossMaterials,
          itemOverclock: guestShop.itemOverclock,
          itemEnchants: guestShop.itemEnchants,
          equippedWeaponId: guestShop.equippedWeaponId,
          equippedWeaponStars: guestShop.equippedWeaponStars,
          equippedAccessoryIds: guestShop.equippedAccessoryIds,
          equippedAccessoryStars: guestShop.equippedAccessoryStars,
          equippedRelicId: guestShop.equippedRelicId,
          equippedRelicStars: guestShop.equippedRelicStars
        })
        hydratePlayerTelemetry(accountId, {
          total_enemies_defeated: guestTelemetry.total_enemies_defeated,
          total_coins_collected: guestTelemetry.total_coins_collected,
          longest_damage_free_wave_streak: guestTelemetry.longest_damage_free_wave_streak,
          total_games: guestTelemetry.total_games,
          highest_wave: guestTelemetry.highest_wave,
          highest_score: guestTelemetry.highest_score,
          total_score: guestTelemetry.total_score,
          max_single_run_coins: guestTelemetry.max_single_run_coins,
          total_xp: guestTelemetry.total_xp,
          level: guestTelemetry.level,
          wave_15_cleared: guestTelemetry.wave_15_cleared,
          area_2_wave20_cleared: guestTelemetry.area_2_wave20_cleared,
          area_3_wave20_cleared: guestTelemetry.area_3_wave20_cleared,
          area_4_wave20_cleared: guestTelemetry.area_4_wave20_cleared,
          boss_victories: guestTelemetry.boss_victories,
          favorite_hero: guestTelemetry.favorite_hero,
          hero_stats: guestTelemetry.hero_stats,
          recent_runs: guestTelemetry.recent_runs
        })
        if (guestUnlocks.unlockedHeroIds.length > 0) {
          hydrateHeroUnlocksState(
            accountId,
            guestUnlocks.unlockedHeroIds,
            guestUnlocks.unlockMethods
          )
        }
        if (Object.keys(guestUpgrades.levelsByHero).length > 0) {
          hydrateHeroUpgradesState(accountId, guestUpgrades.levelsByHero)
        }
        if (Object.keys(guestMastery.roundsByHero).length > 0) {
          hydrateHeroMasteryState(accountId, guestMastery.roundsByHero)
        }
        if (
          targetProfile.username === 'Guest Operative' &&
          guestProfile.username &&
          guestProfile.username !== 'Guest Operative'
        ) {
          saveOperativeProfile({ username: guestProfile.username }, accountId)
          setGoogleCallsignOverride(accountId, guestProfile.username)
        }
      })
    }
  }

  markGuestMigrated(accountId)
}

function tsToIso(val: unknown): string {
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as Timestamp).toDate === 'function') {
    return (val as Timestamp).toDate().toISOString()
  }
  if (typeof val === 'string' && val.length > 0) return val
  return new Date().toISOString()
}

function clampInt(n: unknown, min: number, max: number): number {
  const num = Number(n)
  if (!Number.isFinite(num)) return min
  return Math.max(min, Math.min(max, Math.floor(num)))
}

function sanitizeCallsign(raw: string | null | undefined): string {
  const cleaned = String(raw || '')
    .trim()
    .slice(0, 24)
  if (cleaned.length >= 3) return cleaned
  return cleaned.length > 0 ? `${cleaned}_OP`.slice(0, 24) : 'Operative'
}

function sanitizeHeroStatsForVault(
  stats: Record<string, HeroAggregateStat> | undefined
): Record<string, HeroAggregateStat> {
  const out: Record<string, HeroAggregateStat> = {}
  if (!stats || typeof stats !== 'object') return out
  let count = 0
  for (const [key, entry] of Object.entries(stats)) {
    if (count >= 30) break
    if (!key || !entry || typeof entry !== 'object') continue
    const safeId = sanitizeFirestoreId(entry.heroId || key).slice(0, 64)
    if (!safeId) continue
    out[safeId] = {
      heroId: safeId,
      gamesPlayed: clampInt(entry.gamesPlayed, 0, 1000000),
      highestWave: clampInt(entry.highestWave, 0, 999),
      highestScore: clampInt(entry.highestScore, 0, 100000000),
      totalScore: clampInt(entry.totalScore, 0, 999999999)
    }
    count++
  }
  return out
}

function sanitizeRecentRunsForVault(
  runs: LocalRunRecord[] | undefined
): Array<Omit<LocalRunRecord, 'isCurrentUser'>> {
  if (!Array.isArray(runs)) return []
  const out: Array<Omit<LocalRunRecord, 'isCurrentUser'>> = []
  for (const run of runs) {
    if (out.length >= 20) break
    if (!run || typeof run !== 'object') continue
    const id = String(run.id || '').trim().slice(0, 128)
    if (!id) continue
    out.push({
      id,
      user_id: run.user_id ? String(run.user_id).slice(0, 128) : null,
      player_name: String(run.player_name || 'Operative').slice(0, 32),
      final_score: clampInt(run.final_score, 0, 100000000),
      survival_seconds: clampInt(run.survival_seconds, 0, 86400),
      coins_collected: clampInt(run.coins_collected, 0, 1000000),
      enemies_defeated: clampInt(run.enemies_defeated, 0, 1000000),
      damage_free_wave_streak: clampInt(run.damage_free_wave_streak, 0, 999),
      hero_used: sanitizeFirestoreId(run.hero_used, 'hero_01').slice(0, 64),
      wave_reached: clampInt(run.wave_reached, 1, 999),
      created_at:
        typeof run.created_at === 'string' && run.created_at.length > 0
          ? run.created_at.slice(0, 64)
          : new Date().toISOString()
    })
  }
  return out
}

function readLocalAccountStatus(userId?: string | null): { status: OperativeStatus; devNote: string } {
  if (!userId) return { status: 'active', devNote: '' }
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(`${ACCOUNT_STATUS_KEY_PREFIX}${userId}`)
      if (raw) {
        const parsed = JSON.parse(raw) as { status?: OperativeStatus; devNote?: string }
        return {
          status: parsed.status === 'suspended' ? 'suspended' : 'active',
          devNote: typeof parsed.devNote === 'string' ? parsed.devNote : ''
        }
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return memoryAccountStatus.get(userId) ?? { status: 'active', devNote: '' }
}

function writeLocalAccountStatus(userId: string, status: OperativeStatus, devNote: string): void {
  const safeNote = devNote.slice(0, 200)
  memoryAccountStatus.set(userId, { status, devNote: safeNote })
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(
        `${ACCOUNT_STATUS_KEY_PREFIX}${userId}`,
        JSON.stringify({ status, devNote: safeNote })
      )
    }
  } catch {
    // Ignore storage errors
  }
  accountStatusListeners.forEach((listener) => {
    try {
      listener()
    } catch {
      // Ignore subscriber errors
    }
  })
}

export function getLocalAccountStatus(userId?: string | null): { status: OperativeStatus; devNote: string } {
  return readLocalAccountStatus(userId)
}

export function useAccountStatus(userId?: string | null): { status: OperativeStatus; devNote: string } {
  const [info, setInfo] = useState(() => readLocalAccountStatus(userId))
  useEffect(() => {
    setInfo(readLocalAccountStatus(userId))
    const listener = () => setInfo(readLocalAccountStatus(userId))
    accountStatusListeners.add(listener)
    return () => {
      accountStatusListeners.delete(listener)
    }
  }, [userId])
  return info
}

function mapCloudOperativeDoc(
  data: Record<string, unknown>,
  emailOverride = ''
): GlobalOperativeSummary {
  const id = sanitizeFirestoreId(String(data.id || ''))
  return {
    id,
    username: sanitizeCallsign(String(data.username || 'Operative')),
    email: emailOverride,
    favoriteHero: sanitizeFirestoreId(String(data.favoriteHero || 'hero_01'), 'hero_01').slice(0, 64),
    authType: data.authType === 'local' ? 'local' : 'google',
    status: data.status === 'suspended' ? 'suspended' : 'active',
    balance: clampInt(data.balance, 0, 999999999),
    totalEarned: clampInt(data.totalEarned, 0, 999999999),
    totalSpent: clampInt(data.totalSpent, 0, 999999999),
    cratesOpened: clampInt(data.cratesOpened, 0, 1000000),
    equippedWeaponId: typeof data.equippedWeaponId === 'string' ? data.equippedWeaponId.slice(0, 64) : '',
    equippedAccessoryIds: Array.isArray(data.equippedAccessoryIds)
      ? data.equippedAccessoryIds.filter((x): x is string => typeof x === 'string').slice(0, 3)
      : [],
    unlockedHeroIds: Array.isArray(data.unlockedHeroIds)
      ? data.unlockedHeroIds.filter((x): x is string => typeof x === 'string').slice(0, 24)
      : [],
    highestScore: clampInt(data.highestScore, 0, 100000000),
    highestWave: clampInt(data.highestWave, 0, 999),
    totalGames: clampInt(data.totalGames, 0, 1000000),
    totalCoinsCollected: clampInt(data.totalCoinsCollected, 0, 999999999),
    totalEnemiesDefeated: clampInt(data.totalEnemiesDefeated, 0, 999999999),
    level: clampInt(data.level, 1, 9999),
    totalXp: clampInt(data.totalXp, 0, 999999999),
    devNote: typeof data.devNote === 'string' ? data.devNote.slice(0, 200) : '',
    isPublic: Boolean(data.isPublic ?? true),
    createdAt: tsToIso(data.createdAt),
    updatedAt: tsToIso(data.updatedAt),
    lastLoginAt: tsToIso(data.lastLoginAt),
    source: 'cloud'
  }
}

function buildLocalOperativeSummaries(excludeIds: Set<string>): GlobalOperativeSummary[] {
  const saved = listSavedAccounts()
  const results: GlobalOperativeSummary[] = []
  for (const acct of saved) {
    if (excludeIds.has(acct.id)) continue
    const shop = getShopAccountState(acct.id)
    const telemetry = getLocalPlayerTelemetry(acct.id)
    const unlocks = getHeroUnlocksAccountState(acct.id)
    const statusInfo = readLocalAccountStatus(acct.id)
    results.push({
      id: acct.id,
      username: sanitizeCallsign(acct.username),
      email: acct.email,
      favoriteHero: telemetry.favorite_hero || acct.favoriteHero || 'hero_01',
      authType: 'local',
      status: statusInfo.status,
      balance: shop.balance,
      totalEarned: shop.totalEarned,
      totalSpent: shop.totalSpent,
      cratesOpened: shop.cratesOpened,
      equippedWeaponId: shop.equippedWeaponId || '',
      equippedAccessoryIds: shop.equippedAccessoryIds.slice(0, 3),
      unlockedHeroIds: unlocks.unlockedHeroIds.slice(0, 24),
      highestScore: telemetry.highest_score,
      highestWave: telemetry.highest_wave,
      totalGames: telemetry.total_games,
      totalCoinsCollected: telemetry.total_coins_collected,
      totalEnemiesDefeated: telemetry.total_enemies_defeated,
      level: telemetry.level,
      totalXp: telemetry.total_xp,
      devNote: statusInfo.devNote,
      isPublic: true,
      createdAt: acct.createdAt,
      updatedAt: shop.updatedAt || acct.lastLoginAt,
      lastLoginAt: acct.lastLoginAt,
      source: 'local'
    })
  }
  return results
}

function clampMapKeys<T>(record: Record<string, T> | undefined, maxEntries: number): Record<string, T> {
  if (!record || typeof record !== 'object') return {}
  const out: Record<string, T> = {}
  let count = 0
  for (const [k, v] of Object.entries(record)) {
    if (count >= maxEntries) break
    if (k && typeof k === 'string' && v !== undefined) {
      out[k] = v
      count++
    }
  }
  return out
}

async function runSyncMyOperativeToCloud(
  fbUser: FirebaseUser,
  hydrateFirst = false
): Promise<void> {
  if (!isBrowserEnvironment || !fbUser || !fbUser.emailVerified) return

  const accountId = sanitizeFirestoreId(fbUser.uid)
  const opRef = doc(db, 'operatives', accountId)
  const privRef = doc(db, 'account_private', accountId)

  let existingOp: Record<string, unknown> | null = null
  let existingPriv: Record<string, unknown> | null = null

  try {
    const [opSnap, privSnap] = await Promise.all([getDoc(opRef), getDoc(privRef)])
    if (opSnap.exists()) existingOp = opSnap.data() as Record<string, unknown>
    if (privSnap.exists()) existingPriv = privSnap.data() as Record<string, unknown>
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      handleFirestoreError(error, OperationType.GET, `operatives/${accountId}`)
    }
    throw error
  }

  if (existingOp) {
    const remoteStatus: OperativeStatus =
      existingOp.status === 'suspended' ? 'suspended' : 'active'
    const remoteDevNote = typeof existingOp.devNote === 'string' ? existingOp.devNote : ''
    writeLocalAccountStatus(accountId, remoteStatus, remoteDevNote)
    markGuestMigrated(accountId)

    if (hydrateFirst) {
      withCloudHydration(() => {
        if (typeof existingOp!.username === 'string' && existingOp!.username.trim().length >= 3) {
          setGoogleCallsignOverride(accountId, existingOp!.username)
          saveOperativeProfile({ username: existingOp!.username }, accountId)
        }

        hydrateShopAccountState(accountId, {
          balance: clampInt(existingOp!.balance, 0, 999999999),
          totalEarned: clampInt(existingOp!.totalEarned, 0, 999999999),
          totalSpent: clampInt(existingOp!.totalSpent, 0, 999999999),
          aetherShards:
            existingPriv?.aetherShards !== undefined
              ? clampInt(existingPriv.aetherShards, 0, 999999999)
              : undefined,
          cratesOpened: clampInt(existingOp!.cratesOpened, 0, 1000000),
          equippedWeaponId:
            typeof existingOp!.equippedWeaponId === 'string' && existingOp!.equippedWeaponId
              ? existingOp!.equippedWeaponId
              : null,
          equippedAccessoryIds: Array.isArray(existingOp!.equippedAccessoryIds)
            ? existingOp!.equippedAccessoryIds.filter((x): x is string => typeof x === 'string')
            : [],
          gearStacks:
            (existingPriv?.gearStacks as Record<string, number[]> | undefined) || undefined,
          bossMaterials:
            (existingPriv?.bossMaterials as Record<string, number> | undefined) || undefined,
          itemOverclock:
            existingPriv?.itemOverclock && typeof existingPriv.itemOverclock === 'object'
              ? (existingPriv.itemOverclock as Record<string, number>)
              : undefined,
          itemEnchants:
            existingPriv?.itemEnchants && typeof existingPriv.itemEnchants === 'object'
              ? (existingPriv.itemEnchants as Record<string, GearEnchantId>)
              : undefined,
          equippedWeaponStars:
            existingPriv?.equippedWeaponStars !== undefined
              ? clampInt(existingPriv.equippedWeaponStars, 0, 5)
              : undefined,
          equippedAccessoryStars:
            (existingPriv?.equippedAccessoryStars as Record<string, number> | undefined) ||
            undefined,
          equippedRelicId:
            typeof existingPriv?.equippedRelicId === 'string'
              ? existingPriv.equippedRelicId || null
              : undefined,
          equippedRelicStars:
            existingPriv?.equippedRelicStars !== undefined
              ? clampInt(existingPriv.equippedRelicStars, 0, 5)
              : undefined
        })

        const hydratedHighestWave = clampInt(existingOp!.highestWave, 0, 999)
        hydratePlayerTelemetry(accountId, {
          highest_score: clampInt(existingOp!.highestScore, 0, 100000000),
          highest_wave: hydratedHighestWave,
          total_games: clampInt(existingOp!.totalGames, 0, 1000000),
          total_coins_collected: clampInt(existingOp!.totalCoinsCollected, 0, 999999999),
          total_enemies_defeated: clampInt(existingOp!.totalEnemiesDefeated, 0, 999999999),
          level: clampInt(existingOp!.level, 1, 9999),
          total_xp: clampInt(existingOp!.totalXp, 0, 999999999),
          favorite_hero:
            typeof existingOp!.favoriteHero === 'string' ? existingOp!.favoriteHero : 'hero_01',
          total_score:
            existingPriv?.totalScore !== undefined
              ? clampInt(existingPriv.totalScore, 0, 999999999)
              : clampInt(existingOp!.highestScore, 0, 100000000),
          max_single_run_coins:
            existingPriv?.maxSingleRunCoins !== undefined
              ? clampInt(existingPriv.maxSingleRunCoins, 0, 10000000)
              : 0,
          longest_damage_free_wave_streak:
            existingPriv?.longestDamageFreeWaveStreak !== undefined
              ? clampInt(existingPriv.longestDamageFreeWaveStreak, 0, 999)
              : 0,
          wave_15_cleared:
            typeof existingPriv?.wave15Cleared === 'boolean'
              ? existingPriv.wave15Cleared
              : false,
          area_2_wave20_cleared:
            typeof existingPriv?.area2Wave20Cleared === 'boolean'
              ? existingPriv.area2Wave20Cleared
              : false,
          area_3_wave20_cleared:
            typeof existingPriv?.area3Wave20Cleared === 'boolean'
              ? existingPriv.area3Wave20Cleared
              : false,
          area_4_wave20_cleared:
            typeof existingPriv?.area4Wave20Cleared === 'boolean'
              ? existingPriv.area4Wave20Cleared
              : false,
          boss_victories:
            existingPriv?.bossVictories !== undefined
              ? clampInt(existingPriv.bossVictories, 0, 1000000)
              : 0,
          hero_stats: sanitizeHeroStatsForVault(
            existingPriv?.heroStats as Record<string, HeroAggregateStat> | undefined
          ),
          recent_runs: sanitizeRecentRunsForVault(
            existingPriv?.recentRuns as LocalRunRecord[] | undefined
          )
        })

        if (Array.isArray(existingOp!.unlockedHeroIds)) {
          hydrateHeroUnlocksState(
            accountId,
            existingOp!.unlockedHeroIds.filter((x): x is string => typeof x === 'string'),
            (existingPriv?.unlockMethods as Record<string, 'coins' | 'milestone' | 'dev'>) || {}
          )
        }
        if (existingPriv?.heroUpgrades && typeof existingPriv.heroUpgrades === 'object') {
          hydrateHeroUpgradesState(accountId, existingPriv.heroUpgrades as Record<string, number>)
        }
        if (existingPriv?.heroMasteryRounds && typeof existingPriv.heroMasteryRounds === 'object') {
          hydrateHeroMasteryState(accountId, existingPriv.heroMasteryRounds as Record<string, number>)
        }
        const incomingTargeting =
          typeof existingPriv?.targetingMode === 'string' &&
          VALID_TARGETING_MODES.has(existingPriv.targetingMode)
            ? (existingPriv.targetingMode as
                | 'closest'
                | 'weakest'
                | 'strongest'
                | 'most_dangerous'
                | 'random')
            : undefined
        const incomingDifficulty =
          typeof existingPriv?.difficulty === 'string' &&
          VALID_DIFFICULTIES.has(existingPriv.difficulty)
            ? (existingPriv.difficulty as 'easy' | 'normal' | 'hard' | 'expert')
            : undefined

        if (incomingTargeting || incomingDifficulty) {
          saveOperativeProfile(
            {
              ...(incomingTargeting ? { targetingMode: incomingTargeting } : {}),
              ...(incomingDifficulty ? { difficulty: incomingDifficulty } : {})
            },
            accountId
          )
        }
      })
    }

    // Do not attempt owner write when account is suspended
    if (remoteStatus === 'suspended') {
      return
    }
  } else {
    migrateGuestProgressIfNeeded(accountId)
  }

  const shop = getShopAccountState(accountId)
  const telemetry = getLocalPlayerTelemetry(accountId)
  const profile = getOperativeProfile(accountId)
  const unlocks = getHeroUnlocksAccountState(accountId)
  const upgrades = getHeroUpgradesAccountState(accountId)
  const mastery = getHeroMasteryAccountState(accountId)

  const resolvedEmail = (fbUser.email || '').slice(0, 160)

  const resolvedUsername = sanitizeCallsign(
    (profile.username && profile.username !== 'Guest Operative' ? profile.username : '') ||
      fbUser.displayName ||
      resolvedEmail.split('@')[0] ||
      'Operative'
  )

  const sanitizedAccessories = shop.equippedAccessoryIds
    .map((id) => sanitizeFirestoreId(id, '').slice(0, 64))
    .filter((id) => id.length > 0)
    .slice(0, 3)

  const sanitizedUnlockedHeroes = unlocks.unlockedHeroIds
    .map((id) => sanitizeFirestoreId(id, '').slice(0, 64))
    .filter((id) => id.length > 0)
    .slice(0, 24)

  const operativeMutable = {
    username: resolvedUsername,
    favoriteHero: sanitizeFirestoreId(telemetry.favorite_hero, 'hero_01').slice(0, 64),
    balance: clampInt(shop.balance, 0, 999999999),
    totalEarned: clampInt(shop.totalEarned, 0, 999999999),
    totalSpent: clampInt(shop.totalSpent, 0, 999999999),
    cratesOpened: clampInt(shop.cratesOpened, 0, 1000000),
    equippedWeaponId: (shop.equippedWeaponId || '').slice(0, 64),
    equippedAccessoryIds: sanitizedAccessories,
    unlockedHeroIds: sanitizedUnlockedHeroes,
    highestScore: clampInt(telemetry.highest_score, 0, 100000000),
    highestWave: clampInt(telemetry.highest_wave, 0, 999),
    totalGames: clampInt(telemetry.total_games, 0, 1000000),
    totalCoinsCollected: clampInt(telemetry.total_coins_collected, 0, 999999999),
    totalEnemiesDefeated: clampInt(telemetry.total_enemies_defeated, 0, 999999999),
    level: clampInt(telemetry.level, 1, 9999),
    totalXp: clampInt(telemetry.total_xp, 0, 999999999),
    isPublic: true,
    updatedAt: serverTimestamp(),
    lastLoginAt: serverTimestamp()
  }

  try {
    if (!existingOp) {
      await setDoc(opRef, {
        id: accountId,
        authType: 'google',
        status: 'active',
        devNote: '',
        ...operativeMutable,
        createdAt: serverTimestamp()
      })
    } else {
      await updateDoc(opRef, operativeMutable)
    }
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      handleFirestoreError(
        error,
        existingOp ? OperationType.UPDATE : OperationType.CREATE,
        `operatives/${accountId}`
      )
    }
    throw error
  }

  const safeTargeting = VALID_TARGETING_MODES.has(profile.targetingMode)
    ? profile.targetingMode
    : 'closest'
  const safeDifficulty = VALID_DIFFICULTIES.has(profile.difficulty)
    ? profile.difficulty
    : 'normal'

  const sanitizedOverclock: Record<string, number> = {}
  for (const [k, v] of Object.entries(clampMapKeys(shop.itemOverclock, 250))) {
    sanitizedOverclock[k] = clampInt(v, 0, 5)
  }
  const sanitizedEnchants: Record<string, string> = {}
  for (const [k, v] of Object.entries(clampMapKeys(shop.itemEnchants, 250))) {
    if (typeof v === 'string' && v.length > 0) {
      sanitizedEnchants[k] = v.slice(0, 64)
    }
  }

  const privateMutable = {
    email: resolvedEmail,
    aetherShards: clampInt(shop.aetherShards, 0, 999999999),
    gearStacks: clampMapKeys(shop.gearStacks, 250),
    bossMaterials: clampMapKeys(shop.bossMaterials, 100),
    itemOverclock: sanitizedOverclock,
    itemEnchants: sanitizedEnchants,
    equippedWeaponStars: clampInt(shop.equippedWeaponStars, 0, 5),
    equippedAccessoryStars: clampMapKeys(shop.equippedAccessoryStars, 10),
    equippedRelicId: (shop.equippedRelicId || '').slice(0, 64),
    equippedRelicStars: clampInt(shop.equippedRelicStars, 0, 5),
    heroUpgrades: clampMapKeys(upgrades.levelsByHero, 30),
    heroMasteryRounds: clampMapKeys(mastery.roundsByHero, 30),
    unlockMethods: clampMapKeys(unlocks.unlockMethods, 30),
    targetingMode: safeTargeting,
    difficulty: safeDifficulty,
    totalScore: clampInt(telemetry.total_score, 0, 999999999),
    maxSingleRunCoins: clampInt(telemetry.max_single_run_coins, 0, 10000000),
    longestDamageFreeWaveStreak: clampInt(telemetry.longest_damage_free_wave_streak, 0, 999),
    wave15Cleared: Boolean(telemetry.wave_15_cleared),
    area2Wave20Cleared: Boolean(telemetry.area_2_wave20_cleared),
    area3Wave20Cleared: Boolean(telemetry.area_3_wave20_cleared),
    area4Wave20Cleared: Boolean(telemetry.area_4_wave20_cleared),
    bossVictories: clampInt(telemetry.boss_victories, 0, 1000000),
    heroStats: sanitizeHeroStatsForVault(telemetry.hero_stats),
    recentRuns: sanitizeRecentRunsForVault(telemetry.recent_runs),
    updatedAt: serverTimestamp()
  }

  try {
    if (!existingPriv) {
      await setDoc(privRef, {
        accountId,
        ...privateMutable,
        createdAt: serverTimestamp()
      })
    } else {
      await updateDoc(privRef, privateMutable)
    }
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      handleFirestoreError(
        error,
        existingPriv ? OperationType.UPDATE : OperationType.CREATE,
        `account_private/${accountId}`
      )
    }
    throw error
  }
}

/**
 * Sync the authenticated Google Firebase user's Operative account & Private Vault with Firestore.
 * Serialized to prevent concurrent read/create/update races.
 */
export function syncMyOperativeToCloud(
  fbUser: FirebaseUser,
  hydrateFirst = false
): Promise<void> {
  const run = syncQueue.then(
    () => runSyncMyOperativeToCloud(fbUser, hydrateFirst),
    () => runSyncMyOperativeToCloud(fbUser, hydrateFirst)
  )
  syncQueue = run.catch(() => {})
  return run
}

export async function fetchGlobalOperatives(
  includeAdminEmails = false
): Promise<GlobalOperativeSummary[]> {
  if (!isBrowserEnvironment) {
    return buildLocalOperativeSummaries(new Set())
  }

  const cloudList: GlobalOperativeSummary[] = []
  const seenIds = new Set<string>()
  const emailByUid = new Map<string, string>()

  if (includeAdminEmails && firebaseAuth?.currentUser?.emailVerified) {
    try {
      const privSnap = await getDocs(collection(db, 'account_private'))
      for (const d of privSnap.docs) {
        const data = d.data() as Record<string, unknown>
        if (typeof data.email === 'string') {
          emailByUid.set(d.id, data.email)
        }
      }
    } catch (error) {
      if (isPermissionDeniedError(error)) {
        // Non-admin Firebase sessions cannot list account_private; fall back cleanly to PII-free summaries
      }
    }
  }

  try {
    const q = query(collection(db, 'operatives'), where('isPublic', '==', true))
    const snap = await getDocs(q)
    for (const d of snap.docs) {
      const mapped = mapCloudOperativeDoc(
        d.data() as Record<string, unknown>,
        emailByUid.get(d.id) || ''
      )
      cloudList.push(mapped)
      seenIds.add(mapped.id)
    }
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      handleFirestoreError(error, OperationType.LIST, 'operatives')
    }
    console.warn('Failed to load cloud operatives:', error)
  }

  const combined = [...cloudList, ...buildLocalOperativeSummaries(seenIds)]
  combined.sort((a, b) => {
    if (b.highestScore !== a.highestScore) return b.highestScore - a.highestScore
    return b.balance - a.balance
  })
  return combined
}

export function subscribeGlobalOperatives(
  includeAdminEmails: boolean,
  onUpdate: (accounts: GlobalOperativeSummary[]) => void,
  onError?: (error: unknown) => void
): () => void {
  if (!isBrowserEnvironment) {
    onUpdate(buildLocalOperativeSummaries(new Set()))
    return () => {}
  }

  const emailByUid = new Map<string, string>()
  let latestOps: Array<{ id: string; data: Record<string, unknown> }> = []

  const emit = () => {
    const seenIds = new Set<string>()
    const list = latestOps.map(({ id, data }) => {
      seenIds.add(id)
      return mapCloudOperativeDoc(data, emailByUid.get(id) || '')
    })
    const combined = [...list, ...buildLocalOperativeSummaries(seenIds)]
    combined.sort((a, b) => {
      if (b.highestScore !== a.highestScore) return b.highestScore - a.highestScore
      return b.balance - a.balance
    })
    onUpdate(combined)
  }

  const opQuery = query(collection(db, 'operatives'), where('isPublic', '==', true))
  const unsubOps = onSnapshot(
    opQuery,
    (snap) => {
      latestOps = snap.docs.map((d) => ({ id: d.id, data: d.data() as Record<string, unknown> }))
      emit()
    },
    (error) => {
      if (onError) onError(error)
      if (isPermissionDeniedError(error)) {
        handleFirestoreError(error, OperationType.LIST, 'operatives')
      }
      console.warn('Operatives subscription warning:', error)
    }
  )

  let unsubPriv = () => {}
  if (includeAdminEmails && firebaseAuth?.currentUser?.emailVerified) {
    unsubPriv = onSnapshot(
      collection(db, 'account_private'),
      (snap) => {
        emailByUid.clear()
        for (const d of snap.docs) {
          const data = d.data() as Record<string, unknown>
          if (typeof data.email === 'string') {
            emailByUid.set(d.id, data.email)
          }
        }
        emit()
      },
      () => {
        // Ignore non-admin private vault read failure
      }
    )
  }

  return () => {
    unsubOps()
    unsubPriv()
  }
}

async function createRemoteDevActionDoc(params: {
  targetAccountId: string
  issuedByEmail: string
  actionType: RemoteDevActionType
  amount?: number
  payloadText?: string
}): Promise<void> {
  const actionId = sanitizeFirestoreId(
    `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
  )
  const path = `dev_actions/${actionId}`
  try {
    await setDoc(doc(db, 'dev_actions', actionId), {
      id: actionId,
      targetAccountId: sanitizeFirestoreId(params.targetAccountId),
      issuedByEmail: params.issuedByEmail.trim().slice(0, 160),
      actionType: params.actionType,
      amount: clampInt(params.amount ?? 0, 0, 100000000),
      payloadText: String(params.payloadText || '').slice(0, 200),
      acknowledged: false,
      createdAt: serverTimestamp()
    })
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path)
  }
}

function assertAuthorizedAdminSession(devEmail: string | null | undefined): string | null {
  if (!isDevAuthorizedEmail(devEmail)) {
    return 'Unauthorized: Developer actions require 408443@guhsd.net.'
  }
  return null
}

function ensureCloudAdminAuth(): string | null {
  if (!isBrowserEnvironment) return null
  const fb = firebaseAuth?.currentUser
  if (!fb || !fb.emailVerified) {
    return 'Sign in with Google to remotely edit accounts on other devices.'
  }
  return null
}

export async function devModifyAccountCoins(
  target: GlobalOperativeSummary,
  devEmail: string | null | undefined,
  mode: 'add' | 'deduct' | 'set',
  amount: number
): Promise<DevInteractionResult> {
  const authErr = assertAuthorizedAdminSession(devEmail)
  if (authErr) return { success: false, error: authErr }

  const safeAmount = clampInt(amount, 0, 999999999)
  if (mode !== 'set' && safeAmount <= 0) {
    return { success: false, error: 'Coin amount must be greater than 0.' }
  }

  if (target.source === 'local') {
    if (mode === 'add') {
      const next = creditShopCoins(target.id, safeAmount)
      return { success: true, message: `Added +${safeAmount.toLocaleString()} coins to ${target.username} (Balance: ${next.balance.toLocaleString()})` }
    }
    if (mode === 'deduct') {
      const next = setShopBalance(target.id, Math.max(0, getShopAccountState(target.id).balance - safeAmount))
      return { success: true, message: `Deducted ${safeAmount.toLocaleString()} coins from ${target.username} (Balance: ${next.balance.toLocaleString()})` }
    }
    const next = setShopBalance(target.id, safeAmount)
    return { success: true, message: `Set ${target.username}'s wallet to ${next.balance.toLocaleString()} coins` }
  }

  const cloudErr = ensureCloudAdminAuth()
  if (cloudErr) return { success: false, error: cloudErr }

  const nextBalance =
    mode === 'add'
      ? Math.min(999999999, target.balance + safeAmount)
      : mode === 'deduct'
        ? Math.max(0, target.balance - safeAmount)
        : safeAmount

  const delta = nextBalance - target.balance
  const path = `operatives/${target.id}`
  try {
    await updateDoc(doc(db, 'operatives', target.id), {
      balance: nextBalance,
      totalEarned: delta > 0 ? Math.min(999999999, target.totalEarned + delta) : target.totalEarned,
      totalSpent: delta < 0 ? Math.min(999999999, target.totalSpent + Math.abs(delta)) : target.totalSpent,
      updatedAt: serverTimestamp()
    })
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path)
  }

  await createRemoteDevActionDoc({
    targetAccountId: target.id,
    issuedByEmail: devEmail!,
    actionType: mode === 'add' ? 'grant_coins' : 'set_balance',
    amount: mode === 'add' ? safeAmount : nextBalance,
    payloadText:
      mode === 'add'
        ? `Dev granted +${safeAmount.toLocaleString()} Battle Coins!`
        : mode === 'deduct'
          ? `Dev adjusted Battle Coins (-${safeAmount.toLocaleString()}).`
          : `Dev set your Battle Coins to ${nextBalance.toLocaleString()}.`
  })

  return {
    success: true,
    message: `${target.username}'s balance updated to ${nextBalance.toLocaleString()} coins.`
  }
}

export async function devRenameAccount(
  target: GlobalOperativeSummary,
  devEmail: string | null | undefined,
  newUsername: string
): Promise<DevInteractionResult> {
  const authErr = assertAuthorizedAdminSession(devEmail)
  if (authErr) return { success: false, error: authErr }

  const trimmed = newUsername.trim().slice(0, 24)
  if (trimmed.length < 3) {
    return { success: false, error: 'Callsign must be at least 3 characters.' }
  }

  if (target.source === 'local') {
    updateLocalAccountUsername(target.id, trimmed)
    saveOperativeProfile({ username: trimmed }, target.id)
    return { success: true, message: `Renamed local account to ${trimmed}` }
  }

  const cloudErr = ensureCloudAdminAuth()
  if (cloudErr) return { success: false, error: cloudErr }

  try {
    await updateDoc(doc(db, 'operatives', target.id), {
      username: trimmed,
      updatedAt: serverTimestamp()
    })
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `operatives/${target.id}`)
  }

  await createRemoteDevActionDoc({
    targetAccountId: target.id,
    issuedByEmail: devEmail!,
    actionType: 'rename_username',
    amount: 0,
    payloadText: trimmed
  })

  return { success: true, message: `Renamed ${target.username} to ${trimmed}.` }
}

export async function devSetAccountStatus(
  target: GlobalOperativeSummary,
  devEmail: string | null | undefined,
  status: OperativeStatus,
  devNote: string
): Promise<DevInteractionResult> {
  const authErr = assertAuthorizedAdminSession(devEmail)
  if (authErr) return { success: false, error: authErr }

  const safeNote = devNote.trim().slice(0, 200)
  writeLocalAccountStatus(target.id, status, safeNote)

  if (target.source === 'local') {
    return {
      success: true,
      message: `${target.username} is now ${status.toUpperCase()}.`
    }
  }

  const cloudErr = ensureCloudAdminAuth()
  if (cloudErr) return { success: false, error: cloudErr }

  try {
    await updateDoc(doc(db, 'operatives', target.id), {
      status,
      devNote: safeNote,
      updatedAt: serverTimestamp()
    })
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `operatives/${target.id}`)
  }

  await createRemoteDevActionDoc({
    targetAccountId: target.id,
    issuedByEmail: devEmail!,
    actionType: 'set_status',
    amount: status === 'suspended' ? 1 : 0,
    payloadText: safeNote || (status === 'suspended' ? 'Suspended by Command' : 'Account reinstated')
  })

  return {
    success: true,
    message: `${target.username} status set to ${status.toUpperCase()}.`
  }
}

export async function devGiftGearToAccount(
  target: GlobalOperativeSummary,
  devEmail: string | null | undefined,
  itemId: string,
  stars = 0
): Promise<DevInteractionResult> {
  const authErr = assertAuthorizedAdminSession(devEmail)
  if (authErr) return { success: false, error: authErr }

  if (target.source === 'local') {
    const res = grantShopGearItem(target.id, itemId, stars, 1)
    return res.success
      ? { success: true, message: `Gifted ${res.item?.name || itemId} to ${target.username}` }
      : { success: false, error: res.error || 'Could not gift item.' }
  }

  const cloudErr = ensureCloudAdminAuth()
  if (cloudErr) return { success: false, error: cloudErr }

  await createRemoteDevActionDoc({
    targetAccountId: target.id,
    issuedByEmail: devEmail!,
    actionType: 'gift_gear',
    amount: clampInt(stars, 0, 5),
    payloadText: sanitizeFirestoreId(itemId).slice(0, 64)
  })

  return {
    success: true,
    message: `Dispatched gear gift (${itemId}) to ${target.username}.`
  }
}

export async function devUnlockHeroForAccount(
  target: GlobalOperativeSummary,
  devEmail: string | null | undefined,
  heroId: string
): Promise<DevInteractionResult> {
  const authErr = assertAuthorizedAdminSession(devEmail)
  if (authErr) return { success: false, error: authErr }

  if (target.source === 'local') {
    setHeroUnlockedForDev(target.id, heroId, true)
    return { success: true, message: `Unlocked ${heroId} for ${target.username}` }
  }

  const cloudErr = ensureCloudAdminAuth()
  if (cloudErr) return { success: false, error: cloudErr }

  const nextUnlocked = Array.from(new Set([...target.unlockedHeroIds, heroId])).slice(0, 24)
  try {
    await updateDoc(doc(db, 'operatives', target.id), {
      unlockedHeroIds: nextUnlocked,
      updatedAt: serverTimestamp()
    })
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `operatives/${target.id}`)
  }

  await createRemoteDevActionDoc({
    targetAccountId: target.id,
    issuedByEmail: devEmail!,
    actionType: 'unlock_hero',
    amount: 0,
    payloadText: sanitizeFirestoreId(heroId).slice(0, 64)
  })

  return {
    success: true,
    message: `Unlocked ${heroId} for ${target.username}.`
  }
}

export async function devSendRemoteCommand(
  target: GlobalOperativeSummary,
  devEmail: string | null | undefined,
  actionType: 'heal_full' | 'add_max_health' | 'skip_wave' | 'broadcast_message',
  amount = 0,
  payloadText = ''
): Promise<DevInteractionResult> {
  const authErr = assertAuthorizedAdminSession(devEmail)
  if (authErr) return { success: false, error: authErr }

  if (target.source === 'local') {
    if (actionType === 'heal_full') applyVerifiedRemoteDevAction({ type: 'heal_full' })
    else if (actionType === 'add_max_health')
      applyVerifiedRemoteDevAction({ type: 'add_max_health', amount: Math.max(1, amount) })
    else if (actionType === 'skip_wave')
      applyVerifiedRemoteDevAction({ type: 'skip_wave', mode: 'set', value: Math.max(1, amount) })
    return { success: true, message: `Dispatched ${actionType} to ${target.username}.` }
  }

  const cloudErr = ensureCloudAdminAuth()
  if (cloudErr) return { success: false, error: cloudErr }

  await createRemoteDevActionDoc({
    targetAccountId: target.id,
    issuedByEmail: devEmail!,
    actionType,
    amount: clampInt(amount, 0, 1000000),
    payloadText: payloadText.trim().slice(0, 200)
  })

  return {
    success: true,
    message: `Sent ${actionType.replace('_', ' ')} to ${target.username}.`
  }
}

export async function devResetAccountStats(
  target: GlobalOperativeSummary,
  devEmail: string | null | undefined
): Promise<DevInteractionResult> {
  const authErr = assertAuthorizedAdminSession(devEmail)
  if (authErr) return { success: false, error: authErr }

  resetLocalPlayerTelemetry(target.id)

  if (target.source === 'local') {
    return { success: true, message: `Reset stats for local account ${target.username}.` }
  }

  const cloudErr = ensureCloudAdminAuth()
  if (cloudErr) return { success: false, error: cloudErr }

  try {
    await updateDoc(doc(db, 'operatives', target.id), {
      highestScore: 0,
      highestWave: 0,
      totalGames: 0,
      totalCoinsCollected: 0,
      totalEnemiesDefeated: 0,
      level: 1,
      totalXp: 0,
      updatedAt: serverTimestamp()
    })
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `operatives/${target.id}`)
  }

  await createRemoteDevActionDoc({
    targetAccountId: target.id,
    issuedByEmail: devEmail!,
    actionType: 'reset_stats',
    amount: 0,
    payloadText: 'Operative combat telemetry reset by Dev Command.'
  })

  return { success: true, message: `Reset telemetry for ${target.username}.` }
}

export async function devDeleteAccountScores(
  target: GlobalOperativeSummary,
  devEmail: string | null | undefined
): Promise<DevInteractionResult> {
  const authErr = assertAuthorizedAdminSession(devEmail)
  if (authErr) return { success: false, error: authErr }

  const cloudErr = ensureCloudAdminAuth()
  if (cloudErr) return { success: false, error: cloudErr }

  const deletedCount = await deleteScoresByUserFromFirestore(target.id)
  return {
    success: true,
    message: `Removed ${deletedCount} global leaderboard score(s) for ${target.username}.`
  }
}

export async function devDeleteCloudAccount(
  target: GlobalOperativeSummary,
  devEmail: string | null | undefined
): Promise<DevInteractionResult> {
  const authErr = assertAuthorizedAdminSession(devEmail)
  if (authErr) return { success: false, error: authErr }
  if (target.source !== 'cloud') {
    return { success: false, error: 'Only cloud operative records can be removed remotely.' }
  }
  const cloudErr = ensureCloudAdminAuth()
  if (cloudErr) return { success: false, error: cloudErr }

  try {
    await deleteScoresByUserFromFirestore(target.id)
    await deleteDoc(doc(db, 'account_private', target.id))
    await deleteDoc(doc(db, 'operatives', target.id))
    return { success: true, message: `Deleted cloud account record for ${target.username}.` }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `operatives/${target.id}`)
  }
}

/**
 * Subscribe to incoming remote Dev Panel commands and live operative updates for the active Firebase user.
 */
export function subscribeIncomingDevActions(
  fbUser: FirebaseUser,
  onToast: (type: 'info' | 'success' | 'warning', message: string) => void
): () => void {
  if (!isBrowserEnvironment || !fbUser) return () => {}

  const accountId = sanitizeFirestoreId(fbUser.uid)

  // Listen to operative doc updates (moderation status & devNote)
  const unsubOp = onSnapshot(
    doc(db, 'operatives', accountId),
    (snap) => {
      if (!snap.exists()) return
      const data = snap.data() as Record<string, unknown>
      const status: OperativeStatus = data.status === 'suspended' ? 'suspended' : 'active'
      const devNote = typeof data.devNote === 'string' ? data.devNote : ''
      writeLocalAccountStatus(accountId, status, devNote)
    },
    (error) => {
      if (isPermissionDeniedError(error)) {
        handleFirestoreError(error, OperationType.GET, `operatives/${accountId}`)
      }
    }
  )

  const q = query(collection(db, 'dev_actions'), where('targetAccountId', '==', accountId))
  const unsubActions = onSnapshot(
    q,
    async (snap) => {
      for (const d of snap.docs) {
        const data = d.data() as Record<string, unknown>
        const actionId = d.id
        if (data.acknowledged === true || processedActionIds.has(actionId)) continue
        processedActionIds.add(actionId)

        const actionType = String(data.actionType || '') as RemoteDevActionType
        const amount = clampInt(data.amount, 0, 100000000)
        const payloadText = typeof data.payloadText === 'string' ? data.payloadText : ''

        switch (actionType) {
          case 'grant_coins':
            if (amount > 0) {
              creditShopCoins(accountId, amount)
              applyVerifiedRemoteDevAction({ type: 'grant_coins', amount })
              onToast('success', payloadText || `Command gifted +${amount.toLocaleString()} Battle Coins!`)
            }
            break
          case 'set_balance':
            setShopBalance(accountId, amount)
            onToast('info', payloadText || `Command set Battle Coins to ${amount.toLocaleString()}.`)
            break
          case 'rename_username':
            if (payloadText.trim().length >= 3) {
              setGoogleCallsignOverride(accountId, payloadText.trim())
              saveOperativeProfile({ username: payloadText.trim() }, accountId)
              onToast('info', `Command updated your callsign to "${payloadText.trim()}".`)
            }
            break
          case 'gift_gear':
            if (payloadText) {
              const res = grantShopGearItem(accountId, payloadText, amount, 1)
              if (res.success) {
                onToast('success', `Command gifted gear: ${res.item?.name || payloadText}!`)
              }
            }
            break
          case 'unlock_hero':
            if (payloadText) {
              setHeroUnlockedForDev(accountId, payloadText, true)
              onToast('success', `Command unlocked Hero unit: ${payloadText}!`)
            }
            break
          case 'heal_full':
            applyVerifiedRemoteDevAction({ type: 'heal_full' })
            onToast('success', 'Command: 100% Combat HP Restored!')
            break
          case 'add_max_health':
            if (amount > 0) {
              applyVerifiedRemoteDevAction({ type: 'add_max_health', amount })
              onToast('success', `Command: +${amount} Max HP granted!`)
            }
            break
          case 'skip_wave':
            if (amount >= 1) {
              applyVerifiedRemoteDevAction({ type: 'skip_wave', mode: 'set', value: amount })
              onToast('info', `Command warped run to Wave ${amount}!`)
            }
            break
          case 'broadcast_message':
            if (payloadText) {
              onToast('info', `Dev Broadcast: ${payloadText}`)
            }
            break
          case 'set_status':
            if (amount === 1) {
              writeLocalAccountStatus(accountId, 'suspended', payloadText)
              onToast('warning', `Account suspended: ${payloadText || 'Contact Command'}`)
            } else {
              writeLocalAccountStatus(accountId, 'active', '')
              onToast('success', 'Account status restored to Active.')
            }
            break
          case 'reset_stats':
            resetLocalPlayerTelemetry(accountId)
            onToast('warning', payloadText || 'Operative combat stats were reset by Command.')
            break
          default:
            break
        }

        // Acknowledge command in Firestore so it never re-executes
        try {
          await updateDoc(d.ref, {
            acknowledged: true,
            acknowledgedAt: serverTimestamp()
          })
        } catch (ackErr) {
          if (isPermissionDeniedError(ackErr)) {
            handleFirestoreError(ackErr, OperationType.UPDATE, `dev_actions/${actionId}`)
          }
        }
      }
    },
    (error) => {
      if (isPermissionDeniedError(error)) {
        handleFirestoreError(error, OperationType.LIST, 'dev_actions')
      }
      console.warn('Dev actions subscription warning:', error)
    }
  )

  return () => {
    unsubOp()
    unsubActions()
  }
}

export function subscribeShopStateSync(
  fbUser: FirebaseUser | null,
  onSyncTrigger: () => void
): () => void {
  if (!isBrowserEnvironment || !fbUser) return () => {}
  // Lazy helper imported cleanly by CloudSyncBridge
  void onSyncTrigger
  return () => {}
}
