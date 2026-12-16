/**
 * Scores, Player Telemetry & Achievements Service
 * Connects Gameplay Telemetry, HQView, LeaderboardsView, and ProfileView
 * to Supabase PostgreSQL with persistent localStorage fallback for Guest/Offline play.
 */

import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { achievements as seedAchievements } from '../db/seedData'
import { ACHIEVEMENT_THRESHOLDS, SCORING_CONFIG } from '../config/gameConstants'
import { creditShopCoins, getShopAccountState } from './shop'
import {
  fetchGlobalScoresFromFirestore,
  publishScoreToFirestore,
  type NormalizedCloudRunRecord
} from './globalScores'
import type { ScoresRow, PlayerStatsRow, AchievementsRow } from '../types/database'

const SCORES_STORAGE_KEY = 'swarm_protocol_scores_v1'
const STATS_STORAGE_KEY = 'swarm_protocol_player_stats_v1'
const PROFILE_STORAGE_KEY = 'swarm_protocol_operative_profile_v1'

export interface OperativeProfile {
  username: string
  targetingMode: 'closest' | 'weakest' | 'strongest' | 'most_dangerous' | 'random'
  difficulty: 'easy' | 'normal' | 'hard' | 'expert'
  updatedAt: string
}

export interface LocalRunRecord {
  id: string
  user_id: string | null
  player_name: string
  final_score: number
  survival_seconds: number
  coins_collected: number
  enemies_defeated: number
  damage_free_wave_streak: number
  hero_used: string
  wave_reached: number
  area_id?: string
  victory?: boolean
  created_at: string
  isCurrentUser?: boolean
}

export interface HeroAggregateStat {
  heroId: string
  gamesPlayed: number
  highestWave: number
  highestScore: number
  totalScore: number
}

export interface LocalPlayerTelemetry extends PlayerStatsRow {
  total_games: number
  highest_wave: number
  highest_score: number
  total_score: number
  max_single_run_coins: number
  total_xp: number
  level: number
  wave_15_cleared: boolean
  area_2_wave20_cleared: boolean
  area_3_wave20_cleared: boolean
  area_4_wave20_cleared?: boolean
  boss_victories: number
  favorite_hero: string
  hero_stats: Record<string, HeroAggregateStat>
  recent_runs: LocalRunRecord[]
}

export interface AchievementProgress {
  achievement: AchievementsRow
  unlocked: boolean
  current: number
  target: number
  percent: number
}

export interface SubmitScoreInput {
  userId?: string | null
  playerName?: string
  survivalSeconds: number
  coinsCollected: number
  enemiesDefeated: number
  damageFreeWaveStreak: number
  waveReached?: number
  victory?: boolean
  areaId?: string
  heroUsed: string
  coinsAlreadyBanked?: boolean
}

const DEFAULT_PROFILE: OperativeProfile = {
  username: 'Guest Operative',
  targetingMode: 'closest',
  difficulty: 'normal',
  updatedAt: new Date().toISOString()
}

/**
 * Canonical scoring formula: S = 10t + 25c
 */
export function calculateScoreFormula(survivalSeconds: number, coinsCollected: number): number {
  const safeSeconds = Math.max(0, Math.floor(survivalSeconds))
  const safeCoins = Math.max(0, Math.floor(coinsCollected))
  return safeSeconds * SCORING_CONFIG.SECONDS_MULTIPLIER + safeCoins * SCORING_CONFIG.COINS_MULTIPLIER
}

/**
 * Compute wave reached from survival seconds (33s per full cycle)
 */
export function estimateWaveFromSeconds(survivalSeconds: number): number {
  return Math.max(1, Math.floor(Math.max(0, survivalSeconds) / 33) + 1)
}

const memoryScoreStorage = new Map<string, string>()
const telemetryListeners = new Set<() => void>()
const profileListeners = new Set<() => void>()

function notifyTelemetryListeners(): void {
  telemetryListeners.forEach((listener) => {
    try {
      listener()
    } catch {
      // Ignore subscriber errors
    }
  })
}

