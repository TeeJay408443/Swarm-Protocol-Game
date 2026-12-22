import type { ArenaId } from './arenas'
import { getDifficultyById, type DifficultyId } from './difficulties'
import { TWIN_HAND_BOSS_ID } from './twinHandBoss'

export const BOSS_RUSH_AREA_ID = 'boss_rush' as const

export interface BossRushStage {
  stage: number
  id: string
  bossEnemyId: string
  name: string
  subtitle: string
  areaId: ArenaId
  wave: number
  accentColor: string
  bonusCoins: number
  hpMultiplier?: number
}

export const BOSS_RUSH_STAGES: readonly BossRushStage[] = [
  {
    stage: 1,
    id: 'carbon-sector-overlord',
    bossEnemyId: 'enemy_04',
    name: 'Omega Overlord',
    subtitle: 'Area 1 · Carbon Sector Warden',
    areaId: 'carbon_sector',
    wave: 15,
    accentColor: '#38BDF8',
    bonusCoins: 150
  },
  {
    stage: 2,
    id: 'astral-archon',
    bossEnemyId: 'boss_a2_15',
    name: 'Solar Archon Seraph',
    subtitle: 'Area 2 · Radiant Prism Sovereign',
    areaId: 'astral_citadel',
    wave: 15,
    accentColor: '#FBBF24',
    bonusCoins: 250
  },
  {
    stage: 3,
    id: 'astral-scourge',
    bossEnemyId: 'boss_a2_20',
    name: 'Astral Scourge',
    subtitle: 'Area 2 · Two-Phase Cosmic Worm',
    areaId: 'astral_citadel',
    wave: 20,
    accentColor: '#A78BFA',
    bonusCoins: 400
  },
  {
    stage: 4,
    id: 'searing-juggernaut',
    bossEnemyId: 'boss_a3_15',
    name: 'Searing Juggernaut',
    subtitle: 'Area 3 · Starforge Colossus',
    areaId: 'molten_starforge',
    wave: 15,
    accentColor: '#FB923C',
    bonusCoins: 550
  },
  {
    stage: 5,
    id: 'inferno-champion',
    bossEnemyId: 'boss_a3_20',
    name: 'Inferno Champion',
    subtitle: 'Area 3 · Final Primordial Duel',
    areaId: 'molten_starforge',
    wave: 20,
    accentColor: '#F43F5E',
    bonusCoins: 850
  },
  {
    stage: 6,
    id: 'chronos-warden',
    bossEnemyId: 'boss_a4_15',
    name: 'Chronos Warden',
    subtitle: 'Area 4 · Temporal Grid Guardian',
    areaId: 'chronos_singularity',
    wave: 15,
    accentColor: '#8B5CF6',
    bonusCoins: 1150
  },
  {
    stage: 7,
    id: 'chronos-oblivion',
    bossEnemyId: TWIN_HAND_BOSS_ID,
    name: 'Archon Malakor',
    subtitle: 'Area 4 · Event Horizon Sovereign',
    areaId: 'chronos_singularity',
    wave: 20,
    accentColor: '#67E8F9',
    bonusCoins: 1600,
    hpMultiplier: 0.36
  }
]

export const BOSS_RUSH_TOTAL_STAGES = BOSS_RUSH_STAGES.length
export const BOSS_RUSH_CLEAR_BONUS_COINS = 500
export const BOSS_RUSH_INTERMISSION_HEAL_RATIO = 0.55
export const BOSS_RUSH_BOSS_HP_MULTIPLIER = 0.28
export const BOSS_RUSH_BOSS_DAMAGE_MULTIPLIER = 1.5

export function getBossRushStage(stageNumber: number): BossRushStage | undefined {
  return BOSS_RUSH_STAGES.find((entry) => entry.stage === stageNumber)
}

export function applyBossRushCombatTuning(input: {
  hp: number
  phaseTwoHp?: number
  damage: number
  damageScale: number
  hpMultiplier?: number
}): {
  hp: number
  phaseTwoHp?: number
  damage: number
  damageScale: number
  fixedAttackDamageMultiplier: number
} {
  const hpMult = input.hpMultiplier ?? BOSS_RUSH_BOSS_HP_MULTIPLIER
  return {
    hp: Math.max(1, Math.round(input.hp * hpMult)),
    phaseTwoHp:
      input.phaseTwoHp !== undefined
        ? Math.max(1, Math.round(input.phaseTwoHp * hpMult))
        : undefined,
    damage: Math.max(1, Math.round(input.damage * BOSS_RUSH_BOSS_DAMAGE_MULTIPLIER)),
    damageScale: Number((input.damageScale * BOSS_RUSH_BOSS_DAMAGE_MULTIPLIER).toFixed(3)),
    fixedAttackDamageMultiplier: BOSS_RUSH_BOSS_DAMAGE_MULTIPLIER
  }
}

export function computeBossRushStageCoinReward(
  stageNumber: number,
  difficultyId: DifficultyId,
  isFinalClear = false
): number {
  const stage = getBossRushStage(stageNumber)
  if (!stage) return 0
  const difficulty = getDifficultyById(difficultyId)
  const mult = Math.max(0.75, 1 + difficulty.coinBonusPercent / 100)
  const baseCoins = stage.bonusCoins + (isFinalClear ? BOSS_RUSH_CLEAR_BONUS_COINS : 0)
  return Math.max(10, Math.round(baseCoins * mult))
}
