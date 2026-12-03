/**
 * Global Leaderboard Scores Service (Firestore)
 * Persists and queries public run scores across all devices.
 */

import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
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

export interface CloudScoreDocument {
  id: string
  userId: string
  authType: 'clerk' | 'google' | 'local' | 'guest'
  playerName: string
  finalScore: number
  survivalSeconds: number
  coinsCollected: number
  enemiesDefeated: number
  damageFreeWaveStreak: number
  heroUsed: string
  waveReached: number
  areaId: string
  victory: boolean
  isPublic: boolean
  createdAt: Timestamp | string
}

export interface NormalizedCloudRunRecord {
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
  auth_type?: 'clerk' | 'google' | 'local' | 'guest'
  created_at: string
  isCurrentUser?: boolean
}

export function sanitizeFirestoreId(raw: string | null | undefined, fallback = 'guest_user'): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 128)
  return cleaned.length > 0 ? cleaned : fallback
}

function timestampToIso(val: unknown): string {
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as Timestamp).toDate === 'function') {
    return (val as Timestamp).toDate().toISOString()
  }
  if (typeof val === 'string' && val.length > 0) return val
  return new Date().toISOString()
}

function docToRunRecord(data: Record<string, unknown>, currentUserId?: string | null): NormalizedCloudRunRecord {
  const userIdStr = typeof data.userId === 'string' ? data.userId : 'guest_user'
  const userId = userIdStr === 'guest_user' ? null : userIdStr
  return {
    id: String(data.id || ''),
    user_id: userId,
    player_name: String(data.playerName || 'Operative'),
    final_score: Number(data.finalScore) || 0,
    survival_seconds: Number(data.survivalSeconds) || 0,
    coins_collected: Number(data.coinsCollected) || 0,
    enemies_defeated: Number(data.enemiesDefeated) || 0,
    damage_free_wave_streak: Number(data.damageFreeWaveStreak) || 0,
    hero_used: String(data.heroUsed || 'hero_01'),
    wave_reached: Math.max(1, Number(data.waveReached) || 1),
    area_id: typeof data.areaId === 'string' ? data.areaId : undefined,
    victory: Boolean(data.victory),
    auth_type:
      data.authType === 'clerk' ||
      data.authType === 'google' ||
      data.authType === 'local' ||
      data.authType === 'guest'
        ? data.authType
        : 'guest',
    created_at: timestampToIso(data.createdAt),
    isCurrentUser: Boolean(currentUserId && userId === currentUserId)
  }
}

export async function publishScoreToFirestore(input: {
  id: string
  userId?: string | null
  playerName: string
  survivalSeconds: number
  coinsCollected: number
  enemiesDefeated: number
  damageFreeWaveStreak: number
  heroUsed: string
  waveReached: number
  areaId?: string
  victory?: boolean
}): Promise<NormalizedCloudRunRecord | null> {
  if (!isBrowserEnvironment) return null

  const fbUser = firebaseAuth?.currentUser ?? null
  const hasClerkIdentity = fbUser
    ? (await fbUser.getIdTokenResult()).claims.authSource === 'clerk'
    : false
  const isClerkUser = Boolean(
    fbUser &&
      fbUser.emailVerified &&
      hasClerkIdentity &&
      (!input.userId || input.userId === fbUser.uid)
  )

  const scoreId = sanitizeFirestoreId(input.id, `run_${Date.now()}`)
  const resolvedUserId = isClerkUser
    ? fbUser!.uid
    : sanitizeFirestoreId(input.userId, 'guest_user')
  const authType: 'clerk' | 'google' | 'local' | 'guest' = isClerkUser
    ? 'clerk'
    : resolvedUserId.startsWith('acct_')
      ? 'local'
      : 'guest'

  const survivalSeconds = Math.max(0, Math.min(86400, Math.floor(input.survivalSeconds)))
  const coinsCollected = Math.max(0, Math.min(1000000, Math.floor(input.coinsCollected)))
  const finalScore = survivalSeconds * 10 + coinsCollected * 25
  const playerName = (input.playerName || 'Guest Operative').trim().slice(0, 32) || 'Guest Operative'

  const payload = {
    id: scoreId,
    userId: resolvedUserId,
    authType,
    playerName,
    finalScore,
    survivalSeconds,
    coinsCollected,
    enemiesDefeated: Math.max(0, Math.min(1000000, Math.floor(input.enemiesDefeated))),
    damageFreeWaveStreak: Math.max(0, Math.min(999, Math.floor(input.damageFreeWaveStreak))),
    heroUsed: sanitizeFirestoreId(input.heroUsed, 'hero_01').slice(0, 64),
    waveReached: Math.max(1, Math.min(999, Math.floor(input.waveReached || 1))),
    areaId: sanitizeFirestoreId(input.areaId, 'carbon_sector').slice(0, 64),
    victory: Boolean(input.victory),
    isPublic: true,
    createdAt: serverTimestamp()
  }

  const path = `scores/${scoreId}`
  try {
    await setDoc(doc(db, 'scores', scoreId), payload)
    return docToRunRecord(
      { ...payload, createdAt: new Date().toISOString() },
      resolvedUserId === 'guest_user' ? null : resolvedUserId
    )
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      handleFirestoreError(error, OperationType.CREATE, path)
    }
    console.warn('Firestore score publish failed (offline fallback retained):', error)
    return null
  }
}