function notifyProfileListeners(): void {
  profileListeners.forEach((listener) => {
    try {
      listener()
    } catch {
      // Ignore subscriber errors
    }
  })
}

export function subscribePlayerTelemetry(listener: () => void): () => void {
  telemetryListeners.add(listener)
  return () => {
    telemetryListeners.delete(listener)
  }
}

export function subscribeOperativeProfile(listener: () => void): () => void {
  profileListeners.add(listener)
  return () => {
    profileListeners.delete(listener)
  }
}

function safeReadStorage<T>(key: string, fallback: T): T {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(key)
      if (raw) return JSON.parse(raw) as T
    }
    const mem = memoryScoreStorage.get(key)
    return mem ? (JSON.parse(mem) as T) : fallback
  } catch {
    const mem = memoryScoreStorage.get(key)
    if (mem) {
      try {
        return JSON.parse(mem) as T
      } catch {
        return fallback
      }
    }
    return fallback
  }
}

function safeWriteStorage<T>(key: string, value: T): void {
  const serialized = JSON.stringify(value)
  memoryScoreStorage.set(key, serialized)
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, serialized)
    }
  } catch {
    // Ignore storage quota errors in constrained environments
  }
}

function getStatsStorageKey(userId = 'guest_user'): string {
  return !userId || userId === 'guest_user'
    ? STATS_STORAGE_KEY
    : `${STATS_STORAGE_KEY}_${userId}`
}

function getProfileStorageKey(userId = 'guest_user'): string {
  return !userId || userId === 'guest_user'
    ? PROFILE_STORAGE_KEY
    : `${PROFILE_STORAGE_KEY}_${userId}`
}

export function getOperativeProfile(userId = 'guest_user'): OperativeProfile {
  return {
    ...DEFAULT_PROFILE,
    ...safeReadStorage<Partial<OperativeProfile>>(getProfileStorageKey(userId), {})
  }
}

export function saveOperativeProfile(
  updates: Partial<OperativeProfile>,
  userId = 'guest_user'
): OperativeProfile {
  const next: OperativeProfile = {
    ...getOperativeProfile(userId),
    ...updates,
    updatedAt: new Date().toISOString()
  }
  safeWriteStorage(getProfileStorageKey(userId), next)
  notifyProfileListeners()
  return next
}

function getLocalScores(): LocalRunRecord[] {
  const stored = safeReadStorage<LocalRunRecord[] | null>(SCORES_STORAGE_KEY, null)
  if (!stored || stored.length === 0) {
    return []
  }
  const filtered = stored.filter((entry) => !entry.id.startsWith('seed_score_'))
  if (filtered.length !== stored.length) {
    safeWriteStorage(SCORES_STORAGE_KEY, filtered)
  }
  return filtered
}

function getDefaultTelemetry(userId = 'guest_user'): LocalPlayerTelemetry {
  return {
    user_id: userId,
    total_enemies_defeated: 0,
    total_coins_collected: 0,
    longest_damage_free_wave_streak: 0,
    updated_at: new Date().toISOString(),
    total_games: 0,
    highest_wave: 0,
    highest_score: 0,
    total_score: 0,
    max_single_run_coins: 0,
    total_xp: 0,
    level: 1,
    wave_15_cleared: false,
    area_2_wave20_cleared: false,
    area_3_wave20_cleared: false,
    area_4_wave20_cleared: false,
    boss_victories: 0,
    favorite_hero: 'hero_01',
    hero_stats: {},
    recent_runs: []
  }
}

export function getLocalPlayerTelemetry(userId = 'guest_user'): LocalPlayerTelemetry {
  const stored = safeReadStorage<LocalPlayerTelemetry | null>(getStatsStorageKey(userId), null)
  if (!stored) {
    return getDefaultTelemetry(userId)
  }
  return {
    ...getDefaultTelemetry(userId),
    ...stored,
    user_id: userId
  }
}

