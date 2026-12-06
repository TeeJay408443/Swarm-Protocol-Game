import { useEffect, useState } from 'react'
import { BOSS_RUSH_TOTAL_STAGES } from '../config/bossRush'

export interface BossRushAccountRecord {
  userId: string
  bestStage: number
  clears: number
  attempts: number
  fastestClearSeconds: number | null
  bestScore: number
  lastPlayedAt: string | null
}

const BOSS_RUSH_STORAGE_KEY = 'swarm_protocol_boss_rush_v1'
const memoryBossRushStorage = new Map<string, string>()
const bossRushListeners = new Set<() => void>()

function getStorageKey(userId?: string | null): string {
  const effective = !userId || userId === 'guest_user' ? 'guest_user' : userId
  return effective === 'guest_user'
    ? BOSS_RUSH_STORAGE_KEY
    : `${BOSS_RUSH_STORAGE_KEY}_${effective}`
}

function readRecord(userId?: string | null): BossRushAccountRecord {
  const effectiveUserId = userId || 'guest_user'
  const key = getStorageKey(effectiveUserId)
  const fallback: BossRushAccountRecord = {
    userId: effectiveUserId,
    bestStage: 0,
    clears: 0,
    attempts: 0,
    fastestClearSeconds: null,
    bestScore: 0,
    lastPlayedAt: null
  }
  try {
    const raw =
      typeof localStorage !== 'undefined'
        ? localStorage.getItem(key)
        : memoryBossRushStorage.get(key)
    if (raw) {
      memoryBossRushStorage.set(key, raw)
      const parsed = JSON.parse(raw) as Partial<BossRushAccountRecord>
      return {
        ...fallback,
        ...parsed,
        userId: effectiveUserId,
        bestStage: Math.max(0, Math.min(BOSS_RUSH_TOTAL_STAGES, Math.floor(parsed.bestStage || 0))),
        clears: Math.max(0, Math.floor(parsed.clears || 0)),
        attempts: Math.max(0, Math.floor(parsed.attempts || 0)),
        fastestClearSeconds:
          typeof parsed.fastestClearSeconds === 'number' && Number.isFinite(parsed.fastestClearSeconds)
            ? Math.max(1, Math.floor(parsed.fastestClearSeconds))
            : null,
        bestScore: Math.max(0, Math.floor(parsed.bestScore || 0))
      }
    }
  } catch {
    // Ignore storage issues
  }
  return fallback
}

function writeRecord(record: BossRushAccountRecord): void {
  const key = getStorageKey(record.userId)
  const serialized = JSON.stringify(record)
  memoryBossRushStorage.set(key, serialized)
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, serialized)
    }
  } catch {
    // Ignore quota issues
  }
  bossRushListeners.forEach((listener) => {
    try {
      listener()
    } catch {
      // Ignore subscriber errors
    }
  })
}

export function getBossRushRecord(userId?: string | null): BossRushAccountRecord {
  return readRecord(userId)
}

export function recordBossRushAttempt(
  userId: string | null | undefined,
  input: {
    stageReached: number
    cleared: boolean
    elapsedSeconds: number
    score: number
  }
): BossRushAccountRecord {
  const current = readRecord(userId)
  const safeStage = Math.max(
    1,
    Math.min(BOSS_RUSH_TOTAL_STAGES, Math.floor(input.stageReached || 1))
  )
  const safeSeconds = Math.max(1, Math.floor(input.elapsedSeconds || 1))
  const safeScore = Math.max(0, Math.floor(input.score || 0))

  const nextFastest = input.cleared
    ? current.fastestClearSeconds === null
      ? safeSeconds
      : Math.min(current.fastestClearSeconds, safeSeconds)
    : current.fastestClearSeconds

  const next: BossRushAccountRecord = {
    userId: current.userId,
    bestStage: Math.max(current.bestStage, input.cleared ? BOSS_RUSH_TOTAL_STAGES : safeStage),
    clears: current.clears + (input.cleared ? 1 : 0),
    attempts: current.attempts + 1,
    fastestClearSeconds: nextFastest,
    bestScore: Math.max(current.bestScore, safeScore),
    lastPlayedAt: new Date().toISOString()
  }
  writeRecord(next)
  return next
}

export function useBossRushRecord(userId?: string | null): BossRushAccountRecord {
  const [record, setRecord] = useState<BossRushAccountRecord>(() => readRecord(userId))

  useEffect(() => {
    setRecord(readRecord(userId))
    const listener = () => setRecord(readRecord(userId))
    bossRushListeners.add(listener)
    return () => {
      bossRushListeners.delete(listener)
    }
  }, [userId])

  return record
}