export async function fetchGlobalScoresFromFirestore(
  limitCount = 100,
  currentUserId?: string | null
): Promise<NormalizedCloudRunRecord[]> {
  if (!isBrowserEnvironment) return []

  const safeLimit = Math.max(1, Math.min(250, Math.floor(limitCount)))
  const q = query(
    collection(db, 'scores'),
    where('finalScore', '>=', 0),
    orderBy('finalScore', 'desc'),
    limit(safeLimit)
  )

  try {
    const snap = await getDocs(q)
    return snap.docs.map((d) => docToRunRecord(d.data() as Record<string, unknown>, currentUserId))
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      handleFirestoreError(error, OperationType.LIST, 'scores')
    }
    console.warn('Firestore scores fetch failed, using local fallback:', error)
    return []
  }
}

export function subscribeGlobalScoresFromFirestore(
  limitCount: number,
  currentUserId: string | null | undefined,
  onScores: (scores: NormalizedCloudRunRecord[]) => void
): () => void {
  if (!isBrowserEnvironment) return () => {}

  const safeLimit = Math.max(1, Math.min(250, Math.floor(limitCount)))
  const q = query(
    collection(db, 'scores'),
    where('finalScore', '>=', 0),
    orderBy('finalScore', 'desc'),
    limit(safeLimit)
  )

  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) =>
        docToRunRecord(d.data() as Record<string, unknown>, currentUserId)
      )
      onScores(rows)
    },
    (error) => {
      if (isPermissionDeniedError(error)) {
        handleFirestoreError(error, OperationType.LIST, 'scores')
      }
      console.warn('Firestore scores subscription error:', error)
    }
  )
}

export async function deleteGlobalScoreFromFirestore(scoreId: string): Promise<void> {
  if (!isBrowserEnvironment) return
  const safeId = sanitizeFirestoreId(scoreId)
  const path = `scores/${safeId}`
  try {
    await deleteDoc(doc(db, 'scores', safeId))
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path)
  }
}

export async function deleteScoresByUserFromFirestore(targetUserId: string): Promise<number> {
  if (!isBrowserEnvironment) return 0
  const safeUid = sanitizeFirestoreId(targetUserId)
  try {
    const q = query(
      collection(db, 'scores'),
      where('finalScore', '>=', 0),
      limit(250)
    )
    const snap = await getDocs(q)
    const matching = snap.docs.filter((d) => d.data()?.userId === safeUid)
    await Promise.all(matching.map((d) => deleteDoc(d.ref)))
    return matching.length
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `scores?userId=${safeUid}`)
  }
}