export function recordAreaCompletion(
  areaId: 'astral_citadel' | 'molten_starforge' | 'chronos_singularity',
  userId = 'guest_user'
): LocalPlayerTelemetry {
  const effectiveUserId = userId || 'guest_user'
  const previous = getLocalPlayerTelemetry(effectiveUserId)
  const next: LocalPlayerTelemetry = {
    ...previous,
    area_2_wave20_cleared:
      previous.area_2_wave20_cleared || areaId === 'astral_citadel',
    area_3_wave20_cleared:
      previous.area_3_wave20_cleared || areaId === 'molten_starforge',
    area_4_wave20_cleared:
      Boolean(previous.area_4_wave20_cleared) || areaId === 'chronos_singularity',
    updated_at: new Date().toISOString()
  }
  safeWriteStorage(getStatsStorageKey(effectiveUserId), next)
  notifyTelemetryListeners()
  return next
}

export function hydratePlayerTelemetry(
  userId: string,
  patch: Partial<LocalPlayerTelemetry>
): LocalPlayerTelemetry {
  const effectiveUserId = userId || 'guest_user'
  const current = getLocalPlayerTelemetry(effectiveUserId)

  const mergedHeroStats: Record<string, HeroAggregateStat> = { ...current.hero_stats }
  if (patch.hero_stats && typeof patch.hero_stats === 'object') {
    for (const [heroId, stat] of Object.entries(patch.hero_stats)) {
      if (!stat || typeof stat !== 'object') continue
      const existing = mergedHeroStats[heroId]
      mergedHeroStats[heroId] = {
        heroId,
        gamesPlayed: Math.max(existing?.gamesPlayed || 0, Number(stat.gamesPlayed) || 0),
        highestWave: Math.max(existing?.highestWave || 0, Number(stat.highestWave) || 0),
        highestScore: Math.max(existing?.highestScore || 0, Number(stat.highestScore) || 0),
        totalScore: Math.max(existing?.totalScore || 0, Number(stat.totalScore) || 0)
      }
    }
  }

  const recentRunMap = new Map<string, LocalRunRecord>()
  for (const r of [...(patch.recent_runs || []), ...(current.recent_runs || [])]) {
    if (r && typeof r === 'object' && typeof r.id === 'string' && r.id) {
      if (!recentRunMap.has(r.id)) recentRunMap.set(r.id, r)
    }
  }
  const mergedRecentRuns = Array.from(recentRunMap.values())
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 20)

  const nextHighestWave = Math.max(current.highest_wave, Number(patch.highest_wave) || 0)

  const next: LocalPlayerTelemetry = {
    ...current,
    total_enemies_defeated: Math.max(current.total_enemies_defeated, Number(patch.total_enemies_defeated) || 0),
    total_coins_collected: Math.max(current.total_coins_collected, Number(patch.total_coins_collected) || 0),
    longest_damage_free_wave_streak: Math.max(
      current.longest_damage_free_wave_streak,
      Number(patch.longest_damage_free_wave_streak) || 0
    ),
    total_games: Math.max(current.total_games, Number(patch.total_games) || 0),
    highest_wave: nextHighestWave,
    highest_score: Math.max(current.highest_score, Number(patch.highest_score) || 0),
    total_score: Math.max(current.total_score, Number(patch.total_score) || 0),
    max_single_run_coins: Math.max(current.max_single_run_coins, Number(patch.max_single_run_coins) || 0),
    total_xp: Math.max(current.total_xp, Number(patch.total_xp) || 0),
    level: Math.max(current.level, Number(patch.level) || 1),
    wave_15_cleared: Boolean(current.wave_15_cleared || patch.wave_15_cleared),
    area_2_wave20_cleared: Boolean(current.area_2_wave20_cleared || patch.area_2_wave20_cleared),
    area_3_wave20_cleared: Boolean(current.area_3_wave20_cleared || patch.area_3_wave20_cleared),
    area_4_wave20_cleared: Boolean(current.area_4_wave20_cleared || patch.area_4_wave20_cleared),
    boss_victories: Math.max(current.boss_victories || 0, Number(patch.boss_victories) || 0),
    favorite_hero: patch.favorite_hero || current.favorite_hero,
    hero_stats: mergedHeroStats,
    recent_runs: mergedRecentRuns,
    updated_at: patch.updated_at || new Date().toISOString()
  }
  safeWriteStorage(getStatsStorageKey(effectiveUserId), next)
  notifyTelemetryListeners()
  return next
}

