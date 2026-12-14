import { useEffect, useState } from 'react'
import {
  DAILY_CHALLENGE_FIRST_CLEAR_BONUS_MATERIALS,
  DAILY_CHALLENGE_FIRST_CLEAR_COINS,
  DAILY_CHALLENGE_MAX_WAVE,
  getDailyDateKey
} from '../config/dailyChallenge'
import { PLAYABLE_BOSS_DROP_SETS } from '../config/bossCrafting'

export interface DailyChallengeAccountRecord {
  userId: string
  attempts: number
  clears: number
  streak: number
  longestStreak: number
  lastClearedDate: string | null
  lastAttemptDate: string | null
  claimedDateKeys: string[]
  bestWaveTodayDate: string | null
  bestWaveToday: number
  bestScore: number
  lastPlayedAt: string | null
}

const DAILY_CHALLENGE_STORAGE_KEY = 'swarm_protocol_daily_challenge_v1'
const memoryDailyStorage = new Map<string, string>()
const dailyListeners = new Set<() => void>()

function getStorageKey(userId?: string | null): string {
  const effective = !userId || userId === 'guest_user' ? 'guest_user' : userId
  return effective === 'guest_user'
    ? DAILY_CHALLENGE_STORAGE_KEY
    : `${DAILY_CHALLENGE_STORAGE_KEY}_${effective}`
}

function parseDateKeyUtcMs(dateKey: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim())
  if (!match) return null
  const y = Number(match[1])
  const m = Number(match[2])
  const d = Number(match[3])
  return Date.UTC(y, m - 1, d)
}

export function isConsecutiveDateKey(
  previousDateKey: string | null | undefined,
  currentDateKey: string
): boolean {
  if (!previousDateKey) return false
  const prevMs = parseDateKeyUtcMs(previousDateKey)
  const currMs = parseDateKeyUtcMs(currentDateKey)
  if (prevMs === null || currMs === null) return false
  return Math.round((currMs - prevMs) / 86400000) === 1
}

function readRecord(userId?: string | null): DailyChallengeAccountRecord {
  const effectiveUserId = userId || 'guest_user'
  const key = getStorageKey(effectiveUserId)
  const fallback: DailyChallengeAccountRecord = {
    userId: effectiveUserId,
    attempts: 0,
    clears: 0,
    streak: 0,
    longestStreak: 0,
    lastClearedDate: null,
    lastAttemptDate: null,
    claimedDateKeys: [],
    bestWaveTodayDate: null,
    bestWaveToday: 0,
    bestScore: 0,
    lastPlayedAt: null
  }
  try {
    const raw =
      typeof localStorage !== 'undefined'
        ? localStorage.getItem(key)
        : memoryDailyStorage.get(key)
    if (raw) {
      memoryDailyStorage.set(key, raw)
      const parsed = JSON.parse(raw) as Partial<DailyChallengeAccountRecord>
      return {
        ...fallback,
        ...parsed,
        userId: effectiveUserId,
        attempts: Math.max(0, Math.floor(parsed.attempts || 0)),
        clears: Math.max(0, Math.floor(parsed.clears || 0)),
        streak: Math.max(0, Math.floor(parsed.streak || 0)),
        longestStreak: Math.max(0, Math.floor(parsed.longestStreak || 0)),
        claimedDateKeys: Array.isArray(parsed.claimedDateKeys)
          ? parsed.claimedDateKeys.filter((d): d is string => typeof d === 'string').slice(-60)
          : [],
        bestWaveToday: Math.max(
          0,
          Math.min(DAILY_CHALLENGE_MAX_WAVE, Math.floor(parsed.bestWaveToday || 0))
        ),
        bestScore: Math.max(0, Math.floor(parsed.bestScore || 0))
      }
    }
  } catch {
    // Ignore storage issues
  }
  return fallback
}

function writeRecord(record: DailyChallengeAccountRecord): void {
  const key = getStorageKey(record.userId)
  const serialized = JSON.stringify(record)
  memoryDailyStorage.set(key, serialized)
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, serialized)
    }
  } catch {
    // Ignore quota issues
  }
  dailyListeners.forEach((listener) => {
    try {
      listener()
    } catch {
      // Ignore subscriber errors
    }
  })
}

export function getDailyChallengeRecord(userId?: string | null): DailyChallengeAccountRecord {
  return readRecord(userId)
}

export function isDailyClearedToday(
  userId?: string | null,
  dateKey: string = getDailyDateKey()
): boolean {
  const record = readRecord(userId)
  return record.claimedDateKeys.includes(dateKey)
}

