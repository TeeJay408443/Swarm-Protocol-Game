/**
 * Malakor — Secret Dev-Only Two-Handed Boss Configuration
 *
 * Phase 1: Malakor hovers veiled behind an invulnerable obsidian-crimson
 * Chain Seal while flanked by two independent combat hands (Bastion Fist & Rift Claw).
 * Once both hands are shattered, an Awakening Cutscene triggers and the Unsealed
 * Sovereign enters Phase 2 & Phase 3 direct combat.
 */

import type { EnemiesRow } from '../types/database'

export const TWIN_HAND_BOSS_ID = 'boss_secret_twin_hands'
export const TWIN_HAND_LEFT_ID = 'boss_secret_twin_hand_left'
export const TWIN_HAND_RIGHT_ID = 'boss_secret_twin_hand_right'

export const TWIN_HAND_AWAKENING_CUTSCENE_DURATION_SECONDS = 5.2
export const TWIN_HAND_AWAKENING_LINE2_DELAY_SECONDS = 2.1
export const TWIN_HAND_SCREAM_DURATION_SECONDS = 1.15

export const TWIN_HAND_DIVE_SLAM_DROP_SECONDS = 0.22
export const TWIN_HAND_DIVE_SLAM_SHOCKWAVE_RADIUS = 104
export const TWIN_HAND_MOUTH_LASER_LENGTH = 1700
export const TWIN_HAND_SIDE_WAVE_MARGIN = 128

export const TWIN_HAND_BOSS_CUTSCENE_LINES = {
  speaker: 'MALAKOR',
  line1: 'THE SHACKLES ARE BROKEN...',
  line2: 'BEHOLD THE SOVEREIGN UNSEALED.'
} as const

export const TWIN_HAND_BOSS_PALETTE = {
  obsidian: '#111827',
  crimson: '#F43F5E',
  bloodGlow: '#FB7185',
  amberGold: '#F59E0B',
  coreGold: '#FDE68A',
  violetRift: '#A855F7',
  ivory: '#FFFBEB'
} as const

export const TWIN_HAND_BOSS_STATS = {
  coreBaseHp: 34_500_000,
  handBaseHp: 5_250_000,
  coreBaseDamage: 34,
  handBaseDamage: 24,
  coreSize: 108,
  handSize: 66,
  coreDamageReduction: 0.28,
  handDamageReduction: 0.14,
  sealedCoreFloatOffsetY: 295,
  handFlankSpread: 420
} as const

export const TWIN_HAND_BOSS_TEMPLATE: EnemiesRow = {
  id: TWIN_HAND_BOSS_ID,
  name: 'Malakor',
  category: 'Boss',
  hp: TWIN_HAND_BOSS_STATS.coreBaseHp,
  speed: 0.58,
  coin_value: 0,
  description:
    'Dev-only Two-Handed Boss sealed behind obsidian chains; defeat Bastion Fist and Rift Claw to shatter the seal and awaken the Unsealed Sovereign.'
}

export const TWIN_HAND_LEFT_TEMPLATE: EnemiesRow = {
  id: TWIN_HAND_LEFT_ID,
  name: 'Bastion Fist',
  category: 'Boss',
  hp: TWIN_HAND_BOSS_STATS.handBaseHp,
  speed: 0.68,
  coin_value: 0,
  description:
    'Left armored gauntlet of Malakor; crushes targets with telegraphed meteor slams and heavy knuckle shockwaves.'
}

export const TWIN_HAND_RIGHT_TEMPLATE: EnemiesRow = {
  id: TWIN_HAND_RIGHT_ID,
  name: 'Rift Claw',
  category: 'Boss',
  hp: TWIN_HAND_BOSS_STATS.handBaseHp,
  speed: 0.76,
  coin_value: 0,
  description:
    'Right clawed gauntlet of Malakor; slices across lanes with rapid claw dashes and curving void crescents.'
}

export function isTwinHandBossId(enemyId?: string | null): boolean {
  return (
    enemyId === TWIN_HAND_BOSS_ID ||
    enemyId === TWIN_HAND_LEFT_ID ||
    enemyId === TWIN_HAND_RIGHT_ID
  )
}

export function isTwinHandGauntletId(enemyId?: string | null): boolean {
  return enemyId === TWIN_HAND_LEFT_ID || enemyId === TWIN_HAND_RIGHT_ID
}