export function resetLocalPlayerTelemetry(userId = 'guest_user'): LocalPlayerTelemetry {
  const effectiveUserId = userId || 'guest_user'
  const fresh = getDefaultTelemetry(effectiveUserId)
  safeWriteStorage(getStatsStorageKey(effectiveUserId), fresh)
  notifyTelemetryListeners()
  return fresh
}

export function usePlayerTelemetry(userId?: string | null): LocalPlayerTelemetry {
  const effectiveUserId = userId || 'guest_user'
  const [telemetry, setTelemetry] = useState<LocalPlayerTelemetry>(() =>
    getLocalPlayerTelemetry(effectiveUserId)
  )

  useEffect(() => {
    setTelemetry(getLocalPlayerTelemetry(effectiveUserId))
    const unsub = subscribePlayerTelemetry(() => {
      setTelemetry(getLocalPlayerTelemetry(effectiveUserId))
    })
    return unsub
  }, [effectiveUserId])

  return telemetry
}

export function useOperativeProfile(userId?: string | null): OperativeProfile {
  const effectiveUserId = userId || 'guest_user'
  const [profile, setProfile] = useState<OperativeProfile>(() =>
    getOperativeProfile(effectiveUserId)
  )

  useEffect(() => {
    setProfile(getOperativeProfile(effectiveUserId))
    const unsub = subscribeOperativeProfile(() => {
      setProfile(getOperativeProfile(effectiveUserId))
    })
    return unsub
  }, [effectiveUserId])

  return profile
}

/**
 * Evaluate all 4 achievements against current player telemetry
 */
export function evaluateAchievements(
  telemetry: Pick<
    LocalPlayerTelemetry,
    'total_enemies_defeated' | 'max_single_run_coins' | 'longest_damage_free_wave_streak'
  >
): AchievementProgress[] {
  return seedAchievements.map((achievement) => {
    let current = 0
    let target = 1

    switch (achievement.id) {
      case 'ach_01':
        current = telemetry.total_enemies_defeated
        target = ACHIEVEMENT_THRESHOLDS.FIRST_CONTACT_ENEMIES
        break
      case 'ach_02':
        current = telemetry.max_single_run_coins
        target = ACHIEVEMENT_THRESHOLDS.GOLD_HOARDER_COINS
        break
      case 'ach_03':
        current = telemetry.total_enemies_defeated
        target = ACHIEVEMENT_THRESHOLDS.SWARMSLAYER_ENEMIES
        break
      case 'ach_04':
        current = telemetry.longest_damage_free_wave_streak
        target = ACHIEVEMENT_THRESHOLDS.UNTOUCHABLE_STREAK
        break
      default:
        current = 0
        target = 1
    }

    const percent = Math.min(100, Math.round((current / target) * 100))
    return {
      achievement,
      unlocked: current >= target,
      current,
      target,
      percent
    }
  })
}

/**
 * Submit a completed run score & update lifetime player telemetry
 */