export function pickDailyFirstClearMaterials(
  dateKey: string,
  count: number = DAILY_CHALLENGE_FIRST_CLEAR_BONUS_MATERIALS
): Array<{ id: string; name: string }> {
  const highTierPool = PLAYABLE_BOSS_DROP_SETS.filter(
    (set) => set.id !== 'aegis_commander' && set.id !== 'omega_overlord'
  ).flatMap((set) => set.materials)
  const fallbackPool = PLAYABLE_BOSS_DROP_SETS.flatMap((set) => set.materials)
  const pool = highTierPool.length > 0 ? highTierPool : fallbackPool
  if (pool.length === 0 || count <= 0) return []

  let seed = 0
  for (let i = 0; i < dateKey.length; i++) {
    seed = (seed * 31 + dateKey.charCodeAt(i)) >>> 0
  }
  const picked: Array<{ id: string; name: string }> = []
  for (let i = 0; i < count; i++) {
    const idx = (seed + i * 7) % pool.length
    const mat = pool[idx]
    if (mat) {
      picked.push({ id: mat.id, name: mat.name })
    }
  }
  return picked
}

export interface DailyAttemptResult {
  record: DailyChallengeAccountRecord
  firstClearBonusGranted: boolean
  bonusCoinsGranted: number
  bonusMaterials: Array<{ id: string; name: string }>
}

export function recordDailyChallengeAttempt(
  userId: string | null | undefined,
  input: {
    dateKey?: string
    waveReached: number
    cleared: boolean
    score: number
  }
): DailyAttemptResult {
  const dateKey = input.dateKey || getDailyDateKey()
  const current = readRecord(userId)
  const safeWave = Math.max(
    1,
    Math.min(DAILY_CHALLENGE_MAX_WAVE, Math.floor(input.waveReached || 1))
  )
  const safeScore = Math.max(0, Math.floor(input.score || 0))
  const alreadyClaimedToday = current.claimedDateKeys.includes(dateKey)
  const firstClearBonusGranted = Boolean(input.cleared && !alreadyClaimedToday)

  let nextStreak = current.streak
  if (input.cleared) {
    if (current.lastClearedDate === dateKey) {
      nextStreak = Math.max(1, current.streak)
    } else if (isConsecutiveDateKey(current.lastClearedDate, dateKey)) {
      nextStreak = Math.max(1, current.streak + 1)
    } else {
      nextStreak = 1
    }
  }

  const nextClaimed = firstClearBonusGranted
    ? [...current.claimedDateKeys, dateKey].slice(-60)
    : current.claimedDateKeys

  const nextBestWaveToday =
    current.bestWaveTodayDate === dateKey
      ? Math.max(current.bestWaveToday, input.cleared ? DAILY_CHALLENGE_MAX_WAVE : safeWave)
      : input.cleared
        ? DAILY_CHALLENGE_MAX_WAVE
        : safeWave

  const nextRecord: DailyChallengeAccountRecord = {
    userId: current.userId,
    attempts: current.attempts + 1,
    clears: current.clears + (input.cleared ? 1 : 0),
    streak: nextStreak,
    longestStreak: Math.max(current.longestStreak, nextStreak),
    lastClearedDate: input.cleared ? dateKey : current.lastClearedDate,
    lastAttemptDate: dateKey,
    claimedDateKeys: nextClaimed,
    bestWaveTodayDate: dateKey,
    bestWaveToday: nextBestWaveToday,
    bestScore: Math.max(current.bestScore, safeScore),
    lastPlayedAt: new Date().toISOString()
  }

  writeRecord(nextRecord)

  const bonusMaterials = firstClearBonusGranted
    ? pickDailyFirstClearMaterials(dateKey, DAILY_CHALLENGE_FIRST_CLEAR_BONUS_MATERIALS)
    : []

  return {
    record: nextRecord,
    firstClearBonusGranted,
    bonusCoinsGranted: firstClearBonusGranted ? DAILY_CHALLENGE_FIRST_CLEAR_COINS : 0,
    bonusMaterials
  }
}

export function useDailyChallengeRecord(userId?: string | null): DailyChallengeAccountRecord {
  const [record, setRecord] = useState<DailyChallengeAccountRecord>(() => readRecord(userId))

  useEffect(() => {
    setRecord(readRecord(userId))
    const listener = () => setRecord(readRecord(userId))
    dailyListeners.add(listener)
    return () => {
      dailyListeners.delete(listener)
    }
  }, [userId])

  return record
}