export async function submitScore(input: SubmitScoreInput): Promise<{
  scoreRecord: LocalRunRecord
  telemetry: LocalPlayerTelemetry
  newlyUnlocked: AchievementProgress[]
}> {
  const effectiveUserId = input.userId || 'guest_user'
  const profile = getOperativeProfile(effectiveUserId)
  const survivalSeconds = Math.max(0, Math.floor(input.survivalSeconds))
  const coinsCollected = Math.max(0, Math.floor(input.coinsCollected))
  const enemiesDefeated = Math.max(0, Math.floor(input.enemiesDefeated))
  const streak = Math.max(0, Math.floor(input.damageFreeWaveStreak))
  const waveReached = Math.max(1, input.waveReached || estimateWaveFromSeconds(survivalSeconds))
  const finalScore = calculateScoreFormula(survivalSeconds, coinsCollected)
  const playerName = (input.playerName || profile.username || 'Guest Operative').trim()

  const prevTelemetry = getLocalPlayerTelemetry(effectiveUserId)
  const prevUnlockedIds = new Set(
    evaluateAchievements(prevTelemetry)
      .filter((a) => a.unlocked)
      .map((a) => a.achievement.id)
  )

  let insertedRow: ScoresRow | null = null

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('scores')
        .insert({
          user_id: input.userId || null,
          player_name: playerName,
          final_score: finalScore,
          survival_seconds: survivalSeconds,
          coins_collected: coinsCollected,
          enemies_defeated: enemiesDefeated,
          damage_free_wave_streak: streak,
          hero_used: input.heroUsed
        })
        .select()
        .single()

      if (!error && data) {
        insertedRow = data as ScoresRow
      }
    } catch (err) {
      console.warn('Supabase score insert unavailable, persisting locally', err)
    }
  }

  const localScoreId = `run_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
  const scoreRecord: LocalRunRecord = insertedRow
    ? {
        ...insertedRow,
        wave_reached: waveReached,
        area_id: input.areaId || 'carbon_sector',
        victory: Boolean(input.victory),
        isCurrentUser: true
      }
    : {
        id: localScoreId,
        user_id: input.userId || null,
        player_name: playerName,
        final_score: finalScore,
        survival_seconds: survivalSeconds,
        coins_collected: coinsCollected,
        enemies_defeated: enemiesDefeated,
        damage_free_wave_streak: streak,
        hero_used: input.heroUsed,
        wave_reached: waveReached,
        area_id: input.areaId || 'carbon_sector',
        victory: Boolean(input.victory),
        created_at: new Date().toISOString(),
        isCurrentUser: true
      }

  // Persist globally to Firestore so runs appear across all devices
  await publishScoreToFirestore({
    id: scoreRecord.id,
    userId: input.userId || null,
    playerName,
    survivalSeconds,
    coinsCollected,
    enemiesDefeated,
    damageFreeWaveStreak: streak,
    heroUsed: input.heroUsed,
    waveReached,
    areaId: input.areaId || 'carbon_sector',
    victory: Boolean(input.victory)
  })

  // Persist to local score table so leaderboards immediately reflect local & guest runs
  const currentScores = getLocalScores()
  const nextScores = [scoreRecord, ...currentScores]
  safeWriteStorage(SCORES_STORAGE_KEY, nextScores)

  // Update telemetry
  const prevHeroStat = prevTelemetry.hero_stats[input.heroUsed] || {
    heroId: input.heroUsed,
    gamesPlayed: 0,
    highestWave: 0,
    highestScore: 0,
    totalScore: 0
  }

  const nextHeroStats: Record<string, HeroAggregateStat> = {
    ...prevTelemetry.hero_stats,
    [input.heroUsed]: {
      heroId: input.heroUsed,
      gamesPlayed: prevHeroStat.gamesPlayed + 1,
      highestWave: Math.max(prevHeroStat.highestWave, waveReached),
      highestScore: Math.max(prevHeroStat.highestScore, finalScore),
      totalScore: prevHeroStat.totalScore + finalScore
    }
  }

  // Favorite hero is the one with the most games played
  let favoriteHero = input.heroUsed
  let maxGames = -1
  for (const stat of Object.values(nextHeroStats)) {
    if (stat.gamesPlayed > maxGames) {
      maxGames = stat.gamesPlayed
      favoriteHero = stat.heroId
    }
  }

  const earnedXP = Math.max(25, enemiesDefeated * 10 + waveReached * 50)
  const nextTotalXP = prevTelemetry.total_xp + earnedXP

  const didBeatWave15 = Boolean(input.victory && waveReached >= 15)
  const didBeatAreaTwo = Boolean(
    input.victory && input.areaId === 'astral_citadel' && waveReached >= 20
  )
  const didBeatAreaThree = Boolean(
    input.victory && input.areaId === 'molten_starforge' && waveReached >= 20
  )
  const didBeatAreaFour = Boolean(
    input.victory && input.areaId === 'chronos_singularity' && waveReached >= 20
  )

  const nextTelemetry: LocalPlayerTelemetry = {
    user_id: input.userId || prevTelemetry.user_id || 'guest_user',
    total_enemies_defeated: prevTelemetry.total_enemies_defeated + enemiesDefeated,
    total_coins_collected: prevTelemetry.total_coins_collected + coinsCollected,
    longest_damage_free_wave_streak: Math.max(prevTelemetry.longest_damage_free_wave_streak, streak),
    updated_at: new Date().toISOString(),
    total_games: prevTelemetry.total_games + 1,
    highest_wave: Math.max(prevTelemetry.highest_wave, waveReached),
    highest_score: Math.max(prevTelemetry.highest_score, finalScore),
    total_score: prevTelemetry.total_score + finalScore,
    max_single_run_coins: Math.max(prevTelemetry.max_single_run_coins, coinsCollected),
    total_xp: nextTotalXP,
    level: Math.max(1, Math.floor(nextTotalXP / 500) + 1),
    wave_15_cleared: Boolean(prevTelemetry.wave_15_cleared || didBeatWave15),
    area_2_wave20_cleared: Boolean(prevTelemetry.area_2_wave20_cleared || didBeatAreaTwo),
    area_3_wave20_cleared: Boolean(prevTelemetry.area_3_wave20_cleared || didBeatAreaThree),
    area_4_wave20_cleared: Boolean(prevTelemetry.area_4_wave20_cleared || didBeatAreaFour),
    boss_victories: (prevTelemetry.boss_victories || 0) + (didBeatWave15 ? 1 : 0),
    favorite_hero: favoriteHero,
    hero_stats: nextHeroStats,
    recent_runs: [scoreRecord, ...prevTelemetry.recent_runs].slice(0, 20)
  }

  // Initialize Shop wallet from pre-run telemetry before writing updated telemetry to avoid double-seeding
  getShopAccountState(effectiveUserId)

  safeWriteStorage(getStatsStorageKey(effectiveUserId), nextTelemetry)
  notifyTelemetryListeners()

  if (!input.coinsAlreadyBanked && coinsCollected > 0) {
    creditShopCoins(effectiveUserId, coinsCollected)
  }

  // Also sync authenticated user telemetry to Supabase player_stats if configured
  if (supabase && input.userId) {
    try {
      const { data: existingStats } = await supabase
        .from('player_stats')
        .select('*')
        .eq('user_id', input.userId)
        .maybeSingle()

      const mergedEnemies = (existingStats?.total_enemies_defeated || 0) + enemiesDefeated
      const mergedCoins = (existingStats?.total_coins_collected || 0) + coinsCollected
      const mergedStreak = Math.max(existingStats?.longest_damage_free_wave_streak || 0, streak)

      await supabase.from('player_stats').upsert({
        user_id: input.userId,
        total_enemies_defeated: mergedEnemies,
        total_coins_collected: mergedCoins,
        longest_damage_free_wave_streak: mergedStreak,
        updated_at: new Date().toISOString()
      })
    } catch (err) {
      console.warn('Supabase player_stats sync failed, kept local telemetry', err)
    }
  }

  const nextAchievementState = evaluateAchievements(nextTelemetry)
  const newlyUnlocked = nextAchievementState.filter(
    (item) => item.unlocked && !prevUnlockedIds.has(item.achievement.id)
  )

  return {
    scoreRecord,
    telemetry: nextTelemetry,
    newlyUnlocked
  }
}

export interface GetScoresOptions {
  timeRange?: 'allTime' | 'daily' | 'weekly' | 'monthly'
  heroId?: string
  areaId?: string
  search?: string
  sortBy?: 'final_score' | 'survival_seconds' | 'coins_collected' | 'wave_reached'
  currentUserId?: string | null
  limit?: number
}

export function mergeAndFilterScores(
  cloudRecords: NormalizedCloudRunRecord[],
  options: GetScoresOptions = {}
): LocalRunRecord[] {
  const {
    timeRange = 'allTime',
    heroId = 'all',
    areaId = 'all',
    search = '',
    sortBy = 'final_score',
    currentUserId = null,
    limit = 100
  } = options

  const local = getLocalScores().map((r) => ({
    ...r,
    isCurrentUser: Boolean(currentUserId && r.user_id === currentUserId)
  }))

  const remoteIds = new Set(cloudRecords.map((r) => r.id))
  const localOnly = local.filter((r) => !remoteIds.has(r.id))
  let records: LocalRunRecord[] = [...cloudRecords, ...localOnly]

  const now = Date.now()
  if (timeRange === 'daily') {
    records = records.filter((r) => now - new Date(r.created_at).getTime() <= 86400000)
  } else if (timeRange === 'weekly') {
    records = records.filter((r) => now - new Date(r.created_at).getTime() <= 86400000 * 7)
  } else if (timeRange === 'monthly') {
    records = records.filter((r) => now - new Date(r.created_at).getTime() <= 86400000 * 30)
  }

  if (areaId === 'campaign') {
    records = records.filter((r) => {
      const area = r.area_id || 'carbon_sector'
      return area !== 'boss_rush' && area !== 'daily_challenge'
    })
  } else if (areaId && areaId !== 'all') {
    records = records.filter((r) => (r.area_id || 'carbon_sector') === areaId)
  }

  if (heroId && heroId !== 'all') {
    records = records.filter((r) => r.hero_used === heroId)
  }

  if (search.trim()) {
    const q = search.trim().toLowerCase()
    records = records.filter((r) => r.player_name.toLowerCase().includes(q))
  }

  records.sort((a, b) => {
    const aVal = a[sortBy] ?? a.final_score
    const bVal = b[sortBy] ?? b.final_score
    return bVal - aVal
  })

  return records.slice(0, limit)
}

/**
 * Fetch leaderboard scores globally from Firestore (and Supabase if configured) with local merge
 */
export async function getScores(options: GetScoresOptions = {}): Promise<LocalRunRecord[]> {
  const {
    currentUserId = null,
    limit = 100
  } = options

  const cloudScores: NormalizedCloudRunRecord[] = await fetchGlobalScoresFromFirestore(
    limit,
    currentUserId
  )

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('scores')
        .select('*')
        .order('final_score', { ascending: false })
        .limit(limit)

      if (!error && data && data.length > 0) {
        const seenIds = new Set(cloudScores.map((c) => c.id))
        for (const row of data as ScoresRow[]) {
          if (!seenIds.has(row.id)) {
            cloudScores.push({
              ...row,
              wave_reached: estimateWaveFromSeconds(row.survival_seconds),
              isCurrentUser: Boolean(currentUserId && row.user_id === currentUserId)
            })
          }
        }
      }
    } catch (err) {
      console.warn('Supabase scores fetch unavailable, using Firestore/local leaderboard', err)
    }
  }

  return mergeAndFilterScores(cloudScores, options)
}

export async function getTopScores(limit = 3, currentUserId?: string | null): Promise<LocalRunRecord[]> {
  return getScores({ limit, currentUserId })
}

export async function getPlayerTelemetry(userId?: string | null): Promise<LocalPlayerTelemetry> {
  const local = getLocalPlayerTelemetry(userId || 'guest_user')

  if (supabase && userId) {
    try {
      const { data, error } = await supabase
        .from('player_stats')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle()

      if (!error && data) {
        return {
          ...local,
          total_enemies_defeated: Math.max(local.total_enemies_defeated, data.total_enemies_defeated),
          total_coins_collected: Math.max(local.total_coins_collected, data.total_coins_collected),
          longest_damage_free_wave_streak: Math.max(
            local.longest_damage_free_wave_streak,
            data.longest_damage_free_wave_streak
          ),
          updated_at: data.updated_at || local.updated_at
        }
      }
    } catch {
      // Fallback to local telemetry
    }
  }

  return local
}
