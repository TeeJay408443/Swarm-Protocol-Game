/**
 * Game Container - 60 FPS Arena Combat Engine
 * Phases 7 & 9: Full real-time game loop with ref-based mutable state,
 * circle-to-circle collisions, auto-targeting weapons, wave/breather timing,
 * Wave 5 Mini-Boss, XP leveling, and Supabase/localStorage telemetry submission.
 */

import React, { useRef, useEffect, useState, useCallback } from 'react'
import { getAvatarAttackAudioEvents } from '../../../services/avatarAudio'
import { Camera } from '../../../game/engine/Camera'
import { GAME_ARENA_SIZE as ARENA_SIZE } from '../../../game/constants'
import { InputManager } from '../../../game/engine/InputManager'
import { isVisiblePlayerWeaponId, Player } from '../../../game/entities/Player'
import {
  BossArenaBounds,
  checkBossTelegraphHit,
  checkInferoFireColumnHit,
  checkAstralScourgeTailHit,
  checkDevourerSegmentHit,
  checkEnemyAoeHit,
  isAstralScourgePhaseTwoAttack,
  type BossTelegraphAttack,
  Enemy,
  resolveAstralOrbitalRingCollision,
  resolveEnemyCollisions
} from '../../../game/entities/Enemy'
import { Projectile } from '../../../game/entities/Projectile'
import { Coin } from '../../../game/entities/Coin'
import { Summon } from '../../../game/entities/Summon'
import { Collision } from '../../../game/utils/collision'
import { enemies as seedEnemies, upgrades as seedUpgrades } from '../../../db/seedData'
import { ALL_HEROES } from '../../../config/unlockableHeroes'
import {
  getHeroSignatureClass,
  getHeroSignatureClassMultiplier,
  getWeaponClass,
  getWeaponClassAbilityPower
} from '../../../config/weaponClasses'
import {
  BOSS_RUNTIME_PACE_MULTIPLIER,
  COIN_CONFIG,
  computeAttackKnockbackDistance,
  ENEMY_RUNTIME_PACE_MULTIPLIER,
  GAME_CONFIG,
  getEnemyHitDamage,
  getRegularEnemyScaling,
  getEnemyScaling,
  getShieldUpgradeCooldownSeconds,
  getUpgradeLevelPerkHint,
  getUpgradeLevelStats,
  getAstralRiftspikeWaveCount,
  getUpgradeOverdriveHint,
  getWaveRangedSpawnLimit,
  getWaveSpawnConfig,
  getXpForNextLevel,
  isShieldUpgradeId,
  LEVEL_UP_CONFIG,
  MAX_WEAPON_UPGRADE_LEVEL,
  PALADIN_SHIELD_BASH_KNOCKBACK_PX,
  REGULAR_ENEMY_BASE_HP_MULTIPLIER,
  selectEnemyTypeIndexForWave,
  SHIELD_DEFLECT_KNOCKBACK_BASE_PX,
  SHIELD_DEFLECT_KNOCKBACK_PER_LEVEL_PX,
  WAVE_CONFIG
} from '../../../config/gameConstants'
import {
  getEliteColor,
  getEliteVariantForCategory,
  shouldSpawnElite
} from '../../../config/eliteEnemies'
import {
  ENDLESS_BOSS_ATTACK_RATE,
  ENDLESS_HAZARD_CONFIG,
  ENDLESS_MODIFIERS,
  ENDLESS_SCARCE_HEALING_MULTIPLIER,
  isPlayerInsideEndlessHazard,
  type EndlessModifierId
} from '../../../config/endlessModifiers'
import {
  AREA_TWO_ENEMIES,
  AREA_THREE_ENEMIES,
  AREA_FOUR_ENEMIES,
  ArenaDefinition,
  ArenaId,
  ASTRAL_SCOURGE_BOSS_ID,
  ASTRAL_SCOURGE_CONTACT_DAMAGE,
  ASTRAL_SCOURGE_PHASE_ONE_HP,
  ASTRAL_SCOURGE_PHASE_TWO_HP,
  ASTRAL_SCOURGE_PHASE_TWO_CUTSCENE_SECONDS,
  BossCutsceneKind,
  BossCutsceneTheme,
  computeBossCutsceneShake,
  computeDevourerCutsceneCameraFrame,
  DEVOURER_CUTSCENE_DURATION_SECONDS,
  DEVOURER_CUTSCENE_THEME,
  AVATAR_CUTSCENE_DURATION_SECONDS,
  AVATAR_CUTSCENE_SCREAM_SECONDS,
  computeAvatarIntroCameraFrame,
  getAreaBossTemplateForWave,
  getAreaById,
  getAreaFinalBossCombatProfile,
  getAreaFinalBossCutsceneTheme,
  getAreaFinalBossHp,
  getAreaMaxWave,
  getAreaMiniBossCap,
  getAreaOneBossBuff,
  getAreaTwoBossBuff,
  getAreaThreeBossBuff,
  getAreaFourBossBuff,
  getAreaEnemies,
  getAstralScourgePhaseTwoCutsceneTheme,
  getDevSpawnableEnemyById,
  getWave15CutsceneTheme,
  AVATAR_OF_EMPTINESS_CUTSCENE_THEME,
  AVATAR_OF_EMPTINESS_ID,
  AVATAR_OF_EMPTINESS_TEMPLATE,
  TWIN_HAND_AWAKENING_CUTSCENE_THEME,
  SECRET_DEVOURER_OF_GODS_ID,
  SECRET_DEVOURER_OF_GODS_TEMPLATE,
  selectAreaEnemyTemplateForWave,
  shouldSpawnRegularEnemiesInWave,
  WAVE_15_CUTSCENE_DURATION_SECONDS
} from '../../../config/arenas'
import { drawAvatarOfEmptinessBackdrop } from '../../../game/entities/NamelessDeity'
import { getAvatarArmRipEvents } from '../../../game/entities/AvatarEmergence'
import { getBossDropSetId, PLAYABLE_BOSS_DROP_SETS } from '../../../config/bossCrafting'
import {
  computeDifficultyCoinPayout,
  DifficultyId,
  formatDifficultyCoinLabel,
  getDifficultyById
} from '../../../config/difficulties'
import {
  computeHeroBurnPerTick,
  getArcSlashConfig,
  getBeastmasterConfig,
  getChronoCloneConfig,
  getEngineerSummonBonuses,
  getGrimReaperWeaponConfig,
  getHeroAbility,
  getHeroCritBonuses,
  getHeroDamageReduction,
  getHeroFireRateBonus,
  getMuramasaWeaponConfig,
  getPairedHeroArcSlashBonus,
  getPaladinConfig,
  getPyroBurnConfig,
  getRangerHomingConfig,
  getSolarReaperConfig,
  getCryoSentinelConfig,
  getStarforgePyromancerConfig,
  getStormAssassinConfig,
  getSummonCountForUpgrade,
  getTempestSphereWeaponConfig,
  getVanguardConfig,
  HERO_ABILITY_CONSTANTS,
  getHeroSignatureAbility,
  resolveStartingUpgradeIds,
  shouldApplyHomingForHero
} from '../../../config/heroAbilities'
import {
  applyBossRushCombatTuning,
  BOSS_RUSH_AREA_ID,
  BOSS_RUSH_INTERMISSION_HEAL_RATIO,
  BOSS_RUSH_TOTAL_STAGES,
  computeBossRushStageCoinReward,
  getBossRushStage,
  type BossRushStage
} from '../../../config/bossRush'
import { recordBossRushAttempt } from '../../../services/bossRush'
import {
  DAILY_CHALLENGE_AREA_ID,
  DAILY_CHALLENGE_BOSS_COMBAT_PROFILE,
  DAILY_CHALLENGE_BOSS_TEMPLATE,
  DAILY_CHALLENGE_MAX_WAVE,
  getDailyBossCutsceneTheme,
  getDailyChallengeSpec,
  type DailyChallengeSpec
} from '../../../config/dailyChallenge'
import { recordDailyChallengeAttempt } from '../../../services/dailyChallenge'
import {
  getActiveWeaponEvolutions,
  getEligibleUnclaimedEvolutions,
  getEvolutionActivationHint,
  getEvolutionUpgradeCardId,
  parseEvolutionUpgradeCardId,
  WEAPON_EVOLUTIONS
} from '../../../config/weaponEvolutions'
import {
  AREA_FOUR_UPGRADES,
  AREA_THREE_UPGRADES,
  AREA_TWO_UPGRADES,
  getAvailableRunUpgrades
} from '../../../config/areaUpgrades'
import {
  CRIT_CONFIG,
  UNIVERSAL_CRIT_UPGRADE_IDS,
  UNIVERSAL_CRIT_UPGRADES,
  computeCritTextSwayAngle,
  formatDamageFloatingText,
  getDamageFloatingTextProfile,
  getPassiveCritUpgradeBonuses,
  getTemporalCapacitorBonuses,
  getWeaponCritProfile,
  rollCriticalHit
} from '../../../config/critSystem'
import type { UpgradesRow } from '../../../types/database'
import {
  calculateScoreFormula,
  getLocalPlayerTelemetry,
  getOperativeProfile,
  recordAreaCompletion,
  submitScore
} from '../../../services/scores'
import {
  getActiveWeaponAccessorySynergies,
  computeEquippedAccessoryBonuses,
  awardBossDropsForEnemy,
  awardMalakorFirstKillBonus,
  creditBossMaterials,
  creditShopCoins,
  getShopAccountState,
  getShopRelicById,
  shopWeaponsAsUpgrades,
  type ComputedAccessoryBonuses,
  type ShopRelicItem,
  type WeaponAccessorySynergy
} from '../../../services/shop'
import {
  computeHeroMasteryBonuses,
  getHeroMasteryProgress,
  recordHeroRoundsCompleted,
  type HeroMasteryBonuses
} from '../../../services/heroMastery'
import { getHeroUpgradeLevel } from '../../../services/heroUpgrades'
import { checkAndSyncMilestoneHeroUnlocks } from '../../../services/heroUnlocks'
import {
  computeSkillTreeBonuses,
  type SkillTreeBonuses
} from '../../../config/skillTree'
import { getSkillTreeBonuses } from '../../../services/skillTree'
import {
  setDevRunStatus,
  subscribeDevActions,
  useDevSettings
} from '../../../services/devTools'
import { useSupabase } from '../../../hooks/useSupabase'
import { useAudio } from '../../../context/AudioContext'
import {
  getWeaponSoundType,
  type BossEncounterSoundType,
  type SoundType
} from '../../../services/AudioService'
import { useAccessibility } from '../../../context/AccessibilityContext'
import { EXO_MECHS_ENCOUNTER_ID } from '../../../config/exoMechs'
import { ExoMechEncounter } from '../../../game/systems/ExoMechEncounter'
import { drawExoSpawnBanner } from '../../../game/entities/ExoMechRenderer'
import {
  TWIN_HAND_AWAKENING_CUTSCENE_DURATION_SECONDS,
  TWIN_HAND_AWAKENING_LINE2_DELAY_SECONDS,
  TWIN_HAND_SCREAM_DURATION_SECONDS,
  TWIN_HAND_BOSS_ID,
  TWIN_HAND_BOSS_STATS,
  TWIN_HAND_BOSS_TEMPLATE,
  TWIN_HAND_LEFT_TEMPLATE,
  TWIN_HAND_RIGHT_TEMPLATE,
  isTwinHandBossId
} from '../../../config/twinHandBoss'
import {
  linkTwinHandEncounter,
  notifyTwinHandDefeated,
  unsealTwinHandCore
} from '../../../game/entities/TwinHandBoss'
import { useToast } from '../../ui/ToastContainer'
import YouTubeBossMusicPlayer from '../../ui/YouTubeBossMusicPlayer'
import GameCanvas from './GameCanvas'
import HUD, { type ActiveBossHudState } from './HUD'
import LevelUpModal, { UpgradeOption } from './LevelUpModal'
import PauseMenu from './PauseMenu'
import GameOverScreen, { type GameOverStats } from './GameOverScreen'

function buildDailyChallengeArena(spec: DailyChallengeSpec): ArenaDefinition {
  const starforgeBase = getAreaById('molten_starforge')
  return {
    ...starforgeBase,
    id: DAILY_CHALLENGE_AREA_ID as unknown as ArenaId,
    name: 'Daily Challenge',
    subtitle: spec.arenaTheme.name,
    description: `${spec.codename} — 10-wave Area 3+ Daily Challenge.`,
    maxWave: DAILY_CHALLENGE_MAX_WAVE,
    difficultyLabel: spec.baseThreat.difficultyLabel,
    coinBonusPercent: spec.baseThreat.coinBonusPercent,
    enemyHpMultiplier: spec.baseThreat.enemyHpMultiplier,
    enemySpeedMultiplier: spec.baseThreat.enemySpeedMultiplier,
    enemyDamageMultiplier: spec.baseThreat.enemyDamageMultiplier,
    enemySpawnRateMultiplier: spec.baseThreat.enemySpawnRateMultiplier,
    coinBonusMultiplier: spec.baseThreat.coinBonusMultiplier,
    floorColor: spec.arenaTheme.floorColor,
    gridColor: spec.arenaTheme.gridColor,
    borderColor: spec.arenaTheme.borderColor,
    accentHex: spec.arenaTheme.accentHex
  }
}

export interface GameContainerProps {
  onBack?: () => void
  selectedHeroId?: string
  startingUpgradeId?: string
  loadoutName?: string
  areaId?: ArenaId
  difficultyId?: DifficultyId
  mode?: 'standard' | 'practice' | 'boss_rush' | 'daily_challenge'
  practiceWave?: number
  autoStart?: boolean
}

type EngineState =
  | 'menu'
  | 'playing'
  | 'paused'
  | 'levelup'
  | 'boss_rush_break'
  | 'victory_choice'
  | 'endless_setup'
  | 'gameover'

interface ExplosionFx {
  x: number
  y: number
  radius: number
  timer: number
  duration: number
  color: string
}

interface FloatingTextFx {
  x: number
  y: number
  text: string
  color: string
  timer: number
  maxTimer?: number
  isCrit?: boolean
  swayPhase?: number
  fontSize?: number
  strokeWidth?: number
  popBoost?: number
}

interface OrbitalBeamFx {
  angle: number
  angularSpeed: number
  length: number
  damage: number
  timer: number
  duration: number
  hitCooldowns: Map<Enemy, number>
  cloneId?: number
  summon?: Summon
  originX?: number
  originY?: number
  color?: string
  critChanceBonus?: number
  critDamageBonus?: number
  followCursor?: boolean
  width?: number
}

interface LifestealOrbFx {
  x: number
  y: number
  heal: number
  timer: number
  duration: number
  trail: Array<{ x: number; y: number; alpha: number }>
}

const MAGE_WEAPON_LIFESTEAL_RATIO = 0.06
const MAGE_LIFESTEAL_EMIT_INTERVAL = 0.9
const MAGE_LIFESTEAL_MIN_ORB_HEAL = 3
const MAX_LIFESTEAL_ORBS = 8
const LIFESTEAL_MAX_HEAL_HP_RATIO = 0.2

interface VoidVortexFx {
  x: number
  y: number
  radius: number
  timer: number
  duration: number
  damage: number
  isLv5: boolean
  radiant?: boolean
}

interface BurnZoneFx {
  x: number
  y: number
  radius: number
  timer: number
  duration: number
  tickTimer: number
  damagePerTick: number
  isLv5: boolean
}

interface SolarFlailFx {
  x: number
  y: number
  originX: number
  originY: number
  angle: number
  maxDistance: number
  traveled: number
  phase: 'outbound' | 'apex' | 'returning'
  apexTimer: number
  apexDuration: number
  speed: number
  spinAngle: number
  headRadius: number
  damage: number
  burnDamage: number
  burnRadius: number
  burnDuration: number
  isLv5: boolean
  isCloneCast: boolean
  cloneId?: number
  trailDropDist: number
  critChanceBonus?: number
  critDamageBonus?: number
  hitCooldowns: Map<Enemy, number>
  timer: number
  trail: Array<{ x: number; y: number }>
}

interface TornadoFx {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  timer: number
  duration: number
  damage: number
  isLv5: boolean
  isCloneCast: boolean
  hitCooldowns: Map<Enemy, number>
}

interface StarfallMeteorFx {
  targetX: number
  targetY: number
  radius: number
  timer: number
  impactTime: number
  damage: number
  isLv5: boolean
  isCloneCast: boolean
  isStarforge?: boolean
  isChronos?: boolean
  burnDuration?: number
  burnDamage?: number
}

interface TempestSphereFx {
  targetX: number
  targetY: number
  startX: number
  startY: number
  impactRadius: number
  pulseRadius: number
  timer: number
  fallTime: number
  impactDamage: number
  pulseDamage: number
  critChanceBonus: number
  critDamageBonus: number
  isPairedHero: boolean
  isLv5: boolean
  isCloneCast: boolean
}

interface EndlessHazardPulseFx {
  x: number
  y: number
  radius: number
  timer: number
  hasTriggered: boolean
}

type AttackFx =
  | {
      kind: 'solar_void_rift'
      x: number
      y: number
      angle: number
      length: number
      thickness: number
      timer: number
      duration: number
    }
  | {
      kind: 'synergy_burst'
      x: number
      y: number
      color: string
      secondaryColor: string
      timer: number
      duration: number
    }
  | {
      kind: 'astral_spike_wave'
      originX: number
      originY: number
      angle: number
      spikeCount: number
      spacing: number
      interval: number
      waveCount: number
      waveDelay: number
      launchStart: number
      hitRadius: number
      isTempest: boolean
      waveAngles: number[]
      waveOriginsX: number[]
      waveOriginsY: number[]
      waveCos: number[]
      waveSin: number[]
      nextSpikeIndices: number[]
      timer: number
      duration: number
      damage: number
      waveDamageGrowth?: number
      critChanceBonus: number
      critDamageBonus: number
      hitEnemiesByWave: Set<Enemy>[]
    }
  | {
      kind: 'lightning'
      points: Array<{ x: number; y: number }>
      color: string
      timer: number
      duration: number
    }
  | {
      kind: 'slash'
      x: number
      y: number
      angle: number
      radius: number
      color: string
      secondaryColor?: string
      timer: number
      duration: number
    }
  | {
      kind: 'orbital_strike'
      x: number
      y: number
      radius: number
      color: string
      timer: number
      duration: number
    }
  | {
      kind: 'siphon'
      from: { x: number; y: number }
      to: { x: number; y: number }
      color: string
      timer: number
      duration: number
    }
  | {
      kind: 'muramasa_slash'
      x: number
      y: number
      angle: number
      radius: number
      color: string
      swingParity: number
      followPlayer?: boolean
      alphaScale?: number
      delay?: number
      timer: number
      duration: number
    }
  | {
      kind: 'heal_wave'
      x: number
      y: number
      radius: number
      timer: number
      duration: number
    }
  | {
      kind: 'lightning_pulse_wave'
      x: number
      y: number
      radius: number
      color: string
      secondaryColor: string
      timer: number
      duration: number
    }
  | {
      kind: 'void_reaper_ring'
      x: number
      y: number
      radius: number
      angle: number
      primaryColor: string
      secondaryColor: string
      edgeColor: string
      bladeCount: number
      timer: number
      duration: number
    }
  | {
      kind: 'void_scythe_echo'
      x: number
      y: number
      angle: number
      length: number
      thickness: number
      bladeCount: number
      primaryColor: string
      secondaryColor: string
      edgeColor: string
      isEclipse?: boolean
      timer: number
      duration: number
    }
  | {
      kind: 'holy_nova'
      x: number
      y: number
      radius: number
      color: string
      secondaryColor: string
      timer: number
      duration: number
    }
  | {
      kind: 'star_nebula'
      x: number
      y: number
      radius: number
      color: string
      secondaryColor: string
      starCount: number
      timer: number
      duration: number
    }
  | {
      kind: 'brimstone_burst'
      x: number
      y: number
      radius: number
      color: string
      secondaryColor: string
      timer: number
      duration: number
    }
  | {
      kind: 'horizon_tear'
      x: number
      y: number
      radius: number
      angle: number
      color: string
      secondaryColor: string
      timer: number
      duration: number
    }

type DogCutsceneParticle =
  | {
      kind: 'shard'
      x: number
      y: number
      vx: number
      vy: number
      size: number
      angle: number
      spin: number
      timer: number
      duration: number
      color: string
    }
  | {
      kind: 'spark'
      x: number
      y: number
      vx: number
      vy: number
      size: number
      timer: number
      duration: number
      color: string
      attractX?: number
      attractY?: number
    }
  | {
      kind: 'shockwave'
      x: number
      y: number
      maxRadius: number
      lineWidth: number
      timer: number
      duration: number
      color: string
    }
  | {
      kind: 'lightning'
      points: Array<{ x: number; y: number }>
      timer: number
      duration: number
      color: string
    }
  | {
      kind: 'flame'
      x: number
      y: number
      vx: number
      vy: number
      radius: number
      riseSpeed: number
      swayPhase: number
      swayAmp: number
      timer: number
      duration: number
      color: string
      coreColor: string
    }
  | {
      kind: 'ember'
      x: number
      y: number
      vx: number
      vy: number
      size: number
      timer: number
      duration: number
      color: string
      swayPhase: number
    }
  | {
      kind: 'orbit_star'
      x: number
      y: number
      centerX: number
      centerY: number
      radius: number
      angle: number
      angularSpeed: number
      radialSpeed: number
      size: number
      timer: number
      duration: number
      color: string
    }

interface DogGroundCrack {
  segments: Array<{ x1: number; y1: number; x2: number; y2: number; width: number }>
  timer: number
  maxDuration: number
  color: string
}

type BossBackdropKind = 'malakor' | 'inferno' | 'chronos' | 'starforge' | 'seraph' | 'omega'

const BOSS_BACKDROP_BY_ID: Record<string, BossBackdropKind> = {
  boss_a3_20: 'inferno',
  boss_a4_15: 'chronos',
  boss_a3_15: 'starforge',
  boss_a2_15: 'seraph',
  ene_04: 'omega'
}

function drawBossBackdropBase(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  top: string,
  mid: string,
  bottom: string
): void {
  const grad = ctx.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, top)
  grad.addColorStop(0.55, mid)
  grad.addColorStop(1, bottom)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)
}

function drawMalakorBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  drawBossBackdropBase(ctx, w, h, '#05060B', '#0B0812', '#170912')
  const ringR = Math.min(w, h) * 0.33
  ctx.save()
  ctx.globalAlpha = 0.14 + 0.05 * Math.sin(t * 1.3)
  ctx.strokeStyle = '#F59E0B'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(w / 2, h * 0.46, ringR, 0, Math.PI * 2)
  ctx.stroke()
  ctx.lineWidth = 2
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + t * 0.12
    ctx.beginPath()
    ctx.moveTo(w / 2 + Math.cos(a) * ringR * 0.9, h * 0.46 + Math.sin(a) * ringR * 0.9)
    ctx.lineTo(w / 2 + Math.cos(a) * ringR, h * 0.46 + Math.sin(a) * ringR)
    ctx.stroke()
  }
  ctx.restore()
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (let v = 0; v < 7; v++) {
    const seed = v * 97.3
    const pulse = 0.35 + 0.3 * Math.sin(t * 2.1 + v * 1.7)
    ctx.globalAlpha = 0.1 + 0.22 * pulse
    ctx.strokeStyle = v % 2 === 0 ? '#F43F5E' : '#FB7185'
    ctx.lineWidth = 2.2
    ctx.beginPath()
    let vx = (Math.sin(seed) * 0.5 + 0.5) * w
    ctx.moveTo(vx, -10)
    for (let s = 1; s <= 7; s++) {
      vx += Math.sin(seed + s * 2.4) * w * 0.09
      ctx.lineTo(vx, (h / 7) * s)
    }
    ctx.stroke()
  }
  for (let k = 0; k < 18; k++) {
    const sx = (((k * 137.5) % 100) / 100) * w
    const drift = ((t * (14 + (k % 5) * 6) + k * 90) % (h + 40)) - 20
    ctx.globalAlpha = 0.5 * Math.max(0, 1 - drift / h)
    ctx.fillStyle = k % 3 === 0 ? '#FDE68A' : '#F43F5E'
    ctx.beginPath()
    ctx.arc(sx, h - drift, 1.6 + (k % 3) * 0.5, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function drawInfernoBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  drawBossBackdropBase(ctx, w, h, '#1A0602', '#2B0A04', '#0D0302')
  ctx.save()
  const horizon = ctx.createLinearGradient(0, h * 0.5, 0, h)
  horizon.addColorStop(0, 'rgba(249, 115, 22, 0)')
  horizon.addColorStop(0.75, 'rgba(234, 88, 12, 0.22)')
  horizon.addColorStop(1, 'rgba(249, 115, 22, 0.4)')
  ctx.fillStyle = horizon
  ctx.fillRect(0, h * 0.5, w, h * 0.5)
  ctx.globalCompositeOperation = 'lighter'
  for (let v = 0; v < 9; v++) {
    const seed = v * 61.7
    const pulse = 0.4 + 0.35 * Math.sin(t * 2.6 + v * 1.3)
    ctx.globalAlpha = 0.12 + 0.3 * pulse
    ctx.strokeStyle = v % 3 === 0 ? '#FDBA74' : '#F97316'
    ctx.lineWidth = 2.4
    ctx.beginPath()
    let vx = (Math.abs(Math.sin(seed)) * 0.9 + 0.05) * w
    ctx.moveTo(vx, h + 10)
    for (let s = 1; s <= 6; s++) {
      vx += Math.sin(seed + s * 2.9) * w * 0.1
      ctx.lineTo(vx, h - (h * 0.75 * s) / 6)
    }
    ctx.stroke()
  }
  for (let k = 0; k < 24; k++) {
    const sx = (((k * 89.3) % 100) / 100) * w
    const drift = ((t * (20 + (k % 6) * 8) + k * 70) % (h + 40)) - 20
    ctx.globalAlpha = 0.6 * Math.max(0, 1 - drift / h)
    ctx.fillStyle = k % 4 === 0 ? '#FEF3C7' : '#FB923C'
    ctx.beginPath()
    ctx.arc(sx, h - drift, 1.4 + (k % 3) * 0.6, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function drawChronosBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  drawBossBackdropBase(ctx, w, h, '#070512', '#0E0A26', '#130C33')
  const cx = w / 2
  const cy = h * 0.44
  const ringR = Math.min(w, h) * 0.42
  ctx.save()
  ctx.globalAlpha = 0.2 + 0.05 * Math.sin(t * 0.9)
  ctx.strokeStyle = '#A78BFA'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(cx, cy, ringR, 0, Math.PI * 2)
  ctx.stroke()
  ctx.lineWidth = 1.6
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 + t * 0.06
    const long = i % 5 === 0
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(a) * ringR * (long ? 0.9 : 0.95), cy + Math.sin(a) * ringR * (long ? 0.9 : 0.95))
    ctx.lineTo(cx + Math.cos(a) * ringR, cy + Math.sin(a) * ringR)
    ctx.stroke()
  }
  const innerR = ringR * 0.62
  ctx.globalAlpha = 0.14
  ctx.beginPath()
  ctx.arc(cx, cy, innerR, 0, Math.PI * 2)
  ctx.stroke()
  ctx.globalAlpha = 0.3
  ctx.lineWidth = 3
  const handA = -Math.PI / 2 + t * 0.55
  ctx.beginPath()
  ctx.moveTo(cx, cy)
  ctx.lineTo(cx + Math.cos(handA) * innerR * 0.9, cy + Math.sin(handA) * innerR * 0.9)
  ctx.stroke()
  ctx.lineWidth = 5
  const handB = -Math.PI / 2 + t * 0.11
  ctx.beginPath()
  ctx.moveTo(cx, cy)
  ctx.lineTo(cx + Math.cos(handB) * innerR * 0.55, cy + Math.sin(handB) * innerR * 0.55)
  ctx.stroke()
  ctx.globalCompositeOperation = 'lighter'
  for (let k = 0; k < 22; k++) {
    const sx = (((k * 149.7) % 100) / 100) * w
    const sy = (((k * 71.3) % 100) / 100) * h
    ctx.globalAlpha = 0.25 + 0.45 * Math.abs(Math.sin(t * 1.6 + k * 1.9))
    ctx.fillStyle = k % 3 === 0 ? '#FDE68A' : '#C4B5FD'
    ctx.beginPath()
    ctx.arc(sx, sy, 1.3 + (k % 3) * 0.5, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function drawStarforgeBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  drawBossBackdropBase(ctx, w, h, '#160A04', '#241005', '#0C0503')
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (let band = 0; band < 4; band++) {
    const bandY = h * (0.3 + band * 0.18)
    const glow = ctx.createLinearGradient(0, bandY - 40, 0, bandY + 40)
    const pulse = 0.1 + 0.1 * Math.sin(t * 1.8 + band * 1.1)
    glow.addColorStop(0, 'rgba(245, 158, 11, 0)')
    glow.addColorStop(0.5, `rgba(245, 158, 11, ${pulse})`)
    glow.addColorStop(1, 'rgba(245, 158, 11, 0)')
    ctx.fillStyle = glow
    ctx.fillRect(0, bandY - 40, w, 80)
  }
  for (let k = 0; k < 26; k++) {
    const sx = (((k * 121.7) % 100) / 100) * w
    const drift = ((t * (26 + (k % 5) * 9) + k * 63) % (h + 40)) - 20
    ctx.globalAlpha = 0.65 * Math.max(0, 1 - drift / h)
    ctx.fillStyle = k % 3 === 0 ? '#FEF3C7' : '#FB923C'
    ctx.beginPath()
    ctx.arc(sx + Math.sin(t * 2 + k) * 8, h - drift, 1.3 + (k % 4) * 0.5, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function drawSeraphBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  drawBossBackdropBase(ctx, w, h, '#1B1530', '#241A3E', '#120C22')
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  const cx = w / 2
  const cy = -h * 0.12
  for (let r = 0; r < 12; r++) {
    const a = (r / 12) * Math.PI + 0.06 + t * 0.04
    const spread = 0.055 + (r % 3) * 0.018
    const ray = ctx.createLinearGradient(cx, cy, cx + Math.cos(a) * h * 1.3, cy + Math.sin(a) * h * 1.3)
    ray.addColorStop(0, 'rgba(253, 230, 138, 0.2)')
    ray.addColorStop(1, 'rgba(253, 230, 138, 0)')
    ctx.fillStyle = ray
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.lineTo(cx + Math.cos(a - spread) * h * 1.4, cy + Math.sin(a - spread) * h * 1.4)
    ctx.lineTo(cx + Math.cos(a + spread) * h * 1.4, cy + Math.sin(a + spread) * h * 1.4)
    ctx.closePath()
    ctx.fill()
  }
  ctx.globalAlpha = 0.2 + 0.06 * Math.sin(t * 1.5)
  ctx.strokeStyle = '#FDE68A'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(cx, cy, Math.min(w, h) * 0.24, 0, Math.PI * 2)
  ctx.stroke()
  for (let k = 0; k < 16; k++) {
    const sx = (((k * 173.1) % 100) / 100) * w
    const sy = (((k * 97.9) % 100) / 100) * h
    ctx.globalAlpha = 0.3 + 0.4 * Math.abs(Math.sin(t * 1.3 + k * 2.2))
    ctx.fillStyle = '#FEF9C3'
    ctx.beginPath()
    ctx.arc(sx, sy + Math.sin(t * 0.9 + k) * 10, 1.4 + (k % 3) * 0.5, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function drawOmegaBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  drawBossBackdropBase(ctx, w, h, '#04070E', '#061019', '#020509')
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (let v = 0; v < 8; v++) {
    const seed = v * 53.1
    const pulse = 0.3 + 0.25 * Math.sin(t * 1.7 + v * 1.4)
    ctx.globalAlpha = 0.1 + 0.22 * pulse
    ctx.strokeStyle = v % 2 === 0 ? '#22D3EE' : '#0EA5E9'
    ctx.lineWidth = 2
    ctx.beginPath()
    let vx = (Math.abs(Math.sin(seed)) * 0.9 + 0.05) * w
    ctx.moveTo(vx, -10)
    for (let s = 1; s <= 6; s++) {
      vx += Math.sin(seed + s * 3.3) * w * 0.12
      ctx.lineTo(vx, (h / 6) * s)
    }
    ctx.stroke()
  }
  for (let k = 0; k < 14; k++) {
    const nx = (((k * 199.3) % 100) / 100) * w
    const ny = (((k * 83.7) % 100) / 100) * h
    ctx.globalAlpha = 0.25 + 0.3 * Math.abs(Math.sin(t * 2 + k * 1.6))
    ctx.strokeStyle = '#67E8F9'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.arc(nx, ny, 7 + (k % 3) * 4, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()
}

function drawBossBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  kind: BossBackdropKind,
  t: number
): void {
  switch (kind) {
    case 'malakor':
      drawMalakorBackdrop(ctx, w, h, t)
      break
    case 'inferno':
      drawInfernoBackdrop(ctx, w, h, t)
      break
    case 'chronos':
      drawChronosBackdrop(ctx, w, h, t)
      break
    case 'starforge':
      drawStarforgeBackdrop(ctx, w, h, t)
      break
    case 'seraph':
      drawSeraphBackdrop(ctx, w, h, t)
      break
    case 'omega':
      drawOmegaBackdrop(ctx, w, h, t)
      break
  }
}

const DOG_SHARD_PALETTE = ['#22D3EE', '#E879F9', '#A855F7', '#F0ABFC', '#67E8F9']

function createDogGroundCracks(
  originX: number,
  originY: number,
  branchCount: number,
  maxReach: number,
  maxDuration: number,
  palette: string[] = ['#22D3EE', '#E879F9']
): DogGroundCrack[] {
  const cracks: DogGroundCrack[] = []
  const colors = palette.length > 0 ? palette : ['#22D3EE', '#E879F9']
  for (let b = 0; b < branchCount; b++) {
    const baseAngle = (b / branchCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.45
    const segs: Array<{ x1: number; y1: number; x2: number; y2: number; width: number }> = []
    let cx = originX + Math.cos(baseAngle) * 18
    let cy = originY + Math.sin(baseAngle) * 10
    let angle = baseAngle
    const steps = 4 + Math.floor(Math.random() * 3)
    const stepLen = maxReach / steps
    for (let s = 0; s < steps; s++) {
      angle += (Math.random() - 0.5) * 0.65
      const len = stepLen * (0.75 + Math.random() * 0.5)
      const nx = cx + Math.cos(angle) * len
      const ny = cy + Math.sin(angle) * len
      segs.push({
        x1: cx,
        y1: cy,
        x2: nx,
        y2: ny,
        width: Math.max(1.2, 4.2 - s * 0.65)
      })
      if (s >= 1 && Math.random() < 0.55) {
        const subAngle = angle + (Math.random() < 0.5 ? 0.55 : -0.55)
        segs.push({
          x1: nx,
          y1: ny,
          x2: nx + Math.cos(subAngle) * (len * 0.6),
          y2: ny + Math.sin(subAngle) * (len * 0.6),
          width: 1.5
        })
      }
      cx = nx
      cy = ny
    }
    cracks.push({
      segments: segs,
      timer: 0,
      maxDuration,
      color: colors[b % colors.length]
    })
  }
  return cracks
}

function createDogLightningArc(
  originX: number,
  originY: number,
  angle: number,
  reach: number,
  color: string
): DogCutsceneParticle {
  const points: Array<{ x: number; y: number }> = [{ x: originX, y: originY }]
  const segments = 5
  for (let i = 1; i <= segments; i++) {
    const frac = i / segments
    const jitter = i < segments ? (Math.random() - 0.5) * 34 : 0
    const perp = angle + Math.PI / 2
    points.push({
      x: originX + Math.cos(angle) * reach * frac + Math.cos(perp) * jitter,
      y: originY + Math.sin(angle) * reach * frac + Math.sin(perp) * jitter
    })
  }
  return {
    kind: 'lightning',
    points,
    timer: 0,
    duration: 0.22 + Math.random() * 0.14,
    color
  }
}

function pushDogDestructiveBurst(
  list: DogCutsceneParticle[],
  originX: number,
  originY: number,
  options: {
    shards: number
    sparks: number
    bolts: number
    speedScale?: number
    palette?: string[]
    shockwaves?: Array<{ maxRadius: number; color: string; lineWidth: number; duration: number }>
  }
): void {
  const spd = options.speedScale ?? 1
  const pal = options.palette && options.palette.length > 0 ? options.palette : DOG_SHARD_PALETTE
  const primaryCol = pal[0]
  const secondaryCol = pal[1 % pal.length]
  for (let i = 0; i < options.shards; i++) {
    const angle = Math.random() * Math.PI * 2
    const speed = (140 + Math.random() * 340) * spd
    list.push({
      kind: 'shard',
      x: originX + Math.cos(angle) * (6 + Math.random() * 24),
      y: originY + Math.sin(angle) * (4 + Math.random() * 14),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 5 + Math.random() * 9,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 16,
      timer: 0,
      duration: 0.55 + Math.random() * 0.55,
      color: pal[i % pal.length]
    })
  }
  for (let i = 0; i < options.sparks; i++) {
    const angle = Math.random() * Math.PI * 2
    const speed = (220 + Math.random() * 420) * spd
    list.push({
      kind: 'spark',
      x: originX,
      y: originY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 2 + Math.random() * 3,
      timer: 0,
      duration: 0.35 + Math.random() * 0.4,
      color: i % 2 === 0 ? primaryCol : secondaryCol
    })
  }
  for (let i = 0; i < options.bolts; i++) {
    const angle = (i / Math.max(1, options.bolts)) * Math.PI * 2 + (Math.random() - 0.5) * 0.5
    const reach = (110 + Math.random() * 170) * spd
    list.push(
      createDogLightningArc(
        originX,
        originY,
        angle,
        reach,
        i % 2 === 0 ? primaryCol : secondaryCol
      )
    )
  }
  if (options.shockwaves) {
    for (const sw of options.shockwaves) {
      list.push({
        kind: 'shockwave',
        x: originX,
        y: originY,
        maxRadius: sw.maxRadius,
        lineWidth: sw.lineWidth,
        timer: 0,
        duration: sw.duration,
        color: sw.color
      })
    }
  }
}

function pushBossAreaInfernoBurst(
  list: DogCutsceneParticle[],
  originX: number,
  originY: number,
  options: {
    flames: number
    embers: number
    speedScale?: number
    palette: string[]
    coreColor: string
    shockwaves?: Array<{ maxRadius: number; color: string; lineWidth: number; duration: number }>
  }
): void {
  const spd = options.speedScale ?? 1
  const pal = options.palette.length > 0 ? options.palette : ['#F97316', '#EF4444', '#FDE047']
  for (let i = 0; i < options.flames; i++) {
    const angle = Math.random() * Math.PI * 2
    const ringRadius = 10 + Math.random() * 44
    const radialSpeed = (65 + Math.random() * 230) * spd
    list.push({
      kind: 'flame',
      x: originX + Math.cos(angle) * ringRadius,
      y: originY + Math.sin(angle) * ringRadius * 0.65 + 8,
      vx: Math.cos(angle) * radialSpeed,
      vy: Math.sin(angle) * radialSpeed * 0.55 - (70 + Math.random() * 120) * spd,
      radius: (10 + Math.random() * 15) * (0.85 + spd * 0.2),
      riseSpeed: (130 + Math.random() * 170) * spd,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 28 + Math.random() * 48,
      timer: 0,
      duration: 0.48 + Math.random() * 0.52,
      color: pal[i % pal.length],
      coreColor: options.coreColor
    })
  }
  for (let i = 0; i < options.embers; i++) {
    const angle = Math.random() * Math.PI * 2
    const speed = (110 + Math.random() * 290) * spd
    list.push({
      kind: 'ember',
      x: originX + (Math.random() - 0.5) * 48,
      y: originY + (Math.random() - 0.5) * 32,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed * 0.65 - (60 + Math.random() * 110) * spd,
      size: 2.2 + Math.random() * 3.4,
      timer: 0,
      duration: 0.55 + Math.random() * 0.65,
      color: pal[i % pal.length],
      swayPhase: Math.random() * Math.PI * 2
    })
  }
  if (options.shockwaves) {
    for (const sw of options.shockwaves) {
      list.push({
        kind: 'shockwave',
        x: originX,
        y: originY,
        maxRadius: sw.maxRadius,
        lineWidth: sw.lineWidth,
        timer: 0,
        duration: sw.duration,
        color: sw.color
      })
    }
  }
}

function pushSeraphSolarBurst(
  list: DogCutsceneParticle[],
  originX: number,
  originY: number,
  intensity = 1
): void {
  const scale = Math.max(0.25, intensity)
  const palette = ['#FACC15', '#34D399', '#FEF9C3']
  const sparkCount = Math.round(34 * scale)
  for (let i = 0; i < sparkCount; i++) {
    const angle = Math.random() * Math.PI * 2
    const speed = (110 + Math.random() * 260) * scale
    list.push({
      kind: 'spark',
      x: originX + Math.cos(angle) * (8 + Math.random() * 22),
      y: originY + Math.sin(angle) * (6 + Math.random() * 18),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 2.4 + Math.random() * 3.8,
      timer: 0,
      duration: 0.45 + Math.random() * 0.45,
      color: palette[i % palette.length]
    })
  }
  for (let i = 0; i < Math.max(1, Math.round(4 * scale)); i++) {
    list.push(
      createDogLightningArc(
        originX,
        originY,
        (i / 4) * Math.PI * 2 + (Math.random() - 0.5) * 0.3,
        (130 + Math.random() * 170) * scale,
        i % 2 === 0 ? '#FACC15' : '#34D399'
      )
    )
  }
  list.push(
    {
      kind: 'shockwave',
      x: originX,
      y: originY,
      maxRadius: 220 * scale,
      lineWidth: 4,
      timer: 0,
      duration: 0.72,
      color: '#FACC15'
    },
    {
      kind: 'shockwave',
      x: originX,
      y: originY,
      maxRadius: 150 * scale,
      lineWidth: 2.5,
      timer: 0,
      duration: 0.58,
      color: '#34D399'
    }
  )
}

function pushAstralPhaseTwoRiftBurst(
  list: DogCutsceneParticle[],
  originX: number,
  originY: number,
  intensity = 1
): void {
  const scale = Math.max(0.25, intensity)
  const palette = ['#34D399', '#FACC15', '#A78BFA', '#E0F2FE']
  const starCount = Math.round(26 * scale)

  for (let i = 0; i < starCount; i++) {
    pushAstralOrbitStar(list, originX, originY, scale, palette[i % palette.length], i % 2 === 0)
  }

  for (let i = 0; i < Math.max(1, Math.round(2 * scale)); i++) {
    list.push({
      kind: 'shockwave',
      x: originX,
      y: originY,
      maxRadius: (190 + i * 110) * scale,
      lineWidth: Math.max(2.5, 5 - i),
      timer: 0,
      duration: 0.45 + i * 0.12,
      color: i % 2 === 0 ? '#34D399' : '#FACC15'
    })
  }

  for (let i = 0; i < Math.round(6 * scale); i++) {
    list.push(
      createDogLightningArc(
        originX,
        originY,
        (i / 6) * Math.PI * 2 + (Math.random() - 0.5) * 0.5,
        (100 + Math.random() * 190) * scale,
        i % 2 === 0 ? '#34D399' : '#FACC15'
      )
    )
  }
}

function pushAstralOrbitStar(
  list: DogCutsceneParticle[],
  originX: number,
  originY: number,
  scale = 1,
  color?: string,
  clockwise = Math.random() < 0.5
): void {
  const angle = Math.random() * Math.PI * 2
  const radius = 55 + Math.random() * 300 * scale
  list.push({
    kind: 'orbit_star',
    x: originX + Math.cos(angle) * radius,
    y: originY + Math.sin(angle) * radius * 0.76,
    centerX: originX,
    centerY: originY,
    radius,
    angle,
    angularSpeed: (1.5 + Math.random() * 2.3) * (clockwise ? 1 : -1),
    radialSpeed: (30 + Math.random() * 70) * scale,
    size: (4 + Math.random() * 6) * scale,
    timer: 0,
    duration: 1.1 + Math.random() * 1.6,
    color: color ?? ['#34D399', '#FACC15', '#A78BFA', '#E0F2FE'][Math.floor(Math.random() * 4)]
  })
}

interface ChronoClone {
  id: number
  x: number
  y: number
  timer: number
  duration: number
  slotOffsetAngle: number
}

interface DashAfterimage {
  x: number
  y: number
  timer: number
  duration: number
}

function playNamelessTelegraphAudio(
  telegraph: BossTelegraphAttack,
  playSound: (cue: BossEncounterSoundType) => void,
  sounded: Set<string>
): void {
  const pattern = telegraph.namelessPattern
  if (telegraph.kind !== 'nameless_pattern' || !pattern) return

  const playOnce = (event: string, cue: BossEncounterSoundType) => {
    const id = `${telegraph.id}:nameless:${event}`
    if (sounded.has(id)) return
    sounded.add(id)
    playSound(cue)
  }
  for (const event of getAvatarAttackAudioEvents(pattern, telegraph.hasTriggered, telegraph.activeTimer)) {
    playOnce(event.event, event.cue)
  }
}

const GameContainer: React.FC<GameContainerProps> = ({
  onBack,
  selectedHeroId,
  startingUpgradeId,
  loadoutName,
  areaId = 'carbon_sector',
  difficultyId = 'normal',
  mode = 'standard',
  practiceWave,
  autoStart = true
}) => {
  const dailyChallengeSpecRef = useRef<DailyChallengeSpec>(getDailyChallengeSpec())
  const activeArea = getAreaById(areaId)
  const areaRef = useRef<ArenaDefinition>(
    mode === 'daily_challenge' ? buildDailyChallengeArena(dailyChallengeSpecRef.current) : activeArea
  )
  if (mode !== 'boss_rush' && mode !== 'daily_challenge') {
    areaRef.current = activeArea
  }

  const activeDifficulty = getDifficultyById(difficultyId)
  const difficultyRef = useRef(activeDifficulty)
  difficultyRef.current = activeDifficulty

  const { user } = useSupabase()
  const { authorized: isDevUser, settings: devSettings } = useDevSettings(user?.email)
  const { settings: accessibilitySettings } = useAccessibility()
  const showDamageNumbersRef = useRef(accessibilitySettings.showDamageNumbers)
  showDamageNumbersRef.current = accessibilitySettings.showDamageNumbers
  const {
    playSound,
    playBossEncounterSound,
    playExoMechSound,
    stopExoMechSound,
    playMusic,
    stopMusic,
    pauseMusic,
    resumeMusic,
    youtubePlaybackStarted,
    youtubeCurrentTimeRef
  } = useAudio()
  const toast = useToast()

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const astralGalaxyImageRef = useRef<HTMLImageElement | null>(null)
  const bossBackdropTimeRef = useRef(0)

  useEffect(() => {
    const galaxyImage = new Image()
    galaxyImage.decoding = 'async'
    galaxyImage.src = '/astral-scourge-galaxy.svg'
    astralGalaxyImageRef.current = galaxyImage
    return () => {
      astralGalaxyImageRef.current = null
    }
  }, [])

  // React UI state (synced periodically or on discrete events)
  const [gameState, setGameState] = useState<EngineState>('menu')
  const [score, setScore] = useState<number>(0)
  const [coins, setCoins] = useState<number>(0)
  const [xp, setXP] = useState<number>(0)
  const [level, setLevel] = useState<number>(1)
  const [health, setHealth] = useState<number>(100)
  const [maxHealth, setMaxHealth] = useState<number>(100)
  const [wave, setWave] = useState<number>(1)
  const [waveTimeRemaining, setWaveTimeRemaining] = useState<number>(WAVE_CONFIG.WAVE_DURATION_SECONDS)
  const [isBreather, setIsBreather] = useState<boolean>(false)
  const [enemiesDefeated, setEnemiesDefeated] = useState<number>(0)
  const [timeSurvived, setTimeSurvived] = useState<number>(0)
  const [heroName, setHeroName] = useState<string>('')
  const [heroAbilityTag, setHeroAbilityTag] = useState<string>('')
  const [hasSpaceDash, setHasSpaceDash] = useState<boolean>(false)
  const [dashCooldown, setDashCooldown] = useState<number>(0)
  const [activeWeaponSynergy, setActiveWeaponSynergy] = useState<WeaponAccessorySynergy | null>(null)
  const [weaponSynergyCooldown, setWeaponSynergyCooldown] = useState<number>(0)
  const [equippedRelicName, setEquippedRelicName] = useState<string>('')
  const [relicCooldown, setRelicCooldown] = useState<number>(0)
  const [activeUpgradeNames, setActiveUpgradeNames] = useState<string[]>([])
  const [activeEvolutionNames, setActiveEvolutionNames] = useState<string[]>([])
  const [shieldActive, setShieldActive] = useState<boolean>(false)
  const [activeBossHud, setActiveBossHud] = useState<ActiveBossHudState | null>(null)
  const inferoWhiteOverlayRef = useRef<HTMLDivElement>(null)
  const [levelUpOptions, setLevelUpOptions] = useState<UpgradeOption[]>([])
  const [rerollsRemaining, setRerollsRemaining] = useState<number>(0)
  const [banishesRemaining, setBanishesRemaining] = useState<number>(0)
  const [bossRushStage, setBossRushStage] = useState<number>(1)
  const [bossRushStageAreaName, setBossRushStageAreaName] = useState<string>(activeArea.name)
  const [bossRushBreakOptions, setBossRushBreakOptions] = useState<UpgradeOption[]>([])
  const [bossRushIntermissionInfo, setBossRushIntermissionInfo] = useState<{
    clearedStage: number
    clearedBossName: string
    coinsAwarded: number
    healAmount: number
    nextStageSpec: BossRushStage | null
  } | null>(null)
  const [finalScore, setFinalScore] = useState<number>(0)
  const [isVictory, setIsVictory] = useState<boolean>(false)
  const [isEndlessMode, setIsEndlessMode] = useState<boolean>(false)
  const [dailySummaryState, setDailySummaryState] = useState<{
    title: string
    dateKey: string
    streak: number
    firstClearBonusCoins: number
    firstClearBonusMaterials: Array<{ id: string; name: string }>
  } | null>(null)
  const [selectedEndlessModifiers, setSelectedEndlessModifiers] = useState<EndlessModifierId[]>([])
  const [activeEndlessModifiers, setActiveEndlessModifiers] = useState<EndlessModifierId[]>([])
  const [dogCutsceneUi, setDogCutsceneUi] = useState<{
    active: boolean
    showSecondLine: boolean
    opacity: number
    theme: BossCutsceneTheme
  } | null>(null)
  const [finalStats, setFinalStats] = useState<GameOverStats>({
    survivalSeconds: 0,
    coinsCollected: 0,
    enemiesDefeated: 0,
    totalDamageDealt: 0,
    totalDamageTaken: 0,
    damageBlocked: 0,
    bossesDefeated: 0,
    totalHits: 0,
    criticalHits: 0,
    highestHit: 0,
    levelReached: 1,
    damageFreeWaveStreak: 0,
    upgrades: []
  })

  // Mutable 60 FPS loop refs (eliminates stale closure bugs)
  const gameStateRef = useRef<EngineState>('menu')
  const playerRef = useRef<Player | null>(null)
  const cameraRef = useRef<Camera | null>(null)
  const inputRef = useRef<InputManager | null>(null)
  const enemiesRef = useRef<Enemy[]>([])
  const inferoFinaleRef = useRef<{
    boss: Enemy
    whitePresented: boolean
    fadeBackElapsed: number | null
  } | null>(null)
  const playerProjectilesRef = useRef<Projectile[]>([])
  const coinsRef = useRef<Coin[]>([])
  const summonsRef = useRef<Summon[]>([])
  const summonStackCountsRef = useRef<Record<string, number>>({})
  const chronoClonesRef = useRef<ChronoClone[]>([])
  const chronoCloneSpawnTimerRef = useRef<number>(0)
  const chronoCloneNextIdRef = useRef<number>(1)
  const dashCooldownRef = useRef<number>(0)
  const dashTimerRef = useRef<number>(0)
  const dashDirRef = useRef<{ x: number; y: number }>({ x: 1, y: 0 })
  const lastMoveDirRef = useRef<{ x: number; y: number }>({ x: 1, y: 0 })
  const dashAfterimagesRef = useRef<DashAfterimage[]>([])
  const dashHitEnemiesRef = useRef<Set<Enemy>>(new Set())
  const activeWeaponSynergyRef = useRef<WeaponAccessorySynergy | null>(null)
  const weaponSynergyCooldownRef = useRef<number>(0)
  const weaponSynergyRequestedRef = useRef<boolean>(false)
  const classAbilityCooldownRef = useRef<number>(0)
  const [classAbilityCooldown, setClassAbilityCooldown] = useState<number>(0)
  const classAbilityZoneRef = useRef<{
    x: number
    y: number
    radius: number
    dps: number
    tickTimer: number
    timer: number
    duration: number
    color: string
    secondaryColor: string
  } | null>(null)
  const spiritLegionRef = useRef<{
    timer: number
    duration: number
    doubled: Summon[]
  } | null>(null)
  const activeBeamsRef = useRef<OrbitalBeamFx[]>([])
  const lifestealOrbsRef = useRef<LifestealOrbFx[]>([])
  const mageLifestealPoolRef = useRef<number>(0)
  const mageLifestealEmitTimerRef = useRef<number>(0)
  const voidVorticesRef = useRef<VoidVortexFx[]>([])
  const burnZonesRef = useRef<BurnZoneFx[]>([])
  const solarFlailsRef = useRef<SolarFlailFx[]>([])
  const tornadoesRef = useRef<TornadoFx[]>([])
  const meteorsRef = useRef<StarfallMeteorFx[]>([])
  const tempestSpheresRef = useRef<TempestSphereFx[]>([])
  const prismBladeHitCooldownsRef = useRef<Map<Enemy, number>>(new Map())
  const aegisVolleyCountRef = useRef<number>(0)
  const area2UnlockedRef = useRef<boolean>(false)
  const area3UnlockedRef = useRef<boolean>(false)
  const area4UnlockedRef = useRef<boolean>(false)
  const equippedRelicRef = useRef<ShopRelicItem | null>(null)
  const relicCooldownRef = useRef<number>(0)
  const twinImpactShakeRef = useRef({ intensity: 0, startedAt: 0 })
  const malakorCrashStateRef = useRef<{
    trackingDodge: boolean
    dodgeElapsed: number
    dodgeWindowDuration: number
    playerTookHit: boolean
    zoomActive: boolean
    zoomElapsed: number
    zoomDuration: number
    focusX: number
    focusY: number
    flashElapsed: number
  } | null>(null)
  const relicEternityTimerRef = useRef<number>(0)
  const itemOverclockRef = useRef<Record<string, number>>({})
  const itemEnchantsRef = useRef<Record<string, string>>({})
  const playerTrailRef = useRef<Array<{ x: number; y: number }>>([])
  const explosionsRef = useRef<ExplosionFx[]>([])
  const attackEffectsRef = useRef<AttackFx[]>([])
  const floatingTextsRef = useRef<FloatingTextFx[]>([])
  const activeUpgradesRef = useRef<UpgradesRow[]>([])
  const upgradeLevelsRef = useRef<Record<string, number>>({})
  const upgradeCooldownsRef = useRef<Record<string, number>>({})
  const cryoDotTimerRef = useRef<number>(0)

  const waveRef = useRef<number>(1)
  const bossPracticeRunRef = useRef<boolean>(false)
  const bossRushRunRef = useRef<boolean>(mode === 'boss_rush')
  const dailyChallengeRunRef = useRef<boolean>(mode === 'daily_challenge')
  const bossRushStageRef = useRef<number>(1)
  const activeEvolutionIdsRef = useRef<Set<string>>(new Set())
  const claimedEvolutionIdsRef = useRef<Set<string>>(new Set())
  const notifiedReadyEvolutionIdsRef = useRef<Set<string>>(new Set())
  const reaperSiphonCooldownRef = useRef<number>(0)
  const cryoSentinelPulseTimerRef = useRef<number>(0)
  const pyroTrailTimerRef = useRef<number>(0)
  const overclockArcTimerRef = useRef<number>(0)
  const packAlphaTimerRef = useRef<number>(0)
  const lastRamSlamAtRef = useRef<number>(0)
  const packSlamCountRef = useRef<number>(0)
  const bladeBallisticCooldownRef = useRef<number>(0)
  const deathBurstGuardRef = useRef<boolean>(false)
  const waveElapsedRef = useRef<number>(0)
  const breatherElapsedRef = useRef<number>(0)
  const isBreatherRef = useRef<boolean>(false)
  const endlessModeRef = useRef<boolean>(false)
  const endlessModifiersRef = useRef<EndlessModifierId[]>([])
  const endlessHazardTimerRef = useRef<number>(0)
  const endlessHazardRef = useRef<EndlessHazardPulseFx | null>(null)
  const clearedWave15BossRef = useRef<boolean>(false)
  const spawnAccumulatorRef = useRef<number>(0)
  const rangedSpawnedInWaveRef = useRef<number>(0)
  const bossSpawnedWaveRef = useRef<number>(0)
  const bossArenaRef = useRef<BossArenaBounds | null>(null)
  const finalBossSpawnedRef = useRef<boolean>(false)
  const announcedHalfTelegraphIdsRef = useRef<Set<string>>(new Set())
  const dogCutsceneRef = useRef<{
    active: boolean
    kind: BossCutsceneKind
    theme: BossCutsceneTheme
    elapsed: number
    wallElapsed: number
    duration: number
    line2Delay: number
    portalX: number
    portalY: number
    triggeredPhase2Sound: boolean
    triggeredScreamSound?: boolean
    lastOpacityStep: number
    particleAccumulator: number
    pulseStep: number
  } | null>(null)
  const dogPostDropRef = useRef<{
    elapsed: number
    duration: number
    line2Delay: number
    theme: BossCutsceneTheme
  } | null>(null)
  const dogCutsceneParticlesRef = useRef<DogCutsceneParticle[]>([])
  const dogGroundCracksRef = useRef<DogGroundCrack[]>([])

  const timeSurvivedRef = useRef<number>(0)
  const coinsCollectedRef = useRef<number>(0)
  const coinsBankedRef = useRef<number>(0)
  const bonusCoinCarryRef = useRef<number>(0)
  const hpRegenCarryRef = useRef<number>(0)
  const equippedBonusesRef = useRef<ComputedAccessoryBonuses>(computeEquippedAccessoryBonuses([]))
  const masteryBonusesRef = useRef<HeroMasteryBonuses>(computeHeroMasteryBonuses('hero_01', 0))
  const skillTreeBonusesRef = useRef<SkillTreeBonuses>(computeSkillTreeBonuses({}))
  const banishedUpgradeIdsRef = useRef<Set<string>>(new Set())
  const rerollsRemainingRef = useRef<number>(0)
  const banishesRemainingRef = useRef<number>(0)
  const heroUpgradeLevelRef = useRef<number>(0)
  const baseHeroSpeedRef = useRef<number>(GAME_CONFIG.BASE_PLAYER_SPEED)
  const equippedWeaponIdRef = useRef<string | null>(null)
  const equippedWeaponStarsRef = useRef<number>(0)
  const startingWeaponIdsRef = useRef<Set<string>>(new Set())
  const enemiesDefeatedRef = useRef<number>(0)
  const bossesDefeatedRef = useRef<number>(0)
  const totalDamageDealtRef = useRef<number>(0)
  const totalDamageTakenRef = useRef<number>(0)
  const damageBlockedRef = useRef<number>(0)
  const totalHitsRef = useRef<number>(0)
  const criticalHitsRef = useRef<number>(0)
  const highestHitRef = useRef<number>(0)
  const xpRef = useRef<number>(0)
  const levelRef = useRef<number>(1)
  const pendingLevelUpsRef = useRef<number>(0)
  const hudSyncTimerRef = useRef<number>(0)

  const waveTookDamageRef = useRef<boolean>(false)
  const currentDamageFreeStreakRef = useRef<number>(0)
  const longestDamageFreeStreakRef = useRef<number>(0)
  const hasSubmittedRunRef = useRef<boolean>(false)

  const isDevUserRef = useRef<boolean>(isDevUser)
  isDevUserRef.current = isDevUser
  const devSettingsRef = useRef(devSettings)
  devSettingsRef.current = devSettings
  const basePlayerMaxHealthRef = useRef<number>(100)

  // Virtual mobile directional pad state
  const touchDirRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 })

  // Keep latest callbacks in refs for loop safety
  const playSoundRef = useRef(playSound)
  playSoundRef.current = playSound
  const playBossEncounterSoundRef = useRef(playBossEncounterSound)
  playBossEncounterSoundRef.current = playBossEncounterSound
  const playExoMechSoundRef = useRef(playExoMechSound)
  playExoMechSoundRef.current = playExoMechSound
  const stopExoMechSoundRef = useRef(stopExoMechSound)
  stopExoMechSoundRef.current = stopExoMechSound
  const playMusicRef = useRef(playMusic)
  playMusicRef.current = playMusic
  const stopMusicRef = useRef(stopMusic)
  stopMusicRef.current = stopMusic
  const pauseMusicRef = useRef(pauseMusic)
  pauseMusicRef.current = pauseMusic
  const resumeMusicRef = useRef(resumeMusic)
  resumeMusicRef.current = resumeMusic
  const youtubePlaybackStartedRef = useRef<boolean>(youtubePlaybackStarted)
  youtubePlaybackStartedRef.current = youtubePlaybackStarted
  const dogBossActiveRef = useRef<boolean>(false)
  const exoEncounterRef = useRef<ExoMechEncounter | null>(null)
  const exoTelegraphSoundedRef = useRef<Set<string>>(new Set())
  const bossEncounterSoundedRef = useRef<Set<string>>(new Set())
  const exoAresCircleAudioActiveRef = useRef<Set<string>>(new Set())
  const exoSpawnBannerRef = useRef<{
    title: string
    subtitle: string
    accent: string
    startedAt: number
  } | null>(null)

  const setEngineState = useCallback((next: EngineState) => {
    gameStateRef.current = next
    if (next !== 'playing') {
      inputRef.current?.reset()
      touchDirRef.current = { x: 0, y: 0 }
    }
    setGameState(next)
  }, [])

  const flushBankedCoins = useCallback(() => {
    if (bossPracticeRunRef.current) {
      coinsBankedRef.current = coinsCollectedRef.current
      return
    }
    const unbanked = coinsCollectedRef.current - coinsBankedRef.current
    if (unbanked > 0) {
      creditShopCoins(user?.id || 'guest_user', unbanked)
      coinsBankedRef.current += unbanked
    }
  }, [user?.id])

  const pickLevelUpOptions = useCallback((excludeIds?: Set<string>): UpgradeOption[] => {
    const ownedShopWeapons = activeUpgradesRef.current.filter((u) => u.id.startsWith('wpn_'))
    const starOverrides =
      equippedWeaponIdRef.current && equippedWeaponStarsRef.current > 0
        ? { [equippedWeaponIdRef.current]: equippedWeaponStarsRef.current }
        : undefined
    const basePool = getAvailableRunUpgrades({
      areaId: areaRef.current.id,
      wave15Cleared: area2UnlockedRef.current || bossRushRunRef.current,
      area2Wave20Cleared: area3UnlockedRef.current || bossRushRunRef.current,
      area3Wave20Cleared: area4UnlockedRef.current || bossRushRunRef.current
    })
    const candidatePool = [
      ...basePool,
      ...shopWeaponsAsUpgrades(starOverrides, itemOverclockRef.current).filter((w) =>
        ownedShopWeapons.some((owned) => owned.id === w.id)
      )
    ]
    const nonBanishedEligible = candidatePool.filter(
      (u) =>
        (upgradeLevelsRef.current[u.id] || 0) < MAX_WEAPON_UPGRADE_LEVEL &&
        !banishedUpgradeIdsRef.current.has(u.id)
    )
    const rerollFiltered =
      excludeIds && excludeIds.size > 0
        ? nonBanishedEligible.filter((u) => !excludeIds.has(u.id))
        : nonBanishedEligible
    const eligible = rerollFiltered.length > 0 ? rerollFiltered : nonBanishedEligible

    const eligibleEvoSpecs = getEligibleUnclaimedEvolutions(
      upgradeLevelsRef.current,
      claimedEvolutionIdsRef.current
    )
    const evoChoices = eligibleEvoSpecs.filter(
      (evo) => !(excludeIds && excludeIds.has(getEvolutionUpgradeCardId(evo.id)))
    )
    const activeEvoPool = evoChoices.length > 0 ? evoChoices : eligibleEvoSpecs

    if (eligible.length === 0 && activeEvoPool.length === 0) {
      return [
        {
          id: 'overclock_surge',
          name: 'Overclock Core Surge',
          category: 'Utility',
          damage: 120,
          cooldown: 0,
          currentLevel: 5,
          nextLevel: 5,
          description: 'All weapons maxed! Restores 50% Max HP and fires a 320px EMP nova.',
          overdriveHint: 'Instant 50% HP recovery & EMP blast'
        }
      ]
    }

    type DraftCandidate =
      | { kind: 'normal'; upgrade: (typeof eligible)[number]; weight: number; currentLevel: number }
      | { kind: 'evolution'; evo: (typeof eligibleEvoSpecs)[number]; weight: number }

    // Bias toward already-owned Lv 1-4 upgrades so players can reliably max them to Lv 5,
    // and weight newly unlocked Evolution Upgrade cards strongly so they appear reliably.
    const remaining: DraftCandidate[] = [
      ...eligible.map((u) => {
        const curLv = upgradeLevelsRef.current[u.id] || 0
        const weight = curLv > 0 ? 3.2 + curLv * 0.75 : 1.0
        return { kind: 'normal' as const, upgrade: u, weight, currentLevel: curLv }
      }),
      ...activeEvoPool.map((evo) => ({
        kind: 'evolution' as const,
        evo,
        weight: 6.5
      }))
    ]

    const selected: DraftCandidate[] = []
    const targetCount = Math.min(3, remaining.length)
    while (selected.length < targetCount && remaining.length > 0) {
      const totalWeight = remaining.reduce((sum, item) => sum + item.weight, 0)
      let roll = Math.random() * totalWeight
      let pickedIndex = remaining.length - 1
      for (let i = 0; i < remaining.length; i++) {
        roll -= remaining[i].weight
        if (roll <= 0) {
          pickedIndex = i
          break
        }
      }
      selected.push(remaining[pickedIndex])
      remaining.splice(pickedIndex, 1)
    }

    return selected.map((item) => {
      if (item.kind === 'evolution') {
        return {
          id: getEvolutionUpgradeCardId(item.evo.id),
          name: item.evo.name,
          category: 'Evolution',
          damage: 0,
          cooldown: 0,
          currentLevel: 0,
          nextLevel: 1,
          description: item.evo.description,
          overdriveHint: item.evo.effectSummary,
          evolutionHint: `${item.evo.groupALabel} + ${item.evo.groupBLabel} • Overdrive Evolution`
        }
      }
      const { upgrade: u, currentLevel } = item
      const nextLevel = Math.min(MAX_WEAPON_UPGRADE_LEVEL, currentLevel + 1)
      const stats = getUpgradeLevelStats(u.damage, u.cooldown_s, nextLevel)
      const evolutionHint = getEvolutionActivationHint(u.id, nextLevel, upgradeLevelsRef.current)
      return {
        id: u.id,
        name: u.name,
        category: u.category,
        damage: stats.damage,
        cooldown: stats.cooldown_s,
        currentLevel,
        nextLevel,
        description: u.function_desc,
        perkHint:
          nextLevel < MAX_WEAPON_UPGRADE_LEVEL
            ? getUpgradeLevelPerkHint(u.id, nextLevel)
            : undefined,
        overdriveHint:
          nextLevel >= MAX_WEAPON_UPGRADE_LEVEL ? getUpgradeOverdriveHint(u.id) : undefined,
        evolutionHint: evolutionHint ?? undefined
      }
    })
  }, [])

  const triggerEndGame = useCallback(
    (victory = false) => {
      if (gameStateRef.current === 'gameover') return
      if (!victory || bossRushRunRef.current || bossPracticeRunRef.current || dailyChallengeRunRef.current) {
        inferoFinaleRef.current = null
        if (inferoWhiteOverlayRef.current) inferoWhiteOverlayRef.current.style.opacity = '0'
      }

      const survived = Math.floor(timeSurvivedRef.current)
      let dailyAttemptResult: ReturnType<typeof recordDailyChallengeAttempt> | null = null
      if (dailyChallengeRunRef.current) {
        const dailyWaveReached = victory
          ? DAILY_CHALLENGE_MAX_WAVE
          : Math.min(DAILY_CHALLENGE_MAX_WAVE, Math.max(1, waveRef.current))
        dailyAttemptResult = recordDailyChallengeAttempt(user?.id, {
          dateKey: dailyChallengeSpecRef.current.dateKey,
          waveReached: dailyWaveReached,
          cleared: victory,
          score: calculateScoreFormula(survived, coinsCollectedRef.current)
        })
        if (dailyAttemptResult.bonusCoinsGranted > 0) {
          coinsCollectedRef.current += dailyAttemptResult.bonusCoinsGranted
          setCoins(coinsCollectedRef.current)
        }
        if (dailyAttemptResult.bonusMaterials.length > 0) {
          const matCounts: Record<string, number> = {}
          for (const mat of dailyAttemptResult.bonusMaterials) {
            matCounts[mat.id] = (matCounts[mat.id] || 0) + 1
          }
          creditBossMaterials(user?.id || 'guest_user', matCounts)
        }
        setDailySummaryState({
          title: dailyChallengeSpecRef.current.title,
          dateKey: dailyChallengeSpecRef.current.dateKey,
          streak: dailyAttemptResult.record.streak,
          firstClearBonusCoins: dailyAttemptResult.bonusCoinsGranted,
          firstClearBonusMaterials: dailyAttemptResult.bonusMaterials
        })
      }

      flushBankedCoins()
      dogBossActiveRef.current = false
      stopMusicRef.current()
      setDevRunStatus({ isInRun: false })
      setIsVictory(victory)
      setEngineState('gameover')
      playSoundRef.current(victory ? 'levelup' : 'gameover')

      const collected = coinsCollectedRef.current
      const defeated = enemiesDefeatedRef.current
      const computedScore = calculateScoreFormula(survived, collected)
      const summaryUpgrades = activeUpgradesRef.current.map((u) => {
        const lv = upgradeLevelsRef.current[u.id] || 1
        return {
          id: u.id,
          name: u.name,
          category: u.category,
          level: lv,
          isMaxLevel: lv >= MAX_WEAPON_UPGRADE_LEVEL,
          isEquippedWeapon: u.id === equippedWeaponIdRef.current
        }
      })

      setTimeSurvived(survived)
      setScore(computedScore)
      setFinalScore(computedScore)
      setFinalStats({
        survivalSeconds: survived,
        coinsCollected: collected,
        enemiesDefeated: defeated,
        totalDamageDealt: Math.round(totalDamageDealtRef.current),
        totalDamageTaken: Math.round(totalDamageTakenRef.current),
        damageBlocked: Math.round(damageBlockedRef.current),
        bossesDefeated: bossesDefeatedRef.current,
        totalHits: totalHitsRef.current,
        criticalHits: criticalHitsRef.current,
        highestHit: Math.round(highestHitRef.current),
        levelReached: levelRef.current,
        damageFreeWaveStreak: longestDamageFreeStreakRef.current,
        heroName:
          playerRef.current?.hero?.name ||
          ALL_HEROES.find((h) => h.id === (selectedHeroId || 'hero_01'))?.name ||
          'Operative',
        areaName: bossRushRunRef.current
          ? `Boss Rush · Stage ${bossRushStageRef.current}/${BOSS_RUSH_TOTAL_STAGES}`
          : dailyChallengeRunRef.current
            ? `${dailyChallengeSpecRef.current.codename} · Daily Challenge`
            : areaRef.current.name,
        upgrades: summaryUpgrades
      })

      if (bossRushRunRef.current) {
        recordBossRushAttempt(user?.id, {
          stageReached: bossRushStageRef.current,
          cleared: victory,
          elapsedSeconds: Math.max(1, survived),
          score: computedScore
        })
      }

      if (!hasSubmittedRunRef.current && !bossPracticeRunRef.current) {
        hasSubmittedRunRef.current = true
        const heroId = playerRef.current?.hero?.id || selectedHeroId || 'hero_01'
        const profile = getOperativeProfile(user?.id)
        const playerName =
          (user?.user_metadata?.username as string | undefined) ||
          (user?.email ? user.email.split('@')[0] : profile.username)

        submitScore({
          userId: user?.id || null,
          playerName,
          survivalSeconds: survived,
          coinsCollected: collected,
          enemiesDefeated: defeated,
          damageFreeWaveStreak: longestDamageFreeStreakRef.current,
          waveReached: bossRushRunRef.current
            ? bossRushStageRef.current
            : dailyChallengeRunRef.current
              ? Math.min(DAILY_CHALLENGE_MAX_WAVE, waveRef.current)
              : waveRef.current,
          victory,
          areaId: bossRushRunRef.current
            ? BOSS_RUSH_AREA_ID
            : dailyChallengeRunRef.current
              ? DAILY_CHALLENGE_AREA_ID
              : areaRef.current.id,
          heroUsed: heroId,
          coinsAlreadyBanked: true
        })
          .then(({ newlyUnlocked }) => {
            const areaMaxWave = dailyChallengeRunRef.current
              ? DAILY_CHALLENGE_MAX_WAVE
              : getAreaMaxWave(areaRef.current.id)
            const heroUnlocks =
              bossRushRunRef.current || dailyChallengeRunRef.current
                ? []
                : checkAndSyncMilestoneHeroUnlocks(
                    user?.id || 'guest_user',
                    Math.max(waveRef.current, victory ? areaMaxWave : waveRef.current)
                  )
            toast.success(
              bossRushRunRef.current
                ? victory
                  ? `BOSS RUSH CONQUERED! All ${BOSS_RUSH_TOTAL_STAGES} bosses defeated! Score: ${computedScore.toLocaleString()}`
                  : `Boss Rush ended at Stage ${bossRushStageRef.current}/${BOSS_RUSH_TOTAL_STAGES}. Score: ${computedScore.toLocaleString()}`
                : dailyChallengeRunRef.current
                  ? victory
                    ? dailyAttemptResult && dailyAttemptResult.bonusCoinsGranted > 0
                      ? `DAILY CHALLENGE CLEARED! +${dailyAttemptResult.bonusCoinsGranted} Bonus Coins & +${dailyAttemptResult.bonusMaterials.length} Boss Materials! Score: ${computedScore.toLocaleString()}`
                      : `DAILY CHALLENGE CLEARED! Chrono-Eclipse Sovereign defeated! Score: ${computedScore.toLocaleString()}`
                    : `Daily Challenge ended at Wave ${Math.min(DAILY_CHALLENGE_MAX_WAVE, waveRef.current)}/${DAILY_CHALLENGE_MAX_WAVE}. Score: ${computedScore.toLocaleString()}`
                  : victory
                    ? areaRef.current.id === 'chronos_singularity'
                      ? `VICTORY! Archon Malakor Shattered — Area 4 Wave ${areaMaxWave} Cleared! Score: ${computedScore.toLocaleString()}`
                      : areaRef.current.id === 'molten_starforge'
                        ? `VICTORY! Inferno Champion Defeated — Area 3 Wave ${areaMaxWave} Cleared! Chronos Singularity unlocked!`
                        : areaRef.current.id === 'astral_citadel'
                          ? `VICTORY! Astral Scourge Vanquished — Wave ${areaMaxWave} Cleared! Molten Starforge unlocked!`
                          : `VICTORY! Wave ${areaMaxWave} Cleared — Area 2 Unlocked! Score: ${computedScore.toLocaleString()}`
                    : `Mission logged! Final Score: ${computedScore.toLocaleString()}`
            )
            for (const unlockedHero of heroUnlocks) {
              toast.success(`HERO UNLOCKED: ${unlockedHero.name}!`)
            }
            for (const ach of newlyUnlocked) {
              toast.info(`Achievement Unlocked: ${ach.achievement.title} (${ach.achievement.reward_badge})`)
            }
          })
          .catch(() => {
            // Persisted locally by default
          })
      }
    },
    [flushBankedCoins, selectedHeroId, setEngineState, toast, user]
  )

  const syncPlayerMountedWeapons = useCallback((player: Player | null) => {
    if (!player) return
    const eqId = equippedWeaponIdRef.current
    const mounted = activeUpgradesRef.current
      .filter((u) => u.id.startsWith('wpn_') || startingWeaponIdsRef.current.has(u.id))
      .map((u) => ({
        id: u.id,
        level: upgradeLevelsRef.current[u.id] || 1
      }))
    if (eqId) {
      mounted.sort((a, b) => (a.id === eqId ? -1 : b.id === eqId ? 1 : 0))
    }
    player.setActiveWeapons(mounted)
  }, [])

  const syncSummonsForUpgrade = useCallback(
    (upgrade: UpgradesRow, player: Player | null, level = 1) => {
      if (!player) return
      const pc = player.getCenter()
      const heroId = player.hero?.id || selectedHeroId || 'hero_01'
      const isEngineer = heroId === 'hero_03'
      const heroUpgradeLv = heroUpgradeLevelRef.current
      const engineerBonuses = isEngineer ? getEngineerSummonBonuses(heroUpgradeLv) : null
      const passiveCritBonuses = getPassiveCritUpgradeBonuses(upgradeLevelsRef.current)
      const dmgMult =
        (equippedBonusesRef.current.damageMultiplier +
          masteryBonusesRef.current.damageMultiplier +
          skillTreeBonusesRef.current.damageMultiplierBonus +
          passiveCritBonuses.weaponDamageMultiplierBonus) *
        (engineerBonuses ? engineerBonuses.damageMultiplier : 1) *
        getHeroSignatureClassMultiplier(heroId, upgrade.id)
      const cdrRateBoost = dailyChallengeRunRef.current
        ? 1 / Math.max(0.5, 1 - dailyChallengeSpecRef.current.effects.cooldownReductionBonus)
        : 1
      const tempCapBonuses = getTemporalCapacitorBonuses(upgradeLevelsRef.current)
      const rateMult =
        (equippedBonusesRef.current.cooldownRateMultiplier +
          masteryBonusesRef.current.fireRateMultiplier +
          skillTreeBonusesRef.current.fireRateMultiplierBonus +
          tempCapBonuses.fireRateMultiplierBonus) *
        (engineerBonuses ? engineerBonuses.fireRateMultiplier : 1) *
        cdrRateBoost
      const scaledDmg = Math.max(1, Math.round(upgrade.damage * dmgMult))
      const stackCopies = Math.max(1, summonStackCountsRef.current[upgrade.id] ?? 1)
      const stackBonus = Math.min(5, stackCopies - 1)

      if (upgrade.id === 'upg_01') {
        const desiredBots = Math.min(6, getSummonCountForUpgrade(upgrade.id, level, heroId, heroUpgradeLv) + stackBonus)
        let current = summonsRef.current.filter((s) => s.kind === 'companion_robot')
        while (current.length < desiredBots) {
          const offsetAngle = (current.length / desiredBots) * Math.PI * 2
          summonsRef.current.push(
            new Summon({
              kind: 'companion_robot',
              upgradeId: upgrade.id,
              x: pc.x + Math.cos(offsetAngle) * 62,
              y: pc.y + Math.sin(offsetAngle) * 62,
              damage: scaledDmg,
              cooldown: (upgrade.cooldown_s || 0.8) / rateMult,
              level
            })
          )
          current = summonsRef.current.filter((s) => s.kind === 'companion_robot')
        }
        current.forEach((bot, idx) => {
          bot.slotIndex = idx
          bot.totalSlots = current.length
          bot.damage = scaledDmg
          bot.cooldown = Math.max(0.18, (upgrade.cooldown_s || 0.8) / rateMult)
          bot.level = level
        })
      } else if (upgrade.id === 'upg_14') {
        const desiredEchoes = Math.min(6, getSummonCountForUpgrade(upgrade.id, level, heroId, heroUpgradeLv) + stackBonus)
        let current = summonsRef.current.filter((s) => s.kind === 'temporal_echo')
        while (current.length < desiredEchoes) {
          summonsRef.current.push(
            new Summon({
              kind: 'temporal_echo',
              upgradeId: upgrade.id,
              x: pc.x - 42,
              y: pc.y,
              damage: scaledDmg,
              cooldown: (upgrade.cooldown_s || 2.0) / rateMult,
              level
            })
          )
          current = summonsRef.current.filter((s) => s.kind === 'temporal_echo')
        }
        current.forEach((echo, idx) => {
          echo.slotIndex = idx
          echo.totalSlots = current.length
          echo.damage = scaledDmg
          echo.cooldown = Math.max(0.28, (upgrade.cooldown_s || 2.0) / rateMult)
          echo.level = level
        })
      } else if (upgrade.id === 'upg_20' || upgrade.id === 'upg_a3_06') {
        const desiredTurrets = Math.min(6, getSummonCountForUpgrade(upgrade.id, level, heroId, heroUpgradeLv) + stackBonus)
        let current = summonsRef.current.filter(
          (s) => s.kind === 'sentinel_turret' && s.upgradeId === upgrade.id
        )
        while (current.length < desiredTurrets) {
          const offsetAngle = current.length * Math.PI + 0.65
          summonsRef.current.push(
            new Summon({
              kind: 'sentinel_turret',
              upgradeId: upgrade.id,
              x: pc.x + Math.cos(offsetAngle) * 85,
              y: pc.y + Math.sin(offsetAngle) * 85,
              damage: scaledDmg,
              cooldown: (upgrade.cooldown_s || 0.65) / rateMult,
              level
            })
          )
          current = summonsRef.current.filter(
            (s) => s.kind === 'sentinel_turret' && s.upgradeId === upgrade.id
          )
        }
        current.forEach((turret, idx) => {
          turret.slotIndex = idx
          turret.totalSlots = current.length
          turret.damage = scaledDmg
          turret.cooldown = Math.max(0.18, (upgrade.cooldown_s || 0.65) / rateMult)
          turret.level = level
        })
      } else if (upgrade.id === 'upg_a2_02') {
        const desiredStriders = Math.min(6, getSummonCountForUpgrade(upgrade.id, level, heroId, heroUpgradeLv) + stackBonus)
        let current = summonsRef.current.filter((s) => s.kind === 'laser_strider')
        while (current.length < desiredStriders) {
          const offsetAngle = (current.length / Math.max(1, desiredStriders)) * Math.PI * 2
          summonsRef.current.push(
            new Summon({
              kind: 'laser_strider',
              upgradeId: upgrade.id,
              x: pc.x + Math.cos(offsetAngle) * 86,
              y: pc.y + Math.sin(offsetAngle) * 86,
              damage: scaledDmg,
              cooldown: (upgrade.cooldown_s || 0.72) / rateMult,
              level
            })
          )
          current = summonsRef.current.filter((s) => s.kind === 'laser_strider')
        }
        current.forEach((strider, idx) => {
          strider.slotIndex = idx
          strider.totalSlots = current.length
          strider.damage = scaledDmg
          strider.cooldown = Math.max(0.2, (upgrade.cooldown_s || 0.9) / rateMult)
          strider.level = level
        })
      } else if (upgrade.id === 'wpn_grim_reaper') {
        const reaperCfg = getGrimReaperWeaponConfig(scaledDmg, level, heroId)
        const desiredReapers = reaperCfg.reaperCount
        let current = summonsRef.current.filter((s) => s.kind === 'grim_reaper')
        while (current.length < desiredReapers) {
          const offsetAngle = (current.length / Math.max(1, desiredReapers)) * Math.PI * 2
          summonsRef.current.push(
            new Summon({
              kind: 'grim_reaper',
              upgradeId: upgrade.id,
              x: pc.x + Math.cos(offsetAngle) * 88,
              y: pc.y + Math.sin(offsetAngle) * 88,
              damage: reaperCfg.damage,
              cooldown: ((upgrade.cooldown_s || 1.05) * reaperCfg.cooldownScale) / rateMult,
              level,
              isPairedHero: reaperCfg.isPairedHero,
              scytheCount: reaperCfg.scytheCount,
              siphonTargetCount: reaperCfg.siphonTargets,
              healPerTarget: reaperCfg.healPerTarget
            })
          )
          current = summonsRef.current.filter((s) => s.kind === 'grim_reaper')
        }
        current.forEach((reaper, idx) => {
          reaper.slotIndex = idx
          reaper.totalSlots = current.length
          reaper.damage = reaperCfg.damage
          reaper.cooldown = Math.max(
            0.22,
            ((upgrade.cooldown_s || 1.05) * reaperCfg.cooldownScale) / rateMult
          )
          reaper.level = level
          reaper.isPairedHero = reaperCfg.isPairedHero
          reaper.scytheCount = reaperCfg.scytheCount
          reaper.siphonTargetCount = reaperCfg.siphonTargets
          reaper.healPerTarget = reaperCfg.healPerTarget
        })
      } else if (upgrade.id === 'wpn_starheart_wisp') {
        let current = summonsRef.current.filter(
          (summon) => summon.kind === 'starheart_wisp' && summon.upgradeId === upgrade.id
        )
        if (current.length === 0) {
          summonsRef.current.push(
            new Summon({
              kind: 'starheart_wisp',
              upgradeId: upgrade.id,
              x: pc.x + 76,
              y: pc.y,
              damage: scaledDmg,
              cooldown: (upgrade.cooldown_s || 1.25) / rateMult,
              level
            })
          )
          current = summonsRef.current.filter(
            (summon) => summon.kind === 'starheart_wisp' && summon.upgradeId === upgrade.id
          )
        }
        current.forEach((wisp) => {
          wisp.damage = scaledDmg
          wisp.cooldown = Math.max(0.22, (upgrade.cooldown_s || 1.25) / rateMult)
          wisp.level = level
        })
      } else if (upgrade.id === 'wpn_aegis_drone_core') {
        const desiredDrones = Math.min(6, (level >= 3 ? 3 : 2) + stackBonus)
        let current = summonsRef.current.filter(
          (summon) => summon.kind === 'aegis_drone' && summon.upgradeId === upgrade.id
        )
        while (current.length < desiredDrones) {
          const offsetAngle = (current.length / Math.max(1, desiredDrones)) * Math.PI * 2
          summonsRef.current.push(
            new Summon({
              kind: 'aegis_drone',
              upgradeId: upgrade.id,
              x: pc.x + Math.cos(offsetAngle) * 70,
              y: pc.y + Math.sin(offsetAngle) * 70,
              damage: scaledDmg,
              cooldown: (upgrade.cooldown_s || 1.1) / rateMult,
              level
            })
          )
          current = summonsRef.current.filter(
            (summon) => summon.kind === 'aegis_drone' && summon.upgradeId === upgrade.id
          )
        }
        current.forEach((drone, idx) => {
          drone.slotIndex = idx
          drone.totalSlots = current.length
          drone.damage = scaledDmg
          drone.cooldown = Math.max(0.24, (upgrade.cooldown_s || 1.1) / rateMult)
          drone.level = level
        })
      } else if (upgrade.id === 'wpn_void_serpent_sigil') {
        const beastBonus = heroId === 'hero_12' ? getBeastmasterConfig(heroUpgradeLv).bonusRammers : 0
        const desiredSerpents = Math.min(6, (level >= 4 ? 2 : 1) + beastBonus + stackBonus)
        let current = summonsRef.current.filter(
          (summon) => summon.kind === 'void_serpent' && summon.upgradeId === upgrade.id
        )
        while (current.length < desiredSerpents) {
          const offsetAngle = (current.length / Math.max(1, desiredSerpents)) * Math.PI * 2
          summonsRef.current.push(
            new Summon({
              kind: 'void_serpent',
              upgradeId: upgrade.id,
              x: pc.x + Math.cos(offsetAngle) * 58,
              y: pc.y + Math.sin(offsetAngle) * 58,
              damage: scaledDmg,
              cooldown: (upgrade.cooldown_s || 1.3) / rateMult,
              level
            })
          )
          current = summonsRef.current.filter(
            (summon) => summon.kind === 'void_serpent' && summon.upgradeId === upgrade.id
          )
        }
        current.forEach((serpent) => {
          serpent.damage = scaledDmg
          serpent.cooldown = Math.max(0.26, (upgrade.cooldown_s || 1.3) / rateMult)
          serpent.level = level
        })
      } else if (upgrade.id === 'wpn_celestial_leviathan') {
        const desiredLeviathans = Math.min(6, 1 + stackBonus)
        let current = summonsRef.current.filter(
          (summon) => summon.kind === 'celestial_leviathan' && summon.upgradeId === upgrade.id
        )
        while (current.length < desiredLeviathans) {
          const offsetAngle = (current.length / Math.max(1, desiredLeviathans)) * Math.PI * 2
          summonsRef.current.push(
            new Summon({
              kind: 'celestial_leviathan',
              upgradeId: upgrade.id,
              x: pc.x + Math.cos(offsetAngle) * 62,
              y: pc.y + Math.sin(offsetAngle) * 62,
              damage: scaledDmg,
              cooldown: (upgrade.cooldown_s || 1.15) / rateMult,
              level
            })
          )
          current = summonsRef.current.filter(
            (summon) => summon.kind === 'celestial_leviathan' && summon.upgradeId === upgrade.id
          )
        }
        current.forEach((leviathan) => {
          leviathan.damage = scaledDmg
          leviathan.cooldown = Math.max(0.3, (upgrade.cooldown_s || 1.15) / rateMult)
          leviathan.level = level
        })
      } else if (upgrade.id === 'wpn_cinder_hound_pack') {
        const beastBonus = heroId === 'hero_12' ? getBeastmasterConfig(heroUpgradeLv).bonusRammers : 0
        const desiredHounds = Math.min(6, (level >= 5 ? 3 : level >= 3 ? 2 : 1) + beastBonus + stackBonus)
        let current = summonsRef.current.filter(
          (summon) => summon.kind === 'cinder_hound' && summon.upgradeId === upgrade.id
        )
        while (current.length < desiredHounds) {
          const offsetAngle = (current.length / Math.max(1, desiredHounds)) * Math.PI * 2
          summonsRef.current.push(
            new Summon({
              kind: 'cinder_hound',
              upgradeId: upgrade.id,
              x: pc.x + Math.cos(offsetAngle) * 92,
              y: pc.y + Math.sin(offsetAngle) * 92,
              damage: scaledDmg,
              cooldown: (upgrade.cooldown_s || 1.0) / rateMult,
              level
            })
          )
          current = summonsRef.current.filter(
            (summon) => summon.kind === 'cinder_hound' && summon.upgradeId === upgrade.id
          )
        }
        current.forEach((hound, idx) => {
          hound.slotIndex = idx
          hound.totalSlots = current.length
          hound.damage = scaledDmg
          hound.cooldown = Math.max(0.26, (upgrade.cooldown_s || 1.0) / rateMult)
          hound.level = level
        })
      } else if (upgrade.id === 'wpn_crafted_forge_juggernaut') {
        const beastBonus = heroId === 'hero_12' ? getBeastmasterConfig(heroUpgradeLv).bonusRammers : 0
        const desiredGolems = Math.min(6, (level >= 3 ? 2 : 1) + beastBonus + stackBonus)
        let current = summonsRef.current.filter(
          (summon) => summon.kind === 'forge_juggernaut' && summon.upgradeId === upgrade.id
        )
        while (current.length < desiredGolems) {
          const offsetAngle = (current.length / Math.max(1, desiredGolems)) * Math.PI * 2
          summonsRef.current.push(
            new Summon({
              kind: 'forge_juggernaut',
              upgradeId: upgrade.id,
              x: pc.x + Math.cos(offsetAngle) * 105,
              y: pc.y + Math.sin(offsetAngle) * 105,
              damage: scaledDmg,
              cooldown: (upgrade.cooldown_s || 1.05) / rateMult,
              level
            })
          )
          current = summonsRef.current.filter(
            (summon) => summon.kind === 'forge_juggernaut' && summon.upgradeId === upgrade.id
          )
        }
        current.forEach((golem, idx) => {
          golem.slotIndex = idx
          golem.totalSlots = current.length
          golem.damage = scaledDmg
          golem.cooldown = Math.max(0.32, (upgrade.cooldown_s || 1.05) / rateMult)
          golem.level = level
        })
      } else if (upgrade.id === 'wpn_crafted_astral_choir') {
        const desiredSeraphs = Math.min(6, (level >= 3 ? 3 : 2) + stackBonus)
        let current = summonsRef.current.filter(
          (summon) => summon.kind === 'astral_seraph' && summon.upgradeId === upgrade.id
        )
        while (current.length < desiredSeraphs) {
          const offsetAngle = (current.length / Math.max(1, desiredSeraphs)) * Math.PI * 2
          summonsRef.current.push(
            new Summon({
              kind: 'astral_seraph',
              upgradeId: upgrade.id,
              x: pc.x + Math.cos(offsetAngle) * 64,
              y: pc.y + Math.sin(offsetAngle) * 64,
              damage: scaledDmg,
              cooldown: (upgrade.cooldown_s || 0.92) / rateMult,
              level
            })
          )
          current = summonsRef.current.filter(
            (summon) => summon.kind === 'astral_seraph' && summon.upgradeId === upgrade.id
          )
        }
        current.forEach((seraph, idx) => {
          seraph.slotIndex = idx
          seraph.totalSlots = current.length
          seraph.damage = scaledDmg
          seraph.cooldown = Math.max(0.24, (upgrade.cooldown_s || 0.92) / rateMult)
          seraph.level = level
        })
      } else if (upgrade.id === 'upg_a4_02') {
        const desiredSentinels = Math.min(6, getSummonCountForUpgrade(upgrade.id, level, heroId, heroUpgradeLv) + stackBonus)
        let current = summonsRef.current.filter(
          (summon) => summon.kind === 'chrono_sentinel' && summon.upgradeId === upgrade.id
        )
        while (current.length < desiredSentinels) {
          const offsetAngle = (current.length / Math.max(1, desiredSentinels)) * Math.PI * 2
          summonsRef.current.push(
            new Summon({
              kind: 'chrono_sentinel',
              upgradeId: upgrade.id,
              x: pc.x + Math.cos(offsetAngle) * 86,
              y: pc.y + Math.sin(offsetAngle) * 86,
              damage: scaledDmg,
              cooldown: (upgrade.cooldown_s || 0.55) / rateMult,
              level
            })
          )
          current = summonsRef.current.filter(
            (summon) => summon.kind === 'chrono_sentinel' && summon.upgradeId === upgrade.id
          )
        }
        current.forEach((sentinel, idx) => {
          sentinel.slotIndex = idx
          sentinel.totalSlots = current.length
          sentinel.damage = scaledDmg
          sentinel.cooldown = Math.max(0.16, (upgrade.cooldown_s || 0.55) / rateMult)
          sentinel.level = level
        })
      }
    },
    [selectedHeroId]
  )

  const spawnEnemyForWave = useCallback(
    (waveNumber: number, forceBoss = false, allowRanged = true) => {
      const player = playerRef.current
      if (!player) return
      if (
        dogBossActiveRef.current ||
        enemiesRef.current.some((e) => e.isAlive && e.isDevourerOfGods)
      ) {
        return
      }

      const areaMeta = areaRef.current
      const isDailyRun = dailyChallengeRunRef.current
      const dailySpec = dailyChallengeSpecRef.current
      const isAreaTwo = !isDailyRun && areaMeta.id === 'astral_citadel'
      const isAreaThree = !isDailyRun && areaMeta.id === 'molten_starforge'
      const isAreaFour = !isDailyRun && areaMeta.id === 'chronos_singularity'
      const areaMaxWave = isDailyRun ? DAILY_CHALLENGE_MAX_WAVE : getAreaMaxWave(areaMeta.id)
      const bossTemplate = forceBoss
        ? isDailyRun
          ? waveNumber >= DAILY_CHALLENGE_MAX_WAVE
            ? dailySpec.finalBossTemplate
            : dailySpec.midBossTemplate
          : getAreaBossTemplateForWave(areaMeta.id, waveNumber)
        : null
      const isDailyFinalBoss =
        isDailyRun && forceBoss && waveNumber === DAILY_CHALLENGE_MAX_WAVE
      const isWave15AreaTwoBoss =
        isAreaTwo && forceBoss && waveNumber === 15 && bossTemplate?.id === 'boss_a2_15'
      const isWave15AreaThreeBoss =
        isAreaThree && forceBoss && waveNumber === 15 && bossTemplate?.id === 'boss_a3_15'
      const isWave15AreaFourBoss =
        isAreaFour && forceBoss && waveNumber === 15 && bossTemplate?.id === 'boss_a4_15'
      const isWave15SpecialBoss =
        isWave15AreaTwoBoss || isWave15AreaThreeBoss || isWave15AreaFourBoss
      const isFinalAreaBoss = forceBoss && waveNumber === areaMaxWave && !endlessModeRef.current
      const isWormBoss = bossTemplate?.id === ASTRAL_SCOURGE_BOSS_ID
      const isInferoChampion = bossTemplate?.id === 'boss_a3_20'
      const isTwinHandBoss = Boolean(forceBoss && isTwinHandBossId(bossTemplate?.id))
      const isStationaryArenaBoss =
        (isFinalAreaBoss || isWave15SpecialBoss) &&
        !isWormBoss &&
        !isInferoChampion &&
        !isTwinHandBoss
      const bossArena = bossArenaRef.current
      const playerCenter = player.getCenter()

      let spawnX: number
      let spawnY: number
      if (isStationaryArenaBoss && bossArena) {
        spawnX = bossArena.left + bossArena.width / 2 - 46
        spawnY = bossArena.top + 195 - 46
      } else if (isInferoChampion) {
        spawnX = Math.max(48, Math.min(ARENA_SIZE - 160, playerCenter.x - 56))
        spawnY = Math.max(48, Math.min(ARENA_SIZE - 180, playerCenter.y - 460))
      } else if (isFinalAreaBoss && isWormBoss) {
        spawnX = Math.max(140, Math.min(ARENA_SIZE - 140, playerCenter.x)) - 38
        spawnY = Math.max(120, Math.min(ARENA_SIZE - 160, playerCenter.y - 235)) - 38
      } else {
        const angle = Math.random() * Math.PI * 2
        const distance = forceBoss ? 400 : 320 + Math.random() * 200
        spawnX = Math.max(40, Math.min(ARENA_SIZE - 80, playerCenter.x + Math.cos(angle) * distance))
        spawnY = Math.max(40, Math.min(ARENA_SIZE - 80, playerCenter.y + Math.sin(angle) * distance))
      }

      let template =
        (isDailyRun ? AREA_THREE_ENEMIES : getAreaEnemies(areaMeta.id))[0] || seedEnemies[0]
      if (bossTemplate) {
        template = bossTemplate
      } else {
        const rangedLimit =
          getWaveRangedSpawnLimit(waveNumber) +
          (isAreaFour ? 5 : isDailyRun || isAreaThree ? 4 : isAreaTwo ? 3 : 0)
        const underRangedCap = allowRanged && rangedSpawnedInWaveRef.current < rangedLimit
        const waveProgress = Math.min(1, waveElapsedRef.current / WAVE_CONFIG.WAVE_DURATION_SECONDS)
        const expectedRangedSoFar = Math.floor(waveProgress * rangedLimit)

        if (isDailyRun) {
          const activeMiniBossCount = enemiesRef.current.filter(
            (e) => e.isAlive && e.isMiniBoss && !e.isBoss
          ).length
          const effectiveMiniWave = waveNumber >= dailySpec.effects.miniBossMinWave
            ? Math.max(3, waveNumber + 2)
            : waveNumber
          const miniBossCap = getAreaMiniBossCap(effectiveMiniWave)
          const needsGuaranteedMiniBoss =
            allowRanged &&
            waveNumber >= dailySpec.effects.miniBossMinWave &&
            waveElapsedRef.current >= 5 &&
            activeMiniBossCount === 0

          if (needsGuaranteedMiniBoss && miniBossCap > 0) {
            template =
              waveNumber >= 6 && AREA_THREE_ENEMIES[5]
                ? AREA_THREE_ENEMIES[5]
                : AREA_THREE_ENEMIES[4]
          } else if (underRangedCap && rangedSpawnedInWaveRef.current < expectedRangedSoFar) {
            const useStarforge = Math.random() < 0.72
            const roster = useStarforge ? AREA_THREE_ENEMIES : AREA_TWO_ENEMIES
            template = Math.random() < 0.5 ? roster[2] : roster[3]
            rangedSpawnedInWaveRef.current += 1
          } else {
            const canRollRanged =
              underRangedCap && rangedSpawnedInWaveRef.current <= expectedRangedSoFar + 1
            const pickAreaForRoll: ArenaId =
              Math.random() < 0.72 ? 'molten_starforge' : 'astral_citadel'
            const pick = selectAreaEnemyTemplateForWave(pickAreaForRoll, effectiveMiniWave, {
              roll: Math.random(),
              subRoll: Math.random(),
              canSpawnRanged: canRollRanged,
              canSpawnMiniBoss:
                allowRanged &&
                waveNumber >= dailySpec.effects.miniBossMinWave &&
                activeMiniBossCount < miniBossCap
            })
            template = pick.template
            if (pick.isRanged) {
              rangedSpawnedInWaveRef.current += 1
            }
          }
        } else if (isAreaTwo || isAreaThree || isAreaFour) {
          const activeMiniBossCount = enemiesRef.current.filter(
            (e) => e.isAlive && e.isMiniBoss && !e.isBoss
          ).length
          const miniBossCap = getAreaMiniBossCap(waveNumber)
          const needsGuaranteedMiniBoss =
            allowRanged && waveNumber >= 3 && waveElapsedRef.current >= 5 && activeMiniBossCount === 0

          if (needsGuaranteedMiniBoss && miniBossCap > 0) {
            const roster = isAreaFour
              ? AREA_FOUR_ENEMIES
              : isAreaThree
                ? AREA_THREE_ENEMIES
                : AREA_TWO_ENEMIES
            template = roster[4]
          } else if (underRangedCap && rangedSpawnedInWaveRef.current < expectedRangedSoFar) {
            const roster = isAreaFour
              ? AREA_FOUR_ENEMIES
              : isAreaThree
                ? AREA_THREE_ENEMIES
                : AREA_TWO_ENEMIES
            template = Math.random() < 0.5 ? roster[2] : roster[3]
            rangedSpawnedInWaveRef.current += 1
          } else {
            const canRollRanged =
              underRangedCap && rangedSpawnedInWaveRef.current <= expectedRangedSoFar + 1
            const pick = selectAreaEnemyTemplateForWave(areaMeta.id, waveNumber, {
              roll: Math.random(),
              subRoll: Math.random(),
              canSpawnRanged: canRollRanged,
              canSpawnMiniBoss: allowRanged && activeMiniBossCount < miniBossCap
            })
            template = pick.template
            if (pick.isRanged) {
              rangedSpawnedInWaveRef.current += 1
            }
          }
        } else {
          let idx: 0 | 1 | 2
          if (underRangedCap && rangedSpawnedInWaveRef.current < expectedRangedSoFar) {
            idx = 2
          } else {
            const canRollRanged =
              underRangedCap && rangedSpawnedInWaveRef.current <= expectedRangedSoFar + 1
            idx = selectEnemyTypeIndexForWave(waveNumber, Math.random(), canRollRanged)
          }

          if (idx === 2) {
            rangedSpawnedInWaveRef.current += 1
          }
          template = seedEnemies[idx] || seedEnemies[0]
        }
      }

      if (isTwinHandBoss) {
        const diffMeta = difficultyRef.current
        const clampCoord = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
        const coreSize = TWIN_HAND_BOSS_STATS.coreSize
        const handSize = TWIN_HAND_BOSS_STATS.handSize
        const coreX = clampCoord(playerCenter.x - coreSize / 2, 180, ARENA_SIZE - coreSize - 180)
        const coreY = clampCoord(
          playerCenter.y - TWIN_HAND_BOSS_STATS.sealedCoreFloatOffsetY - coreSize / 2,
          120,
          ARENA_SIZE - coreSize - 220
        )
        const handCenterY = playerCenter.y + 45
        const leftX = clampCoord(
          playerCenter.x - TWIN_HAND_BOSS_STATS.handFlankSpread - handSize / 2,
          96,
          ARENA_SIZE - handSize - 96
        )
        const leftY = clampCoord(handCenterY - handSize / 2, 110, ARENA_SIZE - handSize - 110)
        const rightX = clampCoord(
          playerCenter.x + TWIN_HAND_BOSS_STATS.handFlankSpread - handSize / 2,
          96,
          ARENA_SIZE - handSize - 96
        )
        const rightY = clampCoord(handCenterY - handSize / 2, 110, ARENA_SIZE - handSize - 110)
        const fullBounds = { left: 0, top: 0, width: ARENA_SIZE, height: ARENA_SIZE }

        const core = new Enemy({
          x: coreX,
          y: coreY,
          enemyData: TWIN_HAND_BOSS_TEMPLATE,
          target: player,
          isBoss: true,
          isFinalBoss: Boolean(isFinalAreaBoss),
          arenaBounds: fullBounds
        })
        const leftHand = new Enemy({
          x: leftX,
          y: leftY,
          enemyData: TWIN_HAND_LEFT_TEMPLATE,
          target: player,
          isBoss: true,
          isFinalBoss: false,
          arenaBounds: fullBounds
        })
        const rightHand = new Enemy({
          x: rightX,
          y: rightY,
          enemyData: TWIN_HAND_RIGHT_TEMPLATE,
          target: player,
          isBoss: true,
          isFinalBoss: false,
          arenaBounds: fullBounds
        })

        const finalCombat = getAreaFinalBossCombatProfile('chronos_singularity')
        core.maxHealth = Math.round(TWIN_HAND_BOSS_STATS.coreBaseHp * diffMeta.enemyHpMultiplier)
        core.health = core.maxHealth
        core.damage = Math.max(
          80,
          Math.round(TWIN_HAND_BOSS_STATS.coreBaseDamage * diffMeta.enemyDamageMultiplier)
        )
        core.damageScale = diffMeta.enemyDamageMultiplier
        core.powerScale = core.maxHealth / 2300
        core.damageReduction = TWIN_HAND_BOSS_STATS.coreDamageReduction
        core.bossTier = 5
        core.coinValue = isFinalAreaBoss
          ? Math.round(
              TWIN_HAND_BOSS_TEMPLATE.coin_value *
                areaMeta.coinBonusMultiplier *
                finalCombat.coinMultiplier
            )
          : 0

        for (const hand of [leftHand, rightHand]) {
          hand.maxHealth = Math.round(TWIN_HAND_BOSS_STATS.handBaseHp * diffMeta.enemyHpMultiplier)
          hand.health = hand.maxHealth
          hand.damage = Math.max(
            60,
            Math.round(TWIN_HAND_BOSS_STATS.handBaseDamage * diffMeta.enemyDamageMultiplier)
          )
          hand.damageScale = diffMeta.enemyDamageMultiplier
          hand.powerScale = hand.maxHealth / 2300
          hand.damageReduction = TWIN_HAND_BOSS_STATS.handDamageReduction
          hand.bossTier = 5
          hand.coinValue = 0
        }

        if (
          endlessModeRef.current &&
          endlessModifiersRef.current.includes('boss_tempo')
        ) {
          core.attackRateMultiplier = ENDLESS_BOSS_ATTACK_RATE
          leftHand.attackRateMultiplier = ENDLESS_BOSS_ATTACK_RATE
          rightHand.attackRateMultiplier = ENDLESS_BOSS_ATTACK_RATE
        }

        if (bossRushRunRef.current) {
          for (const part of [core, leftHand, rightHand]) {
            const rushCombat = applyBossRushCombatTuning({
              hp: part.maxHealth,
              damage: part.damage,
              damageScale: part.damageScale,
              hpMultiplier: getBossRushStage(bossRushStageRef.current)?.hpMultiplier
            })
            part.maxHealth = rushCombat.hp
            part.health = rushCombat.hp
            part.damage = rushCombat.damage
            part.damageScale = rushCombat.damageScale
            part.bossRushDamageMultiplier = rushCombat.fixedAttackDamageMultiplier
          }
        }

        linkTwinHandEncounter(core, leftHand, rightHand)
        if (core.twinHandBoss) {
          core.twinHandBoss.spawnEntrance = { elapsed: 0, duration: 3.2 }
        }
        enemiesRef.current.push(core, leftHand, rightHand)
        if (!dogBossActiveRef.current) {
          playMusicRef.current('boss')
          playSoundRef.current('boss_warning')
        }
        return
      }

      const anchorPos =
        isStationaryArenaBoss && bossArena
          ? {
              x: bossArena.left + bossArena.width / 2,
              y: bossArena.top + Math.max(210, Math.round(bossArena.height * 0.27))
            }
          : null

      const enemy = new Enemy({
        x: spawnX,
        y: spawnY,
        enemyData: template,
        target: player,
        eliteVariant:
          !forceBoss &&
          !['Boss', 'Mini-Boss'].includes(template.category) &&
          shouldSpawnElite(
            waveNumber,
            enemiesRef.current.filter((active) => active.isAlive && active.isElite).length,
            Math.random(),
            WAVE_CONFIG.BOSS_WAVE_INTERVAL
          )
            ? getEliteVariantForCategory(template.category)
            : null,
        eliteColor: getEliteColor(
          isDailyRun ? 'molten_starforge' : areaMeta.id,
          getEliteVariantForCategory(template.category) || 'bulwark'
        ),
        isBoss: forceBoss,
        isStationaryBoss: isStationaryArenaBoss,
        isFinalBoss: isFinalAreaBoss,
        isWave15SpecialBoss,
        anchorPos,
        arenaBounds: isStationaryArenaBoss ? bossArena : null
      })
      if (isDailyRun && enemy.isBoss) {
        enemy.attackRateMultiplier = dailySpec.effects.bossAttackRateMultiplier
      }
      if (
        endlessModeRef.current &&
        enemy.isBoss &&
        endlessModifiersRef.current.includes('boss_tempo')
      ) {
        enemy.attackRateMultiplier = ENDLESS_BOSS_ATTACK_RATE
      }

      const beginAreaBossCutscene = (theme: BossCutsceneTheme) => {
        if (dogBossActiveRef.current) return
        const duration = theme.durationSeconds ?? WAVE_15_CUTSCENE_DURATION_SECONDS
        const focusPos = anchorPos || enemy.getCenter()
        enemy.isSpawning = true
        enemy.spawnTime = 0
        enemy.spawnDelay = duration
        enemy.cutsceneDelayTimer = duration
        player.isInvulnerable = true
        player.invulnerabilityTimer = Math.max(player.invulnerabilityTimer, duration + 0.5)
        dogCutsceneRef.current = {
          active: true,
          kind: theme.kind,
          theme,
          elapsed: 0,
          wallElapsed: 0,
          duration,
          line2Delay: theme.revealDelaySeconds ?? 1.6,
          portalX: focusPos.x,
          portalY: focusPos.y,
          triggeredPhase2Sound: false,
          lastOpacityStep: 100,
          particleAccumulator: 0,
          pulseStep: 0
        }
        dogPostDropRef.current = null
        dogCutsceneParticlesRef.current = []
        const isInferoChampionCutscene = theme.kind === 'w20_area3'
        dogGroundCracksRef.current = createDogGroundCracks(
          focusPos.x,
          focusPos.y,
          isInferoChampionCutscene ? 14 : 8,
          isInferoChampionCutscene ? 320 : 220,
          duration + 1.8,
          [theme.primaryColor, theme.secondaryColor]
        )
        if (theme.kind === 'w15_seraph') {
          pushSeraphSolarBurst(dogCutsceneParticlesRef.current, focusPos.x, focusPos.y, 0.9)
        } else {
          pushBossAreaInfernoBurst(dogCutsceneParticlesRef.current, focusPos.x, focusPos.y, {
            flames: isInferoChampionCutscene ? 54 : 32,
            embers: isInferoChampionCutscene ? 64 : 28,
            speedScale: isInferoChampionCutscene ? 1.35 : 0.95,
            palette: theme.palette,
            coreColor: theme.coreColor,
            shockwaves: isInferoChampionCutscene
              ? [
                  { maxRadius: 260, color: theme.primaryColor, lineWidth: 5, duration: 0.72 },
                  { maxRadius: 390, color: theme.secondaryColor, lineWidth: 3, duration: 1.05 }
                ]
              : [
                  { maxRadius: 230, color: theme.primaryColor, lineWidth: 4.5, duration: 0.65 }
                ]
          })
        }
        setDogCutsceneUi({
          active: true,
          showSecondLine: false,
          opacity: 1,
          theme
        })
      }

      // Overtime, wave, area & difficulty progression scaling
      const scaling = getEnemyScaling(waveNumber, timeSurvivedRef.current)
      const regularScaling = getRegularEnemyScaling(waveNumber, timeSurvivedRef.current)
      const diffMeta = difficultyRef.current
      if (isFinalAreaBoss) {
        if (isDailyFinalBoss) {
          const finalCombat = DAILY_CHALLENGE_BOSS_COMBAT_PROFILE
          const dailyFx = dailySpec.effects
          const finalHp = Math.round(
            DAILY_CHALLENGE_BOSS_TEMPLATE.hp *
              finalCombat.hpMultiplier *
              diffMeta.enemyHpMultiplier *
              dailyFx.enemyHpMultiplier
          )
          enemy.maxHealth = finalHp
          enemy.health = finalHp
          enemy.baseSpeed *=
            scaling.speedMultiplier *
            dailySpec.baseThreat.enemySpeedMultiplier *
            diffMeta.enemySpeedMultiplier *
            dailyFx.enemySpeedMultiplier *
            BOSS_RUNTIME_PACE_MULTIPLIER
          enemy.speed = enemy.baseSpeed
          enemy.damage = Math.round(
            32 *
              Math.min(2.5, scaling.damageMultiplier * 0.72) *
              dailySpec.baseThreat.enemyDamageMultiplier *
              diffMeta.enemyDamageMultiplier *
              finalCombat.damageMultiplier *
              dailyFx.enemyDamageMultiplier
          )
          enemy.powerScale = finalHp / 2300
          enemy.damageScale =
            Math.min(2.4, scaling.damageMultiplier * 0.65) *
            dailySpec.baseThreat.enemyDamageMultiplier *
            diffMeta.enemyDamageMultiplier *
            finalCombat.damageMultiplier *
            dailyFx.enemyDamageMultiplier
          enemy.coinValue = Math.round(
            (enemy.enemyData?.coin_value || 1000) *
              dailySpec.baseThreat.coinBonusMultiplier *
              finalCombat.coinMultiplier *
              dailyFx.coinMultiplier
          )
          enemy.damageReduction = finalCombat.damageReduction
          enemy.enableEnrage = true
          enemy.shootCooldownMax = Math.max(0.8, enemy.shootCooldownMax * finalCombat.shootCooldownScale)
          enemy.specialCooldownMax = Math.max(
            1.8,
            enemy.specialCooldownMax * finalCombat.specialCooldownScale
          )
          enemy.bossTier = 5
          enemy.bossTitle = 'CHRONO-ECLIPSE SOVEREIGN — DAILY APEX (W10)'
          beginAreaBossCutscene(getDailyBossCutsceneTheme(dailySpec))
        } else {
          const finalCombat = getAreaFinalBossCombatProfile(areaMeta.id)
          const finalHp = isWormBoss
            ? Math.round(ASTRAL_SCOURGE_PHASE_ONE_HP * diffMeta.enemyHpMultiplier)
            : Math.round(
                getAreaFinalBossHp(areaMeta.id) *
                  finalCombat.hpMultiplier *
                  diffMeta.enemyHpMultiplier
              )
          enemy.maxHealth = finalHp
          enemy.health = finalHp
          if (isWormBoss) {
            enemy.astralPhaseTwoHp = Math.round(
              ASTRAL_SCOURGE_PHASE_TWO_HP * diffMeta.enemyHpMultiplier
            )
          }
          enemy.damage = isWormBoss
            ? ASTRAL_SCOURGE_CONTACT_DAMAGE
            : Math.round(
                32 *
                  Math.min(2.5, scaling.damageMultiplier * 0.7) *
                  areaMeta.enemyDamageMultiplier *
                  diffMeta.enemyDamageMultiplier *
                  finalCombat.damageMultiplier
              )
          enemy.powerScale = finalHp / 2300
          enemy.damageScale =
            Math.min(2.4, scaling.damageMultiplier * 0.6) *
            areaMeta.enemyDamageMultiplier *
            diffMeta.enemyDamageMultiplier *
            finalCombat.damageMultiplier
          enemy.coinValue = Math.round(
            (isWormBoss ? 450 : enemy.enemyData?.coin_value || 250) *
              areaMeta.coinBonusMultiplier *
              finalCombat.coinMultiplier
          )
          enemy.damageReduction = finalCombat.damageReduction
          enemy.enableEnrage = true
          enemy.shootCooldownMax = Math.max(0.9, enemy.shootCooldownMax * finalCombat.shootCooldownScale)
          enemy.specialCooldownMax = Math.max(
            2.0,
            enemy.specialCooldownMax * finalCombat.specialCooldownScale
          )
          enemy.bossTier = isAreaFour || isAreaThree ? 5 : isAreaTwo ? 4 : 3
          enemy.bossTitle =
            isAreaFour
              ? 'CHRONOS OBLIVION — FINAL BOSS (W20)'
              : isAreaThree
              ? 'INFERNO CHAMPION — FINAL BOSS (W20)'
              : areaMeta.id === 'astral_citadel'
              ? 'ASTRAL SCOURGE — FINAL BOSS (W20)'
              : 'OMEGA OVERLORD — FINAL BOSS (W15)'

          beginAreaBossCutscene(getAreaFinalBossCutsceneTheme(areaMeta.id))
        }
      } else {
        const spawnScaling =
          forceBoss || enemy.isBoss || enemy.isMiniBoss ? scaling : regularScaling
        const bossBuff = forceBoss
          ? isDailyRun
            ? getAreaThreeBossBuff(10)
            : isAreaFour
              ? getAreaFourBossBuff(waveNumber)
              : isAreaTwo
                ? getAreaTwoBossBuff(waveNumber)
                : isAreaThree
                  ? getAreaThreeBossBuff(waveNumber)
                  : getAreaOneBossBuff(waveNumber, false)
          : null
        const dailyFx = isDailyRun ? dailySpec.effects : null
        const regularHpFactor = forceBoss || enemy.isBoss ? 1 : REGULAR_ENEMY_BASE_HP_MULTIPLIER
        enemy.maxHealth = Math.max(
          1,
          Math.round(
            enemy.maxHealth *
              regularHpFactor *
              spawnScaling.hpMultiplier *
              areaMeta.enemyHpMultiplier *
              diffMeta.enemyHpMultiplier *
              (dailyFx ? dailyFx.enemyHpMultiplier : 1) *
              (bossBuff ? bossBuff.hpMultiplier : 1)
          )
        )
        enemy.health = enemy.maxHealth
        enemy.baseSpeed *=
          spawnScaling.speedMultiplier *
          areaMeta.enemySpeedMultiplier *
          diffMeta.enemySpeedMultiplier *
          (dailyFx ? dailyFx.enemySpeedMultiplier : 1) *
          (bossBuff ? bossBuff.speedMultiplier : 1) *
          (forceBoss || enemy.isBoss ? BOSS_RUNTIME_PACE_MULTIPLIER : ENEMY_RUNTIME_PACE_MULTIPLIER)
        enemy.speed = enemy.baseSpeed
        enemy.damage = Math.max(
          1,
          Math.round(
            enemy.damage *
              spawnScaling.damageMultiplier *
              areaMeta.enemyDamageMultiplier *
              diffMeta.enemyDamageMultiplier *
              (dailyFx ? dailyFx.enemyDamageMultiplier : 1) *
              (bossBuff ? bossBuff.damageMultiplier : 1)
          )
        )
        enemy.coinValue = Math.max(
          1,
          Math.round(
            enemy.coinValue *
              areaMeta.coinBonusMultiplier *
              (dailyFx ? dailyFx.coinMultiplier : 1) *
              (bossBuff ? bossBuff.coinMultiplier : 1)
          )
        )
        enemy.powerScale =
          spawnScaling.hpMultiplier *
          areaMeta.enemyHpMultiplier *
          diffMeta.enemyHpMultiplier *
          (dailyFx ? dailyFx.enemyHpMultiplier : 1) *
          (bossBuff ? bossBuff.hpMultiplier : 1)
        enemy.damageScale =
          spawnScaling.damageMultiplier *
          areaMeta.enemyDamageMultiplier *
          diffMeta.enemyDamageMultiplier *
          (dailyFx ? dailyFx.enemyDamageMultiplier : 1) *
          (bossBuff ? bossBuff.damageMultiplier : 1)

        if (bossBuff) {
          enemy.damageReduction = bossBuff.damageReduction
          enemy.enableEnrage = bossBuff.enableEnrage
          enemy.shootCooldownMax = Math.max(0.85, enemy.shootCooldownMax * bossBuff.shootCooldownScale)
          enemy.specialCooldownMax = Math.max(2.2, enemy.specialCooldownMax * bossBuff.specialCooldownScale)
        }

        enemy.applyEliteProfile()

        if (forceBoss) {
          const tier = Math.max(1, Math.floor(waveNumber / WAVE_CONFIG.BOSS_WAVE_INTERVAL))
          enemy.bossTier = isDailyRun ? 4 : tier
          enemy.bossTitle = isDailyRun
            ? `${template.name.toUpperCase()} · DAILY MID-BOSS (W${waveNumber})`
            : isAreaFour || isAreaThree
            ? `${template.name.toUpperCase()} (W${waveNumber})`
            : isAreaTwo
            ? template.id === ASTRAL_SCOURGE_BOSS_ID
              ? `ASTRAL SCOURGE (W${waveNumber})`
              : template.id === 'boss_a2_15'
                ? `SOLAR ARCHON SERAPH (W${waveNumber})`
                : template.id === 'boss_a2_10'
                  ? `ASTRAL VORTEX COLOSSUS (W${waveNumber})`
                  : `EMERALD PRISM MONARCH (W${waveNumber})`
            : tier >= 3
              ? `APEX LEVIATHAN (W${waveNumber})`
              : tier === 2
                ? `OMEGA DREADNOUGHT (W${waveNumber})`
                : `AEGIS COMMANDER (W${waveNumber})`
        }

        if (isWave15AreaTwoBoss) {
          enemy.bossTitle = 'SOLAR ARCHON SERAPH — WAVE 15 APEX'
          beginAreaBossCutscene(getWave15CutsceneTheme('astral_citadel'))
        } else if (isWave15AreaThreeBoss) {
          enemy.bossTitle = 'SEARING JUGGERNAUT — WAVE 15 APEX'
          beginAreaBossCutscene(getWave15CutsceneTheme('molten_starforge'))
        } else if (isWave15AreaFourBoss) {
          enemy.bossTitle = 'CHRONOS WARDEN — WAVE 15 APEX'
          beginAreaBossCutscene(getWave15CutsceneTheme('chronos_singularity'))
        }
      }

      if (bossRushRunRef.current && forceBoss) {
        const rushCombat = applyBossRushCombatTuning({
          hp: enemy.maxHealth,
          phaseTwoHp: isWormBoss ? enemy.astralPhaseTwoHp : undefined,
          damage: enemy.damage,
          damageScale: enemy.damageScale
        })
        enemy.maxHealth = rushCombat.hp
        enemy.health = rushCombat.hp
        if (isWormBoss && rushCombat.phaseTwoHp !== undefined) {
          enemy.astralPhaseTwoHp = rushCombat.phaseTwoHp
        }
        enemy.damage = rushCombat.damage
        enemy.damageScale = rushCombat.damageScale
        enemy.bossRushDamageMultiplier = rushCombat.fixedAttackDamageMultiplier
      }

      enemiesRef.current.push(enemy)
      if (forceBoss && !dogBossActiveRef.current) {
        playMusicRef.current(
          enemy.isInferoChampion
            ? 'infero_champion'
            : enemy.isAstralScourge
              ? 'astral_scourge'
              : 'boss'
        )
        if (enemy.isInferoChampion) {
          playBossEncounterSoundRef.current('inferno_spawn')
        } else if (enemy.isAstralScourge) {
          playBossEncounterSoundRef.current('astral_spawn')
        } else if (enemy.isAvatarOfEmptiness) {
          playBossEncounterSoundRef.current('nameless_spawn')
        }
      }
    },
    []
  )

  const initRun = useCallback(() => {
    inferoFinaleRef.current = null
    if (inferoWhiteOverlayRef.current) inferoWhiteOverlayRef.current.style.opacity = '0'

    const canvas = canvasRef.current
    if (!canvas) return

    flushBankedCoins()

    const effectiveUserId = user?.id || 'guest_user'
    const shopState = getShopAccountState(effectiveUserId)
    itemOverclockRef.current = { ...(shopState.itemOverclock || {}) }
    itemEnchantsRef.current = { ...(shopState.itemEnchants || {}) }
    const activeRelic = shopState.equippedRelicId
      ? getShopRelicById(shopState.equippedRelicId) ?? null
      : null
    equippedRelicRef.current = activeRelic
    relicCooldownRef.current = 0
    relicEternityTimerRef.current = 0
    setEquippedRelicName(activeRelic?.name ?? '')
    setRelicCooldown(0)

    const chosenWeaponId =
      startingUpgradeId && startingUpgradeId.startsWith('wpn_')
        ? startingUpgradeId
        : shopState.equippedWeaponId
    const bonuses = computeEquippedAccessoryBonuses(
      shopState.equippedAccessoryIds,
      shopState.equippedAccessoryStars,
      chosenWeaponId,
      shopState.itemOverclock,
      shopState.itemEnchants,
      shopState.equippedRelicId,
      shopState.equippedRelicStars
    )
    equippedBonusesRef.current = bonuses

    const chosenWeaponStars =
      chosenWeaponId && shopState.equippedWeaponId === chosenWeaponId
        ? shopState.equippedWeaponStars || 0
        : chosenWeaponId
          ? shopState.gearStacks?.[chosenWeaponId]?.reduceRight((best, cnt, s) => (best >= 0 ? best : cnt > 0 ? s : -1), -1) ?? 0
          : 0
    equippedWeaponIdRef.current = chosenWeaponId || null
    equippedWeaponStarsRef.current = Math.max(0, chosenWeaponStars)
    const stackCounts: Record<string, number> = {}
    for (const [itemId, starArr] of Object.entries(shopState.gearStacks || {})) {
      const totalCopies = starArr.reduce((sum, count) => sum + (count || 0), 0)
      if (totalCopies > 0) stackCounts[itemId] = totalCopies
    }
    summonStackCountsRef.current = stackCounts
    classAbilityCooldownRef.current = 0
    setClassAbilityCooldown(0)
    const matchedSynergy =
      getActiveWeaponAccessorySynergies(chosenWeaponId, shopState.equippedAccessoryIds)[0] ?? null
    activeWeaponSynergyRef.current = matchedSynergy
    weaponSynergyCooldownRef.current = 0
    weaponSynergyRequestedRef.current = false
    setActiveWeaponSynergy(matchedSynergy)
    setWeaponSynergyCooldown(0)

    const starOverrides =
      equippedWeaponIdRef.current && equippedWeaponStarsRef.current > 0
        ? { [equippedWeaponIdRef.current]: equippedWeaponStarsRef.current }
        : undefined

    const telemetry = getLocalPlayerTelemetry(effectiveUserId)
    area2UnlockedRef.current =
      areaRef.current.id !== 'carbon_sector' || Boolean(telemetry.wave_15_cleared)
    area3UnlockedRef.current =
      areaRef.current.id === 'molten_starforge' ||
      areaRef.current.id === 'chronos_singularity' ||
      Boolean(telemetry.area_2_wave20_cleared)
    area4UnlockedRef.current =
      areaRef.current.id === 'chronos_singularity' || Boolean(telemetry.area_3_wave20_cleared)

    const allKnownUpgrades = [
      ...seedUpgrades,
      ...AREA_TWO_UPGRADES,
      ...AREA_THREE_UPGRADES,
      ...AREA_FOUR_UPGRADES,
      ...UNIVERSAL_CRIT_UPGRADES,
      ...shopWeaponsAsUpgrades(starOverrides, itemOverclockRef.current)
    ]
    const hero = ALL_HEROES.find((h) => h.id === selectedHeroId) || ALL_HEROES[0]
    const masteryProgress = getHeroMasteryProgress(effectiveUserId, hero.id)
    masteryBonusesRef.current = masteryProgress.totalBonuses
    const treeBonuses = getSkillTreeBonuses(effectiveUserId)
    skillTreeBonusesRef.current = treeBonuses
    banishedUpgradeIdsRef.current = new Set()
    rerollsRemainingRef.current = treeBonuses.rerollCharges
    banishesRemainingRef.current = treeBonuses.banishCharges
    setRerollsRemaining(treeBonuses.rerollCharges)
    setBanishesRemaining(treeBonuses.banishCharges)
    heroUpgradeLevelRef.current = getHeroUpgradeLevel(effectiveUserId, hero.id)

    const startingUpgradeIds = resolveStartingUpgradeIds({
      heroStartingUpgradeId: hero.starting_upgrade_id,
      loadoutUpgradeId: startingUpgradeId,
      equippedWeaponId: shopState.equippedWeaponId
    })
    startingWeaponIdsRef.current = new Set(
      startingUpgradeIds.filter((id) => isVisiblePlayerWeaponId(id))
    )
    const initialUpgrades: UpgradesRow[] = startingUpgradeIds
      .map((id) => allKnownUpgrades.find((u) => u.id === id))
      .filter((u): u is UpgradesRow => Boolean(u))
    if (initialUpgrades.length === 0) {
      initialUpgrades.push(seedUpgrades[0])
    }

    const newPlayer = new Player({
      x: ARENA_SIZE / 2 - 20,
      y: ARENA_SIZE / 2 - 20,
      hero
    })
    baseHeroSpeedRef.current = newPlayer.speed
    const forgeheartStartingLevel = startingUpgradeIds.includes('upg_a3_04') ? 1 : 0
    const totalBonusHp =
      bonuses.bonusHp +
      masteryBonusesRef.current.bonusHp +
      treeBonuses.bonusHp +
      forgeheartStartingLevel * 12
    if (totalBonusHp > 0) {
      newPlayer.maxHealth += totalBonusHp
      newPlayer.health = newPlayer.maxHealth
    }
    basePlayerMaxHealthRef.current = newPlayer.maxHealth
    if (isDevUserRef.current && devSettingsRef.current.healthMultiplier > 1) {
      newPlayer.maxHealth = Math.round(
        basePlayerMaxHealthRef.current * devSettingsRef.current.healthMultiplier
      )
      newPlayer.health = newPlayer.maxHealth
    }
    newPlayer.speed *=
      bonuses.speedMultiplier +
      masteryBonusesRef.current.speedMultiplier +
      treeBonuses.speedMultiplierBonus

    if (activeRelic) {
      newPlayer.setEquippedRelic({
        id: activeRelic.id,
        accentColor: activeRelic.accentColor,
        rarity: activeRelic.rarity,
        stars: shopState.equippedRelicStars || 0
      })
    } else {
      newPlayer.setEquippedRelic(null)
    }

    const rect = containerRef.current?.getBoundingClientRect()
    canvas.width = Math.max(320, Math.floor(rect?.width || window.innerWidth))
    canvas.height = Math.max(480, Math.floor(rect?.height || window.innerHeight - 116))

    const cam = new Camera({
      width: canvas.width,
      height: canvas.height,
      zoom: 1,
      lerpFactor: 0.14
    })
    cam.x = newPlayer.x - canvas.width / 2
    cam.y = newPlayer.y - canvas.height / 2

    if (!inputRef.current) {
      inputRef.current = new InputManager()
    } else {
      inputRef.current.reset()
    }

    playerRef.current = newPlayer
    cameraRef.current = cam
    enemiesRef.current = []
    playerProjectilesRef.current = []
    coinsRef.current = []
    summonsRef.current = []
    chronoClonesRef.current = []
    chronoCloneSpawnTimerRef.current =
      getChronoCloneConfig(heroUpgradeLevelRef.current).spawnInterval -
      HERO_ABILITY_CONSTANTS.CHRONO_CLONE_FIRST_SPAWN_DELAY
    chronoCloneNextIdRef.current = 1
    dashCooldownRef.current = 0
    dashTimerRef.current = 0
    dashDirRef.current = { x: 1, y: 0 }
    lastMoveDirRef.current = { x: 1, y: 0 }
    dashAfterimagesRef.current = []
    dashHitEnemiesRef.current.clear()
    activeBeamsRef.current = []
    voidVorticesRef.current = []
    burnZonesRef.current = []
    solarFlailsRef.current = []
    tornadoesRef.current = []
    meteorsRef.current = []
    tempestSpheresRef.current = []
    prismBladeHitCooldownsRef.current.clear()
    aegisVolleyCountRef.current = 0
    playerTrailRef.current = [newPlayer.getCenter()]
    explosionsRef.current = []
    attackEffectsRef.current = []
    floatingTextsRef.current = []
    cryoDotTimerRef.current = 0

    const clonedStartUpgrades: UpgradesRow[] = initialUpgrades.map((upg) => {
      const stats = getUpgradeLevelStats(upg.damage, upg.cooldown_s, 1)
      return {
        ...upg,
        damage: stats.damage,
        cooldown_s: stats.cooldown_s
      }
    })
    activeUpgradesRef.current = clonedStartUpgrades
    upgradeLevelsRef.current = {}
    upgradeCooldownsRef.current = {}
    clonedStartUpgrades.forEach((upg, idx) => {
      upgradeLevelsRef.current[upg.id] = 1
      upgradeCooldownsRef.current[upg.id] = 0.08 + idx * 0.04
      syncSummonsForUpgrade(upg, newPlayer, 1)
    })
    syncPlayerMountedWeapons(newPlayer)

    dailyChallengeSpecRef.current = getDailyChallengeSpec()
    dailyChallengeRunRef.current = mode === 'daily_challenge'
    bossRushRunRef.current = mode === 'boss_rush'
    bossPracticeRunRef.current =
      !bossRushRunRef.current &&
      !dailyChallengeRunRef.current &&
      Number.isFinite(practiceWave) &&
      (practiceWave ?? 0) > 0
    newPlayer.healingMultiplier = dailyChallengeRunRef.current
      ? dailyChallengeSpecRef.current.effects.healingMultiplier
      : 1
    setDailySummaryState(null)
    bossRushStageRef.current = 1
    setBossRushStage(1)
    setBossRushBreakOptions([])
    setBossRushIntermissionInfo(null)
    activeEvolutionIdsRef.current = new Set()
    claimedEvolutionIdsRef.current = new Set()
    notifiedReadyEvolutionIdsRef.current = new Set()
    setActiveEvolutionNames([])
    reaperSiphonCooldownRef.current = 0
    cryoSentinelPulseTimerRef.current = 0
    pyroTrailTimerRef.current = 0
    overclockArcTimerRef.current = 0
    packAlphaTimerRef.current = 0
    lastRamSlamAtRef.current = 0
    packSlamCountRef.current = 0
    bladeBallisticCooldownRef.current = 0
    deathBurstGuardRef.current = false
    if (bossRushRunRef.current) {
      const stageOneArea = getAreaById(getBossRushStage(1)?.areaId || 'carbon_sector')
      areaRef.current = stageOneArea
      setBossRushStageAreaName(stageOneArea.name)
    } else if (dailyChallengeRunRef.current) {
      const dailyArena = buildDailyChallengeArena(dailyChallengeSpecRef.current)
      areaRef.current = dailyArena
      setBossRushStageAreaName(dailyArena.name)
    } else {
      areaRef.current = getAreaById(areaId)
      setBossRushStageAreaName(areaRef.current.name)
    }
    waveRef.current = 1
    waveElapsedRef.current = 0
    breatherElapsedRef.current = 0
    isBreatherRef.current = false
    endlessModeRef.current = false
    endlessModifiersRef.current = []
    endlessHazardTimerRef.current = 0
    endlessHazardRef.current = null
    clearedWave15BossRef.current = false
    setIsEndlessMode(false)
    setSelectedEndlessModifiers([])
    setActiveEndlessModifiers([])
    spawnAccumulatorRef.current = 0
    rangedSpawnedInWaveRef.current = 0
    bossSpawnedWaveRef.current = 0
    bossArenaRef.current = null
    finalBossSpawnedRef.current = false
    announcedHalfTelegraphIdsRef.current.clear()
    bossEncounterSoundedRef.current.clear()
    exoTelegraphSoundedRef.current.clear()
    exoAresCircleAudioActiveRef.current.clear()
    exoSpawnBannerRef.current = null
    dogCutsceneRef.current = null
    dogPostDropRef.current = null
    dogCutsceneParticlesRef.current = []
    dogGroundCracksRef.current = []
    malakorCrashStateRef.current = null
    dogBossActiveRef.current = false
    exoEncounterRef.current = null
    setDogCutsceneUi(null)
    setIsVictory(false)

    timeSurvivedRef.current = 0
    coinsCollectedRef.current = 0
    coinsBankedRef.current = 0
    bonusCoinCarryRef.current = 0
    hpRegenCarryRef.current = 0
    enemiesDefeatedRef.current = 0
    bossesDefeatedRef.current = 0
    totalDamageDealtRef.current = 0
    totalDamageTakenRef.current = 0
    damageBlockedRef.current = 0
    totalHitsRef.current = 0
    criticalHitsRef.current = 0
    highestHitRef.current = 0
    xpRef.current = 0
    levelRef.current = 1
    pendingLevelUpsRef.current = 0
    hudSyncTimerRef.current = 0

    waveTookDamageRef.current = false
    currentDamageFreeStreakRef.current = 0
    longestDamageFreeStreakRef.current = 0
    hasSubmittedRunRef.current = false

    const abilitySpec = getHeroAbility(hero.id)
    setHeroName(loadoutName ? `${hero.name} (${loadoutName})` : hero.name)
    setHeroAbilityTag(abilitySpec.shortTag)
    setHasSpaceDash(hero.id === 'hero_05')
    setDashCooldown(0)
    setHealth(newPlayer.health)
    setMaxHealth(newPlayer.maxHealth)
    setWave(1)
    setWaveTimeRemaining(WAVE_CONFIG.WAVE_DURATION_SECONDS)
    setIsBreather(false)
    setScore(0)
    setCoins(0)
    setXP(0)
    setLevel(1)
    setEnemiesDefeated(0)
    setTimeSurvived(0)
    setActiveUpgradeNames(clonedStartUpgrades.map((u) => `${u.name} Lv.1`))
    setShieldActive(
      clonedStartUpgrades.some((u) => u.id === 'upg_11' || u.id === 'upg_15')
    )
    setActiveBossHud(null)

    const warpToWaveInternal = (targetWave: number) => {
      const safeWave = Math.max(1, Math.floor(targetWave))
      const areaMaxWave = dailyChallengeRunRef.current
        ? DAILY_CHALLENGE_MAX_WAVE
        : getAreaMaxWave(areaRef.current.id)
      const isFinalWave = safeWave === areaMaxWave
      const isEndless = safeWave > areaMaxWave
      const locksBossArena =
        isFinalWave &&
        areaRef.current.id !== 'astral_citadel' &&
        areaRef.current.id !== 'chronos_singularity'

      enemiesRef.current = []
      playerProjectilesRef.current = []
      waveRef.current = safeWave
      waveElapsedRef.current = 0
      breatherElapsedRef.current = 0
      isBreatherRef.current = false
      endlessModeRef.current = isEndless
      setIsEndlessMode(isEndless)
      rangedSpawnedInWaveRef.current = 0
      spawnAccumulatorRef.current = 0
      waveTookDamageRef.current = false
      setWave(safeWave)
      setIsBreather(false)
      setWaveTimeRemaining(WAVE_CONFIG.WAVE_DURATION_SECONDS)
      setDevRunStatus({ isInRun: true, currentWave: safeWave, areaId: areaRef.current.id })

      if (isFinalWave) {
        if (locksBossArena) {
          const aw = canvas.width
          const ah = canvas.height
          const pcNow = newPlayer.getCenter()
          const left = Math.max(24, Math.min(ARENA_SIZE - aw - 24, pcNow.x - aw / 2))
          const top = Math.max(24, Math.min(ARENA_SIZE - ah - 24, pcNow.y - ah / 2))
          bossArenaRef.current = { left, top, width: aw, height: ah }
          const bossAnchorX = left + aw / 2
          const bossAnchorY = top + Math.max(210, Math.round(ah * 0.27))
          if (Math.hypot(pcNow.x - bossAnchorX, pcNow.y - bossAnchorY) < 130) {
            newPlayer.y = Math.min(top + ah - newPlayer.height - 40, bossAnchorY + 185)
          }
        } else {
          bossArenaRef.current = null
        }
        finalBossSpawnedRef.current = true
        bossSpawnedWaveRef.current = areaMaxWave
        spawnEnemyForWave(areaMaxWave, true)
      } else {
        bossArenaRef.current = null
        finalBossSpawnedRef.current = false
        bossSpawnedWaveRef.current = safeWave % WAVE_CONFIG.BOSS_WAVE_INTERVAL === 0 ? safeWave : 0
        const burst = getWaveSpawnConfig(safeWave, timeSurvivedRef.current).waveBurst
        for (let i = 0; i < burst; i++) {
          spawnEnemyForWave(safeWave, false, false)
        }
        if (safeWave % WAVE_CONFIG.BOSS_WAVE_INTERVAL === 0) {
          spawnEnemyForWave(safeWave, true)
        }
      }
    }

    // Initial wave swarm (supports Dev startingWaveOverride, Boss Practice, or Boss Rush)
    const stageOneSpec = getBossRushStage(1)
    const startWave = bossRushRunRef.current
      ? stageOneSpec?.wave ?? 15
      : bossPracticeRunRef.current
        ? Math.min(getAreaMaxWave(areaRef.current.id), Math.max(1, Math.floor(practiceWave!)))
        : isDevUserRef.current && devSettingsRef.current.startingWaveOverride > 1
          ? devSettingsRef.current.startingWaveOverride
          : 1
    if (bossRushRunRef.current || bossPracticeRunRef.current) {
      const areaMaxWave = getAreaMaxWave(areaRef.current.id)
      const isRoamingFinalBoss =
        (areaRef.current.id === 'astral_citadel' ||
          areaRef.current.id === 'chronos_singularity') &&
        startWave === areaMaxWave
      const shouldLockBossArena =
        !isRoamingFinalBoss &&
        (startWave === areaMaxWave ||
          ((areaRef.current.id === 'astral_citadel' ||
            areaRef.current.id === 'molten_starforge' ||
            areaRef.current.id === 'chronos_singularity') &&
            startWave === 15))
      if (shouldLockBossArena) {
        const width = canvas.width
        const height = canvas.height
        const center = newPlayer.getCenter()
        const left = Math.max(24, Math.min(ARENA_SIZE - width - 24, center.x - width / 2))
        const top = Math.max(24, Math.min(ARENA_SIZE - height - 24, center.y - height / 2))
        bossArenaRef.current = { left, top, width, height }
        const bossAnchorX = left + width / 2
        const bossAnchorY = top + Math.max(210, Math.round(height * 0.27))
        if (Math.hypot(center.x - bossAnchorX, center.y - bossAnchorY) < 130) {
          newPlayer.y = Math.min(top + height - newPlayer.height - 40, bossAnchorY + 185)
        }
      }
      waveRef.current = startWave
      setWave(startWave)
      waveElapsedRef.current = 0
      spawnAccumulatorRef.current = 0
      bossSpawnedWaveRef.current = startWave
      finalBossSpawnedRef.current = startWave === areaMaxWave
      setDevRunStatus({ isInRun: true, currentWave: startWave, areaId: areaRef.current.id })
      spawnEnemyForWave(startWave, true)
    } else if (startWave > 1) {
      warpToWaveInternal(startWave)
    } else {
      const initialBurst = getWaveSpawnConfig(1, 0).waveBurst
      for (let i = 0; i < initialBurst; i++) {
        spawnEnemyForWave(1, false, false)
      }
      setDevRunStatus({ isInRun: true, currentWave: 1, areaId: areaRef.current.id })
    }

    const areaMaxWave = dailyChallengeRunRef.current
      ? DAILY_CHALLENGE_MAX_WAVE
      : getAreaMaxWave(areaRef.current.id)
    const isStartBossWave =
      startWave === areaMaxWave || startWave % WAVE_CONFIG.BOSS_WAVE_INTERVAL === 0
    if (!isStartBossWave) {
      playMusicRef.current('gameplay')
    }

    setEngineState('playing')
    playSoundRef.current('wave')
  }, [
    areaId,
    flushBankedCoins,
    loadoutName,
    mode,
    practiceWave,
    selectedHeroId,
    setEngineState,
    spawnEnemyForWave,
    startingUpgradeId,
    syncPlayerMountedWeapons,
    syncSummonsForUpgrade,
    user?.id
  ])

  // Flush any earned battle coins and clear live Dev run state when leaving the arena
  useEffect(() => {
    return () => {
      flushBankedCoins()
      stopMusicRef.current()
      setDevRunStatus({ isInRun: false })
    }
  }, [flushBankedCoins])

  // Subscribe to authorized Dev Panel live actions (Coins, Health, Wave Skips)
  useEffect(() => {
    return subscribeDevActions((action) => {
      if (!isDevUserRef.current && !action.verifiedRemote) return
      const player = playerRef.current

      if (action.type === 'grant_coins') {
        coinsCollectedRef.current += action.amount
        coinsBankedRef.current += action.amount
        setCoins(coinsCollectedRef.current)
        return
      }

      if (!player) return

      if (action.type === 'heal_full') {
        player.heal(player.maxHealth)
        setHealth(player.health)
      } else if (action.type === 'set_health') {
        const targetHp = Math.max(1, Math.round(action.amount))
        player.maxHealth = Math.max(player.maxHealth, targetHp)
        player.health = targetHp
        setMaxHealth(player.maxHealth)
        setHealth(player.health)
      } else if (action.type === 'add_max_health') {
        const bonus = Math.max(1, Math.round(action.amount))
        basePlayerMaxHealthRef.current += bonus
        player.maxHealth += bonus
        player.heal(bonus)
        setMaxHealth(player.maxHealth)
        setHealth(player.health)
      } else if (action.type === 'apply_health_multiplier') {
        const nextMax = Math.max(1, Math.round(basePlayerMaxHealthRef.current * action.multiplier))
        const ratio = player.maxHealth > 0 ? player.health / player.maxHealth : 1
        player.maxHealth = nextMax
        player.health = Math.max(1, Math.min(nextMax, Math.round(nextMax * ratio)))
        setMaxHealth(player.maxHealth)
        setHealth(player.health)
      } else if (action.type === 'skip_wave') {
        inferoFinaleRef.current = null
        if (inferoWhiteOverlayRef.current) inferoWhiteOverlayRef.current.style.opacity = '0'
        const canvas = canvasRef.current
        const targetWave =
          action.mode === 'delta'
            ? Math.max(1, waveRef.current + Math.round(action.value))
            : Math.max(1, Math.round(action.value))
        const areaMaxWave = getAreaMaxWave(areaRef.current.id)
        const isFinalWave = targetWave === areaMaxWave
        const isEndless = targetWave > areaMaxWave
        const locksBossArena =
          isFinalWave &&
          areaRef.current.id !== 'astral_citadel' &&
          areaRef.current.id !== 'chronos_singularity'

        enemiesRef.current = []
        exoEncounterRef.current = null
        dogBossActiveRef.current = false
        playerProjectilesRef.current = []
        dogCutsceneRef.current = null
        dogPostDropRef.current = null
        dogCutsceneParticlesRef.current = []
        dogGroundCracksRef.current = []
        setDogCutsceneUi(null)
        waveRef.current = targetWave
        waveElapsedRef.current = 0
        breatherElapsedRef.current = 0
        isBreatherRef.current = false
        endlessModeRef.current = isEndless
        setIsEndlessMode(isEndless)
        rangedSpawnedInWaveRef.current = 0
        spawnAccumulatorRef.current = 0
        waveTookDamageRef.current = false
        setWave(targetWave)
        setIsBreather(false)
        setWaveTimeRemaining(WAVE_CONFIG.WAVE_DURATION_SECONDS)
        setDevRunStatus({ isInRun: true, currentWave: targetWave, areaId: areaRef.current.id })

        if (isFinalWave) {
          if (locksBossArena && canvas) {
            const aw = canvas.width
            const ah = canvas.height
            const pcNow = player.getCenter()
            const left = Math.max(24, Math.min(ARENA_SIZE - aw - 24, pcNow.x - aw / 2))
            const top = Math.max(24, Math.min(ARENA_SIZE - ah - 24, pcNow.y - ah / 2))
            bossArenaRef.current = { left, top, width: aw, height: ah }
            const bossAnchorX = left + aw / 2
            const bossAnchorY = top + Math.max(210, Math.round(ah * 0.27))
            if (Math.hypot(pcNow.x - bossAnchorX, pcNow.y - bossAnchorY) < 130) {
              player.y = Math.min(top + ah - player.height - 40, bossAnchorY + 185)
            }
          } else {
            bossArenaRef.current = null
          }
          finalBossSpawnedRef.current = true
          bossSpawnedWaveRef.current = areaMaxWave
          spawnEnemyForWave(areaMaxWave, true)
        } else {
          bossArenaRef.current = null
          finalBossSpawnedRef.current = false
          dogBossActiveRef.current = false
          bossSpawnedWaveRef.current = targetWave % WAVE_CONFIG.BOSS_WAVE_INTERVAL === 0 ? targetWave : 0
          const burst = getWaveSpawnConfig(targetWave, timeSurvivedRef.current).waveBurst
          for (let i = 0; i < burst; i++) {
            spawnEnemyForWave(targetWave, false, false)
          }
          if (targetWave % WAVE_CONFIG.BOSS_WAVE_INTERVAL === 0) {
            spawnEnemyForWave(targetWave, true)
          } else {
            playMusicRef.current('gameplay')
          }
        }
        playSoundRef.current('wave')
      } else if (action.type === 'spawn_enemy') {
        const spawnOpt = getDevSpawnableEnemyById(action.enemyId)
        if (!spawnOpt) return

        const pc = player.getCenter()
        const areaMeta = areaRef.current
        const diffMeta = difficultyRef.current
          const scaling = getEnemyScaling(waveRef.current, timeSurvivedRef.current)
          const regularScaling = getRegularEnemyScaling(waveRef.current, timeSurvivedRef.current)

        if (spawnOpt.id === EXO_MECHS_ENCOUNTER_ID) {
          const canvas = canvasRef.current
          if (!canvas) return
          const width = Math.min(ARENA_SIZE - 48, canvas.width)
          const height = Math.min(ARENA_SIZE - 48, canvas.height)
          const bounds = {
            left: Math.max(24, Math.min(ARENA_SIZE - width - 24, pc.x - width / 2)),
            top: Math.max(24, Math.min(ARENA_SIZE - height - 24, pc.y - height / 2)),
            width, height
          }
          const encounter = new ExoMechEncounter(
            player, bounds, diffMeta.enemyHpMultiplier, diffMeta.enemyDamageMultiplier, diffMeta.id
          )
          exoTelegraphSoundedRef.current.clear()
          exoAresCircleAudioActiveRef.current.clear()
          exoSpawnBannerRef.current = null
          exoEncounterRef.current = encounter
          enemiesRef.current = encounter.enemies.slice()
          bossArenaRef.current = bounds
          player.x = bounds.left + width / 2 - player.width / 2
          player.y = bounds.top + height * 0.65 - player.height / 2
          player.isInvulnerable = true
          player.invulnerabilityTimer = 3
          playerProjectilesRef.current = []
          dogCutsceneRef.current = null
          dogPostDropRef.current = null
          dogCutsceneParticlesRef.current = []
          dogGroundCracksRef.current = []
          setDogCutsceneUi(null)
          inferoFinaleRef.current = null
          if (inferoWhiteOverlayRef.current) inferoWhiteOverlayRef.current.style.opacity = '0'
          spawnAccumulatorRef.current = 0
          dogBossActiveRef.current = true
          finalBossSpawnedRef.current = false
          isBreatherRef.current = false
          breatherElapsedRef.current = 0
          setIsBreather(false)
          playMusicRef.current('boss')
          playSoundRef.current('wave')
          return
        }

        if (spawnOpt.id === AVATAR_OF_EMPTINESS_ID) {
          exoEncounterRef.current = null
          const cutsceneDur = 6.4
          const portalX = Math.max(170, Math.min(ARENA_SIZE - 170, pc.x))
          const portalY = Math.max(150, Math.min(ARENA_SIZE - 190, pc.y - 245))
          const boss = new Enemy({
            x: portalX - 75,
            y: portalY - 86,
            enemyData: AVATAR_OF_EMPTINESS_TEMPLATE,
            target: player,
            isBoss: true,
            arenaBounds: { left: 0, top: 0, width: ARENA_SIZE, height: ARENA_SIZE }
          })
          boss.maxHealth = Math.max(
            100000,
            Math.round(10_000_000 * diffMeta.enemyHpMultiplier)
          )
          boss.health = boss.maxHealth
          boss.damage = Math.max(24, Math.round(44 * diffMeta.enemyDamageMultiplier))
          boss.damageScale = 1
          boss.powerScale = 1
          boss.coinValue = 0
          boss.isSpawning = true
          boss.spawnTime = 0
          boss.spawnDelay = cutsceneDur
          boss.cutsceneDelayTimer = cutsceneDur

          enemiesRef.current = [boss]
          bossArenaRef.current = null
          spawnAccumulatorRef.current = 0
          player.isInvulnerable = true
          player.invulnerabilityTimer = cutsceneDur + 0.5
          playerProjectilesRef.current = []
          dogCutsceneRef.current = {
            active: true,
            kind: 'avatar_of_emptiness',
            theme: AVATAR_OF_EMPTINESS_CUTSCENE_THEME,
            elapsed: 0,
            wallElapsed: 0,
            duration: cutsceneDur,
            line2Delay: 3.2,
            portalX,
            portalY,
            triggeredPhase2Sound: false,
            lastOpacityStep: 100,
            particleAccumulator: 0,
            pulseStep: 0
          }
          dogPostDropRef.current = null
          dogCutsceneParticlesRef.current = []
          dogGroundCracksRef.current = createDogGroundCracks(
            portalX,
            portalY,
            12,
            280,
            cutsceneDur + 1.8,
            AVATAR_OF_EMPTINESS_CUTSCENE_THEME.palette
          )
          pushDogDestructiveBurst(dogCutsceneParticlesRef.current, portalX, portalY, {
            shards: 44,
            sparks: 36,
            bolts: 12,
            speedScale: 1.1,
            palette: AVATAR_OF_EMPTINESS_CUTSCENE_THEME.palette,
            shockwaves: [
              {
                maxRadius: 340,
                color: AVATAR_OF_EMPTINESS_CUTSCENE_THEME.secondaryColor,
                lineWidth: 5,
                duration: 0.9
              }
            ]
          })
          dogBossActiveRef.current = true
          finalBossSpawnedRef.current = false
          isBreatherRef.current = false
          breatherElapsedRef.current = 0
          setIsBreather(false)
          setDogCutsceneUi({
            active: true,
            showSecondLine: false,
            opacity: 1,
            theme: AVATAR_OF_EMPTINESS_CUTSCENE_THEME
          })
          playMusicRef.current('boss')
          playSoundRef.current('wave')
          return
        }

        if (spawnOpt.id === TWIN_HAND_BOSS_ID) {
          exoEncounterRef.current = null
          const clampCoord = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
          const coreSize = TWIN_HAND_BOSS_STATS.coreSize
          const handSize = TWIN_HAND_BOSS_STATS.handSize
          const coreX = clampCoord(pc.x - coreSize / 2, 180, ARENA_SIZE - coreSize - 180)
          const coreY = clampCoord(
            pc.y - TWIN_HAND_BOSS_STATS.sealedCoreFloatOffsetY - coreSize / 2,
            120,
            ARENA_SIZE - coreSize - 220
          )
          const handCenterY = pc.y + 45
          const leftX = clampCoord(
            pc.x - TWIN_HAND_BOSS_STATS.handFlankSpread - handSize / 2,
            96,
            ARENA_SIZE - handSize - 96
          )
          const leftY = clampCoord(handCenterY - handSize / 2, 110, ARENA_SIZE - handSize - 110)
          const rightX = clampCoord(
            pc.x + TWIN_HAND_BOSS_STATS.handFlankSpread - handSize / 2,
            96,
            ARENA_SIZE - handSize - 96
          )
          const rightY = clampCoord(handCenterY - handSize / 2, 110, ARENA_SIZE - handSize - 110)

          const core = new Enemy({
            x: coreX,
            y: coreY,
            enemyData: TWIN_HAND_BOSS_TEMPLATE,
            target: player,
            isBoss: true,
            arenaBounds: { left: 0, top: 0, width: ARENA_SIZE, height: ARENA_SIZE }
          })
          const leftHand = new Enemy({
            x: leftX,
            y: leftY,
            enemyData: TWIN_HAND_LEFT_TEMPLATE,
            target: player,
            isBoss: true,
            arenaBounds: { left: 0, top: 0, width: ARENA_SIZE, height: ARENA_SIZE }
          })
          const rightHand = new Enemy({
            x: rightX,
            y: rightY,
            enemyData: TWIN_HAND_RIGHT_TEMPLATE,
            target: player,
            isBoss: true,
            arenaBounds: { left: 0, top: 0, width: ARENA_SIZE, height: ARENA_SIZE }
          })

          core.maxHealth = Math.max(
            50000,
            Math.round(TWIN_HAND_BOSS_STATS.coreBaseHp * diffMeta.enemyHpMultiplier)
          )
          core.health = core.maxHealth
          core.damage = Math.max(
            80,
            Math.round(TWIN_HAND_BOSS_STATS.coreBaseDamage * diffMeta.enemyDamageMultiplier)
          )
          core.coinValue = 0

          for (const hand of [leftHand, rightHand]) {
            hand.maxHealth = Math.max(
              15000,
              Math.round(TWIN_HAND_BOSS_STATS.handBaseHp * diffMeta.enemyHpMultiplier)
            )
            hand.health = hand.maxHealth
            hand.damage = Math.max(
              60,
              Math.round(TWIN_HAND_BOSS_STATS.handBaseDamage * diffMeta.enemyDamageMultiplier)
            )
            hand.coinValue = 0
          }

          linkTwinHandEncounter(core, leftHand, rightHand)
          if (core.twinHandBoss) {
            core.twinHandBoss.spawnEntrance = { elapsed: 0, duration: 3.2 }
          }
          enemiesRef.current = [core, leftHand, rightHand]
          bossArenaRef.current = null
          spawnAccumulatorRef.current = 0
          playerProjectilesRef.current = []
          dogCutsceneRef.current = null
          dogPostDropRef.current = null
          dogCutsceneParticlesRef.current = []
          dogGroundCracksRef.current = []
          malakorCrashStateRef.current = null
          setDogCutsceneUi(null)
          inferoFinaleRef.current = null
          if (inferoWhiteOverlayRef.current) inferoWhiteOverlayRef.current.style.opacity = '0'
          dogBossActiveRef.current = true
          finalBossSpawnedRef.current = false
          isBreatherRef.current = false
          breatherElapsedRef.current = 0
          setIsBreather(false)
          toast.warning('ARCHON MALAKOR AWAKENS — DESTROY BOTH HANDS TO BREAK THE SEAL!')
          playMusicRef.current('boss')
          playSoundRef.current('boss_warning')
          return
        }

        if (spawnOpt.id === SECRET_DEVOURER_OF_GODS_ID) {
          exoEncounterRef.current = null
          const portalX = Math.max(140, Math.min(ARENA_SIZE - 140, pc.x))
          const portalY = Math.max(120, Math.min(ARENA_SIZE - 160, pc.y - 235))
          const boss = new Enemy({
            x: portalX - 38,
            y: portalY - 38,
            enemyData: SECRET_DEVOURER_OF_GODS_TEMPLATE,
            target: player,
            isBoss: true
          })
          boss.maxHealth = Math.max(
            100000,
            Math.round(boss.maxHealth * diffMeta.enemyHpMultiplier)
          )
          boss.health = boss.maxHealth
          boss.damage = Math.max(24, Math.round(46 * diffMeta.enemyDamageMultiplier))
          boss.powerScale = Math.max(2.0, boss.maxHealth / 400000)
          boss.damageScale = Math.max(1.2, diffMeta.enemyDamageMultiplier * 1.4)
          boss.coinValue = Math.round(
            SECRET_DEVOURER_OF_GODS_TEMPLATE.coin_value * areaMeta.coinBonusMultiplier
          )
          const cutsceneDur = DEVOURER_CUTSCENE_DURATION_SECONDS
          boss.isSpawning = true
          boss.spawnTime = 0
          boss.spawnDelay = cutsceneDur
          boss.cutsceneDelayTimer = cutsceneDur

          // Clear all currently alive enemies and pause arena/wave spawns while Devourer of Gods reigns
          enemiesRef.current = [boss]
          bossArenaRef.current = null
          spawnAccumulatorRef.current = 0
          if (isBreatherRef.current) {
            isBreatherRef.current = false
            breatherElapsedRef.current = 0
            setIsBreather(false)
          }

          player.isInvulnerable = true
          player.invulnerabilityTimer = cutsceneDur + 0.5
          dogCutsceneRef.current = {
            active: true,
            kind: 'dog',
            theme: DEVOURER_CUTSCENE_THEME,
            elapsed: 0,
            wallElapsed: 0,
            duration: cutsceneDur,
            line2Delay: 3.4,
            portalX,
            portalY,
            triggeredPhase2Sound: false,
            lastOpacityStep: 100,
            particleAccumulator: 0,
            pulseStep: 0
          }
          dogPostDropRef.current = null
          dogCutsceneParticlesRef.current = []
          dogGroundCracksRef.current = createDogGroundCracks(
            portalX,
            portalY,
            8,
            230,
            cutsceneDur + 1.8,
            [DEVOURER_CUTSCENE_THEME.primaryColor, DEVOURER_CUTSCENE_THEME.secondaryColor]
          )
          pushDogDestructiveBurst(dogCutsceneParticlesRef.current, portalX, portalY, {
            shards: 28,
            sparks: 24,
            bolts: 6,
            speedScale: 0.95,
            palette: DEVOURER_CUTSCENE_THEME.palette,
            shockwaves: [
              {
                maxRadius: 230,
                color: DEVOURER_CUTSCENE_THEME.secondaryColor,
                lineWidth: 4.5,
                duration: 0.65
              }
            ]
          })
          dogBossActiveRef.current = true
          setDogCutsceneUi({
            active: true,
            showSecondLine: false,
            opacity: 1,
            theme: DEVOURER_CUTSCENE_THEME
          })
          playMusicRef.current('universal_collapse')
          return
        }

        const count = spawnOpt.isBoss
          ? 1
          : Math.max(1, Math.min(25, Math.round(action.count ?? 1)))
        for (let k = 0; k < count; k++) {
          const angle = (k / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.45
          const dist = spawnOpt.isBoss ? 380 : 290 + Math.random() * 150
          const sx = Math.max(40, Math.min(ARENA_SIZE - 80, pc.x + Math.cos(angle) * dist))
          const sy = Math.max(40, Math.min(ARENA_SIZE - 80, pc.y + Math.sin(angle) * dist))
          const spawned = new Enemy({
            x: sx,
            y: sy,
            enemyData: spawnOpt.template,
            target: player,
            isBoss: spawnOpt.isBoss
          })

          const isDevAstralScourge = spawnOpt.id === ASTRAL_SCOURGE_BOSS_ID
          const bossBuff = spawnOpt.isBoss
            ? spawnOpt.id === 'ene_04'
              ? getAreaOneBossBuff(waveRef.current, false)
              : isDevAstralScourge
                ? getAreaFinalBossCombatProfile('astral_citadel')
                : spawnOpt.id.startsWith('boss_a4_')
                  ? getAreaFourBossBuff(waveRef.current)
                  : spawnOpt.id.startsWith('boss_a3_')
                    ? getAreaThreeBossBuff(waveRef.current)
                    : spawnOpt.id.startsWith('boss_a2_')
                      ? getAreaTwoBossBuff(waveRef.current)
                      : null
            : null

          if (isDevAstralScourge) {
            const finalHp = Math.round(
              getAreaFinalBossHp('astral_citadel') *
                (bossBuff ? bossBuff.hpMultiplier : 1) *
                diffMeta.enemyHpMultiplier
            )
            spawned.maxHealth = finalHp
            spawned.health = finalHp
            spawned.damage = ASTRAL_SCOURGE_CONTACT_DAMAGE
            spawned.coinValue = Math.round(
              450 * areaMeta.coinBonusMultiplier * (bossBuff ? bossBuff.coinMultiplier : 1)
            )
            spawned.powerScale = finalHp / 2300
            spawned.damageScale =
              Math.min(2.4, scaling.damageMultiplier * 0.6) *
              areaMeta.enemyDamageMultiplier *
              diffMeta.enemyDamageMultiplier *
              (bossBuff ? bossBuff.damageMultiplier : 1)
            spawned.spawnDelay = 0.5
            spawned.cutsceneDelayTimer = 0
          } else {
            const spawnScaling =
              spawned.isBoss || spawned.isMiniBoss ? scaling : regularScaling
            const devRegularHpFactor = spawned.isBoss ? 1 : REGULAR_ENEMY_BASE_HP_MULTIPLIER
            spawned.maxHealth = Math.max(
              1,
              Math.round(
                spawned.maxHealth *
                  devRegularHpFactor *
                  spawnScaling.hpMultiplier *
                  areaMeta.enemyHpMultiplier *
                  diffMeta.enemyHpMultiplier *
                  (bossBuff ? bossBuff.hpMultiplier : 1)
              )
            )
            spawned.health = spawned.maxHealth
            spawned.baseSpeed *=
              spawnScaling.speedMultiplier *
              areaMeta.enemySpeedMultiplier *
              diffMeta.enemySpeedMultiplier *
              (bossBuff && 'speedMultiplier' in bossBuff ? bossBuff.speedMultiplier : 1) *
              (spawned.isBoss ? BOSS_RUNTIME_PACE_MULTIPLIER : ENEMY_RUNTIME_PACE_MULTIPLIER)
            spawned.speed = spawned.baseSpeed
            spawned.damage = Math.max(
              1,
              Math.round(
                spawned.damage *
                  spawnScaling.damageMultiplier *
                  areaMeta.enemyDamageMultiplier *
                  diffMeta.enemyDamageMultiplier *
                  (bossBuff ? bossBuff.damageMultiplier : 1)
              )
            )
            spawned.coinValue = Math.max(
              1,
              Math.round(
                spawned.coinValue *
                  areaMeta.coinBonusMultiplier *
                  (bossBuff ? bossBuff.coinMultiplier : 1)
              )
            )
            spawned.powerScale =
              spawnScaling.hpMultiplier *
              areaMeta.enemyHpMultiplier *
              diffMeta.enemyHpMultiplier *
              (bossBuff ? bossBuff.hpMultiplier : 1)
            spawned.damageScale =
              spawnScaling.damageMultiplier *
              areaMeta.enemyDamageMultiplier *
              diffMeta.enemyDamageMultiplier *
              (bossBuff ? bossBuff.damageMultiplier : 1)
          }

          if (bossBuff) {
            spawned.damageReduction = bossBuff.damageReduction
            if ('enableEnrage' in bossBuff) {
              spawned.enableEnrage = bossBuff.enableEnrage
            }
            spawned.shootCooldownMax = Math.max(
              0.85,
              spawned.shootCooldownMax * bossBuff.shootCooldownScale
            )
            spawned.specialCooldownMax = Math.max(
              2.2,
              spawned.specialCooldownMax * bossBuff.specialCooldownScale
            )
          }

          if (spawnOpt.isBoss) {
            spawned.bossTitle = spawnOpt.name.toUpperCase()
            spawned.bossTier = isDevAstralScourge
              ? 4
              : Math.max(1, Math.floor(waveRef.current / WAVE_CONFIG.BOSS_WAVE_INTERVAL))
          }

          enemiesRef.current.push(spawned)
        }
        playSoundRef.current('wave')
      }
    })
  }, [spawnEnemyForWave])

  // Auto-start when mounted inside PlayView
  useEffect(() => {
    if (autoStart) {
      const id = requestAnimationFrame(() => initRun())
      return () => cancelAnimationFrame(id)
    }
  }, [autoStart, initRun])

  // Responsive ResizeObserver + window resize so canvas fills enlarged container without resetting Camera position
  useEffect(() => {
    const handleResize = () => {
      if (!canvasRef.current || !containerRef.current) return
      const rect = containerRef.current.getBoundingClientRect()
      const w = Math.max(320, Math.floor(rect.width))
      const h = Math.max(480, Math.floor(rect.height))
      if (canvasRef.current.width !== w || canvasRef.current.height !== h) {
        canvasRef.current.width = w
        canvasRef.current.height = h
      }
      if (cameraRef.current) {
        cameraRef.current.width = w
        cameraRef.current.height = h
      }
    }

    handleResize()
    const observer =
      typeof ResizeObserver !== 'undefined' && containerRef.current
        ? new ResizeObserver(() => handleResize())
        : null
    if (observer && containerRef.current) {
      observer.observe(containerRef.current)
    }

    window.addEventListener('resize', handleResize)
    return () => {
      window.removeEventListener('resize', handleResize)
      observer?.disconnect()
    }
  }, [])

  const requestWeaponSynergy = useCallback(() => {
    if (
      gameStateRef.current === 'playing' &&
      playerRef.current?.isAlive &&
      activeWeaponSynergyRef.current
    ) {
      weaponSynergyRequestedRef.current = true
    }
  }, [])

  const spawnLifestealOrb = useCallback((originX: number, originY: number, heal: number) => {
    const player = playerRef.current
    const healCap = player
      ? Math.max(1, Math.round(player.maxHealth * LIFESTEAL_MAX_HEAL_HP_RATIO))
      : Number.POSITIVE_INFINITY
    const safeHeal = Math.min(Math.max(1, Math.round(heal)), healCap)
    if (lifestealOrbsRef.current.length >= MAX_LIFESTEAL_ORBS) {
      lifestealOrbsRef.current.shift()
    }
    lifestealOrbsRef.current.push({
      x: originX,
      y: originY,
      heal: safeHeal,
      timer: 0,
      duration: 3.2,
      trail: []
    })
  }, [])

  const triggerHeroAbility = useCallback(() => {
    const player = playerRef.current
    if (!player || !player.isAlive || gameStateRef.current !== 'playing') return
    if (classAbilityCooldownRef.current > 0) return

    const heroId = player.hero?.id || selectedHeroId || 'hero_01'
    const ability = getHeroSignatureAbility(heroId)
    if (!ability) {
      floatingTextsRef.current.push({
        x: player.x,
        y: player.y - 26,
        text: 'NO SIGNATURE ABILITY',
        color: '#FCA5A5',
        timer: 1.0,
        maxTimer: 1.0
      })
      return
    }
    const weaponId = equippedWeaponIdRef.current
    const weaponLevel = weaponId ? upgradeLevelsRef.current[weaponId] || 1 : 1
    const masteryTier = getHeroMasteryProgress(user?.id, heroId).currentTier
    const power = getWeaponClassAbilityPower(weaponLevel, masteryTier)
    const weaponUpg = weaponId
      ? activeUpgradesRef.current.find((u) => u.id === weaponId)
      : undefined
    const baseDmg = Math.max(
      1,
      Math.round(
        (weaponUpg?.damage ?? 80) *
          (1 +
            equippedBonusesRef.current.damageMultiplier +
            masteryBonusesRef.current.damageMultiplier +
            skillTreeBonusesRef.current.damageMultiplierBonus)
      )
    )
    const pc = player.getCenter()

    if (ability.kind === 'bladestorm') {
      classAbilityZoneRef.current = {
        x: pc.x,
        y: pc.y,
        radius: 180,
        dps: Math.round(baseDmg * 1.9 * power),
        tickTimer: 0,
        timer: 0,
        duration: ability.durationSeconds,
        color: ability.color,
        secondaryColor: '#FDE047'
      }
    } else if (ability.kind === 'deadeye') {
      const volleyCount = 14
      const targets = enemiesRef.current.filter(
        (enemy) => enemy.isAlive && !enemy.isSpawning && !enemy.isUntargetableSeal
      )
      for (let i = 0; i < volleyCount; i++) {
        const target = targets.length > 0 ? targets[i % targets.length] : null
        const aim = target
          ? Math.atan2(target.getCenter().y - pc.y, target.getCenter().x - pc.x)
          : player.facingAngle + (i / volleyCount - 0.5) * 1.4
        playerProjectilesRef.current.push(
          new Projectile({
            x: pc.x,
            y: pc.y,
            width: 16,
            height: 7,
            speed: 760,
            direction: { x: Math.cos(aim), y: Math.sin(aim) },
            damage: Math.max(1, Math.round(baseDmg * 1.4 * power)),
            color: i % 2 === 0 ? ability.color : '#E0F2FE',
            maxLifetime: 1.5,
            maxPierces: 4,
            homingTarget: target?.getCenter() ?? null,
            homingStrength: 8,
            type: 'Laser'
          })
        )
      }
      attackEffectsRef.current.push({
        kind: 'synergy_burst',
        x: pc.x,
        y: pc.y,
        color: ability.color,
        secondaryColor: '#E0F2FE',
        timer: 0,
        duration: 0.6
      })
    } else if (ability.kind === 'arcane_beam') {
      let cursorAim = player.facingAngle
      if (inputRef.current && cameraRef.current) {
        const cursor = inputRef.current.getMouseWorldPosition(cameraRef.current)
        cursorAim = Math.atan2(cursor.y - pc.y, cursor.x - pc.x)
      }
      if (activeBeamsRef.current.length >= 10) {
        activeBeamsRef.current.shift()
      }
      activeBeamsRef.current.push({
        angle: cursorAim,
        angularSpeed: 0,
        length: 800,
        damage: Math.max(1, Math.round(baseDmg * 2.9 * power)),
        timer: 0,
        duration: ability.durationSeconds,
        hitCooldowns: new Map(),
        followCursor: true,
        color: ability.color,
        width: 30
      })
    } else if (ability.kind === 'spirit_legion') {
      spiritLegionRef.current = { timer: 0, duration: 9, doubled: [] }
      for (const summon of summonsRef.current) {
        summon.damage = Math.round(summon.damage * 2)
        spiritLegionRef.current.doubled.push(summon)
      }
      for (let i = 0; i < 2; i++) {
        const angle = (i / 2) * Math.PI * 2
        summonsRef.current.push(
          new Summon({
            kind: 'starheart_wisp',
            upgradeId: 'class_spirit_legion',
            x: pc.x + Math.cos(angle) * 76,
            y: pc.y + Math.sin(angle) * 76,
            damage: Math.max(1, Math.round(baseDmg * 1.1 * power)),
            cooldown: 0.85,
            level: 5
          })
        )
      }
    }

    classAbilityCooldownRef.current = ability.cooldownSeconds
    setClassAbilityCooldown(ability.cooldownSeconds)
    floatingTextsRef.current.push({
      x: player.x,
      y: player.y - 40,
      text: ability.name.toUpperCase() + '!',
      color: ability.color,
      timer: 1.2,
      maxTimer: 1.2
    })
    playSoundRef.current('powerup')
  }, [selectedHeroId, user])

  const triggerPaladinDash = useCallback(() => {
    const player = playerRef.current
    if (!player || !player.isAlive || gameStateRef.current !== 'playing') return
    if (player.hero?.id !== 'hero_05') return
    if (dashCooldownRef.current > 0 || dashTimerRef.current > 0) return

    const kbMove = inputRef.current?.getMovementVector() || { x: 0, y: 0 }
    const touchMove = touchDirRef.current
    let dx = kbMove.x + touchMove.x
    let dy = kbMove.y + touchMove.y
    let mag = Math.hypot(dx, dy)
    if (mag <= 0.05) {
      dx = lastMoveDirRef.current.x
      dy = lastMoveDirRef.current.y
      mag = Math.hypot(dx, dy)
    }
    if (mag <= 0.05) {
      dx = Math.cos(player.facingAngle)
      dy = Math.sin(player.facingAngle)
      mag = Math.hypot(dx, dy) || 1
    }
    const dir = { x: dx / mag, y: dy / mag }
    const paladinCfg = getPaladinConfig(heroUpgradeLevelRef.current)
    const effectiveDashCd = Number(
      (
        paladinCfg.dashCooldown *
        Math.max(0.4, 1 - skillTreeBonusesRef.current.dashCooldownReduction)
      ).toFixed(2)
    )
    dashDirRef.current = dir
    dashTimerRef.current = HERO_ABILITY_CONSTANTS.PALADIN_DASH_DURATION
    dashCooldownRef.current = effectiveDashCd
    dashHitEnemiesRef.current.clear()

    player.facingAngle = Math.atan2(dir.y, dir.x)
    player.isInvulnerable = true
    player.invulnerabilityTimer = Math.max(
      player.invulnerabilityTimer,
      HERO_ABILITY_CONSTANTS.PALADIN_DASH_IFRAMES
    )
    setDashCooldown(effectiveDashCd)

    const pc = player.getCenter()
    explosionsRef.current.push({
      x: pc.x,
      y: pc.y,
      radius: 78,
      timer: 0,
      duration: 0.28,
      color: 'rgba(250, 204, 21, 0.55)'
    })
    floatingTextsRef.current.push({
      x: pc.x,
      y: player.y - 14,
      text: 'AEGIS DASH!',
      color: '#FACC15',
      timer: 0.75
    })
    playSoundRef.current('dash')
  }, [])

  // Pause (Escape/P) & Shield Paladin Spacebar Dash shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === ' ') {
        if (gameStateRef.current === 'playing' && playerRef.current?.hero?.id === 'hero_05') {
          e.preventDefault()
          triggerPaladinDash()
          return
        }
      }
      if (e.key === 'q' || e.key === 'Q') {
        if (gameStateRef.current === 'playing' && activeWeaponSynergyRef.current) {
          e.preventDefault()
          requestWeaponSynergy()
          return
        }
      }
      if (e.key === 'e' || e.key === 'E') {
        if (gameStateRef.current === 'playing') {
          e.preventDefault()
          triggerHeroAbility()
          return
        }
      }
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (gameStateRef.current === 'playing') {
          setEngineState('paused')
        } else if (gameStateRef.current === 'paused') {
          setEngineState('playing')
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      if (inputRef.current) {
        inputRef.current.destroy()
        inputRef.current = null
      }
    }
  }, [requestWeaponSynergy, setEngineState, triggerPaladinDash, triggerHeroAbility])

  // Main 60 FPS RequestAnimationFrame Simulation & Canvas Renderer
  useEffect(() => {
    let rafId = 0
    let lastTime = 0

    const startAstralScourgePhaseTwoCutscene = (enemy: Enemy) => {
      enemy.pendingAstralPhaseTwoCutscene = false
      const theme = getAstralScourgePhaseTwoCutsceneTheme()
      const duration = ASTRAL_SCOURGE_PHASE_TWO_CUTSCENE_SECONDS
      const player = playerRef.current
      const playerCenter = player?.getCenter() || enemy.getCenter()
      const startX = Math.max(140, Math.min(ARENA_SIZE - 140, playerCenter.x - 440))
      const endX = Math.max(140, Math.min(ARENA_SIZE - 140, playerCenter.x + 440))
      const endY = Math.max(180, Math.min(ARENA_SIZE - 140, playerCenter.y + 420))
      enemy.beginAstralScourgePhaseTwoRush(
        { x: startX, y: -160 },
        { x: endX, y: endY }
      )

      if (player) {
        player.isInvulnerable = true
        player.invulnerabilityTimer = Math.max(player.invulnerabilityTimer, duration + 0.5)
      }
      dogCutsceneRef.current = {
        active: true,
        kind: theme.kind,
        theme,
        elapsed: 0,
        wallElapsed: 0,
        duration,
        line2Delay: 0.8,
        portalX: playerCenter.x,
        portalY: playerCenter.y,
        triggeredPhase2Sound: false,
        lastOpacityStep: 100,
        particleAccumulator: 0,
        pulseStep: 0
      }
      dogPostDropRef.current = null
      dogCutsceneParticlesRef.current = []
      dogGroundCracksRef.current = createDogGroundCracks(
        playerCenter.x,
        playerCenter.y,
        14,
        390,
        duration + 1.6,
        [theme.primaryColor, theme.secondaryColor]
      )
      pushAstralPhaseTwoRiftBurst(dogCutsceneParticlesRef.current, playerCenter.x, playerCenter.y, 1.1)
      explosionsRef.current.push({
        x: playerCenter.x,
        y: playerCenter.y,
        radius: 380,
        timer: 0,
        duration: 0.8,
        color: 'rgba(52, 211, 153, 0.8)'
      })
      setDogCutsceneUi({
        active: true,
        showSecondLine: false,
        opacity: 1,
        theme
      })
      playSoundRef.current('wave')
    }

    const startTwinHandAwakeningCutscene = (core: Enemy) => {
      const theme = TWIN_HAND_AWAKENING_CUTSCENE_THEME
      const duration = TWIN_HAND_AWAKENING_CUTSCENE_DURATION_SECONDS
      const coreCenter = core.getCenter()
      const player = playerRef.current
      if (player) {
        player.isInvulnerable = true
        player.invulnerabilityTimer = Math.max(player.invulnerabilityTimer, duration + 0.6)
      }
      playerProjectilesRef.current = []
      dogCutsceneRef.current = {
        active: true,
        kind: 'twin_hand_awakening',
        theme,
        elapsed: 0,
        wallElapsed: 0,
        duration,
        line2Delay: TWIN_HAND_AWAKENING_LINE2_DELAY_SECONDS,
        portalX: coreCenter.x,
        portalY: coreCenter.y,
        triggeredPhase2Sound: false,
        triggeredScreamSound: false,
        lastOpacityStep: 100,
        particleAccumulator: 0,
        pulseStep: 0
      }
      dogPostDropRef.current = null
      dogCutsceneParticlesRef.current = []
      dogGroundCracksRef.current = createDogGroundCracks(
        coreCenter.x,
        coreCenter.y,
        12,
        330,
        duration + 1.8,
        theme.palette
      )
      pushDogDestructiveBurst(dogCutsceneParticlesRef.current, coreCenter.x, coreCenter.y, {
        shards: 56,
        sparks: 48,
        bolts: 12,
        speedScale: 1.28,
        palette: theme.palette,
        shockwaves: [
          { maxRadius: 380, color: theme.primaryColor, lineWidth: 5.5, duration: 0.9 },
          { maxRadius: 260, color: theme.secondaryColor, lineWidth: 4, duration: 0.7 }
        ]
      })
      pushBossAreaInfernoBurst(dogCutsceneParticlesRef.current, coreCenter.x, coreCenter.y, {
        flames: 32,
        embers: 36,
        speedScale: 1.2,
        palette: theme.palette,
        coreColor: theme.coreColor,
        shockwaves: [
          { maxRadius: 200, color: theme.coreColor, lineWidth: 3.5, duration: 0.55 }
        ]
      })
      setDogCutsceneUi({
        active: true,
        showSecondLine: false,
        opacity: 1,
        theme
      })
      playSoundRef.current('boss_warning')
    }

    const damageEnemy = (
      enemy: Enemy,
      amount: number,
      knockbackFrom?: { x: number; y: number },
      options?: {
        isBurnTick?: boolean
        isStormProc?: boolean
        color?: string
        critChanceBonus?: number
        critDamageBonus?: number
        canCrit?: boolean
      }
    ) => {
      if (!enemy.isAlive || enemy.isUntargetableSeal || enemy.isInferoDesperationPhase) return
      if (enemy.exoMech?.role === 'thanatos' && !enemy.exoMech.ventOpen) return
      const devMult = isDevUserRef.current ? devSettingsRef.current.damageMultiplier : 1
      const activeHeroId = playerRef.current?.hero?.id || 'hero_01'
      let heroShatterAdjusted = amount
      if (
        !options?.isBurnTick &&
        !options?.isStormProc &&
        (enemy.freezeTimer > 0 || enemy.slowMultiplier < 0.99)
      ) {
        if (activeHeroId === 'hero_09') {
          heroShatterAdjusted = Math.round(
            heroShatterAdjusted *
              (1 + getCryoSentinelConfig(heroUpgradeLevelRef.current).shatterBonusRatio)
          )
        }
        if (activeEvolutionIdsRef.current.has('evo_shatter_prism')) {
          heroShatterAdjusted = Math.round(heroShatterAdjusted * 1.35)
        }
      }
      if (enemy.isBoss || enemy.isMiniBoss) {
        const totalBossBonus =
          skillTreeBonusesRef.current.bossDamageMultiplierBonus +
          equippedBonusesRef.current.bossDamageMultiplier
        if (totalBossBonus > 0) {
          heroShatterAdjusted = Math.round(heroShatterAdjusted * (1 + totalBossBonus))
        }
      }
      const dailyDamageMult = dailyChallengeRunRef.current
        ? dailyChallengeSpecRef.current.effects.playerDamageMultiplier
        : 1
      const baseScaledDamage = Math.max(1, Math.round(heroShatterAdjusted * dailyDamageMult * devMult))
      const passiveCrit = getPassiveCritUpgradeBonuses(upgradeLevelsRef.current)
      const heroCrit = getHeroCritBonuses(activeHeroId, heroUpgradeLevelRef.current)
      const critRoll = rollCriticalHit({
        baseDamage: baseScaledDamage,
        heroCritChance: heroCrit.critChanceBonus,
        accessoryCritChance: equippedBonusesRef.current.critChance,
        upgradeCritChance: passiveCrit.critChanceBonus + skillTreeBonusesRef.current.critChanceBonus,
        weaponCritChance: options?.critChanceBonus ?? 0,
        heroCritDamageBonus: heroCrit.critDamageBonus,
        accessoryCritDamageBonus: equippedBonusesRef.current.critDamageBonus,
        upgradeCritDamageBonus:
          passiveCrit.critDamageBonus + skillTreeBonusesRef.current.critDamageBonus,
        weaponCritDamageBonus: options?.critDamageBonus ?? 0,
        canCrit: options?.canCrit ?? (!options?.isBurnTick && !options?.isStormProc)
      })
      const finalDamage = critRoll.damage
      const maxDamageReduction = enemy.exoMech?.role === 'thanatos' && !enemy.exoMech.ventOpen
        ? 0.99
        : 0.9
      const displayedDamage =
        enemy.damageReduction > 0
          ? Math.max(1, Math.round(finalDamage * (1 - Math.min(maxDamageReduction, Math.max(0, enemy.damageReduction)))))
          : finalDamage
      const effectiveHitDamage =
        enemy.phaseTransitionTimer > 0
          ? Math.max(1, Math.round(displayedDamage * 0.15))
          : displayedDamage
      const wasSpawningBeforeHit = enemy.isSpawning
      const wasInferoDesperate = enemy.isInferoDesperationPhase
      const wasKilled = enemy.takeDamage(finalDamage)
      if (!wasInferoDesperate && enemy.isInferoDesperationPhase) {
        inferoFinaleRef.current = { boss: enemy, whitePresented: false, fadeBackElapsed: null }
        if (inferoWhiteOverlayRef.current) inferoWhiteOverlayRef.current.style.opacity = '0'
        playSoundRef.current('wave')
        floatingTextsRef.current.push({
          x: enemy.getCenter().x,
          y: enemy.y - 38,
          text: 'FINAL BREACH',
          color: '#FDE047',
          timer: 1.4,
          maxTimer: 1.4,
          isCrit: false,
          swayPhase: 0
        })
      }
      if (enemy.pendingAstralScourgePhaseOneDeath) {
        enemy.pendingAstralScourgePhaseOneDeath = false
        const focus = enemy.getCenter()
        const player = playerRef.current
        if (player) {
          player.isInvulnerable = true
          player.invulnerabilityTimer = Math.max(
            player.invulnerabilityTimer,
            enemy.astralPhaseTwoActivationTimer + 0.4
          )
        }
        explosionsRef.current.push({
          x: focus.x,
          y: focus.y,
          radius: 300,
          timer: 0,
          duration: 0.75,
          color: 'rgba(250, 204, 21, 0.82)'
        })
      }
      if (!wasSpawningBeforeHit) {
        totalDamageDealtRef.current += effectiveHitDamage
        totalHitsRef.current += 1
        if (critRoll.isCrit) {
          criticalHitsRef.current += 1
        }
        if (effectiveHitDamage > highestHitRef.current) {
          highestHitRef.current = effectiveHitDamage
        }
        if (
          equippedWeaponIdRef.current &&
          getWeaponClass(equippedWeaponIdRef.current) === 'mage' &&
          getHeroSignatureClass(playerRef.current?.hero?.id || '') === 'mage'
        ) {
          const lifestealPlayer = playerRef.current
          const poolCap = lifestealPlayer
            ? Math.max(1, lifestealPlayer.maxHealth * LIFESTEAL_MAX_HEAL_HP_RATIO)
            : Number.POSITIVE_INFINITY
          mageLifestealPoolRef.current = Math.min(
            mageLifestealPoolRef.current + effectiveHitDamage * MAGE_WEAPON_LIFESTEAL_RATIO,
            poolCap
          )
        }
      }
      playSoundRef.current(critRoll.isCrit ? 'crit' : 'hit')

      if (showDamageNumbersRef.current) {
        const dmgTextProfile = getDamageFloatingTextProfile(displayedDamage, critRoll.isCrit)
        floatingTextsRef.current.push({
          x: enemy.getCenter().x,
          y: enemy.y - 6,
          text: formatDamageFloatingText(displayedDamage, critRoll.isCrit),
          color: critRoll.isCrit
            ? CRIT_CONFIG.CRIT_TEXT_COLOR
            : options?.color || (devMult > 1 ? '#FACC15' : '#FFFFFF'),
          timer: dmgTextProfile.duration,
          maxTimer: dmgTextProfile.duration,
          isCrit: critRoll.isCrit,
          swayPhase: critRoll.isCrit ? Math.random() * Math.PI * 2 : 0,
          fontSize: dmgTextProfile.fontSize,
          strokeWidth: dmgTextProfile.strokeWidth,
          popBoost: dmgTextProfile.popBoost
        })
      }

      // Storm Assassin: Critical hits trigger Storm Overload lightning arcs, shockwave burst, and solo Thunderstrike
      if (
        critRoll.isCrit &&
        !options?.isBurnTick &&
        !options?.isStormProc &&
        activeHeroId === 'hero_07'
      ) {
        const stormCfg = getStormAssassinConfig(heroUpgradeLevelRef.current)
        const originCenter = enemy.getCenter()
        const arcDamage = Math.max(1, Math.round(finalDamage * stormCfg.stormArcDamageRatio))
        const nearbyTargets = enemiesRef.current
          .filter((other) => other !== enemy && other.isAlive && !other.isSpawning && !other.isUntargetableSeal)
          .map((other) => ({
            enemy: other,
            center: other.getCenter(),
            dist: Math.hypot(
              other.getCenter().x - originCenter.x,
              other.getCenter().y - originCenter.y
            )
          }))
          .filter((item) => item.dist <= stormCfg.arcRadius)
          .sort((a, b) => a.dist - b.dist)
          .slice(0, stormCfg.stormArcTargets)

        const shockedEnemies = new Set<Enemy>()
        if (nearbyTargets.length > 0) {
          const arcPoints: Array<{ x: number; y: number }> = [originCenter]
          for (const targetItem of nearbyTargets) {
            arcPoints.push(targetItem.center)
            shockedEnemies.add(targetItem.enemy)
            damageEnemy(targetItem.enemy, arcDamage, originCenter, {
              isStormProc: true,
              canCrit: false,
              color: '#38BDF8'
            })
          }
          attackEffectsRef.current.push({
            kind: 'lightning',
            points: arcPoints,
            color: '#A855F7',
            timer: 0,
            duration: 0.24
          })
        }

        // Electric crit micro-shockwave + pulse ring on critical hit
        const shockDamage = Math.max(1, Math.round(finalDamage * stormCfg.shockwaveDamageRatio))
        attackEffectsRef.current.push({
          kind: 'lightning_pulse_wave',
          x: originCenter.x,
          y: originCenter.y,
          radius: stormCfg.shockwaveRadius,
          color: '#A855F7',
          secondaryColor: '#38BDF8',
          timer: 0,
          duration: 0.26
        })
        for (const other of enemiesRef.current) {
          if (other === enemy || shockedEnemies.has(other) || !other.isAlive || other.isSpawning || other.isUntargetableSeal) {
            continue
          }
          const oc = other.getCenter()
          if (Math.hypot(oc.x - originCenter.x, oc.y - originCenter.y) <= stormCfg.shockwaveRadius + other.width / 2) {
            damageEnemy(other, shockDamage, originCenter, {
              isStormProc: true,
              canCrit: false,
              color: '#C084FC'
            })
          }
        }

        // Single-target / Boss Overcharge Thunderstrike when fewer extra targets exist around the crit victim
        if (nearbyTargets.length < stormCfg.stormArcTargets && enemy.isAlive) {
          const strikeDamage = Math.max(1, Math.round(finalDamage * stormCfg.bossStrikeRatio))
          attackEffectsRef.current.push({
            kind: 'lightning',
            points: [
              { x: originCenter.x + 16, y: originCenter.y - 250 },
              { x: originCenter.x - 10, y: originCenter.y - 125 },
              originCenter
            ],
            color: '#E879F9',
            timer: 0,
            duration: 0.26
          })
          damageEnemy(enemy, strikeDamage, undefined, {
            isStormProc: true,
            canCrit: false,
            color: '#E879F9'
          })
        }
      }

      // Solar Reaper passive life siphon on hit
      if (
        activeHeroId === 'hero_08' &&
        !options?.isBurnTick &&
        !options?.isStormProc &&
        !enemy.isSpawning &&
        playerRef.current &&
        playerRef.current.isAlive &&
        reaperSiphonCooldownRef.current <= 0
      ) {
        const reaperCfg = getSolarReaperConfig(heroUpgradeLevelRef.current)
        reaperSiphonCooldownRef.current = reaperCfg.lifestealCooldown
        if (playerRef.current.health < playerRef.current.maxHealth) {
          playerRef.current.heal(reaperCfg.lifestealHeal)
          setHealth(playerRef.current.health)
        }
      }

      // Blade-Ballistic Flurry Overdrive Evolution: critical hits trigger twin tracers + 18% kinetic blast
      if (
        critRoll.isCrit &&
        !options?.isBurnTick &&
        !options?.isStormProc &&
        activeEvolutionIdsRef.current.has('evo_blade_ballistic') &&
        bladeBallisticCooldownRef.current <= 0 &&
        playerRef.current
      ) {
        bladeBallisticCooldownRef.current = 0.25
        const targetCenter = enemy.getCenter()
        const shooterCenter = playerRef.current.getCenter()
        const tracerAngle = Math.atan2(targetCenter.y - shooterCenter.y, targetCenter.x - shooterCenter.x)
        const kineticDmg = Math.max(4, Math.round(finalDamage * 0.18))
        explosionsRef.current.push({
          x: targetCenter.x,
          y: targetCenter.y,
          radius: 75,
          timer: 0,
          duration: 0.24,
          color: 'rgba(52, 211, 153, 0.52)'
        })
        for (const other of enemiesRef.current) {
          if (other === enemy || !other.isAlive || other.isSpawning || other.isUntargetableSeal) continue
          const oc = other.getCenter()
          if (Math.hypot(oc.x - targetCenter.x, oc.y - targetCenter.y) <= 75 + other.width / 2) {
            damageEnemy(other, kineticDmg, targetCenter, {
              isStormProc: true,
              canCrit: false,
              color: '#34D399'
            })
          }
        }
        for (const off of [-0.07, 0.07]) {
          const a = tracerAngle + off
          playerProjectilesRef.current.push(
            new Projectile({
              x: shooterCenter.x,
              y: shooterCenter.y,
              width: 11,
              height: 6,
              speed: 740,
              direction: { x: Math.cos(a), y: Math.sin(a) },
              damage: Math.max(8, Math.round(finalDamage * 0.36)),
              color: '#34D399',
              maxLifetime: 0.75,
              maxPierces: 2,
              type: 'Basic'
            })
          )
        }
      }

      // Pyrotechnic Specialist & Starforge Pyromancer: weapon hits ignite enemies
      if (
        !options?.isBurnTick &&
        !wasKilled &&
        !enemy.isSpawning &&
        activeHeroId === 'hero_06'
      ) {
        const pyroCfg = getPyroBurnConfig(heroUpgradeLevelRef.current)
        enemy.applyBurn(
          computeHeroBurnPerTick(finalDamage, heroUpgradeLevelRef.current),
          pyroCfg.duration
        )
      } else if (
        !options?.isBurnTick &&
        !wasKilled &&
        !enemy.isSpawning &&
        activeHeroId === 'hero_10'
      ) {
        const pyro10Cfg = getStarforgePyromancerConfig(heroUpgradeLevelRef.current)
        enemy.applyBurn(
          Math.max(4, Math.round(finalDamage * pyro10Cfg.burnDamageRatio)),
          pyro10Cfg.burnDuration
        )
      }

      if (
        knockbackFrom && !enemy.isKnockbackImmune && !enemy.isInferoDesperationPhase
      ) {
        const knockDist = computeAttackKnockbackDistance({
          isHeavyOrBoss:
            enemy.isBoss ||
            enemy.isMiniBoss ||
            enemy.isElite ||
            enemy.type === 'Heavy Swarm',
          isBurnTick: options?.isBurnTick,
          isStormProc: options?.isStormProc
        })
        if (knockDist > 0) {
          const ec = enemy.getCenter()
          const dx = ec.x - knockbackFrom.x
          const dy = ec.y - knockbackFrom.y
          const len = Math.sqrt(dx * dx + dy * dy) || 1
          enemy.x += (dx / len) * knockDist
          enemy.y += (dy / len) * knockDist
        }
      }

      if (wasKilled) handleEnemyDefeat(enemy)
    }

    // Shared by normal kills and the explicit end of Infero's survival finale.
    const handleEnemyDefeat = (enemy: Enemy) => {
        if (!deathBurstGuardRef.current && !enemy.isAvatarOfEmptiness && playerRef.current) {
          deathBurstGuardRef.current = true
          try {
            const killCenter = enemy.getCenter()
            const killerHeroId = playerRef.current.hero?.id || 'hero_01'
            if (killerHeroId === 'hero_08') {
              const reaperCfg = getSolarReaperConfig(heroUpgradeLevelRef.current)
              explosionsRef.current.push({
                x: killCenter.x,
                y: killCenter.y,
                radius: reaperCfg.harvestBurstRadius,
                timer: 0,
                duration: 0.32,
                color: 'rgba(244, 63, 94, 0.55)'
              })
              for (const other of enemiesRef.current) {
                if (other === enemy || !other.isAlive || other.isSpawning || other.isUntargetableSeal) continue
                const oc = other.getCenter()
                if (Math.hypot(oc.x - killCenter.x, oc.y - killCenter.y) <= reaperCfg.harvestBurstRadius + other.width / 2) {
                  damageEnemy(other, reaperCfg.harvestBurstDamage, killCenter, {
                    isStormProc: true,
                    canCrit: false,
                    color: '#FB7185'
                  })
                }
              }
            } else if (killerHeroId === 'hero_10' && enemy.burnTimer > 0) {
              const pyro10Cfg = getStarforgePyromancerConfig(heroUpgradeLevelRef.current)
              const cinderDamage = Math.max(
                24,
                Math.round(
                  enemy.maxHealth * pyro10Cfg.cinderExplosionDamageRatio * 0.35 +
                    heroUpgradeLevelRef.current * 14
                )
              )
              explosionsRef.current.push({
                x: killCenter.x,
                y: killCenter.y,
                radius: pyro10Cfg.cinderExplosionRadius,
                timer: 0,
                duration: 0.38,
                color: 'rgba(251, 146, 60, 0.62)'
              })
              for (const other of enemiesRef.current) {
                if (other === enemy || !other.isAlive || other.isSpawning || other.isUntargetableSeal) continue
                const oc = other.getCenter()
                if (Math.hypot(oc.x - killCenter.x, oc.y - killCenter.y) <= pyro10Cfg.cinderExplosionRadius + other.width / 2) {
                  damageEnemy(other, cinderDamage, killCenter, {
                    isStormProc: true,
                    canCrit: false,
                    color: '#FB923C'
                  })
                  if (other.isAlive) {
                    other.applyBurn(Math.max(5, Math.round(cinderDamage * 0.3)), 2.5)
                  }
                }
              }
            }
          } finally {
            deathBurstGuardRef.current = false
          }
        }

        if (
          isTwinHandBossId(enemy.enemyId) &&
          (enemy.twinHandBoss?.role === 'left_hand' || enemy.twinHandBoss?.role === 'right_hand')
        ) {
          const twinCenter = enemy.getCenter()
          explosionsRef.current.push({
            x: twinCenter.x,
            y: twinCenter.y,
            radius: 230,
            timer: 0,
            duration: 0.65,
            color:
              enemy.twinHandBoss?.role === 'right_hand'
                ? 'rgba(139, 92, 246, 0.84)'
                : 'rgba(56, 189, 248, 0.84)'
          })
          const core =
            enemy.twinHandBoss.coreEnemy ??
            enemiesRef.current.find((other) => other.twinHandBoss?.role === 'core' && other.isAlive)
          playSoundRef.current('explosion')
          floatingTextsRef.current.push({
            x: twinCenter.x,
            y: enemy.y - 24,
            text:
              enemy.twinHandBoss.role === 'left_hand'
                ? 'BASTION FIST SHATTERED!'
                : 'RIFT CLAW SHATTERED!',
            color: '#67E8F9',
            timer: 1.8
          })
          if (core) {
            const transition = notifyTwinHandDefeated(core, enemy)
            if (transition.triggerCutscene) {
              toast.warning('BOTH HANDS SHATTERED — ARCHON MALAKOR UNSEALS!')
              startTwinHandAwakeningCutscene(core)
            } else {
              toast.warning(`${enemy.bossTitle} SHATTERED — 1 HAND REMAINS!`)
            }
          }
          return
        }

        if (bossRushRunRef.current && enemy.isBoss && !enemy.isAvatarOfEmptiness) {
          enemiesDefeatedRef.current += 1
          bossesDefeatedRef.current += 1
          const bossRushAccountId = user?.id || 'guest_user'
          awardBossDropsForEnemy(bossRushAccountId, enemy.enemyId, true)
          if (
            skillTreeBonusesRef.current.extraBossDropChance > 0 &&
            Math.random() < skillTreeBonusesRef.current.extraBossDropChance
          ) {
            const setId = getBossDropSetId(enemy.enemyId, true)
            const set = PLAYABLE_BOSS_DROP_SETS.find((entry) => entry.id === setId)
            const extraMat = set?.materials[Math.floor(Math.random() * set.materials.length)]
            if (extraMat) {
              creditBossMaterials(bossRushAccountId, { [extraMat.id]: 1 })
            }
          }
          const clearedStage = bossRushStageRef.current
          const stageSpec = getBossRushStage(clearedStage)
          const stageCoins = computeBossRushStageCoinReward(
            clearedStage,
            difficultyRef.current.id,
            clearedStage >= BOSS_RUSH_TOTAL_STAGES
          )
          coinsCollectedRef.current += stageCoins
          setCoins(coinsCollectedRef.current)
          const coinPt = enemy.getCenter()
          explosionsRef.current.push({
            x: coinPt.x,
            y: coinPt.y,
            radius: 260,
            timer: 0,
            duration: 0.7,
            color: 'rgba(250, 204, 21, 0.72)'
          })
          if (clearedStage >= BOSS_RUSH_TOTAL_STAGES) {
            const heroIdForMastery = playerRef.current?.hero?.id || selectedHeroId || 'hero_01'
            recordHeroRoundsCompleted(user?.id || 'guest_user', heroIdForMastery, 2)
            triggerEndGame(true)
            return
          }
          const player = playerRef.current
          let healApplied = 0
          if (player) {
            const healTarget = Math.max(
              15,
              Math.round(player.maxHealth * BOSS_RUSH_INTERMISSION_HEAL_RATIO)
            )
            const beforeHp = player.health
            player.heal(healTarget)
            healApplied = Math.max(0, Math.round(player.health - beforeHp))
            setHealth(player.health)
          }
          playerProjectilesRef.current = []
          enemiesRef.current = []
          dogBossActiveRef.current = false
          dogCutsceneRef.current = null
          setDogCutsceneUi(null)
          bossArenaRef.current = null
          setActiveBossHud(null)
          const nextStageSpec = getBossRushStage(clearedStage + 1) ?? null
          setBossRushIntermissionInfo({
            clearedStage,
            clearedBossName: stageSpec?.name || enemy.bossTitle || 'Boss',
            coinsAwarded: stageCoins,
            healAmount: healApplied,
            nextStageSpec
          })
          setBossRushBreakOptions(pickLevelUpOptions())
          playSoundRef.current('levelup')
          setEngineState('boss_rush_break')
          return
        }

        if (bossPracticeRunRef.current && enemy.isBoss) {
          enemiesDefeatedRef.current += 1
          bossesDefeatedRef.current += 1
          coinsCollectedRef.current = 0
          triggerEndGame(true)
          return
        }

        if (isTwinHandBossId(enemy.enemyId)) {
          const twinCenter = enemy.getCenter()
          explosionsRef.current.push({
            x: twinCenter.x,
            y: twinCenter.y,
            radius: 380,
            timer: 0,
            duration: 1.0,
            color: 'rgba(103, 232, 249, 0.85)'
          })
          toast.success('ARCHON MALAKOR VANQUISHED!')
          dogBossActiveRef.current = false
          spawnAccumulatorRef.current = 0
          dogCutsceneRef.current = null
          setDogCutsceneUi(null)
          if (!enemy.isFinalBoss) {
            playSoundRef.current('levelup')
            playMusicRef.current('gameplay')
            return
          }
        }

        if (!enemy.isAvatarOfEmptiness) enemiesDefeatedRef.current += 1
        if (enemy.isBoss && !enemy.isAvatarOfEmptiness) {
          bossesDefeatedRef.current += 1
        }
        if ((enemy.isBoss || enemy.isMiniBoss) && !enemy.isAvatarOfEmptiness) {
          const effectiveAccountId = user?.id || 'guest_user'
          const loot = awardBossDropsForEnemy(
            effectiveAccountId,
            enemy.enemyId,
            enemy.isFinalBoss
          )
          if (loot.success) {
            const bossSet = PLAYABLE_BOSS_DROP_SETS.find((boss) =>
              boss.materials.some((material) => material.id === loot.materials?.[0])
            )
            let bonusMaterialName: string | null = null
            if (
              bossSet &&
              skillTreeBonusesRef.current.extraBossDropChance > 0 &&
              Math.random() < skillTreeBonusesRef.current.extraBossDropChance
            ) {
              const extraMat =
                bossSet.materials[Math.floor(Math.random() * bossSet.materials.length)]
              if (extraMat) {
                creditBossMaterials(effectiveAccountId, { [extraMat.id]: 1 })
                bonusMaterialName = extraMat.name
              }
            }
            const dropNames =
              bossSet?.materials
                .filter((material) => loot.materials?.includes(material.id))
                .map((material) => material.name) || []
            const baseToast = dropNames.length
              ? `${dropNames.join(', ')} added to your crafting materials.`
              : 'Three crafting materials added to your inventory.'
            toast.success(
              bonusMaterialName
                ? `${baseToast} (+1 Bonus ${bonusMaterialName} from Salvage Tree!)`
                : baseToast,
              { title: 'BOSS DROP ACQUIRED', duration: 7500 }
            )
          }
        }
        if (enemy.twinHandBoss?.role === 'core' || enemy.enemyId === 'boss_a4_20') {
          const trophy = awardMalakorFirstKillBonus(user?.id || 'guest_user')
          if (trophy.success && trophy.item) {
            toast.success(
              `${trophy.item.name} has been added to your Armory — the Sovereign's final trophy.`,
              { title: 'SOVEREIGN TROPHY ACQUIRED', duration: 9000 }
            )
          }
        }
        const baseXpGain = enemy.isAvatarOfEmptiness
          ? 0
          : enemy.isBoss
            ? LEVEL_UP_CONFIG.XP_PER_BOSS_KILL
            : LEVEL_UP_CONFIG.XP_PER_ENEMY_KILL
        const totalXpMult =
          (equippedBonusesRef.current.xpMultiplier +
            masteryBonusesRef.current.xpMultiplier +
            skillTreeBonusesRef.current.xpMultiplierBonus) *
          (dailyChallengeRunRef.current ? dailyChallengeSpecRef.current.effects.xpMultiplier : 1)
        const xpGain = enemy.isAvatarOfEmptiness ? 0 : Math.max(1, Math.round(baseXpGain * totalXpMult))
        xpRef.current += xpGain

        // Spawn dropped coin(s)
        const coinCenter = enemy.getCenter()
        if (enemy.isAvatarOfEmptiness) {
          // Secret challenge: no coins, crafting drops, or normal progression rewards.
        } else if (enemy.isBoss) {
          coinsRef.current.push(
            new Coin({ x: coinCenter.x, y: coinCenter.y, value: enemy.coinValue, type: 'Platinum' })
          )
        } else {
          coinsRef.current.push(
            new Coin({ x: coinCenter.x, y: coinCenter.y, value: enemy.coinValue })
          )
        }

        if (enemy.isAvatarOfEmptiness) {
          explosionsRef.current.push({
            x: coinCenter.x,
            y: coinCenter.y,
            radius: 300,
            timer: 0,
            duration: 0.95,
            color: 'rgba(225, 29, 72, 0.82)'
          })
          playBossEncounterSoundRef.current('nameless_victory')
          toast.success('THE RIFT HAS BEEN SEALED.')
          dogBossActiveRef.current = false
          spawnAccumulatorRef.current = 0
          dogCutsceneRef.current = null
          setDogCutsceneUi(null)
          playMusicRef.current('gameplay')
        } else if (enemy.exoMech) {
          playExoMechSoundRef.current('exo_killed')
          toast.info(`${enemy.bossTitle} disabled.`)
        } else if (enemy.isInferoChampion) {
          playBossEncounterSoundRef.current('inferno_victory')
        } else if (enemy.isAstralScourge) {
          playBossEncounterSoundRef.current('astral_victory')
        } else if (enemy.isDevourerOfGods) {
          explosionsRef.current.push({
            x: coinCenter.x,
            y: coinCenter.y,
            radius: 260,
            timer: 0,
            duration: 0.7,
            color: 'rgba(34, 211, 238, 0.72)'
          })
          playSoundRef.current('levelup')
          toast.success('DEVOURER OF GODS VANQUISHED! +1,000 Coin drop!')
          const anyDogLeft = enemiesRef.current.some(
            (other) => other !== enemy && other.isAlive && other.isDevourerOfGods
          )
          if (!anyDogLeft) {
            dogBossActiveRef.current = false
            spawnAccumulatorRef.current = 0
            const anyRegularBossLeft = enemiesRef.current.some(
              (other) => other !== enemy && other.isAlive && other.isBoss
            )
            playMusicRef.current(anyRegularBossLeft ? 'boss' : 'gameplay')
          }
        } else if (enemy.isBoss && !enemy.isFinalBoss && !dogBossActiveRef.current) {
          const anyBossLeft = enemiesRef.current.some(
            (other) => other !== enemy && other.isAlive && other.isBoss
          )
          if (!anyBossLeft) {
            playMusicRef.current('gameplay')
          }
        }

        // Victory trigger upon defeating the Wave 15 Final Boss!
        if (enemy.isFinalBoss) {
          const totalBonusCoinChanceW15 =
            equippedBonusesRef.current.bonusCoinChance +
            masteryBonusesRef.current.bonusCoinChance +
            skillTreeBonusesRef.current.bonusCoinChance
          const dailyCoinMult = dailyChallengeRunRef.current
            ? dailyChallengeSpecRef.current.effects.coinMultiplier
            : 1
          const w15Payout = computeDifficultyCoinPayout({
            baseCoinValue: enemy.coinValue * dailyCoinMult,
            difficultyId: difficultyRef.current.id,
            bonusCoinChance: totalBonusCoinChanceW15,
            carry: bonusCoinCarryRef.current
          })
          bonusCoinCarryRef.current = w15Payout.nextCarry
          coinsCollectedRef.current += w15Payout.coinsAwarded
          setCoins(coinsCollectedRef.current)
          explosionsRef.current.push({
            x: coinCenter.x,
            y: coinCenter.y,
            radius: 240,
            timer: 0,
            duration: 0.65,
            color: 'rgba(250, 204, 21, 0.7)'
          })
          clearedWave15BossRef.current = true
          area2UnlockedRef.current = true
          if (!dailyChallengeRunRef.current) {
            if (areaRef.current.id === 'astral_citadel') {
              recordAreaCompletion('astral_citadel', user?.id || 'guest_user')
            } else if (areaRef.current.id === 'molten_starforge') {
              recordAreaCompletion('molten_starforge', user?.id || 'guest_user')
            } else if (areaRef.current.id === 'chronos_singularity') {
              recordAreaCompletion('chronos_singularity', user?.id || 'guest_user')
            }
          }
          const heroIdForMastery = playerRef.current?.hero?.id || selectedHeroId || 'hero_01'
          const bossMastery = recordHeroRoundsCompleted(
            user?.id || 'guest_user',
            heroIdForMastery,
            1
          )
          masteryBonusesRef.current = bossMastery.progress.totalBonuses
          if (bossMastery.unlockedNewTier) {
            toast.success(
              `Mastery Tier ${bossMastery.unlockedNewTier.tier} Unlocked: ${bossMastery.unlockedNewTier.title} (${bossMastery.unlockedNewTier.summary})`
            )
          }
          if (!dailyChallengeRunRef.current && areaRef.current.id !== 'carbon_sector') {
            if (!enemy.isInferoChampion && !enemy.isAstralScourge) {
              playSoundRef.current('levelup')
            }
            if (!enemy.isInferoChampion || !inferoFinaleRef.current) {
              setEngineState('victory_choice')
            }
          } else {
            triggerEndGame(true)
          }
          return
        }

        // Endless leveling: subtract threshold per level so player can never get stuck at level 10
        let leveled = false
        while (xpRef.current >= getXpForNextLevel(levelRef.current)) {
          xpRef.current -= getXpForNextLevel(levelRef.current)
          levelRef.current += 1
          pendingLevelUpsRef.current += 1
          leveled = true
        }
        if (leveled) {
          setLevel(levelRef.current)
          setXP(xpRef.current)
          setLevelUpOptions(pickLevelUpOptions())
          playSoundRef.current('levelup')
          setEngineState('levelup')
        }
    }

    const damagePlayer = (
      amount: number,
      knockbackOrigin?: { x: number; y: number },
      source: 'enemy' | 'boss' | 'hazard' = 'enemy',
      bypassDamageMultiplier = false
    ): boolean => {
      const player = playerRef.current
      if (!player || !player.isAlive || player.isInvulnerable) return false
      if (dogCutsceneRef.current?.active) return false
      if (isDevUserRef.current && devSettingsRef.current.godMode) return false
      // Keep boss damage at its current level; ordinary enemies are slightly harsher.
      if (source !== 'hazard') {
        amount = getEnemyHitDamage(
          amount,
          source === 'boss',
          source === 'enemy' ? player.maxHealth : undefined,
          bypassDamageMultiplier
        )
        if (dailyChallengeRunRef.current) {
          amount = Math.max(
            1,
            Math.round(amount * dailyChallengeSpecRef.current.effects.incomingDamageMultiplier)
          )
        }
      }

      // Check Defensive Matrix / Plasma Barrier cooldown
      const shieldReady = activeUpgradesRef.current.some(
        (u) => isShieldUpgradeId(u.id) && (upgradeCooldownsRef.current[u.id] || 0) <= 0
      )

      if (shieldReady) {
        const shieldUpg = activeUpgradesRef.current.find(
          (u) => isShieldUpgradeId(u.id) && (upgradeCooldownsRef.current[u.id] || 0) <= 0
        )
        if (shieldUpg) {
          const shieldLv = upgradeLevelsRef.current[shieldUpg.id] || 1
          const isLv5 = shieldLv >= MAX_WEAPON_UPGRADE_LEVEL
          const blastRadius = 95 + shieldLv * 30
          upgradeCooldownsRef.current[shieldUpg.id] = getShieldUpgradeCooldownSeconds(
            shieldUpg.id,
            shieldLv,
            shieldUpg.cooldown_s
          )
          damageBlockedRef.current += Math.max(1, Math.round(amount))
          player.isInvulnerable = true
          player.invulnerabilityTimer = 0.45 + shieldLv * 0.12
          setShieldActive(false)
          const pc = player.getCenter()
          explosionsRef.current.push({
            x: pc.x,
            y: pc.y,
            radius: blastRadius,
            timer: 0,
            duration: 0.38,
            color: isLv5 ? 'rgba(255, 215, 0, 0.55)' : 'rgba(0, 240, 255, 0.5)'
          })
          if (isLv5) {
            playSoundRef.current('powerup')
            floatingTextsRef.current.push({
              x: pc.x,
              y: player.y - 14,
              text: 'DEFLECT!',
              color: '#FDE047',
              timer: 0.85,
              maxTimer: 0.85
            })
            // Deflect nearby enemy projectiles back at attackers
            for (const enemy of enemiesRef.current) {
              if (!enemy.isAlive || enemy.projectiles.length === 0) continue
              for (let pIdx = enemy.projectiles.length - 1; pIdx >= 0; pIdx--) {
                const ep = enemy.projectiles[pIdx]
                if (
                  ep.exoProjectileType === 'tesla_sphere' ||
                  ep.exoProjectileType === 'gauss_nuke' ||
                  ep.exoProjectileType === 'plasma_core'
                ) {
                  continue
                }
                if (Math.hypot(ep.x - pc.x, ep.y - pc.y) <= blastRadius) {
                  enemy.projectiles.splice(pIdx, 1)
                  const ec = enemy.getCenter()
                  const deflectDir = {
                    x: ec.x - ep.x,
                    y: ec.y - ep.y
                  }
                  const dLen = Math.hypot(deflectDir.x, deflectDir.y) || 1
                  playerProjectilesRef.current.push(
                    new Projectile({
                      x: ep.x,
                      y: ep.y,
                      width: 14,
                      height: 14,
                      speed: 620,
                      direction: { x: deflectDir.x / dLen, y: deflectDir.y / dLen },
                      damage: Math.max(60, Math.round(ep.damage * 2.5)),
                      color: '#FDE047',
                      maxLifetime: 1.8,
                      type: 'Plasma',
                      maxPierces: 2
                    })
                  )
                }
              }
            }
            // Fire reflected counter-bolts toward nearest foes / triggering attacker
            const counterBoltDmg = Math.max(75, Math.round(amount * 0.75))
            const nearbyTargets = enemiesRef.current
              .filter((e) => e.isAlive && !e.isUntargetableSeal)
              .map((e) => ({
                enemy: e,
                center: e.getCenter(),
                dist: Math.hypot(e.getCenter().x - pc.x, e.getCenter().y - pc.y)
              }))
              .filter((entry) => entry.dist <= 620)
              .sort((a, b) => a.dist - b.dist)
              .slice(0, 4)

            if (nearbyTargets.length > 0) {
              for (const entry of nearbyTargets) {
                const len = Math.max(1, entry.dist)
                playerProjectilesRef.current.push(
                  new Projectile({
                    x: pc.x,
                    y: pc.y,
                    width: 15,
                    height: 15,
                    speed: 660,
                    direction: {
                      x: (entry.center.x - pc.x) / len,
                      y: (entry.center.y - pc.y) / len
                    },
                    damage: counterBoltDmg,
                    color: '#38BDF8',
                    maxLifetime: 1.6,
                    type: 'Plasma',
                    maxPierces: 3
                  })
                )
              }
            } else if (knockbackOrigin) {
              const dx = knockbackOrigin.x - pc.x
              const dy = knockbackOrigin.y - pc.y
              const len = Math.hypot(dx, dy) || 1
              playerProjectilesRef.current.push(
                new Projectile({
                  x: pc.x,
                  y: pc.y,
                  width: 15,
                  height: 15,
                  speed: 660,
                  direction: { x: dx / len, y: dy / len },
                  damage: counterBoltDmg,
                  color: '#FDE047',
                  maxLifetime: 1.6,
                  type: 'Plasma',
                  maxPierces: 3
                })
              )
            }
            if (activeEvolutionIdsRef.current.has('evo_eclipse_counter')) {
              const eclipseDmg = Math.max(240, Math.round(amount * 1.4))
              attackEffectsRef.current.push({
                kind: 'slash',
                x: pc.x,
                y: pc.y,
                angle: Math.random() * Math.PI * 2,
                radius: 290,
                color: '#C084FC',
                secondaryColor: '#FDE047',
                timer: 0,
                duration: 0.42
              })
              explosionsRef.current.push({
                x: pc.x,
                y: pc.y,
                radius: 290,
                timer: 0,
                duration: 0.44,
                color: 'rgba(192, 132, 252, 0.5)'
              })
              for (const enemy of enemiesRef.current) {
                if (!enemy.isAlive || enemy.isSpawning || enemy.isUntargetableSeal) continue
                const ec = enemy.getCenter()
                if (Math.hypot(ec.x - pc.x, ec.y - pc.y) <= 290 + enemy.width / 2) {
                  damageEnemy(enemy, eclipseDmg, pc, { color: '#E879F9' })
                }
              }
              for (let k = 0; k < 4; k++) {
                const ba = (k / 4) * Math.PI * 2
                playerProjectilesRef.current.push(
                  new Projectile({
                    x: pc.x,
                    y: pc.y,
                    width: 16,
                    height: 16,
                    speed: 690,
                    direction: { x: Math.cos(ba), y: Math.sin(ba) },
                    damage: Math.max(120, Math.round(eclipseDmg * 0.55)),
                    color: '#E879F9',
                    maxLifetime: 1.6,
                    type: 'Plasma',
                    maxPierces: 4
                  })
                )
              }
            }
          }
          // Knockback nearby foes (+ scaling shockwave damage from Lv 2+)
          for (const enemy of enemiesRef.current) {
            if (!enemy.isAlive || enemy.isUntargetableSeal) continue
            const ec = enemy.getCenter()
            const dist = Math.hypot(ec.x - pc.x, ec.y - pc.y)
            if (dist < blastRadius && dist > 0) {
              const pushDist =
                SHIELD_DEFLECT_KNOCKBACK_BASE_PX +
                shieldLv * SHIELD_DEFLECT_KNOCKBACK_PER_LEVEL_PX
              if (!enemy.isKnockbackImmune) {
                enemy.x += ((ec.x - pc.x) / dist) * pushDist
                enemy.y += ((ec.y - pc.y) / dist) * pushDist
              }
              if (shieldLv >= 2) {
                damageEnemy(enemy, shieldLv * 15, pc)
              }
            }
          }
          return true
        }
      }

      const heroDr = getHeroDamageReduction(
        player.hero?.id || 'hero_01',
        heroUpgradeLevelRef.current
      )
      const forgeheartReduction = Math.min(
        0.24,
        (upgradeLevelsRef.current['upg_a3_04'] || 0) * 0.048
      )
      const dmgReduction = Math.min(
        0.85,
        equippedBonusesRef.current.damageReduction +
          masteryBonusesRef.current.damageReduction +
          skillTreeBonusesRef.current.damageReductionBonus +
          heroDr +
          forgeheartReduction
      )
      const rawIncomingDmg = Math.max(1, Math.round(amount))
      const finalIncomingDmg = Math.max(1, Math.round(amount * (1 - dmgReduction)))
      const activeRelic = equippedRelicRef.current
      if (
        activeRelic &&
        (activeRelic.id === 'rel_chrono_stasis' ||
          activeRelic.id === 'rel_crafted_eternity_core' ||
          activeRelic.id === 'rel_crafted_sovereign_matrix') &&
        relicCooldownRef.current <= 0 &&
        (player.health - finalIncomingDmg <= 0 ||
          player.health - finalIncomingDmg < player.maxHealth * 0.25)
      ) {
        const isEternity = activeRelic.id !== 'rel_chrono_stasis'
        const cdSec = activeRelic.relicCooldownSeconds || (isEternity ? 26 : 32)
        relicCooldownRef.current = cdSec
        setRelicCooldown(cdSec)
        damageBlockedRef.current += finalIncomingDmg
        player.isInvulnerable = true
        player.invulnerabilityTimer = 2.4
        player.triggerRelicPulse(0.75)
        player.heal(Math.max(1, Math.round(player.maxHealth * (isEternity ? 0.3 : 0.18))))
        setHealth(player.health)
        const pc = player.getCenter()
        const stasisRadius = isEternity ? 340 : 260
        for (const enemy of enemiesRef.current) {
          if (!enemy.isAlive || enemy.isUntargetableSeal) continue
          const ec = enemy.getCenter()
          if (Math.hypot(ec.x - pc.x, ec.y - pc.y) <= stasisRadius) {
            enemy.applyFreeze(2.4)
          }
        }
        explosionsRef.current.push({
          x: pc.x,
          y: pc.y,
          radius: stasisRadius,
          timer: 0,
          duration: 0.48,
          color: isEternity ? 'rgba(103, 232, 249, 0.58)' : 'rgba(250, 204, 21, 0.55)'
        })
        floatingTextsRef.current.push({
          x: pc.x,
          y: player.y - 18,
          text: isEternity ? 'ETERNITY STASIS!' : 'CHRONO STASIS!',
          color: isEternity ? '#67E8F9' : '#FDE047',
          timer: 1.0,
          maxTimer: 1.0
        })
        playSoundRef.current('powerup')
        return true
      }
      damageBlockedRef.current += Math.max(0, rawIncomingDmg - finalIncomingDmg)
      totalDamageTakenRef.current += finalIncomingDmg
      const killed = player.takeDamage(finalIncomingDmg)
      waveTookDamageRef.current = true
      currentDamageFreeStreakRef.current = 0
      setHealth(player.health)
      playSoundRef.current('player_hit')

      if (knockbackOrigin) {
        const pc = player.getCenter()
        const dx = pc.x - knockbackOrigin.x
        const dy = pc.y - knockbackOrigin.y
        const len = Math.hypot(dx, dy) || 1
        const ba = bossArenaRef.current
        const minX = ba ? ba.left + 16 : 0
        const maxX = ba ? ba.left + ba.width - player.width - 16 : ARENA_SIZE - player.width
        const minY = ba ? ba.top + 16 : 0
        const maxY = ba ? ba.top + ba.height - player.height - 16 : ARENA_SIZE - player.height
        player.x = Math.max(minX, Math.min(maxX, player.x + (dx / len) * 20))
        player.y = Math.max(minY, Math.min(maxY, player.y + (dy / len) * 20))
      }

      if (killed) {
        triggerEndGame(clearedWave15BossRef.current)
      }
      return true
    }

    const executeWeaponFire = (
      upg: UpgradesRow,
      player: Player,
      originCenter: { x: number; y: number },
      damageScale = 1,
      isCloneCast = false,
      cloneId?: number
    ) => {
      const pc = originCenter
      const aliveEnemies = enemiesRef.current.filter((e) => e.isAlive && !e.isUntargetableSeal)
      const lv = upgradeLevelsRef.current[upg.id] || 1
      const isLv5 = lv >= MAX_WEAPON_UPGRADE_LEVEL
      const scaledBaseDmg = Math.max(1, Math.round(upg.damage * damageScale))
      const passiveCritBonuses = getPassiveCritUpgradeBonuses(upgradeLevelsRef.current)
      const weaponCrit = getWeaponCritProfile(upg.id)
      const totalWeaponDmgMult =
        equippedBonusesRef.current.damageMultiplier +
        masteryBonusesRef.current.damageMultiplier +
        skillTreeBonusesRef.current.damageMultiplierBonus +
        passiveCritBonuses.weaponDamageMultiplierBonus
      const signatureClassMult = getHeroSignatureClassMultiplier(
        player.hero?.id || selectedHeroId || 'hero_01',
        upg.id
      )
      const weaponDmg = Math.max(1, Math.round(scaledBaseDmg * totalWeaponDmgMult * signatureClassMult))
      const meleeRadiusBonus =
        player.hero?.id === 'hero_08'
          ? getSolarReaperConfig(heroUpgradeLevelRef.current).meleeRadiusMultiplier
          : 1
      const triggerMount = (aim?: number) => {
        if (!isCloneCast) {
          player.triggerWeaponAction(upg.id, aim ?? player.facingAngle)
        }
      }

      // Nearest target within 620px
      let nearest: Enemy | null = null
      let nearestDist = 620
      for (const e of aliveEnemies) {
        const ec = e.getCenter()
        const d = Math.hypot(ec.x - pc.x, ec.y - pc.y)
        if (d < nearestDist) {
          nearestDist = d
          nearest = e
        }
      }

      switch (upg.id) {
        case 'wpn_rusty_pistol': {
          if (!nearest) return
          const ec = nearest.getCenter()
          const baseAngle = Math.atan2(ec.y - pc.y, ec.x - pc.x)
          const count = isLv5 ? 3 : lv >= 3 ? 2 : 1
          const span = (count - 1) * 0.2
          for (let i = 0; i < count; i++) {
            const off = count === 1 ? 0 : -span / 2 + (i / (count - 1)) * span
            const a = baseAngle + off
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: 8,
                height: 8,
                speed: 300 + lv * 18,
                direction: { x: Math.cos(a), y: Math.sin(a) },
                damage: weaponDmg,
                color: '#9CA3AF',
                maxLifetime: 0.9,
                maxPierces: isLv5 ? 1 : 0,
                type: 'Basic'
              })
            )
          }
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_misfire_coil': {
          if (!nearest) return
          const range = 135 + lv * 22
          const maxTargets = lv
          const targets = [...aliveEnemies]
            .map((e) => ({
              enemy: e,
              dist: Math.hypot(e.getCenter().x - pc.x, e.getCenter().y - pc.y)
            }))
            .filter((item) => item.dist <= range)
            .sort((a, b) => a.dist - b.dist)
            .slice(0, maxTargets)
          if (targets.length === 0) return
          const points: Array<{ x: number; y: number }> = [pc]
          for (const t of targets) {
            points.push(t.enemy.getCenter())
            damageEnemy(t.enemy, weaponDmg, pc)
          }
          attackEffectsRef.current.push({
            kind: 'lightning',
            points,
            color: '#F87171',
            timer: 0,
            duration: 0.18
          })
          triggerMount(Math.atan2(targets[0].enemy.getCenter().y - pc.y, targets[0].enemy.getCenter().x - pc.x))
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_bent_launcher': {
          if (!nearest) return
          const ec = nearest.getCenter()
          const baseAngle = Math.atan2(ec.y - pc.y, ec.x - pc.x)
          const count = isLv5 ? 3 : lv >= 3 ? 2 : 1
          const span = (count - 1) * 0.28
          for (let i = 0; i < count; i++) {
            const off = count === 1 ? 0 : -span / 2 + (i / (count - 1)) * span
            const a = baseAngle + off
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: 11,
                height: 11,
                speed: 280 + lv * 18,
                direction: { x: Math.cos(a), y: Math.sin(a) },
                damage: weaponDmg,
                color: '#F87171',
                type: 'Rocket',
                explosionRadius: 32 + lv * 8
              })
            )
          }
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_pulse_carbine': {
          if (!nearest) return
          const ec = nearest.getCenter()
          const baseAngle = Math.atan2(ec.y - pc.y, ec.x - pc.x)
          const count = Math.min(5, 1 + lv)
          const span = (count - 1) * 0.1
          for (let i = 0; i < count; i++) {
            const off = count === 1 ? 0 : -span / 2 + (i / (count - 1)) * span
            const a = baseAngle + off
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: 10,
                height: 8,
                speed: 480 + lv * 22,
                direction: { x: Math.cos(a), y: Math.sin(a) },
                damage: weaponDmg,
                color: '#E2E8F0',
                type: isLv5 ? 'Laser' : 'Basic',
                maxPierces: isLv5 ? 2 : lv >= 4 ? 1 : 0
              })
            )
          }
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_plasma_lance': {
          if (!nearest) return
          const ec = nearest.getCenter()
          const baseAngle = Math.atan2(ec.y - pc.y, ec.x - pc.x)
          const count = lv
          const span = (count - 1) * 0.12
          for (let i = 0; i < count; i++) {
            const off = count === 1 ? 0 : -span / 2 + (i / (count - 1)) * span
            const a = baseAngle + off
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: 18 + lv * 1.5,
                height: 8,
                speed: 580 + lv * 28,
                direction: { x: Math.cos(a), y: Math.sin(a) },
                damage: weaponDmg,
                color: isLv5 ? '#FFD700' : '#00F0FF',
                maxLifetime: 1.0,
                maxPierces: 3 + lv,
                type: 'Laser'
              })
            )
          }
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_nova_hammer': {
          const targetCenter = nearest ? nearest.getCenter() : pc
          const radius = 95 + lv * 20
          const slams = isLv5
            ? [
                targetCenter,
                { x: targetCenter.x - 85, y: targetCenter.y + 55 },
                { x: targetCenter.x + 85, y: targetCenter.y - 55 }
              ]
            : lv >= 3
              ? [
                  { x: targetCenter.x - 45, y: targetCenter.y },
                  { x: targetCenter.x + 45, y: targetCenter.y }
                ]
              : [targetCenter]
          for (const slam of slams) {
            explosionsRef.current.push({
              x: slam.x,
              y: slam.y,
              radius,
              timer: 0,
              duration: 0.36,
              color: isLv5 ? 'rgba(255, 215, 0, 0.58)' : 'rgba(245, 158, 11, 0.48)'
            })
            for (const e of aliveEnemies) {
              if (Math.hypot(e.getCenter().x - slam.x, e.getCenter().y - slam.y) <= radius + e.width / 2) {
                damageEnemy(e, weaponDmg, slam)
              }
            }
          }
          triggerMount(nearest ? Math.atan2(targetCenter.y - pc.y, targetCenter.x - pc.x) : player.facingAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_storm_glaive': {
          if (!nearest) return
          const ec = nearest.getCenter()
          const baseAngle = Math.atan2(ec.y - pc.y, ec.x - pc.x)
          const offsets = isLv5 ? [-0.35, 0, 0.35] : lv >= 3 ? [-0.2, 0.2] : [0]
          const hellforgeActive = activeEvolutionIdsRef.current.has('evo_hellforge_sawstorm')
          for (const off of offsets) {
            const a = baseAngle + off
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: 18 + lv * 2,
                height: 18 + lv * 2,
                speed: Math.round((380 + lv * 24) * (hellforgeActive ? 1.25 : 1)),
                direction: { x: Math.cos(a), y: Math.sin(a) },
                damage: Math.round(weaponDmg * (hellforgeActive ? 1.35 : 1)),
                color: isLv5 ? '#FFD700' : hellforgeActive ? '#FB923C' : '#38BDF8',
                type: 'Sawblade',
                maxBounces: 7 + lv * 2,
                maxPierces: 3 + lv
              })
            )
          }
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_chrono_gatling': {
          if (!nearest) return
          const ec = nearest.getCenter()
          const baseAngle = Math.atan2(ec.y - pc.y, ec.x - pc.x)
          const roundCount = 2 + lv
          const span = 0.22 + lv * 0.03
          for (let i = 0; i < roundCount; i++) {
            const off = -span / 2 + (i / (roundCount - 1)) * span
            const a = baseAngle + off
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: isLv5 ? 14 : 10 + lv,
                height: 6,
                speed: 620 + lv * 25,
                direction: { x: Math.cos(a), y: Math.sin(a) },
                damage: weaponDmg,
                color: isLv5 ? '#FFD700' : '#A855F7',
                type: 'Laser',
                maxLifetime: 0.9,
                maxPierces: isLv5 ? 3 : lv >= 3 ? 2 : 1
              })
            )
          }
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_abyss_beam': {
          const startAngle = nearest
            ? Math.atan2(nearest.getCenter().y - pc.y, nearest.getCenter().x - pc.x) - 0.6
            : Math.random() * Math.PI * 2
          const beamCount = isLv5 ? 4 : lv >= 4 ? 3 : 2
          for (let i = 0; i < beamCount; i++) {
              activeBeamsRef.current.push({
              angle: startAngle + (i / beamCount) * Math.PI * 2,
              angularSpeed: 2.7 + lv * 0.45,
              length: 245 + lv * 35,
              damage: weaponDmg,
              timer: 0,
              duration: 1.35 + lv * 0.22,
              hitCooldowns: new Map(),
              cloneId,
              originX: pc.x,
              originY: pc.y,
              color: isCloneCast ? '#C084FC' : undefined,
              critChanceBonus: weaponCrit.critChanceBonus,
              critDamageBonus: weaponCrit.critDamageBonus
            })
          }
          triggerMount(nearest ? Math.atan2(nearest.getCenter().y - pc.y, nearest.getCenter().x - pc.x) : startAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_celestial_swarm': {
          const missileCount = 3 + lv
          for (let i = 0; i < missileCount; i++) {
            const spread = (i / missileCount) * Math.PI * 2
            const target = aliveEnemies.length > 0 ? aliveEnemies[i % aliveEnemies.length] : null
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: 15 + lv,
                height: 15 + lv,
                speed: 440 + lv * 22,
                direction: { x: Math.cos(spread), y: Math.sin(spread) },
                damage: weaponDmg,
                color: isLv5 ? '#FFD700' : '#F472B6',
                type: 'Rocket',
                maxLifetime: 1.8,
                explosionRadius: 70 + lv * 10,
                homingTarget: target ? target.getCenter() : null,
                homingStrength: target ? 6.5 : 0
              })
            )
          }
          triggerMount(nearest ? Math.atan2(nearest.getCenter().y - pc.y, nearest.getCenter().x - pc.x) : player.facingAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_arcane_prism_tome': {
          const boltCount = isLv5 ? 8 : 3 + lv
          const baseAngle = nearest
            ? Math.atan2(nearest.getCenter().y - pc.y, nearest.getCenter().x - pc.x)
            : player.facingAngle
          for (let i = 0; i < boltCount; i++) {
            const spread = (i / boltCount) * Math.PI * 2 + baseAngle
            const target = aliveEnemies.length > 0 ? aliveEnemies[i % aliveEnemies.length] : null
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x + Math.cos(spread) * 18,
                y: pc.y + Math.sin(spread) * 18,
                width: 14 + lv,
                height: 10 + lv * 0.5,
                speed: 470 + lv * 24,
                direction: { x: Math.cos(spread), y: Math.sin(spread) },
                damage: weaponDmg,
                color: i % 2 === 0 ? '#C084FC' : '#67E8F9',
                type: 'Spear',
                maxLifetime: 1.65,
                maxPierces: lv >= 3 ? 3 : 1,
                explosionRadius: 48 + lv * 10,
                homingTarget: target ? target.getCenter() : null,
                homingStrength: target ? 7.2 : 0,
                critChanceBonus: weaponCrit.critChanceBonus,
                critDamageBonus: weaponCrit.critDamageBonus
              })
            )
          }
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_solar_astrolabe_staff': {
          const pillarCount = isLv5 ? 6 : lv >= 4 ? 5 : lv >= 3 ? 4 : 3
          const targetCenter = nearest
            ? nearest.getCenter()
            : { x: pc.x + Math.cos(player.facingAngle) * 180, y: pc.y + Math.sin(player.facingAngle) * 180 }
          for (let p = 0; p < pillarCount; p++) {
            const angle = (p / pillarCount) * Math.PI * 2 + timeSurvivedRef.current * 0.35
            const ringDist = p === 0 ? 0 : 72 + lv * 8
            const px = targetCenter.x + Math.cos(angle) * ringDist
            const py = targetCenter.y + Math.sin(angle) * ringDist
            meteorsRef.current.push({
              targetX: px,
              targetY: py,
              radius: 92 + lv * 14,
              timer: -p * 0.06,
              impactTime: 0.28,
              damage: weaponDmg,
              isLv5,
              isCloneCast
            })
            attackEffectsRef.current.push({
              kind: 'holy_nova',
              x: px,
              y: py,
              radius: 78 + lv * 10,
              color: '#FACC15',
              secondaryColor: '#FB923C',
              timer: 0,
              duration: 0.48
            })
          }
          if (lv >= 2) {
            const spearCount = isLv5 ? 8 : Math.min(6, 2 + lv)
            for (let s = 0; s < spearCount; s++) {
              const a = (s / spearCount) * Math.PI * 2
              playerProjectilesRef.current.push(
                new Projectile({
                  x: targetCenter.x,
                  y: targetCenter.y,
                  width: 15,
                  height: 9,
                  speed: 560,
                  direction: { x: Math.cos(a), y: Math.sin(a) },
                  damage: Math.max(1, Math.round(weaponDmg * 0.62)),
                  color: s % 2 === 0 ? '#FDE047' : '#FB923C',
                  type: 'Spear',
                  maxLifetime: 1.15,
                  maxPierces: 4,
                  critChanceBonus: weaponCrit.critChanceBonus,
                  critDamageBonus: weaponCrit.critDamageBonus
                })
              )
            }
          }
          triggerMount(Math.atan2(targetCenter.y - pc.y, targetCenter.x - pc.x))
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_abyssal_comet_scepter': {
          const cometCount = isLv5 ? 4 : lv >= 3 ? 3 : 2
          const targetCenter = nearest
            ? nearest.getCenter()
            : { x: pc.x + Math.cos(player.facingAngle) * 190, y: pc.y + Math.sin(player.facingAngle) * 190 }
          for (let c = 0; c < cometCount; c++) {
            const angle = (c / cometCount) * Math.PI * 2 + 0.4
            const tx = targetCenter.x + (c === 0 ? 0 : Math.cos(angle) * 68)
            const ty = targetCenter.y + (c === 0 ? 0 : Math.sin(angle) * 68)
            meteorsRef.current.push({
              targetX: tx,
              targetY: ty,
              radius: 108 + lv * 14,
              timer: -c * 0.08,
              impactTime: 0.3,
              damage: weaponDmg,
              isLv5,
              isCloneCast,
              isChronos: true
            })
            if (voidVorticesRef.current.length >= 10) {
              voidVorticesRef.current.shift()
            }
            voidVorticesRef.current.push({
              x: tx,
              y: ty,
              radius: 112 + lv * 16,
              timer: 0,
              duration: 1.55 + lv * 0.14,
              damage: Math.max(1, Math.round(weaponDmg * 0.65)),
              isLv5
            })
          }
          if (lv >= 2) {
            const shardCount = isLv5 ? 8 : lv >= 4 ? 6 : 4
            for (let s = 0; s < shardCount; s++) {
              const a = (s / shardCount) * Math.PI * 2
              const lock = aliveEnemies.length > 0 ? aliveEnemies[s % aliveEnemies.length] : null
              playerProjectilesRef.current.push(
                new Projectile({
                  x: targetCenter.x,
                  y: targetCenter.y,
                  width: 14,
                  height: 10,
                  speed: 520,
                  direction: { x: Math.cos(a), y: Math.sin(a) },
                  damage: Math.max(1, Math.round(weaponDmg * 0.58)),
                  color: s % 2 === 0 ? '#A855F7' : '#E879F9',
                  type: 'Spear',
                  maxLifetime: 1.45,
                  maxPierces: 3,
                  homingTarget: lock ? lock.getCenter() : null,
                  homingStrength: lock ? 6.8 : 0,
                  critChanceBonus: weaponCrit.critChanceBonus,
                  critDamageBonus: weaponCrit.critDamageBonus
                })
              )
            }
          }
          triggerMount(Math.atan2(targetCenter.y - pc.y, targetCenter.x - pc.x))
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_crafted_starforge_grimoire': {
          const meteorCount = isLv5 ? 6 : Math.min(5, 2 + lv)
          const targetCenter = nearest
            ? nearest.getCenter()
            : { x: pc.x + Math.cos(player.facingAngle) * 175, y: pc.y + Math.sin(player.facingAngle) * 175 }
          for (let m = 0; m < meteorCount; m++) {
            const a = (m / meteorCount) * Math.PI * 2
            const mx = targetCenter.x + (m === 0 ? 0 : Math.cos(a) * 66)
            const my = targetCenter.y + (m === 0 ? 0 : Math.sin(a) * 66)
            meteorsRef.current.push({
              targetX: mx,
              targetY: my,
              radius: 102 + lv * 15,
              timer: -m * 0.06,
              impactTime: 0.27,
              damage: weaponDmg,
              isLv5,
              isCloneCast
            })
          }
          attackEffectsRef.current.push({
            kind: 'brimstone_burst',
            x: targetCenter.x,
            y: targetCenter.y,
            radius: 110 + lv * 16,
            color: '#FACC15',
            secondaryColor: '#C084FC',
            timer: 0,
            duration: 0.52
          })
          const starBolts = isLv5 ? 10 : 2 + lv * 2
          for (let b = 0; b < starBolts; b++) {
            const a = (b / starBolts) * Math.PI * 2
            const lock = aliveEnemies.length > 0 ? aliveEnemies[b % aliveEnemies.length] : null
            playerProjectilesRef.current.push(
              new Projectile({
                x: targetCenter.x,
                y: targetCenter.y,
                width: 15,
                height: 11,
                speed: 550,
                direction: { x: Math.cos(a), y: Math.sin(a) },
                damage: Math.max(1, Math.round(weaponDmg * 0.6)),
                color: b % 2 === 0 ? '#FACC15' : '#C084FC',
                type: 'Spear',
                maxLifetime: 1.5,
                maxPierces: 4,
                explosionRadius: 42 + lv * 6,
                homingTarget: lock ? lock.getCenter() : null,
                homingStrength: lock ? 6.5 : 0,
                critChanceBonus: weaponCrit.critChanceBonus,
                critDamageBonus: weaponCrit.critDamageBonus
              })
            )
          }
          triggerMount(Math.atan2(targetCenter.y - pc.y, targetCenter.x - pc.x))
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_cryo_railgun': {
          if (!nearest) return
          const ec = nearest.getCenter()
          const baseAngle = Math.atan2(ec.y - pc.y, ec.x - pc.x)
          const barrelCount = isLv5 ? 3 : lv >= 3 ? 2 : 1
          const span = (barrelCount - 1) * 0.14
          for (let i = 0; i < barrelCount; i++) {
            const off = barrelCount === 1 ? 0 : -span / 2 + (i / (barrelCount - 1)) * span
            const a = baseAngle + off
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: 22 + lv * 2,
                height: 10,
                speed: 680 + lv * 26,
                direction: { x: Math.cos(a), y: Math.sin(a) },
                damage: weaponDmg,
                color: isLv5 ? '#E0F2FE' : '#38BDF8',
                maxLifetime: 1.05,
                maxPierces: 4 + lv + (isLv5 ? 1 : 0),
                explosionRadius: 34 + lv * 8,
                critChanceBonus: weaponCrit.critChanceBonus,
                critDamageBonus: weaponCrit.critDamageBonus,
                type: 'IceShard'
              })
            )
          }
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_permafrost_spire': {
          if (!nearest) return
          const ec = nearest.getCenter()
          const baseAngle = Math.atan2(ec.y - pc.y, ec.x - pc.x)
          const count = isLv5 ? 3 : lv >= 3 ? 2 : 1
          const span = (count - 1) * 0.18
          const freezeDuration = 1.5 + (lv - 1) * 0.15
          for (let i = 0; i < count; i++) {
            const off = count === 1 ? 0 : -span / 2 + (i / (count - 1)) * span
            const a = baseAngle + off
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: 18 + lv * 2,
                height: 14 + lv,
                speed: 560 + lv * 26,
                direction: { x: Math.cos(a), y: Math.sin(a) },
                damage: weaponDmg,
                color: isLv5 ? '#E0F2FE' : '#38BDF8',
                maxLifetime: 1.05,
                maxPierces: 3 + lv,
                explosionRadius: 52 + lv * 12,
                explodeAtEnd: true,
                freezeDuration,
                type: 'IceShard'
              })
            )
          }
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_solar_flail': {
          // Legendary Solar Flare Flail: Launches spinning spiked solar mace(s) on a molten chain
          // toward enemies, erupting into a fire AoE ONLY at full extension before whipping back.
          const targetCenter = nearest ? nearest.getCenter() : null
          const baseAngle = targetCenter
            ? Math.atan2(targetCenter.y - pc.y, targetCenter.x - pc.x)
            : player.facingAngle
          const flailCount = isLv5 ? 3 : lv >= 3 ? 2 : 1
          const spreadSpan = flailCount === 1 ? 0 : flailCount === 2 ? 0.55 : 0.78
          const targetDist = targetCenter ? Math.hypot(targetCenter.x - pc.x, targetCenter.y - pc.y) : 230
          const reach = Math.max(190, Math.min(360, targetDist + 65 + lv * 18))
          const burnDamage = Math.max(isCloneCast ? 5 : 10, Math.round(weaponDmg * 0.42))
          const burnRadius = 64 + lv * 16
          const burnDuration = 2.6 + lv * 0.35

          for (let f = 0; f < flailCount; f++) {
            const offset =
              flailCount === 1 ? 0 : -spreadSpan / 2 + (f / (flailCount - 1)) * spreadSpan
            const launchAngle = baseAngle + offset
            solarFlailsRef.current.push({
              x: pc.x,
              y: pc.y,
              originX: pc.x,
              originY: pc.y,
              angle: launchAngle,
              maxDistance: reach,
              traveled: 0,
              phase: 'outbound',
              apexTimer: 0,
              apexDuration: 0.2,
              speed: 620 + lv * 34,
              spinAngle: f * 1.4,
              headRadius: 22 + lv * 3.2,
              damage: weaponDmg,
              burnDamage,
              burnRadius,
              burnDuration,
              isLv5,
              isCloneCast,
              cloneId,
              trailDropDist: 0,
              critChanceBonus: weaponCrit.critChanceBonus,
              critDamageBonus: weaponCrit.critDamageBonus,
              hitCooldowns: new Map(),
              timer: 0,
              trail: [{ x: pc.x, y: pc.y }]
            })
          }

          explosionsRef.current.push({
            x: pc.x,
            y: pc.y,
            radius: 44 + lv * 6,
            timer: 0,
            duration: 0.22,
            color: isCloneCast ? 'rgba(192, 132, 252, 0.55)' : 'rgba(251, 146, 60, 0.65)'
          })
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_crimson_railblade': {
          // Rare Crimson Precision Edge: high-crit mono-edge slash + piercing crimson wave projectile
          const targetCenter = nearest ? nearest.getCenter() : null
          const baseAngle = targetCenter
            ? Math.atan2(targetCenter.y - pc.y, targetCenter.x - pc.x)
            : player.facingAngle
          const cleaveRadius = Math.round((112 + lv * 16) * meleeRadiusBonus)
          attackEffectsRef.current.push({
            kind: 'slash',
            x: pc.x,
            y: pc.y,
            angle: baseAngle,
            radius: cleaveRadius,
            color: isCloneCast ? '#C084FC' : isLv5 ? '#FFD700' : '#FF2E43',
            timer: 0,
            duration: 0.26
          })
          for (const e of aliveEnemies) {
            if (Math.hypot(e.getCenter().x - pc.x, e.getCenter().y - pc.y) <= cleaveRadius + e.width / 2) {
              damageEnemy(e, weaponDmg, pc, {
                critChanceBonus: weaponCrit.critChanceBonus,
                critDamageBonus: weaponCrit.critDamageBonus
              })
            }
          }
          const waveCount = isLv5 ? 3 : lv >= 3 ? 2 : 1
          const waveSpan = waveCount === 1 ? 0 : (waveCount - 1) * 0.24
          for (let i = 0; i < waveCount; i++) {
            const off = waveCount === 1 ? 0 : -waveSpan / 2 + (i / (waveCount - 1)) * waveSpan
            const a = baseAngle + off
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: 18 + lv * 1.5,
                height: 12,
                speed: 560 + lv * 22,
                direction: { x: Math.cos(a), y: Math.sin(a) },
                damage: Math.max(1, Math.round(weaponDmg * 0.85)),
                color: isLv5 ? '#FFD700' : '#FF2E43',
                maxLifetime: 0.72,
                maxPierces: 3 + lv,
                critChanceBonus: weaponCrit.critChanceBonus,
                critDamageBonus: weaponCrit.critDamageBonus,
                type: 'ChronoBlade'
              })
            )
          }
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_phantom_sniper': {
          // Epic Deadeye Phantom Railrifle: hyper-velocity piercing bolts with extreme crit chance
          if (!nearest) return
          const ec = nearest.getCenter()
          const baseAngle = Math.atan2(ec.y - pc.y, ec.x - pc.x)
          const boltCount = isLv5 ? 3 : lv >= 4 ? 2 : 1
          const span = boltCount === 1 ? 0 : (boltCount - 1) * 0.1
          for (let i = 0; i < boltCount; i++) {
            const off = boltCount === 1 ? 0 : -span / 2 + (i / (boltCount - 1)) * span
            const a = baseAngle + off
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: 24 + lv * 2,
                height: 7,
                speed: 820 + lv * 35,
                direction: { x: Math.cos(a), y: Math.sin(a) },
                damage: weaponDmg,
                color: isLv5 ? '#FFD700' : '#F43F5E',
                maxLifetime: 1.15,
                maxPierces: 4 + lv * 2,
                critChanceBonus: weaponCrit.critChanceBonus,
                critDamageBonus: weaponCrit.critDamageBonus,
                type: 'Laser'
              })
            )
          }
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_crafted_aegis_commander': {
          if (!nearest) return
          const ec = nearest.getCenter()
          const baseAngle = Math.atan2(ec.y - pc.y, ec.x - pc.x)
          const boltCount = 2 + lv // 3 -> 4 -> 5 -> 6 -> 7 rapid redline bolts
          const span = (boltCount - 1) * 0.085
          for (let i = 0; i < boltCount; i++) {
            const off = -span / 2 + (i / (boltCount - 1)) * span
            const a = baseAngle + off
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: 20 + lv,
                height: 7,
                speed: 740 + lv * 28,
                direction: { x: Math.cos(a), y: Math.sin(a) },
                damage: Math.round(weaponDmg * 0.88),
                color: isLv5 ? '#FFD700' : '#F87171',
                maxLifetime: 0.95,
                maxPierces: isLv5 ? 4 : lv >= 3 ? 3 : 2,
                critChanceBonus: weaponCrit.critChanceBonus,
                critDamageBonus: weaponCrit.critDamageBonus,
                type: 'Laser'
              })
            )
          }

          const volleyIndex = isCloneCast
            ? aegisVolleyCountRef.current
            : ++aegisVolleyCountRef.current
          if (volleyIndex % 3 === 0) {
            const rocketCount = isLv5 ? 3 : lv >= 3 ? 2 : 1
            for (let r = 0; r < rocketCount; r++) {
              const rAngle = baseAngle + (r - (rocketCount - 1) / 2) * 0.28
              playerProjectilesRef.current.push(
                new Projectile({
                  x: pc.x,
                  y: pc.y,
                  width: 15 + lv,
                  height: 15 + lv,
                  speed: 520 + lv * 25,
                  direction: { x: Math.cos(rAngle), y: Math.sin(rAngle) },
                  damage: Math.round(weaponDmg * 1.45),
                  color: isLv5 ? '#FFD700' : '#FB7185',
                  type: 'Rocket',
                  maxLifetime: 1.55,
                  explosionRadius: 72 + lv * 12,
                  homingTarget: ec,
                  homingStrength: 7.5,
                  critChanceBonus: weaponCrit.critChanceBonus,
                  critDamageBonus: weaponCrit.critDamageBonus
                })
              )
            }
          }
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_crafted_emerald_prism_monarch': {
          const targetCenter = nearest ? nearest.getCenter() : null
          const baseAngle = targetCenter
            ? Math.atan2(targetCenter.y - pc.y, targetCenter.x - pc.x)
            : player.facingAngle
          const glaiveOffsets = isLv5 ? [-0.34, 0, 0.34] : lv >= 3 ? [-0.18, 0.18] : [0]
          for (const off of glaiveOffsets) {
            const a = baseAngle + off
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: 22 + lv * 2,
                height: 22 + lv * 2,
                speed: 470 + lv * 28,
                direction: { x: Math.cos(a), y: Math.sin(a) },
                damage: weaponDmg,
                color: isLv5 ? '#FDE047' : '#10B981',
                type: 'Sawblade',
                maxLifetime: 1.9,
                maxBounces: 9 + lv * 2,
                maxPierces: 5 + lv,
                critChanceBonus: weaponCrit.critChanceBonus,
                critDamageBonus: weaponCrit.critDamageBonus
              })
            )
          }

          // Sweeping Emerald Monarch laser beams
          const beamCount = isLv5 ? 3 : lv >= 3 ? 2 : 1
          const startBeamAngle = baseAngle - 0.55
          for (let b = 0; b < beamCount; b++) {
            if (activeBeamsRef.current.length >= 10) {
              activeBeamsRef.current.shift()
            }
            activeBeamsRef.current.push({
              angle: startBeamAngle + (b / beamCount) * Math.PI * 2,
              angularSpeed: 3.1 + lv * 0.4,
              length: 215 + lv * 37,
              damage: Math.max(1, Math.round(weaponDmg * 0.78)),
              timer: 0,
              duration: 0.72 + lv * 0.1,
              hitCooldowns: new Map(),
              cloneId,
              originX: pc.x,
              originY: pc.y,
              color: isCloneCast ? '#C084FC' : isLv5 ? '#FDE047' : '#10B981',
              critChanceBonus: weaponCrit.critChanceBonus,
              critDamageBonus: weaponCrit.critDamageBonus
            })
          }
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_crafted_astral_vortex_colossus': {
          const targetCenter = nearest
            ? nearest.getCenter()
            : {
                x: pc.x + Math.cos(player.facingAngle) * 240,
                y: pc.y + Math.sin(player.facingAngle) * 240
              }
          const baseAngle = Math.atan2(targetCenter.y - pc.y, targetCenter.x - pc.x)
          const shellCount = isLv5 ? 3 : lv >= 3 ? 2 : 1
          const span = (shellCount - 1) * 0.24
          for (let i = 0; i < shellCount; i++) {
            const off = shellCount === 1 ? 0 : -span / 2 + (i / (shellCount - 1)) * span
            const a = baseAngle + off
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: 22 + lv * 2,
                height: 22 + lv * 2,
                speed: 455 + lv * 26,
                direction: { x: Math.cos(a), y: Math.sin(a) },
                damage: Math.round(weaponDmg * 1.15),
                color: isLv5 ? '#E0F2FE' : '#38BDF8',
                maxLifetime: 1.05,
                maxPierces: lv >= 3 ? 2 : 1,
                explosionRadius: 96 + lv * 14,
                explodeAtEnd: true,
                critChanceBonus: weaponCrit.critChanceBonus,
                critDamageBonus: weaponCrit.critDamageBonus,
                type: 'FrostOrb'
              })
            )
          }

          const vortexCenters = isLv5
            ? [
                { x: targetCenter.x - 68, y: targetCenter.y },
                { x: targetCenter.x + 68, y: targetCenter.y }
              ]
            : [targetCenter]
          for (const vc of vortexCenters) {
            if (voidVorticesRef.current.length >= 8) {
              voidVorticesRef.current.shift()
            }
            voidVorticesRef.current.push({
              x: vc.x,
              y: vc.y,
              radius: 95 + lv * 20,
              timer: 0,
              duration: 1.9 + lv * 0.14,
              damage: Math.max(1, Math.round(weaponDmg * 0.92)),
              isLv5
            })
          }
          attackEffectsRef.current.push({
            kind: 'synergy_burst',
            x: targetCenter.x,
            y: targetCenter.y,
            color: isCloneCast ? '#C084FC' : '#38BDF8',
            secondaryColor: '#E0F2FE',
            timer: 0,
            duration: 0.48
          })
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_crafted_prismstorm_lance': {
          const targetCenter = nearest?.getCenter()
          const baseAngle = targetCenter
            ? Math.atan2(targetCenter.y - pc.y, targetCenter.x - pc.x)
            : player.facingAngle
          const boltCount = isLv5 ? 7 : 2 + lv // 3 -> 4 -> 5 -> 6 -> 7 ricochet spears
          for (let i = 0; i < boltCount; i++) {
            const spread = (i - (boltCount - 1) / 2) * 0.1
            const angle = baseAngle + spread
            const isCenter = i === Math.floor(boltCount / 2)
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: 24 + lv,
                height: 10,
                speed: 820 + lv * 26,
                direction: { x: Math.cos(angle), y: Math.sin(angle) },
                damage: Math.round(weaponDmg * (isCenter ? 1.3 : 0.85)),
                color: i % 2 === 0 ? '#34D399' : '#FDE047',
                maxLifetime: 1.4,
                maxPierces: 3 + lv * 2,
                maxBounces: isLv5 ? 4 : lv >= 3 ? 3 : 2,
                critChanceBonus: weaponCrit.critChanceBonus,
                critDamageBonus: weaponCrit.critDamageBonus,
                type: 'Spear'
              })
            )
          }

          // Prism lightning arc jumping across nearby threats
          const chainCount = isLv5 ? 8 : 2 + lv
          const arcTargets = aliveEnemies
            .map((e) => ({
              enemy: e,
              dist: Math.hypot(e.getCenter().x - pc.x, e.getCenter().y - pc.y)
            }))
            .filter((entry) => entry.dist <= 390 + lv * 22)
            .sort((a, b) => a.dist - b.dist)
            .slice(0, chainCount)
          if (arcTargets.length > 0) {
            const pts: Array<{ x: number; y: number }> = [pc]
            const arcDmg = Math.max(1, Math.round(weaponDmg * 0.78))
            for (const target of arcTargets) {
              pts.push(target.enemy.getCenter())
              damageEnemy(target.enemy, arcDmg, pc, {
                color: '#6EE7B7',
                critChanceBonus: weaponCrit.critChanceBonus,
                critDamageBonus: weaponCrit.critDamageBonus
              })
            }
            attackEffectsRef.current.push({
              kind: 'lightning',
              points: pts,
              color: isCloneCast ? '#C084FC' : isLv5 ? '#FDE047' : '#34D399',
              timer: 0,
              duration: 0.24
            })
          }
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_crafted_ember_railbow': {
          const targetCenter = nearest?.getCenter()
          const baseAngle = targetCenter
            ? Math.atan2(targetCenter.y - pc.y, targetCenter.x - pc.x)
            : player.facingAngle
          const arrowCount = isLv5 ? 5 : Math.min(4, 1 + Math.ceil(lv * 0.75))
          const span = arrowCount > 1 ? 0.14 * (arrowCount - 1) : 0
          for (let i = 0; i < arrowCount; i++) {
            const offset = arrowCount === 1 ? 0 : -span / 2 + (i / (arrowCount - 1)) * span
            const angle = baseAngle + offset
            const isCenter = i === Math.floor(arrowCount / 2)
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: 26 + lv * 2,
                height: 9 + (isCenter ? 2 : 0),
                speed: 880 + lv * 28,
                direction: { x: Math.cos(angle), y: Math.sin(angle) },
                damage: Math.round(weaponDmg * (isCenter ? 1.28 : 0.9)),
                color: isCenter ? '#FEF08A' : '#FB923C',
                maxLifetime: 1.45,
                maxPierces: isLv5 ? 14 : 6 + lv * 2,
                explosionRadius: isLv5 || lv >= 2 ? 78 + lv * 10 : 0,
                critChanceBonus: weaponCrit.critChanceBonus,
                critDamageBonus: weaponCrit.critDamageBonus,
                type: 'Spear'
              })
            )
          }
          if (targetCenter && (lv >= 2 || isLv5)) {
            explosionsRef.current.push({
              x: targetCenter.x,
              y: targetCenter.y,
              radius: 72 + lv * 12,
              timer: 0,
              duration: 0.28,
              color: '#FB923C'
            })
          }
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_crafted_singularity_ballista': {
          const targetCenter = nearest?.getCenter()
          const baseAngle = targetCenter
            ? Math.atan2(targetCenter.y - pc.y, targetCenter.x - pc.x)
            : player.facingAngle
          const boltCount = isLv5 ? 5 : Math.min(4, 1 + lv)
          const span = boltCount > 1 ? 0.16 * (boltCount - 1) : 0
          for (let i = 0; i < boltCount; i++) {
            const offset = boltCount === 1 ? 0 : -span / 2 + (i / (boltCount - 1)) * span
            const angle = baseAngle + offset
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: 28 + lv * 2,
                height: 12,
                speed: 780 + lv * 24,
                direction: { x: Math.cos(angle), y: Math.sin(angle) },
                damage: Math.round(weaponDmg * (i === Math.floor(boltCount / 2) ? 1.32 : 0.92)),
                color: i % 2 === 0 ? '#38BDF8' : '#C084FC',
                maxLifetime: 1.55,
                maxPierces: isLv5 ? 16 : 8 + lv * 2,
                explosionRadius: 96 + lv * 12,
                critChanceBonus: weaponCrit.critChanceBonus,
                critDamageBonus: weaponCrit.critDamageBonus,
                type: 'Spear'
              })
            )
          }
          const shardCount = isLv5 ? 8 : lv >= 2 ? 3 + lv : 0
          for (let i = 0; i < shardCount; i++) {
            const sAngle = baseAngle + (i / Math.max(1, shardCount)) * Math.PI * 2
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: 11,
                height: 7,
                speed: 560,
                direction: { x: Math.cos(sAngle), y: Math.sin(sAngle) },
                damage: Math.max(1, Math.round(weaponDmg * 0.42)),
                color: '#A855F7',
                maxLifetime: 1.4,
                maxPierces: 3,
                homingTarget: nearest ?? undefined,
                homingStrength: 5.2,
                critChanceBonus: weaponCrit.critChanceBonus,
                critDamageBonus: weaponCrit.critDamageBonus,
                type: 'Laser'
              })
            )
          }
          if (targetCenter) {
            const wellCount = isLv5 ? 3 : 1
            for (let w = 0; w < wellCount; w++) {
              const offset = w === 0 ? 0 : (w === 1 ? -1 : 1) * 90
              voidVorticesRef.current.push({
                x: targetCenter.x + Math.cos(baseAngle + Math.PI / 2) * offset,
                y: targetCenter.y + Math.sin(baseAngle + Math.PI / 2) * offset,
                radius: 95 + lv * 14,
                damage: Math.max(1, Math.round(weaponDmg * 0.45)),
                duration: 2.0 + lv * 0.2,
                timer: 0,
                isLv5
              })
            }
          }
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_crafted_astral_scourge':
        case 'wpn_crafted_astral_tempest': {
          const isTempestPike = upg.id === 'wpn_crafted_astral_tempest'
          const targetCenter = nearest?.getCenter()
          const baseAngle = targetCenter
            ? Math.atan2(targetCenter.y - pc.y, targetCenter.x - pc.x)
            : player.facingAngle

          const spikeCount = isTempestPike ? 12 + lv : 8 + Math.min(3, lv - 1)
          const waveCount = isTempestPike
            ? isLv5
              ? 5
              : lv >= 3
                ? 3
                : 2
            : getAstralRiftspikeWaveCount(lv)
          const spacing = isTempestPike ? 48 : 44
          const spikeInterval = isTempestPike ? 0.045 : 0.055
          const waveDelay = isTempestPike ? 0.09 : 0.14
          const launchStart = 0.22
          const totalDamageScale = isTempestPike
            ? 1.28 + lv * 0.06
            : 0.95 + waveCount * 0.08
          const offsetStep = isTempestPike ? 28 : 24
          const angleStep = isTempestPike ? 0.19 : waveCount > 1 ? 0.032 : 0

          const startX = pc.x + Math.cos(baseAngle) * 30
          const startY = pc.y + Math.sin(baseAngle) * 30
          const waveAngles: number[] = []
          const waveOriginsX: number[] = []
          const waveOriginsY: number[] = []
          const waveCos: number[] = []
          const waveSin: number[] = []
          for (let w = 0; w < waveCount; w++) {
            const rel = w - (waveCount - 1) / 2
            const wa = baseAngle + rel * angleStep
            const cosA = Math.cos(wa)
            const sinA = Math.sin(wa)
            const perpOffset = rel * offsetStep
            waveAngles.push(wa)
            waveCos.push(cosA)
            waveSin.push(sinA)
            waveOriginsX.push(startX - sinA * perpOffset)
            waveOriginsY.push(startY + cosA * perpOffset)
          }

          // Cap simultaneous spike waves so hyper fire-rate + clones remain locked at 60 FPS
          let activeSpikeWaves = 0
          let oldestSpikeIdx = -1
          for (let k = 0; k < attackEffectsRef.current.length; k++) {
            if (attackEffectsRef.current[k].kind === 'astral_spike_wave') {
              activeSpikeWaves++
              if (oldestSpikeIdx === -1) oldestSpikeIdx = k
            }
          }
          if (activeSpikeWaves >= 6 && oldestSpikeIdx !== -1) {
            attackEffectsRef.current.splice(oldestSpikeIdx, 1)
          }

          attackEffectsRef.current.push({
            kind: 'astral_spike_wave',
            originX: startX,
            originY: startY,
            angle: baseAngle,
            spikeCount,
            waveCount,
            waveDelay,
            launchStart,
            hitRadius: isTempestPike ? 42 : 34,
            isTempest: isTempestPike,
            spacing,
            interval: spikeInterval,
            waveAngles,
            waveOriginsX,
            waveOriginsY,
            waveCos,
            waveSin,
            nextSpikeIndices: Array(waveCount).fill(0),
            timer: 0,
            duration:
              (waveCount - 1) * waveDelay +
              launchStart +
              (spikeCount - 1) * spikeInterval +
              0.78,
            damage: Math.round(weaponDmg * totalDamageScale),
            waveDamageGrowth: isTempestPike ? 0.08 : 0.2,
            critChanceBonus: weaponCrit.critChanceBonus,
            critDamageBonus: weaponCrit.critDamageBonus,
            hitEnemiesByWave: Array.from({ length: waveCount }, () => new Set<Enemy>())
          })

          // Close-range Starheart crescent sweep clears encroaching threats
          const sweepRadius = (isTempestPike ? 140 : 112) + lv * 14
          attackEffectsRef.current.push({
            kind: 'slash',
            x: pc.x,
            y: pc.y,
            angle: baseAngle,
            radius: sweepRadius,
            color: isCloneCast ? '#C084FC' : isTempestPike ? '#A78BFA' : '#34D399',
            timer: 0,
            duration: 0.25
          })
          const sweepDmg = Math.max(1, Math.round(weaponDmg * (isTempestPike ? 1.15 : 0.85)))
          for (const e of aliveEnemies) {
            const ec = e.getCenter()
            if (Math.hypot(ec.x - pc.x, ec.y - pc.y) <= sweepRadius + e.width * 0.5) {
              damageEnemy(e, sweepDmg, pc, {
                color: isTempestPike ? '#E9D5FF' : '#6EE7B7',
                critChanceBonus: weaponCrit.critChanceBonus,
                critDamageBonus: weaponCrit.critDamageBonus
              })
            }
          }

          if (isTempestPike) {
            // Pull packs into the rift path with Tempest Singularity & unleash cosmic star-spears
            const vortexCenter = targetCenter ?? {
              x: pc.x + Math.cos(baseAngle) * 240,
              y: pc.y + Math.sin(baseAngle) * 240
            }
            const vPositions = isLv5
              ? [
                  {
                    x: vortexCenter.x - Math.sin(baseAngle) * 72,
                    y: vortexCenter.y + Math.cos(baseAngle) * 72
                  },
                  {
                    x: vortexCenter.x + Math.sin(baseAngle) * 72,
                    y: vortexCenter.y - Math.cos(baseAngle) * 72
                  }
                ]
              : [vortexCenter]
            for (const vp of vPositions) {
              if (voidVorticesRef.current.length >= 8) {
                voidVorticesRef.current.shift()
              }
              voidVorticesRef.current.push({
                x: vp.x,
                y: vp.y,
                radius: 105 + lv * 18,
                timer: 0,
                duration: 1.85 + lv * 0.14,
                damage: Math.max(1, Math.round(weaponDmg * 0.95)),
                isLv5
              })
            }
            const spearCount = isLv5 ? 7 : 2 + lv
            const spearSpan = (spearCount - 1) * 0.12
            for (let s = 0; s < spearCount; s++) {
              const sAngle = baseAngle + (-spearSpan / 2 + (s / (spearCount - 1)) * spearSpan)
              playerProjectilesRef.current.push(
                new Projectile({
                  x: pc.x,
                  y: pc.y,
                  width: 22 + lv,
                  height: 9,
                  speed: 790 + lv * 24,
                  direction: { x: Math.cos(sAngle), y: Math.sin(sAngle) },
                  damage: Math.round(weaponDmg * 0.78),
                  color: s % 2 === 0 ? '#A78BFA' : '#FDE047',
                  maxLifetime: 1.25,
                  maxPierces: 4 + lv,
                  maxBounces: 2,
                  critChanceBonus: weaponCrit.critChanceBonus,
                  critDamageBonus: weaponCrit.critDamageBonus,
                  type: 'Spear'
                })
              )
            }
          } else {
            // Astral Riftspike: homing star-shards arc outward from the eruption
            const shardCount = 1 + lv // 2..6 homing shards
            const shardSpan = (shardCount - 1) * 0.24
            for (let s = 0; s < shardCount; s++) {
              const sAngle = baseAngle + (-shardSpan / 2 + (s / Math.max(1, shardCount - 1)) * shardSpan)
              const lockEnemy =
                aliveEnemies.length > 0 ? aliveEnemies[s % aliveEnemies.length] : null
              playerProjectilesRef.current.push(
                new Projectile({
                  x: pc.x,
                  y: pc.y,
                  width: 14 + lv,
                  height: 14 + lv,
                  speed: 620 + lv * 24,
                  direction: { x: Math.cos(sAngle), y: Math.sin(sAngle) },
                  damage: Math.round(weaponDmg * 0.62),
                  color: isLv5 ? '#FDE047' : '#22D3EE',
                  maxLifetime: 1.35,
                  maxPierces: 2 + Math.floor(lv / 2),
                  homingTarget: lockEnemy ? lockEnemy.getCenter() : null,
                  homingStrength: 7.2,
                  critChanceBonus: weaponCrit.critChanceBonus,
                  critDamageBonus: weaponCrit.critDamageBonus,
                  type: 'Plasma'
                })
              )
            }
          }

          attackEffectsRef.current.push({
            kind: 'synergy_burst',
            x: pc.x,
            y: pc.y,
            color: isCloneCast ? '#C084FC' : isTempestPike ? '#A78BFA' : '#34D399',
            secondaryColor: isTempestPike ? '#FDE047' : '#E0F2FE',
            timer: 0,
            duration: 0.56
          })
          attackEffectsRef.current.push({
            kind: 'star_nebula',
            x: startX,
            y: startY,
            radius: (isTempestPike ? 128 : 108) + lv * 13,
            color: isTempestPike ? '#A78BFA' : '#22D3EE',
            secondaryColor: '#FDE047',
            starCount: 9 + lv,
            timer: 0,
            duration: 0.7
          })
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_void_reaper': {
          const meleeReach = Math.round((150 + lv * 18) * meleeRadiusBonus)
          const rawTarget = nearest ? nearest.getCenter() : null
          const baseAngle = rawTarget
            ? Math.atan2(rawTarget.y - pc.y, rawTarget.x - pc.x)
            : player.facingAngle
          const rawDist = rawTarget ? Math.hypot(rawTarget.x - pc.x, rawTarget.y - pc.y) : meleeReach * 0.72
          const clampedDist = Math.min(rawDist, meleeReach)
          const strikeCenter = {
            x: pc.x + Math.cos(baseAngle) * clampedDist,
            y: pc.y + Math.sin(baseAngle) * clampedDist
          }
          const cleaveRadius = Math.round((158 + lv * 22) * meleeRadiusBonus)
          const echoLength = Math.round((220 + lv * 28) * meleeRadiusBonus)
          const echoThickness = Math.round((60 + lv * 8) * meleeRadiusBonus)
          const echoBladeCount = isLv5 ? 3 : lv >= 3 ? 2 : 1
          const primaryPurple = isCloneCast ? '#C084FC' : isLv5 ? '#FDE047' : '#A855F7'
          const accentViolet = isCloneCast ? '#F0ABFC' : '#C084FC'

          // Wide twin-handed Void Reaper arc + reverse shadow counter-sweep
          attackEffectsRef.current.push({
            kind: 'slash',
            x: pc.x,
            y: pc.y,
            angle: baseAngle,
            radius: cleaveRadius,
            color: primaryPurple,
            secondaryColor: '#9333EA',
            timer: 0,
            duration: 0.32
          })
          attackEffectsRef.current.push({
            kind: 'slash',
            x: pc.x,
            y: pc.y,
            angle: baseAngle + Math.PI,
            radius: Math.round(cleaveRadius * 0.84),
            color: '#7E22CE',
            secondaryColor: accentViolet,
            timer: 0,
            duration: 0.3
          })

          // Orbiting Spectral Scythe Whirlwind around the wielder
          attackEffectsRef.current.push({
            kind: 'void_reaper_ring',
            x: pc.x,
            y: pc.y,
            radius: cleaveRadius * 1.04,
            angle: baseAngle,
            primaryColor: primaryPurple,
            secondaryColor: '#1E1B4B',
            edgeColor: isLv5 ? '#FEF08A' : '#F5D0FE',
            bladeCount: isLv5 ? 3 : 2,
            timer: 0,
            duration: 0.42
          })

          // Phantom Void Guillotine Cross-Cuts directly at melee reach (replaces thrown scythes)
          attackEffectsRef.current.push({
            kind: 'void_scythe_echo',
            x: strikeCenter.x,
            y: strikeCenter.y,
            angle: baseAngle,
            length: echoLength,
            thickness: echoThickness,
            bladeCount: echoBladeCount,
            primaryColor: primaryPurple,
            secondaryColor: '#3B0764',
            edgeColor: isLv5 ? '#FEF08A' : '#F5D0FE',
            timer: 0,
            duration: 0.44
          })

          const echoOffsets =
            echoBladeCount >= 3
              ? [0, -0.56, 0.56]
              : echoBladeCount === 2
                ? [-0.46, 0.46]
                : [0]
          const echoAxes = echoOffsets.map((offset) => {
            const a = baseAngle + offset
            return { cos: Math.cos(a), sin: Math.sin(a) }
          })
          const halfEchoLen = echoLength / 2
          const halfEchoThick = echoThickness * 0.72
          const baseReapDmg = Math.round(weaponDmg * (1.22 + (isLv5 ? 0.14 : 0)))

          for (const e of aliveEnemies) {
            const ec = e.getCenter()
            const inCleave = Math.hypot(ec.x - pc.x, ec.y - pc.y) <= cleaveRadius + e.width / 2
            const dx = ec.x - strikeCenter.x
            const dy = ec.y - strikeCenter.y
            let inEcho = false
            for (let aIdx = 0; aIdx < echoAxes.length; aIdx++) {
              const axis = echoAxes[aIdx]
              const along = dx * axis.cos + dy * axis.sin
              const across = Math.abs(-dx * axis.sin + dy * axis.cos)
              if (Math.abs(along) <= halfEchoLen && across <= halfEchoThick + e.width / 2) {
                inEcho = true
                break
              }
            }
            if (inCleave || inEcho) {
              const hpRatio = e.maxHealth > 0 ? e.health / e.maxHealth : 1
              const isExecute = hpRatio <= 0.35
              const finalDmg = isExecute ? Math.round(baseReapDmg * 1.35) : baseReapDmg
              damageEnemy(e, finalDmg, pc, {
                color: isExecute ? '#FDE047' : '#E9D5FF',
                critChanceBonus: weaponCrit.critChanceBonus,
                critDamageBonus: weaponCrit.critDamageBonus
              })
              // Void reap pulls hit enemies closer into melee / singularity range
              if (e.isAlive && !e.isSpawning && !e.isKnockbackImmune) {
                const pullDist = Math.hypot(strikeCenter.x - ec.x, strikeCenter.y - ec.y)
                if (pullDist > 12) {
                  const pullStep = Math.min(pullDist - 8, 18 + lv * 4)
                  e.x += ((strikeCenter.x - ec.x) / pullDist) * pullStep
                  e.y += ((strikeCenter.y - ec.y) / pullDist) * pullStep
                }
              }
            }
          }

          const vortexRadius = 110 + lv * 18
          const vortexCenters =
            isLv5 || lv >= 3
              ? [
                  {
                    x: strikeCenter.x + Math.cos(baseAngle + Math.PI / 2) * 58,
                    y: strikeCenter.y + Math.sin(baseAngle + Math.PI / 2) * 58
                  },
                  {
                    x: strikeCenter.x - Math.cos(baseAngle + Math.PI / 2) * 58,
                    y: strikeCenter.y - Math.sin(baseAngle + Math.PI / 2) * 58
                  }
                ]
              : [strikeCenter]
          for (const vc of vortexCenters) {
            if (voidVorticesRef.current.length >= 8) {
              voidVorticesRef.current.shift()
            }
            voidVorticesRef.current.push({
              x: vc.x,
              y: vc.y,
              radius: vortexRadius,
              timer: 0,
              duration: 2.0 + lv * 0.15,
              damage: Math.max(1, Math.round(weaponDmg * 0.92)),
              isLv5
            })
          }
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_crafted_solar_void_reaper': {
          const meleeReach = Math.round((185 + lv * 22) * meleeRadiusBonus)
          const rawTarget = nearest ? nearest.getCenter() : null
          const baseAngle = rawTarget
            ? Math.atan2(rawTarget.y - pc.y, rawTarget.x - pc.x)
            : player.facingAngle
          const rawDist = rawTarget ? Math.hypot(rawTarget.x - pc.x, rawTarget.y - pc.y) : meleeReach * 0.72
          const clampedDist = Math.min(rawDist, meleeReach)
          const strikeCenter = {
            x: pc.x + Math.cos(baseAngle) * clampedDist,
            y: pc.y + Math.sin(baseAngle) * clampedDist
          }
          const cleaveRadius = Math.round((215 + lv * 24) * meleeRadiusBonus)
          const riftLength = Math.round((340 + lv * 36) * meleeRadiusBonus)
          const riftThickness = Math.round((68 + lv * 8) * meleeRadiusBonus)

          // Forward blazing Solar-Void cleave + reverse Void counter-sweep for full 360° reaper control
          attackEffectsRef.current.push({
            kind: 'slash',
            x: pc.x,
            y: pc.y,
            angle: baseAngle,
            radius: cleaveRadius,
            color: isCloneCast ? '#C084FC' : isLv5 ? '#FDE047' : '#F97316',
            secondaryColor: isCloneCast ? '#F0ABFC' : '#A855F7',
            timer: 0,
            duration: 0.36
          })
          attackEffectsRef.current.push({
            kind: 'slash',
            x: pc.x,
            y: pc.y,
            angle: baseAngle + Math.PI,
            radius: Math.round(cleaveRadius * 0.88),
            color: isCloneCast ? '#A855F7' : '#9333EA',
            secondaryColor: isLv5 ? '#FDE047' : '#FB923C',
            timer: 0,
            duration: 0.34
          })

          // Orbiting Solar-Void Eclipse Scythe Whirlwind (pure melee spectral reaper ring)
          attackEffectsRef.current.push({
            kind: 'void_reaper_ring',
            x: pc.x,
            y: pc.y,
            radius: cleaveRadius * 1.05,
            angle: baseAngle,
            primaryColor: '#F97316',
            secondaryColor: '#312E81',
            edgeColor: '#FEF08A',
            bladeCount: isLv5 ? 4 : lv >= 3 ? 3 : 2,
            timer: 0,
            duration: 0.48
          })

          // Solar-Void Phantom Guillotine Star-Cuts at strike center (replaces thrown scythes)
          const guillotineCount = isLv5 ? 4 : lv >= 3 ? 3 : 2
          attackEffectsRef.current.push({
            kind: 'brimstone_burst',
            x: strikeCenter.x,
            y: strikeCenter.y,
            radius: 108 + lv * 10,
            color: '#FB923C',
            secondaryColor: '#581C87',
            timer: 0,
            duration: 0.6
          })
          attackEffectsRef.current.push({
            kind: 'void_scythe_echo',
            x: strikeCenter.x,
            y: strikeCenter.y,
            angle: baseAngle,
            length: riftLength * 0.78,
            thickness: riftThickness * 1.05,
            bladeCount: guillotineCount,
            primaryColor: '#FB923C',
            secondaryColor: '#581C87',
            edgeColor: '#FEF08A',
            isEclipse: true,
            timer: 0,
            duration: 0.5
          })

          // Torn Eclipse Rifts (single -> twin X-cross at Lv 3+ -> triple star-cross at Lv 5 Overdrive)
          const riftOffsets = isLv5
            ? [0, -0.46, 0.46]
            : lv >= 3
              ? [-0.36, 0.36]
              : [0]
          let activeRifts = attackEffectsRef.current.filter(
            (fx) => fx.kind === 'solar_void_rift'
          ).length
          for (const offset of riftOffsets) {
            if (activeRifts >= 5) {
              const oldIdx = attackEffectsRef.current.findIndex(
                (fx) => fx.kind === 'solar_void_rift'
              )
              if (oldIdx !== -1) {
                attackEffectsRef.current.splice(oldIdx, 1)
                activeRifts--
              }
            }
            attackEffectsRef.current.push({
              kind: 'solar_void_rift',
              x: strikeCenter.x,
              y: strikeCenter.y,
              angle: baseAngle + offset,
              length: riftLength,
              thickness: riftThickness,
              timer: 0,
              duration: 1.05
            })
            activeRifts++
          }

          // Hit enemies in full-circle eclipse cleave OR along any torn solar-void cross-rift / guillotine
          const riftAxes = riftOffsets.map((offset) => {
            const a = baseAngle + offset
            return { cos: Math.cos(a), sin: Math.sin(a) }
          })
          const halfRiftLen = riftLength / 2
          const halfRiftThick = riftThickness * 0.76
          const cleaveDmg = Math.round(weaponDmg * 1.48)
          const riftBurnPerTick = Math.max(14, Math.round(weaponDmg * 0.54))
          for (const e of aliveEnemies) {
            const ec = e.getCenter()
            const inCleave = Math.hypot(ec.x - pc.x, ec.y - pc.y) <= cleaveRadius + e.width / 2
            const dx = ec.x - strikeCenter.x
            const dy = ec.y - strikeCenter.y
            let inRift = false
            for (let rIdx = 0; rIdx < riftAxes.length; rIdx++) {
              const axis = riftAxes[rIdx]
              const along = dx * axis.cos + dy * axis.sin
              const across = Math.abs(-dx * axis.sin + dy * axis.cos)
              if (Math.abs(along) <= halfRiftLen && across <= halfRiftThick + e.width / 2) {
                inRift = true
                break
              }
            }
            if (inCleave || inRift) {
              const hpRatio = e.maxHealth > 0 ? e.health / e.maxHealth : 1
              const isExecute = hpRatio <= 0.4 || e.burnTimer > 0
              const finalDmg = isExecute ? Math.round(cleaveDmg * 1.38) : cleaveDmg
              damageEnemy(e, finalDmg, pc, {
                color: isExecute ? '#FEF08A' : '#FDBA74',
                critChanceBonus: weaponCrit.critChanceBonus,
                critDamageBonus: weaponCrit.critDamageBonus
              })
              if (e.isAlive && !e.isSpawning) {
                e.applyBurn(riftBurnPerTick, 3.8 + lv * 0.28)
                if (!e.isKnockbackImmune) {
                  const pullDist = Math.hypot(strikeCenter.x - ec.x, strikeCenter.y - ec.y)
                  if (pullDist > 12) {
                    const pullStep = Math.min(pullDist - 8, 24 + lv * 5)
                    e.x += ((strikeCenter.x - ec.x) / pullDist) * pullStep
                    e.y += ((strikeCenter.y - ec.y) / pullDist) * pullStep
                  }
                }
              }
            }
          }

          // Void Singularity Vortices pull packs right into the blazing Solar Magma guillotine trap
          const vortexCenters =
            isLv5 || lv >= 3
              ? [
                  { x: strikeCenter.x - 68, y: strikeCenter.y },
                  { x: strikeCenter.x + 68, y: strikeCenter.y }
                ]
              : [strikeCenter]
          for (const vc of vortexCenters) {
            if (voidVorticesRef.current.length >= 8) {
              voidVorticesRef.current.shift()
            }
            voidVorticesRef.current.push({
              x: vc.x,
              y: vc.y,
              radius: 120 + lv * 20,
              timer: 0,
              duration: 2.0 + lv * 0.14,
              damage: Math.max(1, Math.round(weaponDmg * 1.05)),
              isLv5
            })
          }

          if (burnZonesRef.current.length >= 10) {
            burnZonesRef.current.shift()
          }
          burnZonesRef.current.push({
            x: strikeCenter.x,
            y: strikeCenter.y,
            radius: 96 + lv * 14,
            timer: 0,
            duration: 2.8 + lv * 0.22,
            tickTimer: 0.2,
            damagePerTick: Math.max(12, Math.round(weaponDmg * 0.42)),
            isLv5
          })

          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_muramasa': {
          const heroId = player.hero?.id || 'hero_01'
          const muramasaCfg = getMuramasaWeaponConfig(weaponDmg, lv, heroId)
          const muramasaRadius = Math.round(muramasaCfg.radius * meleeRadiusBonus)
          const baseAngle = nearest
            ? Math.atan2(nearest.getCenter().y - pc.y, nearest.getCenter().x - pc.x)
            : player.facingAngle
          triggerMount(baseAngle)
          const swordParity = player.getWeaponActionState(upg.id)?.swingParity ?? 1
          const visibleWaves = Math.min(3, muramasaCfg.waveCount)
          for (let w = 0; w < visibleWaves; w++) {
            const angleOffset =
              w === 0 ? 0 : w === 1 ? 0.34 * swordParity : -0.34 * swordParity
            const waveAngle = baseAngle + angleOffset
            attackEffectsRef.current.push({
              kind: 'muramasa_slash',
              x: pc.x,
              y: pc.y,
              angle: waveAngle,
              radius: w === 0 ? muramasaRadius : Math.round(muramasaRadius * 0.92),
              color: isCloneCast ? '#C084FC' : w === 0 ? '#FF1E56' : '#FF2E63',
              swingParity: w % 2 === 1 ? -swordParity : swordParity,
              followPlayer: !isCloneCast,
              alphaScale: w === 0 ? 1 : w === 1 ? 0.65 : 0.48,
              delay: w * 0.055,
              timer: 0,
              duration: w === 0 ? 0.27 : 0.24
            })
            if (w === 0) {
              attackEffectsRef.current.push({
                kind: 'muramasa_slash',
                x: pc.x,
                y: pc.y,
                angle: waveAngle,
                radius: Math.round(muramasaRadius * 0.94),
                color: '#FFFFFF',
                swingParity: swordParity,
                followPlayer: !isCloneCast,
                alphaScale: 0.4,
                delay: w * 0.055,
                timer: 0,
                duration: 0.2
              })
            }
          }
          const hasEchoCut = muramasaCfg.waveCount > 1
          const echoDamage = Math.max(1, Math.round(muramasaCfg.damage * muramasaCfg.echoWaveRatio))
          const bossRendDamage = Math.max(1, Math.round(muramasaCfg.damage * muramasaCfg.bossRendRatio))
          const rendStrikeX = pc.x + Math.cos(baseAngle) * muramasaRadius * 0.72
          const rendStrikeY = pc.y + Math.sin(baseAngle) * muramasaRadius * 0.72
          attackEffectsRef.current.push({
            kind: 'brimstone_burst',
            x: rendStrikeX,
            y: rendStrikeY,
            radius: 74 + lv * 7,
            color: '#FF1E56',
            secondaryColor: '#7F1D1D',
            timer: 0,
            duration: 0.55
          })
          attackEffectsRef.current.push({
            kind: 'lightning',
            points: [
              { x: pc.x, y: pc.y },
              {
                x: (pc.x + rendStrikeX) / 2 - Math.sin(baseAngle) * 22,
                y: (pc.y + rendStrikeY) / 2 + Math.cos(baseAngle) * 22
              },
              { x: rendStrikeX, y: rendStrikeY }
            ],
            color: '#FF5C7A',
            timer: 0,
            duration: 0.24
          })
          for (const e of aliveEnemies) {
            const ec = e.getCenter()
            const d = Math.hypot(ec.x - pc.x, ec.y - pc.y)
            if (d <= muramasaRadius + e.width / 2) {
              damageEnemy(e, muramasaCfg.damage, pc, {
                color: '#FF2E63',
                critChanceBonus: weaponCrit.critChanceBonus,
                critDamageBonus: weaponCrit.critDamageBonus
              })
              if (e.isAlive && hasEchoCut) {
                damageEnemy(e, echoDamage, pc, {
                  color: '#FDA4AF',
                  critChanceBonus: weaponCrit.critChanceBonus,
                  critDamageBonus: weaponCrit.critDamageBonus
                })
              }
              if (e.isAlive && (e.isBoss || e.isMiniBoss)) {
                damageEnemy(e, bossRendDamage, pc, {
                  color: '#FFFFFF',
                  critChanceBonus: weaponCrit.critChanceBonus + 0.08,
                  critDamageBonus: weaponCrit.critDamageBonus
                })
                if (e.isAlive) {
                  e.applyBurn(2.2, Math.max(12, Math.round(muramasaCfg.damage * 0.14)))
                }
              }
            }
          }
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_tempest_sphere': {
          const heroId = player.hero?.id || 'hero_01'
          const sphereCfg = getTempestSphereWeaponConfig(weaponDmg, lv, heroId)
          const sortedTargets = [...aliveEnemies].sort((a, b) => {
            const da = Math.hypot(a.getCenter().x - pc.x, a.getCenter().y - pc.y)
            const db = Math.hypot(b.getCenter().x - pc.x, b.getCenter().y - pc.y)
            return da - db
          })
          for (let s = 0; s < sphereCfg.sphereCount; s++) {
            const pick =
              sortedTargets.length > 0
                ? sortedTargets[(s * 2) % sortedTargets.length].getCenter()
                : {
                    x: pc.x + Math.cos(player.facingAngle + s * 0.9) * 180,
                    y: pc.y + Math.sin(player.facingAngle + s * 0.9) * 180
                  }
            const jitterX = s > 0 ? Math.cos(s * 2.2) * 34 : 0
            const jitterY = s > 0 ? Math.sin(s * 2.2) * 34 : 0
            const tx = pick.x + jitterX
            const ty = pick.y + jitterY
            tempestSpheresRef.current.push({
              targetX: tx,
              targetY: ty,
              startX: tx - 34 + (s % 2 === 0 ? -18 : 18),
              startY: ty - 440,
              impactRadius: sphereCfg.impactRadius,
              pulseRadius: sphereCfg.pulseRadius,
              timer: -s * 0.08,
              fallTime: 0.3,
              impactDamage: sphereCfg.impactDamage,
              pulseDamage: sphereCfg.pulseDamage,
              critChanceBonus: weaponCrit.critChanceBonus,
              critDamageBonus: weaponCrit.critDamageBonus,
              isPairedHero: sphereCfg.isPairedHero,
              isLv5,
              isCloneCast
            })
            attackEffectsRef.current.push({
              kind: 'lightning',
              points: [
                { x: tx - 14, y: ty - 150 },
                { x: tx + 9, y: ty - 92 },
                { x: tx - 7, y: ty - 44 },
                { x: tx, y: ty }
              ],
              color: s % 2 === 0 ? '#A855F7' : '#38BDF8',
              timer: 0,
              duration: 0.26
            })
            if (s === 0) {
              attackEffectsRef.current.push({
                kind: 'star_nebula',
                x: tx,
                y: ty,
                radius: 104 + lv * 12,
                color: '#38BDF8',
                secondaryColor: '#A855F7',
                starCount: 9 + lv,
                timer: 0,
                duration: 0.66
              })
            }
          }
          triggerMount(
            sortedTargets.length > 0
              ? Math.atan2(sortedTargets[0].getCenter().y - pc.y, sortedTargets[0].getCenter().x - pc.x)
              : player.facingAngle
          )
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'upg_02': {
          // Rocket Barrage: 1 -> 1 -> 2 -> 2 -> 3 rockets; blast radius 68 -> 84 -> 100 -> 116 -> 132px
          if (!nearest) return
          const ec = nearest.getCenter()
          const baseAngle = Math.atan2(ec.y - pc.y, ec.x - pc.x)
          const angles = isLv5
            ? [baseAngle - 0.22, baseAngle, baseAngle + 0.22]
            : lv >= 3
              ? [baseAngle - 0.12, baseAngle + 0.12]
              : [baseAngle]
          for (const a of angles) {
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: 13 + lv * 1.4,
                height: 13 + lv * 1.4,
                speed: 410 + lv * 24,
                direction: { x: Math.cos(a), y: Math.sin(a) },
                damage: weaponDmg,
                color: isLv5 ? '#FFD700' : '#FF0055',
                type: 'Rocket',
                explosionRadius: 52 + lv * 16
              })
            )
          }
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'upg_03': {
          // Orbital Laser: length 200 -> 235 -> 270 -> 305 -> 340px; dual opposing beams at Lv 5
          const startAngle = nearest
            ? Math.atan2(nearest.getCenter().y - pc.y, nearest.getCenter().x - pc.x) - 0.8
            : Math.random() * Math.PI * 2
          const offsets = isLv5 ? [0, Math.PI] : [0]
          for (const off of offsets) {
            activeBeamsRef.current.push({
              angle: startAngle + off,
              angularSpeed: 2.4 + lv * 0.4,
              length: 165 + lv * 35,
              damage: weaponDmg,
              timer: 0,
              duration: 1.15 + lv * 0.2,
              hitCooldowns: new Map(),
              cloneId,
              originX: pc.x,
              originY: pc.y,
              color: isCloneCast ? '#C084FC' : undefined
            })
          }
          triggerMount(nearest ? Math.atan2(nearest.getCenter().y - pc.y, nearest.getCenter().x - pc.x) : startAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'upg_04': {
          // Magnet Pulse - radius 148 -> 176 -> 204 -> 232 -> 260px; Lv 2+ deals EMP pulse damage
          if (!isCloneCast) {
            for (const coin of coinsRef.current) {
              coin.magnetize(pc)
            }
          }
          const radius = 120 + lv * 28
          explosionsRef.current.push({
            x: pc.x,
            y: pc.y,
            radius,
            timer: 0,
            duration: 0.35,
            color: isCloneCast
              ? 'rgba(192, 132, 252, 0.4)'
              : isLv5
                ? 'rgba(255, 215, 0, 0.55)'
                : 'rgba(255, 215, 0, 0.3)'
          })
          if (lv >= 2) {
            const pulseDmg = Math.max(1, Math.round(lv * 10 * damageScale * totalWeaponDmgMult))
            for (const e of aliveEnemies) {
              if (Math.hypot(e.getCenter().x - pc.x, e.getCenter().y - pc.y) <= radius + e.width / 2) {
                damageEnemy(e, pulseDmg, pc)
              }
            }
          }
          triggerMount()
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'upg_05': {
          // Bouncing Sawblade: 1 -> 1 -> 2 -> 2 -> 3 blades; bounces 4 -> 6 -> 8 -> 10 -> 12
          if (!nearest) return
          const ec = nearest.getCenter()
          const baseAngle = Math.atan2(ec.y - pc.y, ec.x - pc.x)
          const offsets = isLv5 ? [-0.36, 0, 0.36] : lv >= 3 ? [-0.22, 0.22] : [0]
          const hellforgeActive = activeEvolutionIdsRef.current.has('evo_hellforge_sawstorm')
          for (const off of offsets) {
            const a = baseAngle + off
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: 14 + lv * 2,
                height: 14 + lv * 2,
                speed: Math.round((290 + lv * 22) * (hellforgeActive ? 1.25 : 1)),
                direction: { x: Math.cos(a), y: Math.sin(a) },
                damage: Math.round(weaponDmg * (hellforgeActive ? 1.35 : 1)),
                color: hellforgeActive ? '#FB923C' : '#FFD700',
                type: 'Sawblade',
                maxBounces: 2 + lv * 2,
                maxPierces: lv + 1
              })
            )
          }
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'upg_06': {
          // Chain Tesla - targets 3 -> 5 -> 7 -> 9 -> 11; range 255 -> 300 -> 345 -> 390 -> 435px
          if (!nearest) return
          const maxTargets = 1 + lv * 2
          const range = 210 + lv * 45
          const sorted = [...aliveEnemies]
            .map((e) => ({
              enemy: e,
              dist: Math.hypot(e.getCenter().x - pc.x, e.getCenter().y - pc.y)
            }))
            .filter((item) => item.dist <= range)
            .sort((a, b) => a.dist - b.dist)
            .slice(0, maxTargets)
          const chainPoints: Array<{ x: number; y: number }> = [pc]
          for (const item of sorted) {
            const targetPt = item.enemy.getCenter()
            chainPoints.push(targetPt)
            damageEnemy(item.enemy, weaponDmg, pc)
          }
          if (chainPoints.length > 1) {
            attackEffectsRef.current.push({
              kind: 'lightning',
              points: chainPoints,
              color: isCloneCast ? '#C084FC' : isLv5 ? '#FFD700' : '#00F0FF',
              timer: 0,
              duration: 0.22
            })
          }
          if (chainPoints.length > 1) {
            triggerMount(Math.atan2(chainPoints[1].y - pc.y, chainPoints[1].x - pc.x))
          }
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'upg_07': {
          // Orbital Strike Beacon: 1 -> 1 -> 2 -> 2 -> 3 strikes; radius 93 -> 111 -> 129 -> 147 -> 165px
          if (!nearest) return
          const targetPos = nearest.getCenter()
          const r = 75 + lv * 18
          const strikes = isLv5
            ? [
                { x: targetPos.x, y: targetPos.y, r },
                { x: targetPos.x - 95, y: targetPos.y + 65, r: Math.round(r * 0.85) },
                { x: targetPos.x + 95, y: targetPos.y - 65, r: Math.round(r * 0.85) }
              ]
            : lv >= 3
              ? [
                  { x: targetPos.x - 45, y: targetPos.y, r },
                  { x: targetPos.x + 45, y: targetPos.y, r: Math.round(r * 0.9) }
                ]
              : [{ x: targetPos.x, y: targetPos.y, r }]
          for (const strike of strikes) {
            attackEffectsRef.current.push({
              kind: 'orbital_strike',
              x: strike.x,
              y: strike.y,
              radius: strike.r,
              color: isCloneCast ? '#C084FC' : isLv5 ? '#FFD700' : '#FF0055',
              timer: 0,
              duration: 0.45
            })
            for (const e of aliveEnemies) {
              if (Math.hypot(e.getCenter().x - strike.x, e.getCenter().y - strike.y) <= strike.r + e.width / 2) {
                damageEnemy(e, weaponDmg, strike)
              }
            }
          }
          triggerMount(Math.atan2(targetPos.y - pc.y, targetPos.x - pc.x))
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'upg_09': {
          if (isCloneCast) return
          // Emergency Nanites (0.6% -> 1.2% -> 1.8% -> 2.4% -> 5% Max HP)
          const healPct = isLv5 ? 0.05 : 0.006 * lv
          player.heal(Math.max(1, player.maxHealth * healPct))
          return
        }
        case 'upg_10': {
          // Flamethrower Pulse - 1 stream at Lv 1, growing to 5-stream inferno cone at Lv 5
          if (!nearest) return
          const ec = nearest.getCenter()
          const baseAngle = Math.atan2(ec.y - pc.y, ec.x - pc.x)
          const streamCount = lv
          const span = (streamCount - 1) * 0.14
          const plumeDamage = Math.max(
            isCloneCast ? 2 : 4,
            Math.round(weaponDmg * (streamCount === 1 ? 1 : 0.65))
          )
          for (let i = 0; i < streamCount; i++) {
            const off = streamCount === 1 ? 0 : -span / 2 + (i / (streamCount - 1)) * span
            const a = baseAngle + off
            const speedJitter = (i % 2 === 0 ? 1 : 0.9) * (310 + lv * 24)
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: 14 + lv * 2.2,
                height: 14 + lv * 2.2,
                speed: speedJitter,
                direction: { x: Math.cos(a), y: Math.sin(a) },
                damage: plumeDamage,
                color: isLv5 ? '#FACC15' : '#FF5500',
                maxLifetime: 0.34 + lv * 0.055,
                maxPierces: isLv5 ? 6 : lv,
                type: 'Flame'
              })
            )
          }
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'upg_12': {
          // Arc Slash - Vanguard Blade gains Muramasa Bloodmoon Slash buff & bonus resonance with Mythic Muramasa
          const heroId = player.hero?.id || 'hero_01'
          const arcCfg = getArcSlashConfig(weaponDmg, lv, heroId, heroUpgradeLevelRef.current)
          const pairResonance = getPairedHeroArcSlashBonus(
            heroId,
            activeUpgradesRef.current.map((u) => u.id)
          )
          const finalArcDamage = Math.max(1, Math.round(arcCfg.damage * pairResonance))
          const slashRadius = Math.round(arcCfg.radius * meleeRadiusBonus)
          const slashAngle = nearest
            ? Math.atan2(nearest.getCenter().y - pc.y, nearest.getCenter().x - pc.x)
            : timeSurvivedRef.current * 4
          triggerMount(slashAngle)
          const swordParity = player.getWeaponActionState(upg.id)?.swingParity ?? 1
          const fxColor = isCloneCast
            ? '#C084FC'
            : arcCfg.isMuramasa || isLv5
              ? '#FF0055'
              : '#00F0FF'
          attackEffectsRef.current.push(
            arcCfg.isMuramasa
              ? {
                  kind: 'muramasa_slash',
                  x: pc.x,
                  y: pc.y,
                  angle: slashAngle,
                  radius: slashRadius,
                  color: fxColor,
                  swingParity: swordParity,
                  followPlayer: !isCloneCast,
                  alphaScale: 0.9,
                  timer: 0,
                  duration: 0.25
                }
              : {
                  kind: 'slash',
                  x: pc.x,
                  y: pc.y,
                  angle: slashAngle,
                  radius: slashRadius,
                  color: fxColor,
                  timer: 0,
                  duration: 0.24
                }
          )
          for (const e of aliveEnemies) {
            const d = Math.hypot(e.getCenter().x - pc.x, e.getCenter().y - pc.y)
            if (d <= slashRadius + e.width / 2) {
              damageEnemy(e, finalArcDamage, pc, {
                critChanceBonus: weaponCrit.critChanceBonus,
                critDamageBonus: weaponCrit.critDamageBonus
              })
            }
          }
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'upg_13': {
          // Kinetic Pistols: 1 bullet at Lv 1 -> 2 -> 3 -> 4 -> 5-bullet piercing storm at Lv 5
          if (!nearest) return
          const ec = nearest.getCenter()
          const baseAngle = Math.atan2(ec.y - pc.y, ec.x - pc.x)
          const bulletCount = lv
          const span = (bulletCount - 1) * 0.09
          for (let i = 0; i < bulletCount; i++) {
            const offset = bulletCount === 1 ? 0 : -span / 2 + (i / (bulletCount - 1)) * span
            const a = baseAngle + offset
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                speed: 480 + lv * 26,
                direction: { x: Math.cos(a), y: Math.sin(a) },
                damage: weaponDmg,
                color: isLv5 ? '#FFD700' : '#00F0FF',
                maxPierces: isLv5 ? 2 : lv >= 4 ? 1 : 0,
                type: isLv5 ? 'Laser' : 'Basic',
                width: isLv5 ? 14 : 9 + lv * 0.6,
                height: isLv5 ? 10 : 9 + lv * 0.6
              })
            )
          }
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'upg_16': {
          // Ion Scattergun: 3 -> 4 -> 5 -> 6 -> 7 pellets per shot
          if (!nearest) return
          const ec = nearest.getCenter()
          const baseAngle = Math.atan2(ec.y - pc.y, ec.x - pc.x)
          const count = 2 + lv
          const arcSpan = 0.34 + lv * 0.05
          for (let i = 0; i < count; i++) {
            const offset = -arcSpan / 2 + (i / (count - 1)) * arcSpan
            const a = baseAngle + offset
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: 9 + lv,
                height: 8 + lv * 0.6,
                speed: 490 + lv * 22,
                direction: { x: Math.cos(a), y: Math.sin(a) },
                damage: weaponDmg,
                color: isLv5 ? '#FFD700' : '#38BDF8',
                maxLifetime: 0.55 + lv * 0.04,
                maxPierces: isLv5 ? 3 : lv >= 3 ? 2 : 1,
                type: 'Laser'
              })
            )
          }
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'upg_17': {
          // Void Singularity: radius 107 -> 129 -> 151 -> 173 -> 195px; spawns twin vortices at Lv 5
          const targetCenter = nearest
            ? nearest.getCenter()
            : { x: pc.x + 120, y: pc.y }
          const vRadius = 85 + lv * 22
          const centers = isLv5
            ? [
                { x: targetCenter.x - 70, y: targetCenter.y },
                { x: targetCenter.x + 70, y: targetCenter.y }
              ]
            : [targetCenter]
          for (const c of centers) {
            voidVorticesRef.current.push({
              x: c.x,
              y: c.y,
              radius: vRadius,
              timer: 0,
              duration: 1.8 + lv * 0.1,
              damage: weaponDmg,
              isLv5
            })
          }
          triggerMount(Math.atan2(targetCenter.y - pc.y, targetCenter.x - pc.x))
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'upg_18': {
          // Frost Nova Spire: 4 -> 6 -> 8 -> 10 -> 12 radial crystalline ice shards that freeze foes
          const count = 2 + lv * 2
          const freezeDuration = 0.85 + (lv - 1) * 0.15
          for (let i = 0; i < count; i++) {
            const a = (i / count) * Math.PI * 2
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: 11 + lv,
                height: 11 + lv,
                speed: 390 + lv * 20,
                direction: { x: Math.cos(a), y: Math.sin(a) },
                damage: weaponDmg,
                color: isLv5 ? '#E0F2FE' : '#22D3EE',
                maxLifetime: 0.78 + lv * 0.05,
                maxPierces: lv,
                freezeDuration,
                type: 'IceShard'
              })
            )
          }
          explosionsRef.current.push({
            x: pc.x,
            y: pc.y,
            radius: 65 + lv * 14,
            timer: 0,
            duration: 0.25,
            color: 'rgba(34, 211, 238, 0.28)'
          })
          triggerMount()
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'upg_19': {
          // Vampiric Siphon: drains 2 -> 3 -> 4 -> 5 -> 6 enemies within 146 -> 172 -> 198 -> 224 -> 250px
          const range = 120 + lv * 26
          const maxDrain = 1 + lv
          const targets = [...aliveEnemies]
            .map((e) => ({
              enemy: e,
              dist: Math.hypot(e.getCenter().x - pc.x, e.getCenter().y - pc.y)
            }))
            .filter((item) => item.dist <= range)
            .sort((a, b) => a.dist - b.dist)
            .slice(0, maxDrain)

          if (targets.length === 0) return
          for (const item of targets) {
            const ec = item.enemy.getCenter()
            damageEnemy(item.enemy, weaponDmg)
            attackEffectsRef.current.push({
              kind: 'siphon',
              from: ec,
              to: pc,
              color: isCloneCast ? '#C084FC' : isLv5 ? '#FB7185' : '#F43F5E',
              timer: 0,
              duration: 0.3
            })
          }
          if (!isCloneCast) {
            const healAmount = targets.length * (lv >= 4 ? 3 : 2)
            const lifestealSource = targets[targets.length - 1].enemy.getCenter()
            spawnLifestealOrb(lifestealSource.x, lifestealSource.y, healAmount)
          }
          triggerMount(Math.atan2(targets[0].enemy.getCenter().y - pc.y, targets[0].enemy.getCenter().x - pc.x))
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'upg_21': {
          // Inferno Fireball: 1 -> 1 -> 2 -> 2 -> 3 roaring fireballs leaving burning AoE pools
          if (!nearest) return
          const ec = nearest.getCenter()
          const baseAngle = Math.atan2(ec.y - pc.y, ec.x - pc.x)
          const angles = isLv5
            ? [baseAngle - 0.28, baseAngle, baseAngle + 0.28]
            : lv >= 3
              ? [baseAngle - 0.16, baseAngle + 0.16]
              : [baseAngle]
          const zoneRadius = 54 + lv * 18
          const burnDamage = Math.max(
            isCloneCast ? 2 : 4,
            Math.round(weaponDmg * (isLv5 ? 0.42 : 0.3 + lv * 0.025))
          )
          const burnDuration = 2.3 + lv * 0.35

          for (const a of angles) {
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: 15 + lv * 1.8,
                height: 15 + lv * 1.8,
                speed: 360 + lv * 20,
                direction: { x: Math.cos(a), y: Math.sin(a) },
                damage: weaponDmg,
                color: isLv5 ? '#FACC15' : '#F97316',
                maxLifetime: 0.95 + lv * 0.06,
                type: 'Fireball',
                explosionRadius: zoneRadius,
                burnRadius: zoneRadius,
                burnDuration,
                burnDamage
              })
            )
          }
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'upg_a2_01': {
          // Cyclone Tempest: spawns howling bouncing plasma tornadoes
          const tornadoCount = isLv5 ? 3 : lv >= 3 ? 2 : 1
          const baseAngle = nearest
            ? Math.atan2(nearest.getCenter().y - pc.y, nearest.getCenter().x - pc.x)
            : timeSurvivedRef.current * 2.1
          const speed = 245 + lv * 22
          const radius = 64 + lv * 14
          const duration = 3.6 + lv * 0.28
          const tickDmg = Math.max(isCloneCast ? 5 : 10, Math.round(weaponDmg * 0.72))

          for (let t = 0; t < tornadoCount; t++) {
            const ang =
              baseAngle +
              (tornadoCount === 1
                ? 0
                : tornadoCount === 2
                  ? (t === 0 ? -0.45 : 0.45)
                  : (t - 1) * 0.95)
            tornadoesRef.current.push({
              x: pc.x + Math.cos(ang) * 28,
              y: pc.y + Math.sin(ang) * 28,
              vx: Math.cos(ang) * speed,
              vy: Math.sin(ang) * speed,
              radius,
              timer: 0,
              duration,
              damage: tickDmg,
              isLv5,
              isCloneCast,
              hitCooldowns: new Map()
            })
          }
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'upg_a2_03': {
          // Astral Javelin: hurls piercing spears that burst into an AoE shockwave at the end
          if (!nearest) return
          const ec = nearest.getCenter()
          const baseAngle = Math.atan2(ec.y - pc.y, ec.x - pc.x)
          const spearCount = isLv5 ? 4 : lv >= 4 ? 3 : lv >= 3 ? 2 : 1
          const spreadSpan = spearCount === 1 ? 0 : (spearCount - 1) * 0.16
          const pierces = isLv5 ? 14 : 3 + lv * 2
          const endBurstRadius = 66 + lv * 18

          for (let i = 0; i < spearCount; i++) {
            const off =
              spearCount === 1 ? 0 : -spreadSpan / 2 + (i / (spearCount - 1)) * spreadSpan
            const a = baseAngle + off
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: 15 + lv,
                height: 11 + lv * 0.6,
                speed: 620 + lv * 24,
                direction: { x: Math.cos(a), y: Math.sin(a) },
                damage: weaponDmg,
                color: isLv5 ? '#FFD700' : '#34D399',
                maxLifetime: 0.78 + lv * 0.06,
                maxPierces: pierces,
                explosionRadius: endBurstRadius,
                explodeAtEnd: true,
                critChanceBonus: weaponCrit.critChanceBonus,
                critDamageBonus: weaponCrit.critDamageBonus,
                type: 'Spear'
              })
            )
          }
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'upg_a2_04': {
          // Starfall Meteor: calls down blazing emerald-gold meteors on enemy clusters
          const meteorCount = lv
          const meteorRadius = 78 + lv * 17
          const candidates = [...aliveEnemies].sort((a, b) => {
            const da = Math.hypot(a.getCenter().x - pc.x, a.getCenter().y - pc.y)
            const db = Math.hypot(b.getCenter().x - pc.x, b.getCenter().y - pc.y)
            return da - db
          })
          for (let m = 0; m < meteorCount; m++) {
            const pick =
              candidates.length > 0
                ? candidates[(m * 2) % candidates.length].getCenter()
                : {
                    x: pc.x + Math.cos(m * 1.4) * 140,
                    y: pc.y + Math.sin(m * 1.4) * 140
                  }
            meteorsRef.current.push({
              targetX: pick.x + (m > 0 ? Math.cos(m * 2.1) * 28 : 0),
              targetY: pick.y + (m > 0 ? Math.sin(m * 2.1) * 28 : 0),
              radius: meteorRadius,
              timer: -m * 0.06,
              impactTime: 0.24,
              damage: weaponDmg,
              isLv5,
              isCloneCast
            })
          }
          triggerMount(
            candidates.length > 0
              ? Math.atan2(candidates[0].getCenter().y - pc.y, candidates[0].getCenter().x - pc.x)
              : player.facingAngle
          )
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'upg_a3_01': {
          // Cinderrail Lance: fast piercing shots that leave a short-lived ember burn.
          if (!nearest) return
          const ec = nearest.getCenter()
          const baseAngle = Math.atan2(ec.y - pc.y, ec.x - pc.x)
          const count = isLv5 ? 3 : lv >= 3 ? 2 : 1
          const spread = count === 1 ? 0 : 0.18
          for (let i = 0; i < count; i++) {
            const angle = baseAngle + (count === 1 ? 0 : i === 0 ? -spread : spread)
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: 13 + lv,
                height: 8 + lv * 0.5,
                speed: 690 + lv * 28,
                direction: { x: Math.cos(angle), y: Math.sin(angle) },
                damage: weaponDmg,
                color: isLv5 ? '#FDE047' : '#FB923C',
                maxLifetime: 0.86,
                maxPierces: 2 + lv * 2,
                burnRadius: 28 + lv * 7,
                burnDuration: 1.8 + lv * 0.22,
                burnDamage: Math.max(3, Math.round(weaponDmg * 0.16)),
                type: 'Fireball'
              })
            )
          }
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'upg_a3_03': {
          // Crucible Starfall: marked impact zones erupt into lingering molten burns.
          const meteorCount = Math.min(5, lv)
          const meteorRadius = 70 + lv * 15
          const candidates = [...aliveEnemies].sort((a, b) => {
            const da = Math.hypot(a.getCenter().x - pc.x, a.getCenter().y - pc.y)
            const db = Math.hypot(b.getCenter().x - pc.x, b.getCenter().y - pc.y)
            return da - db
          })
          for (let m = 0; m < meteorCount; m++) {
            const pick =
              candidates.length > 0
                ? candidates[(m * 2) % candidates.length].getCenter()
                : {
                    x: pc.x + Math.cos(m * 1.4) * 150,
                    y: pc.y + Math.sin(m * 1.4) * 150
                  }
            meteorsRef.current.push({
              targetX: pick.x + (m > 0 ? Math.cos(m * 2.1) * 30 : 0),
              targetY: pick.y + (m > 0 ? Math.sin(m * 2.1) * 30 : 0),
              radius: meteorRadius,
              timer: -m * 0.08,
              impactTime: 0.3,
              damage: weaponDmg,
              isLv5,
              isCloneCast,
              isStarforge: true,
              burnDuration: 2.2 + lv * 0.28,
              burnDamage: Math.max(4, Math.round(weaponDmg * 0.22))
            })
          }
          triggerMount(
            candidates.length > 0
              ? Math.atan2(candidates[0].getCenter().y - pc.y, candidates[0].getCenter().x - pc.x)
              : player.facingAngle
          )
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'upg_a2_06': {
          // Permafrost Cryo-Nova: launches frost orbs that detonate in freezing cryo-novas
          if (!nearest) return
          const ec = nearest.getCenter()
          const baseAngle = Math.atan2(ec.y - pc.y, ec.x - pc.x)
          const orbCount = isLv5 ? 4 : lv >= 4 ? 3 : lv >= 2 ? 2 : 1
          const span = orbCount === 1 ? 0 : (orbCount - 1) * 0.22
          const novaRadius = 78 + lv * 18
          const freezeDuration = 1.5 + (lv - 1) * 0.175
          for (let i = 0; i < orbCount; i++) {
            const off = orbCount === 1 ? 0 : -span / 2 + (i / (orbCount - 1)) * span
            const a = baseAngle + off
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: 18 + lv * 1.5,
                height: 18 + lv * 1.5,
                speed: 380 + lv * 22,
                direction: { x: Math.cos(a), y: Math.sin(a) },
                damage: weaponDmg,
                color: isLv5 ? '#E0F2FE' : '#38BDF8',
                maxLifetime: 0.92 + lv * 0.06,
                maxPierces: lv >= 3 ? lv - 1 : 0,
                explosionRadius: novaRadius,
                explodeAtEnd: lv >= 3,
                freezeDuration,
                type: 'FrostOrb'
              })
            )
          }
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'upg_a4_01': {
          // Singularity Horizon Rift: tears open detonating violet event-horizon rifts on clusters
          const targetCenter = nearest
            ? nearest.getCenter()
            : { x: pc.x + 120, y: pc.y }
          const vRadius = 105 + lv * 22
          const centers = isLv5
            ? [
                { x: targetCenter.x - 68, y: targetCenter.y },
                { x: targetCenter.x + 68, y: targetCenter.y }
              ]
            : [targetCenter]
          for (const c of centers) {
            if (voidVorticesRef.current.length >= 10) {
              voidVorticesRef.current.shift()
            }
            voidVorticesRef.current.push({
              x: c.x,
              y: c.y,
              radius: vRadius,
              timer: 0,
              duration: 1.9 + lv * 0.12,
              damage: Math.max(1, Math.round(weaponDmg * 0.95)),
              isLv5
            })
            explosionsRef.current.push({
              x: c.x,
              y: c.y,
              radius: Math.round(vRadius * 0.72),
              timer: 0,
              duration: 0.28,
              color: isCloneCast ? 'rgba(192, 132, 252, 0.45)' : 'rgba(139, 92, 246, 0.42)'
            })
          }
          triggerMount(Math.atan2(targetCenter.y - pc.y, targetCenter.x - pc.x))
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'upg_a4_03': {
          // Prism Constellation: high-velocity chromatic star-bolts that pierce & fracture into shards
          if (!nearest) return
          const ec = nearest.getCenter()
          const baseAngle = Math.atan2(ec.y - pc.y, ec.x - pc.x)
          const count = 2 + lv
          const spreadSpan = (count - 1) * 0.11
          const endBurstRadius = 56 + lv * 14
          for (let i = 0; i < count; i++) {
            const off = count === 1 ? 0 : -spreadSpan / 2 + (i / (count - 1)) * spreadSpan
            const a = baseAngle + off
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: 14 + lv,
                height: 10 + lv * 0.6,
                speed: 650 + lv * 24,
                direction: { x: Math.cos(a), y: Math.sin(a) },
                damage: weaponDmg,
                color: isLv5 ? '#FDE047' : i % 2 === 0 ? '#67E8F9' : '#A78BFA',
                maxLifetime: 0.85 + lv * 0.05,
                maxPierces: 3 + lv * 2,
                explosionRadius: endBurstRadius,
                explodeAtEnd: true,
                critChanceBonus: weaponCrit.critChanceBonus,
                critDamageBonus: weaponCrit.critDamageBonus,
                type: 'Spear'
              })
            )
          }
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_astral_prism_cannon': {
          // Twin iridescent prism rail beams + refracting bouncing crystal sawblades
          if (!nearest) return
          const ec = nearest.getCenter()
          const baseAngle = Math.atan2(ec.y - pc.y, ec.x - pc.x)
          const beamCount = isLv5 ? 4 : lv >= 3 ? 3 : 2
          const beamSpan = (beamCount - 1) * 0.1
          for (let i = 0; i < beamCount; i++) {
            const a = baseAngle - beamSpan / 2 + (i / (beamCount - 1)) * beamSpan
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: 22 + lv * 2,
                height: 9 + lv * 0.5,
                speed: 740 + lv * 28,
                direction: { x: Math.cos(a), y: Math.sin(a) },
                damage: weaponDmg,
                color: isLv5 ? '#FDE047' : i % 2 === 0 ? '#67E8F9' : '#C084FC',
                maxLifetime: 0.95,
                maxPierces: 5 + lv,
                critChanceBonus: weaponCrit.critChanceBonus,
                critDamageBonus: weaponCrit.critDamageBonus,
                type: 'Laser'
              })
            )
          }
          const subCount = isLv5 ? 5 : 3
          const subSpan = (subCount - 1) * 0.34
          const subDmg = Math.max(1, Math.round(weaponDmg * 0.52))
          for (let s = 0; s < subCount; s++) {
            const a = baseAngle + (-subSpan / 2 + (s / (subCount - 1)) * subSpan)
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: 14 + lv,
                height: 14 + lv,
                speed: 410 + lv * 22,
                direction: { x: Math.cos(a), y: Math.sin(a) },
                damage: subDmg,
                color: '#FFD700',
                type: 'Sawblade',
                maxBounces: 4 + lv,
                maxPierces: 2 + lv,
                critChanceBonus: weaponCrit.critChanceBonus,
                critDamageBonus: weaponCrit.critDamageBonus
              })
            )
          }
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_chrono_halberd': {
          // Paired with hero_05: +55% DMG, +25% Reach, 25% faster swings
          const heroId = player.hero?.id || 'hero_01'
          const isPairedHero = heroId === 'hero_05'
          const swingDmg = Math.max(1, Math.round(weaponDmg * (isPairedHero ? 1.55 : 1)))
          const reachMult = isPairedHero ? 1.25 : 1
          const swingRadius = Math.round((152 + lv * 22) * meleeRadiusBonus * reachMult)
          const baseAngle = nearest
            ? Math.atan2(nearest.getCenter().y - pc.y, nearest.getCenter().x - pc.x)
            : player.facingAngle
          const primaryColor = isCloneCast ? '#C084FC' : isLv5 ? '#FDE047' : '#FF2E63'
          attackEffectsRef.current.push({
            kind: 'slash',
            x: pc.x,
            y: pc.y,
            angle: baseAngle,
            radius: swingRadius,
            color: primaryColor,
            secondaryColor: '#6D28D9',
            timer: 0,
            duration: 0.3
          })
          attackEffectsRef.current.push({
            kind: 'slash',
            x: pc.x,
            y: pc.y,
            angle: baseAngle + Math.PI,
            radius: Math.round(swingRadius * 0.8),
            color: '#A855F7',
            secondaryColor: '#FDE047',
            timer: 0,
            duration: 0.28
          })
          explosionsRef.current.push({
            x: pc.x + Math.cos(baseAngle) * Math.round(swingRadius * 0.45),
            y: pc.y + Math.sin(baseAngle) * Math.round(swingRadius * 0.45),
            radius: Math.round(swingRadius * 0.78),
            timer: 0,
            duration: 0.32,
            color: isPairedHero ? 'rgba(253, 224, 71, 0.42)' : 'rgba(168, 85, 247, 0.38)'
          })
          const echoCenterX = pc.x + Math.cos(baseAngle) * Math.round(swingRadius * 0.45)
          const echoCenterY = pc.y + Math.sin(baseAngle) * Math.round(swingRadius * 0.45)
          explosionsRef.current.push({
            x: echoCenterX,
            y: echoCenterY,
            radius: Math.round(swingRadius * 1.04),
            timer: -0.18,
            duration: 0.34,
            color: isPairedHero ? 'rgba(253, 224, 71, 0.34)' : 'rgba(103, 232, 249, 0.32)'
          })
          explosionsRef.current.push({
            x: echoCenterX,
            y: echoCenterY,
            radius: Math.round(swingRadius * 1.24),
            timer: -0.34,
            duration: 0.36,
            color: isPairedHero ? 'rgba(254, 240, 138, 0.28)' : 'rgba(232, 121, 249, 0.26)'
          })
          attackEffectsRef.current.push({
            kind: 'lightning_pulse_wave',
            x: pc.x,
            y: pc.y,
            radius: Math.round(swingRadius * 0.92),
            color: isPairedHero ? '#FDE047' : '#A855F7',
            secondaryColor: '#67E8F9',
            timer: 0,
            duration: 0.3
          })
          const arcTipX = pc.x + Math.cos(baseAngle) * swingRadius
          const arcTipY = pc.y + Math.sin(baseAngle) * swingRadius
          attackEffectsRef.current.push({
            kind: 'lightning',
            points: [
              { x: pc.x, y: pc.y },
              {
                x: (pc.x + arcTipX) / 2 - Math.sin(baseAngle) * 26,
                y: (pc.y + arcTipY) / 2 + Math.cos(baseAngle) * 26
              },
              { x: arcTipX, y: arcTipY }
            ],
            color: isPairedHero ? '#FDE047' : '#67E8F9',
            timer: 0,
            duration: 0.22
          })
          for (const e of aliveEnemies) {
            const d = Math.hypot(e.getCenter().x - pc.x, e.getCenter().y - pc.y)
            if (d <= swingRadius + e.width / 2) {
              damageEnemy(e, swingDmg, pc, {
                color: isPairedHero ? '#FDE047' : '#FF2E63',
                critChanceBonus: weaponCrit.critChanceBonus,
                critDamageBonus: weaponCrit.critDamageBonus
              })
              if (e.isAlive) {
                e.applyFreeze(isPairedHero ? 1.5 : 1.2)
              }
            }
          }
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_celestial_seraph_bow': {
          // Paired with hero_08: +65% DMG, +3 Prism Arrows, +35% Blast Radius
          if (!nearest) return
          const ec = nearest.getCenter()
          const baseAngle = Math.atan2(ec.y - pc.y, ec.x - pc.x)
          const heroId = player.hero?.id || 'hero_01'
          const isPairedHero = heroId === 'hero_08'
          const arrowDmg = Math.max(1, Math.round(weaponDmg * (isPairedHero ? 1.65 : 1)))
          const arrowCount = (isLv5 ? 9 : 7) + (isPairedHero ? 3 : 0)
          const blastRadius = Math.round((84 + lv * 18) * (isPairedHero ? 1.35 : 1))
          const fanSpan = Math.min(1.5, (arrowCount - 1) * 0.13)
          const lanceAnchor = Math.floor(arrowCount / 2)
          for (let i = 0; i < arrowCount; i++) {
            const a = baseAngle + (-fanSpan / 2 + (i / (arrowCount - 1)) * fanSpan)
            const isLightLance = i === lanceAnchor || (arrowCount > 6 && Math.abs(i - lanceAnchor) === 3)
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: isLightLance ? 30 + lv * 1.4 : 17 + lv,
                height: isLightLance ? 14 + lv * 0.7 : 11 + lv * 0.6,
                speed: (isLightLance ? 880 : 760) + lv * 26,
                direction: { x: Math.cos(a), y: Math.sin(a) },
                damage: isLightLance ? Math.round(arrowDmg * 1.3) : arrowDmg,
                color: isLightLance ? '#FDE047' : isLv5 || isPairedHero ? '#FDE047' : '#67E8F9',
                maxLifetime: 0.95,
                maxPierces: (isLightLance ? 8 : 6) + lv,
                explosionRadius: isLightLance ? Math.round(blastRadius * 1.25) : blastRadius,
                critChanceBonus: weaponCrit.critChanceBonus,
                critDamageBonus: weaponCrit.critDamageBonus,
                type: 'Spear'
              })
            )
          }
          attackEffectsRef.current.push({
            kind: 'holy_nova',
            x: pc.x,
            y: pc.y,
            radius: 96 + lv * 12,
            color: '#FDE047',
            secondaryColor: '#67E8F9',
            timer: 0,
            duration: 0.5
          })
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_celestial_judgment': {
          // Paired with hero_10: +60% DMG, larger singularity dome, +2 Judgment Spears
          const heroId = player.hero?.id || 'hero_01'
          const isPairedHero = heroId === 'hero_10'
          const dmgMult = isPairedHero ? 1.6 : 1
          const targetCenter = nearest
            ? nearest.getCenter()
            : { x: pc.x + Math.cos(player.facingAngle) * 160, y: pc.y + Math.sin(player.facingAngle) * 160 }
          const domeRadius = Math.round((156 + lv * 26) * (isPairedHero ? 1.3 : 1))
          attackEffectsRef.current.push({
            kind: 'horizon_tear',
            x: targetCenter.x,
            y: targetCenter.y,
            radius: domeRadius * 0.95,
            angle: Math.atan2(targetCenter.y - pc.y, targetCenter.x - pc.x),
            color: '#FDE047',
            secondaryColor: '#A855F7',
            timer: 0,
            duration: 1.05
          })
          if (voidVorticesRef.current.length >= 10) {
            voidVorticesRef.current.shift()
          }
          voidVorticesRef.current.push({
            x: targetCenter.x,
            y: targetCenter.y,
            radius: domeRadius,
            timer: 0,
            duration: 2.1 + lv * 0.14,
            damage: Math.max(1, Math.round(weaponDmg * 0.85 * dmgMult)),
            isLv5: isLv5 || isPairedHero,
            radiant: true
          })
          attackEffectsRef.current.push({
            kind: 'holy_nova',
            x: targetCenter.x,
            y: targetCenter.y,
            radius: domeRadius * 0.9,
            color: '#FDE047',
            secondaryColor: '#E879F9',
            timer: 0,
            duration: 0.62
          })
          const meteorCount = isLv5 ? 5 : 3
          for (let m = 0; m < meteorCount; m++) {
            const angle = (m / meteorCount) * Math.PI * 2 + 0.5
            meteorsRef.current.push({
              targetX: targetCenter.x + (m === 0 ? 0 : Math.cos(angle) * 58),
              targetY: targetCenter.y + (m === 0 ? 0 : Math.sin(angle) * 58),
              radius: 106 + lv * 16,
              timer: -m * 0.08,
              impactTime: 0.28,
              damage: Math.max(1, Math.round(weaponDmg * dmgMult)),
              isLv5,
              isCloneCast,
              isChronos: true
            })
          }
          const starfallCount = isLv5 ? 6 : 4
          for (let s = 0; s < starfallCount; s++) {
            const spread = (s / starfallCount) * Math.PI * 2
            const lockEnemy =
              aliveEnemies.length > 0 ? aliveEnemies[(s * 2) % aliveEnemies.length] : null
            playerProjectilesRef.current.push(
              new Projectile({
                x: targetCenter.x + Math.cos(spread) * 30,
                y: targetCenter.y + Math.sin(spread) * 30 - 40,
                width: 15 + lv,
                height: 15 + lv,
                speed: 460 + lv * 18,
                direction: { x: Math.cos(spread - Math.PI / 2), y: Math.sin(spread - Math.PI / 2) - 0.4 },
                damage: Math.max(1, Math.round(weaponDmg * 0.55 * dmgMult)),
                color: '#FDE047',
                maxLifetime: 1.5,
                maxPierces: 2,
                explosionRadius: 70 + lv * 10,
                homingTarget: lockEnemy ? lockEnemy.getCenter() : null,
                homingStrength: 8.5,
                freezeDuration: 0.6,
                critChanceBonus: weaponCrit.critChanceBonus,
                critDamageBonus: weaponCrit.critDamageBonus,
                type: 'FrostOrb'
              })
            )
          }
          const spearAngle = Math.atan2(targetCenter.y - pc.y, targetCenter.x - pc.x)
          const spearCount = 5 + (isLv5 ? 3 : 0) + (isPairedHero ? 2 : 0)
          for (let i = 0; i < spearCount; i++) {
            const ringAngle = (i / spearCount) * Math.PI * 2 + spearAngle
            const dropX = targetCenter.x + Math.cos(ringAngle) * domeRadius * 0.7
            const dropY = targetCenter.y + Math.sin(ringAngle) * domeRadius * 0.7
            const aimAngle = Math.atan2(targetCenter.y - dropY, targetCenter.x - dropX)
            playerProjectilesRef.current.push(
              new Projectile({
                x: dropX,
                y: dropY - 330,
                width: 17 + lv,
                height: 12,
                speed: 640 + lv * 20,
                direction: { x: Math.cos(aimAngle), y: Math.sin(aimAngle) },
                damage: Math.max(1, Math.round(weaponDmg * 0.8 * dmgMult)),
                color: i % 2 === 0 ? '#67E8F9' : '#E879F9',
                maxLifetime: 1.1,
                maxPierces: 6 + lv,
                explosionRadius: 68 + lv * 12,
                explodeAtEnd: true,
                critChanceBonus: weaponCrit.critChanceBonus,
                critDamageBonus: weaponCrit.critDamageBonus,
                type: 'Spear'
              })
            )
          }
          attackEffectsRef.current.push({
            kind: 'holy_nova',
            x: targetCenter.x,
            y: targetCenter.y,
            radius: domeRadius * 0.55,
            color: '#FDE047',
            secondaryColor: '#67E8F9',
            timer: 0,
            duration: 0.44
          })
          triggerMount(spearAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_crafted_temporal_sentinel': {
          // Sentinel Forged: violet-cyan chrono sweep + piercing ChronoBlade stasis bolts
          const cleaveRadius = Math.round((145 + lv * 18) * meleeRadiusBonus)
          const baseAngle = nearest
            ? Math.atan2(nearest.getCenter().y - pc.y, nearest.getCenter().x - pc.x)
            : player.facingAngle
          attackEffectsRef.current.push({
            kind: 'slash',
            x: pc.x,
            y: pc.y,
            angle: baseAngle,
            radius: cleaveRadius,
            color: isCloneCast ? '#C084FC' : '#38BDF8',
            secondaryColor: '#6D28D9',
            timer: 0,
            duration: 0.28
          })
          for (const e of aliveEnemies) {
            if (Math.hypot(e.getCenter().x - pc.x, e.getCenter().y - pc.y) <= cleaveRadius + e.width / 2) {
              damageEnemy(e, weaponDmg, pc, {
                color: '#38BDF8',
                critChanceBonus: weaponCrit.critChanceBonus,
                critDamageBonus: weaponCrit.critDamageBonus
              })
              if (e.isAlive) {
                e.applyFreeze(0.9)
              }
            }
          }
          const boltCount = isLv5 ? 4 : lv >= 3 ? 3 : 2
          const span = (boltCount - 1) * 0.2
          const boltDmg = Math.max(1, Math.round(weaponDmg * 0.72))
          for (let i = 0; i < boltCount; i++) {
            const a = baseAngle + (-span / 2 + (i / (boltCount - 1)) * span)
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: 15 + lv,
                height: 12 + lv * 0.5,
                speed: 610 + lv * 24,
                direction: { x: Math.cos(a), y: Math.sin(a) },
                damage: boltDmg,
                color: '#A78BFA',
                maxLifetime: 0.9,
                maxPierces: 3 + lv,
                freezeDuration: 0.9,
                critChanceBonus: weaponCrit.critChanceBonus,
                critDamageBonus: weaponCrit.critDamageBonus,
                type: 'ChronoBlade'
              })
            )
          }
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_crafted_chronos_warden': {
          // Warden Forged: rotating chronometric prism beams + homing horizon frost orbs
          const startAngle = nearest
            ? Math.atan2(nearest.getCenter().y - pc.y, nearest.getCenter().x - pc.x) - 0.5
            : Math.random() * Math.PI * 2
          const beamCount = isLv5 ? 4 : lv >= 3 ? 3 : 2
          for (let i = 0; i < beamCount; i++) {
            activeBeamsRef.current.push({
              angle: startAngle + (i / beamCount) * Math.PI * 2,
              angularSpeed: 2.8 + lv * 0.4,
              length: 255 + lv * 32,
              damage: weaponDmg,
              timer: 0,
              duration: 1.3 + lv * 0.2,
              hitCooldowns: new Map(),
              cloneId,
              originX: pc.x,
              originY: pc.y,
              color: isCloneCast ? '#C084FC' : i % 2 === 0 ? '#C084FC' : '#67E8F9',
              critChanceBonus: weaponCrit.critChanceBonus,
              critDamageBonus: weaponCrit.critDamageBonus
            })
          }
          const orbCount = isLv5 ? 4 : lv >= 4 ? 3 : 2
          for (let k = 0; k < orbCount; k++) {
            const target = aliveEnemies.length > 0 ? aliveEnemies[k % aliveEnemies.length] : null
            const spread = startAngle + (k / orbCount) * Math.PI * 2
            playerProjectilesRef.current.push(
              new Projectile({
                x: pc.x,
                y: pc.y,
                width: 17 + lv,
                height: 17 + lv,
                speed: 420 + lv * 20,
                direction: { x: Math.cos(spread), y: Math.sin(spread) },
                damage: Math.max(1, Math.round(weaponDmg * 0.85)),
                color: '#C084FC',
                maxLifetime: 1.4,
                explosionRadius: 54 + lv * 10,
                freezeDuration: 1.0,
                homingTarget: target ? target.getCenter() : null,
                homingStrength: 6,
                critChanceBonus: weaponCrit.critChanceBonus,
                critDamageBonus: weaponCrit.critDamageBonus,
                type: 'FrostOrb'
              })
            )
          }
          attackEffectsRef.current.push({
            kind: 'star_nebula',
            x: pc.x,
            y: pc.y,
            radius: 118 + lv * 14,
            color: '#C084FC',
            secondaryColor: '#67E8F9',
            starCount: 10,
            timer: 0,
            duration: 0.66
          })
          triggerMount(startAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        case 'wpn_crafted_chronos_oblivion':
        case 'wpn_crafted_eternity_sovereign': {
          // Singularity Forged: full-spectrum crescent waves + collapsing singularities + judgment prism spears
          // Sovereign Forged: requiem variant with 1.3x scale across cleaves, wells, meteors, and spears
          const isSovereign = upg.id === 'wpn_crafted_eternity_sovereign'
          const sovereignScale = isSovereign ? 1.3 : 1
          const cleaveRadius = Math.round((205 + lv * 24) * meleeRadiusBonus * sovereignScale)
          const rawTarget = nearest ? nearest.getCenter() : null
          const baseAngle = rawTarget
            ? Math.atan2(rawTarget.y - pc.y, rawTarget.x - pc.x)
            : player.facingAngle
          attackEffectsRef.current.push({
            kind: 'slash',
            x: pc.x,
            y: pc.y,
            angle: baseAngle,
            radius: cleaveRadius,
            color: isCloneCast ? '#C084FC' : '#67E8F9',
            secondaryColor: '#FDE047',
            timer: 0,
            duration: 0.34
          })
          attackEffectsRef.current.push({
            kind: 'slash',
            x: pc.x,
            y: pc.y,
            angle: baseAngle + Math.PI,
            radius: Math.round(cleaveRadius * 0.88),
            color: '#A855F7',
            secondaryColor: '#67E8F9',
            timer: 0,
            duration: 0.32
          })
          const cleaveDmg = Math.max(1, Math.round(weaponDmg * (isSovereign ? 1.45 : 1.15)))
          for (const e of aliveEnemies) {
            if (Math.hypot(e.getCenter().x - pc.x, e.getCenter().y - pc.y) <= cleaveRadius + e.width / 2) {
              damageEnemy(e, cleaveDmg, pc, {
                color: '#67E8F9',
                critChanceBonus: weaponCrit.critChanceBonus,
                critDamageBonus: weaponCrit.critDamageBonus
              })
            }
          }
          const strikePos = rawTarget || {
            x: pc.x + Math.cos(baseAngle) * 145,
            y: pc.y + Math.sin(baseAngle) * 145
          }
          const vortexCenters =
            isLv5 || lv >= 3
              ? [
                  { x: strikePos.x - 62, y: strikePos.y },
                  { x: strikePos.x + 62, y: strikePos.y }
                ]
              : [strikePos]
          for (const vc of vortexCenters) {
            if (voidVorticesRef.current.length >= 10) {
              voidVorticesRef.current.shift()
            }
            voidVorticesRef.current.push({
              x: vc.x,
              y: vc.y,
              radius: Math.round((130 + lv * 18) * sovereignScale),
              timer: 0,
              duration: 2.0 + lv * 0.14,
              damage: Math.max(1, Math.round(weaponDmg * (isSovereign ? 1.15 : 0.92))),
              isLv5: true
            })
          }
          meteorsRef.current.push({
            targetX: strikePos.x,
            targetY: strikePos.y,
            radius: Math.round((105 + lv * 16) * sovereignScale),
            timer: 0,
            impactTime: 0.25,
            damage: Math.round(weaponDmg * (isSovereign ? 1.25 : 1)),
            isLv5: true,
            isCloneCast,
            isChronos: true
          })
          attackEffectsRef.current.push({
            kind: 'star_nebula',
            x: strikePos.x,
            y: strikePos.y,
            radius: 120 + lv * 14,
            color: '#67E8F9',
            secondaryColor: '#FDE047',
            starCount: 10 + lv,
            timer: 0,
            duration: 0.72
          })
          const spearCount = isLv5 ? (isSovereign ? 9 : 7) : isSovereign ? 7 : 5
          for (let i = 0; i < spearCount; i++) {
            const ringAngle = (i / spearCount) * Math.PI * 2 + baseAngle
            const dropX = strikePos.x + Math.cos(ringAngle) * (86 + lv * 8)
            const dropY = strikePos.y + Math.sin(ringAngle) * (86 + lv * 8)
            const aimAngle = Math.atan2(strikePos.y - dropY, strikePos.x - dropX)
            playerProjectilesRef.current.push(
              new Projectile({
                x: dropX,
                y: dropY - 330,
                width: 17 + lv,
                height: 12,
                speed: 680 + lv * 22,
                direction: { x: Math.cos(aimAngle), y: Math.sin(aimAngle) },
                damage: Math.max(1, Math.round(weaponDmg * (isSovereign ? 1.05 : 0.85))),
                color: i % 2 === 0 ? '#67E8F9' : '#FDE047',
                maxLifetime: 1.1,
                maxPierces: 6 + lv,
                explosionRadius: Math.round((66 + lv * 12) * sovereignScale),
                explodeAtEnd: true,
                critChanceBonus: weaponCrit.critChanceBonus,
                critDamageBonus: weaponCrit.critDamageBonus,
                type: 'Spear'
              })
            )
          }
          triggerMount(baseAngle)
          playSoundRef.current(getWeaponSoundType(upg.id))
          return
        }
        default: {
          // Targeted fallback projectile
          if (!nearest) return
          const ec = nearest.getCenter()
          const d = Math.hypot(ec.x - pc.x, ec.y - pc.y) || 1
          playerProjectilesRef.current.push(
            new Projectile({
              x: pc.x,
              y: pc.y,
              speed: 460,
              direction: { x: (ec.x - pc.x) / d, y: (ec.y - pc.y) / d },
              damage: weaponDmg,
              upgradeData: upg
            })
          )
          triggerMount(Math.atan2(ec.y - pc.y, ec.x - pc.x))
          playSoundRef.current(getWeaponSoundType(upg.id))
        }
      }
    }

    const applyPostSpawnHeroEffects = (
      startProjIdx: number,
      origin: { x: number; y: number },
      heroId: string,
      isCloneCast: boolean
    ) => {
      const projectiles = playerProjectilesRef.current
      if (startProjIdx >= projectiles.length) return

      const rangerCfg = getRangerHomingConfig(heroUpgradeLevelRef.current)
      let lockPos: { x: number; y: number } | null = null
      if (shouldApplyHomingForHero(heroId)) {
        let bestDist = rangerCfg.lockRange
        for (const e of enemiesRef.current) {
          if (!e.isAlive || e.isSpawning || e.isUntargetableSeal) continue
          const ec = e.getCenter()
          const d = Math.hypot(ec.x - origin.x, ec.y - origin.y)
          if (d < bestDist) {
            bestDist = d
            lockPos = ec
          }
        }
      }

      for (let idx = startProjIdx; idx < projectiles.length; idx++) {
        const proj = projectiles[idx]
        if (shouldApplyHomingForHero(heroId)) {
          proj.homingStrength = Math.max(
            proj.homingStrength,
            rangerCfg.homingStrength
          )
          if (!proj.homingTarget && lockPos) {
            proj.homingTarget = lockPos
          }
        }
        if (isCloneCast) {
          proj.color = '#C084FC'
          proj.baseColor = '#C084FC'
        }
      }
    }

    const fireUpgrade = (upg: UpgradesRow, player: Player) => {
      const heroId = player.hero?.id || 'hero_01'
      const playerCenter = player.getCenter()
      const startProjIdx = playerProjectilesRef.current.length
      executeWeaponFire(upg, player, playerCenter, 1, false)
      applyPostSpawnHeroEffects(startProjIdx, playerCenter, heroId, false)

      // Chrono Operative: active clones copy every attack at upgraded damage ratio
      if (heroId === 'hero_04' && chronoClonesRef.current.length > 0) {
        const chronoCfg = getChronoCloneConfig(heroUpgradeLevelRef.current)
        for (const clone of chronoClonesRef.current) {
          if (clone.timer >= clone.duration) continue
          const cloneProjIdx = playerProjectilesRef.current.length
          const cloneCenter = { x: clone.x, y: clone.y }
          executeWeaponFire(
            upg,
            player,
            cloneCenter,
            chronoCfg.damageRatio,
            true,
            clone.id
          )
          applyPostSpawnHeroEffects(cloneProjIdx, cloneCenter, heroId, true)
        }
      }
    }

    const activateWeaponSynergy = (player: Player) => {
      const synergy = activeWeaponSynergyRef.current
      if (!synergy || weaponSynergyCooldownRef.current > 0 || !player.isAlive) return
      const origin = player.getCenter()
      const targets = enemiesRef.current.filter((enemy) => enemy.isAlive && !enemy.isSpawning && !enemy.isUntargetableSeal)
      const nearest = targets.reduce<Enemy | null>((best, enemy) => {
        if (!best) return enemy
        const candidateDistance = Math.hypot(enemy.getCenter().x - origin.x, enemy.getCenter().y - origin.y)
        const bestDistance = Math.hypot(best.getCenter().x - origin.x, best.getCenter().y - origin.y)
        return candidateDistance < bestDistance ? enemy : best
      }, null)
      const weapon = activeUpgradesRef.current.find((upgrade) => upgrade.id === synergy.weaponId)
      const baseDamage = Math.max(
        1,
        Math.round(
          (weapon?.damage ?? 100) *
            (1 +
              equippedBonusesRef.current.damageMultiplier +
              masteryBonusesRef.current.damageMultiplier +
              skillTreeBonusesRef.current.damageMultiplierBonus)
        )
      )
      const target = nearest?.getCenter() ?? {
        x: origin.x + Math.cos(player.facingAngle) * 260,
        y: origin.y + Math.sin(player.facingAngle) * 260
      }
      const color =
        synergy.id === 'synergy_solar_seraph'
          ? '#FB923C'
          : synergy.id === 'synergy_astral_eclipse'
            ? '#34D399'
            : '#C084FC'
      const secondaryColor =
        synergy.id === 'synergy_solar_seraph'
          ? '#FDE047'
          : synergy.id === 'synergy_astral_eclipse'
            ? '#E0F2FE'
            : '#22D3EE'
      const critProfile = getWeaponCritProfile(synergy.weaponId)

      if (synergy.id === 'synergy_vortex_harness') {
        voidVorticesRef.current.push({
          x: target.x,
          y: target.y,
          radius: 176,
          timer: 0,
          duration: 2.1,
          damage: Math.round(baseDamage * 2.2),
          isLv5: true
        })
        attackEffectsRef.current.push({
          kind: 'synergy_burst',
          x: target.x,
          y: target.y,
          color,
          secondaryColor,
          timer: 0,
          duration: 0.9
        })
        for (const enemy of targets) {
          const center = enemy.getCenter()
          if (Math.hypot(center.x - target.x, center.y - target.y) <= 285) {
            damageEnemy(enemy, Math.round(baseDamage * 0.7), target, {
              critChanceBonus: critProfile.critChanceBonus,
              critDamageBonus: critProfile.critDamageBonus
            })
          }
        }
        floatingTextsRef.current.push({
          x: target.x,
          y: target.y - 34,
          text: 'EVENT HORIZON',
          color: '#C4B5FD',
          timer: 1.1
        })
      } else if (synergy.id === 'synergy_solar_seraph') {
        const angle = Math.atan2(target.y - origin.y, target.x - origin.x)
        const length = 650
        const halfLength = length / 2
        attackEffectsRef.current.push({
          kind: 'solar_void_rift',
          x: target.x,
          y: target.y,
          angle,
          length,
          thickness: 112,
          timer: 0,
          duration: 1.15
        })
        attackEffectsRef.current.push({
          kind: 'synergy_burst',
          x: target.x,
          y: target.y,
          color,
          secondaryColor,
          timer: 0,
          duration: 0.75
        })
        for (const enemy of targets) {
          const center = enemy.getCenter()
          const dx = center.x - target.x
          const dy = center.y - target.y
          const along = dx * Math.cos(angle) + dy * Math.sin(angle)
          const across = Math.abs(-dx * Math.sin(angle) + dy * Math.cos(angle))
          if (Math.abs(along) <= halfLength && across <= 66 + enemy.width / 2) {
            damageEnemy(enemy, Math.round(baseDamage * 2.1), origin, {
              critChanceBonus: critProfile.critChanceBonus,
              critDamageBonus: critProfile.critDamageBonus
            })
            if (enemy.isAlive) enemy.applyBurn(Math.max(8, Math.round(baseDamage * 0.38)), 3.2)
          }
        }
        explosionsRef.current.push({
          x: target.x,
          y: target.y,
          radius: 128,
          timer: 0,
          duration: 0.42,
          color: 'rgba(251, 146, 60, 0.7)'
        })
        floatingTextsRef.current.push({
          x: target.x,
          y: target.y - 34,
          text: 'RIFTCLEAVER',
          color: '#FDBA74',
          timer: 1.1
        })
      } else if (synergy.id === 'synergy_astral_eclipse') {
        const count = 10
        for (let i = 0; i < count; i++) {
          const targetEnemy = targets.length > 0 ? targets[i % targets.length] : null
          const targetCenter = targetEnemy?.getCenter()
          const aim = targetCenter
            ? Math.atan2(targetCenter.y - origin.y, targetCenter.x - origin.x) +
              (i % 2 === 0 ? -0.07 : 0.07)
            : player.facingAngle + (i / count - 0.5) * 1.35
          playerProjectilesRef.current.push(
            new Projectile({
              x: origin.x,
              y: origin.y,
              width: 19,
              height: 7,
              speed: 720,
              direction: { x: Math.cos(aim), y: Math.sin(aim) },
              damage: Math.round(baseDamage * 1.35),
              color: i % 2 === 0 ? color : secondaryColor,
              maxLifetime: 1.25,
              maxPierces: 3,
              critChanceBonus: critProfile.critChanceBonus,
              critDamageBonus: critProfile.critDamageBonus,
              type: 'Laser'
            })
          )
        }
        attackEffectsRef.current.push({
          kind: 'synergy_burst',
          x: origin.x,
          y: origin.y,
          color,
          secondaryColor,
          timer: 0,
          duration: 0.85
        })
        floatingTextsRef.current.push({
          x: origin.x,
          y: origin.y - 34,
          text: 'STARFALL ARRAY',
          color: '#A7F3D0',
          timer: 1.1
        })
      }

      weaponSynergyCooldownRef.current = synergy.cooldownSeconds
      setWeaponSynergyCooldown(synergy.cooldownSeconds)
      player.triggerWeaponAction(synergy.weaponId, Math.atan2(target.y - origin.y, target.x - origin.x))
      playSoundRef.current('wave')
    }

    const detonateProjectileImpact = (proj: Projectile) => {
      explosionsRef.current.push({
        x: proj.x,
        y: proj.y,
        radius: proj.explosionRadius,
        timer: 0,
        duration: 0.3,
        color:
          proj.burnRadius > 0
            ? 'rgba(249, 115, 22, 0.55)'
            : proj.freezeDuration > 0
              ? 'rgba(56, 189, 248, 0.55)'
              : 'rgba(255, 215, 0, 0.45)'
      })
      for (const aoeTarget of enemiesRef.current) {
        if (!aoeTarget.isAlive || aoeTarget.isSpawning || aoeTarget.isUntargetableSeal) continue
        if (
          Math.hypot(aoeTarget.getCenter().x - proj.x, aoeTarget.getCenter().y - proj.y) <=
          proj.explosionRadius + aoeTarget.width / 2
        ) {
          damageEnemy(aoeTarget, proj.damage, { x: proj.x, y: proj.y }, {
            color: proj.freezeDuration > 0 ? '#7DD3FC' : undefined,
            critChanceBonus: proj.critChanceBonus,
            critDamageBonus: proj.critDamageBonus
          })
          if (proj.freezeDuration > 0 && aoeTarget.isAlive) {
            aoeTarget.applyFreeze(proj.freezeDuration)
          }
        }
      }
      if (proj.burnRadius > 0) {
        burnZonesRef.current.push({
          x: proj.x,
          y: proj.y,
          radius: proj.burnRadius,
          timer: 0,
          duration: proj.burnDuration > 0 ? proj.burnDuration : 2.8,
          tickTimer: 0.25,
          damagePerTick:
            proj.burnDamage > 0 ? proj.burnDamage : Math.max(4, Math.round(proj.damage * 0.32)),
          isLv5: proj.color === '#FACC15'
        })
      }
      if (
        activeEvolutionIdsRef.current.has('evo_chrono_singularity') &&
        proj.explosionRadius >= 60 &&
        voidVorticesRef.current.length < 8
      ) {
        voidVorticesRef.current.push({
          x: proj.x,
          y: proj.y,
          radius: Math.max(70, proj.explosionRadius),
          timer: 0,
          duration: 0.9,
          damage: Math.max(24, Math.round(proj.damage * 0.45)),
          isLv5: true
        })
      }
    }

    const frame = (timestamp: number) => {
      const deltaTime = lastTime ? Math.min((timestamp - lastTime) / 1000, 0.05) : 0.016
      lastTime = timestamp

      const canvas = canvasRef.current
      const ctx = canvas?.getContext('2d')
      const player = playerRef.current
      const camera = cameraRef.current

      if (canvas && ctx && player && camera) {
        let cutsceneZoom = 1
        if (gameStateRef.current !== 'playing') {
          const avatar = enemiesRef.current.find((enemy) =>
            enemy.isAlive && enemy.avatarEmergenceElapsed !== null
          )
          if (avatar) {
            cutsceneZoom = computeAvatarIntroCameraFrame({
              elapsed: avatar.avatarEmergenceElapsed!,
              duration: AVATAR_CUTSCENE_DURATION_SECONDS,
              playerCenter: player.getCenter(),
              portalCenter: avatar.getCenter()
            }).zoom
          }
        }
        if (dogCutsceneRef.current?.active && gameStateRef.current !== 'playing') {
          const cs = dogCutsceneRef.current
          const liveCutsceneBoss = enemiesRef.current.find(
            (e) =>
              (cs.kind === 'dog'
                ? e.isDevourerOfGods
                : cs.kind === 'avatar_of_emptiness'
                  ? e.isAvatarOfEmptiness
                  : cs.kind === 'twin_hand_awakening'
                    ? e.twinHandBoss?.role === 'core'
                    : e.isFinalBoss || e.isWave15SpecialBoss) &&
              e.isAlive
          )
          const camFrame = computeDevourerCutsceneCameraFrame({
            elapsed: cs.elapsed,
            duration: cs.duration,
            playerCenter: player.getCenter(),
            bossFocus: liveCutsceneBoss ? liveCutsceneBoss.getCenter() : { x: cs.portalX, y: cs.portalY }
          })
          cutsceneZoom = camFrame.zoom
        }
        if (gameStateRef.current === 'playing') {
          timeSurvivedRef.current += deltaTime

          // Advance active boss entrance cutscene (Devourer of Gods beat-drop sync OR Wave 15 Final Boss)
          const activeCutscene = dogCutsceneRef.current
          if (activeCutscene?.active) {
            activeCutscene.wallElapsed += deltaTime
            if (activeCutscene.kind === 'dog') {
              const ytPlaying = youtubePlaybackStartedRef.current
              const ytTime = youtubeCurrentTimeRef.current
              if (ytPlaying && ytTime !== null) {
                // Lock cutscene progression directly to the live YouTube stream timestamp so it ends right on the beat drop
                activeCutscene.elapsed = Math.min(
                  activeCutscene.duration,
                  Math.max(activeCutscene.elapsed, ytTime)
                )
              } else if (activeCutscene.wallElapsed > 3.5) {
                // Offline/blocked embed fallback: continue advancing smoothly toward drop duration
                activeCutscene.elapsed = Math.min(
                  activeCutscene.duration,
                  activeCutscene.elapsed + deltaTime
                )
              } else {
                // Gentle rift buildup crawl while YouTube embed buffers audio
                activeCutscene.elapsed = Math.min(1.0, activeCutscene.elapsed + deltaTime * 0.45)
              }
            } else {
              activeCutscene.elapsed = Math.min(
                activeCutscene.duration,
                activeCutscene.elapsed + deltaTime
              )
            }

            const remainingCutscene = Math.max(0, activeCutscene.duration - activeCutscene.elapsed)
            for (const e of enemiesRef.current) {
              if (
                e.isAlive &&
                (activeCutscene.kind === 'dog'
                  ? e.isDevourerOfGods
                  : activeCutscene.kind === 'avatar_of_emptiness'
                    ? e.isAvatarOfEmptiness
                    : activeCutscene.kind === 'twin_hand_awakening'
                      ? e.twinHandBoss?.role === 'core'
                      : e.isFinalBoss || e.isWave15SpecialBoss)
              ) {
                e.cutsceneDelayTimer = Math.max(0.02, remainingCutscene)
              }
            }
            player.isInvulnerable = true
            player.invulnerabilityTimer = Math.max(0.4, remainingCutscene + 0.35)

            const theme = activeCutscene.theme
            if (!activeCutscene.triggeredPhase2Sound && activeCutscene.elapsed >= activeCutscene.line2Delay) {
              activeCutscene.triggeredPhase2Sound = true
              if (activeCutscene.kind === 'twin_hand_awakening') {
                playSoundRef.current('boss_warning')
              } else if (activeCutscene.kind !== 'dog') {
                playSoundRef.current('levelup')
              }
              setDogCutsceneUi({
                active: true,
                showSecondLine: true,
                opacity: 1,
                theme
              })
              dogGroundCracksRef.current.push(
                ...createDogGroundCracks(
                  activeCutscene.portalX,
                  activeCutscene.portalY,
                  activeCutscene.kind === 'twin_hand_awakening' ? 10 : 6,
                  activeCutscene.kind === 'twin_hand_awakening' ? 360 : 295,
                  Math.max(3.5, remainingCutscene + 1.6),
                  [theme.primaryColor, theme.secondaryColor]
                )
              )
              if (activeCutscene.kind === 'dog') {
                pushDogDestructiveBurst(
                  dogCutsceneParticlesRef.current,
                  activeCutscene.portalX,
                  activeCutscene.portalY,
                  {
                    shards: 34,
                    sparks: 28,
                    bolts: 7,
                    speedScale: 1.15,
                    palette: theme.palette,
                    shockwaves: [
                      { maxRadius: 340, color: theme.primaryColor, lineWidth: 5, duration: 0.85 },
                      { maxRadius: 240, color: theme.secondaryColor, lineWidth: 3.5, duration: 0.65 }
                    ]
                  }
                )
              } else if (activeCutscene.kind === 'twin_hand_awakening') {
                pushDogDestructiveBurst(
                  dogCutsceneParticlesRef.current,
                  activeCutscene.portalX,
                  activeCutscene.portalY + 34,
                  {
                    shards: 64,
                    sparks: 58,
                    bolts: 14,
                    speedScale: 1.48,
                    palette: theme.palette,
                    shockwaves: [
                      { maxRadius: 460, color: theme.primaryColor, lineWidth: 6.5, duration: 0.85 },
                      { maxRadius: 330, color: theme.secondaryColor, lineWidth: 5, duration: 0.65 },
                      { maxRadius: 220, color: '#FFFBEB', lineWidth: 4, duration: 0.45 }
                    ]
                  }
                )
                pushBossAreaInfernoBurst(
                  dogCutsceneParticlesRef.current,
                  activeCutscene.portalX,
                  activeCutscene.portalY + 34,
                  {
                    flames: 48,
                    embers: 44,
                    speedScale: 1.4,
                    palette: theme.palette,
                    coreColor: theme.coreColor,
                    shockwaves: [
                      { maxRadius: 290, color: theme.coreColor, lineWidth: 4, duration: 0.55 }
                    ]
                  }
                )
              } else if (activeCutscene.kind === 'w15_seraph') {
                pushSeraphSolarBurst(
                  dogCutsceneParticlesRef.current,
                  activeCutscene.portalX,
                  activeCutscene.portalY,
                  1.05
                )
              } else if (theme.presentation === 'dialogue') {
                pushAstralPhaseTwoRiftBurst(
                  dogCutsceneParticlesRef.current,
                  activeCutscene.portalX,
                  activeCutscene.portalY,
                  1
                )
              } else {
                pushBossAreaInfernoBurst(
                  dogCutsceneParticlesRef.current,
                  activeCutscene.portalX,
                  activeCutscene.portalY,
                  {
                    flames: 42,
                    embers: 36,
                    speedScale: 1.15,
                    palette: theme.palette,
                    coreColor: theme.coreColor,
                    shockwaves: [
                      { maxRadius: 340, color: theme.primaryColor, lineWidth: 5, duration: 0.85 },
                      { maxRadius: 240, color: theme.secondaryColor, lineWidth: 3.5, duration: 0.65 }
                    ]
                  }
                )
              }
            }

            // Continuous boss entrance particle buildup (cosmic rift for DoG vs high-density storm for Archon Malakor)
            if (
              activeCutscene.kind === 'twin_hand_awakening' &&
              !activeCutscene.triggeredScreamSound &&
              remainingCutscene <= TWIN_HAND_SCREAM_DURATION_SECONDS
            ) {
              activeCutscene.triggeredScreamSound = true
              playBossEncounterSoundRef.current('archon_shriek')
            }
            const buildupRatio = Math.min(1, activeCutscene.elapsed / activeCutscene.duration)
            const accumulationMultiplier =
              activeCutscene.kind === 'twin_hand_awakening'
                ? 34 + buildupRatio * 68
                : 16 + buildupRatio * 34
            activeCutscene.particleAccumulator += deltaTime * accumulationMultiplier
            const liveBossHead = enemiesRef.current.find(
              (e) =>
                (activeCutscene.kind === 'dog'
                  ? e.isDevourerOfGods
                : activeCutscene.kind === 'avatar_of_emptiness'
                  ? e.isAvatarOfEmptiness
                  : activeCutscene.kind === 'twin_hand_awakening'
                    ? e.twinHandBoss?.role === 'core'
                    : e.isFinalBoss || e.isWave15SpecialBoss) && e.isAlive
            )
            const burstOrigin = liveBossHead
              ? liveBossHead.getCenter()
              : { x: activeCutscene.portalX, y: activeCutscene.portalY }
            while (activeCutscene.particleAccumulator >= 1) {
              activeCutscene.particleAccumulator -= 1
              if (activeCutscene.kind === 'dog') {
                const ang = Math.random() * Math.PI * 2
                const spawnDist = 110 + Math.random() * 190
                dogCutsceneParticlesRef.current.push({
                  kind: 'spark',
                  x: activeCutscene.portalX + Math.cos(ang) * spawnDist,
                  y: activeCutscene.portalY + Math.sin(ang) * spawnDist * 0.65,
                  vx: -Math.cos(ang) * (160 + buildupRatio * 180),
                  vy: -Math.sin(ang) * (120 + buildupRatio * 140),
                  size: 2.2 + Math.random() * 2.6,
                  timer: 0,
                  duration: 0.42 + Math.random() * 0.25,
                  color: Math.random() < 0.5 ? theme.primaryColor : theme.secondaryColor,
                  attractX: activeCutscene.portalX,
                  attractY: activeCutscene.portalY
                })
                if (
                  activeCutscene.elapsed >= activeCutscene.line2Delay * 0.75 &&
                  Math.random() < 0.48 + buildupRatio * 0.35
                ) {
                  const sAng = Math.random() * Math.PI * 2
                  const sSpd = 95 + Math.random() * (180 + buildupRatio * 220)
                  dogCutsceneParticlesRef.current.push({
                    kind: 'shard',
                    x: burstOrigin.x + (Math.random() - 0.5) * 32,
                    y: burstOrigin.y + (Math.random() - 0.5) * 24,
                    vx: Math.cos(sAng) * sSpd,
                    vy: Math.sin(sAng) * sSpd,
                    size: 4 + Math.random() * 7.5,
                    angle: Math.random() * Math.PI * 2,
                    spin: (Math.random() - 0.5) * 14,
                    timer: 0,
                    duration: 0.48 + Math.random() * 0.42,
                    color: theme.palette[Math.floor(Math.random() * theme.palette.length)]
                  })
                }
                if (Math.random() < 0.22 + buildupRatio * 0.28) {
                  dogCutsceneParticlesRef.current.push(
                    createDogLightningArc(
                      activeCutscene.portalX,
                      activeCutscene.portalY,
                      Math.random() * Math.PI * 2,
                      90 + Math.random() * (110 + buildupRatio * 110),
                      Math.random() < 0.5 ? theme.primaryColor : theme.coreColor
                    )
                  )
                }
              } else if (activeCutscene.kind === 'twin_hand_awakening') {
                // High-density shriek storm: inward vortex sparks, blazing embers/flames, flying shards, & jagged bolts
                const shriekWindow = activeCutscene.elapsed >= activeCutscene.line2Delay * 0.88
                const mawY = burstOrigin.y + (shriekWindow ? 38 : 10)
                const ang = Math.random() * Math.PI * 2
                const spawnDist = 115 + Math.random() * 235
                dogCutsceneParticlesRef.current.push({
                  kind: 'spark',
                  x: burstOrigin.x + Math.cos(ang) * spawnDist,
                  y: mawY + Math.sin(ang) * spawnDist * 0.72,
                  vx: -Math.cos(ang) * (190 + buildupRatio * 240),
                  vy: -Math.sin(ang) * (150 + buildupRatio * 180),
                  size: 2.5 + Math.random() * 3.1,
                  timer: 0,
                  duration: 0.36 + Math.random() * 0.28,
                  color: theme.palette[Math.floor(Math.random() * theme.palette.length)],
                  attractX: burstOrigin.x,
                  attractY: mawY
                })
                if (Math.random() < (shriekWindow ? 0.78 : 0.42)) {
                  const sAng = Math.random() * Math.PI * 2
                  const sSpd = (shriekWindow ? 185 : 105) + Math.random() * (220 + buildupRatio * 260)
                  dogCutsceneParticlesRef.current.push({
                    kind: 'shard',
                    x: burstOrigin.x + (Math.random() - 0.5) * 44,
                    y: mawY + (Math.random() - 0.5) * 32,
                    vx: Math.cos(sAng) * sSpd,
                    vy: Math.sin(sAng) * sSpd,
                    size: 4.5 + Math.random() * 8.5,
                    angle: Math.random() * Math.PI * 2,
                    spin: (Math.random() - 0.5) * 18,
                    timer: 0,
                    duration: 0.44 + Math.random() * 0.42,
                    color: theme.palette[Math.floor(Math.random() * theme.palette.length)]
                  })
                }
                if (Math.random() < 0.65) {
                  const eAng = Math.random() * Math.PI * 2
                  const eSpd = 95 + Math.random() * (180 + buildupRatio * 190)
                  dogCutsceneParticlesRef.current.push({
                    kind: 'ember',
                    x: burstOrigin.x + (Math.random() - 0.5) * 76,
                    y: mawY + (Math.random() - 0.5) * 44,
                    vx: Math.cos(eAng) * eSpd,
                    vy: Math.sin(eAng) * eSpd - 65,
                    size: 2.2 + Math.random() * 3.4,
                    timer: 0,
                    duration: 0.48 + Math.random() * 0.48,
                    color: Math.random() < 0.5 ? '#FDE68A' : '#FB7185',
                    swayPhase: Math.random() * Math.PI * 2
                  })
                }
                if (Math.random() < (shriekWindow ? 0.42 : 0.24)) {
                  dogCutsceneParticlesRef.current.push(
                    createDogLightningArc(
                      burstOrigin.x,
                      mawY,
                      Math.random() * Math.PI * 2,
                      110 + Math.random() * (135 + buildupRatio * 120),
                      Math.random() < 0.5 ? theme.primaryColor : theme.coreColor
                    )
                  )
                }
              } else if (activeCutscene.kind === 'w15_seraph') {
                const angle = Math.random() * Math.PI * 2
                const speed = 90 + Math.random() * 170
                dogCutsceneParticlesRef.current.push({
                  kind: 'spark',
                  x: burstOrigin.x,
                  y: burstOrigin.y,
                  vx: Math.cos(angle) * speed,
                  vy: Math.sin(angle) * speed,
                  size: 2.5 + Math.random() * 2.5,
                  timer: 0,
                  duration: 0.5 + Math.random() * 0.35,
                  color: Math.random() < 0.5 ? theme.primaryColor : theme.secondaryColor
                })
                if (Math.random() < 0.08) {
                  dogCutsceneParticlesRef.current.push(
                    createDogLightningArc(
                      burstOrigin.x,
                      burstOrigin.y,
                      Math.random() * Math.PI * 2,
                      90 + Math.random() * 100,
                      theme.primaryColor
                    )
                  )
                }
              } else if (theme.presentation === 'dialogue') {
                if (Math.random() < 0.24) {
                  pushAstralOrbitStar(
                    dogCutsceneParticlesRef.current,
                    burstOrigin.x,
                    burstOrigin.y,
                    0.65
                  )
                }
                if (Math.random() < 0.035) {
                  dogCutsceneParticlesRef.current.push(
                    createDogLightningArc(
                      burstOrigin.x,
                      burstOrigin.y,
                      Math.random() * Math.PI * 2,
                      80 + Math.random() * 150,
                      Math.random() < 0.5 ? theme.primaryColor : theme.secondaryColor
                    )
                  )
                }
              } else {
                // Area-themed roaring flame tongues & convective rising embers around Wave 15 Final Boss
                const fAng = Math.random() * Math.PI * 2
                const ringR = 16 + Math.random() * (56 + buildupRatio * 48)
                const radialOut = 32 + buildupRatio * 105
                dogCutsceneParticlesRef.current.push({
                  kind: 'flame',
                  x: burstOrigin.x + Math.cos(fAng) * ringR,
                  y: burstOrigin.y + Math.sin(fAng) * ringR * 0.55 + 16,
                  vx: Math.cos(fAng) * radialOut,
                  vy: Math.sin(fAng) * radialOut * 0.35 - (55 + Math.random() * 95),
                  radius: 9 + Math.random() * (12 + buildupRatio * 9),
                  riseSpeed: 120 + Math.random() * (140 + buildupRatio * 110),
                  swayPhase: Math.random() * Math.PI * 2,
                  swayAmp: 24 + Math.random() * 38,
                  timer: 0,
                  duration: 0.45 + Math.random() * 0.45,
                  color: theme.palette[Math.floor(Math.random() * theme.palette.length)],
                  coreColor: theme.coreColor
                })
                if (Math.random() < 0.72 + buildupRatio * 0.25) {
                  const eAng = Math.random() * Math.PI * 2
                  const eSpd = 65 + Math.random() * (145 + buildupRatio * 140)
                  dogCutsceneParticlesRef.current.push({
                    kind: 'ember',
                    x: burstOrigin.x + (Math.random() - 0.5) * 90,
                    y: burstOrigin.y + (Math.random() - 0.5) * 45 + 12,
                    vx: Math.cos(eAng) * eSpd,
                    vy: -75 - Math.random() * (110 + buildupRatio * 90),
                    size: 2.0 + Math.random() * 3.0,
                    timer: 0,
                    duration: 0.55 + Math.random() * 0.55,
                    color: Math.random() < 0.5 ? theme.primaryColor : theme.secondaryColor,
                    swayPhase: Math.random() * Math.PI * 2
                  })
                }
              }
            }

            // Rhythmic pre-drop shockwave pulses during final buildup crescendo
            const preDropStart =
              activeCutscene.kind === 'dog'
                ? Math.max(4.5, activeCutscene.duration - 3.6)
                : activeCutscene.kind === 'twin_hand_awakening'
                  ? activeCutscene.line2Delay
                  : Math.max(activeCutscene.line2Delay + 0.5, activeCutscene.duration - 2.0)
            const pulseInterval =
              activeCutscene.kind === 'dog'
                ? 0.85
                : activeCutscene.kind === 'twin_hand_awakening'
                  ? 0.42
                  : 0.62
            if (activeCutscene.elapsed >= preDropStart) {
              const pulseBucket = Math.floor((activeCutscene.elapsed - preDropStart) / pulseInterval) + 1
              if (pulseBucket > activeCutscene.pulseStep) {
                activeCutscene.pulseStep = pulseBucket
                if (activeCutscene.kind === 'dog') {
                  pushDogDestructiveBurst(
                    dogCutsceneParticlesRef.current,
                    activeCutscene.portalX,
                    activeCutscene.portalY,
                    {
                      shards: 16,
                      sparks: 16,
                      bolts: 5,
                      speedScale: 1.05,
                      palette: theme.palette,
                      shockwaves: [
                        {
                          maxRadius: 240 + pulseBucket * 38,
                          color: pulseBucket % 2 === 0 ? theme.primaryColor : theme.secondaryColor,
                          lineWidth: 4,
                          duration: 0.55
                        }
                      ]
                    }
                  )
                } else if (activeCutscene.kind === 'twin_hand_awakening') {
                  pushDogDestructiveBurst(
                    dogCutsceneParticlesRef.current,
                    activeCutscene.portalX,
                    activeCutscene.portalY + 34,
                    {
                      shards: 26,
                      sparks: 28,
                      bolts: 8,
                      speedScale: 1.25,
                      palette: theme.palette,
                      shockwaves: [
                        {
                          maxRadius: 280 + pulseBucket * 34,
                          color: pulseBucket % 2 === 0 ? '#FFFBEB' : theme.primaryColor,
                          lineWidth: 4.5,
                          duration: 0.52
                        }
                      ]
                    }
                  )
                } else if (activeCutscene.kind === 'w15_seraph') {
                  pushSeraphSolarBurst(
                    dogCutsceneParticlesRef.current,
                    activeCutscene.portalX,
                    activeCutscene.portalY,
                    0.55
                  )
                } else if (theme.presentation === 'dialogue') {
                  pushAstralPhaseTwoRiftBurst(
                    dogCutsceneParticlesRef.current,
                    activeCutscene.portalX,
                    activeCutscene.portalY,
                    0.55
                  )
                } else {
                  pushBossAreaInfernoBurst(
                    dogCutsceneParticlesRef.current,
                    activeCutscene.portalX,
                    activeCutscene.portalY,
                    {
                      flames: 26,
                      embers: 22,
                      speedScale: 1.08,
                      palette: theme.palette,
                      coreColor: theme.coreColor,
                      shockwaves: [
                        {
                          maxRadius: 240 + pulseBucket * 38,
                          color: pulseBucket % 2 === 0 ? theme.primaryColor : theme.secondaryColor,
                          lineWidth: 4,
                          duration: 0.55
                        }
                      ]
                    }
                  )
                }
              }
            }

            const fadeSpan = activeCutscene.kind === 'dog' ? 1.1 : 0.75
            const fadeStart = Math.max(0, activeCutscene.duration - fadeSpan)
            if (activeCutscene.elapsed >= fadeStart && activeCutscene.elapsed < activeCutscene.duration) {
              const fadeAlpha = Math.max(0, Math.min(1, remainingCutscene / fadeSpan))
              const quantized = Math.round(fadeAlpha * 20) * 5
              if (quantized !== activeCutscene.lastOpacityStep) {
                activeCutscene.lastOpacityStep = quantized
                setDogCutsceneUi({
                  active: true,
                  showSecondLine: true,
                  opacity: fadeAlpha,
                  theme
                })
              }
            }
            if (activeCutscene.elapsed >= activeCutscene.duration) {
              for (const e of enemiesRef.current) {
                if (
                  e.isAlive &&
                  (activeCutscene.kind === 'dog'
                    ? e.isDevourerOfGods
                    : activeCutscene.kind === 'avatar_of_emptiness'
                      ? e.isAvatarOfEmptiness
                      : activeCutscene.kind === 'twin_hand_awakening'
                        ? e.twinHandBoss?.role === 'core'
                        : e.isFinalBoss || e.isWave15SpecialBoss)
                ) {
                  if (activeCutscene.kind === 'twin_hand_awakening') {
                    unsealTwinHandCore(e)
                    const center = e.getCenter()
                    floatingTextsRef.current.push({
                      x: center.x,
                      y: e.y - 30,
                      text: 'THE SOVEREIGN UNSEALED!',
                      color: '#FDE68A',
                      timer: 2.2
                    })
                  } else {
                    e.cutsceneDelayTimer = 0
                    e.spawnTime = Math.max(e.spawnTime, e.spawnDelay)
                    e.isSpawning = false
                  }
                }
              }
              explosionsRef.current.push({
                x: activeCutscene.portalX,
                y: activeCutscene.portalY,
                radius: 340,
                timer: 0,
                duration: 0.65,
                color: theme.secondaryColor
              })
              dogGroundCracksRef.current.push(
                ...createDogGroundCracks(
                  activeCutscene.portalX,
                  activeCutscene.portalY,
                  10,
                  360,
                  1.8,
                  [theme.primaryColor, theme.secondaryColor]
                )
              )
              if (activeCutscene.kind === 'dog') {
                pushDogDestructiveBurst(
                  dogCutsceneParticlesRef.current,
                  activeCutscene.portalX,
                  activeCutscene.portalY,
                  {
                    shards: 64,
                    sparks: 56,
                    bolts: 12,
                    speedScale: 1.45,
                    palette: theme.palette,
                    shockwaves: [
                      { maxRadius: 520, color: theme.primaryColor, lineWidth: 7, duration: 0.78 },
                      { maxRadius: 380, color: theme.secondaryColor, lineWidth: 5.5, duration: 0.6 },
                      { maxRadius: 260, color: '#FFFFFF', lineWidth: 4, duration: 0.42 }
                    ]
                  }
                )
              } else if (activeCutscene.kind === 'twin_hand_awakening') {
                pushDogDestructiveBurst(
                  dogCutsceneParticlesRef.current,
                  activeCutscene.portalX,
                  activeCutscene.portalY,
                  {
                    shards: 88,
                    sparks: 76,
                    bolts: 16,
                    speedScale: 1.58,
                    palette: theme.palette,
                    shockwaves: [
                      { maxRadius: 560, color: theme.primaryColor, lineWidth: 7.5, duration: 0.85 },
                      { maxRadius: 420, color: theme.secondaryColor, lineWidth: 6, duration: 0.65 },
                      { maxRadius: 280, color: '#FFFBEB', lineWidth: 4.5, duration: 0.45 }
                    ]
                  }
                )
                pushBossAreaInfernoBurst(
                  dogCutsceneParticlesRef.current,
                  activeCutscene.portalX,
                  activeCutscene.portalY,
                  {
                    flames: 78,
                    embers: 72,
                    speedScale: 1.5,
                    palette: theme.palette,
                    coreColor: theme.coreColor,
                    shockwaves: [
                      { maxRadius: 340, color: '#A855F7', lineWidth: 4.5, duration: 0.55 }
                    ]
                  }
                )
              } else if (theme.presentation === 'dialogue') {
                pushAstralPhaseTwoRiftBurst(
                  dogCutsceneParticlesRef.current,
                  activeCutscene.portalX,
                  activeCutscene.portalY,
                  1.5
                )
              } else {
                pushBossAreaInfernoBurst(
                  dogCutsceneParticlesRef.current,
                  activeCutscene.portalX,
                  activeCutscene.portalY,
                  {
                    flames: 72,
                    embers: 68,
                    speedScale: 1.45,
                    palette: theme.palette,
                    coreColor: theme.coreColor,
                    shockwaves: [
                      { maxRadius: 520, color: theme.primaryColor, lineWidth: 7, duration: 0.78 },
                      { maxRadius: 380, color: theme.secondaryColor, lineWidth: 5.5, duration: 0.6 },
                      { maxRadius: 260, color: '#FFFFFF', lineWidth: 4, duration: 0.42 }
                    ]
                  }
                )
              }
              dogPostDropRef.current = {
                elapsed: 0,
                duration: activeCutscene.duration,
                line2Delay: activeCutscene.line2Delay,
                theme
              }
              dogCutsceneRef.current = null
              setDogCutsceneUi(null)
              playSoundRef.current('wave')
            }
          }

          // 1. Movement (Keyboard + Touch D-pad + Shield Paladin Spacebar Dash)
          dashCooldownRef.current = Math.max(0, dashCooldownRef.current - deltaTime)
          weaponSynergyCooldownRef.current = Math.max(
            0,
            weaponSynergyCooldownRef.current - deltaTime
          )
          classAbilityCooldownRef.current = Math.max(
            0,
            classAbilityCooldownRef.current - deltaTime
          )
          if (classAbilityZoneRef.current) {
            const abilityZone = classAbilityZoneRef.current
            abilityZone.timer += deltaTime
            const abilityPc = player.getCenter()
            abilityZone.x = abilityPc.x
            abilityZone.y = abilityPc.y
            abilityZone.tickTimer += deltaTime
            if (abilityZone.tickTimer >= 0.25) {
              abilityZone.tickTimer -= 0.25
              const abilityTick = Math.max(1, Math.round(abilityZone.dps * 0.25))
              for (const enemy of enemiesRef.current) {
                if (!enemy.isAlive || enemy.isSpawning || enemy.isUntargetableSeal) continue
                const abilityEc = enemy.getCenter()
                if (
                  Math.hypot(abilityEc.x - abilityZone.x, abilityEc.y - abilityZone.y) <=
                  abilityZone.radius + enemy.width / 2
                ) {
                  damageEnemy(enemy, abilityTick, { x: abilityZone.x, y: abilityZone.y })
                }
              }
            }
            if (abilityZone.timer >= abilityZone.duration) {
              classAbilityZoneRef.current = null
            }
          }
          if (spiritLegionRef.current) {
            spiritLegionRef.current.timer += deltaTime
            if (spiritLegionRef.current.timer >= spiritLegionRef.current.duration) {
              summonsRef.current = summonsRef.current.filter(
                (s) => s.upgradeId !== 'class_spirit_legion'
              )
              for (const doubled of spiritLegionRef.current.doubled) {
                if (summonsRef.current.includes(doubled)) {
                  doubled.damage = Math.max(1, Math.round(doubled.damage / 2))
                }
              }
              spiritLegionRef.current = null
            }
          }
          for (let oi = lifestealOrbsRef.current.length - 1; oi >= 0; oi--) {
            const orb = lifestealOrbsRef.current[oi]
            orb.timer += deltaTime
            const orbTarget = player.getCenter()
            const odx = orbTarget.x - orb.x
            const ody = orbTarget.y - orb.y
            const odist = Math.hypot(odx, ody) || 1
            const orbSpeed = 380 + orb.timer * 340
            if (odist > 5) {
              orb.x += (odx / odist) * orbSpeed * deltaTime
              orb.y += (ody / odist) * orbSpeed * deltaTime
            }
            orb.trail.push({ x: orb.x, y: orb.y, alpha: 0.85 })
            if (orb.trail.length > 16) orb.trail.shift()
            for (const tp of orb.trail) tp.alpha -= deltaTime * 2.1
            while (orb.trail.length > 0 && orb.trail[0].alpha <= 0) orb.trail.shift()
            if (odist <= 14 || orb.timer >= orb.duration) {
              lifestealOrbsRef.current.splice(oi, 1)
              if (player.isAlive && orb.heal > 0) {
                player.heal(orb.heal)
                setHealth(player.health)
                floatingTextsRef.current.push({
                  x: orbTarget.x + (Math.random() * 22 - 11),
                  y: orbTarget.y - 30,
                  text: `+${orb.heal} HP`,
                  color: '#4ADE80',
                  timer: 0.85,
                  maxTimer: 0.85,
                  isCrit: false,
                  swayPhase: 0
                })
                explosionsRef.current.push({
                  x: orbTarget.x,
                  y: orbTarget.y,
                  radius: 44,
                  timer: 0,
                  duration: 0.3,
                  color: 'rgba(74, 222, 128, 0.45)'
                })
                playSoundRef.current('siphon_drain')
              }
            }
          }
          const equippedWeaponClassNow = equippedWeaponIdRef.current
            ? getWeaponClass(equippedWeaponIdRef.current)
            : null
          if (equippedWeaponClassNow === 'mage') {
            mageLifestealEmitTimerRef.current += deltaTime
            if (
              mageLifestealEmitTimerRef.current >= MAGE_LIFESTEAL_EMIT_INTERVAL &&
              mageLifestealPoolRef.current >= MAGE_LIFESTEAL_MIN_ORB_HEAL
            ) {
              mageLifestealEmitTimerRef.current = 0
              const emitCenter = player.getCenter()
              const emitAngle = Math.random() * Math.PI * 2
              spawnLifestealOrb(
                emitCenter.x + Math.cos(emitAngle) * 130,
                emitCenter.y + Math.sin(emitAngle) * 130,
                mageLifestealPoolRef.current
              )
              mageLifestealPoolRef.current = 0
            }
          } else {
            mageLifestealPoolRef.current = 0
          }
          const kbMove = inputRef.current?.getMovementVector() || { x: 0, y: 0 }
          const touchMove = touchDirRef.current
          let moveX = kbMove.x + touchMove.x
          let moveY = kbMove.y + touchMove.y
          const mag = Math.hypot(moveX, moveY)
          if (mag > 1) {
            moveX /= mag
            moveY /= mag
          }
          if (mag > 0.05) {
            lastMoveDirRef.current = { x: moveX, y: moveY }
          }
          const preMovePlayerCenter = player.getCenter()

          if (dashTimerRef.current > 0) {
            dashTimerRef.current = Math.max(0, dashTimerRef.current - deltaTime)
            player.x = Math.max(
              0,
              Math.min(
                ARENA_SIZE - player.width,
                player.x + dashDirRef.current.x * HERO_ABILITY_CONSTANTS.PALADIN_DASH_SPEED * deltaTime
              )
            )
            player.y = Math.max(
              0,
              Math.min(
                ARENA_SIZE - player.height,
                player.y + dashDirRef.current.y * HERO_ABILITY_CONSTANTS.PALADIN_DASH_SPEED * deltaTime
              )
            )
            player.update({ x: 0, y: 0 }, deltaTime)
            dashAfterimagesRef.current.push({
              x: player.x,
              y: player.y,
              timer: 0,
              duration: 0.24
            })
            if (dashAfterimagesRef.current.length > 12) {
              dashAfterimagesRef.current.shift()
            }

            // Shield bash knockback + impact damage during dash
            const dashPc = player.getCenter()
            for (const enemy of enemiesRef.current) {
              if (!enemy.isAlive || enemy.isSpawning || dashHitEnemiesRef.current.has(enemy)) continue
              const ec = enemy.getCenter()
              const dist = Math.hypot(ec.x - dashPc.x, ec.y - dashPc.y)
              if (dist <= player.width / 2 + enemy.width / 2 + 16) {
                dashHitEnemiesRef.current.add(enemy)
                const pushLen = dist || 1
                if (!enemy.isKnockbackImmune) {
                  enemy.x += ((ec.x - dashPc.x) / pushLen) * PALADIN_SHIELD_BASH_KNOCKBACK_PX
                  enemy.y += ((ec.y - dashPc.y) / pushLen) * PALADIN_SHIELD_BASH_KNOCKBACK_PX
                }
                damageEnemy(
                  enemy,
                  Math.max(
                    12,
                    Math.round(player.maxHealth * getPaladinConfig(heroUpgradeLevelRef.current).bashDamageRatio)
                  ),
                  dashPc
                )
              }
            }
          } else {
            player.update({ x: moveX, y: moveY }, deltaTime)
          }

          for (let ai = dashAfterimagesRef.current.length - 1; ai >= 0; ai--) {
            dashAfterimagesRef.current[ai].timer += deltaTime
            if (dashAfterimagesRef.current[ai].timer >= dashAfterimagesRef.current[ai].duration) {
              dashAfterimagesRef.current.splice(ai, 1)
            }
          }

          if (bossArenaRef.current) {
            const ba = bossArenaRef.current
            player.x = Math.max(ba.left + 16, Math.min(ba.left + ba.width - player.width - 16, player.x))
            player.y = Math.max(ba.top + 16, Math.min(ba.top + ba.height - player.height - 16, player.y))
          }
          for (const enemy of enemiesRef.current) {
            if (!enemy.isAlive || !enemy.isAstralScourge) continue
            const currentCenter = player.getCenter()
            const ringPush = resolveAstralOrbitalRingCollision(
              enemy,
              {
                x: currentCenter.x,
                y: currentCenter.y,
                radius: Math.max(12, player.width * 0.42)
              },
              preMovePlayerCenter
            )
            if (ringPush.collided) {
              player.x = Math.max(0, Math.min(ARENA_SIZE - player.width, ringPush.x - player.width / 2))
              player.y = Math.max(0, Math.min(ARENA_SIZE - player.height, ringPush.y - player.height / 2))
              if (bossArenaRef.current) {
                const ba = bossArenaRef.current
                player.x = Math.max(ba.left + 16, Math.min(ba.left + ba.width - player.width - 16, player.x))
                player.y = Math.max(ba.top + 16, Math.min(ba.top + ba.height - player.height - 16, player.y))
              }
            }
          }
          const updatedCenter = player.getCenter()
          playerTrailRef.current.push({ x: updatedCenter.x, y: updatedCenter.y })
          if (playerTrailRef.current.length > 48) {
            playerTrailRef.current.shift()
          }
          const activeCutsceneCamera = dogCutsceneRef.current
          const emergingAvatar = enemiesRef.current.find((enemy) =>
            enemy.isAlive && enemy.isAvatarOfEmptiness && enemy.avatarEmergenceElapsed !== null
          )
          if (emergingAvatar) {
            const frame = computeAvatarIntroCameraFrame({
              elapsed: emergingAvatar.avatarEmergenceElapsed!,
              duration: AVATAR_CUTSCENE_DURATION_SECONDS,
              playerCenter: updatedCenter,
              portalCenter: emergingAvatar.getCenter()
            })
            camera.updateWithLerp(frame.focusX, frame.focusY, 0.16)
            cutsceneZoom = frame.zoom
            player.isInvulnerable = true
            player.invulnerabilityTimer = Math.max(0.4, player.invulnerabilityTimer)
          } else if (activeCutsceneCamera?.active) {
            const liveFocusBoss = enemiesRef.current.find(
              (e) =>
                (activeCutsceneCamera.kind === 'dog'
                  ? e.isDevourerOfGods
                  : activeCutsceneCamera.kind === 'avatar_of_emptiness'
                    ? e.isAvatarOfEmptiness
                    : activeCutsceneCamera.kind === 'twin_hand_awakening'
                      ? e.twinHandBoss?.role === 'core'
                      : e.isFinalBoss || e.isWave15SpecialBoss) && e.isAlive
            )
            const bossFocus = liveFocusBoss
              ? liveFocusBoss.getCenter()
              : { x: activeCutsceneCamera.portalX, y: activeCutsceneCamera.portalY }
            const camFrame = computeDevourerCutsceneCameraFrame({
              elapsed: activeCutsceneCamera.elapsed,
              duration: activeCutsceneCamera.duration,
              playerCenter: updatedCenter,
              bossFocus
            })
            camera.updateWithLerp(camFrame.focusX, camFrame.focusY, 0.24)
            cutsceneZoom = camFrame.zoom
          } else if (malakorCrashStateRef.current?.zoomActive) {
            const crashState = malakorCrashStateRef.current
            const liveMalakor = enemiesRef.current.find(
              (e) => e.twinHandBoss?.role === 'core' && e.isAlive
            )
            const bossFocus = liveMalakor
              ? liveMalakor.getCenter()
              : { x: crashState.focusX, y: crashState.focusY }
            const camFrame = computeDevourerCutsceneCameraFrame({
              elapsed: crashState.zoomElapsed,
              duration: crashState.zoomDuration,
              playerCenter: updatedCenter,
              bossFocus
            })
            camera.updateWithLerp(camFrame.focusX, camFrame.focusY, 0.26)
            cutsceneZoom = camFrame.zoom
            player.isInvulnerable = true
            player.invulnerabilityTimer = Math.max(0.35, player.invulnerabilityTimer)
          } else if (
            enemiesRef.current.some(
              (e) =>
                e.isInferoChampion &&
                e.isAlive &&
                e.telegraphs.some((telegraph) => telegraph.kind === 'infero_spinning_lattice')
            )
          ) {
            const inferoArenaCenter = { x: ARENA_SIZE / 2, y: ARENA_SIZE / 2 }
            const focusX = (updatedCenter.x + inferoArenaCenter.x) / 2
            const focusY = (updatedCenter.y + inferoArenaCenter.y) / 2
            camera.updateWithLerp(focusX, focusY, 0.12)
          } else if (bossArenaRef.current) {
            const ba = bossArenaRef.current
            camera.update(ba.left + ba.width / 2, ba.top + ba.height / 2)
          } else {
            camera.update(updatedCenter.x, updatedCenter.y)
          }

          // Secret encounters pause the existing wave until their complete roster is defeated.
          const exoEncounter = exoEncounterRef.current
          if (exoEncounter) {
            exoEncounter.update()
            const announcement = exoEncounter.consumeAnnouncement()
            if (announcement) {
              if (!exoEncounter.completed) {
                exoSpawnBannerRef.current = {
                  title: exoEncounter.announcementTitle,
                  subtitle: announcement,
                  accent: exoEncounter.announcementAccent,
                  startedAt: timeSurvivedRef.current
                }
                const announcementTitle = exoEncounter.announcementTitle.toUpperCase()
                if (announcementTitle.includes('ARTEMIS') || announcementTitle.includes('APOLLO')) {
                  playExoMechSoundRef.current('twins_target_selection')
                } else if (announcementTitle.includes('ARES') && [4, 6, 7].includes(exoEncounter.phase)) {
                  playExoMechSoundRef.current('ares_enraged')
                }
              }
            }
            if (exoEncounter.completed) {
              const core = {
                x: exoEncounter.bounds.left + exoEncounter.bounds.width / 2,
                y: exoEncounter.bounds.top + exoEncounter.bounds.height / 2
              }
              for (const [index, color] of ['#F472B6', '#FB923C', '#4ADE80', '#22D3EE'].entries()) {
                explosionsRef.current.push({
                  x: core.x + Math.cos(index * Math.PI / 2) * 65,
                  y: core.y + Math.sin(index * Math.PI / 2) * 65,
                  radius: 145 + index * 14, timer: 0, duration: 0.85, color
                })
              }
              playSoundRef.current('explosion')
              playExoMechSoundRef.current('exo_killed')
              exoEncounterRef.current = null
              exoTelegraphSoundedRef.current.clear()
              exoAresCircleAudioActiveRef.current.clear()
              exoSpawnBannerRef.current = null
              dogBossActiveRef.current = false
              bossArenaRef.current = null
              waveElapsedRef.current = 0
              spawnAccumulatorRef.current = 0
              bossSpawnedWaveRef.current = 0
              finalBossSpawnedRef.current = false
              toast.success('EXO MECHS DEFEATED — normal waves resumed.')
              playMusicRef.current('gameplay')
              if (waveRef.current % WAVE_CONFIG.BOSS_WAVE_INTERVAL === 0) {
                spawnEnemyForWave(waveRef.current, true)
              }
            }
          }

          reaperSiphonCooldownRef.current = Math.max(0, reaperSiphonCooldownRef.current - deltaTime)
          bladeBallisticCooldownRef.current = Math.max(0, bladeBallisticCooldownRef.current - deltaTime)

          // Cryo Sentinel passive frost pulse + Shatter Prism Refractors rays
          if (player.hero?.id === 'hero_09') {
            const cryoHeroCfg = getCryoSentinelConfig(heroUpgradeLevelRef.current)
            cryoSentinelPulseTimerRef.current += deltaTime
            if (cryoSentinelPulseTimerRef.current >= cryoHeroCfg.pulseInterval) {
              cryoSentinelPulseTimerRef.current = 0
              explosionsRef.current.push({
                x: updatedCenter.x,
                y: updatedCenter.y,
                radius: cryoHeroCfg.pulseRadius,
                timer: 0,
                duration: 0.42,
                color: 'rgba(56, 189, 248, 0.5)'
              })
              for (const enemy of enemiesRef.current) {
                if (!enemy.isAlive || enemy.isSpawning || enemy.isUntargetableSeal) continue
                const ec = enemy.getCenter()
                if (
                  Math.hypot(ec.x - updatedCenter.x, ec.y - updatedCenter.y) <=
                  cryoHeroCfg.pulseRadius + enemy.width / 2
                ) {
                  damageEnemy(enemy, cryoHeroCfg.pulseDamage, updatedCenter, { color: '#7DD3FC' })
                  if (enemy.isAlive) {
                    enemy.applyFreeze(cryoHeroCfg.freezeDuration)
                  }
                }
              }
              if (activeEvolutionIdsRef.current.has('evo_shatter_prism')) {
                const spinOffset = timeSurvivedRef.current * 0.7
                for (let k = 0; k < 4; k++) {
                  const a = spinOffset + (k / 4) * Math.PI * 2
                  playerProjectilesRef.current.push(
                    new Projectile({
                      x: updatedCenter.x,
                      y: updatedCenter.y,
                      width: 14,
                      height: 8,
                      speed: 620,
                      direction: { x: Math.cos(a), y: Math.sin(a) },
                      damage: Math.max(24, Math.round(cryoHeroCfg.pulseDamage * 1.1)),
                      color: '#38BDF8',
                      maxLifetime: 0.9,
                      maxPierces: 5,
                      freezeDuration: 0.9,
                      type: 'Laser'
                    })
                  )
                }
              }
            }
          }

          // Starforge Pyromancer moving flame ember trail
          if (player.hero?.id === 'hero_10' && mag > 0.05) {
            pyroTrailTimerRef.current += deltaTime
            if (pyroTrailTimerRef.current >= 0.4) {
              pyroTrailTimerRef.current = 0
              const pyroHeroCfg = getStarforgePyromancerConfig(heroUpgradeLevelRef.current)
              if (burnZonesRef.current.length >= 12) {
                burnZonesRef.current.shift()
              }
              burnZonesRef.current.push({
                x: updatedCenter.x,
                y: updatedCenter.y,
                radius: 44,
                timer: 0,
                duration: 2.2,
                tickTimer: 0.25,
                damagePerTick: pyroHeroCfg.trailTickDamage,
                isLv5: heroUpgradeLevelRef.current >= 3
              })
            }
          } else if (player.hero?.id === 'hero_10') {
            pyroTrailTimerRef.current = Math.min(0.35, pyroTrailTimerRef.current + deltaTime * 0.5)
          }

          // 2. Wave + Breather State Machine (paused during secret encounters, Practice & Boss Rush)
          const areaMaxWave = dailyChallengeRunRef.current
            ? DAILY_CHALLENGE_MAX_WAVE
            : getAreaMaxWave(areaRef.current.id)
          if (dogBossActiveRef.current || bossPracticeRunRef.current || bossRushRunRef.current) {
            spawnAccumulatorRef.current = 0
          } else if (isBreatherRef.current) {
            breatherElapsedRef.current += deltaTime
            if (breatherElapsedRef.current >= WAVE_CONFIG.BREATHER_DURATION_SECONDS) {
              isBreatherRef.current = false
              breatherElapsedRef.current = 0
              if (waveRef.current < areaMaxWave || endlessModeRef.current) {
                waveRef.current += 1
              }
              waveElapsedRef.current = 0
              rangedSpawnedInWaveRef.current = 0
              waveTookDamageRef.current = false
              setIsBreather(false)
              setWave(waveRef.current)
              setDevRunStatus({ currentWave: waveRef.current })
              playSoundRef.current('wave')
              const newlyUnlockedHeroes = checkAndSyncMilestoneHeroUnlocks(
                user?.id || 'guest_user',
                waveRef.current
              )
              for (const unlockedHero of newlyUnlockedHeroes) {
                toast.success(`HERO UNLOCKED: ${unlockedHero.name}!`)
              }

              if (
                (areaRef.current.id === 'astral_citadel' ||
                  areaRef.current.id === 'molten_starforge' ||
                  areaRef.current.id === 'chronos_singularity') &&
                waveRef.current === 15
              ) {
                // Area 2, 3, and 4 Wave 15 are dedicated boss duels; clear prior-wave survivors.
                enemiesRef.current = enemiesRef.current.filter((e) => e.isBoss && e.isAlive)
                spawnAccumulatorRef.current = 0
                if (!bossArenaRef.current) {
                  const aw = canvas.width
                  const ah = canvas.height
                  const left = Math.max(24, Math.min(ARENA_SIZE - aw - 24, updatedCenter.x - aw / 2))
                  const top = Math.max(24, Math.min(ARENA_SIZE - ah - 24, updatedCenter.y - ah / 2))
                  bossArenaRef.current = { left, top, width: aw, height: ah }
                  const bossAnchorX = left + aw / 2
                  const bossAnchorY = top + Math.max(210, Math.round(ah * 0.27))
                  if (Math.hypot(updatedCenter.x - bossAnchorX, updatedCenter.y - bossAnchorY) < 130) {
                    player.y = Math.min(top + ah - player.height - 40, bossAnchorY + 185)
                  }
                }
              }

              if (waveRef.current === areaMaxWave && !endlessModeRef.current) {
                // Disable regular spawns & remove leftover regular adds for pure Final Boss duel
                enemiesRef.current = enemiesRef.current.filter((e) => e.isBoss && e.isAlive)

                if (
                  areaRef.current.id !== 'astral_citadel' &&
                  areaRef.current.id !== 'chronos_singularity'
                ) {
                  // Lock visible Boss Arena around current screen for stationary Area Final Boss
                  if (!bossArenaRef.current) {
                    const aw = canvas.width
                    const ah = canvas.height
                    const left = Math.max(24, Math.min(ARENA_SIZE - aw - 24, updatedCenter.x - aw / 2))
                    const top = Math.max(24, Math.min(ARENA_SIZE - ah - 24, updatedCenter.y - ah / 2))
                    bossArenaRef.current = { left, top, width: aw, height: ah }
                    const bossAnchorX = left + aw / 2
                    const bossAnchorY = top + Math.max(210, Math.round(ah * 0.27))
                    if (Math.hypot(updatedCenter.x - bossAnchorX, updatedCenter.y - bossAnchorY) < 130) {
                      player.y = Math.min(top + ah - player.height - 40, bossAnchorY + 185)
                    }
                  }
                } else {
                  // Area 2 Astral Scourge & Area 4 Archon Malakor hover/roam across the wider open arena
                  bossArenaRef.current = null
                }

                if (!finalBossSpawnedRef.current) {
                  finalBossSpawnedRef.current = true
                  bossSpawnedWaveRef.current = areaMaxWave
                  spawnEnemyForWave(areaMaxWave, true)
                  toast.warning(
                    dailyChallengeRunRef.current
                      ? 'FINAL WAVE 10 — CHRONO-ECLIPSE SOVEREIGN: Evade chrono-lattices, cross-arena sweeps & meteor salvos!'
                      : areaRef.current.id === 'chronos_singularity'
                        ? 'FINAL WAVE 20 — ARCHON MALAKOR: Shatter Bastion Fist & Rift Claw to break the Chronos Seal!'
                        : areaRef.current.id === 'molten_starforge'
                          ? 'FINAL WAVE 20 — PRIMORDIAL STARFORGE: Watch the marked cinder lanes and expanding core rings!'
                          : areaRef.current.id === 'astral_citadel'
                            ? 'FINAL WAVE 20 — ASTRAL SCOURGE: Evade laser grids, portal lunges & splitting astral orbs!'
                            : 'FINAL WAVE 15: Dodge closing side lasers, tracking strikes & bullet hell!'
                  )
                }
              } else {
                // Wave-start swarm reinforcement surge scaled per wave (melee first so ranged don't stack)
                if (
                  shouldSpawnRegularEnemiesInWave(
                    waveRef.current,
                    endlessModeRef.current,
                    dogBossActiveRef.current,
                    areaRef.current.id
                  )
                ) {
                  const waveCfg = getWaveSpawnConfig(waveRef.current, timeSurvivedRef.current)
                  for (
                    let i = 0;
                    i < waveCfg.waveBurst && enemiesRef.current.length < waveCfg.maxActiveEnemies;
                    i++
                  ) {
                    spawnEnemyForWave(waveRef.current, false, false)
                  }
                }

                // Boss alert every 5 waves (Wave 5, 10, Area 2 Wave 15, and Endless bosses)
                if (waveRef.current % WAVE_CONFIG.BOSS_WAVE_INTERVAL === 0) {
                  spawnEnemyForWave(waveRef.current, true)
                  bossSpawnedWaveRef.current = waveRef.current
                  toast.warning(`Wave ${waveRef.current} BOSS INCOMING: Watch for red telegraph indicators!`)
                }
              }
            }
          } else {
            waveElapsedRef.current += deltaTime

            // Continuous swarm spawning (disabled during Final Boss showdown & Devourer of Gods)
            if (
              shouldSpawnRegularEnemiesInWave(
                waveRef.current,
                endlessModeRef.current,
                dogBossActiveRef.current,
                areaRef.current.id
              )
            ) {
              const waveCfg = getWaveSpawnConfig(waveRef.current, timeSurvivedRef.current)
              const diffMeta = difficultyRef.current
              const areaMeta = areaRef.current
              const capMult =
                (diffMeta.id === 'expert'
                  ? 1.15
                  : diffMeta.id === 'hard'
                    ? 1.08
                    : diffMeta.id === 'easy'
                      ? 0.85
                      : 1) *
                (areaMeta.id === 'chronos_singularity'
                  ? 1.36
                  : dailyChallengeRunRef.current || areaMeta.id === 'molten_starforge'
                    ? 1.28
                    : areaMeta.id === 'astral_citadel'
                      ? 1.15
                      : 1)
              const effectiveMaxActive = Math.min(380, Math.round(waveCfg.maxActiveEnemies * capMult))
              const dailySpawnMult = dailyChallengeRunRef.current
                ? dailyChallengeSpecRef.current.effects.enemySpawnRateMultiplier
                : 1
              spawnAccumulatorRef.current +=
                waveCfg.spawnRate *
                diffMeta.spawnRateMultiplier *
                areaMeta.enemySpawnRateMultiplier *
                dailySpawnMult *
                deltaTime
              while (
                spawnAccumulatorRef.current >= 1 &&
                enemiesRef.current.length < effectiveMaxActive
              ) {
                spawnAccumulatorRef.current -= 1
                spawnEnemyForWave(waveRef.current, false)
              }
            }

            if (
              (waveRef.current < areaMaxWave || endlessModeRef.current) &&
              waveElapsedRef.current >= WAVE_CONFIG.WAVE_DURATION_SECONDS
            ) {
              isBreatherRef.current = true
              breatherElapsedRef.current = 0
              setIsBreather(true)

              // Evaluate damage-free wave streak
              if (!waveTookDamageRef.current) {
                currentDamageFreeStreakRef.current += 1
                longestDamageFreeStreakRef.current = Math.max(
                  longestDamageFreeStreakRef.current,
                  currentDamageFreeStreakRef.current
                )
              }

              // Hero Mastery: record completed round & unlock passive bonuses live
              const masteryResult = recordHeroRoundsCompleted(
                user?.id || 'guest_user',
                player.hero?.id || selectedHeroId || 'hero_01',
                1
              )
              masteryBonusesRef.current = masteryResult.progress.totalBonuses
              if (masteryResult.unlockedNewTier) {
                const newTier = masteryResult.unlockedNewTier
                const bonusHpGain = newTier.bonuses.bonusHp || 0
                if (bonusHpGain > 0) {
                  basePlayerMaxHealthRef.current += bonusHpGain
                  const devHpMult =
                    isDevUserRef.current && devSettingsRef.current.healthMultiplier > 1
                      ? devSettingsRef.current.healthMultiplier
                      : 1
                  player.maxHealth = Math.round(basePlayerMaxHealthRef.current * devHpMult)
                  player.heal(Math.round(bonusHpGain * devHpMult))
                  setMaxHealth(player.maxHealth)
                  setHealth(player.health)
                }
                const tempCapForSpeed = getTemporalCapacitorBonuses(upgradeLevelsRef.current)
                player.speed =
                  baseHeroSpeedRef.current *
                  (equippedBonusesRef.current.speedMultiplier +
                    masteryBonusesRef.current.speedMultiplier +
                    skillTreeBonusesRef.current.speedMultiplierBonus +
                    tempCapForSpeed.speedMultiplierBonus)
                for (const upg of activeUpgradesRef.current) {
                  if (
                    upg.id === 'upg_01' ||
                    upg.id === 'upg_14' ||
                    upg.id === 'upg_20' ||
                    upg.id === 'upg_a3_06' ||
                    upg.id === 'upg_a2_02' ||
                    upg.id === 'upg_a4_02' ||
                    upg.id === 'wpn_grim_reaper' ||
                    upg.id === 'wpn_starheart_wisp' ||
                    upg.id === 'wpn_aegis_drone_core' ||
                    upg.id === 'wpn_void_serpent_sigil' ||
                    upg.id === 'wpn_celestial_leviathan' ||
                    upg.id === 'wpn_cinder_hound_pack' ||
                    upg.id === 'wpn_crafted_forge_juggernaut' ||
                    upg.id === 'wpn_crafted_astral_choir'
                  ) {
                    syncSummonsForUpgrade(upg, player, upgradeLevelsRef.current[upg.id] || 1)
                  }
                }
                playSoundRef.current('levelup')
                floatingTextsRef.current.push({
                  x: updatedCenter.x,
                  y: player.y - 26,
                  text: `MASTERY TIER ${newTier.tier}: ${newTier.title.toUpperCase()}!`,
                  color: '#FACC15',
                  timer: 1.5
                })
                toast.success(
                  `Hero Mastery Tier ${newTier.tier} Unlocked: ${newTier.title} (${newTier.summary})`
                )
              }
            }
          }

          // 3. Cryo-Aura Passive Slow/Blizzard (radius, slow & DoT scale per level) & Shield UI Status
          const cryoLv = upgradeLevelsRef.current['upg_08'] || 0
          const hasCryo = cryoLv > 0
          const cryoRadius = 105 + cryoLv * 28
          const cryoSlow = Math.max(0.38, 0.78 - cryoLv * 0.08)
          let applyCryoDot = false
          if (cryoLv >= 3) {
            cryoDotTimerRef.current += deltaTime
            if (cryoDotTimerRef.current >= 0.5) {
              cryoDotTimerRef.current -= 0.5
              applyCryoDot = true
              if (activeEvolutionIdsRef.current.has('evo_shatter_prism')) {
                const prismAngleBase = timeSurvivedRef.current * 0.9
                for (let k = 0; k < 4; k++) {
                  const a = prismAngleBase + (k / 4) * Math.PI * 2
                  playerProjectilesRef.current.push(
                    new Projectile({
                      x: updatedCenter.x,
                      y: updatedCenter.y,
                      width: 13,
                      height: 8,
                      speed: 590,
                      direction: { x: Math.cos(a), y: Math.sin(a) },
                      damage: Math.max(18, cryoLv * 11),
                      color: '#38BDF8',
                      maxLifetime: 0.78,
                      maxPierces: 4,
                      freezeDuration: 0.75,
                      type: 'Laser'
                    })
                  )
                }
              }
            }
          }
          const shieldReady = activeUpgradesRef.current.some(
            (u) => (u.id === 'upg_11' || u.id === 'upg_15') && (upgradeCooldownsRef.current[u.id] || 0) <= 0
          )

          // Passive HP regeneration from equipped Accessories + Hero Mastery
          const heartfireLevel = upgradeLevelsRef.current['upg_a3_05'] || 0
          const totalHpRegenPerSec =
            equippedBonusesRef.current.hpRegenPerSec +
            masteryBonusesRef.current.hpRegenPerSec +
            player.maxHealth * heartfireLevel * 0.007
          if (totalHpRegenPerSec > 0 && player.isAlive && player.health < player.maxHealth) {
            hpRegenCarryRef.current += totalHpRegenPerSec * deltaTime
            if (hpRegenCarryRef.current >= 1) {
              const healWhole = Math.floor(hpRegenCarryRef.current)
              hpRegenCarryRef.current -= healWhole
              player.heal(healWhole)
            }
          }

          // 4. Auto-Fire Equipped Upgrades (Summons are updated autonomously below)
          const dailyFireRateBoost = dailyChallengeRunRef.current
            ? 1 / Math.max(0.5, 1 - dailyChallengeSpecRef.current.effects.cooldownReductionBonus)
            : 1
          const tempCapBonuses = getTemporalCapacitorBonuses(upgradeLevelsRef.current)
          const fireRateMultiplier =
            (equippedBonusesRef.current.cooldownRateMultiplier +
              masteryBonusesRef.current.fireRateMultiplier +
              skillTreeBonusesRef.current.fireRateMultiplierBonus +
              tempCapBonuses.fireRateMultiplierBonus +
              getHeroFireRateBonus(player.hero?.id || 'hero_01', heroUpgradeLevelRef.current)) *
            dailyFireRateBoost
          for (const upg of activeUpgradesRef.current) {
            if (
              upg.id === 'upg_08' ||
              upg.id === 'upg_01' ||
              upg.id === 'upg_14' ||
              upg.id === 'upg_20' ||
              upg.id === 'upg_a3_06' ||
              upg.id === 'upg_a2_02' ||
              upg.id === 'upg_a4_02' ||
              upg.id === 'upg_a4_04' ||
              upg.id === 'upg_a2_05' ||
              upg.id === 'upg_a3_02' ||
              upg.id === 'upg_a3_04' ||
              upg.id === 'upg_a3_05' ||
              upg.id === 'wpn_grim_reaper' ||
              upg.id === 'wpn_starheart_wisp' ||
              upg.id === 'wpn_aegis_drone_core' ||
              upg.id === 'wpn_void_serpent_sigil' ||
              upg.id === 'wpn_celestial_leviathan' ||
              upg.id === 'wpn_cinder_hound_pack' ||
              upg.id === 'wpn_crafted_forge_juggernaut' ||
              upg.id === 'wpn_crafted_astral_choir' ||
              UNIVERSAL_CRIT_UPGRADE_IDS.has(upg.id)
            ) {
              continue
            }
            if (isShieldUpgradeId(upg.id)) {
              const isMaxShield =
                (upgradeLevelsRef.current[upg.id] || 1) >= MAX_WEAPON_UPGRADE_LEVEL
              const tickStep = isMaxShield ? deltaTime : deltaTime * fireRateMultiplier
              upgradeCooldownsRef.current[upg.id] = Math.max(
                0,
                (upgradeCooldownsRef.current[upg.id] || 0) - tickStep
              )
              continue
            }

            const prevCd = upgradeCooldownsRef.current[upg.id] ?? 0
            const nextCd = prevCd - deltaTime * fireRateMultiplier
            if (nextCd <= 0) {
              fireUpgrade(upg, player)
              let baseCd = upg.cooldown_s > 0 ? upg.cooldown_s : 0.35
              if (upg.id === 'upg_12' && player.hero?.id === 'hero_01') {
                baseCd *= getVanguardConfig(heroUpgradeLevelRef.current).cooldownMultiplier
              }
              if (upg.id === 'wpn_muramasa' && player.hero?.id === 'hero_01') {
                baseCd *= getMuramasaWeaponConfig(
                  upg.damage,
                  upgradeLevelsRef.current[upg.id] || 1,
                  player.hero.id
                ).cooldownScale
              }
              if (upg.id === 'wpn_tempest_sphere' && player.hero?.id === 'hero_07') {
                baseCd *= getTempestSphereWeaponConfig(
                  upg.damage,
                  upgradeLevelsRef.current[upg.id] || 1,
                  player.hero.id
                ).cooldownScale
              }
              if (upg.id === 'wpn_chrono_halberd' && player.hero?.id === 'hero_05') {
                baseCd *= 0.75
              }
              upgradeCooldownsRef.current[upg.id] = baseCd
            } else {
              upgradeCooldownsRef.current[upg.id] = nextCd
            }
          }

          // Tactical Relic Periodic Activation & Cooldown Recovery
          const activeRelic = equippedRelicRef.current
          if (activeRelic && player.isAlive) {
            relicCooldownRef.current = Math.max(0, relicCooldownRef.current - deltaTime)
            const relicDmgScale =
              equippedBonusesRef.current.damageMultiplier +
              masteryBonusesRef.current.damageMultiplier +
              skillTreeBonusesRef.current.damageMultiplierBonus
            const livingRelicTargets = enemiesRef.current.filter(
              (e) => e.isAlive && !e.isSpawning && !e.isUntargetableSeal
            )

            if (relicCooldownRef.current <= 0) {
              if (activeRelic.id === 'rel_kinetic_capacitor') {
                relicCooldownRef.current = activeRelic.relicCooldownSeconds || 12
                player.triggerRelicPulse(0.55)
                const pulseRadius = 220
                const pulseDmg = Math.max(45, Math.round((75 + levelRef.current * 14) * relicDmgScale))
                explosionsRef.current.push({
                  x: updatedCenter.x,
                  y: updatedCenter.y,
                  radius: pulseRadius,
                  timer: 0,
                  duration: 0.38,
                  color: 'rgba(56, 189, 248, 0.45)'
                })
                attackEffectsRef.current.push({
                  kind: 'lightning_pulse_wave',
                  x: updatedCenter.x,
                  y: updatedCenter.y,
                  radius: pulseRadius,
                  color: '#38BDF8',
                  secondaryColor: '#67E8F9',
                  timer: 0,
                  duration: 0.36
                })
                for (const enemy of livingRelicTargets) {
                  const ec = enemy.getCenter()
                  const dist = Math.hypot(ec.x - updatedCenter.x, ec.y - updatedCenter.y)
                  if (dist <= pulseRadius + enemy.width / 2) {
                    damageEnemy(enemy, pulseDmg, updatedCenter, { color: '#38BDF8' })
                    if (enemy.isAlive) {
                      enemy.applyFreeze(0.55)
                      if (!enemy.isKnockbackImmune && dist > 1) {
                        enemy.x += ((ec.x - updatedCenter.x) / dist) * 42
                        enemy.y += ((ec.y - updatedCenter.y) / dist) * 42
                      }
                    }
                  }
                }
                playSoundRef.current('wave')
              } else if (activeRelic.id === 'rel_starlight_aegis') {
                relicCooldownRef.current = activeRelic.relicCooldownSeconds || 14
                player.triggerRelicPulse(0.6)
                const pulseRadius = 190
                const healAmount = Math.max(5, Math.round(player.maxHealth * 0.05))
                player.heal(healAmount)
                setHealth(player.health)
                attackEffectsRef.current.push({
                  kind: 'heal_wave',
                  x: updatedCenter.x,
                  y: updatedCenter.y,
                  radius: pulseRadius,
                  timer: 0,
                  duration: 0.42
                })
                explosionsRef.current.push({
                  x: updatedCenter.x,
                  y: updatedCenter.y,
                  radius: pulseRadius,
                  timer: 0,
                  duration: 0.36,
                  color: 'rgba(192, 132, 252, 0.42)'
                })
                floatingTextsRef.current.push({
                  x: updatedCenter.x,
                  y: player.y - 16,
                  text: `+${healAmount} HP`,
                  color: '#E9D5FF',
                  timer: 0.85,
                  maxTimer: 0.85,
                  isCrit: false,
                  swayPhase: 0
                })
                const blastDmg = Math.max(50, Math.round((80 + levelRef.current * 15) * relicDmgScale))
                for (const enemy of livingRelicTargets) {
                  if (
                    Math.hypot(enemy.getCenter().x - updatedCenter.x, enemy.getCenter().y - updatedCenter.y) <=
                    pulseRadius + enemy.width / 2
                  ) {
                    damageEnemy(enemy, blastDmg, updatedCenter, { color: '#C084FC' })
                  }
                }
                playSoundRef.current('coin')
              } else if (activeRelic.id === 'rel_void_sovereign') {
                relicCooldownRef.current = activeRelic.relicCooldownSeconds || 10
                player.triggerRelicPulse(0.65)
                const targetEnemy = [...livingRelicTargets].sort(
                  (a, b) =>
                    Math.hypot(a.getCenter().x - updatedCenter.x, a.getCenter().y - updatedCenter.y) -
                    Math.hypot(b.getCenter().x - updatedCenter.x, b.getCenter().y - updatedCenter.y)
                )[0]
                const collapseCenter = targetEnemy
                  ? targetEnemy.getCenter()
                  : { x: updatedCenter.x + 120, y: updatedCenter.y }
                if (voidVorticesRef.current.length >= 10) {
                  voidVorticesRef.current.shift()
                }
                const vortexDmg = Math.max(70, Math.round((105 + levelRef.current * 18) * relicDmgScale))
                voidVorticesRef.current.push({
                  x: collapseCenter.x,
                  y: collapseCenter.y,
                  radius: 165,
                  timer: 0,
                  duration: 2.2,
                  damage: vortexDmg,
                  isLv5: true
                })
                for (let b = 0; b < 4; b++) {
                  const a = (b / 4) * Math.PI * 2 + timeSurvivedRef.current * 0.5
                  playerProjectilesRef.current.push(
                    new Projectile({
                      x: collapseCenter.x,
                      y: collapseCenter.y,
                      width: 15,
                      height: 15,
                      speed: 560,
                      direction: { x: Math.cos(a), y: Math.sin(a) },
                      damage: Math.max(40, Math.round(vortexDmg * 0.65)),
                      color: '#FF2E63',
                      maxLifetime: 0.9,
                      maxPierces: 5,
                      type: 'Plasma'
                    })
                  )
                }
                playSoundRef.current('wave')
              } else if (activeRelic.id === 'rel_celestial_astrolabe') {
                relicCooldownRef.current = activeRelic.relicCooldownSeconds || 11
                player.triggerRelicPulse(0.75)
                const shockRadius = 240
                const healAmount = Math.max(4, Math.round(player.maxHealth * 0.04))
                player.heal(healAmount)
                setHealth(player.health)
                explosionsRef.current.push({
                  x: updatedCenter.x,
                  y: updatedCenter.y,
                  radius: shockRadius,
                  timer: 0,
                  duration: 0.4,
                  color: 'rgba(103, 232, 249, 0.48)'
                })
                attackEffectsRef.current.push({
                  kind: 'lightning_pulse_wave',
                  x: updatedCenter.x,
                  y: updatedCenter.y,
                  radius: shockRadius,
                  color: '#67E8F9',
                  secondaryColor: '#FDE047',
                  timer: 0,
                  duration: 0.38
                })
                const pulseDmg = Math.max(75, Math.round((115 + levelRef.current * 20) * relicDmgScale))
                for (const enemy of livingRelicTargets) {
                  if (
                    Math.hypot(enemy.getCenter().x - updatedCenter.x, enemy.getCenter().y - updatedCenter.y) <=
                    shockRadius + enemy.width / 2
                  ) {
                    damageEnemy(enemy, pulseDmg, updatedCenter, { color: '#67E8F9' })
                  }
                }
                const boltDmg = Math.max(55, Math.round((90 + levelRef.current * 16) * relicDmgScale))
                for (let s = 0; s < 8; s++) {
                  const angle = (s / 8) * Math.PI * 2
                  const target =
                    livingRelicTargets.length > 0
                      ? livingRelicTargets[s % livingRelicTargets.length]
                      : null
                  playerProjectilesRef.current.push(
                    new Projectile({
                      x: updatedCenter.x,
                      y: updatedCenter.y,
                      width: 15,
                      height: 10,
                      speed: 640,
                      direction: { x: Math.cos(angle), y: Math.sin(angle) },
                      damage: boltDmg,
                      color: s % 2 === 0 ? '#67E8F9' : '#FDE047',
                      maxLifetime: 1.4,
                      maxPierces: 3,
                      homingTarget: target ? target.getCenter() : null,
                      homingStrength: 7,
                      type: 'Spear'
                    })
                  )
                }
                playSoundRef.current('wave')
              } else if (activeRelic.id === 'rel_summoner_conduit') {
                relicCooldownRef.current = activeRelic.relicCooldownSeconds || 12
                player.triggerRelicPulse(0.65)
                const shockRadius = 250
                const healAmount = Math.max(4, Math.round(player.maxHealth * 0.03))
                player.heal(healAmount)
                setHealth(player.health)
                explosionsRef.current.push({
                  x: updatedCenter.x,
                  y: updatedCenter.y,
                  radius: shockRadius,
                  timer: 0,
                  duration: 0.36,
                  color: 'rgba(52, 211, 153, 0.45)'
                })
                attackEffectsRef.current.push({
                  kind: 'lightning_pulse_wave',
                  x: updatedCenter.x,
                  y: updatedCenter.y,
                  radius: shockRadius,
                  color: '#34D399',
                  secondaryColor: '#C084FC',
                  timer: 0,
                  duration: 0.36
                })
                const pulseDmg = Math.max(60, Math.round((95 + levelRef.current * 18) * relicDmgScale))
                for (const enemy of livingRelicTargets) {
                  if (
                    Math.hypot(enemy.getCenter().x - updatedCenter.x, enemy.getCenter().y - updatedCenter.y) <=
                    shockRadius + enemy.width / 2
                  ) {
                    damageEnemy(enemy, pulseDmg, updatedCenter, { color: '#34D399' })
                  }
                }
                playSoundRef.current('wave')
              } else if (activeRelic.id === 'rel_crafted_astral_continuum') {
                relicCooldownRef.current = activeRelic.relicCooldownSeconds || 11
                player.triggerRelicPulse(0.65)
                const shockRadius = 240
                const pulseDmg = Math.max(85, Math.round((130 + levelRef.current * 20) * relicDmgScale))
                explosionsRef.current.push({
                  x: updatedCenter.x,
                  y: updatedCenter.y,
                  radius: shockRadius,
                  timer: 0,
                  duration: 0.42,
                  color: 'rgba(103, 232, 249, 0.52)'
                })
                for (const enemy of livingRelicTargets) {
                  const ec = enemy.getCenter()
                  const dist = Math.hypot(ec.x - updatedCenter.x, ec.y - updatedCenter.y)
                  if (dist <= shockRadius + enemy.width / 2) {
                    if (!enemy.isKnockbackImmune && dist > 18) {
                      const pullStep = Math.min(dist - 14, 52)
                      enemy.x += ((updatedCenter.x - ec.x) / dist) * pullStep
                      enemy.y += ((updatedCenter.y - ec.y) / dist) * pullStep
                    }
                    damageEnemy(enemy, pulseDmg, updatedCenter, { color: '#67E8F9' })
                    if (enemy.isAlive) {
                      enemy.applyFreeze(0.8)
                    }
                  }
                }
                playSoundRef.current('wave')
              }
            }

            if (activeRelic.id === 'rel_crafted_eternity_core' || activeRelic.id === 'rel_crafted_sovereign_matrix') {
              const isSovereignRelic = activeRelic.id === 'rel_crafted_sovereign_matrix'
              relicEternityTimerRef.current += deltaTime
              if (relicEternityTimerRef.current >= (isSovereignRelic ? 9 : 10)) {
                relicEternityTimerRef.current = 0
                player.triggerRelicPulse(0.75)
                const targetEnemy = [...livingRelicTargets].sort(
                  (a, b) =>
                    Math.hypot(a.getCenter().x - updatedCenter.x, a.getCenter().y - updatedCenter.y) -
                    Math.hypot(b.getCenter().x - updatedCenter.x, b.getCenter().y - updatedCenter.y)
                )[0]
                const nexus = targetEnemy
                  ? targetEnemy.getCenter()
                  : { x: updatedCenter.x + 120, y: updatedCenter.y }
                if (voidVorticesRef.current.length >= 10) {
                  voidVorticesRef.current.shift()
                }
                const singularityDmg = Math.max(
                  95,
                  Math.round((145 + levelRef.current * 22) * relicDmgScale * (isSovereignRelic ? 1.25 : 1))
                )
                voidVorticesRef.current.push({
                  x: nexus.x,
                  y: nexus.y,
                  radius: isSovereignRelic ? 235 : 195,
                  timer: 0,
                  duration: 2.3,
                  damage: singularityDmg,
                  isLv5: true
                })
                for (let k = 0; k < (isSovereignRelic ? 8 : 6); k++) {
                  const angle = (k / (isSovereignRelic ? 8 : 6)) * Math.PI * 2
                  const target =
                    livingRelicTargets.length > 0
                      ? livingRelicTargets[k % livingRelicTargets.length]
                      : null
                  playerProjectilesRef.current.push(
                    new Projectile({
                      x: updatedCenter.x,
                      y: updatedCenter.y,
                      width: 16,
                      height: 11,
                      speed: 680,
                      direction: { x: Math.cos(angle), y: Math.sin(angle) },
                      damage: Math.max(65, Math.round(singularityDmg * 0.68)),
                      color: k % 2 === 0 ? '#67E8F9' : '#E879F9',
                      maxLifetime: 1.5,
                      maxPierces: 4,
                      homingTarget: target ? target.getCenter() : null,
                      homingStrength: 7.5,
                      type: 'Spear'
                    })
                  )
                }
                playSoundRef.current('wave')
              }
            }
          }

          if (weaponSynergyRequestedRef.current) {
            weaponSynergyRequestedRef.current = false
            activateWeaponSynergy(player)
          }

          // 4b. Autonomous Summons & Chrono Operative Clones
          const rangerHomingActive = shouldApplyHomingForHero(player.hero?.id || 'hero_01')
          const activeRangerCfg = getRangerHomingConfig(heroUpgradeLevelRef.current)
          for (const summon of summonsRef.current) {
            const action = summon.update(deltaTime, player, enemiesRef.current, playerTrailRef.current)
            const spawnedList = [
              ...(action?.projectile ? [action.projectile] : []),
              ...(action?.extraProjectiles || [])
            ]
            const summonCrit = getWeaponCritProfile(summon.upgradeId)
            for (const pData of spawnedList) {
              playerProjectilesRef.current.push(
                new Projectile({
                  x: pData.x,
                  y: pData.y,
                  width: pData.width,
                  height: pData.height,
                  speed: pData.speed,
                  direction: pData.direction,
                  damage: pData.damage,
                  color: pData.color,
                  type: pData.type,
                  maxPierces: pData.maxPierces,
                  maxLifetime: pData.maxLifetime,
                  critChanceBonus: summonCrit.critChanceBonus,
                  critDamageBonus: summonCrit.critDamageBonus,
                  homingStrength: rangerHomingActive ? activeRangerCfg.homingStrength : 0
                })
              )
            }
            if (spawnedList.length > 0) {
              const firstDir = spawnedList[0].direction
              player.triggerWeaponAction(summon.upgradeId, Math.atan2(firstDir.y, firstDir.x))
              playSoundRef.current(getWeaponSoundType(summon.upgradeId))
            }
            if (action?.beams && action.beams.length > 0) {
              player.triggerWeaponAction(summon.upgradeId, action.beams[0].angle)
              for (const beamSpec of action.beams) {
                activeBeamsRef.current.push({
                  angle: beamSpec.angle,
                  angularSpeed: beamSpec.angularSpeed ?? 0,
                  length: beamSpec.length,
                  damage: beamSpec.damage,
                  timer: 0,
                  duration: beamSpec.duration,
                  hitCooldowns: new Map(),
                  summon,
                  originX: summon.x,
                  originY: summon.y,
                  color: beamSpec.color,
                  critChanceBonus: summonCrit.critChanceBonus,
                  critDamageBonus: summonCrit.critDamageBonus
                })
              }
              playSoundRef.current('laser_beam')
            }
            if (action?.siphon && action.siphon.targets.length > 0) {
              const firstTarget = action.siphon.targets[0]
              const pCenterNow = player.getCenter()
              player.triggerWeaponAction(
                summon.upgradeId,
                Math.atan2(firstTarget.y - pCenterNow.y, firstTarget.x - pCenterNow.x)
              )
              playSoundRef.current('siphon_drain')
              const playerPos = pCenterNow
              for (const st of action.siphon.targets) {
                if (st.enemy.isAlive && !st.enemy.isSpawning) {
                  damageEnemy(st.enemy, st.damage, { x: summon.x, y: summon.y }, {
                    color: '#FF2E63',
                    critChanceBonus: summonCrit.critChanceBonus,
                    critDamageBonus: summonCrit.critDamageBonus
                  })
                }
                attackEffectsRef.current.push({
                  kind: 'siphon',
                  from: { x: st.x, y: st.y },
                  to: { x: summon.x, y: summon.y },
                  color: action.siphon.color,
                  timer: 0,
                  duration: 0.32
                })
              }
              attackEffectsRef.current.push({
                kind: 'siphon',
                from: { x: summon.x, y: summon.y },
                to: playerPos,
                color: '#FDA4AF',
                timer: 0,
                duration: 0.34
              })
              if (action.siphon.healAmount > 0 && player.isAlive) {
                spawnLifestealOrb(firstTarget.x, firstTarget.y, action.siphon.healAmount)
              }
            }
            if (action?.pulse) {
              playSoundRef.current(
                summon.kind === 'grim_reaper' ? 'scythe_cleave' : 'hammer_slam'
              )
              explosionsRef.current.push({
                x: action.pulse.x,
                y: action.pulse.y,
                radius: action.pulse.radius,
                timer: 0,
                duration: 0.3,
                color: action.pulse.color
              })
              if (summon.kind === 'grim_reaper') {
                attackEffectsRef.current.push({
                  kind: 'brimstone_burst',
                  x: action.pulse.x,
                  y: action.pulse.y,
                  radius: Math.max(58, action.pulse.radius * 0.85),
                  color: '#A855F7',
                  secondaryColor: '#4C1D95',
                  timer: 0,
                  duration: 0.52
                })
                attackEffectsRef.current.push({
                  kind: 'slash',
                  x: action.pulse.x,
                  y: action.pulse.y,
                  angle: Math.random() * Math.PI,
                  radius: action.pulse.radius * 0.9,
                  color: '#A855F7',
                  secondaryColor: '#FDE047',
                  timer: 0,
                  duration: 0.26
                })
              }
              for (const enemy of enemiesRef.current) {
                if (!enemy.isAlive || enemy.isSpawning || enemy.isUntargetableSeal) continue
                const ec = enemy.getCenter()
                if (Math.hypot(ec.x - action.pulse.x, ec.y - action.pulse.y) <= action.pulse.radius + enemy.width / 2) {
                  damageEnemy(enemy, action.pulse.damage, { x: action.pulse.x, y: action.pulse.y })
                }
              }
            }
            if (action?.ram) {
              const ramImpact = action.ram
              const beastCfg =
                player.hero?.id === 'hero_12'
                  ? getBeastmasterConfig(heroUpgradeLevelRef.current)
                  : null
              const effectiveRadius = Math.round(
                ramImpact.radius * (beastCfg ? beastCfg.ramRadiusMultiplier : 1)
              )
              const effectiveDamage = Math.max(
                1,
                Math.round(ramImpact.damage * (beastCfg ? beastCfg.ramDamageMultiplier : 1))
              )
              const effectiveKnockback =
                ramImpact.knockback * (beastCfg ? beastCfg.ramKnockbackMultiplier : 1)
              const nowMs = Date.now()
              if (nowMs - lastRamSlamAtRef.current <= 850) {
                packSlamCountRef.current += 1
              } else {
                packSlamCountRef.current = 1
              }
              lastRamSlamAtRef.current = nowMs
              if (packSlamCountRef.current >= 2) {
                floatingTextsRef.current.push({
                  x: ramImpact.x,
                  y: ramImpact.y - 26,
                  text: `PACK SLAM ×${packSlamCountRef.current}!`,
                  color: '#FDE047',
                  timer: 0.72,
                  maxTimer: 0.72
                })
              }
              playSoundRef.current('hammer_slam')
              explosionsRef.current.push({
                x: ramImpact.x,
                y: ramImpact.y,
                radius: effectiveRadius,
                timer: 0,
                duration: 0.3,
                color: ramImpact.color
              })
              attackEffectsRef.current.push({
                kind: 'slash',
                x: ramImpact.x,
                y: ramImpact.y,
                angle: Math.random() * Math.PI,
                radius: effectiveRadius * 0.85,
                color: ramImpact.color,
                secondaryColor: '#FDE047',
                timer: 0,
                duration: 0.24
              })
              for (const enemy of enemiesRef.current) {
                if (!enemy.isAlive || enemy.isSpawning || enemy.isUntargetableSeal) continue
                const ec = enemy.getCenter()
                const dist = Math.hypot(ec.x - ramImpact.x, ec.y - ramImpact.y)
                const isDirectHit = enemy === ramImpact.enemy
                if (isDirectHit) {
                  damageEnemy(enemy, effectiveDamage, { x: ramImpact.x, y: ramImpact.y }, {
                    critChanceBonus: summonCrit.critChanceBonus,
                    critDamageBonus: summonCrit.critDamageBonus
                  })
                } else if (dist <= effectiveRadius + enemy.width / 2) {
                  damageEnemy(
                    enemy,
                    Math.max(1, Math.round(effectiveDamage * 0.5)),
                    { x: ramImpact.x, y: ramImpact.y }
                  )
                }
                if ((isDirectHit || dist <= effectiveRadius + enemy.width / 2) && enemy.isAlive && effectiveKnockback > 0) {
                  const nx = dist > 0.001 ? (ec.x - ramImpact.x) / dist : 1
                  const ny = dist > 0.001 ? (ec.y - ramImpact.y) / dist : 0
                  const pushDist = (enemy.isBoss || enemy.isMiniBoss ? 0.18 : 1) * Math.min(38, effectiveKnockback * 0.085)
                  enemy.x += nx * pushDist
                  enemy.y += ny * pushDist
                }
              }
            }
          }

          // Overclocked Arc Network Evolution: summons tether lightning bolts across up to 3 nearby enemies every 1.1s
          if (
            activeEvolutionIdsRef.current.has('evo_overclocked_arc') &&
            summonsRef.current.length > 0
          ) {
            overclockArcTimerRef.current += deltaTime
            if (overclockArcTimerRef.current >= 1.1) {
              overclockArcTimerRef.current -= 1.1
              const livingForArc = enemiesRef.current.filter((e) => e.isAlive && !e.isSpawning && !e.isUntargetableSeal)
              for (const summon of summonsRef.current) {
                const nearbyArc = livingForArc
                  .filter((e) => e.isAlive)
                  .map((e) => ({
                    enemy: e,
                    center: e.getCenter(),
                    dist: Math.hypot(e.getCenter().x - summon.x, e.getCenter().y - summon.y)
                  }))
                  .filter((entry) => entry.dist <= 360)
                  .sort((a, b) => a.dist - b.dist)
                  .slice(0, 3)
                if (nearbyArc.length > 0) {
                  const points: Array<{ x: number; y: number }> = [{ x: summon.x, y: summon.y }]
                  const arcDmg = Math.max(18, Math.round(summon.damage * 0.85))
                  for (const entry of nearbyArc) {
                    points.push(entry.center)
                    damageEnemy(entry.enemy, arcDmg, { x: summon.x, y: summon.y }, {
                      isStormProc: true,
                      canCrit: false,
                      color: '#FACC15'
                    })
                  }
                  attackEffectsRef.current.push({
                    kind: 'lightning',
                    points,
                    color: '#FACC15',
                    timer: 0,
                    duration: 0.24
                  })
                }
              }
            }
          }

          // Pack Alpha Protocol Evolution: synchronized surge — rammers reset & charge while shooters unleash radial volleys
          if (
            activeEvolutionIdsRef.current.has('evo_pack_alpha') &&
            summonsRef.current.length > 0
          ) {
            packAlphaTimerRef.current += deltaTime
            if (packAlphaTimerRef.current >= 4.2) {
              packAlphaTimerRef.current -= 4.2
              const alphaCenter = player.getCenter()
              explosionsRef.current.push({
                x: alphaCenter.x,
                y: alphaCenter.y,
                radius: 220,
                timer: 0,
                duration: 0.42,
                color: '#FB923C'
              })
              floatingTextsRef.current.push({
                x: alphaCenter.x,
                y: alphaCenter.y - 38,
                text: 'PACK ALPHA SURGE!',
                color: '#FDE047',
                timer: 0.9,
                maxTimer: 0.9
              })
              for (const summon of summonsRef.current) {
                summon.triggerPackAlphaSurge(1.6)
                if (summon.combatStyle === 'shoot') {
                  for (let k = 0; k < 4; k++) {
                    const ang = summon.aimAngle + (k / 4) * Math.PI * 2
                    playerProjectilesRef.current.push(
                      new Projectile({
                        x: summon.x,
                        y: summon.y,
                        width: 12,
                        height: 8,
                        speed: 580,
                        direction: { x: Math.cos(ang), y: Math.sin(ang) },
                        damage: Math.max(12, Math.round(summon.damage * 0.72)),
                        color: '#FDE047',
                        maxLifetime: 1.15,
                        maxPierces: 3,
                        type: 'Laser'
                      })
                    )
                  }
                }
              }
            }
          }

          // Chrono Operative: spawn holographic clones that copy player attacks
          if (player.hero?.id === 'hero_04') {
            const chronoCfg = getChronoCloneConfig(heroUpgradeLevelRef.current)
            chronoCloneSpawnTimerRef.current += deltaTime
            if (chronoCloneSpawnTimerRef.current >= chronoCfg.spawnInterval) {
              chronoCloneSpawnTimerRef.current -= chronoCfg.spawnInterval
              const id = chronoCloneNextIdRef.current++
              const slotOffsetAngle = (id % 2 === 0 ? 1 : -1) * 2.15
              chronoClonesRef.current.push({
                id,
                x: updatedCenter.x + Math.cos(slotOffsetAngle) * 58,
                y: updatedCenter.y + Math.sin(slotOffsetAngle) * 58,
                timer: 0,
                duration: chronoCfg.duration,
                slotOffsetAngle
              })
            }
            for (let ci = chronoClonesRef.current.length - 1; ci >= 0; ci--) {
              const clone = chronoClonesRef.current[ci]
              clone.timer += deltaTime
              if (clone.timer >= clone.duration) {
                chronoClonesRef.current.splice(ci, 1)
                continue
              }
              const orbitAngle =
                player.facingAngle +
                clone.slotOffsetAngle +
                Math.sin(timeSurvivedRef.current * 2 + clone.id) * 0.25
              const desiredX = updatedCenter.x + Math.cos(orbitAngle) * 58
              const desiredY = updatedCenter.y + Math.sin(orbitAngle) * 58
              const follow = Math.min(1, deltaTime * 10)
              clone.x += (desiredX - clone.x) * follow
              clone.y += (desiredY - clone.y) * follow
            }
          }

          // 4c. Sweeping Orbital & Aimed Strider Laser Beams
          for (let b = activeBeamsRef.current.length - 1; b >= 0; b--) {
            const beam = activeBeamsRef.current[b]
            beam.timer += deltaTime
            beam.angle += beam.angularSpeed * deltaTime
            if (beam.timer >= beam.duration) {
              activeBeamsRef.current.splice(b, 1)
              continue
            }
            const activeClone =
              beam.cloneId !== undefined
                ? chronoClonesRef.current.find((c) => c.id === beam.cloneId)
                : undefined
            const bx = beam.summon
              ? beam.summon.x
              : beam.cloneId !== undefined
                ? (activeClone?.x ?? beam.originX ?? updatedCenter.x)
                : updatedCenter.x
            const by = beam.summon
              ? beam.summon.y
              : beam.cloneId !== undefined
                ? (activeClone?.y ?? beam.originY ?? updatedCenter.y)
                : updatedCenter.y
            beam.originX = bx
            beam.originY = by
            if (beam.followCursor && inputRef.current && cameraRef.current) {
              const beamCursor = inputRef.current.getMouseWorldPosition(cameraRef.current)
              beam.angle = Math.atan2(beamCursor.y - by, beamCursor.x - bx)
            }
            const ex = bx + Math.cos(beam.angle) * beam.length
            const ey = by + Math.sin(beam.angle) * beam.length

            for (const enemy of enemiesRef.current) {
              if (!enemy.isAlive || enemy.isSpawning || enemy.isUntargetableSeal) continue
              const lastHit = beam.hitCooldowns.get(enemy) ?? -1
              if (beam.timer - lastHit < 0.25) continue

              const ec = enemy.getCenter()
              const l2 = beam.length * beam.length
              const t = Math.max(0, Math.min(1, ((ec.x - bx) * (ex - bx) + (ec.y - by) * (ey - by)) / l2))
              const projX = bx + t * (ex - bx)
              const projY = by + t * (ey - by)
              const dist = Math.hypot(ec.x - projX, ec.y - projY)
              if (dist <= enemy.width / 2 + (beam.width ? beam.width * 0.9 : 12)) {
                beam.hitCooldowns.set(enemy, beam.timer)
                damageEnemy(enemy, beam.damage, { x: bx, y: by }, {
                  critChanceBonus: beam.critChanceBonus,
                  critDamageBonus: beam.critDamageBonus
                })
              }
            }
          }

          // 4d. Void Singularity Vortices (Gravity pull + collapse detonation)
          for (let v = voidVorticesRef.current.length - 1; v >= 0; v--) {
            const vortex = voidVorticesRef.current[v]
            vortex.timer += deltaTime
            const pullRadius = vortex.radius * 1.35
            for (const enemy of enemiesRef.current) {
              if (!enemy.isAlive || enemy.isSpawning || enemy.isUntargetableSeal) continue
              const ec = enemy.getCenter()
              const dx = vortex.x - ec.x
              const dy = vortex.y - ec.y
              const dist = Math.hypot(dx, dy)
              if (!enemy.isKnockbackImmune && dist > 8 && dist <= pullRadius) {
                const pullStrength = vortex.isLv5 ? 190 : 125
                enemy.x += (dx / dist) * pullStrength * deltaTime
                enemy.y += (dy / dist) * pullStrength * deltaTime
              }
            }

            if (vortex.timer >= vortex.duration) {
              explosionsRef.current.push({
                x: vortex.x,
                y: vortex.y,
                radius: vortex.radius,
                timer: 0,
                duration: 0.4,
                color: vortex.radiant
                  ? 'rgba(253, 224, 71, 0.6)'
                  : vortex.isLv5
                    ? 'rgba(232, 121, 249, 0.65)'
                    : 'rgba(168, 85, 247, 0.5)'
              })
              const detonateDamage = vortex.isLv5 ? Math.round(vortex.damage * 1.45) : vortex.damage
              for (const enemy of enemiesRef.current) {
                if (!enemy.isAlive || enemy.isSpawning || enemy.isUntargetableSeal) continue
                const ec = enemy.getCenter()
                if (Math.hypot(ec.x - vortex.x, ec.y - vortex.y) <= vortex.radius + enemy.width / 2) {
                  damageEnemy(enemy, detonateDamage, { x: vortex.x, y: vortex.y })
                }
              }
              voidVorticesRef.current.splice(v, 1)
            }
          }

          // 4e. Inferno Fireball Burning Ground Zones (periodic burn damage to all enemies inside)
          for (let bz = burnZonesRef.current.length - 1; bz >= 0; bz--) {
            const zone = burnZonesRef.current[bz]
            zone.timer += deltaTime
            zone.tickTimer += deltaTime
            if (zone.tickTimer >= 0.45) {
              zone.tickTimer -= 0.45
              for (const enemy of enemiesRef.current) {
                if (!enemy.isAlive || enemy.isSpawning || enemy.isUntargetableSeal) continue
                const ec = enemy.getCenter()
                if (Math.hypot(ec.x - zone.x, ec.y - zone.y) <= zone.radius + enemy.width / 2) {
                  damageEnemy(enemy, zone.damagePerTick)
                }
              }
            }
            if (zone.timer >= zone.duration) {
              burnZonesRef.current.splice(bz, 1)
            }
          }

          // 4f. Legendary Solar Flare Flails (Launch spinning mace out -> apex fire pool -> whip back)
          for (let sf = solarFlailsRef.current.length - 1; sf >= 0; sf--) {
            const flail = solarFlailsRef.current[sf]
            flail.timer += deltaTime
            flail.spinAngle += deltaTime * 24

            const activeClone =
              flail.cloneId !== undefined
                ? chronoClonesRef.current.find((c) => c.id === flail.cloneId)
                : undefined
            const ox =
              flail.cloneId !== undefined
                ? (activeClone?.x ?? updatedCenter.x)
                : updatedCenter.x
            const oy =
              flail.cloneId !== undefined
                ? (activeClone?.y ?? updatedCenter.y)
                : updatedCenter.y
            flail.originX = ox
            flail.originY = oy

            if (flail.phase === 'outbound') {
              const step = flail.speed * deltaTime
              flail.x += Math.cos(flail.angle) * step
              flail.y += Math.sin(flail.angle) * step
              flail.traveled += step

              if (flail.traveled >= flail.maxDistance) {
                flail.phase = 'apex'
                flail.apexTimer = 0
                // Emit magma fire AoE ONLY at full extension (apex) before returning
                explosionsRef.current.push({
                  x: flail.x,
                  y: flail.y,
                  radius: flail.burnRadius * 1.25,
                  timer: 0,
                  duration: 0.36,
                  color: flail.isCloneCast
                    ? 'rgba(192, 132, 252, 0.72)'
                    : 'rgba(250, 204, 21, 0.85)'
                })
                burnZonesRef.current.push({
                  x: flail.x,
                  y: flail.y,
                  radius: flail.burnRadius,
                  timer: 0,
                  duration: flail.burnDuration,
                  tickTimer: 0.35,
                  damagePerTick: flail.burnDamage,
                  isLv5: flail.isLv5
                })
                for (const enemy of enemiesRef.current) {
                  if (!enemy.isAlive || enemy.isSpawning || enemy.isUntargetableSeal) continue
                  const ec = enemy.getCenter()
                  if (Math.hypot(ec.x - flail.x, ec.y - flail.y) <= flail.burnRadius + enemy.width / 2) {
                    damageEnemy(enemy, Math.round(flail.damage * 0.85), { x: flail.x, y: flail.y }, {
                      color: '#FB923C',
                      critChanceBonus: flail.critChanceBonus,
                      critDamageBonus: flail.critDamageBonus
                    })
                  }
                }
              }
            } else if (flail.phase === 'apex') {
              flail.apexTimer += deltaTime
              if (flail.apexTimer >= flail.apexDuration) {
                flail.phase = 'returning'
                // Reset per-enemy hit cooldowns cleanly for the return pull cleave
                flail.hitCooldowns.clear()
              }
            } else {
              const dx = ox - flail.x
              const dy = oy - flail.y
              const dist = Math.hypot(dx, dy)
              const returnSpeed = flail.speed * 1.28
              if (dist <= Math.max(24, returnSpeed * deltaTime + 8)) {
                solarFlailsRef.current.splice(sf, 1)
                continue
              }
              flail.x += (dx / dist) * returnSpeed * deltaTime
              flail.y += (dy / dist) * returnSpeed * deltaTime
            }

            flail.trail.push({ x: flail.x, y: flail.y })
            if (flail.trail.length > 9) {
              flail.trail.shift()
            }

            // Smash any enemy touched by the spinning solar mace
            for (const enemy of enemiesRef.current) {
              if (!enemy.isAlive || enemy.isSpawning || enemy.isUntargetableSeal) continue
              const lastHit = flail.hitCooldowns.get(enemy) ?? -1
              if (flail.timer - lastHit < 0.22) continue
              const ec = enemy.getCenter()
              if (Math.hypot(ec.x - flail.x, ec.y - flail.y) <= flail.headRadius + enemy.width / 2) {
                flail.hitCooldowns.set(enemy, flail.timer)
                const smashDmg = flail.phase === 'returning' ? Math.round(flail.damage * 1.15) : flail.damage
                damageEnemy(enemy, smashDmg, { x: flail.x, y: flail.y }, {
                  color: '#FDE047',
                  critChanceBonus: flail.critChanceBonus,
                  critDamageBonus: flail.critDamageBonus
                })
                explosionsRef.current.push({
                  x: ec.x,
                  y: ec.y,
                  radius: 36,
                  timer: 0,
                  duration: 0.18,
                  color: flail.isCloneCast ? 'rgba(192, 132, 252, 0.55)' : 'rgba(249, 115, 22, 0.65)'
                })
              }
            }
          }

          // 4g. Cyclone Tempest Bouncing Tornadoes (bounces inside arena/boss bounds, pulls & shreds)
          for (let t = tornadoesRef.current.length - 1; t >= 0; t--) {
            const tor = tornadoesRef.current[t]
            tor.timer += deltaTime
            if (tor.timer >= tor.duration) {
              tornadoesRef.current.splice(t, 1)
              continue
            }

            // Slight spiral drift
            const turnAngle = Math.sin(tor.timer * 3.4 + t) * 0.65 * deltaTime
            const cosT = Math.cos(turnAngle)
            const sinT = Math.sin(turnAngle)
            const nvx = tor.vx * cosT - tor.vy * sinT
            const nvy = tor.vx * sinT + tor.vy * cosT
            tor.vx = nvx
            tor.vy = nvy

            tor.x += tor.vx * deltaTime
            tor.y += tor.vy * deltaTime

            const bounds = bossArenaRef.current
              ? {
                  minX: bossArenaRef.current.left + tor.radius * 0.4,
                  maxX: bossArenaRef.current.left + bossArenaRef.current.width - tor.radius * 0.4,
                  minY: bossArenaRef.current.top + tor.radius * 0.4,
                  maxY: bossArenaRef.current.top + bossArenaRef.current.height - tor.radius * 0.4
                }
              : {
                  minX: tor.radius * 0.4,
                  maxX: ARENA_SIZE - tor.radius * 0.4,
                  minY: tor.radius * 0.4,
                  maxY: ARENA_SIZE - tor.radius * 0.4
                }

            if (tor.x < bounds.minX) {
              tor.x = bounds.minX
              tor.vx = Math.abs(tor.vx)
            } else if (tor.x > bounds.maxX) {
              tor.x = bounds.maxX
              tor.vx = -Math.abs(tor.vx)
            }
            if (tor.y < bounds.minY) {
              tor.y = bounds.minY
              tor.vy = Math.abs(tor.vy)
            } else if (tor.y > bounds.maxY) {
              tor.y = bounds.maxY
              tor.vy = -Math.abs(tor.vy)
            }

            const pullRadius = tor.radius * 1.45
            for (const enemy of enemiesRef.current) {
              if (!enemy.isAlive || enemy.isSpawning || enemy.isUntargetableSeal) continue
              const ec = enemy.getCenter()
              const dx = tor.x - ec.x
              const dy = tor.y - ec.y
              const dist = Math.hypot(dx, dy)
              if (!enemy.isKnockbackImmune && dist > 10 && dist <= pullRadius) {
                const pull = (tor.isLv5 ? 165 : 110) * deltaTime
                enemy.x += (dx / dist) * pull
                enemy.y += (dy / dist) * pull
              }
              if (dist <= tor.radius + enemy.width / 2) {
                const lastHit = tor.hitCooldowns.get(enemy) ?? -1
                if (tor.timer - lastHit >= 0.24) {
                  tor.hitCooldowns.set(enemy, tor.timer)
                  damageEnemy(
                    enemy,
                    tor.damage,
                    { x: tor.x, y: tor.y },
                    { color: tor.isLv5 ? '#FFD700' : '#38BDF8' }
                  )
                }
              }
            }
          }

          // 4h. Starfall Meteors (descent telegraph -> fiery emerald/gold crater impact)
          for (let m = meteorsRef.current.length - 1; m >= 0; m--) {
            const meteor = meteorsRef.current[m]
            meteor.timer += deltaTime
            if (meteor.timer >= meteor.impactTime) {
              explosionsRef.current.push({
                x: meteor.targetX,
                y: meteor.targetY,
                radius: meteor.radius,
                timer: 0,
                duration: 0.42,
                color: meteor.isCloneCast
                  ? 'rgba(192, 132, 252, 0.7)'
                  : meteor.isChronos
                    ? 'rgba(103, 232, 249, 0.78)'
                    : meteor.isStarforge
                      ? 'rgba(249, 115, 22, 0.78)'
                      : meteor.isLv5
                        ? 'rgba(255, 215, 0, 0.78)'
                        : 'rgba(52, 211, 153, 0.72)'
              })
              if (meteor.isStarforge && (meteor.burnDuration || 0) > 0) {
                burnZonesRef.current.push({
                  x: meteor.targetX,
                  y: meteor.targetY,
                  radius: meteor.radius * 0.78,
                  timer: 0,
                  duration: meteor.burnDuration || 2,
                  tickTimer: 0,
                  damagePerTick: meteor.burnDamage || Math.max(4, Math.round(meteor.damage * 0.2)),
                  isLv5: meteor.isLv5
                })
              }
              for (const enemy of enemiesRef.current) {
                if (!enemy.isAlive || enemy.isSpawning || enemy.isUntargetableSeal) continue
                const ec = enemy.getCenter()
                if (
                  Math.hypot(ec.x - meteor.targetX, ec.y - meteor.targetY) <=
                  meteor.radius + enemy.width / 2
                ) {
                  damageEnemy(
                    enemy,
                    meteor.damage,
                    { x: meteor.targetX, y: meteor.targetY },
                    {
                      color: meteor.isChronos
                        ? '#67E8F9'
                        : meteor.isStarforge
                          ? '#FB923C'
                          : meteor.isLv5
                            ? '#FDE047'
                            : '#34D399'
                    }
                  )
                }
              }
              meteorsRef.current.splice(m, 1)
            }
          }

          // 4h-2. Tempest Spheres (falling sky lightning orbs -> ground crash + expanding pulse wave)
          for (let s = tempestSpheresRef.current.length - 1; s >= 0; s--) {
            const sphere = tempestSpheresRef.current[s]
            sphere.timer += deltaTime
            if (sphere.timer >= sphere.fallTime) {
              const primaryColor = sphere.isCloneCast
                ? '#C084FC'
                : sphere.isPairedHero
                  ? '#E879F9'
                  : sphere.isLv5
                    ? '#FDE047'
                    : '#38BDF8'
              const secondaryColor = sphere.isPairedHero ? '#38BDF8' : '#A855F7'

              explosionsRef.current.push({
                x: sphere.targetX,
                y: sphere.targetY,
                radius: sphere.impactRadius,
                timer: 0,
                duration: 0.34,
                color: sphere.isPairedHero
                  ? 'rgba(168, 85, 247, 0.78)'
                  : 'rgba(56, 189, 248, 0.72)'
              })

              attackEffectsRef.current.push({
                kind: 'lightning_pulse_wave',
                x: sphere.targetX,
                y: sphere.targetY,
                radius: sphere.pulseRadius,
                color: primaryColor,
                secondaryColor,
                timer: 0,
                duration: 0.44
              })

              for (const enemy of enemiesRef.current) {
                if (!enemy.isAlive || enemy.isSpawning || enemy.isUntargetableSeal) continue
                const ec = enemy.getCenter()
                const dist = Math.hypot(ec.x - sphere.targetX, ec.y - sphere.targetY)
                if (dist <= sphere.impactRadius + enemy.width / 2) {
                  damageEnemy(
                    enemy,
                    sphere.impactDamage,
                    { x: sphere.targetX, y: sphere.targetY },
                    {
                      color: primaryColor,
                      critChanceBonus: sphere.critChanceBonus,
                      critDamageBonus: sphere.critDamageBonus
                    }
                  )
                }
                if (enemy.isAlive && dist <= sphere.pulseRadius + enemy.width / 2) {
                  damageEnemy(
                    enemy,
                    sphere.pulseDamage,
                    { x: sphere.targetX, y: sphere.targetY },
                    {
                      color: secondaryColor,
                      critChanceBonus: sphere.critChanceBonus * 0.7,
                      critDamageBonus: sphere.critDamageBonus
                    }
                  )
                }
              }

              playSoundRef.current('lightning_zap')
              tempestSpheresRef.current.splice(s, 1)
            }
          }

          // 4i. Prism Satellite Blades (continuous orbiting chakrams slicing nearby hostiles)
          const prismUpg = activeUpgradesRef.current.find(
            (u) => u.id === 'upg_a2_05' || u.id === 'upg_a3_02'
          )
          const isMoltenOrbitals = prismUpg?.id === 'upg_a3_02'
          const prismLv = prismUpg ? upgradeLevelsRef.current[prismUpg.id] || 0 : 0
          if (prismUpg && prismLv > 0) {
            const bladeCount = 1 + prismLv
            const orbitRadius = 92 + prismLv * 15
            const hellforgeSpinBonus = activeEvolutionIdsRef.current.has('evo_hellforge_sawstorm')
              ? 1.3
              : 1
            const hellforgeDmgBonus = activeEvolutionIdsRef.current.has('evo_hellforge_sawstorm')
              ? 1.35
              : 1
            const spinSpeed = (2.6 + prismLv * 0.38) * hellforgeSpinBonus
            const baseSpin = timeSurvivedRef.current * spinSpeed
            const pCenter = player.getCenter()
            const dmgMult =
              equippedBonusesRef.current.damageMultiplier +
              masteryBonusesRef.current.damageMultiplier +
              skillTreeBonusesRef.current.damageMultiplierBonus +
              getPassiveCritUpgradeBonuses(upgradeLevelsRef.current).weaponDamageMultiplierBonus +
              (isDevUserRef.current && devSettingsRef.current.damageMultiplier > 1
                ? devSettingsRef.current.damageMultiplier - 1
                : 0)
            const bladeDamage = Math.max(1, Math.round(prismUpg.damage * dmgMult * hellforgeDmgBonus))

            for (let b = 0; b < bladeCount; b++) {
              const ba = baseSpin + (b / bladeCount) * Math.PI * 2
              const bx = pCenter.x + Math.cos(ba) * orbitRadius
              const by = pCenter.y + Math.sin(ba) * orbitRadius
              for (const enemy of enemiesRef.current) {
                if (!enemy.isAlive || enemy.isSpawning || enemy.isUntargetableSeal) continue
                const ec = enemy.getCenter()
                if (Math.hypot(ec.x - bx, ec.y - by) <= 22 + enemy.width / 2) {
                  const lastHit = prismBladeHitCooldownsRef.current.get(enemy) ?? -1
                  if (timeSurvivedRef.current - lastHit >= 0.25) {
                    prismBladeHitCooldownsRef.current.set(enemy, timeSurvivedRef.current)
                    damageEnemy(enemy, bladeDamage, pCenter, {
                      color: isMoltenOrbitals
                        ? prismLv >= MAX_WEAPON_UPGRADE_LEVEL
                          ? '#FDE047'
                          : '#FB923C'
                        : prismLv >= MAX_WEAPON_UPGRADE_LEVEL
                          ? '#FFD700'
                          : '#34D399'
                    })
                    if (isMoltenOrbitals || activeEvolutionIdsRef.current.has('evo_hellforge_sawstorm')) {
                      enemy.applyBurn(Math.max(4, Math.round(bladeDamage * 0.14)), 1.8)
                    }
                    explosionsRef.current.push({
                      x: ec.x,
                      y: ec.y,
                      radius: 28,
                      timer: 0,
                      duration: 0.16,
                      color: isMoltenOrbitals
                        ? 'rgba(249, 115, 22, 0.65)'
                        : prismLv >= MAX_WEAPON_UPGRADE_LEVEL
                          ? 'rgba(255, 215, 0, 0.6)'
                          : 'rgba(52, 211, 153, 0.58)'
                    })
                  }
                }
              }
            }
          }

          const pc = player.getCenter()
          const playerCircle = { x: pc.x, y: pc.y, radius: player.width / 2 }

          // 5. Update Enemies, Resolve Enemy-to-Enemy Collisions & Check Player Hits + Boss Telegraphs
          for (let i = enemiesRef.current.length - 1; i >= 0; i--) {
            const enemy = enemiesRef.current[i]
            if (!enemy.isAlive) {
              if (enemy.updateDeath(deltaTime) || !enemy.isDying) {
                enemiesRef.current.splice(i, 1)
              }
              continue
            }

            const ec = enemy.getCenter()
            if (hasCryo && Math.hypot(ec.x - pc.x, ec.y - pc.y) <= cryoRadius) {
              enemy.slowMultiplier = cryoSlow
              if (applyCryoDot && !enemy.isSpawning && !enemy.isUntargetableSeal) {
                damageEnemy(enemy, (cryoLv - 2) * 4)
                if (!enemy.isAlive) continue
              }
            }

            if (enemy.isInferoChampion) {
              enemy.setVisibleWorldBounds(cameraRef.current?.getWorldBounds() ?? null)
            }
            enemy.update(deltaTime, player)
            const pendingMinions = enemy.consumePendingMinionSpawns()
            if (pendingMinions > 0) {
              const diffMeta = difficultyRef.current
              const areaMeta = areaRef.current
              for (let m = 0; m < pendingMinions; m++) {
                if (enemiesRef.current.length >= 90) break
                const minionTemplate =
                  Math.random() < 0.5 ? AREA_FOUR_ENEMIES[0] : AREA_FOUR_ENEMIES[1]
                const summonAngle = Math.random() * Math.PI * 2
                const minion = new Enemy({
                  x: ec.x + Math.cos(summonAngle) * 78,
                  y: ec.y + Math.sin(summonAngle) * 78,
                  enemyData: minionTemplate,
                  target: player
                })
                minion.maxHealth = Math.max(
                  1,
                  Math.round(
                    minion.maxHealth * areaMeta.enemyHpMultiplier * diffMeta.enemyHpMultiplier
                  )
                )
                minion.health = minion.maxHealth
                minion.baseSpeed *=
                  areaMeta.enemySpeedMultiplier *
                  diffMeta.enemySpeedMultiplier *
                  ENEMY_RUNTIME_PACE_MULTIPLIER
                minion.speed = minion.baseSpeed
                minion.damage = Math.max(
                  1,
                  Math.round(
                    minion.damage * areaMeta.enemyDamageMultiplier * diffMeta.enemyDamageMultiplier
                  )
                )
                minion.coinValue = Math.max(
                  1,
                  Math.round(minion.coinValue * areaMeta.coinBonusMultiplier)
                )
                enemiesRef.current.push(minion)
              }
            }
            if (enemy.isAvatarOfEmptiness && enemy.avatarEmergenceElapsed !== null) {
              const ripEvents = getAvatarArmRipEvents(
                enemy.avatarEmergenceElapsed,
                enemy.avatarEmergenceArmRipPlayed
              )
              for (const armIndex of ripEvents) {
                enemy.avatarEmergenceArmRipPlayed[armIndex] = true
                playBossEncounterSoundRef.current('avatar_arm_rip')
              }
            }
            if (
              enemy.isAvatarOfEmptiness &&
              enemy.avatarEmergenceElapsed !== null &&
              enemy.avatarEmergenceElapsed >= AVATAR_CUTSCENE_SCREAM_SECONDS &&
              !enemy.avatarEmergenceScreamPlayed
            ) {
              enemy.avatarEmergenceScreamPlayed = true
              playBossEncounterSoundRef.current('avatar_scream')
              playMusicRef.current('avatar_of_emptiness')
            }
            if (enemy.isAvatarOfEmptiness && enemy.avatarParadiseStarted && !enemy.avatarParadiseAnnounced) {
              enemy.avatarParadiseAnnounced = true
              toast.warning('PARADISE RECLAIMED — THE VOID IS RISING')
              floatingTextsRef.current.push({
                x: enemy.getCenter().x,
                y: enemy.y - 34,
                text: 'PARADISE RECLAIMED',
                color: '#F8FAFC',
                timer: 2.4,
                maxTimer: 2.4,
                isCrit: false,
                swayPhase: 0
              })
              playBossEncounterSoundRef.current('nameless_creation')
            }
            if (enemy.pendingAvatarVictory) {
              enemy.pendingAvatarVictory = false
              handleEnemyDefeat(enemy)
              continue
            }
            if (enemy.isInferoDesperationPhase && !inferoFinaleRef.current) {
              inferoFinaleRef.current = { boss: enemy, whitePresented: false, fadeBackElapsed: null }
            }
            if (enemy.pendingAstralPhaseTwoCutscene) {
              playBossEncounterSoundRef.current('astral_phase')
              startAstralScourgePhaseTwoCutscene(enemy)
            }
            if (enemy.isBoss && enemy.pendingPhaseAnnouncement !== null) {
              const phaseNum = enemy.pendingPhaseAnnouncement
              enemy.pendingPhaseAnnouncement = null
              if (enemy.isInferoChampion) {
                playBossEncounterSoundRef.current('inferno_phase')
              } else if (!enemy.isAvatarOfEmptiness) {
                playSoundRef.current('wave')
              }
              if (enemy.isFinalBoss || enemy.isWave15SpecialBoss) {
                const solarSeraph = enemy.isWave15SpecialBoss && enemy.enemyId === 'boss_a2_15'
                const phaseMsg = solarSeraph
                  ? phaseNum === 2
                    ? 'PHASE 2: SERAPH SUNLANCE — THE PRISM OPENS!'
                    : 'PHASE 3: CROWN LATTICE — SUNFALL!'
                  : phaseNum === 2
                    ? 'PHASE 2 UNLOCKED: ROTATING X-BEAMS & VOID METEOR SALVO!'
                    : 'FINAL PHASE 3: APOCALYPSE LASER GRID & OVERDRIVE!'
                toast.warning(`${enemy.bossTitle} — ${phaseMsg}`)
                floatingTextsRef.current.push({
                  x: ec.x,
                  y: enemy.y - 24,
                  text: solarSeraph
                    ? phaseNum === 2
                      ? 'SERAPH: SUNLANCE!'
                      : 'SERAPH: CROWN LATTICE!'
                    : phaseNum === 2
                      ? 'PHASE 2: CROSSFIRE!'
                      : 'PHASE 3: OVERDRIVE!',
                  color: solarSeraph
                    ? phaseNum === 2
                      ? '#FACC15'
                      : '#34D399'
                    : phaseNum === 2
                      ? '#38BDF8'
                      : '#FF0055',
                  timer: 1.8
                })
              } else if (enemy.isDevourerOfGods) {
                toast.warning(
                  `${enemy.bossTitle} — PHASE 2: UNIVERSAL COLLAPSE & DIAGONAL LASER WEBS!`
                )
                floatingTextsRef.current.push({
                  x: ec.x,
                  y: enemy.y - 26,
                  text: 'UNIVERSAL COLLAPSE!',
                  color: '#E879F9',
                  timer: 2.0
                })
              } else if (enemy.isAvatarOfEmptiness) {
                if (phaseNum !== 2) playBossEncounterSoundRef.current('nameless_phase')
                toast.warning(
                  phaseNum === 2
                    ? 'AVATAR OF EMPTINESS — PHASE 2: THE AVATAR EMERGES'
                    : phaseNum === 3
                      ? 'AVATAR OF EMPTINESS — PHASE 3: DIMENSIONAL RIFT'
                      : 'AVATAR OF EMPTINESS — PHASE 4: UNIVERSAL ANNIHILATION'
                )
                floatingTextsRef.current.push({
                  x: ec.x,
                  y: enemy.y - 26,
                  text: phaseNum === 2
                    ? 'THE AVATAR EMERGES'
                    : phaseNum === 3
                      ? 'DIMENSIONAL RIFT'
                      : 'UNIVERSAL ANNIHILATION',
                  color: phaseNum === 2 ? '#FCA5A5' : phaseNum === 3 ? '#C4B5FD' : '#FFFFFF',
                  timer: 2.0
                })
              } else {
                toast.warning(`${enemy.bossTitle} ENRAGED!`)
                floatingTextsRef.current.push({
                  x: ec.x,
                  y: enemy.y - 20,
                  text: 'BOSS ENRAGED!',
                  color: '#FF0055',
                  timer: 1.4
                })
              }
            }
            if (enemy.isAlive && !enemy.isSpawning) {
              const burnDmg = enemy.tickBurn(deltaTime)
              if (burnDmg > 0) {
                damageEnemy(enemy, burnDmg, undefined, { isBurnTick: true, color: '#FB923C' })
              }
            }
          }

          // Separate overlapping enemies cleanly via spatial-grid circle collision
          resolveEnemyCollisions(enemiesRef.current, ARENA_SIZE)

          const visibleAresCircleIds = new Set(
            enemiesRef.current
              .filter((enemy) => enemy.exoMech?.role === 'ares')
              .flatMap((enemy) => enemy.telegraphs
                .filter((telegraph) => telegraph.kind === 'rotating_cross_lasers')
                .map((telegraph) => telegraph.id))
          )
          for (const id of exoAresCircleAudioActiveRef.current) {
            if (!visibleAresCircleIds.has(id)) {
              const endSoundId = `${id}:wiki-end`
              if (!exoTelegraphSoundedRef.current.has(endSoundId)) {
                exoTelegraphSoundedRef.current.add(endSoundId)
                stopExoMechSoundRef.current('ares_circle_laser_loop')
                playExoMechSoundRef.current('ares_circle_laser_end')
              }
            }
          }
          exoAresCircleAudioActiveRef.current = visibleAresCircleIds

          for (const enemy of enemiesRef.current) {
            if (!enemy.isAlive) continue
            const hitSource = enemy.isBoss || enemy.isMiniBoss ? 'boss' : 'enemy'
            const ec = enemy.getCenter()
            const enemyCircle = { x: ec.x, y: ec.y, radius: enemy.width / 2 }
            const canContactHit = !enemy.isAvatarOfEmptiness && !enemy.isUntargetableSeal && (!enemy.exoMech ||
              (enemy.exoMech.dash !== null && enemy.exoMech.dash.elapsed >= enemy.exoMech.dash.warning)
            )
            if (!enemy.isSpawning && canContactHit && Collision.circleCircle(playerCircle, enemyCircle)) {
              const hit = damagePlayer(enemy.damage, ec, hitSource, enemy.isAstralScourge)
              if (hit && enemy.exoMech) playExoMechSoundRef.current('mech_impact')
            } else if (!enemy.isSpawning && checkAstralScourgeTailHit(enemy, playerCircle)) {
              const tail = enemy.dogSegments[enemy.dogSegments.length - 1]
              const tailHit = damagePlayer(enemy.damage, tail, hitSource, enemy.isAstralScourge)
              if (tailHit && enemy.isAstralScourge) {
                playBossEncounterSoundRef.current('astral_laser')
              }
            } else if (!enemy.isSpawning && checkDevourerSegmentHit(enemy, playerCircle)) {
              const segDamage = enemy.isAstralScourge
                ? enemy.damage
                : Math.max(12, Math.round(enemy.damage * 0.65))
              const hit = damagePlayer(segDamage, ec, hitSource, enemy.isAstralScourge)
              if (hit && enemy.exoMech) playExoMechSoundRef.current('mech_impact')
            }

            // Enemy projectile collisions against player
            for (let p = enemy.projectiles.length - 1; p >= 0; p--) {
              const ep = enemy.projectiles[p]
              if (ep.exoProjectileType === 'tesla_sphere') continue
              const epCircle = { x: ep.x, y: ep.y, radius: ep.width / 2 }
              if (Collision.circleCircle(playerCircle, epCircle)) {
                if (ep.exoProjectileType === 'gauss_nuke') {
                  ep.detonationRequested = true
                  ep.speed = 0
                  ep.homingRemaining = 0
                  continue
                }
                if (ep.exoProjectileType === 'plasma_core') {
                  if (!ep.hasDamagedPlayer) {
                    ep.hasDamagedPlayer = true
                    const hit = damagePlayer(ep.damage, { x: ep.x, y: ep.y }, hitSource)
                    if (hit && enemy.exoMech) playExoMechSoundRef.current('mech_impact')
                  }
                  ep.speed = 0
                  ep.splitAfter = Math.min(ep.splitAfter ?? 2, ep.lifetime)
                  continue
                }
                enemy.projectiles.splice(p, 1)
                  const hit = damagePlayer(ep.damage, { x: ep.x, y: ep.y }, hitSource)
                  if (hit && enemy.exoMech) playExoMechSoundRef.current('mech_impact')
              }
            }

            // Mini-boss dodgeable AoE projectile detonation hits
            if (enemy.aoeProjectiles.length > 0) {
              for (const aoe of enemy.aoeProjectiles) {
                if (aoe.hasDetonated && !aoe.hasDamagedPlayer) {
                  aoe.hasDamagedPlayer = true
                  if (checkEnemyAoeHit(aoe, playerCircle)) {
                    damagePlayer(aoe.damage, { x: aoe.targetX, y: aoe.targetY }, hitSource)
                  }
                }
              }
            }

            // Boss big telegraphed attack warning sound + active collision checks
            if (enemy.isBoss && enemy.telegraphs.length > 0) {
              for (const telegraph of enemy.telegraphs) {
                if (enemy.isAvatarOfEmptiness) {
                  playNamelessTelegraphAudio(
                    telegraph,
                    playBossEncounterSoundRef.current,
                    bossEncounterSoundedRef.current
                  )
                }
                if (enemy.isInferoChampion || enemy.isAstralScourge) {
                  let chargeCue: BossEncounterSoundType | undefined
                  let fireCue: BossEncounterSoundType | undefined
                  if (enemy.isInferoChampion) {
                    switch (telegraph.kind) {
                      case 'inferno_spear_volley':
                      case 'infero_spear_cascade':
                        chargeCue = 'inferno_spear_volley'
                        fireCue = 'inferno_spear_volley'
                        break
                      case 'infero_rebound_lances':
                      case 'infero_orbiting_lances':
                        chargeCue = 'inferno_lances'
                        fireCue = 'inferno_lances'
                        break
                      case 'infero_spinning_lattice':
                      case 'infero_solar_core':
                        chargeCue = 'inferno_sunfire'
                        fireCue = 'inferno_sunfire'
                        break
                      case 'infero_underflame_swoops':
                        chargeCue = 'inferno_fire_column'
                        fireCue = 'inferno_fire_column'
                        break
                      case 'infero_aimed_ram':
                      case 'cosmic_portal_lunge':
                        chargeCue = 'inferno_ram'
                        fireCue = 'inferno_ram'
                        break
                    }
                  } else {
                    switch (telegraph.kind) {
                      case 'astral_orbital_grid':
                        chargeCue = 'astral_ring_charge'
                        fireCue = 'astral_grid_fire'
                        break
                      case 'astral_targeted_lasers':
                        chargeCue = 'astral_ring_charge'
                        fireCue = 'astral_laser'
                        break
                      case 'astral_constellation_collapse':
                        chargeCue = 'astral_rift'
                        fireCue = 'astral_grid_fire'
                        break
                      case 'astral_tail_comet_sweep':
                        chargeCue = 'astral_ring_charge'
                        fireCue = 'astral_laser'
                        break
                      case 'astral_gravity_well_crossfire':
                        chargeCue = 'astral_stardust'
                        fireCue = 'astral_rift'
                        break
                      case 'astral_eclipse_portal_barrage':
                        chargeCue = 'astral_rift'
                        fireCue = 'astral_stardust'
                        break
                      case 'astral_falling_star_lanes':
                        chargeCue = 'astral_stardust'
                        fireCue = 'astral_laser'
                        break
                      case 'cosmic_laser_walls':
                        chargeCue = 'astral_rift'
                        fireCue = 'astral_laser'
                        break
                      case 'cosmic_portal_lunge':
                        chargeCue = 'astral_rift'
                        fireCue = 'astral_rift'
                        break
                      case 'cosmic_orb_barrage':
                        chargeCue = 'astral_stardust'
                        fireCue = 'astral_stardust'
                        break
                    }
                  }
                  const chargeSoundId = `${telegraph.id}:encounter-charge`
                  if (
                    chargeCue &&
                    !telegraph.hasTriggered &&
                    !bossEncounterSoundedRef.current.has(chargeSoundId)
                  ) {
                    bossEncounterSoundedRef.current.add(chargeSoundId)
                    playBossEncounterSoundRef.current(chargeCue)
                  }
                  const fireSoundId = `${telegraph.id}:encounter-fire`
                  if (
                    fireCue &&
                    telegraph.hasTriggered &&
                    !bossEncounterSoundedRef.current.has(fireSoundId)
                  ) {
                    bossEncounterSoundedRef.current.add(fireSoundId)
                    playBossEncounterSoundRef.current(fireCue)
                  }
                }
                if (enemy.exoMech) {
                  const warningSoundId = `${telegraph.id}:warning`
                  const isAresCircle = enemy.exoMech.role === 'ares' &&
                    telegraph.kind === 'rotating_cross_lasers' &&
                    telegraph.wikiSoundCharge === 'ares_circle_laser_start'
                  const chargeCue = telegraph.wikiSoundCharge ??
                    (isAresCircle ? 'ares_circle_laser_start' : undefined)
                  if (!exoTelegraphSoundedRef.current.has(warningSoundId)) {
                    exoTelegraphSoundedRef.current.add(warningSoundId)
                    if (chargeCue && telegraph.wikiSoundDelay === undefined) {
                      playExoMechSoundRef.current(chargeCue as Parameters<typeof playExoMechSound>[0])
                    }
                  }
                  if (
                    telegraph.wikiSoundCharge &&
                    telegraph.wikiSoundDelay !== undefined &&
                    telegraph.chargeTimer >= telegraph.wikiSoundDelay &&
                    !telegraph.hasTriggered
                  ) {
                    const delayedCueId = `${telegraph.id}:charge-cue`
                    if (!exoTelegraphSoundedRef.current.has(delayedCueId)) {
                      exoTelegraphSoundedRef.current.add(delayedCueId)
                      playExoMechSoundRef.current(
                        telegraph.wikiSoundCharge as Parameters<typeof playExoMechSound>[0]
                      )
                    }
                  }
                  if (isAresCircle && telegraph.hasTriggered) {
                    const loopSoundId = `${telegraph.id}:wiki-loop`
                    if (!exoTelegraphSoundedRef.current.has(loopSoundId)) {
                      exoTelegraphSoundedRef.current.add(loopSoundId)
                      playExoMechSoundRef.current('ares_circle_laser_loop')
                    }
                  } else if (telegraph.kind === 'tracking_strikes' && telegraph.trackingBlasts) {
                    for (let index = 0; index < telegraph.trackingBlasts.length; index++) {
                      const blast = telegraph.trackingBlasts[index]
                      const blastSoundId = `${telegraph.id}:blast:${index}`
                      if (blast.hasDetonated && !exoTelegraphSoundedRef.current.has(blastSoundId)) {
                        exoTelegraphSoundedRef.current.add(blastSoundId)
                        playExoMechSoundRef.current('mech_fire')
                      }
                    }
                  } else if (telegraph.hasTriggered && !isAresCircle) {
                    const firingSoundId = `${telegraph.id}:fire`
                    if (!exoTelegraphSoundedRef.current.has(firingSoundId)) {
                      exoTelegraphSoundedRef.current.add(firingSoundId)
                      if (telegraph.wikiSoundTrigger) {
                        playExoMechSoundRef.current(
                          telegraph.wikiSoundTrigger as Parameters<typeof playExoMechSound>[0]
                        )
                      }
                    }
                  }
                }

                const isMajorWave15Warning =
                  telegraph.kind === 'closing_side_lasers' ||
                  telegraph.kind === 'pursuit_beam' ||
                  telegraph.kind === 'bullet_hell' ||
                  telegraph.kind === 'tracking_strikes' ||
                  telegraph.kind === 'half_arena' ||
                  telegraph.kind === 'rotating_cross_lasers' ||
                  telegraph.kind === 'void_meteor_salvo' ||
                  telegraph.kind === 'singularity_grid' ||
                  telegraph.kind === 'cosmic_laser_walls' ||
                  telegraph.kind === 'astral_orbital_grid' ||
                  telegraph.kind === 'astral_targeted_lasers' ||
                  isAstralScourgePhaseTwoAttack(telegraph.kind) ||
                  telegraph.kind === 'infero_spinning_lattice' ||
                  telegraph.kind === 'infero_underflame_swoops' ||
                  telegraph.kind === 'infero_aimed_ram' ||
                  telegraph.kind === 'infero_rebound_lances' ||
                  telegraph.kind === 'cosmic_portal_lunge' ||
                  telegraph.kind === 'cosmic_orb_barrage' ||
                  telegraph.kind === 'nameless_pattern'

                if (enemy.twinHandBoss) {
                  const twinChargeKey = `${telegraph.id}:twin-charge`
                  if (
                    !telegraph.hasTriggered &&
                    !bossEncounterSoundedRef.current.has(twinChargeKey)
                  ) {
                    bossEncounterSoundedRef.current.add(twinChargeKey)
                    playSoundRef.current(
                      enemy.twinHandBoss.role === 'core' ? 'boss_warning' : 'wave'
                    )
                  }
                  const twinFireKey = `${telegraph.id}:twin-fire`
                  if (
                    telegraph.hasTriggered &&
                    !bossEncounterSoundedRef.current.has(twinFireKey)
                  ) {
                    bossEncounterSoundedRef.current.add(twinFireKey)
                    const label = telegraph.warningLabel || ''
                    const isCrashArrival = label === 'SOVEREIGN ARRIVAL'
                    const isCrashFollowup =
                      label === 'CATACLYSM CROSS' || label === 'CRATER AFTERSHOCK'
                    twinImpactShakeRef.current = {
                      intensity: isCrashArrival
                        ? 16
                        : isCrashFollowup
                          ? 11
                          : label.includes('REQUIEM')
                            ? 12
                            : label.includes('MOUTH LASER') ||
                                label.includes('DIVE SLAM') ||
                                label.includes('HEAD THROW') ||
                                label.includes('PHANTOM CORE') ||
                                label.includes('ARRIVAL')
                              ? 10
                              : 6,
                      startedAt: performance.now()
                    }
                    if (isCrashArrival) {
                      const crashTheme = TWIN_HAND_AWAKENING_CUTSCENE_THEME
                      dogGroundCracksRef.current.push(
                        ...createDogGroundCracks(
                          telegraph.x,
                          telegraph.y,
                          6,
                          210,
                          2.2,
                          crashTheme.palette
                        )
                      )
                      pushDogDestructiveBurst(
                        dogCutsceneParticlesRef.current,
                        telegraph.x,
                        telegraph.y,
                        {
                          shards: 24,
                          sparks: 22,
                          bolts: 3,
                          speedScale: 1.05,
                          palette: crashTheme.palette,
                          shockwaves: [
                            { maxRadius: 360, color: '#F43F5E', lineWidth: 4.5, duration: 0.6 },
                            { maxRadius: 240, color: '#FDE68A', lineWidth: 3.5, duration: 0.45 }
                          ]
                        }
                      )
                      malakorCrashStateRef.current = {
                        trackingDodge: true,
                        dodgeElapsed: 0,
                        dodgeWindowDuration: 1.35,
                        playerTookHit: false,
                        zoomActive: false,
                        zoomElapsed: 0,
                        zoomDuration: 2.15,
                        focusX: telegraph.x,
                        focusY: telegraph.y,
                        flashElapsed: 0
                      }
                    } else if (isCrashFollowup) {
                      const crashTheme = TWIN_HAND_AWAKENING_CUTSCENE_THEME
                      if (label === 'CATACLYSM CROSS') {
                        pushDogDestructiveBurst(
                          dogCutsceneParticlesRef.current,
                          telegraph.x,
                          telegraph.y,
                          {
                            shards: 10,
                            sparks: 8,
                            bolts: 0,
                            speedScale: 1.0,
                            palette: crashTheme.palette,
                            shockwaves: [
                              { maxRadius: 220, color: '#FDE68A', lineWidth: 3, duration: 0.42 }
                            ]
                          }
                        )
                      } else if (telegraph.subTargets) {
                        for (const zone of telegraph.subTargets) {
                          pushDogDestructiveBurst(
                            dogCutsceneParticlesRef.current,
                            zone.x,
                            zone.y,
                            {
                              shards: 5,
                              sparks: 6,
                              bolts: 0,
                              speedScale: 0.78,
                              palette: crashTheme.palette,
                              shockwaves: [
                                { maxRadius: zone.radius * 1.25, color: '#F43F5E', lineWidth: 2.5, duration: 0.36 }
                              ]
                            }
                          )
                        }
                      }
                    }
                    let attackCue: SoundType = 'explosion'
                    if (label.includes('SCISSOR RIFT') || label.includes('CROSSFIRE')) {
                      attackCue = 'scythe_cleave'
                    } else if (label.includes('RIFT CLAW')) {
                      attackCue = 'sword_slash'
                    } else if (label.includes('MOUTH LASER')) {
                      attackCue = 'laser_beam'
                    } else if (
                      label.includes('TETHERED SINGULARITY') ||
                      label.includes('TEMPORAL RIFTS')
                    ) {
                      attackCue = 'laser_beam'
                    } else if (label.includes('SKULL SPIRAL') || label.includes('SCREAM')) {
                      attackCue = 'orbital_strike'
                    } else if (
                      label.includes('FIST SLAM') ||
                      label.includes('EARTHSHATTER') ||
                      label.includes('SHACKLE PRISON') ||
                      label.includes('DIVE SLAM') ||
                      label.includes('HAND SWEEP') ||
                      label.includes('HEAD THROW') ||
                      label.includes('PHANTOM CORE') ||
                      label.includes('ARRIVAL')
                    ) {
                      attackCue = 'hammer_slam'
                    } else if (label.includes('BEAM')) {
                      attackCue = 'laser_beam'
                    } else if (
                      label.includes('SEAL FRACTURE') ||
                      label.includes('GAUNTLET BARRAGE') ||
                      label.includes('REQUIEM') ||
                      label.includes('ASCENSION SKULL')
                    ) {
                      attackCue = 'orbital_strike'
                    }
                    playSoundRef.current(attackCue)
                  }
                }

                if (
                  isMajorWave15Warning &&
                  !enemy.exoMech &&
                  !enemy.isInferoChampion &&
                  !enemy.isAstralScourge &&
                  !enemy.twinHandBoss &&
                  !telegraph.hasTriggered &&
                  !announcedHalfTelegraphIdsRef.current.has(telegraph.id)
                ) {
                  announcedHalfTelegraphIdsRef.current.add(telegraph.id)
                  playSoundRef.current('wave')
                }

                if (!telegraph.hasTriggered) continue

                // Chronovapour Temporal Rifts: standing inside a rift saps the hero's ability cooldown time
                if (
                  enemy.twinHandBoss &&
                  telegraph.kind === 'void_meteor_salvo' &&
                  telegraph.warningLabel === 'CHRONOVAPOUR TEMPORAL RIFTS'
                ) {
                  const insideRift = (telegraph.subTargets ?? []).some(
                    (zone) =>
                      Math.hypot(playerCircle.x - zone.x, playerCircle.y - zone.y) <=
                      zone.radius + playerCircle.radius * 0.65
                  )
                  if (insideRift && classAbilityCooldownRef.current > 0) {
                    classAbilityCooldownRef.current = Math.min(
                      20,
                      classAbilityCooldownRef.current + deltaTime * 1.5
                    )
                  }
                }

                if (
                  telegraph.kind === 'infero_underflame_swoops' &&
                  telegraph.fireColumns
                ) {
                  for (const column of telegraph.fireColumns) {
                    if (
                      !column.hasDamagedPlayer &&
                      checkInferoFireColumnHit(column, playerCircle)
                    ) {
                      column.hasDamagedPlayer = true
                      damagePlayer(telegraph.damage, { x: column.x, y: column.y }, 'boss')
                    }
                  }
                } else if (telegraph.kind === 'infero_rebound_lances') {
                  // The two-stage lance projectiles own their collision checks.
                } else if (telegraph.kind === 'tracking_strikes' && telegraph.trackingBlasts) {
                  // Evaluate each sequential target-lock blast independently when it detonates
                  for (const blast of telegraph.trackingBlasts) {
                    if (blast.hasDetonated && !blast.hasDamagedPlayer) {
                      blast.hasDamagedPlayer = true
                      if (
                        Math.hypot(playerCircle.x - blast.x, playerCircle.y - blast.y) <=
                        blast.radius + playerCircle.radius * 0.65
                      ) {
                        damagePlayer(telegraph.damage, { x: blast.x, y: blast.y }, 'boss')
                      }
                    }
                  }
                } else if (
                  telegraph.kind === 'closing_side_lasers' ||
                  telegraph.kind === 'pursuit_beam' ||
                  telegraph.kind === 'mega_laser' ||
                  telegraph.kind === 'rotating_cross_lasers' ||
                  telegraph.kind === 'singularity_grid' ||
                  telegraph.kind === 'cosmic_laser_walls' ||
                  telegraph.kind === 'astral_orbital_grid' ||
                  telegraph.kind === 'infero_spinning_lattice' ||
                  telegraph.kind === 'astral_targeted_lasers' ||
                  isAstralScourgePhaseTwoAttack(telegraph.kind) ||
                  telegraph.kind === 'nameless_pattern'
                ) {
                  // Sweeping/active beams stay lethal across frames and only lock out after actually landing
                  if (!telegraph.hasDamagedPlayer && checkBossTelegraphHit(telegraph, playerCircle)) {
                    const hitOrigin =
                      telegraph.kind === 'closing_side_lasers' && telegraph.bounds
                        ? {
                            x: telegraph.bounds.left + telegraph.bounds.width / 2,
                            y: playerCircle.y
                          }
                        : { x: telegraph.x, y: telegraph.y }
                    if (
                      damagePlayer(
                        telegraph.damage,
                        hitOrigin,
                        'boss',
                        Boolean(telegraph.bypassDamageMultiplier)
                      )
                    ) {
                      telegraph.hasDamagedPlayer = true
                      telegraph.hitCooldown = 0
                      if (telegraph.id.startsWith('twin_arrival_') && malakorCrashStateRef.current) {
                        malakorCrashStateRef.current.playerTookHit = true
                      }
                    }
                  }
                } else if (!telegraph.hasDamagedPlayer) {
                  if (checkBossTelegraphHit(telegraph, playerCircle)) {
                    if (
                      damagePlayer(
                        telegraph.damage,
                        { x: telegraph.x, y: telegraph.y },
                        'boss',
                        Boolean(telegraph.bypassDamageMultiplier)
                      )
                    ) {
                      telegraph.hasDamagedPlayer = true
                      if (telegraph.id.startsWith('twin_arrival_') && malakorCrashStateRef.current) {
                        malakorCrashStateRef.current.playerTookHit = true
                      }
                    }
                  } else {
                    // Instant burst telegraphs evaluate once at trigger time
                    telegraph.hasDamagedPlayer = true
                  }
                }
              }
            }
          }

          if (bossEncounterSoundedRef.current.size > 0) {
            const activeTelegraphIds = new Set(
              enemiesRef.current.flatMap((enemy) => enemy.telegraphs.map((telegraph) => telegraph.id))
            )
            for (const soundedId of bossEncounterSoundedRef.current) {
              const separator = soundedId.lastIndexOf(':encounter-')
              const telegraphId = separator >= 0 ? soundedId.slice(0, separator) : soundedId
              if (!activeTelegraphIds.has(telegraphId)) {
                bossEncounterSoundedRef.current.delete(soundedId)
              }
            }
          }

          const dailyHazardInterval = dailyChallengeRunRef.current
            ? dailyChallengeSpecRef.current.effects.hazardIntervalSeconds
            : null
          const hazardPulseActive =
            ((endlessModeRef.current && endlessModifiersRef.current.includes('hazard_pulse')) ||
              dailyHazardInterval !== null) &&
            player.isAlive
          const activeHazardInterval = dailyHazardInterval ?? ENDLESS_HAZARD_CONFIG.intervalSeconds
          if (hazardPulseActive) {
            if (!endlessHazardRef.current) {
              endlessHazardTimerRef.current += deltaTime
              if (endlessHazardTimerRef.current >= activeHazardInterval) {
                const hazardCenter = player.getCenter()
                endlessHazardTimerRef.current = 0
                endlessHazardRef.current = {
                  x: hazardCenter.x,
                  y: hazardCenter.y,
                  radius: ENDLESS_HAZARD_CONFIG.radius,
                  timer: 0,
                  hasTriggered: false
                }
                floatingTextsRef.current.push({
                  x: hazardCenter.x,
                  y: hazardCenter.y - 54,
                  text:
                    dailyHazardInterval !== null
                      ? 'VOID BLAST — MOVE OUT'
                      : 'HAZARD PULSE — MOVE OUT',
                  color: '#FCA5A5',
                  timer: ENDLESS_HAZARD_CONFIG.warningSeconds
                })
                playSoundRef.current('wave')
              }
            }

            const hazard = endlessHazardRef.current
            if (hazard) {
              hazard.timer += deltaTime
              if (!hazard.hasTriggered && hazard.timer >= ENDLESS_HAZARD_CONFIG.warningSeconds) {
                hazard.hasTriggered = true
                const hazardPlayerCenter = player.getCenter()
                if (
                  isPlayerInsideEndlessHazard(
                    hazardPlayerCenter,
                    hazard,
                    player.width / 2,
                    hazard.radius
                  )
                ) {
                  damagePlayer(ENDLESS_HAZARD_CONFIG.damage, hazard, 'hazard')
                }
                explosionsRef.current.push({
                  x: hazard.x,
                  y: hazard.y,
                  radius: hazard.radius,
                  timer: 0,
                  duration: ENDLESS_HAZARD_CONFIG.impactSeconds,
                  color: 'rgba(248, 113, 113, 0.72)'
                })
              }
              if (
                hazard.timer >=
                ENDLESS_HAZARD_CONFIG.warningSeconds + ENDLESS_HAZARD_CONFIG.impactSeconds
              ) {
                endlessHazardRef.current = null
              }
            }
          } else {
            endlessHazardTimerRef.current = 0
            endlessHazardRef.current = null
          }

          // 6. Update Player Projectiles & Check Circle-to-Circle Enemy Hits
          const heroHoming = shouldApplyHomingForHero(player.hero?.id || 'hero_01')
          const homingCfg = getRangerHomingConfig(heroUpgradeLevelRef.current)
          for (let i = playerProjectilesRef.current.length - 1; i >= 0; i--) {
            const proj = playerProjectilesRef.current[i]
            if (heroHoming || proj.homingStrength > 0) {
              if (heroHoming) {
                proj.homingStrength = Math.max(
                  proj.homingStrength,
                  homingCfg.homingStrength
                )
              }
              let lockEnemy: Enemy | null = null
              let lockDist = heroHoming ? homingCfg.lockRange : 750
              for (const enemy of enemiesRef.current) {
                if (!enemy.isAlive || enemy.isSpawning || enemy.isUntargetableSeal) continue
                const ec = enemy.getCenter()
                const d = Math.hypot(ec.x - proj.x, ec.y - proj.y)
                if (d < lockDist) {
                  lockDist = d
                  lockEnemy = enemy
                }
              }
              if (lockEnemy) {
                proj.homingTarget = lockEnemy.getCenter()
              }
            }
            proj.update(deltaTime)

            if (!proj.isAlive) {
              if (proj.burnRadius > 0 || (proj.explodeAtEnd && proj.explosionRadius > 0)) {
                detonateProjectileImpact(proj)
              }
              playerProjectilesRef.current.splice(i, 1)
              continue
            }

            // Bounce Bouncing Sawblade off arena boundaries
            if (proj.maxBounces > 0) {
              if (proj.x <= 10 || proj.x >= ARENA_SIZE - 10) proj.bounce({ x: 1, y: 0 })
              if (proj.y <= 10 || proj.y >= ARENA_SIZE - 10) proj.bounce({ x: 0, y: 1 })
            }

            const projCircle = { x: proj.x, y: proj.y, radius: proj.width / 2 }
            for (const enemy of enemiesRef.current) {
              if (!enemy.isAlive || enemy.isSpawning || enemy.isUntargetableSeal) continue
              if ((proj.explodeAtEnd || enemy.isWormBoss || proj.type === 'Scythe' || proj.type === 'Spear' || proj.type === 'ChronoBlade') && proj.hitEntities.has(enemy)) continue
              const ec = enemy.getCenter()
              const enemyCircle = { x: ec.x, y: ec.y, radius: enemy.width / 2 }

              const isThanatos = enemy.exoMech?.role === 'thanatos'
              const thanatosOpenSegmentHit = isThanatos &&
                checkDevourerSegmentHit(enemy, projCircle, true)
              const thanatosGammaHeadHit = isThanatos &&
                (enemy.exoMech?.gammaVulnerableUntil ?? 0) > (enemy.exoMech?.time ?? 0) &&
                Collision.circleCircle(projCircle, enemyCircle)
              const projectileHit = isThanatos
                ? thanatosOpenSegmentHit || thanatosGammaHeadHit
                : Collision.circleCircle(projCircle, enemyCircle) || checkDevourerSegmentHit(enemy, projCircle)
              if (projectileHit) {
                if (enemy.isWormBoss || proj.type === 'Scythe' || proj.type === 'Spear' || proj.type === 'ChronoBlade') {
                  proj.hitEntities.add(enemy)
                }
                if (proj.explodeAtEnd) {
                  proj.hitEntities.add(enemy)
                  const willExpireNow = proj.pierceCount >= proj.maxPierces
                  if (willExpireNow && proj.explosionRadius > 0) {
                    detonateProjectileImpact(proj)
                  } else {
                    damageEnemy(enemy, proj.damage, { x: proj.x, y: proj.y }, {
                      color: proj.freezeDuration > 0 ? '#7DD3FC' : proj.color,
                      critChanceBonus: proj.critChanceBonus,
                      critDamageBonus: proj.critDamageBonus
                    })
                    if (proj.freezeDuration > 0 && enemy.isAlive) {
                      enemy.applyFreeze(proj.freezeDuration)
                    }
                    explosionsRef.current.push({
                      x: ec.x,
                      y: ec.y,
                      radius: 30,
                      timer: 0,
                      duration: 0.18,
                      color:
                        proj.freezeDuration > 0
                          ? 'rgba(56, 189, 248, 0.55)'
                          : proj.burnRadius > 0
                            ? 'rgba(249, 115, 22, 0.58)'
                            : proj.color === '#FFD700'
                              ? 'rgba(255, 215, 0, 0.55)'
                              : 'rgba(52, 211, 153, 0.55)'
                    })
                  }
                } else if (proj.explosionRadius > 0) {
                  detonateProjectileImpact(proj)
                } else {
                  damageEnemy(enemy, proj.damage, { x: proj.x, y: proj.y }, {
                    color: proj.freezeDuration > 0 ? '#7DD3FC' : undefined,
                    critChanceBonus: proj.critChanceBonus,
                    critDamageBonus: proj.critDamageBonus
                  })
                  if (proj.freezeDuration > 0 && enemy.isAlive) {
                    enemy.applyFreeze(proj.freezeDuration)
                  }
                }

                proj.hitEntity()
                if (!proj.isAlive) {
                  playerProjectilesRef.current.splice(i, 1)
                  break
                }
              }
            }
          }

          // 7. Coins Magnetism & Collection
          const baseMagnet = isBreatherRef.current ? COIN_CONFIG.COIN_MAGNET_RANGE * 2.2 : COIN_CONFIG.COIN_MAGNET_RANGE
          const totalMagnetMult =
            equippedBonusesRef.current.magnetRangeMultiplier +
            masteryBonusesRef.current.magnetRangeMultiplier +
            skillTreeBonusesRef.current.magnetRangeMultiplierBonus
          const magnetRange = baseMagnet * totalMagnetMult
          const totalBonusCoinChance =
            equippedBonusesRef.current.bonusCoinChance +
            masteryBonusesRef.current.bonusCoinChance +
            skillTreeBonusesRef.current.bonusCoinChance
          for (let i = coinsRef.current.length - 1; i >= 0; i--) {
            const coin = coinsRef.current[i]
            const dist = Math.hypot(coin.x - pc.x, coin.y - pc.y)

            if (dist <= magnetRange && !coin.isMagnetized) {
              coin.magnetize(pc)
            } else if (coin.isMagnetized) {
              coin.magnetTarget = pc
            }

            coin.update(deltaTime, pc)
            if (coin.isCollected) {
              const dailyCoinMult = dailyChallengeRunRef.current
                ? dailyChallengeSpecRef.current.effects.coinMultiplier
                : 1
              const payout = computeDifficultyCoinPayout({
                baseCoinValue: coin.value * dailyCoinMult,
                difficultyId: difficultyRef.current.id,
                bonusCoinChance: totalBonusCoinChance,
                carry: bonusCoinCarryRef.current
              })
              bonusCoinCarryRef.current = payout.nextCarry
              coinsCollectedRef.current += payout.coinsAwarded
              playSoundRef.current('coin')
              coinsRef.current.splice(i, 1)
            }
          }

          // 8. Visual FX Updates
          for (let i = explosionsRef.current.length - 1; i >= 0; i--) {
            explosionsRef.current[i].timer += deltaTime
            if (explosionsRef.current[i].timer >= explosionsRef.current[i].duration) {
              explosionsRef.current.splice(i, 1)
            }
          }
          for (let i = attackEffectsRef.current.length - 1; i >= 0; i--) {
            const fx = attackEffectsRef.current[i]
            fx.timer += deltaTime
            if (fx.kind === 'muramasa_slash' && fx.followPlayer && playerRef.current) {
              const followCenter = playerRef.current.getCenter()
              fx.x = followCenter.x
              fx.y = followCenter.y
            }
            if (fx.kind === 'astral_spike_wave') {
              const enemies = enemiesRef.current
              for (let wave = 0; wave < fx.waveCount; wave++) {
                const waveTimer = fx.timer - wave * fx.waveDelay
                if (waveTimer < fx.launchStart) continue
                const cosA = fx.waveCos[wave]
                const sinA = fx.waveSin[wave]
                const originX = fx.waveOriginsX[wave]
                const originY = fx.waveOriginsY[wave]
                const hitSet = fx.hitEnemiesByWave[wave]
                while (
                  fx.nextSpikeIndices[wave] < fx.spikeCount &&
                  waveTimer >= fx.launchStart + fx.nextSpikeIndices[wave] * fx.interval
                ) {
                  const distance = (fx.nextSpikeIndices[wave] + 1) * fx.spacing
                  const spikeX = originX + cosA * distance
                  const spikeY = originY + sinA * distance
                  for (let eIdx = 0; eIdx < enemies.length; eIdx++) {
                    const enemy = enemies[eIdx]
                    if (!enemy.isAlive || enemy.isSpawning || enemy.isUntargetableSeal || hitSet.has(enemy)) continue
                    const center = enemy.getCenter()
                    const dx = center.x - spikeX
                    const dy = center.y - spikeY
                    const maxDist = fx.hitRadius + enemy.width * 0.48
                    if (dx * dx + dy * dy <= maxDist * maxDist) {
                      hitSet.add(enemy)
                      const waveDamage = Math.round(
                        fx.damage * (1 + wave * (fx.waveDamageGrowth ?? 0))
                      )
                      damageEnemy(enemy, waveDamage, { x: spikeX, y: spikeY }, {
                        color: fx.isTempest ? '#E9D5FF' : '#6EE7B7',
                        critChanceBonus: fx.critChanceBonus,
                        critDamageBonus: fx.critDamageBonus
                      })
                    }
                  }
                  fx.nextSpikeIndices[wave]++
                }
              }
            }
            const totalDuration = fx.kind === 'muramasa_slash' ? fx.duration + (fx.delay ?? 0) : fx.duration
            if (fx.timer >= totalDuration) {
              attackEffectsRef.current.splice(i, 1)
            }
          }
          for (let i = floatingTextsRef.current.length - 1; i >= 0; i--) {
            const ft = floatingTextsRef.current[i]
            ft.timer -= deltaTime
            const floatSpeed = ft.isCrit
              ? 14
              : Math.max(
                  16,
                  28 -
                    Math.max(
                      0,
                      (ft.maxTimer ?? CRIT_CONFIG.NORMAL_TEXT_DURATION) -
                        CRIT_CONFIG.NORMAL_TEXT_DURATION
                    ) *
                      10
                )
            ft.y -= floatSpeed * deltaTime
            if (ft.timer <= 0) {
              floatingTextsRef.current.splice(i, 1)
            }
          }

          if (dogPostDropRef.current) {
            dogPostDropRef.current.elapsed += deltaTime
            if (dogPostDropRef.current.elapsed >= 0.95) {
              dogPostDropRef.current = null
            }
          }
          if (malakorCrashStateRef.current) {
            const crashState = malakorCrashStateRef.current
            crashState.flashElapsed += deltaTime
            if (crashState.trackingDodge) {
              crashState.dodgeElapsed += deltaTime
              if (crashState.dodgeElapsed >= crashState.dodgeWindowDuration) {
                crashState.trackingDodge = false
                crashState.zoomActive = true
                crashState.zoomElapsed = 0
                if (!crashState.playerTookHit) {
                  const pc = player.getCenter()
                  floatingTextsRef.current.push({
                    x: pc.x,
                    y: pc.y - 46,
                    text: 'CLEAN DODGE!',
                    color: '#FDE68A',
                    timer: 1.25,
                    maxTimer: 1.25,
                    isCrit: true,
                    swayPhase: 0
                  })
                }
                playSoundRef.current('boss_warning')
              }
            } else if (crashState.zoomActive) {
              crashState.zoomElapsed += deltaTime
              if (crashState.zoomElapsed >= crashState.zoomDuration) {
                malakorCrashStateRef.current = null
              }
            }
          }
          for (let i = dogGroundCracksRef.current.length - 1; i >= 0; i--) {
            const crack = dogGroundCracksRef.current[i]
            crack.timer += deltaTime
            if (crack.timer >= crack.maxDuration) {
              dogGroundCracksRef.current.splice(i, 1)
            }
          }
          for (let i = dogCutsceneParticlesRef.current.length - 1; i >= 0; i--) {
            const pt = dogCutsceneParticlesRef.current[i]
            pt.timer += deltaTime
            if (pt.timer >= pt.duration) {
              dogCutsceneParticlesRef.current.splice(i, 1)
              continue
            }
            if (pt.kind === 'shard') {
              pt.x += pt.vx * deltaTime
              pt.y += pt.vy * deltaTime
              pt.vx *= Math.pow(0.28, deltaTime)
              pt.vy *= Math.pow(0.28, deltaTime)
              pt.angle += pt.spin * deltaTime
            } else if (pt.kind === 'spark') {
              if (pt.attractX !== undefined && pt.attractY !== undefined) {
                const dx = pt.attractX - pt.x
                const dy = pt.attractY - pt.y
                const dist = Math.hypot(dx, dy) || 1
                pt.vx += (dx / dist) * 780 * deltaTime
                pt.vy += (dy / dist) * 780 * deltaTime
              }
              pt.x += pt.vx * deltaTime
              pt.y += pt.vy * deltaTime
            } else if (pt.kind === 'orbit_star') {
              pt.angle += pt.angularSpeed * deltaTime
              pt.radius = Math.max(12, pt.radius - pt.radialSpeed * deltaTime)
              pt.x = pt.centerX + Math.cos(pt.angle) * pt.radius
              pt.y = pt.centerY + Math.sin(pt.angle) * pt.radius * 0.76
            } else if (pt.kind === 'flame') {
              pt.vy -= pt.riseSpeed * deltaTime
              pt.vx *= Math.pow(0.32, deltaTime)
              pt.x += (pt.vx + Math.sin(pt.timer * 14 + pt.swayPhase) * pt.swayAmp) * deltaTime
              pt.y += pt.vy * deltaTime
            } else if (pt.kind === 'ember') {
              pt.vy -= 145 * deltaTime
              pt.x += (pt.vx + Math.sin(pt.timer * 10 + pt.swayPhase) * 42) * deltaTime
              pt.y += pt.vy * deltaTime
            }
          }

          // 9. Periodic HUD State Sync & Battle Coin Wallet Sync (~10 Hz to keep React ultra-fast)
          hudSyncTimerRef.current += deltaTime
          if (hudSyncTimerRef.current >= 0.1) {
            hudSyncTimerRef.current = 0
            flushBankedCoins()
            const survivedSec = Math.floor(timeSurvivedRef.current)
            setTimeSurvived(survivedSec)
            setCoins(coinsCollectedRef.current)
            setScore(calculateScoreFormula(survivedSec, coinsCollectedRef.current))
            setXP(xpRef.current)
            setHealth(player.health)
            setEnemiesDefeated(enemiesDefeatedRef.current)
            setShieldActive(shieldReady)
            setDashCooldown(Math.max(0, dashCooldownRef.current))
            setWeaponSynergyCooldown(Math.max(0, weaponSynergyCooldownRef.current))
            setClassAbilityCooldown(Math.max(0, classAbilityCooldownRef.current))
            setRelicCooldown(Math.max(0, relicCooldownRef.current))
            setWaveTimeRemaining(
              isBreatherRef.current
                ? Math.max(0, WAVE_CONFIG.BREATHER_DURATION_SECONDS - breatherElapsedRef.current)
                : Math.max(0, WAVE_CONFIG.WAVE_DURATION_SECONDS - waveElapsedRef.current)
            )
            const twinCore = enemiesRef.current.find(
              (e) => e.twinHandBoss?.role === 'core' && e.isAlive
            )
            const liveBoss = enemiesRef.current.find(
              (e) => e.isBoss && e.isAlive && !e.isAstralScourgeIntermission && !e.twinHandBoss
            )
            const exo = exoEncounterRef.current
            if (exo && !exo.completed) {
              setActiveBossHud({
                title: exo.label,
                health: exo.enemies.reduce((sum, enemy) => sum + enemy.health, 0),
                maxHealth: exo.enemies.reduce((sum, enemy) => sum + enemy.maxHealth, 0),
                phase: exo.phase,
                totalPhases: 7,
                damageReduction: 0,
                isEnraged: [4, 6, 7].includes(exo.phase),
                isFinalBoss: false
              })
            } else if (twinCore?.twinHandBoss) {
              const tState = twinCore.twinHandBoss
              if (tState.stage === 'sealed_hands') {
                const leftH = tState.leftHandEnemy
                const rightH = tState.rightHandEnemy
                const hands = [leftH, rightH].filter((h): h is Enemy => Boolean(h))
                const aliveCount = hands.filter((h) => h.isAlive).length
                const handHp = hands.reduce((sum, h) => sum + (h.isAlive ? h.health : 0), 0)
                const handMaxHp = Math.max(1, hands.reduce((sum, h) => sum + h.maxHealth, 0))
                setActiveBossHud({
                  title:
                    aliveCount === 1
                      ? 'ARCHON MALAKOR — CHRONOS SEAL CRACKED (1 HAND LEFT)'
                      : 'ARCHON MALAKOR — CHRONOS SEAL ACTIVE (2/2 HANDS)',
                  health: handHp,
                  maxHealth: handMaxHp,
                  phase: 1,
                  totalPhases: 3,
                  damageReduction: leftH?.damageReduction ?? rightH?.damageReduction ?? 0.36,
                  isEnraged: aliveCount === 1,
                  isFinalBoss: true,
                  subBars: [
                    {
                      label: 'BASTION FIST (LEFT)',
                      health: leftH?.isAlive ? leftH.health : 0,
                      maxHealth: leftH?.maxHealth ?? 1,
                      colorClass: 'bg-gradient-to-r from-cyan-400 to-violet-500',
                      statusTag: !leftH?.isAlive
                        ? 'SHATTERED'
                        : leftH.isEnraged
                          ? `FURY · ${Math.ceil(leftH.health).toLocaleString()}`
                          : undefined
                    },
                    {
                      label: 'RIFT CLAW (RIGHT)',
                      health: rightH?.isAlive ? rightH.health : 0,
                      maxHealth: rightH?.maxHealth ?? 1,
                      colorClass: 'bg-gradient-to-r from-fuchsia-500 to-indigo-500',
                      statusTag: !rightH?.isAlive
                        ? 'SHATTERED'
                        : rightH.isEnraged
                          ? `FURY · ${Math.ceil(rightH.health).toLocaleString()}`
                          : undefined
                    }
                  ]
                })
              } else {
                setActiveBossHud({
                  title: twinCore.bossTitle,
                  health: twinCore.health,
                  maxHealth: twinCore.maxHealth,
                  phase: twinCore.bossPhase,
                  totalPhases: 3,
                  damageReduction: twinCore.damageReduction,
                  isEnraged: twinCore.isEnraged,
                  isFinalBoss: true
                })
              }
            } else if (liveBoss) {
              setActiveBossHud({
                title: liveBoss.bossTitle,
                health: liveBoss.health,
                maxHealth: liveBoss.maxHealth,
                phase: liveBoss.bossPhase,
                totalPhases: liveBoss.isAstralScourge || liveBoss.isInferoChampion
                  ? 2
                  : liveBoss.isFinalBoss || liveBoss.isWave15SpecialBoss
                    ? 3
                    : liveBoss.enableEnrage
                      ? 2
                      : 1,
                damageReduction: liveBoss.damageReduction,
                isEnraged: liveBoss.isEnraged,
                isFinalBoss: liveBoss.isFinalBoss || liveBoss.isWave15SpecialBoss
              })
            } else {
              setActiveBossHud((prev) => (prev === null ? prev : null))
            }
          }
        }

        // --- RENDER FRAME ---
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        ctx.globalAlpha = 1
        ctx.globalCompositeOperation = 'source-over'
        const currentArea = areaRef.current
        const astralScourgeBackdropActive =
          currentArea.id === 'astral_citadel' &&
          enemiesRef.current.some((enemy) => enemy.isAstralScourge && enemy.isAlive)
        let bossBackdropKind: BossBackdropKind | null = null
        for (const enemy of enemiesRef.current) {
          if (!enemy.isAlive) continue
          if (enemy.twinHandBoss) {
            bossBackdropKind = 'malakor'
            break
          }
          const mapped = BOSS_BACKDROP_BY_ID[enemy.enemyId ?? '']
          if (mapped) {
            bossBackdropKind = mapped
            break
          }
        }
        ctx.fillStyle = currentArea.floorColor
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        if (bossBackdropKind) {
          bossBackdropTimeRef.current += deltaTime
          drawBossBackdrop(
            ctx,
            canvas.width,
            canvas.height,
            bossBackdropKind,
            bossBackdropTimeRef.current
          )
        }
        if (astralScourgeBackdropActive) {
          const galaxyImage = astralGalaxyImageRef.current
          ctx.save()
          if (galaxyImage?.complete && galaxyImage.naturalWidth > 0) {
            ctx.imageSmoothingEnabled = true
            ctx.imageSmoothingQuality = 'high'
            ctx.globalAlpha = 0.96
            ctx.drawImage(galaxyImage, 0, 0, canvas.width, canvas.height)
          } else {
            const fallbackGlow = ctx.createRadialGradient(
              canvas.width * 0.48,
              canvas.height * 0.42,
              4,
              canvas.width * 0.48,
              canvas.height * 0.42,
              Math.max(canvas.width, canvas.height) * 0.8
            )
            fallbackGlow.addColorStop(0, '#171333')
            fallbackGlow.addColorStop(0.6, '#090a20')
            fallbackGlow.addColorStop(1, '#02040f')
            ctx.fillStyle = fallbackGlow
            ctx.fillRect(0, 0, canvas.width, canvas.height)
          }
          ctx.globalAlpha = 1
          ctx.fillStyle = 'rgba(12, 8, 38, 0.18)'
          ctx.fillRect(0, 0, canvas.width, canvas.height)
          const galaxyVignette = ctx.createRadialGradient(
            canvas.width / 2,
            canvas.height / 2,
            canvas.height * 0.14,
            canvas.width / 2,
            canvas.height / 2,
            Math.max(canvas.width, canvas.height) * 0.82
          )
          galaxyVignette.addColorStop(0, 'rgba(2, 4, 20, 0)')
          galaxyVignette.addColorStop(1, 'rgba(2, 3, 16, 0.5)')
          ctx.fillStyle = galaxyVignette
          ctx.fillRect(0, 0, canvas.width, canvas.height)
          ctx.restore()
        }

        const endlessHazard = endlessHazardRef.current
        if (endlessHazard) {
          const hazardScreen = camera.worldToScreen(endlessHazard.x, endlessHazard.y)
          const warningProgress = Math.min(
            1,
            endlessHazard.timer / ENDLESS_HAZARD_CONFIG.warningSeconds
          )
          ctx.save()
          if (endlessHazard.timer < ENDLESS_HAZARD_CONFIG.warningSeconds) {
            const pulse = 0.82 + Math.sin(endlessHazard.timer * 16) * 0.12
            ctx.globalAlpha = 0.42 + warningProgress * 0.45
            ctx.fillStyle = 'rgba(248, 113, 113, 0.12)'
            ctx.beginPath()
            ctx.arc(hazardScreen.x, hazardScreen.y, endlessHazard.radius * pulse, 0, Math.PI * 2)
            ctx.fill()
            ctx.strokeStyle = '#F87171'
            ctx.lineWidth = 3
            ctx.setLineDash([12, 8])
            ctx.beginPath()
            ctx.arc(hazardScreen.x, hazardScreen.y, endlessHazard.radius, 0, Math.PI * 2)
            ctx.stroke()
            ctx.setLineDash([])
            ctx.globalAlpha = 0.95
            ctx.fillStyle = '#FECACA'
            ctx.font = 'bold 13px monospace'
            ctx.textAlign = 'center'
            ctx.fillText('MOVE OUT', hazardScreen.x, hazardScreen.y - endlessHazard.radius - 10)
          } else {
            const impactProgress = Math.min(
              1,
              (endlessHazard.timer - ENDLESS_HAZARD_CONFIG.warningSeconds) /
                ENDLESS_HAZARD_CONFIG.impactSeconds
            )
            ctx.globalAlpha = 1 - impactProgress
            ctx.strokeStyle = '#FCA5A5'
            ctx.lineWidth = 7 - impactProgress * 5
            ctx.shadowColor = '#F87171'
            ctx.shadowBlur = 24
            ctx.beginPath()
            ctx.arc(
              hazardScreen.x,
              hazardScreen.y,
              endlessHazard.radius * (0.35 + impactProgress * 0.9),
              0,
              Math.PI * 2
            )
            ctx.stroke()
          }
          ctx.restore()
        }

        // Draw the Reaper's rift into the backdrop layer so it reads as a tear
        // in space behind the combatants, rather than another foreground slash.
        for (const fx of attackEffectsRef.current) {
          if (fx.kind !== 'solar_void_rift') continue
          const progress = Math.min(1, fx.timer / fx.duration)
          const fadeIn = Math.min(1, progress * 7)
          const fadeOut = Math.max(0, 1 - Math.max(0, progress - 0.72) / 0.28)
          const open = Math.sin(Math.min(1, progress * 1.7) * Math.PI * 0.5)
          const halfLength = (fx.length * (0.34 + open * 0.66)) / 2
          const halfThickness = fx.thickness * (0.2 + open * 0.8)
          const center = camera.worldToScreen(fx.x, fx.y)
          const alpha = fadeIn * fadeOut
          const edgeSteps = 22

          ctx.save()
          ctx.translate(center.x, center.y)
          ctx.rotate(fx.angle)
          ctx.globalAlpha = alpha

          const edgeOffset = (index: number, side: number) => {
            const along = index / edgeSteps
            const jagged =
              Math.sin(index * 2.31 + fx.timer * 8.5) * 0.16 +
              Math.cos(index * 1.17 - fx.timer * 5.2) * 0.1
            return side * halfThickness * Math.max(0.38, 0.78 + jagged + Math.sin(along * Math.PI) * 0.12)
          }

          ctx.beginPath()
          for (let i = 0; i <= edgeSteps; i++) {
            const x = -halfLength + (i / edgeSteps) * halfLength * 2
            const y = edgeOffset(i, -1)
            if (i === 0) ctx.moveTo(x, y)
            else ctx.lineTo(x, y)
          }
          for (let i = edgeSteps; i >= 0; i--) {
            const x = -halfLength + (i / edgeSteps) * halfLength * 2
            ctx.lineTo(x, edgeOffset(i, 1))
          }
          ctx.closePath()
          ctx.fillStyle = 'rgba(168, 85, 247, 0.16)'
          ctx.fill()
          ctx.fillStyle = 'rgba(2, 3, 15, 0.94)'
          ctx.fill()

          const coreGlow = ctx.createLinearGradient(0, -halfThickness, 0, halfThickness)
          coreGlow.addColorStop(0, 'rgba(192, 38, 211, 0.08)')
          coreGlow.addColorStop(0.28, 'rgba(124, 58, 237, 0.74)')
          coreGlow.addColorStop(0.5, 'rgba(4, 5, 18, 0.98)')
          coreGlow.addColorStop(0.72, 'rgba(249, 115, 22, 0.68)')
          coreGlow.addColorStop(1, 'rgba(251, 146, 60, 0.06)')
          ctx.fillStyle = coreGlow
          ctx.fill()

          for (const side of [-1, 1]) {
            ctx.beginPath()
            for (let i = 0; i <= edgeSteps; i++) {
              const x = -halfLength + (i / edgeSteps) * halfLength * 2
              const y = edgeOffset(i, side)
              if (i === 0) ctx.moveTo(x, y)
              else ctx.lineTo(x, y)
            }
            ctx.lineCap = 'round'
            ctx.lineJoin = 'round'
            ctx.strokeStyle = side < 0 ? 'rgba(192, 132, 252, 0.32)' : 'rgba(251, 146, 60, 0.34)'
            ctx.lineWidth = 11 + open * 3
            ctx.stroke()
            ctx.strokeStyle = side < 0 ? '#C084FC' : '#FDBA55'
            ctx.lineWidth = 5 + open * 2
            ctx.stroke()
          }

          // Hot filaments and drifting embers make the opening feel energetic.
          ctx.globalCompositeOperation = 'lighter'
          for (let i = 0; i < 3; i++) {
            ctx.beginPath()
            for (let step = 0; step <= 28; step++) {
              const along = -halfLength + (step / 28) * halfLength * 2
              const wave = Math.sin(step * 0.74 + fx.timer * (13 + i * 2) + i * 2.4)
              const y = wave * halfThickness * (0.08 + i * 0.025)
              if (step === 0) ctx.moveTo(along, y)
              else ctx.lineTo(along, y)
            }
            ctx.strokeStyle = i === 1 ? '#FEF3C7' : i === 0 ? '#E879F9' : '#FB923C'
            ctx.lineWidth = i === 1 ? 1.6 : 2.4
            ctx.stroke()
          }

          for (let i = 0; i < 26; i++) {
            const seed = i * 2.39996
            const along = Math.sin(seed * 1.7) * halfLength * 0.92
            const drift = (fx.timer * (70 + (i % 4) * 13) + i * 19) % (halfThickness * 1.65 + 24)
            const side = i % 2 === 0 ? -1 : 1
            const py = side * (halfThickness * 0.24 + drift)
            const px = along + Math.sin(seed + fx.timer * 8) * 10
            const sparkSize = i % 5 === 0 ? 2.8 : 1.5
            ctx.strokeStyle = i % 3 === 0 ? '#FEF08A' : i % 2 === 0 ? '#F0ABFC' : '#FDBA74'
            ctx.lineWidth = sparkSize
            ctx.beginPath()
            ctx.moveTo(px - 5 - drift * 0.12, py - side * 3)
            ctx.lineTo(px + 2, py + side * 2)
            ctx.stroke()
            ctx.fillStyle = '#FFF7ED'
            ctx.beginPath()
            ctx.arc(px + 2, py + side * 2, sparkSize * 0.72, 0, Math.PI * 2)
            ctx.fill()
          }

          // A compact dark event horizon anchors the rift's singularity motif.
          const coreRadius = 16 + open * 13
          const horizon = ctx.createRadialGradient(0, 0, 1, 0, 0, coreRadius * 1.7)
          horizon.addColorStop(0, 'rgba(0, 0, 8, 1)')
          horizon.addColorStop(0.52, 'rgba(5, 4, 22, 0.98)')
          horizon.addColorStop(0.78, 'rgba(168, 85, 247, 0.8)')
          horizon.addColorStop(1, 'rgba(249, 115, 22, 0)')
          ctx.fillStyle = horizon
          ctx.beginPath()
          ctx.arc(0, 0, coreRadius * 1.7, 0, Math.PI * 2)
          ctx.fill()
          ctx.strokeStyle = '#FDE68A'
          ctx.lineWidth = 1.6
          ctx.beginPath()
          ctx.ellipse(0, 0, coreRadius * 1.55, coreRadius * 0.62, fx.timer * 2.8, 0, Math.PI * 2)
          ctx.stroke()
          ctx.restore()
        }

        const activeShake = dogCutsceneRef.current?.active
          ? computeBossCutsceneShake({
              elapsed: dogCutsceneRef.current.elapsed,
              duration: dogCutsceneRef.current.duration,
              sampleTime: dogCutsceneRef.current.wallElapsed,
              line2Time: dogCutsceneRef.current.line2Delay
            })
          : dogPostDropRef.current
            ? computeBossCutsceneShake({
                elapsed: dogPostDropRef.current.duration + dogPostDropRef.current.elapsed,
                duration: dogPostDropRef.current.duration,
                sampleTime: timeSurvivedRef.current,
                line2Time: dogPostDropRef.current.line2Delay
              })
            : { offsetX: 0, offsetY: 0, intensity: 0, flashAlpha: 0 }

        const twinShakeState = twinImpactShakeRef.current
        const twinShakeElapsed = (performance.now() - twinShakeState.startedAt) / 1000
        const twinShakeDecay =
          twinShakeState.intensity > 0 && twinShakeElapsed < 0.38
            ? 1 - twinShakeElapsed / 0.38
            : 0
        const twinShakeOffsetX =
          Math.sin(twinShakeElapsed * 95) * twinShakeState.intensity * twinShakeDecay
        const twinShakeOffsetY =
          Math.cos(twinShakeElapsed * 87) * twinShakeState.intensity * twinShakeDecay

        const hasWorldTransform =
          cutsceneZoom > 1.001 ||
          Math.abs(activeShake.offsetX) > 0.05 ||
          Math.abs(activeShake.offsetY) > 0.05 ||
          Math.abs(twinShakeOffsetX) > 0.05 ||
          Math.abs(twinShakeOffsetY) > 0.05

        if (hasWorldTransform) {
          ctx.save()
          ctx.translate(
            activeShake.offsetX + twinShakeOffsetX,
            activeShake.offsetY + twinShakeOffsetY
          )
          if (cutsceneZoom > 1.001) {
            ctx.translate(canvas.width / 2, canvas.height / 2)
            ctx.scale(cutsceneZoom, cutsceneZoom)
            ctx.translate(-canvas.width / 2, -canvas.height / 2)
          }
        }

        // Tactical Grid
        const gridSize = 64
        const gridPad = hasWorldTransform ? gridSize * 2 : 0
        const startX = -(camera.x % gridSize)
        const startY = -(camera.y % gridSize)
        ctx.strokeStyle = currentArea.gridColor
        ctx.lineWidth = 1
        ctx.beginPath()
        for (let x = startX - gridPad; x < canvas.width + gridPad; x += gridSize) {
          ctx.moveTo(x, -gridPad)
          ctx.lineTo(x, canvas.height + gridPad)
        }
        for (let y = startY - gridPad; y < canvas.height + gridPad; y += gridSize) {
          ctx.moveTo(-gridPad, y)
          ctx.lineTo(canvas.width + gridPad, y)
        }
        ctx.stroke()

        // Area 2 Emerald Crystal Floor Nodes for distinctive landmark visuals
        if (currentArea.id === 'astral_citadel') {
          ctx.fillStyle = 'rgba(250, 204, 21, 0.14)'
          for (let x = startX; x < canvas.width; x += gridSize * 2) {
            for (let y = startY; y < canvas.height; y += gridSize * 2) {
              ctx.beginPath()
              ctx.moveTo(x, y - 4)
              ctx.lineTo(x + 4, y)
              ctx.lineTo(x, y + 4)
              ctx.lineTo(x - 4, y)
              ctx.closePath()
              ctx.fill()
            }
          }
        } else if (currentArea.id === 'chronos_singularity') {
          ctx.save()
          for (let x = startX; x < canvas.width; x += gridSize * 2) {
            for (let y = startY; y < canvas.height; y += gridSize * 2) {
              ctx.strokeStyle = 'rgba(139, 92, 246, 0.18)'
              ctx.lineWidth = 1.2
              ctx.beginPath()
              ctx.arc(x, y, 7, 0, Math.PI * 2)
              ctx.stroke()
              ctx.fillStyle = 'rgba(103, 232, 249, 0.22)'
              ctx.beginPath()
              ctx.arc(x, y, 2.2, 0, Math.PI * 2)
              ctx.fill()
            }
          }
          ctx.restore()
        }

        // Arena ground fracture fault lines scarred by the Devourer of Gods' cosmic rift
        for (const crack of dogGroundCracksRef.current) {
          const remain = Math.max(0, crack.maxDuration - crack.timer)
          const crackAlpha =
            crack.timer < 0.18
              ? crack.timer / 0.18
              : remain < 0.75
                ? Math.max(0, remain / 0.75)
                : 0.92
          ctx.save()
          ctx.lineCap = 'round'
          ctx.globalAlpha = crackAlpha * 0.42
          ctx.strokeStyle = crack.color
          for (const seg of crack.segments) {
            const p1 = camera.worldToScreen(seg.x1, seg.y1)
            const p2 = camera.worldToScreen(seg.x2, seg.y2)
            ctx.lineWidth = seg.width * 2.4
            ctx.beginPath()
            ctx.moveTo(p1.x, p1.y)
            ctx.lineTo(p2.x, p2.y)
            ctx.stroke()
          }
          ctx.globalAlpha = crackAlpha * 0.9
          ctx.strokeStyle = '#F8FAFC'
          for (const seg of crack.segments) {
            const p1 = camera.worldToScreen(seg.x1, seg.y1)
            const p2 = camera.worldToScreen(seg.x2, seg.y2)
            ctx.lineWidth = Math.max(0.8, seg.width * 0.55)
            ctx.beginPath()
            ctx.moveTo(p1.x, p1.y)
            ctx.lineTo(p2.x, p2.y)
            ctx.stroke()
          }
          ctx.restore()
        }

        // Arena Boundary
        const topLeft = camera.worldToScreen(0, 0)
        ctx.strokeStyle = currentArea.borderColor
        ctx.lineWidth = 3
        ctx.strokeRect(topLeft.x, topLeft.y, ARENA_SIZE, ARENA_SIZE)

        // Locked Wave 15 Final Boss Arena Containment Border
        if (bossArenaRef.current) {
          const ba = bossArenaRef.current
          const baTopLeft = camera.worldToScreen(ba.left, ba.top)
          ctx.save()
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)'
          ctx.lineWidth = 4
          ctx.strokeRect(baTopLeft.x + 2, baTopLeft.y + 2, ba.width - 4, ba.height - 4)
          ctx.restore()
        }

        // Cryo Aura Ring (crystalline frost rune ring + orbiting ice glints)
        const activeCryoLv = upgradeLevelsRef.current['upg_08'] || 0
        if (activeCryoLv > 0) {
          const pc = camera.worldToScreen(player.getCenter().x, player.getCenter().y)
          const r = 105 + activeCryoLv * 28
          const rot = timeSurvivedRef.current * 0.85
          ctx.save()
          ctx.fillStyle =
            activeCryoLv >= MAX_WEAPON_UPGRADE_LEVEL
              ? 'rgba(56, 189, 248, 0.08)'
              : 'rgba(34, 211, 238, 0.05)'
          ctx.beginPath()
          ctx.arc(pc.x, pc.y, r, 0, Math.PI * 2)
          ctx.fill()

          ctx.strokeStyle =
            activeCryoLv >= MAX_WEAPON_UPGRADE_LEVEL
              ? 'rgba(125, 211, 252, 0.6)'
              : 'rgba(0, 240, 255, 0.35)'
          ctx.lineWidth = activeCryoLv >= MAX_WEAPON_UPGRADE_LEVEL ? 3 : 2
          ctx.setLineDash([14, 8])
          ctx.lineDashOffset = -rot * 36
          ctx.beginPath()
          ctx.arc(pc.x, pc.y, r, 0, Math.PI * 2)
          ctx.stroke()
          ctx.setLineDash([])

          const crystalCount = 4 + activeCryoLv * 2
          for (let c = 0; c < crystalCount; c++) {
            const ca = rot + (c / crystalCount) * Math.PI * 2
            const cx = pc.x + Math.cos(ca) * r
            const cy = pc.y + Math.sin(ca) * r
            ctx.fillStyle = c % 2 === 0 ? '#E0F2FE' : '#38BDF8'
            ctx.beginPath()
            ctx.moveTo(cx, cy - 5)
            ctx.lineTo(cx + 4, cy)
            ctx.lineTo(cx, cy + 5)
            ctx.lineTo(cx - 4, cy)
            ctx.closePath()
            ctx.fill()
          }
          ctx.restore()
        }

        // Active Shield / Max-Level Deflect Aura Ring
        const readyShieldUpg = activeUpgradesRef.current.find(
          (u) => isShieldUpgradeId(u.id) && (upgradeCooldownsRef.current[u.id] || 0) <= 0
        )
        if (readyShieldUpg) {
          const pc = camera.worldToScreen(player.getCenter().x, player.getCenter().y)
          const shieldLv = upgradeLevelsRef.current[readyShieldUpg.id] || 1
          const isMaxShield = shieldLv >= MAX_WEAPON_UPGRADE_LEVEL
          const pulse = 0.72 + 0.28 * Math.sin(timeSurvivedRef.current * 5.5)
          const r = (player.width * 0.85 + (isMaxShield ? 8 : 4)) * camera.zoom
          ctx.save()
          ctx.strokeStyle = isMaxShield
            ? `rgba(250, 204, 21, ${0.78 * pulse})`
            : `rgba(56, 189, 248, ${0.62 * pulse})`
          ctx.lineWidth = (isMaxShield ? 3 : 2) * camera.zoom
          ctx.setLineDash(isMaxShield ? [10, 5] : [7, 7])
          ctx.lineDashOffset = -timeSurvivedRef.current * 28
          ctx.beginPath()
          ctx.arc(pc.x, pc.y, r, 0, Math.PI * 2)
          ctx.stroke()
          ctx.setLineDash([])
          ctx.restore()
        }

        // Void Singularity Vortices (swirling accretion spiral arms + event horizon)
        for (const vortex of voidVorticesRef.current) {
          const vp = camera.worldToScreen(vortex.x, vortex.y)
          const progress = Math.min(1, vortex.timer / vortex.duration)
          const outerR = Math.max(12, vortex.radius)
          const coreR = Math.max(8, outerR * (0.28 + 0.14 * Math.sin(progress * Math.PI * 8)))
          const swirl = vortex.timer * 4.5
          ctx.save()
          const grad = ctx.createRadialGradient(vp.x, vp.y, coreR * 0.4, vp.x, vp.y, outerR)
          if (vortex.radiant) {
            grad.addColorStop(0, 'rgba(255, 255, 255, 0.5)')
            grad.addColorStop(0.45, vortex.isLv5 ? 'rgba(253, 224, 71, 0.4)' : 'rgba(103, 232, 249, 0.32)')
            grad.addColorStop(1, 'rgba(232, 121, 249, 0)')
          } else {
            grad.addColorStop(0, 'rgba(15, 23, 42, 0.72)')
            grad.addColorStop(0.5, vortex.isLv5 ? 'rgba(192, 132, 252, 0.34)' : 'rgba(147, 51, 234, 0.25)')
            grad.addColorStop(1, 'rgba(88, 28, 135, 0)')
          }
          ctx.fillStyle = grad
          ctx.beginPath()
          ctx.arc(vp.x, vp.y, outerR, 0, Math.PI * 2)
          ctx.fill()

          // Swirling gravity spiral arms
          const arms = vortex.isLv5 ? 4 : 3
          for (let a = 0; a < arms; a++) {
            const baseA = swirl + (a / arms) * Math.PI * 2
            ctx.strokeStyle =
              vortex.radiant
                ? a % 2 === 0
                  ? '#FDE047'
                  : '#67E8F9'
                : a % 2 === 0
                  ? vortex.isLv5
                    ? '#FFD700'
                    : '#E879F9'
                  : '#A855F7'
            ctx.lineWidth = 2.4
            ctx.beginPath()
            ctx.arc(vp.x, vp.y, outerR * 0.72, baseA, baseA + 1.15)
            ctx.stroke()
            ctx.beginPath()
            ctx.arc(vp.x, vp.y, outerR * 0.44, -baseA, -baseA + 1.05)
            ctx.stroke()
          }

          // Event horizon core
          ctx.strokeStyle = vortex.radiant ? '#FEF9C3' : vortex.isLv5 ? '#FDE047' : '#F0ABFC'
          ctx.lineWidth = 2.5
          ctx.beginPath()
          ctx.arc(vp.x, vp.y, coreR, 0, Math.PI * 2)
          ctx.stroke()
          if (vortex.radiant) {
            ctx.fillStyle = 'rgba(253, 224, 71, 0.55)'
            ctx.beginPath()
            ctx.arc(vp.x, vp.y, Math.max(4, coreR * 0.65), 0, Math.PI * 2)
            ctx.fill()
            ctx.fillStyle = '#FFFFFF'
            ctx.beginPath()
            ctx.arc(vp.x, vp.y, Math.max(2, coreR * 0.3), 0, Math.PI * 2)
            ctx.fill()
          } else {
            ctx.fillStyle = '#05070E'
            ctx.beginPath()
            ctx.arc(vp.x, vp.y, Math.max(4, coreR * 0.65), 0, Math.PI * 2)
            ctx.fill()
          }
          ctx.restore()
        }

        // Scorching Magma Fire Areas (Inferno Fireball & Solar Flare Flail fire pools)
        for (const zone of burnZonesRef.current) {
          const zp = camera.worldToScreen(zone.x, zone.y)
          const remaining = Math.max(0, zone.duration - zone.timer)
          const fade = Math.min(1, remaining / 0.45)
          const pulse = 1 + Math.sin(zone.timer * 14) * 0.045
          const r = Math.max(14, zone.radius * pulse)

          ctx.save()
          ctx.globalAlpha = fade
          const magmaGrad = ctx.createRadialGradient(zp.x, zp.y, r * 0.12, zp.x, zp.y, r)
          magmaGrad.addColorStop(0, zone.isLv5 ? 'rgba(250, 204, 21, 0.48)' : 'rgba(251, 146, 60, 0.42)')
          magmaGrad.addColorStop(0.65, 'rgba(234, 88, 12, 0.32)')
          magmaGrad.addColorStop(1, 'rgba(153, 27, 27, 0.08)')
          ctx.fillStyle = magmaGrad
          ctx.beginPath()
          ctx.arc(zp.x, zp.y, r, 0, Math.PI * 2)
          ctx.fill()

          // Glowing magma outer ring & inner ring
          ctx.strokeStyle = zone.isLv5 ? '#FDE047' : '#FB923C'
          ctx.lineWidth = 2.4
          ctx.beginPath()
          ctx.arc(zp.x, zp.y, r, 0, Math.PI * 2)
          ctx.stroke()
          ctx.strokeStyle = 'rgba(254, 240, 138, 0.55)'
          ctx.lineWidth = 1.2
          ctx.beginPath()
          ctx.arc(zp.x, zp.y, r * 0.66, 0, Math.PI * 2)
          ctx.stroke()

          // Orbiting magma embers & multi-layered flame tongues
          const flameCount = zone.isLv5 ? 9 : 6
          for (let f = 0; f < flameCount; f++) {
            const ang = (f / flameCount) * Math.PI * 2 + zone.timer * 1.75
            const dist = r * (0.34 + ((f % 2) * 0.28))
            const fx = zp.x + Math.cos(ang) * dist
            const fy = zp.y + Math.sin(ang) * dist
            const flameH = 9 + Math.sin(zone.timer * 24 + f * 3) * 3.5
            ctx.fillStyle = f % 2 === 0 ? '#F97316' : '#FDE047'
            ctx.beginPath()
            ctx.moveTo(fx - 4.5, fy + 2.5)
            ctx.lineTo(fx, fy - flameH)
            ctx.lineTo(fx + 4.5, fy + 2.5)
            ctx.closePath()
            ctx.fill()

            ctx.fillStyle = '#FEF9C3'
            ctx.beginPath()
            ctx.arc(fx, fy - flameH * 0.25, 1.8, 0, Math.PI * 2)
            ctx.fill()
          }
          ctx.restore()
        }

        // Class Ability Zones (Mage Arcane Cataclysm & Melee Bladestorm)
        const activeAbilityZone = classAbilityZoneRef.current
        if (activeAbilityZone) {
          const azp = camera.worldToScreen(activeAbilityZone.x, activeAbilityZone.y)
          const azRemaining = Math.max(0, activeAbilityZone.duration - activeAbilityZone.timer)
          const azFade = Math.min(1, azRemaining / 0.4)
          const azPulse = 1 + Math.sin(activeAbilityZone.timer * 10) * 0.05
          const azR = Math.max(16, activeAbilityZone.radius * azPulse)

          ctx.save()
          ctx.globalAlpha = azFade
          const azGrad = ctx.createRadialGradient(azp.x, azp.y, azR * 0.1, azp.x, azp.y, azR)
          azGrad.addColorStop(0, 'rgba(244, 63, 94, 0.45)')
          azGrad.addColorStop(0.6, 'rgba(253, 224, 71, 0.24)')
          azGrad.addColorStop(1, 'rgba(15, 23, 42, 0.02)')
          ctx.fillStyle = azGrad
          ctx.beginPath()
          ctx.arc(azp.x, azp.y, azR, 0, Math.PI * 2)
          ctx.fill()

          ctx.strokeStyle = activeAbilityZone.color
          ctx.lineWidth = 2.6
          ctx.beginPath()
          ctx.arc(azp.x, azp.y, azR, 0, Math.PI * 2)
          ctx.stroke()

          {
            const bladeCount = 7
            for (let bl = 0; bl < bladeCount; bl++) {
              const blAng = (bl / bladeCount) * Math.PI * 2 + activeAbilityZone.timer * 4.2
              const blDist = azR * (0.55 + (bl % 3) * 0.15)
              const bx = azp.x + Math.cos(blAng) * blDist
              const by = azp.y + Math.sin(blAng) * blDist
              ctx.save()
              ctx.translate(bx, by)
              ctx.rotate(blAng + Math.PI / 2)
              ctx.fillStyle = bl % 2 === 0 ? '#FDE047' : '#FDA4AF'
              ctx.beginPath()
              ctx.moveTo(0, -14)
              ctx.lineTo(4.5, 4)
              ctx.lineTo(0, 9)
              ctx.lineTo(-4.5, 4)
              ctx.closePath()
              ctx.fill()
              ctx.strokeStyle = 'rgba(254, 243, 199, 0.75)'
              ctx.lineWidth = 1.2
              ctx.stroke()
              ctx.restore()
            }
            ctx.strokeStyle = 'rgba(253, 224, 71, 0.5)'
            ctx.lineWidth = 1.2
            ctx.beginPath()
            ctx.arc(azp.x, azp.y, azR * 0.62, 0, Math.PI * 2)
            ctx.stroke()
          }
          ctx.restore()
        }

        // Boss & Mini-Boss Floor Telegraph Indicators (rendered under characters so dodging stays clear)
        for (const enemy of enemiesRef.current) {
          if (enemy.aoeProjectiles.length > 0) {
            enemy.drawAoeIndicators(ctx, camera)
          }
          if (enemy.isBoss && enemy.telegraphs.length > 0) {
            enemy.drawTelegraphs(ctx, camera)
          }
        }

        // Coins
        for (const coin of coinsRef.current) {
          coin.draw(ctx, camera)
        }

        // Explosions (radial energy blast, white-hot flash core, double shock rings & spark needles)
        for (const fx of explosionsRef.current) {
          const sp = camera.worldToScreen(fx.x, fx.y)
          const progress = Math.min(1, fx.timer / fx.duration)
          const outerR = Math.max(3, fx.radius * (0.35 + progress * 0.65))
          ctx.save()
          ctx.globalAlpha = Math.max(0, 1 - progress)

          const blastGrad = ctx.createRadialGradient(sp.x, sp.y, outerR * 0.1, sp.x, sp.y, outerR)
          blastGrad.addColorStop(0, 'rgba(255, 255, 255, 0.72)')
          blastGrad.addColorStop(0.45, fx.color)
          blastGrad.addColorStop(1, 'rgba(0, 0, 0, 0)')
          ctx.fillStyle = blastGrad
          ctx.beginPath()
          ctx.arc(sp.x, sp.y, outerR, 0, Math.PI * 2)
          ctx.fill()

          ctx.strokeStyle = fx.color
          ctx.lineWidth = 3 * (1 - progress * 0.45)
          ctx.beginPath()
          ctx.arc(sp.x, sp.y, outerR, 0, Math.PI * 2)
          ctx.stroke()

          ctx.strokeStyle = '#FFFFFF'
          ctx.lineWidth = 1.6
          ctx.beginPath()
          ctx.arc(sp.x, sp.y, Math.max(1, outerR * 0.68), 0, Math.PI * 2)
          ctx.stroke()

          const sparkCount = 8
          for (let k = 0; k < sparkCount; k++) {
            const sa = (k / sparkCount) * Math.PI * 2 + fx.x * 0.05
            const r1 = outerR * 0.55
            const r2 = outerR * (0.95 + progress * 0.25)
            ctx.strokeStyle = k % 2 === 0 ? '#FFFFFF' : '#FDE047'
            ctx.lineWidth = 1.8
            ctx.beginPath()
            ctx.moveTo(sp.x + Math.cos(sa) * r1, sp.y + Math.sin(sa) * r1)
            ctx.lineTo(sp.x + Math.cos(sa) * r2, sp.y + Math.sin(sa) * r2)
            ctx.stroke()
          }
          ctx.restore()
        }

        // Reworked Weapon Attack Effects (Lightning, Crescent Slash, Muramasa Bloodmoon, Sky Beam, Siphon, Heal Wave)
        for (const fx of attackEffectsRef.current) {
          if (fx.kind === 'solar_void_rift') continue
          const progress = Math.min(1, fx.timer / fx.duration)
          const alpha = Math.max(0, 1 - progress)
          ctx.save()
          ctx.globalAlpha = alpha

          if (fx.kind === 'synergy_burst') {
            const sp = camera.worldToScreen(fx.x, fx.y)
            const ease = 1 - Math.pow(1 - progress, 2)
            const radius = 26 + ease * 210
            ctx.globalCompositeOperation = 'lighter'
            for (let ring = 0; ring < 3; ring++) {
              const strokeCol = ring === 1 ? fx.secondaryColor : fx.color
              const baseLW = ring === 1 ? 2.4 : 4 - ring * 0.7
              const arcR = radius * (0.58 + ring * 0.22)
              const arcStart = fx.timer * (ring % 2 === 0 ? 1 : -1) + ring * 1.1
              const arcEnd = arcStart + Math.PI * 1.48
              ctx.beginPath()
              ctx.arc(sp.x, sp.y, arcR, arcStart, arcEnd)
              ctx.strokeStyle = strokeCol
              ctx.globalAlpha = alpha * 0.28
              ctx.lineWidth = baseLW + 5
              ctx.stroke()
              ctx.globalAlpha = alpha
              ctx.lineWidth = baseLW
              ctx.stroke()
            }
            ctx.beginPath()
            for (let ray = 0; ray < 12; ray++) {
              const angle = (ray / 12) * Math.PI * 2 + fx.timer * 1.4
              const inner = radius * 0.3
              const outer = radius * (0.78 + (ray % 3) * 0.07)
              ctx.moveTo(sp.x + Math.cos(angle) * inner, sp.y + Math.sin(angle) * inner)
              ctx.lineTo(sp.x + Math.cos(angle) * outer, sp.y + Math.sin(angle) * outer)
            }
            ctx.strokeStyle = fx.secondaryColor
            ctx.lineWidth = 1.8
            ctx.stroke()

            ctx.fillStyle = fx.color
            ctx.globalAlpha = alpha * 0.42
            ctx.beginPath()
            ctx.arc(sp.x, sp.y, 32, 0, Math.PI * 2)
            ctx.fill()
            ctx.fillStyle = '#FFFFFF'
            ctx.globalAlpha = alpha * 0.85
            ctx.beginPath()
            ctx.arc(sp.x, sp.y, 12, 0, Math.PI * 2)
            ctx.fill()
          } else if (fx.kind === 'astral_spike_wave') {
            const launchStart = fx.launchStart
            const auraFill = fx.isTempest
              ? 'rgba(167, 139, 250, 0.36)'
              : 'rgba(52, 211, 153, 0.36)'
            const bodyFill = fx.isTempest ? '#5B21B6' : '#0F766E'
            const edgeStroke = fx.isTempest ? '#FDE047' : '#A7F3D0'
            const fissureStroke = fx.isTempest ? '#C4B5FD' : '#6EE7B7'
            const shockStroke = fx.isTempest ? 'rgba(253, 224, 71, 0.65)' : 'rgba(110, 231, 183, 0.65)'

            ctx.save()
            ctx.globalCompositeOperation = 'lighter'

            for (let wave = 0; wave < fx.waveCount; wave++) {
              const waveTimer = fx.timer - wave * fx.waveDelay
              if (waveTimer < 0) continue

              const waveAngle = fx.waveAngles[wave]
              const start = camera.worldToScreen(fx.waveOriginsX[wave], fx.waveOriginsY[wave])
              const pathLength = fx.spikeCount * fx.spacing

              // Skip entire wave if completely outside screen bounds
              const minX = Math.min(start.x, start.x + fx.waveCos[wave] * pathLength) - 80
              const maxX = Math.max(start.x, start.x + fx.waveCos[wave] * pathLength) + 80
              const minY = Math.min(start.y, start.y + fx.waveSin[wave] * pathLength) - 80
              const maxY = Math.max(start.y, start.y + fx.waveSin[wave] * pathLength) + 80
              if (maxX < 0 || minX > canvas.width || maxY < 0 || minY > canvas.height) {
                continue
              }

              // Transform ONCE per wave; every spike lies at local (distance, 0)
              ctx.save()
              ctx.translate(start.x, start.y)
              ctx.rotate(waveAngle)

              // Ground fissure warning rail
              if (waveTimer < launchStart + 0.12) {
                ctx.strokeStyle = fissureStroke
                ctx.lineWidth = fx.isTempest ? 2.6 : 2
                ctx.setLineDash([9, 9])
                ctx.globalAlpha = Math.max(0, 0.62 * (1 - waveTimer / (launchStart + 0.12))) * alpha
                ctx.beginPath()
                ctx.moveTo(0, 0)
                ctx.lineTo(pathLength, 0)
                ctx.stroke()
                ctx.setLineDash([])
              }

              // Collect active spike metrics once and draw in 4 batched paths (zero shadowBlur!)
              const activeSpikes: Array<{ dist: number; size: number; fade: number; shock: number }> = []
              for (let spike = 0; spike < fx.spikeCount; spike++) {
                const elapsed = waveTimer - launchStart - spike * fx.interval
                if (elapsed < 0 || elapsed > 0.78) continue
                const rise = elapsed < 0.14 ? elapsed / 0.14 : 1
                const fade = elapsed > 0.56 ? Math.max(0, (0.78 - elapsed) / 0.22) : 1
                const size = ((fx.isTempest ? 17 : 15) + rise * (fx.isTempest ? 14 : 12))
                const shock = elapsed < 0.2 ? 1 - elapsed / 0.2 : 0
                activeSpikes.push({
                  dist: (spike + 1) * fx.spacing,
                  size,
                  fade,
                  shock
                })
              }

              if (activeSpikes.length > 0) {
                // Pass 1: Batched outer energy glow polygons
                ctx.fillStyle = auraFill
                ctx.globalAlpha = alpha * 0.72
                ctx.beginPath()
                for (let s = 0; s < activeSpikes.length; s++) {
                  const { dist, size, fade } = activeSpikes[s]
                  const sc = size * (0.75 + fade * 0.25)
                  ctx.moveTo(dist + sc * 1.62, 0)
                  ctx.lineTo(dist - sc * 0.54, -sc * 0.98)
                  ctx.lineTo(dist - sc * 0.22, 0)
                  ctx.lineTo(dist - sc * 0.54, sc * 0.98)
                  ctx.closePath()
                }
                ctx.fill()

                // Pass 2: Batched impact diamond shockwaves on freshly erupted spikes
                ctx.strokeStyle = shockStroke
                ctx.lineWidth = 2
                ctx.globalAlpha = alpha * 0.78
                ctx.beginPath()
                let hasShock = false
                for (let s = 0; s < activeSpikes.length; s++) {
                  const { dist, size, shock } = activeSpikes[s]
                  if (shock <= 0) continue
                  hasShock = true
                  const r = size * (0.95 + (1 - shock) * 1.15)
                  ctx.moveTo(dist + r, 0)
                  ctx.lineTo(dist, -r * 0.75)
                  ctx.lineTo(dist - r, 0)
                  ctx.lineTo(dist, r * 0.75)
                  ctx.closePath()
                }
                if (hasShock) ctx.stroke()

                // Pass 3: Batched solid star-metal crystal spikes + luminous rims
                ctx.fillStyle = bodyFill
                ctx.strokeStyle = edgeStroke
                ctx.lineWidth = 2
                ctx.globalAlpha = alpha
                ctx.beginPath()
                for (let s = 0; s < activeSpikes.length; s++) {
                  const { dist, size, fade } = activeSpikes[s]
                  const sc = size * (0.65 + fade * 0.35)
                  ctx.moveTo(dist + sc * 1.2, 0)
                  ctx.lineTo(dist - sc * 0.66, -sc * 0.64)
                  ctx.lineTo(dist - sc * 0.3, 0)
                  ctx.lineTo(dist - sc * 0.66, sc * 0.64)
                  ctx.closePath()
                }
                ctx.fill()
                ctx.stroke()

                // Pass 4: Batched white-hot razor center spines
                ctx.strokeStyle = '#FFFFFF'
                ctx.lineWidth = 1.6
                ctx.beginPath()
                for (let s = 0; s < activeSpikes.length; s++) {
                  const { dist, size, fade } = activeSpikes[s]
                  const sc = size * (0.65 + fade * 0.35)
                  ctx.moveTo(dist + sc * 0.96, 0)
                  ctx.lineTo(dist - sc * 0.42, 0)
                }
                ctx.stroke()
              }
              ctx.restore()
            }
            ctx.restore()
          } else if (fx.kind === 'lightning' && fx.points.length > 1) {
            const screenPts = fx.points.map((pt) => camera.worldToScreen(pt.x, pt.y))
            const drawJagged = (lineW: number, strokeColor: string, branch = false) => {
              ctx.strokeStyle = strokeColor
              ctx.lineWidth = lineW
              ctx.lineCap = 'round'
              ctx.lineJoin = 'round'
              ctx.beginPath()
              ctx.moveTo(screenPts[0].x, screenPts[0].y)
              for (let i = 1; i < screenPts.length; i++) {
                const a = screenPts[i - 1]
                const b = screenPts[i]
                const steps = 5
                for (let s = 1; s < steps; s++) {
                  const t = s / steps
                  const jitter = Math.sin(i * 19 + s * 37 + fx.timer * 105) * (branch ? 18 : 13)
                  const dx = b.x - a.x
                  const dy = b.y - a.y
                  const len = Math.hypot(dx, dy) || 1
                  const px = a.x + dx * t + (-dy / len) * jitter
                  const py = a.y + dy * t + (dx / len) * jitter
                  ctx.lineTo(px, py)
                }
                ctx.lineTo(b.x, b.y)
              }
              ctx.stroke()
            }
            drawJagged(9, fx.color, true)
            drawJagged(5, fx.color)
            drawJagged(2.2, '#FFFFFF')
            for (let i = 1; i < screenPts.length; i++) {
              const p = screenPts[i]
              ctx.fillStyle = fx.color
              ctx.beginPath()
              ctx.arc(p.x, p.y, 7.5, 0, Math.PI * 2)
              ctx.fill()
              ctx.fillStyle = '#FFFFFF'
              ctx.beginPath()
              ctx.arc(p.x, p.y, 3.8, 0, Math.PI * 2)
              ctx.fill()
            }
          } else if (fx.kind === 'slash') {
            const sp = camera.worldToScreen(fx.x, fx.y)
            const sweepStart = fx.angle - 1.48 + progress * 0.42
            const sweepEnd = fx.angle + 1.48 + progress * 0.42
            const rOuter = Math.max(14, fx.radius * (0.76 + progress * 0.28))
            const rMid = rOuter * 0.82
            const rInner = Math.max(7, rOuter * 0.62)

            // Outer glow crescent wave
            ctx.fillStyle = fx.color
            ctx.beginPath()
            ctx.arc(sp.x, sp.y, rOuter, sweepStart, sweepEnd)
            ctx.arc(sp.x, sp.y, rInner, sweepEnd, sweepStart, true)
            ctx.closePath()
            ctx.fill()

            // Optional secondary eclipse band (Solar Void Reaper)
            if (fx.secondaryColor) {
              ctx.fillStyle = fx.secondaryColor
              ctx.beginPath()
              ctx.arc(sp.x, sp.y, rMid * 0.96, sweepStart - 0.16, sweepEnd + 0.16)
              ctx.arc(sp.x, sp.y, rInner * 0.84, sweepEnd + 0.16, sweepStart - 0.16, true)
              ctx.closePath()
              ctx.fill()
            }

            // Inner echo ribbon
            ctx.strokeStyle = fx.secondaryColor || fx.color
            ctx.lineWidth = fx.secondaryColor ? 3.2 : 2.4
            ctx.beginPath()
            ctx.arc(sp.x, sp.y, rMid * 0.9, sweepStart - 0.14, sweepEnd + 0.1)
            ctx.stroke()

            // Razor white cutting edge + slice glints
            ctx.strokeStyle = fx.secondaryColor ? '#FEF08A' : '#FFFFFF'
            ctx.lineWidth = 3.6
            ctx.beginPath()
            ctx.arc(sp.x, sp.y, rOuter, sweepStart, sweepEnd)
            ctx.stroke()

            for (let s = 0; s < 5; s++) {
              const ang = sweepStart + (s / 4) * (sweepEnd - sweepStart)
              const dist = rOuter * 0.92
              ctx.strokeStyle = fx.secondaryColor && s % 2 === 1 ? fx.secondaryColor : '#FFFFFF'
              ctx.lineWidth = 1.8
              ctx.beginPath()
              ctx.moveTo(sp.x + Math.cos(ang - 0.1) * dist, sp.y + Math.sin(ang - 0.1) * dist)
              ctx.lineTo(
                sp.x + Math.cos(ang + 0.12) * (dist + 14),
                sp.y + Math.sin(ang + 0.12) * (dist + 14)
              )
              ctx.stroke()
            }
          } else if (fx.kind === 'muramasa_slash') {
            // Sword-synced Calamity Murasama crimson crescent: clean, translucent, and batched
            const delay = fx.delay ?? 0
            if (fx.timer < delay) {
              ctx.restore()
              continue
            }
            const localProgress = Math.min(1, (fx.timer - delay) / Math.max(0.01, fx.duration))
            const ease = 1 - Math.pow(1 - localProgress, 2.2)
            const fadeIn = Math.min(1, localProgress / 0.14)
            const fadeOut = Math.pow(Math.max(0, 1 - localProgress), 1.35)
            const slashAlpha = fadeIn * fadeOut * (fx.alphaScale ?? 1) * 0.58
            if (slashAlpha <= 0.01) {
              ctx.restore()
              continue
            }

            const sp = camera.worldToScreen(fx.x, fx.y)
            const isClone = fx.color === '#C084FC'
            const outerRadius = Math.max(30, fx.radius * (0.88 + ease * 0.14))
            const halfArc = 1.48
            const headAng = -halfArc + ease * halfArc * 2
            const arcSpan = Math.max(
              0.24,
              Math.min(1.92, 0.24 + ease * 1.98) * (1 - Math.max(0, localProgress - 0.72) * 1.35)
            )
            const tailAng = Math.max(-halfArc - 0.22, headAng - arcSpan)
            const spanAng = Math.max(0.18, headAng - tailAng)
            const steps = 14

            const outerPts: Array<{ x: number; y: number; a: number; r: number }> = []
            const midPts: Array<{ x: number; y: number; a: number; r: number }> = []
            const innerPts: Array<{ x: number; y: number; a: number; r: number }> = []
            const wakePts: Array<{ x: number; y: number; a: number; r: number }> = []

            for (let i = 0; i <= steps; i++) {
              const t = i / steps
              const a = tailAng + t * spanAng
              const belly = Math.sin(Math.pow(t, 0.78) * Math.PI * 0.94)
              const rOut = outerRadius * (0.86 + 0.16 * Math.pow(t, 0.6))
              const rMid = outerRadius * (0.84 - 0.16 * belly)
              const rIn = outerRadius * (0.84 - 0.34 * belly)
              const rWake = Math.max(12, rIn - outerRadius * 0.075 * belly)

              const cosA = Math.cos(a)
              const sinA = Math.sin(a)
              outerPts.push({ x: cosA * rOut, y: sinA * rOut, a, r: rOut })
              midPts.push({ x: cosA * rMid, y: sinA * rMid, a, r: rMid })
              innerPts.push({ x: cosA * rIn, y: sinA * rIn, a, r: rIn })
              wakePts.push({ x: cosA * rWake, y: sinA * rWake, a, r: rWake })
            }

            ctx.globalAlpha = slashAlpha
            ctx.translate(sp.x, sp.y)
            ctx.rotate(fx.angle)
            ctx.scale(1, fx.swingParity || 1)

            // 1. Dark blood-obsidian ragged trailing wake (translucent)
            ctx.fillStyle = isClone ? 'rgba(88, 28, 135, 0.34)' : 'rgba(88, 6, 22, 0.36)'
            ctx.beginPath()
            ctx.moveTo(outerPts[0].x, outerPts[0].y)
            for (let i = 1; i < outerPts.length; i++) ctx.lineTo(outerPts[i].x, outerPts[i].y)
            for (let i = wakePts.length - 1; i >= 0; i--) ctx.lineTo(wakePts[i].x, wakePts[i].y)
            ctx.closePath()
            ctx.fill()

            // 2. Clean translucent scarlet blood-membrane crescent
            ctx.fillStyle = isClone ? 'rgba(168, 85, 247, 0.38)' : 'rgba(205, 16, 48, 0.42)'
            ctx.beginPath()
            ctx.moveTo(outerPts[0].x, outerPts[0].y)
            for (let i = 1; i < outerPts.length; i++) ctx.lineTo(outerPts[i].x, outerPts[i].y)
            for (let i = innerPts.length - 1; i >= 0; i--) ctx.lineTo(innerPts[i].x, innerPts[i].y)
            ctx.closePath()
            ctx.fill()

            // 3. Soft crimson-rose energy membrane toward cutting edge
            ctx.fillStyle = isClone ? 'rgba(232, 121, 249, 0.44)' : 'rgba(255, 42, 98, 0.46)'
            ctx.beginPath()
            ctx.moveTo(outerPts[0].x, outerPts[0].y)
            for (let i = 1; i < outerPts.length; i++) ctx.lineTo(outerPts[i].x, outerPts[i].y)
            for (let i = midPts.length - 1; i >= 0; i--) ctx.lineTo(midPts[i].x, midPts[i].y)
            ctx.closePath()
            ctx.fill()

            // 4. Batched cracked lightning web spanning the active crescent (2 strokes total)
            const webIndices = [4, 7, 10, 12]
            const ribNodes: Array<{ x: number; y: number }> = []
            ctx.lineCap = 'round'
            ctx.lineJoin = 'round'
            ctx.beginPath()
            for (let wi = 0; wi < webIndices.length; wi++) {
              const idx = webIndices[wi]
              const oPt = outerPts[idx]
              const mPt = midPts[idx]
              const iPt = innerPts[idx]
              const kinkX = mPt.x + Math.cos(oPt.a + 0.08 * (wi % 2 === 0 ? 1 : -1)) * outerRadius * 0.04
              const kinkY = mPt.y + Math.sin(oPt.a + 0.08 * (wi % 2 === 0 ? 1 : -1)) * outerRadius * 0.04
              ribNodes.push({ x: kinkX, y: kinkY })
              ctx.moveTo(oPt.x, oPt.y)
              ctx.lineTo(kinkX, kinkY)
              ctx.lineTo(iPt.x, iPt.y)
            }
            ctx.moveTo(ribNodes[0].x, ribNodes[0].y)
            for (let r = 1; r < ribNodes.length; r++) {
              const prev = ribNodes[r - 1]
              const curr = ribNodes[r]
              ctx.lineTo((prev.x + curr.x) * 0.5 + (r % 2 === 0 ? 5 : -5), (prev.y + curr.y) * 0.5 + (r % 2 === 0 ? -4 : 4))
              ctx.lineTo(curr.x, curr.y)
            }
            ctx.strokeStyle = isClone ? 'rgba(232, 121, 249, 0.72)' : 'rgba(251, 113, 133, 0.72)'
            ctx.lineWidth = Math.max(2.2, outerRadius * 0.018)
            ctx.stroke()

            ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)'
            ctx.lineWidth = Math.max(1.1, outerRadius * 0.009)
            ctx.stroke()

            // 5. Crisp rose-white outer aura & clean razor cutting edge
            ctx.strokeStyle = isClone ? 'rgba(240, 171, 252, 0.65)' : 'rgba(255, 196, 206, 0.68)'
            ctx.lineWidth = Math.max(4, outerRadius * 0.036)
            ctx.beginPath()
            ctx.moveTo(outerPts[0].x, outerPts[0].y)
            for (let i = 1; i < outerPts.length; i++) ctx.lineTo(outerPts[i].x, outerPts[i].y)
            ctx.stroke()

            ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)'
            ctx.lineWidth = Math.max(1.9, outerRadius * 0.016)
            ctx.beginPath()
            ctx.moveTo(outerPts[2].x, outerPts[2].y)
            for (let i = 3; i < outerPts.length; i++) ctx.lineTo(outerPts[i].x, outerPts[i].y)
            ctx.stroke()

            // 6. Batched directional leading-edge flare spikes near the moving blade tip
            const spikeSpecs = [
              { idx: 10, len: 0.16, spread: 0.032 },
              { idx: 12, len: 0.28, spread: 0.044 },
              { idx: 14, len: 0.22, spread: 0.038 }
            ]
            ctx.fillStyle = isClone ? 'rgba(245, 208, 254, 0.85)' : 'rgba(255, 232, 236, 0.88)'
            ctx.beginPath()
            for (const spike of spikeSpecs) {
              const pt = outerPts[spike.idx]
              const tipR = pt.r + outerRadius * spike.len * (1 - localProgress * 0.22)
              const baseR = pt.r - outerRadius * 0.025
              ctx.moveTo(Math.cos(pt.a - spike.spread) * baseR, Math.sin(pt.a - spike.spread) * baseR)
              ctx.lineTo(Math.cos(pt.a + 0.025) * tipR, Math.sin(pt.a + 0.025) * tipR)
              ctx.lineTo(Math.cos(pt.a + spike.spread) * baseR, Math.sin(pt.a + spike.spread) * baseR)
              ctx.closePath()
            }
            ctx.fill()

            // Crisp star-glint locked to the leading sword tip
            const tipPt = outerPts[steps]
            const starSize = outerRadius * (0.16 - localProgress * 0.04)
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)'
            ctx.lineWidth = 1.8
            ctx.beginPath()
            ctx.moveTo(tipPt.x - starSize * 0.85, tipPt.y)
            ctx.lineTo(tipPt.x + starSize * 1.15, tipPt.y)
            ctx.moveTo(tipPt.x, tipPt.y - starSize)
            ctx.lineTo(tipPt.x, tipPt.y + starSize)
            ctx.stroke()

            // 7. Batched subtle trailing crimson droplets behind the wake (1 stroke call)
            ctx.strokeStyle = isClone ? 'rgba(192, 132, 252, 0.65)' : 'rgba(225, 29, 72, 0.65)'
            ctx.lineWidth = 2
            ctx.beginPath()
            for (let d = 0; d < 4; d++) {
              const seed = Math.abs(Math.sin(fx.angle * 11.3 + d * 3.7))
              const dropAng = tailAng + (d / 4) * (spanAng * 0.55)
              const dropDist = outerRadius * (0.46 + seed * 0.36)
              const dx = Math.cos(dropAng) * dropDist
              const dy = Math.sin(dropAng) * dropDist
              const dropLen = 5 + seed * 6
              ctx.moveTo(dx, dy)
              ctx.lineTo(
                dx - Math.cos(dropAng + Math.PI * 0.5) * dropLen,
                dy - Math.sin(dropAng + Math.PI * 0.5) * dropLen
              )
            }
            ctx.stroke()
          } else if (fx.kind === 'orbital_strike') {
            const sp = camera.worldToScreen(fx.x, fx.y)
            const beamHalfW = Math.max(5, fx.radius * 0.28 * (1 - progress * 0.55))
            const groundR = Math.max(10, fx.radius * (0.35 + progress * 0.65))

            // Outer ionization pillar + inner white-hot core + energy helix
            ctx.fillStyle = fx.color
            ctx.globalAlpha = alpha * 0.42
            ctx.fillRect(sp.x - beamHalfW * 1.4, 0, beamHalfW * 2.8, sp.y)
            ctx.fillStyle = '#FFFFFF'
            ctx.globalAlpha = alpha * 0.9
            ctx.fillRect(sp.x - beamHalfW * 0.4, 0, beamHalfW * 0.8, sp.y)

            ctx.globalAlpha = alpha
            ctx.strokeStyle = '#FEF08A'
            ctx.lineWidth = 2.2
            ctx.beginPath()
            for (let y = 0; y <= sp.y; y += 18) {
              const hx = sp.x + Math.sin(y * 0.05 + fx.timer * 26) * (beamHalfW * 1.55)
              if (y === 0) ctx.moveTo(hx, y)
              else ctx.lineTo(hx, y)
            }
            ctx.stroke()

            // Triple concentric ground targeting rings + scorch core
            ctx.strokeStyle = fx.color
            ctx.lineWidth = 3.2
            ctx.beginPath()
            ctx.arc(sp.x, sp.y, groundR, 0, Math.PI * 2)
            ctx.stroke()
            ctx.strokeStyle = '#FFFFFF'
            ctx.lineWidth = 1.6
            ctx.beginPath()
            ctx.arc(sp.x, sp.y, groundR * 0.62, 0, Math.PI * 2)
            ctx.stroke()
            ctx.beginPath()
            ctx.moveTo(sp.x - groundR * 0.55, sp.y)
            ctx.lineTo(sp.x + groundR * 0.55, sp.y)
            ctx.moveTo(sp.x, sp.y - groundR * 0.55)
            ctx.lineTo(sp.x, sp.y + groundR * 0.55)
            ctx.stroke()
          } else if (fx.kind === 'siphon') {
            const a = camera.worldToScreen(fx.from.x, fx.from.y)
            const b = camera.worldToScreen(fx.to.x, fx.to.y)
            const wave = Math.sin(fx.timer * 28) * 16
            const midX1 = (a.x + b.x) / 2 + wave
            const midY1 = (a.y + b.y) / 2 - Math.cos(fx.timer * 28) * 16
            const midX2 = (a.x + b.x) / 2 - wave
            const midY2 = (a.y + b.y) / 2 + Math.cos(fx.timer * 28) * 16

            ctx.strokeStyle = fx.color
            ctx.lineWidth = 3.5
            ctx.beginPath()
            ctx.moveTo(a.x, a.y)
            ctx.quadraticCurveTo(midX1, midY1, b.x, b.y)
            ctx.stroke()

            ctx.strokeStyle = '#FDA4AF'
            ctx.lineWidth = 1.8
            ctx.beginPath()
            ctx.moveTo(a.x, a.y)
            ctx.quadraticCurveTo(midX2, midY2, b.x, b.y)
            ctx.stroke()

            const t = progress
            const orbX = (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * midX1 + t * t * b.x
            const orbY = (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * midY1 + t * t * b.y
            ctx.fillStyle = '#FFE4E6'
            ctx.beginPath()
            ctx.arc(orbX, orbY, 5.2, 0, Math.PI * 2)
            ctx.fill()
          } else if (fx.kind === 'heal_wave') {
            const sp = camera.worldToScreen(fx.x, fx.y)
            const r = Math.max(10, fx.radius * (0.35 + progress * 0.65))
            ctx.strokeStyle = '#10B981'
            ctx.lineWidth = 4
            ctx.beginPath()
            ctx.arc(sp.x, sp.y, r, 0, Math.PI * 2)
            ctx.stroke()
            ctx.strokeStyle = '#6EE7B7'
            ctx.lineWidth = 2
            ctx.beginPath()
            ctx.arc(sp.x, sp.y, r * 0.65, 0, Math.PI * 2)
            ctx.stroke()
            ctx.fillStyle = '#34D399'
            ctx.fillRect(sp.x - 3, sp.y - 14 - progress * 18, 6, 20)
            ctx.fillRect(sp.x - 10, sp.y - 7 - progress * 18, 20, 6)
          } else if (fx.kind === 'lightning_pulse_wave') {
            const sp = camera.worldToScreen(fx.x, fx.y)
            const waveR = Math.max(12, fx.radius * (0.14 + progress * 0.86))
            const innerR = Math.max(6, waveR * 0.72)

            const ringGrad = ctx.createRadialGradient(sp.x, sp.y, innerR * 0.45, sp.x, sp.y, waveR)
            ringGrad.addColorStop(0, 'rgba(0, 0, 0, 0)')
            ringGrad.addColorStop(0.65, `${fx.secondaryColor}33`)
            ringGrad.addColorStop(0.92, `${fx.color}77`)
            ringGrad.addColorStop(1, 'rgba(0, 0, 0, 0)')
            ctx.fillStyle = ringGrad
            ctx.beginPath()
            ctx.arc(sp.x, sp.y, waveR, 0, Math.PI * 2)
            ctx.fill()

            // Main high-voltage expanding pulse wave ring
            ctx.strokeStyle = fx.color
            ctx.lineWidth = Math.max(2, 6 * (1 - progress * 0.5))
            ctx.beginPath()
            ctx.arc(sp.x, sp.y, waveR, 0, Math.PI * 2)
            ctx.stroke()

            // Crisp white-cyan inner shock ring
            ctx.strokeStyle = '#FFFFFF'
            ctx.lineWidth = 2.2
            ctx.beginPath()
            ctx.arc(sp.x, sp.y, waveR * 0.94, 0, Math.PI * 2)
            ctx.stroke()

            // Crackling secondary trailing arc wave
            ctx.strokeStyle = fx.secondaryColor
            ctx.lineWidth = 2.5
            ctx.beginPath()
            ctx.arc(sp.x, sp.y, innerR, 0, Math.PI * 2)
            ctx.stroke()

            // Jagged electric arcs snapping around the pulse wavefront
            const arcSegments = 12
            ctx.strokeStyle = '#E0F2FE'
            ctx.lineWidth = 2
            ctx.beginPath()
            for (let k = 0; k <= arcSegments; k++) {
              const a = (k / arcSegments) * Math.PI * 2 + fx.timer * 14
              const jitter = (k % 2 === 0 ? 1 : -1) * Math.sin(fx.timer * 90 + k * 5) * 9
              const rx = sp.x + Math.cos(a) * (waveR + jitter)
              const ry = sp.y + Math.sin(a) * (waveR + jitter)
              if (k === 0) ctx.moveTo(rx, ry)
              else ctx.lineTo(rx, ry)
            }
            ctx.closePath()
            ctx.stroke()
          } else if (fx.kind === 'void_reaper_ring') {
            const sp = camera.worldToScreen(fx.x, fx.y)
            const orbitR = Math.max(24, fx.radius * (0.72 + progress * 0.26))
            const spinAngle = fx.angle + progress * Math.PI * 1.65

            // Abyssal outer shockwave ring
            ctx.strokeStyle = fx.primaryColor
            ctx.lineWidth = Math.max(2, 5.5 * (1 - progress * 0.45))
            ctx.beginPath()
            ctx.arc(sp.x, sp.y, orbitR, 0, Math.PI * 2)
            ctx.stroke()

            // Broken counter-rotating dimensional glyph halo
            ctx.strokeStyle = fx.edgeColor
            ctx.lineWidth = 1.8
            for (let g = 0; g < 4; g++) {
              const ga = -spinAngle * 0.7 + (g / 4) * Math.PI * 2
              ctx.beginPath()
              ctx.arc(sp.x, sp.y, orbitR * 0.68, ga, ga + 0.85)
              ctx.stroke()
            }

            // Sweeping spectral scythe blade silhouettes around the perimeter
            for (let b = 0; b < fx.bladeCount; b++) {
              const ba = spinAngle + (b / fx.bladeCount) * Math.PI * 2
              const bx = sp.x + Math.cos(ba) * orbitR * 0.88
              const by = sp.y + Math.sin(ba) * orbitR * 0.88
              ctx.save()
              ctx.translate(bx, by)
              ctx.rotate(ba + Math.PI * 0.55)

              // Spectral curved reaper crescent trailing behind blade angle
              ctx.fillStyle = fx.secondaryColor
              ctx.strokeStyle = fx.primaryColor
              ctx.lineWidth = 2.4
              ctx.beginPath()
              ctx.moveTo(-24, 6)
              ctx.quadraticCurveTo(4, -22, 32, -8)
              ctx.quadraticCurveTo(8, -7, -14, 12)
              ctx.closePath()
              ctx.fill()
              ctx.stroke()

              // Incandescent outer razor edge + diamond glint
              ctx.strokeStyle = fx.edgeColor
              ctx.lineWidth = 2.1
              ctx.beginPath()
              ctx.moveTo(-22, 5)
              ctx.quadraticCurveTo(4, -22, 32, -8)
              ctx.stroke()

              ctx.fillStyle = '#FFFFFF'
              ctx.beginPath()
              ctx.arc(28, -9, 2.8, 0, Math.PI * 2)
              ctx.fill()
              ctx.restore()
            }
          } else if (fx.kind === 'void_scythe_echo') {
            const sp = camera.worldToScreen(fx.x, fx.y)
            const cutHalfLen = (fx.length * (0.55 + Math.sin(Math.min(1, progress * 1.4) * Math.PI * 0.5) * 0.45)) / 2
            const cutHalfW = Math.max(8, fx.thickness * (0.28 + (1 - progress) * 0.44))
            const axes =
              fx.bladeCount >= 4
                ? [0, Math.PI * 0.25, Math.PI * 0.5, -Math.PI * 0.25]
                : fx.bladeCount === 3
                  ? [0, -0.56, 0.56]
                  : fx.bladeCount === 2
                    ? [-0.46, 0.46]
                    : [0]

            // Central singularity fracture burst
            const hubR = 16 + (1 - progress) * 20
            ctx.strokeStyle = fx.edgeColor
            ctx.lineWidth = 2.4
            ctx.beginPath()
            ctx.arc(sp.x, sp.y, hubR, 0, Math.PI * 2)
            ctx.stroke()
            ctx.fillStyle = '#03040B'
            ctx.beginPath()
            ctx.arc(sp.x, sp.y, hubR * 0.46, 0, Math.PI * 2)
            ctx.fill()

            for (let idx = 0; idx < axes.length; idx++) {
              ctx.save()
              ctx.translate(sp.x, sp.y)
              ctx.rotate(fx.angle + axes[idx])

              // Outer void/eclipse slash silhouette tapering to razor points at both ends
              ctx.fillStyle = fx.secondaryColor
              ctx.strokeStyle = idx % 2 === 1 && fx.isEclipse ? '#A855F7' : fx.primaryColor
              ctx.lineWidth = 2.6
              ctx.beginPath()
              ctx.moveTo(-cutHalfLen, 0)
              ctx.quadraticCurveTo(0, -cutHalfW, cutHalfLen, 0)
              ctx.quadraticCurveTo(0, cutHalfW * 0.52, -cutHalfLen, 0)
              ctx.closePath()
              ctx.fill()
              ctx.stroke()

              // Razor-hot scythe echo edge + core slit
              ctx.strokeStyle = fx.edgeColor
              ctx.lineWidth = 2.4
              ctx.beginPath()
              ctx.moveTo(-cutHalfLen * 0.94, 0)
              ctx.quadraticCurveTo(0, -cutHalfW * 0.88, cutHalfLen * 0.94, 0)
              ctx.stroke()

              ctx.strokeStyle = '#FFFFFF'
              ctx.lineWidth = 1.6
              ctx.beginPath()
              ctx.moveTo(-cutHalfLen * 0.85, 0)
              ctx.lineTo(cutHalfLen * 0.85, 0)
              ctx.stroke()
              ctx.restore()
            }
          } else if (fx.kind === 'holy_nova') {
            const sp = camera.worldToScreen(fx.x, fx.y)
            const ease = 1 - Math.pow(1 - progress, 2.2)
            const radius = fx.radius * (0.18 + ease * 0.82)
            ctx.globalCompositeOperation = 'lighter'
            for (let ring = 0; ring < 3; ring++) {
              const ringR = radius * (0.55 + ring * 0.24)
              ctx.strokeStyle = ring === 1 ? fx.secondaryColor : fx.color
              ctx.globalAlpha = alpha * (ring === 0 ? 0.75 : 0.4 - ring * 0.1)
              ctx.lineWidth = 4.4 - ring * 1.1
              ctx.beginPath()
              ctx.arc(sp.x, sp.y, ringR, 0, Math.PI * 2)
              ctx.stroke()
            }
            ctx.globalAlpha = alpha * 0.8
            ctx.strokeStyle = fx.secondaryColor
            ctx.lineWidth = 2.2
            for (let ray = 0; ray < 10; ray++) {
              const rayAngle =
                (ray / 10) * Math.PI * 2 + fx.timer * 2.2 + (ray % 2 === 0 ? 0 : 0.31)
              const inner = radius * 0.34
              const outer = radius * (0.86 + (ray % 3) * 0.08)
              ctx.beginPath()
              ctx.moveTo(sp.x + Math.cos(rayAngle) * inner, sp.y + Math.sin(rayAngle) * inner)
              ctx.lineTo(sp.x + Math.cos(rayAngle) * outer, sp.y + Math.sin(rayAngle) * outer)
              ctx.stroke()
            }
            ctx.fillStyle = fx.color
            ctx.globalAlpha = alpha * 0.4
            ctx.beginPath()
            ctx.arc(sp.x, sp.y, radius * 0.3, 0, Math.PI * 2)
            ctx.fill()
            ctx.fillStyle = '#FFFFFF'
            ctx.globalAlpha = alpha * 0.9
            ctx.beginPath()
            ctx.arc(sp.x, sp.y, radius * 0.12 + 3, 0, Math.PI * 2)
            ctx.fill()
            ctx.globalAlpha = alpha
            ctx.globalCompositeOperation = 'source-over'
          } else if (fx.kind === 'star_nebula') {
            const sp = camera.worldToScreen(fx.x, fx.y)
            const ease = 1 - Math.pow(1 - progress, 2)
            const radius = fx.radius * (0.3 + ease * 0.7)
            ctx.globalCompositeOperation = 'lighter'
            const haze = ctx.createRadialGradient(sp.x, sp.y, radius * 0.1, sp.x, sp.y, radius)
            haze.addColorStop(0, fx.color)
            haze.addColorStop(0.55, fx.secondaryColor)
            haze.addColorStop(1, 'rgba(0, 0, 0, 0)')
            ctx.globalAlpha = alpha * 0.5
            ctx.fillStyle = haze
            ctx.beginPath()
            ctx.arc(sp.x, sp.y, radius, 0, Math.PI * 2)
            ctx.fill()
            const starTotal = Math.max(4, fx.starCount)
            for (let s = 0; s < starTotal; s++) {
              const orbitAngle =
                (s / starTotal) * Math.PI * 2 + fx.timer * (2.6 + (s % 3) * 0.7) + s
              const orbitR = radius * (0.45 + ((s * 0.13) % 0.5))
              const starX = sp.x + Math.cos(orbitAngle) * orbitR
              const starY = sp.y + Math.sin(orbitAngle) * orbitR * 0.82
              const starSize = 3.2 + ((s * 7) % 5) * 0.9
              ctx.globalAlpha = alpha * (0.55 + 0.45 * Math.abs(Math.sin(fx.timer * 9 + s * 1.7)))
              ctx.fillStyle = s % 2 === 0 ? fx.color : fx.secondaryColor
              ctx.beginPath()
              ctx.moveTo(starX, starY - starSize * 2)
              ctx.lineTo(starX + starSize * 0.55, starY - starSize * 0.55)
              ctx.lineTo(starX + starSize * 2, starY)
              ctx.lineTo(starX + starSize * 0.55, starY + starSize * 0.55)
              ctx.lineTo(starX, starY + starSize * 2)
              ctx.lineTo(starX - starSize * 0.55, starY + starSize * 0.55)
              ctx.lineTo(starX - starSize * 2, starY)
              ctx.lineTo(starX - starSize * 0.55, starY - starSize * 0.55)
              ctx.closePath()
              ctx.fill()
            }
            ctx.globalAlpha = alpha
            ctx.globalCompositeOperation = 'source-over'
          } else if (fx.kind === 'brimstone_burst') {
            const sp = camera.worldToScreen(fx.x, fx.y)
            const rise = 1 - Math.pow(1 - Math.min(1, progress * 1.25), 2)
            ctx.globalCompositeOperation = 'lighter'
            const core = ctx.createRadialGradient(sp.x, sp.y, 2, sp.x, sp.y, fx.radius * 0.6)
            core.addColorStop(0, '#FFFFFF')
            core.addColorStop(0.32, fx.color)
            core.addColorStop(0.72, fx.secondaryColor)
            core.addColorStop(1, 'rgba(0, 0, 0, 0)')
            ctx.globalAlpha = alpha * 0.9
            ctx.fillStyle = core
            ctx.beginPath()
            ctx.arc(sp.x, sp.y, fx.radius * (0.34 + rise * 0.3), 0, Math.PI * 2)
            ctx.fill()
            ctx.fillStyle = fx.color
            for (let tongue = 0; tongue < 7; tongue++) {
              const tongueAngle = (tongue / 7) * Math.PI * 2 + tongue * 0.7
              const wobble = Math.sin(fx.timer * 11 + tongue * 2.3) * 0.35
              const len = fx.radius * (0.5 + ((tongue * 13) % 7) / 10) * rise
              const tipX = sp.x + Math.cos(tongueAngle + wobble) * len
              const tipY = sp.y + Math.sin(tongueAngle + wobble) * len
              const sideX = Math.cos(tongueAngle + Math.PI / 2) * fx.radius * 0.16
              const sideY = Math.sin(tongueAngle + Math.PI / 2) * fx.radius * 0.16
              ctx.globalAlpha = alpha * (0.4 + 0.3 * ((tongue % 3) / 2))
              ctx.beginPath()
              ctx.moveTo(sp.x + sideX, sp.y + sideY)
              ctx.quadraticCurveTo(
                (sp.x + tipX) / 2 + sideX * 1.4,
                (sp.y + tipY) / 2 + sideY * 1.4,
                tipX,
                tipY
              )
              ctx.quadraticCurveTo(
                (sp.x + tipX) / 2 - sideX * 1.4,
                (sp.y + tipY) / 2 - sideY * 1.4,
                sp.x - sideX,
                sp.y - sideY
              )
              ctx.closePath()
              ctx.fill()
            }
            ctx.globalAlpha = alpha * 0.75
            ctx.strokeStyle = fx.secondaryColor
            ctx.lineWidth = 2.6
            ctx.beginPath()
            for (let jag = 0; jag <= 26; jag++) {
              const jagAngle = (jag / 26) * Math.PI * 2
              const jagR =
                fx.radius * (0.62 + 0.14 * Math.sin(jag * 3.1 + fx.timer * 7) + rise * 0.3)
              const jagX = sp.x + Math.cos(jagAngle) * jagR
              const jagY = sp.y + Math.sin(jagAngle) * jagR
              if (jag === 0) ctx.moveTo(jagX, jagY)
              else ctx.lineTo(jagX, jagY)
            }
            ctx.stroke()
            ctx.globalAlpha = alpha
            ctx.globalCompositeOperation = 'source-over'
          } else if (fx.kind === 'horizon_tear') {
            const sp = camera.worldToScreen(fx.x, fx.y)
            const open = Math.min(1, progress * 2.6)
            const seal = Math.max(0, 1 - Math.max(0, progress - 0.68) / 0.32)
            const tearLen = fx.radius * (0.4 + open * 0.72)
            const tearWid = Math.max(3, fx.radius * 0.36 * open * seal)
            const galaxyAlpha = Math.min(1, open * 1.5) * seal
            ctx.save()
            ctx.translate(sp.x, sp.y)
            ctx.rotate(fx.angle)
            const tearPath = () => {
              ctx.beginPath()
              ctx.moveTo(-tearLen, 0)
              ctx.quadraticCurveTo(0, -tearWid, tearLen, 0)
              ctx.quadraticCurveTo(0, tearWid, -tearLen, 0)
              ctx.closePath()
            }
            ctx.globalCompositeOperation = 'lighter'
            ctx.save()
            tearPath()
            ctx.clip()
            const galaxyGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, tearLen)
            galaxyGrad.addColorStop(0, '#FFFFFF')
            galaxyGrad.addColorStop(0.16, fx.color)
            galaxyGrad.addColorStop(0.42, fx.secondaryColor)
            galaxyGrad.addColorStop(0.74, '#1E1B4B')
            galaxyGrad.addColorStop(1, '#05070E')
            ctx.globalAlpha = galaxyAlpha
            ctx.fillStyle = galaxyGrad
            ctx.fillRect(-tearLen, -tearWid * 1.1, tearLen * 2, tearWid * 2.2)
            const dustCount = 30
            for (let s = 0; s < dustCount; s++) {
              const dustAngle = s * 2.399 + fx.timer * 0.8
              const dustR = Math.sqrt(((s * 7) % 13) / 13) * tearLen * 0.92
              const dustX = Math.cos(dustAngle) * dustR
              const dustY = Math.sin(dustAngle) * dustR * 0.42
              const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(fx.timer * 6 + s * 1.9))
              ctx.globalAlpha = galaxyAlpha * twinkle
              ctx.fillStyle = s % 4 === 0 ? '#FEF9C3' : s % 4 === 1 ? '#67E8F9' : '#E9D5FF'
              const dustSize = 1 + ((s * 3) % 4) * 0.6
              ctx.beginPath()
              ctx.arc(dustX, dustY, dustSize, 0, Math.PI * 2)
              ctx.fill()
            }
            for (let arm = 0; arm < 2; arm++) {
              const armA = fx.timer * (arm === 0 ? 1.6 : -1.3) + arm * Math.PI
              ctx.globalAlpha = galaxyAlpha * 0.5
              ctx.strokeStyle = arm === 0 ? fx.color : fx.secondaryColor
              ctx.lineWidth = 2
              ctx.beginPath()
              ctx.arc(0, 0, tearLen * 0.55, armA, armA + 1.5)
              ctx.stroke()
              ctx.beginPath()
              ctx.arc(0, 0, tearLen * 0.3, -armA, -armA + 1.1)
              ctx.stroke()
            }
            ctx.restore()
            const edgeWobble = (t: number, side: number) =>
              side * tearWid * (0.82 + 0.24 * Math.sin(t * 9.4 + fx.timer * 7.5))
            ctx.globalAlpha = Math.min(1, open * 2) * seal
            ctx.strokeStyle = fx.color
            ctx.lineWidth = 2.8
            ctx.beginPath()
            for (let i = 0; i <= 20; i++) {
              const t = -1 + (i / 20) * 2
              const ex = t * tearLen
              const ey = edgeWobble(t, -1) * Math.sqrt(Math.max(0, 1 - t * t * 0.6))
              if (i === 0) ctx.moveTo(ex, ey)
              else ctx.lineTo(ex, ey)
            }
            for (let i = 20; i >= 0; i--) {
              const t = -1 + (i / 20) * 2
              const ex = t * tearLen
              const ey = edgeWobble(t, 1) * Math.sqrt(Math.max(0, 1 - t * t * 0.6))
              ctx.lineTo(ex, ey)
            }
            ctx.closePath()
            ctx.stroke()
            ctx.strokeStyle = '#FFFFFF'
            ctx.lineWidth = 1.3
            ctx.globalAlpha = Math.min(1, open * 2) * seal * 0.85
            ctx.beginPath()
            ctx.moveTo(-tearLen * 0.96, 0)
            ctx.lineTo(tearLen * 0.96, 0)
            ctx.stroke()
            const crackAngles = [-0.42, 0.42]
            for (let c = 0; c < crackAngles.length; c++) {
              ctx.globalAlpha = Math.min(1, open * 2) * seal * 0.55
              ctx.strokeStyle = c === 0 ? fx.secondaryColor : fx.color
              ctx.lineWidth = 1.4
              ctx.beginPath()
              const cDir = c === 0 ? -1 : 1
              ctx.moveTo(cDir * tearLen * 0.34, 0)
              ctx.lineTo(cDir * tearLen * 0.62, -tearWid * 1.5)
              ctx.lineTo(cDir * tearLen * 0.8, -tearWid * 0.8)
              ctx.stroke()
            }
            ctx.globalAlpha = alpha
            ctx.globalCompositeOperation = 'source-over'
            ctx.restore()
          }

          ctx.restore()
        }

        // Sweeping Orbital Laser Beams (outer glow + core + traveling pulse rings + tip flare)
        for (const beam of activeBeamsRef.current) {
          const originWorldX = beam.originX ?? player.getCenter().x
          const originWorldY = beam.originY ?? player.getCenter().y
          const pcScreen = camera.worldToScreen(originWorldX, originWorldY)
          const cos = Math.cos(beam.angle)
          const sin = Math.sin(beam.angle)
          const endX = pcScreen.x + cos * beam.length
          const endY = pcScreen.y + sin * beam.length
          const beamGlow =
            beam.color === '#34D399'
              ? 'rgba(52, 211, 153, 0.44)'
              : beam.color === '#FFD700'
                ? 'rgba(255, 215, 0, 0.45)'
                : beam.color
                  ? 'rgba(192, 132, 252, 0.45)'
                  : 'rgba(0, 240, 255, 0.42)'
          const beamTipColor =
            beam.color === '#34D399'
              ? '#A7F3D0'
              : beam.color === '#FFD700'
                ? '#FEF08A'
                : beam.color
                  ? '#E9D5FF'
                  : '#BAE6FD'

          ctx.save()
          if (beam.width) {
            // Malakor-style layered mega-laser: wide outer glow, secondary band, searing white core
            const halfW = Math.max(12, beam.width)
            const flicker = 0.9 + Math.sin(beam.timer * 34) * 0.1
            ctx.translate(pcScreen.x, pcScreen.y)
            ctx.rotate(beam.angle)

            ctx.globalAlpha = 0.55 * flicker
            ctx.fillStyle = beam.color || '#C084FC'
            ctx.fillRect(0, -halfW * 1.3, beam.length, halfW * 2.6)

            ctx.globalAlpha = 0.85 * flicker
            ctx.fillStyle = beam.color || '#C084FC'
            ctx.fillRect(0, -halfW * 0.85, beam.length, halfW * 1.7)

            ctx.globalAlpha = 0.95
            ctx.fillStyle = '#F5F3FF'
            ctx.fillRect(0, -halfW * 0.5, beam.length, halfW)

            ctx.globalAlpha = 1
            ctx.fillStyle = '#FFFFFF'
            ctx.fillRect(0, -halfW * 0.24, beam.length, halfW * 0.48)

            // Charged energy particles streaming along the beam
            for (let p = 0; p < 7; p++) {
              const frac = ((beam.timer * 1.7 + p / 7) % 1) * beam.length
              const pY = Math.sin(beam.timer * 20 + p * 2.4) * halfW * 0.55
              ctx.globalAlpha = 0.9 - frac / beam.length * 0.55
              ctx.fillStyle = p % 2 === 0 ? '#FFFFFF' : '#E9D5FF'
              ctx.beginPath()
              ctx.arc(frac, pY, 3.4 + (p % 3), 0, Math.PI * 2)
              ctx.fill()
            }

            // Impact flare at the beam tip
            ctx.globalAlpha = 0.9
            const flareR = halfW * (1.5 + Math.sin(beam.timer * 26) * 0.25)
            const flare = ctx.createRadialGradient(beam.length, 0, 2, beam.length, 0, flareR)
            flare.addColorStop(0, 'rgba(255, 255, 255, 0.95)')
            flare.addColorStop(0.4, `${beam.color || '#C084FC'}AA`)
            flare.addColorStop(1, 'rgba(15, 23, 42, 0)')
            ctx.fillStyle = flare
            ctx.beginPath()
            ctx.arc(beam.length, 0, flareR, 0, Math.PI * 2)
            ctx.fill()
            ctx.restore()
            continue
          }
          ctx.strokeStyle = beamGlow
          ctx.lineWidth = 17
          ctx.lineCap = 'round'
          ctx.beginPath()
          ctx.moveTo(pcScreen.x, pcScreen.y)
          ctx.lineTo(endX, endY)
          ctx.stroke()

          ctx.strokeStyle = beam.color || '#38BDF8'
          ctx.lineWidth = 8.5
          ctx.beginPath()
          ctx.moveTo(pcScreen.x, pcScreen.y)
          ctx.lineTo(endX, endY)
          ctx.stroke()

          ctx.strokeStyle = '#FFFFFF'
          ctx.lineWidth = 3.5
          ctx.beginPath()
          ctx.moveTo(pcScreen.x, pcScreen.y)
          ctx.lineTo(endX, endY)
          ctx.stroke()

          // Traveling focus pulse nodes along the laser beam
          for (let p = 0; p < 3; p++) {
            const frac = ((beam.timer * 2.2 + p / 3) % 1) * beam.length
            const nx = pcScreen.x + cos * frac
            const ny = pcScreen.y + sin * frac
            ctx.fillStyle = '#FFFFFF'
            ctx.beginPath()
            ctx.arc(nx, ny, 4.5, 0, Math.PI * 2)
            ctx.fill()
          }
          // Bright tip flare
          ctx.fillStyle = beamTipColor
          ctx.beginPath()
          ctx.arc(endX, endY, 7 + Math.sin(beam.timer * 32) * 2, 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()
        }

        // Legendary Boomerang Spinning Solar Flare Flails (Molten Chain + Blazing Spiked Mace Head)
        for (const flail of solarFlailsRef.current) {
          const originScr = camera.worldToScreen(flail.originX, flail.originY)
          const headScr = camera.worldToScreen(flail.x, flail.y)
          ctx.save()

          // Fiery afterimage trail behind mace head
          for (let t = 0; t < flail.trail.length; t++) {
            const pt = camera.worldToScreen(flail.trail[t].x, flail.trail[t].y)
            const frac = (t + 1) / flail.trail.length
            ctx.globalAlpha = frac * 0.42
            ctx.fillStyle = flail.isCloneCast ? '#C084FC' : t % 2 === 0 ? '#EA580C' : '#FACC15'
            ctx.beginPath()
            ctx.arc(pt.x, pt.y, Math.max(4, flail.headRadius * 0.72 * frac), 0, Math.PI * 2)
            ctx.fill()
          }
          ctx.globalAlpha = 1

          // Molten energy chain from wielder to spinning mace head
          const cdx = headScr.x - originScr.x
          const cdy = headScr.y - originScr.y
          const chainLen = Math.hypot(cdx, cdy)
          if (chainLen > 4) {
            // Outer plasma chain tether glow
            ctx.strokeStyle = flail.isCloneCast
              ? 'rgba(192, 132, 252, 0.55)'
              : 'rgba(249, 115, 22, 0.65)'
            ctx.lineWidth = 6
            ctx.beginPath()
            ctx.moveTo(originScr.x, originScr.y)
            ctx.lineTo(headScr.x, headScr.y)
            ctx.stroke()

            // Individual glowing chain links
            const linkCount = Math.max(4, Math.floor(chainLen / 18))
            for (let l = 1; l < linkCount; l++) {
              const frac = l / linkCount
              const lx = originScr.x + cdx * frac
              const ly = originScr.y + cdy * frac
              ctx.fillStyle = l % 2 === 0 ? '#FEF08A' : '#F97316'
              ctx.strokeStyle = '#7C2D12'
              ctx.lineWidth = 1.4
              ctx.beginPath()
              ctx.arc(lx, ly, 3.6, 0, Math.PI * 2)
              ctx.fill()
              ctx.stroke()
            }
          }

          // Spinning Spiked Solar Mace Head
          ctx.translate(headScr.x, headScr.y)
          const r = flail.headRadius

          // Outer blazing solar aura & sweeping flare arcs
          ctx.fillStyle = flail.isCloneCast
            ? 'rgba(168, 85, 247, 0.32)'
            : 'rgba(251, 146, 60, 0.34)'
          ctx.beginPath()
          ctx.arc(0, 0, r * 1.42, 0, Math.PI * 2)
          ctx.fill()

          ctx.rotate(flail.spinAngle)
          for (let arcIdx = 0; arcIdx < 2; arcIdx++) {
            const a0 = arcIdx * Math.PI
            ctx.strokeStyle = flail.isCloneCast ? '#E9D5FF' : '#FDE047'
            ctx.lineWidth = 3
            ctx.beginPath()
            ctx.arc(0, 0, r * 1.24, a0, a0 + 1.35)
            ctx.stroke()
          }

          // Spiked Solar Flail Star Silhouette (10 heavy magma spikes)
          const spikes = 10
          ctx.fillStyle = flail.isCloneCast ? '#9333EA' : '#EA580C'
          ctx.strokeStyle = flail.isCloneCast ? '#F3E8FF' : '#FEF08A'
          ctx.lineWidth = 2
          ctx.beginPath()
          for (let s = 0; s < spikes * 2; s++) {
            const sa = (s / (spikes * 2)) * Math.PI * 2
            const sr = s % 2 === 0 ? r * 1.15 : r * 0.64
            const sx = Math.cos(sa) * sr
            const sy = Math.sin(sa) * sr
            if (s === 0) ctx.moveTo(sx, sy)
            else ctx.lineTo(sx, sy)
          }
          ctx.closePath()
          ctx.fill()
          ctx.stroke()

          // Apex full-extension solar flare ring pulsing right before snap-back
          if (flail.phase === 'apex') {
            const apexFrac = Math.min(1, flail.apexTimer / Math.max(0.01, flail.apexDuration))
            ctx.save()
            ctx.strokeStyle = flail.isCloneCast
              ? 'rgba(233, 213, 255, 0.85)'
              : 'rgba(251, 146, 60, 0.9)'
            ctx.lineWidth = 3.5
            ctx.beginPath()
            ctx.arc(0, 0, flail.burnRadius * (0.45 + apexFrac * 0.55), 0, Math.PI * 2)
            ctx.stroke()
            ctx.restore()
          }

          // Incandescent white-gold solar star core
          ctx.fillStyle = flail.isCloneCast ? '#E9D5FF' : '#FEF9C3'
          ctx.beginPath()
          ctx.arc(0, 0, Math.max(5, r * 0.44), 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()
        }

        // Cyclone Tempest Tornadoes (swirling stacked wind funnel rings + crackling core)
        for (const tor of tornadoesRef.current) {
          const ts = camera.worldToScreen(tor.x, tor.y)
          const remaining = Math.max(0, tor.duration - tor.timer)
          const fade = Math.min(1, Math.min(tor.timer / 0.25, remaining / 0.35))
          ctx.save()
          ctx.globalAlpha = fade

          // Ground suction vortex shadow & glow
          const grad = ctx.createRadialGradient(ts.x, ts.y, 6, ts.x, ts.y, tor.radius)
          grad.addColorStop(
            0,
            tor.isLv5 ? 'rgba(255, 215, 0, 0.36)' : 'rgba(56, 189, 248, 0.34)'
          )
          grad.addColorStop(1, 'rgba(56, 189, 248, 0)')
          ctx.fillStyle = grad
          ctx.beginPath()
          ctx.arc(ts.x, ts.y, tor.radius, 0, Math.PI * 2)
          ctx.fill()

          // Rising stacked funnel ellipses
          const rings = 5
          for (let k = 0; k < rings; k++) {
            const frac = k / (rings - 1)
            const ringR = tor.radius * (0.34 + frac * 0.62)
            const wobbleX = Math.sin(tor.timer * 14 + k * 1.4) * 5
            const ry = ts.y - k * 8.5
            ctx.strokeStyle =
              k % 2 === 0
                ? tor.isCloneCast
                  ? '#C084FC'
                  : tor.isLv5
                    ? '#FFD700'
                    : '#38BDF8'
                : '#E0F2FE'
            ctx.lineWidth = 2.6 - frac * 0.8
            const spinA = tor.timer * (8 + k * 1.6) + k
            ctx.beginPath()
            ctx.ellipse(ts.x + wobbleX, ry, ringR, ringR * 0.42, 0, spinA, spinA + Math.PI * 1.45)
            ctx.stroke()
          }

          // Orbiting wind debris streaks
          for (let d = 0; d < 6; d++) {
            const da = tor.timer * 9 + (d / 6) * Math.PI * 2
            const dr = tor.radius * (0.55 + (d % 2) * 0.3)
            const dx = ts.x + Math.cos(da) * dr
            const dy = ts.y - (d % 3) * 10 + Math.sin(da) * dr * 0.45
            ctx.fillStyle = d % 2 === 0 ? '#FFFFFF' : tor.isLv5 ? '#FDE047' : '#67E8F9'
            ctx.beginPath()
            ctx.arc(dx, dy, 2.4, 0, Math.PI * 2)
            ctx.fill()
          }
          ctx.restore()
        }

        // Falling Starfall Meteors (ground target ring + diagonal blazing sky meteor streak)
        for (const meteor of meteorsRef.current) {
          if (meteor.timer < 0) continue
          const frac = Math.min(1, meteor.timer / meteor.impactTime)
          const mp = camera.worldToScreen(meteor.targetX, meteor.targetY)
          const startX = mp.x - 160 * (1 - frac)
          const startY = mp.y - 340 * (1 - frac)
          const accent = meteor.isCloneCast
            ? '#C084FC'
            : meteor.isChronos
              ? '#67E8F9'
              : meteor.isStarforge
                ? '#FB923C'
                : meteor.isLv5
                  ? '#FFD700'
                  : '#34D399'

          ctx.save()
          // Ground impact crater preview reticle
          ctx.strokeStyle = accent
          ctx.globalAlpha = 0.35 + frac * 0.55
          ctx.lineWidth = 2.4
          ctx.beginPath()
          ctx.arc(mp.x, mp.y, meteor.radius * (0.4 + frac * 0.6), 0, Math.PI * 2)
          ctx.stroke()

          // Descending meteor sky trail
          ctx.globalAlpha = 1
          ctx.strokeStyle = accent
          ctx.lineWidth = 8
          ctx.lineCap = 'round'
          ctx.beginPath()
          ctx.moveTo(startX - 42, startY - 90)
          ctx.lineTo(startX, startY)
          ctx.stroke()

          ctx.fillStyle = '#FFFFFF'
          ctx.beginPath()
          ctx.arc(startX, startY, 10, 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()
        }

        // Descending Tempest Spheres (falling high-voltage lightning orbs + ground crash & pulse reticle)
        for (const sphere of tempestSpheresRef.current) {
          if (sphere.timer < 0) continue
          const frac = Math.min(1, sphere.timer / sphere.fallTime)
          const easeFrac = frac * frac
          const curWorldX = sphere.startX + (sphere.targetX - sphere.startX) * easeFrac
          const curWorldY = sphere.startY + (sphere.targetY - sphere.startY) * easeFrac
          const gp = camera.worldToScreen(sphere.targetX, sphere.targetY)
          const sp = camera.worldToScreen(curWorldX, curWorldY)
          const coreColor = sphere.isCloneCast
            ? '#C084FC'
            : sphere.isPairedHero
              ? '#E879F9'
              : sphere.isLv5
                ? '#FDE047'
                : '#38BDF8'
          const auraColor = sphere.isPairedHero ? '#A855F7' : '#0EA5E9'

          ctx.save()
          // Ground impact & pulse wave telegraph rings
          ctx.strokeStyle = auraColor
          ctx.globalAlpha = 0.25 + frac * 0.45
          ctx.lineWidth = 2
          ctx.setLineDash([8, 6])
          ctx.beginPath()
          ctx.arc(gp.x, gp.y, sphere.pulseRadius * (0.45 + frac * 0.55), 0, Math.PI * 2)
          ctx.stroke()
          ctx.setLineDash([])

          ctx.strokeStyle = coreColor
          ctx.globalAlpha = 0.5 + frac * 0.5
          ctx.lineWidth = 3
          ctx.beginPath()
          ctx.arc(gp.x, gp.y, sphere.impactRadius * (0.35 + frac * 0.65), 0, Math.PI * 2)
          ctx.stroke()

          // Vertical sky lightning wake above falling sphere
          ctx.globalAlpha = 0.85
          ctx.strokeStyle = coreColor
          ctx.lineWidth = 5
          ctx.beginPath()
          ctx.moveTo(sp.x - 10, sp.y - 115)
          ctx.lineTo(sp.x + 8, sp.y - 58)
          ctx.lineTo(sp.x - 6, sp.y - 24)
          ctx.lineTo(sp.x, sp.y)
          ctx.stroke()

          // Descending crackling Lightning Sphere orb
          const orbR = sphere.isPairedHero ? 26 : 21
          const orbGrad = ctx.createRadialGradient(sp.x, sp.y, 3, sp.x, sp.y, orbR * 1.65)
          orbGrad.addColorStop(0, '#FFFFFF')
          orbGrad.addColorStop(0.45, coreColor)
          orbGrad.addColorStop(0.78, auraColor)
          orbGrad.addColorStop(1, 'rgba(0, 0, 0, 0)')
          ctx.fillStyle = orbGrad
          ctx.beginPath()
          ctx.arc(sp.x, sp.y, orbR * 1.65, 0, Math.PI * 2)
          ctx.fill()

          ctx.fillStyle = '#FFFFFF'
          ctx.beginPath()
          ctx.arc(sp.x, sp.y, orbR * 0.52, 0, Math.PI * 2)
          ctx.fill()

          // Orbiting crackling tendrils on sphere
          ctx.strokeStyle = '#E0F2FE'
          ctx.lineWidth = 2
          for (let t = 0; t < 4; t++) {
            const ta = frac * 12 + (t * Math.PI) / 2
            ctx.beginPath()
            ctx.arc(sp.x, sp.y, orbR * 0.95, ta, ta + 0.95)
            ctx.stroke()
          }
          ctx.restore()
        }

        // Boss Cutscene Dimensional Rift (Devourer of Gods) OR Area Inferno Pyre Crown (Wave 15 Final Bosses)
        if (dogCutsceneRef.current?.active) {
          const cs = dogCutsceneRef.current
          const pScr = camera.worldToScreen(cs.portalX, cs.portalY)
          const tFrac = Math.min(1, cs.elapsed / cs.duration)
          const openFrac = tFrac < 0.25 ? tFrac / 0.25 : tFrac > 0.85 ? Math.max(0, (1 - tFrac) / 0.15) : 1

          ctx.save()
          if (cs.kind === 'dog') {
            const riftRx = 42 + openFrac * 86
            const riftRy = 16 + openFrac * 34

            ctx.globalAlpha = 0.88 * openFrac
            ctx.fillStyle = 'rgba(15, 23, 42, 0.92)'
            ctx.beginPath()
            ctx.ellipse(pScr.x, pScr.y, riftRx * 1.18, riftRy * 1.18, 0, 0, Math.PI * 2)
            ctx.fill()

            ctx.globalAlpha = 0.26 * openFrac
            ctx.fillStyle = cs.theme.secondaryColor
            ctx.beginPath()
            ctx.ellipse(pScr.x, pScr.y, riftRx * 1.38, riftRy * 1.38, 0, 0, Math.PI * 2)
            ctx.fill()

            ctx.globalAlpha = 0.92
            ctx.strokeStyle = cs.theme.secondaryColor
            ctx.lineWidth = 3
            ctx.beginPath()
            ctx.ellipse(pScr.x, pScr.y, riftRx, riftRy, 0, 0, Math.PI * 2)
            ctx.stroke()

            ctx.strokeStyle = cs.theme.primaryColor
            ctx.lineWidth = 2
            ctx.setLineDash([12, 8])
            ctx.lineDashOffset = -cs.elapsed * 95
            ctx.beginPath()
            ctx.ellipse(pScr.x, pScr.y, riftRx * 0.78, riftRy * 0.78, 0, 0, Math.PI * 2)
            ctx.stroke()
            ctx.setLineDash([])
          } else if (cs.kind === 'avatar_of_emptiness') {
            const bloom = 54 + openFrac * (125 + tFrac * 70)
            const pulse = 0.84 + Math.sin(cs.elapsed * 9) * 0.16
            const halo = ctx.createRadialGradient(pScr.x, pScr.y, 4, pScr.x, pScr.y, bloom * 1.8)
            halo.addColorStop(0, 'rgba(255,255,255,0.96)')
            halo.addColorStop(0.18, `${cs.theme.coreColor}D8`)
            halo.addColorStop(0.52, `${cs.theme.primaryColor}70`)
            halo.addColorStop(1, 'rgba(9,3,28,0)')
            ctx.globalAlpha = openFrac * pulse
            ctx.fillStyle = halo
            ctx.beginPath()
            ctx.arc(pScr.x, pScr.y, bloom * 1.8, 0, Math.PI * 2)
            ctx.fill()

            ctx.save()
            ctx.translate(pScr.x, pScr.y)
            for (let ray = 0; ray < 16; ray++) {
              const angle = ray * Math.PI / 8
              const inner = bloom * (ray % 2 ? 0.38 : 0.52)
              const outer = bloom * (1.12 + (ray % 3) * 0.12)
              ctx.globalAlpha = openFrac * (0.4 + 0.2 * pulse)
              ctx.strokeStyle = ray % 2 ? cs.theme.primaryColor : cs.theme.secondaryColor
              ctx.lineWidth = ray % 4 === 0 ? 4 : 2
              ctx.beginPath()
              ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner)
              ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer)
              ctx.stroke()
            }
            ctx.globalAlpha = 0.9 * openFrac
            ctx.strokeStyle = '#FFFFFF'
            ctx.lineWidth = 2.5
            ctx.beginPath()
            for (let point = 0; point < 12; point++) {
              const angle = point * Math.PI / 6
              const radius = bloom * (point % 2 ? 0.42 : 0.68)
              const x = Math.cos(angle) * radius
              const y = Math.sin(angle) * radius
              if (point === 0) ctx.moveTo(x, y)
              else ctx.lineTo(x, y)
            }
            ctx.closePath()
            ctx.stroke()
            ctx.restore()

            ctx.globalAlpha = openFrac
            ctx.fillStyle = '#FFFFFF'
            ctx.shadowColor = cs.theme.coreColor
            ctx.shadowBlur = 32 + pulse * 25
            ctx.beginPath()
            ctx.arc(pScr.x, pScr.y, 18 + pulse * 13, 0, Math.PI * 2)
            ctx.fill()
            ctx.shadowBlur = 0
          } else if (cs.kind === 'twin_hand_awakening') {
            const sealR = 64 + openFrac * (112 + tFrac * 56)
            const pulse = 0.86 + Math.sin(cs.elapsed * 14) * 0.14
            const halo = ctx.createRadialGradient(pScr.x, pScr.y, 6, pScr.x, pScr.y, sealR * 1.65)
            halo.addColorStop(0, 'rgba(255, 251, 235, 0.92)')
            halo.addColorStop(0.28, `${cs.theme.secondaryColor}99`)
            halo.addColorStop(0.62, `${cs.theme.primaryColor}66`)
            halo.addColorStop(1, 'rgba(15, 23, 42, 0)')
            ctx.globalAlpha = openFrac * pulse
            ctx.fillStyle = halo
            ctx.beginPath()
            ctx.arc(pScr.x, pScr.y, sealR * 1.65, 0, Math.PI * 2)
            ctx.fill()

            ctx.save()
            ctx.translate(pScr.x, pScr.y)
            ctx.rotate(cs.elapsed * 1.35)
            ctx.globalAlpha = 0.88 * openFrac
            ctx.strokeStyle = cs.theme.secondaryColor
            ctx.lineWidth = 3.5
            ctx.setLineDash([16, 10])
            ctx.beginPath()
            ctx.arc(0, 0, sealR, 0, Math.PI * 2)
            ctx.stroke()
            ctx.setLineDash([])

            ctx.rotate(-cs.elapsed * 2.4)
            ctx.strokeStyle = cs.theme.primaryColor
            ctx.lineWidth = 2.8
            for (let ray = 0; ray < 10; ray++) {
              const a = (ray / 10) * Math.PI * 2
              ctx.beginPath()
              ctx.moveTo(Math.cos(a) * sealR * 0.45, Math.sin(a) * sealR * 0.45)
              ctx.lineTo(Math.cos(a) * sealR * 1.24, Math.sin(a) * sealR * 1.24)
              ctx.stroke()
            }
            ctx.restore()

            if (tFrac >= 0.36 && tFrac <= 0.88) {
              for (let ring = 0; ring < 3; ring++) {
                const cycle = (cs.elapsed * 2.5 + ring * 0.33) % 1
                const roarR = Math.max(8, sealR * (0.42 + cycle * 1.75))
                ctx.save()
                ctx.globalAlpha = Math.max(0, (1 - cycle) * 0.65 * openFrac)
                ctx.strokeStyle = ring % 2 === 0 ? '#FFFBEB' : cs.theme.primaryColor
                ctx.lineWidth = Math.max(1.5, 4.5 - cycle * 2.8)
                ctx.beginPath()
                ctx.arc(pScr.x, pScr.y + 34 * camera.zoom, roarR, 0, Math.PI * 2)
                ctx.stroke()
                ctx.restore()
              }
            }
          } else if (cs.kind === 'w15_omega') {
            const coreR = 56 + openFrac * (74 + tFrac * 30)
            const corePulse = 0.9 + Math.sin(cs.elapsed * 14) * 0.1
            ctx.globalAlpha = 0.22 * openFrac * corePulse
            ctx.fillStyle = cs.theme.primaryColor
            ctx.beginPath()
            ctx.arc(pScr.x, pScr.y, coreR * 1.55, 0, Math.PI * 2)
            ctx.fill()

            ctx.save()
            ctx.translate(pScr.x, pScr.y)
            ctx.rotate(-cs.elapsed * 0.42)
            for (let ring = 0; ring < 3; ring++) {
              const ringR = coreR * (0.72 + ring * 0.22)
              ctx.globalAlpha = (0.72 - ring * 0.12) * openFrac
              ctx.strokeStyle = ring % 2 === 0 ? cs.theme.primaryColor : cs.theme.secondaryColor
              ctx.lineWidth = ring === 1 ? 3 : 2
              ctx.setLineDash(ring === 1 ? [14, 9] : [])
              ctx.beginPath()
              ctx.arc(0, 0, ringR, ring * 0.7, Math.PI * 1.55 + ring * 0.7)
              ctx.stroke()
            }
            ctx.setLineDash([])

            ctx.rotate(cs.elapsed * 0.95)
            ctx.globalAlpha = 0.88 * openFrac
            ctx.fillStyle = 'rgba(15, 23, 42, 0.78)'
            ctx.strokeStyle = cs.theme.coreColor
            ctx.lineWidth = 3
            ctx.beginPath()
            for (let side = 0; side < 8; side++) {
              const angle = (side / 8) * Math.PI * 2 - Math.PI / 8
              const px = Math.cos(angle) * coreR * 0.48
              const py = Math.sin(angle) * coreR * 0.48
              if (side === 0) ctx.moveTo(px, py)
              else ctx.lineTo(px, py)
            }
            ctx.closePath()
            ctx.fill()
            ctx.stroke()
            ctx.restore()

            const core = ctx.createRadialGradient(pScr.x, pScr.y, 2, pScr.x, pScr.y, coreR * 0.34)
            core.addColorStop(0, '#FFFFFF')
            core.addColorStop(0.42, cs.theme.coreColor)
            core.addColorStop(1, cs.theme.primaryColor)
            ctx.globalAlpha = 0.9 * openFrac
            ctx.fillStyle = core
            ctx.beginPath()
            ctx.arc(pScr.x, pScr.y, coreR * 0.34, 0, Math.PI * 2)
            ctx.fill()
          } else if (cs.kind === 'w15_seraph') {
            const sunR = 52 + openFrac * (76 + tFrac * 34)
            const pulse = 0.88 + Math.sin(cs.elapsed * 11) * 0.12
            ctx.globalAlpha = 0.18 * openFrac * pulse
            ctx.fillStyle = cs.theme.primaryColor
            ctx.beginPath()
            ctx.arc(pScr.x, pScr.y, sunR * 1.38, 0, Math.PI * 2)
            ctx.fill()

            ctx.save()
            ctx.translate(pScr.x, pScr.y)
            ctx.rotate(cs.elapsed * 0.18)
            for (let ray = 0; ray < 16; ray++) {
              const angle = (ray / 16) * Math.PI * 2
              const inner = sunR * (ray % 2 === 0 ? 0.86 : 0.98)
              const outer = sunR * (1.3 + (ray % 3) * 0.08)
              ctx.globalAlpha = 0.42 * openFrac
              ctx.strokeStyle = ray % 2 === 0 ? cs.theme.primaryColor : cs.theme.secondaryColor
              ctx.lineWidth = ray % 4 === 0 ? 3 : 1.8
              ctx.beginPath()
              ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner)
              ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer)
              ctx.stroke()
            }
            ctx.restore()

            ctx.globalAlpha = 0.85 * openFrac
            ctx.strokeStyle = cs.theme.primaryColor
            ctx.lineWidth = 3
            ctx.beginPath()
            ctx.arc(pScr.x, pScr.y, sunR, cs.elapsed * 0.22, cs.elapsed * 0.22 + Math.PI * 1.72)
            ctx.stroke()
            ctx.strokeStyle = cs.theme.secondaryColor
            ctx.lineWidth = 2
            ctx.setLineDash([8, 7])
            ctx.lineDashOffset = -cs.elapsed * 68
            ctx.beginPath()
            ctx.arc(
              pScr.x,
              pScr.y,
              sunR * 0.72,
              -cs.elapsed * 0.18,
              -cs.elapsed * 0.18 + Math.PI * 1.55
            )
            ctx.stroke()
            ctx.setLineDash([])

            const coreGradient = ctx.createRadialGradient(
              pScr.x,
              pScr.y,
              3,
              pScr.x,
              pScr.y,
              sunR * 0.58
            )
            coreGradient.addColorStop(0, '#FFFFFF')
            coreGradient.addColorStop(0.36, cs.theme.coreColor)
            coreGradient.addColorStop(1, `${cs.theme.primaryColor}00`)
            ctx.globalAlpha = 0.82 * openFrac
            ctx.fillStyle = coreGradient
            ctx.beginPath()
            ctx.arc(pScr.x, pScr.y, sunR * 0.58, 0, Math.PI * 2)
            ctx.fill()
          } else {
            // Area-specific blazing inferno / solar pyre pedestal beneath Wave 15 Boss
            const blazeR = 64 + openFrac * (68 + tFrac * 34)
            const flicker = 0.92 + Math.sin(cs.elapsed * 22) * 0.08

            ctx.globalAlpha = 0.36 * openFrac * flicker
            ctx.fillStyle = cs.theme.primaryColor
            ctx.beginPath()
            ctx.arc(pScr.x, pScr.y, blazeR * 1.35, 0, Math.PI * 2)
            ctx.fill()

            ctx.globalAlpha = 0.42 * openFrac * flicker
            ctx.fillStyle = cs.theme.secondaryColor
            ctx.beginPath()
            ctx.ellipse(pScr.x, pScr.y + 18, blazeR * 1.15, blazeR * 0.48, 0, 0, Math.PI * 2)
            ctx.fill()

            // Swirling flame petals around the awakening boss core
            const petalCount = 10
            for (let f = 0; f < petalCount; f++) {
              const fa = cs.elapsed * 3.4 + (f / petalCount) * Math.PI * 2
              const fx = pScr.x + Math.cos(fa) * (blazeR * 0.72)
              const fy = pScr.y + Math.sin(fa) * (blazeR * 0.34)
              const fh = 24 + openFrac * 26 + Math.sin(cs.elapsed * 16 + f) * 7
              ctx.globalAlpha = 0.55 * openFrac
              ctx.fillStyle = f % 2 === 0 ? cs.theme.primaryColor : cs.theme.secondaryColor
              ctx.beginPath()
              ctx.moveTo(fx, fy - fh)
              ctx.quadraticCurveTo(fx + fh * 0.42, fy - fh * 0.25, fx, fy + fh * 0.22)
              ctx.quadraticCurveTo(fx - fh * 0.42, fy - fh * 0.25, fx, fy - fh)
              ctx.fill()
            }

            ctx.globalAlpha = 0.85 * openFrac
            ctx.strokeStyle = cs.theme.coreColor
            ctx.lineWidth = 3
            ctx.beginPath()
            ctx.ellipse(pScr.x, pScr.y + 12, blazeR * 0.88, blazeR * 0.36, 0, 0, Math.PI * 2)
            ctx.stroke()
          }

          // Burst shockwave ring when second phase triggers & pre-drop surge
          if (cs.elapsed >= cs.line2Delay && cs.elapsed <= cs.line2Delay + 1.1) {
            const burstFrac = (cs.elapsed - cs.line2Delay) / 1.1
            ctx.globalAlpha = Math.max(0, 1 - burstFrac)
            ctx.strokeStyle = cs.theme.primaryColor
            ctx.lineWidth = 4
            ctx.beginPath()
            ctx.arc(pScr.x, pScr.y, 40 + burstFrac * 260, 0, Math.PI * 2)
            ctx.stroke()
          }
          if (cs.elapsed >= cs.duration - 0.85) {
            const dropFrac = Math.min(1, (cs.elapsed - (cs.duration - 0.85)) / 0.85)
            ctx.globalAlpha = 0.25 + dropFrac * 0.65
            ctx.strokeStyle = cs.theme.coreColor
            ctx.lineWidth = 5
            ctx.beginPath()
            ctx.arc(pScr.x, pScr.y, 22 + dropFrac * 180, 0, Math.PI * 2)
            ctx.stroke()
          }
          ctx.restore()
        }

        const avatarActive = enemiesRef.current.find(
          (enemy) => enemy.isAvatarOfEmptiness && enemy.isAlive
        )
        if (avatarActive && canvas) {
          const avatarAttack = avatarActive.telegraphs.find(
            (attack) => attack.kind === 'nameless_pattern' && attack.hasTriggered
          )
          drawAvatarOfEmptinessBackdrop(
            ctx,
            canvas.width,
            canvas.height,
            avatarActive.bossPhase,
            timeSurvivedRef.current,
            avatarActive.avatarDimension,
            avatarActive.avatarParadiseStarted
              ? avatarActive.avatarParadiseTimer / 8
              : 0,
            avatarAttack?.namelessPattern,
            avatarAttack?.activeTimer ?? 0,
            avatarActive.avatarDimensionShiftTimer
          )
        }

        // Enemies
        for (const enemy of enemiesRef.current) {
          enemy.draw(ctx, camera)
        }

        // Projectiles
        for (const proj of playerProjectilesRef.current) {
          proj.draw(ctx, camera)
        }

        // Autonomous Summons (Companion Robots, Temporal Echoes, Sentinel Turrets & Laser Striders)
        for (const summon of summonsRef.current) {
          summon.draw(ctx, camera, player)
        }

        // Orbiting Prism Satellite Blades (spinning emerald-gold prism chakrams around player)
        const activePrismId =
          upgradeLevelsRef.current['upg_a3_02'] > 0
            ? 'upg_a3_02'
            : 'upg_a2_05'
        const activePrismLv = upgradeLevelsRef.current[activePrismId] || 0
        const isMoltenOrbitals = activePrismId === 'upg_a3_02'
        if (activePrismLv > 0) {
          const pScr = camera.worldToScreen(player.getCenter().x, player.getCenter().y)
          const bladeCount = 1 + activePrismLv
          const orbitR = 92 + activePrismLv * 15
          const spinSpeed = 2.6 + activePrismLv * 0.38
          const baseSpin = timeSurvivedRef.current * spinSpeed
          const isLv5Prism = activePrismLv >= MAX_WEAPON_UPGRADE_LEVEL

          ctx.save()
          ctx.strokeStyle = isMoltenOrbitals
            ? isLv5Prism
              ? 'rgba(253, 224, 71, 0.4)'
              : 'rgba(249, 115, 22, 0.3)'
            : isLv5Prism
              ? 'rgba(255, 215, 0, 0.32)'
              : 'rgba(52, 211, 153, 0.25)'
          ctx.lineWidth = 1.4
          ctx.setLineDash([8, 8])
          ctx.beginPath()
          ctx.arc(pScr.x, pScr.y, orbitR, 0, Math.PI * 2)
          ctx.stroke()
          ctx.setLineDash([])

          for (let b = 0; b < bladeCount; b++) {
            const ba = baseSpin + (b / bladeCount) * Math.PI * 2
            const bx = pScr.x + Math.cos(ba) * orbitR
            const by = pScr.y + Math.sin(ba) * orbitR
            ctx.save()
            ctx.translate(bx, by)
            ctx.rotate(timeSurvivedRef.current * 14 + b)
            ctx.fillStyle = isMoltenOrbitals
              ? 'rgba(249, 115, 22, 0.38)'
              : isLv5Prism
                ? 'rgba(255, 215, 0, 0.28)'
                : 'rgba(52, 211, 153, 0.28)'
            ctx.beginPath()
            ctx.arc(0, 0, 18, 0, Math.PI * 2)
            ctx.fill()

            ctx.fillStyle = isMoltenOrbitals
              ? isLv5Prism
                ? '#FDE047'
                : '#FB923C'
              : isLv5Prism
                ? '#FFD700'
                : '#34D399'
            ctx.strokeStyle = '#FFFFFF'
            ctx.lineWidth = 1.6
            ctx.beginPath()
            for (let k = 0; k < 8; k++) {
              const ka = (k / 8) * Math.PI * 2
              const kr = k % 2 === 0 ? 15 : 6.5
              const px = Math.cos(ka) * kr
              const py = Math.sin(ka) * kr
              if (k === 0) ctx.moveTo(px, py)
              else ctx.lineTo(px, py)
            }
            ctx.closePath()
            ctx.fill()
            ctx.stroke()

            ctx.fillStyle = '#FFFFFF'
            ctx.beginPath()
            ctx.arc(0, 0, 3.6, 0, Math.PI * 2)
            ctx.fill()
            ctx.restore()
          }
          ctx.restore()
        }

        // Shield Paladin Dash Spectral Afterimages (glowing golden shield bursts)
        for (const img of dashAfterimagesRef.current) {
          const sp = camera.worldToScreen(img.x + player.width / 2, img.y + player.height / 2)
          const alpha = Math.max(0, (1 - img.timer / img.duration) * 0.65)
          const r = player.width * (0.48 + (img.timer / img.duration) * 0.25)
          ctx.save()
          ctx.globalAlpha = alpha
          ctx.fillStyle = 'rgba(250, 204, 21, 0.35)'
          ctx.beginPath()
          ctx.arc(sp.x, sp.y, r * 1.25, 0, Math.PI * 2)
          ctx.fill()
          ctx.strokeStyle = '#FEF08A'
          ctx.lineWidth = 2.6
          ctx.beginPath()
          ctx.arc(sp.x, sp.y, r, 0, Math.PI * 2)
          ctx.stroke()
          ctx.restore()
        }

        // Chrono Operative 3s Holographic Clones (50% damage attack mimic)
        for (const clone of chronoClonesRef.current) {
          const cs = camera.worldToScreen(clone.x, clone.y)
          const remainFrac = Math.max(0, 1 - clone.timer / clone.duration)
          const pulseR = 16 + Math.sin(clone.timer * 14) * 1.5
          ctx.save()
          // 3.0s countdown arc indicator
          ctx.strokeStyle = '#00F0FF'
          ctx.lineWidth = 2.5
          ctx.beginPath()
          ctx.arc(cs.x, cs.y, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * remainFrac)
          ctx.stroke()

          // Holographic violet silhouette
          ctx.globalAlpha = 0.72
          ctx.fillStyle = '#7E22CE'
          ctx.strokeStyle = '#C084FC'
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.arc(cs.x, cs.y, pulseR, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()

          ctx.fillStyle = '#E9D5FF'
          ctx.beginPath()
          ctx.arc(cs.x, cs.y, 7, 0, Math.PI * 2)
          ctx.fill()

          ctx.globalAlpha = 0.95
          ctx.font = 'bold 9px monospace'
          ctx.textAlign = 'center'
          ctx.fillStyle = '#E9D5FF'
          ctx.fillText(`${Math.max(0, clone.duration - clone.timer).toFixed(1)}s`, cs.x, cs.y - 28)
          ctx.restore()
        }

        // Player
        player.draw(ctx, camera)

        // Lifesteal Orbs (siphoned vitality with fading trails homing back to the operative)
        for (const orb of lifestealOrbsRef.current) {
          for (const tp of orb.trail) {
            if (tp.alpha <= 0) continue
            const tsp = camera.worldToScreen(tp.x, tp.y)
            ctx.globalAlpha = Math.max(0, tp.alpha) * 0.6
            ctx.fillStyle = '#4ADE80'
            ctx.beginPath()
            ctx.arc(tsp.x, tsp.y, 3.2, 0, Math.PI * 2)
            ctx.fill()
          }
          const osp = camera.worldToScreen(orb.x, orb.y)
          const orbPulse = 5.5 + Math.sin(orb.timer * 18) * 1.4
          ctx.globalAlpha = 0.4
          ctx.fillStyle = 'rgba(74, 222, 128, 0.5)'
          ctx.beginPath()
          ctx.arc(osp.x, osp.y, orbPulse * 2.4, 0, Math.PI * 2)
          ctx.fill()
          ctx.globalAlpha = 1
          const orbGrad = ctx.createRadialGradient(osp.x, osp.y, 1, osp.x, osp.y, orbPulse)
          orbGrad.addColorStop(0, '#FFFFFF')
          orbGrad.addColorStop(0.45, '#4ADE80')
          orbGrad.addColorStop(1, 'rgba(22, 163, 74, 0.1)')
          ctx.fillStyle = orbGrad
          ctx.beginPath()
          ctx.arc(osp.x, osp.y, orbPulse, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.globalAlpha = 1

        // Floating Damage Numbers (scale size & lifetime dynamically with damage dealt; crits sway & shine red)
        for (const ft of floatingTextsRef.current) {
          const sp = camera.worldToScreen(ft.x, ft.y)
          if (ft.isCrit) {
            const maxDur = ft.maxTimer ?? CRIT_CONFIG.CRIT_TEXT_DURATION
            const age = Math.max(0, maxDur - ft.timer)
            const swayAngle = computeCritTextSwayAngle(age, ft.swayPhase ?? 0)
            const popBoost = ft.popBoost ?? 0.22
            const popScale = age < 0.14 ? 1 + (1 - age / 0.14) * popBoost : 1
            const alpha = ft.timer < 0.28 ? Math.max(0, ft.timer / 0.28) : 1
            const fontSize = ft.fontSize ?? 16
            ctx.save()
            ctx.globalAlpha = alpha
            ctx.translate(sp.x, sp.y)
            ctx.rotate(swayAngle)
            ctx.scale(popScale, popScale)
            ctx.font = `bold ${fontSize}px monospace`
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.lineWidth = ft.strokeWidth ?? 3.2
            ctx.strokeStyle = 'rgba(24, 2, 10, 0.92)'
            ctx.strokeText(ft.text, 0, 0)
            ctx.fillStyle = ft.color
            ctx.fillText(ft.text, 0, 0)
            ctx.restore()
          } else {
            const maxDur = ft.maxTimer ?? CRIT_CONFIG.NORMAL_TEXT_DURATION
            const age = Math.max(0, maxDur - ft.timer)
            const popBoost = ft.popBoost ?? 0
            const popScale = popBoost > 0 && age < 0.12 ? 1 + (1 - age / 0.12) * popBoost : 1
            const alpha = ft.timer < 0.22 ? Math.max(0, ft.timer / 0.22) : 1
            const fontSize = ft.fontSize ?? 12
            ctx.save()
            ctx.globalAlpha = alpha
            ctx.translate(sp.x, sp.y)
            if (popScale !== 1) {
              ctx.scale(popScale, popScale)
            }
            ctx.font = `bold ${fontSize}px monospace`
            ctx.textAlign = 'center'
            ctx.textBaseline = 'alphabetic'
            if ((ft.strokeWidth ?? 0) > 0) {
              ctx.lineWidth = ft.strokeWidth!
              ctx.strokeStyle = 'rgba(15, 18, 28, 0.88)'
              ctx.strokeText(ft.text, 0, 0)
            }
            ctx.fillStyle = ft.color
            ctx.fillText(ft.text, 0, 0)
            ctx.restore()
          }
        }

        // Devourer of Gods destructive cutscene particles (debris shards, implosion sparks, lightning, shockwaves)
        for (const pt of dogCutsceneParticlesRef.current) {
          const frac = Math.min(1, pt.timer / pt.duration)
          const alpha = Math.max(0, 1 - frac)
          ctx.save()
          if (pt.kind === 'shard') {
            const sp = camera.worldToScreen(pt.x, pt.y)
            ctx.translate(sp.x, sp.y)
            ctx.rotate(pt.angle)
            ctx.globalAlpha = alpha * 0.95
            ctx.fillStyle = pt.color
            ctx.strokeStyle = '#FFFFFF'
            ctx.lineWidth = 1.1
            ctx.beginPath()
            ctx.moveTo(pt.size * 1.1, 0)
            ctx.lineTo(-pt.size * 0.55, pt.size * 0.55)
            ctx.lineTo(-pt.size * 0.9, 0)
            ctx.lineTo(-pt.size * 0.45, -pt.size * 0.6)
            ctx.closePath()
            ctx.fill()
            ctx.stroke()
          } else if (pt.kind === 'spark') {
            const sp = camera.worldToScreen(pt.x, pt.y)
            const tailScale = 0.032
            ctx.globalAlpha = alpha
            ctx.strokeStyle = pt.color
            ctx.lineWidth = pt.size
            ctx.lineCap = 'round'
            ctx.beginPath()
            ctx.moveTo(sp.x, sp.y)
            ctx.lineTo(sp.x - pt.vx * tailScale, sp.y - pt.vy * tailScale)
            ctx.stroke()
          } else if (pt.kind === 'shockwave') {
            const sp = camera.worldToScreen(pt.x, pt.y)
            const r = 18 + pt.maxRadius * (1 - Math.pow(1 - frac, 2.2))
            ctx.globalAlpha = alpha * 0.88
            ctx.strokeStyle = pt.color
            ctx.lineWidth = pt.lineWidth * (1 - frac * 0.45)
            ctx.beginPath()
            ctx.arc(sp.x, sp.y, r, 0, Math.PI * 2)
            ctx.stroke()
          } else if (pt.kind === 'lightning') {
            ctx.globalAlpha = alpha
            ctx.lineCap = 'round'
            ctx.lineJoin = 'round'
            ctx.strokeStyle = pt.color
            ctx.lineWidth = 4.2
            ctx.beginPath()
            pt.points.forEach((p, idx) => {
              const sp = camera.worldToScreen(p.x, p.y)
              if (idx === 0) ctx.moveTo(sp.x, sp.y)
              else ctx.lineTo(sp.x, sp.y)
            })
            ctx.stroke()
            ctx.strokeStyle = '#FFFFFF'
            ctx.lineWidth = 1.6
            ctx.stroke()
          } else if (pt.kind === 'flame') {
            const sp = camera.worldToScreen(pt.x, pt.y)
            const r = Math.max(2, pt.radius * (1 - frac * 0.68))
            const tilt = Math.atan2(pt.vy, pt.vx) + Math.PI / 2
            ctx.translate(sp.x, sp.y)
            ctx.rotate(tilt * 0.25)

            // Soft fire aura glow
            ctx.globalAlpha = alpha * 0.34
            ctx.fillStyle = pt.color
            ctx.beginPath()
            ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2)
            ctx.fill()

            // Outer flame tongue teardrop
            ctx.globalAlpha = alpha * 0.88
            ctx.fillStyle = pt.color
            ctx.beginPath()
            ctx.moveTo(0, -r * 1.75)
            ctx.quadraticCurveTo(r * 0.95, -r * 0.25, 0, r * 0.72)
            ctx.quadraticCurveTo(-r * 0.95, -r * 0.25, 0, -r * 1.75)
            ctx.closePath()
            ctx.fill()

            // White-hot inner flame core
            ctx.globalAlpha = alpha * 0.92
            ctx.fillStyle = pt.coreColor
            ctx.beginPath()
            ctx.moveTo(0, -r * 0.85)
            ctx.quadraticCurveTo(r * 0.45, -r * 0.05, 0, r * 0.38)
            ctx.quadraticCurveTo(-r * 0.45, -r * 0.05, 0, -r * 0.85)
            ctx.closePath()
            ctx.fill()
          } else if (pt.kind === 'ember') {
            const sp = camera.worldToScreen(pt.x, pt.y)
            ctx.globalAlpha = alpha * 0.42
            ctx.fillStyle = pt.color
            ctx.beginPath()
            ctx.arc(sp.x, sp.y, pt.size * 2.1, 0, Math.PI * 2)
            ctx.fill()

            ctx.globalAlpha = alpha * 0.95
            ctx.fillStyle = '#FFFFFF'
            ctx.beginPath()
            ctx.arc(sp.x, sp.y, Math.max(1, pt.size * 0.65), 0, Math.PI * 2)
            ctx.fill()
          } else if (pt.kind === 'orbit_star') {
            const sp = camera.worldToScreen(pt.x, pt.y)
            const twinkle = 0.72 + Math.sin(pt.timer * 22 + pt.angle) * 0.28
            const radius = pt.size * (0.7 + (1 - frac) * 0.45)
            ctx.translate(sp.x, sp.y)
            ctx.rotate(pt.angle * 1.4)
            ctx.globalAlpha = alpha * twinkle
            ctx.shadowColor = pt.color
            ctx.shadowBlur = 12
            ctx.fillStyle = pt.color
            ctx.beginPath()
            ctx.moveTo(0, -radius * 1.8)
            ctx.lineTo(radius * 0.32, -radius * 0.32)
            ctx.lineTo(radius * 1.8, 0)
            ctx.lineTo(radius * 0.32, radius * 0.32)
            ctx.lineTo(0, radius * 1.8)
            ctx.lineTo(-radius * 0.32, radius * 0.32)
            ctx.lineTo(-radius * 1.8, 0)
            ctx.lineTo(-radius * 0.32, -radius * 0.32)
            ctx.closePath()
            ctx.fill()
            ctx.shadowBlur = 0
            ctx.fillStyle = '#FFFFFF'
            ctx.globalAlpha = alpha * twinkle * 0.86
            ctx.beginPath()
            ctx.arc(0, 0, Math.max(1.2, radius * 0.25), 0, Math.PI * 2)
            ctx.fill()
          }
          ctx.restore()
        }

        if (hasWorldTransform) {
          ctx.restore()
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        ctx.globalAlpha = 1
        ctx.globalCompositeOperation = 'source-over'

        const thanatosRadar = enemiesRef.current.find((enemy) =>
          enemy.exoMech?.role === 'thanatos' && !enemy.exoMech.withdrawn && enemy.isAlive
        )
        const radarState = thanatosRadar?.exoMech
        const radarBounds = thanatosRadar?.arenaBounds
        if (radarState && radarBounds) {
          const radarWidth = canvas.width < 600 ? 126 : 154
          const radarHeight = canvas.width < 600 ? 82 : 100
          const radarX = canvas.width - radarWidth - 16
          const radarY = 18
          const plotX = radarX + 9
          const plotY = radarY + 24
          const plotWidth = radarWidth - 18
          const plotHeight = radarHeight - 33
          ctx.save()
          ctx.fillStyle = 'rgba(5, 10, 22, 0.82)'
          ctx.fillRect(radarX, radarY, radarWidth, radarHeight)
          ctx.strokeStyle = 'rgba(248, 113, 113, 0.72)'
          ctx.lineWidth = 1.5
          ctx.strokeRect(radarX, radarY, radarWidth, radarHeight)
          ctx.fillStyle = '#fecaca'
          ctx.font = '700 10px system-ui, sans-serif'
          ctx.textAlign = 'left'
          ctx.textBaseline = 'middle'
          ctx.fillText('THANATOS RADAR', radarX + 9, radarY + 12)
          ctx.fillStyle = 'rgba(18, 31, 49, 0.9)'
          ctx.fillRect(plotX, plotY, plotWidth, plotHeight)
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)'
          ctx.lineWidth = 0.75
          ctx.beginPath()
          ctx.moveTo(plotX + plotWidth / 2, plotY)
          ctx.lineTo(plotX + plotWidth / 2, plotY + plotHeight)
          ctx.moveTo(plotX, plotY + plotHeight / 2)
          ctx.lineTo(plotX + plotWidth, plotY + plotHeight / 2)
          ctx.stroke()
          if (radarState.segments.length > 0) {
            ctx.beginPath()
            for (let index = 0; index < radarState.segments.length; index++) {
              const segment = radarState.segments[index]
              const sx = plotX + ((segment.x - radarBounds.left) / radarBounds.width) * plotWidth
              const sy = plotY + ((segment.y - radarBounds.top) / radarBounds.height) * plotHeight
              if (index === 0) ctx.moveTo(sx, sy)
              else ctx.lineTo(sx, sy)
            }
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)'
            ctx.lineWidth = Math.max(1, canvas.width / 1000)
            ctx.stroke()
            for (const segment of radarState.segments) {
              const sx = plotX + ((segment.x - radarBounds.left) / radarBounds.width) * plotWidth
              const sy = plotY + ((segment.y - radarBounds.top) / radarBounds.height) * plotHeight
              ctx.fillStyle = segment.open ? '#fb4f60' : 'rgba(103, 167, 180, 0.72)'
              ctx.shadowColor = segment.open ? '#ef4444' : 'transparent'
              ctx.shadowBlur = segment.open ? 6 : 0
              ctx.beginPath()
              ctx.arc(sx, sy, segment.open ? 2.4 : 1.25, 0, Math.PI * 2)
              ctx.fill()
            }
          }
          const playerCenter = player.getCenter()
          const playerX = plotX + ((playerCenter.x - radarBounds.left) / radarBounds.width) * plotWidth
          const playerY = plotY + ((playerCenter.y - radarBounds.top) / radarBounds.height) * plotHeight
          ctx.shadowColor = '#ffffff'
          ctx.shadowBlur = 6
          ctx.fillStyle = '#ffffff'
          ctx.beginPath()
          ctx.arc(playerX, playerY, 3, 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()
        }

        const exoBanner = exoSpawnBannerRef.current
        if (exoBanner) {
          const bannerAge = timeSurvivedRef.current - exoBanner.startedAt
          if (bannerAge <= 3.1) {
            drawExoSpawnBanner(
              ctx, canvas.width, canvas.height,
              exoBanner.title, exoBanner.subtitle, exoBanner.accent, bannerAge
            )
          } else {
            exoSpawnBannerRef.current = null
          }
        }

        // Screen-space atmospheric vignette & impact flash during boss cutscene / final drop
        if (dogCutsceneRef.current?.active) {
          const cs = dogCutsceneRef.current
          const tFrac = Math.min(1, cs.elapsed / cs.duration)
          const openFrac =
            tFrac < 0.25 ? tFrac / 0.25 : tFrac > 0.9 ? Math.max(0.25, (1 - tFrac) / 0.1) : 1
          const shakePulse = Math.min(1, activeShake.intensity / 14)
          ctx.save()
          const edgeGlow = ctx.createRadialGradient(
            canvas.width / 2,
            canvas.height / 2,
            Math.min(canvas.width, canvas.height) * 0.28,
            canvas.width / 2,
            canvas.height / 2,
            Math.max(canvas.width, canvas.height) * 0.74
          )
          edgeGlow.addColorStop(0, 'rgba(0, 0, 0, 0)')
          edgeGlow.addColorStop(
            0.75,
            cs.theme.vignetteInnerRgba.replace(/1\)$/, `${((0.24 + shakePulse * 0.18) * openFrac).toFixed(3)})`)
          )
          edgeGlow.addColorStop(
            1,
            cs.theme.vignetteOuterRgba.replace(/1\)$/, `${((0.2 + shakePulse * 0.22) * openFrac).toFixed(3)})`)
          )
          ctx.fillStyle = edgeGlow
          ctx.fillRect(0, 0, canvas.width, canvas.height)
          ctx.restore()
        }
        if (activeShake.flashAlpha > 0.01) {
          const flashTheme =
            dogCutsceneRef.current?.theme ?? dogPostDropRef.current?.theme ?? DEVOURER_CUTSCENE_THEME
          ctx.save()
          ctx.globalAlpha = activeShake.flashAlpha
          ctx.fillStyle = dogPostDropRef.current ? flashTheme.flashDropColor : flashTheme.flashBuildColor
          ctx.fillRect(0, 0, canvas.width, canvas.height)
          ctx.restore()
        }
        if (malakorCrashStateRef.current) {
          const crashState = malakorCrashStateRef.current
          if (crashState.flashElapsed < 0.24) {
            const flashAlpha = Math.max(0, 1 - crashState.flashElapsed / 0.24) * 0.32
            ctx.save()
            ctx.globalAlpha = flashAlpha
            ctx.fillStyle = crashState.flashElapsed < 0.08 ? '#FFFBEB' : '#F43F5E'
            ctx.fillRect(0, 0, canvas.width, canvas.height)
            ctx.restore()
          }
          if (crashState.zoomActive) {
            const tFrac = Math.min(1, crashState.zoomElapsed / Math.max(0.01, crashState.zoomDuration))
            const vigAlpha =
              tFrac < 0.22 ? tFrac / 0.22 : tFrac > 0.8 ? Math.max(0, (1 - tFrac) / 0.2) : 1
            ctx.save()
            const edgeGlow = ctx.createRadialGradient(
              canvas.width / 2,
              canvas.height / 2,
              Math.min(canvas.width, canvas.height) * 0.26,
              canvas.width / 2,
              canvas.height / 2,
              Math.max(canvas.width, canvas.height) * 0.74
            )
            edgeGlow.addColorStop(0, 'rgba(0, 0, 0, 0)')
            edgeGlow.addColorStop(0.75, `rgba(127, 29, 29, ${(0.24 * vigAlpha).toFixed(3)})`)
            edgeGlow.addColorStop(1, `rgba(15, 10, 26, ${(0.48 * vigAlpha).toFixed(3)})`)
            ctx.fillStyle = edgeGlow
            ctx.fillRect(0, 0, canvas.width, canvas.height)
            ctx.restore()
          }
        }
      }

      const finale = inferoFinaleRef.current
      if (finale && inferoWhiteOverlayRef.current && gameStateRef.current === 'playing') {
        if (finale.fadeBackElapsed === null) {
          inferoWhiteOverlayRef.current.style.opacity = String(finale.boss.inferoDesperationWhiteOpacity)
          if (finale.boss.pendingInferoDesperationCompletion) {
            // Present at least one fully white frame before any death rewards or victory.
            if (!finale.whitePresented) {
              finale.whitePresented = true
            } else if (finale.boss.completeInferoDesperation()) {
              playerRef.current!.isInvulnerable = true
              playerRef.current!.invulnerabilityTimer = Math.max(
                playerRef.current!.invulnerabilityTimer, 1
              )
              finale.fadeBackElapsed = 0
              handleEnemyDefeat(finale.boss)
            }
          }
        } else {
          finale.fadeBackElapsed += deltaTime
          inferoWhiteOverlayRef.current.style.opacity = String(Math.max(0, 1 - finale.fadeBackElapsed / 0.42))
          if (finale.fadeBackElapsed >= 0.42) {
            inferoFinaleRef.current = null
            if (finale.boss.isFinalBoss && !bossRushRunRef.current && !bossPracticeRunRef.current) {
              setEngineState('victory_choice')
            }
          }
        }
      }
      rafId = requestAnimationFrame(frame)
    }

    rafId = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(rafId)
    }
  }, [pickLevelUpOptions, setEngineState, spawnEnemyForWave, toast, triggerEndGame])

  const applyUpgradeSelection = useCallback(
    (upgradeId: string) => {
      if (upgradeId === 'heal_instead') {
        const player = playerRef.current
        if (player) {
          const healAmount = Math.max(15, Math.round(player.maxHealth * 0.4))
          const beforeHp = player.health
          if (player.health < player.maxHealth) {
            player.heal(healAmount)
            const gained = Math.max(1, Math.round(player.health - beforeHp))
            setHealth(player.health)
            toast.success(`Emergency Repair: Restored +${gained} HP`)
            floatingTextsRef.current.push({
              x: player.getCenter().x,
              y: player.y - 14,
              text: `+${gained} HP`,
              color: '#34D399',
              timer: 0.9
            })
          } else {
            player.maxHealth += 5
            player.health = player.maxHealth
            setMaxHealth(player.maxHealth)
            setHealth(player.health)
            toast.success('Hull Reinforced: +5 Max HP')
            floatingTextsRef.current.push({
              x: player.getCenter().x,
              y: player.y - 14,
              text: '+5 MAX HP',
              color: '#34D399',
              timer: 0.9
            })
          }
          const pc = player.getCenter()
          attackEffectsRef.current.push({
            kind: 'heal_wave',
            x: pc.x,
            y: pc.y,
            radius: 120,
            timer: 0,
            duration: 0.45
          })
          playSoundRef.current('coin')
        }
      } else if (upgradeId === 'overclock_surge') {
        const player = playerRef.current
        if (player) {
          player.heal(Math.max(10, player.maxHealth * 0.5))
          setHealth(player.health)
          const pc = player.getCenter()
          explosionsRef.current.push({
            x: pc.x,
            y: pc.y,
            radius: 320,
            timer: 0,
            duration: 0.45,
            color: 'rgba(255, 215, 0, 0.55)'
          })
          toast.success('Overclock Core Surge activated!')
        }
      } else if (parseEvolutionUpgradeCardId(upgradeId)) {
        const evoId = parseEvolutionUpgradeCardId(upgradeId)!
        const evo = WEAPON_EVOLUTIONS.find((entry) => entry.id === evoId)
        if (evo) {
          claimedEvolutionIdsRef.current.add(evo.id)
          const activeEvolutions = getActiveWeaponEvolutions(
            upgradeLevelsRef.current,
            claimedEvolutionIdsRef.current
          )
          activeEvolutionIdsRef.current = new Set(activeEvolutions.map((entry) => entry.id))
          setActiveEvolutionNames(activeEvolutions.map((entry) => entry.name))
          toast.success(`OVERDRIVE EVOLUTION UNLOCKED: ${evo.name}!`)
          if (playerRef.current) {
            const pcNow = playerRef.current.getCenter()
            floatingTextsRef.current.push({
              x: pcNow.x,
              y: playerRef.current.y - 26,
              text: `EVOLUTION: ${evo.name.toUpperCase()}!`,
              color: evo.accentColor || '#E879F9',
              timer: 1.6
            })
            explosionsRef.current.push({
              x: pcNow.x,
              y: pcNow.y,
              radius: 260,
              timer: 0,
              duration: 0.48,
              color: evo.accentColor || '#E879F9'
            })
          }
        }
      } else {
        const starOverrides =
          equippedWeaponIdRef.current && equippedWeaponStarsRef.current > 0
            ? { [equippedWeaponIdRef.current]: equippedWeaponStarsRef.current }
            : undefined
        const selected = [
          ...seedUpgrades,
          ...AREA_TWO_UPGRADES,
          ...AREA_THREE_UPGRADES,
          ...AREA_FOUR_UPGRADES,
          ...UNIVERSAL_CRIT_UPGRADES,
          ...shopWeaponsAsUpgrades(starOverrides, itemOverclockRef.current)
        ].find((u) => u.id === upgradeId)
        if (selected) {
          const prevLv = upgradeLevelsRef.current[selected.id] || 0
          const nextLv = Math.min(MAX_WEAPON_UPGRADE_LEVEL, prevLv + 1)
          upgradeLevelsRef.current[selected.id] = nextLv
          if (selected.id === 'upg_a3_04' && playerRef.current) {
            const player = playerRef.current
            player.maxHealth += 12
            player.heal(12)
            setMaxHealth(player.maxHealth)
            setHealth(player.health)
          }
          if (selected.id === 'upg_a4_04' && playerRef.current) {
            const tempCapBonuses = getTemporalCapacitorBonuses(upgradeLevelsRef.current)
            playerRef.current.speed =
              baseHeroSpeedRef.current *
              (equippedBonusesRef.current.speedMultiplier +
                masteryBonusesRef.current.speedMultiplier +
                skillTreeBonusesRef.current.speedMultiplierBonus +
                tempCapBonuses.speedMultiplierBonus)
          }
          const nextStats = getUpgradeLevelStats(selected.damage, selected.cooldown_s, nextLv)

          const nextShieldCooldown = isShieldUpgradeId(selected.id)
            ? getShieldUpgradeCooldownSeconds(selected.id, nextLv, nextStats.cooldown_s)
            : nextStats.cooldown_s
          let targetUpgrade = activeUpgradesRef.current.find((u) => u.id === selected.id)
          if (!targetUpgrade) {
            targetUpgrade = {
              ...selected,
              damage: nextStats.damage,
              cooldown_s: nextShieldCooldown
            }
            activeUpgradesRef.current.push(targetUpgrade)
            upgradeCooldownsRef.current[targetUpgrade.id] = 0.05
            syncSummonsForUpgrade(targetUpgrade, playerRef.current, nextLv)
            toast.success(`Equipped: ${targetUpgrade.name} (Lv.${nextLv})`)
          } else {
            targetUpgrade.damage = nextStats.damage
            targetUpgrade.cooldown_s = nextShieldCooldown
            syncSummonsForUpgrade(targetUpgrade, playerRef.current, nextLv)
            if (nextLv >= MAX_WEAPON_UPGRADE_LEVEL) {
              toast.success(`OVERDRIVE EVOLVED: ${targetUpgrade.name} (LV 5 MAX)!`)
            } else {
              toast.success(`Upgraded: ${targetUpgrade.name} → Lv.${nextLv}`)
            }
          }

          if (selected.id === 'upg_crit_02' && playerRef.current) {
            for (const activeUpg of activeUpgradesRef.current) {
              if (
                activeUpg.id === 'upg_01' ||
                activeUpg.id === 'upg_14' ||
                activeUpg.id === 'upg_20' ||
                activeUpg.id === 'upg_a3_06' ||
                activeUpg.id === 'upg_a2_02' ||
                activeUpg.id === 'upg_a4_02' ||
                activeUpg.id === 'wpn_grim_reaper' ||
                activeUpg.id === 'wpn_starheart_wisp' ||
                activeUpg.id === 'wpn_aegis_drone_core' ||
                activeUpg.id === 'wpn_void_serpent_sigil' ||
                activeUpg.id === 'wpn_celestial_leviathan' ||
                activeUpg.id === 'wpn_cinder_hound_pack' ||
                activeUpg.id === 'wpn_crafted_forge_juggernaut' ||
                activeUpg.id === 'wpn_crafted_astral_choir'
              ) {
                syncSummonsForUpgrade(
                  activeUpg,
                  playerRef.current,
                  upgradeLevelsRef.current[activeUpg.id] || 1
                )
              }
            }
          }

          const readyEvolutions = getEligibleUnclaimedEvolutions(
            upgradeLevelsRef.current,
            claimedEvolutionIdsRef.current
          )
          for (const evo of readyEvolutions) {
            if (!notifiedReadyEvolutionIdsRef.current.has(evo.id)) {
              notifiedReadyEvolutionIdsRef.current.add(evo.id)
              toast.success(`Evolution Ready: ${evo.name} — pick its upgrade card on level-up!`)
              if (playerRef.current) {
                const pcNow = playerRef.current.getCenter()
                floatingTextsRef.current.push({
                  x: pcNow.x,
                  y: playerRef.current.y - 26,
                  text: `EVOLUTION CARD UNLOCKED: ${evo.name.toUpperCase()}!`,
                  color: '#E879F9',
                  timer: 1.6
                })
              }
            }
          }
          const activeEvolutions = getActiveWeaponEvolutions(
            upgradeLevelsRef.current,
            claimedEvolutionIdsRef.current
          )
          activeEvolutionIdsRef.current = new Set(activeEvolutions.map((evo) => evo.id))
          setActiveEvolutionNames(activeEvolutions.map((evo) => evo.name))

          syncPlayerMountedWeapons(playerRef.current)
          setActiveUpgradeNames(
            activeUpgradesRef.current.map((u) => {
              const lv = upgradeLevelsRef.current[u.id] || 1
              return lv >= MAX_WEAPON_UPGRADE_LEVEL ? `${u.name} Lv.5 ★` : `${u.name} Lv.${lv}`
            })
          )
        }
      }
    },
    [syncPlayerMountedWeapons, syncSummonsForUpgrade, toast]
  )

  const handleLevelUpSelect = useCallback(
    (upgradeId: string) => {
      applyUpgradeSelection(upgradeId)
      playSoundRef.current('upgrade')
      pendingLevelUpsRef.current = Math.max(0, pendingLevelUpsRef.current - 1)
      if (pendingLevelUpsRef.current > 0) {
        setLevelUpOptions(pickLevelUpOptions())
        setEngineState('levelup')
      } else {
        setEngineState('playing')
      }
    },
    [applyUpgradeSelection, pickLevelUpOptions, setEngineState]
  )

  const handleRerollLevelUp = useCallback(() => {
    if (rerollsRemainingRef.current <= 0) return
    rerollsRemainingRef.current -= 1
    setRerollsRemaining(rerollsRemainingRef.current)
    const currentIds = new Set(levelUpOptions.map((opt) => opt.id))
    setLevelUpOptions(pickLevelUpOptions(currentIds))
    playSoundRef.current('select')
  }, [levelUpOptions, pickLevelUpOptions])

  const handleBanishLevelUp = useCallback(
    (upgradeId: string) => {
      if (banishesRemainingRef.current <= 0 || upgradeId === 'overclock_surge') return
      banishedUpgradeIdsRef.current.add(upgradeId)
      banishesRemainingRef.current -= 1
      setBanishesRemaining(banishesRemainingRef.current)
      setLevelUpOptions(pickLevelUpOptions())
      playSoundRef.current('select')
    },
    [pickLevelUpOptions]
  )

  const handleRerollBossRushBreak = useCallback(() => {
    if (rerollsRemainingRef.current <= 0) return
    rerollsRemainingRef.current -= 1
    setRerollsRemaining(rerollsRemainingRef.current)
    const currentIds = new Set(bossRushBreakOptions.map((opt) => opt.id))
    setBossRushBreakOptions(pickLevelUpOptions(currentIds))
    playSoundRef.current('select')
  }, [bossRushBreakOptions, pickLevelUpOptions])

  const handleBossRushIntermissionSelect = useCallback(
    (upgradeId: string) => {
      applyUpgradeSelection(upgradeId)
      const nextStage = Math.min(BOSS_RUSH_TOTAL_STAGES, bossRushStageRef.current + 1)
      const nextSpec = getBossRushStage(nextStage)
      if (!nextSpec) {
        triggerEndGame(true)
        return
      }
      bossRushStageRef.current = nextStage
      setBossRushStage(nextStage)
      setBossRushIntermissionInfo(null)
      const nextArea = getAreaById(nextSpec.areaId)
      areaRef.current = nextArea
      setBossRushStageAreaName(nextArea.name)
      waveRef.current = nextSpec.wave
      setWave(nextSpec.wave)
      waveElapsedRef.current = 0
      spawnAccumulatorRef.current = 0
      bossSpawnedWaveRef.current = nextSpec.wave
      finalBossSpawnedRef.current = nextStage === 3 || nextStage === 5 || nextStage === 7
      enemiesRef.current = []
      playerProjectilesRef.current = []
      attackEffectsRef.current = []
      explosionsRef.current = []
      voidVorticesRef.current = []
      burnZonesRef.current = []

      const player = playerRef.current
      const canvas = canvasRef.current
      const cam = cameraRef.current
      if (player) {
        player.x = ARENA_SIZE / 2 - player.width / 2
        player.y = ARENA_SIZE / 2 - player.height / 2
        player.isInvulnerable = true
        player.invulnerabilityTimer = 0.85
        const isRoamingFinalBoss =
          (nextArea.id === 'astral_citadel' || nextArea.id === 'chronos_singularity') &&
          nextSpec.wave === 20
        if (!isRoamingFinalBoss && canvas) {
          const aw = canvas.width
          const ah = canvas.height
          const pcNow = player.getCenter()
          const left = Math.max(24, Math.min(ARENA_SIZE - aw - 24, pcNow.x - aw / 2))
          const top = Math.max(24, Math.min(ARENA_SIZE - ah - 24, pcNow.y - ah / 2))
          bossArenaRef.current = { left, top, width: aw, height: ah }
          const bossAnchorX = left + aw / 2
          const bossAnchorY = top + Math.max(210, Math.round(ah * 0.27))
          if (Math.hypot(pcNow.x - bossAnchorX, pcNow.y - bossAnchorY) < 130) {
            player.y = Math.min(top + ah - player.height - 40, bossAnchorY + 185)
          }
        } else {
          bossArenaRef.current = null
        }
        if (cam && canvas) {
          cam.x = player.x - canvas.width / 2
          cam.y = player.y - canvas.height / 2
        }
      }

      setDevRunStatus({ isInRun: true, currentWave: nextSpec.wave, areaId: nextArea.id })
      spawnEnemyForWave(nextSpec.wave, true)
      playSoundRef.current('upgrade')
      setEngineState('playing')
    },
    [applyUpgradeSelection, setEngineState, spawnEnemyForWave, triggerEndGame]
  )

  const handlePauseToggle = useCallback(() => {
    if (gameStateRef.current === 'playing') {
      pauseMusicRef.current()
      setEngineState('paused')
    } else if (gameStateRef.current === 'paused') {
      resumeMusicRef.current()
      setEngineState('playing')
    }
  }, [setEngineState])

  const handleContinueEndless = useCallback(() => {
    setSelectedEndlessModifiers([])
    setEngineState('endless_setup')
  }, [setEngineState])

  const handleStartEndless = useCallback(() => {
    const modifiers = [...selectedEndlessModifiers]
    endlessModifiersRef.current = modifiers
    setActiveEndlessModifiers(modifiers)

    const player = playerRef.current
    const endlessStartWave = getAreaMaxWave(areaRef.current.id) + 1
    endlessModeRef.current = true
    dogBossActiveRef.current = false
    setIsEndlessMode(true)
    bossArenaRef.current = null
    enemiesRef.current = []
    waveRef.current = endlessStartWave
    waveElapsedRef.current = 0
    breatherElapsedRef.current = 0
    isBreatherRef.current = false
    rangedSpawnedInWaveRef.current = 0
    spawnAccumulatorRef.current = 0
    endlessHazardTimerRef.current = 0
    endlessHazardRef.current = null
    waveTookDamageRef.current = false
    setWave(waveRef.current)
    setDevRunStatus({ currentWave: waveRef.current })
    setIsBreather(false)
    setWaveTimeRemaining(WAVE_CONFIG.WAVE_DURATION_SECONDS)

    if (player) {
      player.heal(player.maxHealth)
      player.healingMultiplier = modifiers.includes('scarce_repairs')
        ? ENDLESS_SCARCE_HEALING_MULTIPLIER
        : 1
      player.isInvulnerable = true
      player.invulnerabilityTimer = 2.0
      setHealth(player.health)
    }

    const waveCfg = getWaveSpawnConfig(waveRef.current, timeSurvivedRef.current)
    for (
      let i = 0;
      i < waveCfg.waveBurst && enemiesRef.current.length < waveCfg.maxActiveEnemies;
      i++
    ) {
      spawnEnemyForWave(waveRef.current, false, false)
    }

    setEngineState('playing')
    playMusicRef.current('gameplay')
    playSoundRef.current('wave')
    toast.success(
      modifiers.length > 0
        ? `ENDLESS MODE ENGAGED with ${modifiers.length} modifier${modifiers.length === 1 ? '' : 's'}! Wave ${endlessStartWave}+ unlocked.`
        : `ENDLESS MODE ENGAGED! Wave ${endlessStartWave}+ unlocked — bosses arrive every 5 waves!`
    )
  }, [selectedEndlessModifiers, setEngineState, spawnEnemyForWave, toast])

  const toggleSelectedEndlessModifier = (modifierId: EndlessModifierId) => {
    setSelectedEndlessModifiers((current) =>
      current.includes(modifierId)
        ? current.filter((id) => id !== modifierId)
        : [...current, modifierId]
    )
  }

  const setTouchVector = (x: number, y: number) => {
    touchDirRef.current = { x, y }
  }

  const heroSignatureAbility = getHeroSignatureAbility(selectedHeroId)

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[calc(100vh-116px)] min-h-[540px] bg-slate-carbon border border-gray-700 rounded-xl overflow-hidden select-none"
    >
      <GameCanvas ref={canvasRef} />
      <YouTubeBossMusicPlayer />
      <div
        ref={inferoWhiteOverlayRef}
        aria-hidden="true"
        data-testid="infero-whiteout"
        className="pointer-events-none absolute inset-0 z-[100] bg-white"
        style={{ opacity: 0 }}
      />

      {gameState === 'menu' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/90 z-30 p-6 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-cyan-accent mb-4">
            SWARM PROTOCOL: SURVIVOR
          </h2>
          <p className="text-gray-300 mb-6">
            WASD / Arrow Keys to move • Auto-weapons engage nearest hostiles
          </p>
          <button
            onClick={initRun}
            className="px-8 py-4 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-bold text-lg rounded-lg transition-colors"
          >
            DEPLOY INTO ARENA
          </button>
        </div>
      )}

      {(gameState === 'playing' || gameState === 'paused' || gameState === 'levelup' || gameState === 'boss_rush_break') && (
        <HUD
          score={score}
          coins={coins}
          xp={xp}
          xpToNext={getXpForNextLevel(level)}
          level={level}
          health={health}
          maxHealth={maxHealth}
          wave={wave}
          maxWave={
            dailyChallengeRunRef.current
              ? DAILY_CHALLENGE_MAX_WAVE
              : getAreaMaxWave(areaRef.current.id)
          }
          time={timeSurvived}
          enemiesDefeated={enemiesDefeated}
          waveTimeRemaining={waveTimeRemaining}
          isBreather={isBreather}
          isEndless={isEndlessMode}
          heroName={heroName}
          heroAbilityTag={heroAbilityTag}
          hasSpaceDash={hasSpaceDash}
          dashCooldown={dashCooldown}
          areaName={
            dailyChallengeRunRef.current
              ? dailyChallengeSpecRef.current.codename
              : bossRushRunRef.current
                ? bossRushStageAreaName
                : activeArea.name
          }
          dailyChallengeTitle={
            dailyChallengeRunRef.current ? dailyChallengeSpecRef.current.codename : undefined
          }
          dailyDateKey={
            dailyChallengeRunRef.current ? dailyChallengeSpecRef.current.dateKey : undefined
          }
          difficultyName={activeDifficulty.name}
          difficultyCoinLabel={formatDifficultyCoinLabel(activeDifficulty)}
          activeUpgrades={activeUpgradeNames}
          activeModifiers={
            dailyChallengeRunRef.current
              ? dailyChallengeSpecRef.current.modifiers.map((m) => m.name)
              : ENDLESS_MODIFIERS.filter((modifier) =>
                  activeEndlessModifiers.includes(modifier.id)
                ).map((modifier) => modifier.name)
          }
          activeEvolutions={activeEvolutionNames}
          shieldActive={shieldActive}
          equippedRelicName={equippedRelicName}
          relicCooldown={relicCooldown}
          bossRushStage={bossRushRunRef.current ? bossRushStage : undefined}
          bossRushTotalStages={BOSS_RUSH_TOTAL_STAGES}
          activeBoss={activeBossHud}
          onPause={handlePauseToggle}
        />
      )}

      {/* Boss Entrance Cutscene Presentation: Dialogue Banner (DoG) OR Flashing Top & Bottom Warning Strips (Wave 15 Area 1/2) */}
      {gameState === 'playing' && dogCutsceneUi?.active && dogCutsceneUi.theme.presentation === 'dialogue' && (
        <div
          className="pointer-events-none fixed inset-x-0 bottom-12 sm:bottom-16 z-30 flex justify-center px-4 transition-opacity duration-300"
          style={{ opacity: dogCutsceneUi.opacity }}
          role="status"
          aria-live="assertive"
        >
          <div
            className={`max-w-2xl w-full bg-slate-950/90 border rounded-xl px-6 py-4 text-center ${dogCutsceneUi.theme.borderClass}`}
          >
            <div
              className={`text-[11px] font-mono uppercase tracking-[0.28em] mb-1.5 ${dogCutsceneUi.theme.speakerClass}`}
            >
              {dogCutsceneUi.theme.speaker}
            </div>
            <p
              className={`text-lg sm:text-2xl font-black tracking-[0.14em] ${dogCutsceneUi.theme.line1Class}`}
            >
              {dogCutsceneUi.theme.line1}
            </p>
            {dogCutsceneUi.showSecondLine && (
              <p
                className={`mt-1.5 text-sm sm:text-lg font-extrabold tracking-[0.1em] ${dogCutsceneUi.theme.line2Class}`}
              >
                {dogCutsceneUi.theme.line2}
              </p>
            )}
          </div>
        </div>
      )}

      {gameState === 'playing' && dogCutsceneUi?.active && dogCutsceneUi.theme.presentation === 'warning' && (
        <div
          className="pointer-events-none fixed inset-0 z-40 flex flex-col justify-between transition-opacity duration-200"
          style={{ opacity: dogCutsceneUi.opacity }}
          role="status"
          aria-live="assertive"
        >
          {(['top', 'bottom'] as const).map((edge) => (
            <div
              key={edge}
              className={`relative w-full overflow-hidden bg-slate-950/92 animate-boss-warning-flash ${
                edge === 'top' ? 'border-b-2' : 'border-t-2'
              } ${dogCutsceneUi.theme.borderClass}`}
            >
              <div
                className="h-2 w-full opacity-90"
                style={{
                  backgroundImage: `repeating-linear-gradient(-45deg, ${dogCutsceneUi.theme.stripeHex}, ${dogCutsceneUi.theme.stripeHex} 14px, rgba(15, 23, 42, 0.96) 14px, rgba(15, 23, 42, 0.96) 28px)`
                }}
              />
              <div className="relative py-2.5 sm:py-3 px-4 flex flex-col items-center justify-center text-center">
                <div
                  className="pointer-events-none absolute inset-y-0 left-0 w-1/3 opacity-25 animate-boss-warning-sweep"
                  style={{
                    background: `linear-gradient(90deg, transparent, ${dogCutsceneUi.theme.primaryColor}, transparent)`
                  }}
                />
                <div className="relative z-10 flex items-center justify-center gap-2.5 sm:gap-4">
                  <span
                    className={`text-base sm:text-xl font-black ${dogCutsceneUi.theme.line1Class}`}
                    aria-hidden="true"
                  >
                    ⚠
                  </span>
                  <span
                    className={`text-sm sm:text-xl font-black uppercase tracking-[0.2em] ${dogCutsceneUi.theme.line1Class}`}
                  >
                    {dogCutsceneUi.theme.warningTitle}
                  </span>
                  <span
                    className={`text-base sm:text-xl font-black ${dogCutsceneUi.theme.line1Class}`}
                    aria-hidden="true"
                  >
                    ⚠
                  </span>
                </div>
                <div
                  className={`relative z-10 mt-0.5 text-[10px] sm:text-xs font-mono font-bold uppercase tracking-[0.26em] ${dogCutsceneUi.theme.line2Class}`}
                >
                  {dogCutsceneUi.showSecondLine
                    ? dogCutsceneUi.theme.warningCriticalText
                    : dogCutsceneUi.theme.warningSubtitle}
                </div>
              </div>
              <div
                className="h-2 w-full opacity-90"
                style={{
                  backgroundImage: `repeating-linear-gradient(-45deg, ${dogCutsceneUi.theme.stripeHex}, ${dogCutsceneUi.theme.stripeHex} 14px, rgba(15, 23, 42, 0.96) 14px, rgba(15, 23, 42, 0.96) 28px)`
                }}
              />
            </div>
          ))}
        </div>
      )}

      {gameState === 'playing' && activeWeaponSynergy && (
        <button
          type="button"
          onClick={requestWeaponSynergy}
          disabled={weaponSynergyCooldown > 0}
          className={`absolute bottom-36 sm:bottom-6 left-4 sm:left-6 z-20 min-w-36 rounded-xl border px-3 py-2 text-left shadow-lg transition-all ${
            weaponSynergyCooldown <= 0
              ? 'bg-slate-950/90 text-white hover:brightness-125'
              : 'bg-slate-950/80 text-slate-400'
          }`}
          style={{
            borderColor: `${activeWeaponSynergy.id === 'synergy_solar_seraph' ? '#FB923C' : activeWeaponSynergy.id === 'synergy_astral_eclipse' ? '#34D399' : '#C084FC'}99`,
            boxShadow: weaponSynergyCooldown <= 0
              ? `0 0 20px ${activeWeaponSynergy.id === 'synergy_solar_seraph' ? '#FB923C' : activeWeaponSynergy.id === 'synergy_astral_eclipse' ? '#34D399' : '#C084FC'}33`
              : undefined
          }}
          aria-label={`Use ${activeWeaponSynergy.abilityName}, Q`}
        >
          <span className="flex items-center justify-between gap-3">
            <span className="text-[10px] font-mono font-bold tracking-widest text-slate-300">Q · SYNERGY</span>
            <span className="text-[10px] font-mono font-bold">
              {weaponSynergyCooldown <= 0 ? 'READY' : `${weaponSynergyCooldown.toFixed(1)}s`}
            </span>
          </span>
          <span className="mt-0.5 block text-xs font-extrabold">{activeWeaponSynergy.abilityName}</span>
        </button>
      )}

      {/* Hero Signature Ability Panel (E) — right side with cooldown ring + bar */}
      {gameState === 'playing' && heroSignatureAbility && (
        <button
          type="button"
          onClick={triggerHeroAbility}
          disabled={classAbilityCooldown > 0}
          className={`group absolute right-4 top-1/2 -translate-y-1/2 z-20 w-48 rounded-2xl border-2 px-3 py-3 text-left shadow-xl backdrop-blur-sm transition-all ${
            classAbilityCooldown <= 0
              ? 'bg-slate-950/90 text-white hover:brightness-125 hover:scale-[1.03]'
              : 'bg-slate-950/85 text-slate-400'
          }`}
          style={{
            borderColor: `${heroSignatureAbility.color}${classAbilityCooldown <= 0 ? 'EE' : '44'}`,
            boxShadow:
              classAbilityCooldown <= 0
                ? `0 0 30px ${heroSignatureAbility.color}66, 0 0 90px ${heroSignatureAbility.color}22, inset 0 0 22px ${heroSignatureAbility.color}1F`
                : `inset 0 0 14px ${heroSignatureAbility.color}14`
          }}
          aria-label={`Use ${heroSignatureAbility.name}, E`}
        >
          <span
            className="absolute inset-x-3 top-0 h-0.5 rounded-full"
            style={{
              background: `linear-gradient(90deg, transparent, ${heroSignatureAbility.color}, transparent)`,
              opacity: classAbilityCooldown <= 0 ? 0.9 : 0.25
            }}
          />
          <span className="flex items-center gap-2.5">
            <span
              className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
              style={{
                background:
                  classAbilityCooldown <= 0
                    ? `conic-gradient(${heroSignatureAbility.color} 0deg 360deg)`
                    : `conic-gradient(${heroSignatureAbility.color} ${
                        (1 - classAbilityCooldown / heroSignatureAbility.cooldownSeconds) * 360
                      }deg, rgba(30, 41, 59, 0.9) 0deg)`,
                boxShadow: `0 0 14px ${heroSignatureAbility.color}${
                  classAbilityCooldown <= 0 ? 'CC' : '33'
                }`
              }}
            >
              <span className="absolute inset-[3px] rounded-full bg-slate-950/95" />
              <span
                className="relative text-lg leading-none"
                style={{
                  color: heroSignatureAbility.color,
                  textShadow: `0 0 10px ${heroSignatureAbility.color}`
                }}
              >
                {heroSignatureAbility.kind === 'bladestorm'
                  ? '✹'
                  : heroSignatureAbility.kind === 'deadeye'
                    ? '✜'
                    : heroSignatureAbility.kind === 'arcane_beam'
                      ? '⚡'
                      : '✧'}
              </span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-1.5">
                <span
                  className="text-[9px] font-mono font-black tracking-[0.2em]"
                  style={{ color: heroSignatureAbility.color }}
                >
                  E · SIGNATURE
                </span>
              </span>
              <span className="mt-0.5 block truncate text-[11px] font-extrabold leading-tight text-white">
                {heroSignatureAbility.name}
              </span>
              <span className="text-[10px] font-mono font-bold text-slate-300">
                {classAbilityCooldown <= 0 ? 'READY' : `${classAbilityCooldown.toFixed(1)}s`}
              </span>
            </span>
          </span>
          <span className="mt-2 block h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
            <span
              className="block h-full rounded-full transition-[width] duration-100"
              style={{
                width: `${
                  classAbilityCooldown <= 0
                    ? 100
                    : Math.max(
                        0,
                        Math.min(
                          100,
                          (1 - classAbilityCooldown / heroSignatureAbility.cooldownSeconds) * 100
                        )
                      )
                }%`,
                background: `linear-gradient(90deg, ${heroSignatureAbility.color}88, ${heroSignatureAbility.color}, #F8FAFC)`,
                boxShadow: `0 0 10px ${heroSignatureAbility.color}AA`
              }}
            />
          </span>
        </button>
      )}

      {/* Mobile / Touch Shield Paladin Dash Trigger */}
      {gameState === 'playing' && hasSpaceDash && (
        <button
          type="button"
          data-sound-custom="true"
          onClick={triggerPaladinDash}
          disabled={dashCooldown > 0}
          className={`md:hidden absolute bottom-16 left-4 z-20 w-16 h-16 rounded-full border-2 font-mono font-extrabold text-xs flex flex-col items-center justify-center transition-all ${
            dashCooldown <= 0
              ? 'bg-yellow-500/85 border-yellow-200 text-slate-950 shadow-lg shadow-yellow-500/30'
              : 'bg-slate-900/80 border-slate-600 text-slate-300'
          }`}
          aria-label="Trigger Aegis Dash"
        >
          <span>DASH</span>
          <span className="text-[10px]">
            {dashCooldown <= 0 ? 'READY' : `${dashCooldown.toFixed(1)}s`}
          </span>
        </button>
      )}

      {/* Mobile / Touch On-Screen D-Pad */}
      {gameState === 'playing' && (
        <div className="md:hidden absolute bottom-20 right-4 z-20 grid grid-cols-3 gap-1.5 opacity-80">
          <div />
          <button
            type="button"
            onTouchStart={() => setTouchVector(0, -1)}
            onTouchEnd={() => setTouchVector(0, 0)}
            onMouseDown={() => setTouchVector(0, -1)}
            onMouseUp={() => setTouchVector(0, 0)}
            className="w-11 h-11 bg-slate-800 border border-cyan-accent/50 rounded flex items-center justify-center text-white font-bold"
            aria-label="Move Up"
          >
            ▲
          </button>
          <div />
          <button
            type="button"
            onTouchStart={() => setTouchVector(-1, 0)}
            onTouchEnd={() => setTouchVector(0, 0)}
            onMouseDown={() => setTouchVector(-1, 0)}
            onMouseUp={() => setTouchVector(0, 0)}
            className="w-11 h-11 bg-slate-800 border border-cyan-accent/50 rounded flex items-center justify-center text-white font-bold"
            aria-label="Move Left"
          >
            ◀
          </button>
          <button
            type="button"
            onTouchStart={() => setTouchVector(0, 1)}
            onTouchEnd={() => setTouchVector(0, 0)}
            onMouseDown={() => setTouchVector(0, 1)}
            onMouseUp={() => setTouchVector(0, 0)}
            className="w-11 h-11 bg-slate-800 border border-cyan-accent/50 rounded flex items-center justify-center text-white font-bold"
            aria-label="Move Down"
          >
            ▼
          </button>
          <button
            type="button"
            onTouchStart={() => setTouchVector(1, 0)}
            onTouchEnd={() => setTouchVector(0, 0)}
            onMouseDown={() => setTouchVector(1, 0)}
            onMouseUp={() => setTouchVector(0, 0)}
            className="w-11 h-11 bg-slate-800 border border-cyan-accent/50 rounded flex items-center justify-center text-white font-bold"
            aria-label="Move Right"
          >
            ▶
          </button>
        </div>
      )}

      {gameState === 'paused' && (
        <PauseMenu
          onResume={() => {
            resumeMusicRef.current()
            setEngineState('playing')
          }}
          onRestart={() => {
            flushBankedCoins()
            initRun()
          }}
          onQuit={() => {
            flushBankedCoins()
            dogBossActiveRef.current = false
            stopMusicRef.current()
            if (onBack) onBack()
            else setEngineState('menu')
          }}
        />
      )}

      {gameState === 'levelup' && (
        <LevelUpModal
          level={level}
          options={levelUpOptions}
          onSelect={handleLevelUpSelect}
          currentHealth={health}
          maxHealth={maxHealth}
          rerollsRemaining={rerollsRemaining}
          banishesRemaining={banishesRemaining}
          onReroll={handleRerollLevelUp}
          onBanish={handleBanishLevelUp}
        />
      )}

      {gameState === 'boss_rush_break' && bossRushIntermissionInfo && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/85 backdrop-blur-md z-50 p-4 overflow-y-auto">
          <div className="my-auto bg-slate-900 border-2 border-amber-400/80 rounded-2xl p-6 sm:p-8 max-w-3xl w-full shadow-[0_0_50px_rgba(251,191,36,0.2)]">
            <div className="text-center mb-5">
              <p className="text-xs font-mono uppercase tracking-[0.2em] text-amber-300 mb-1">
                STAGE {bossRushIntermissionInfo.clearedStage} / {BOSS_RUSH_TOTAL_STAGES} CLEARED · +
                {bossRushIntermissionInfo.coinsAwarded} COINS · +{bossRushIntermissionInfo.healAmount} HP RECOVERED
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white font-display">
                {bossRushIntermissionInfo.clearedBossName} Defeated!
              </h2>
              {bossRushIntermissionInfo.nextStageSpec && (
                <p className="text-sm text-cyan-200 mt-1">
                  Next Opponent — Stage {bossRushIntermissionInfo.nextStageSpec.stage}:{' '}
                  <strong style={{ color: bossRushIntermissionInfo.nextStageSpec.accentColor }}>
                    {bossRushIntermissionInfo.nextStageSpec.name}
                  </strong>{' '}
                  ({bossRushIntermissionInfo.nextStageSpec.subtitle})
                </p>
              )}
              <p className="text-xs text-slate-300 mt-1.5">
                Pick 1 tactical upgrade or Emergency Repair before the next boss enters:
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              {bossRushBreakOptions.map((option) => {
                const currentLv = option.currentLevel ?? 0
                const nextLv = option.nextLevel ?? 1
                const isEvoCard = option.category === 'Evolution'
                const isMax = nextLv >= MAX_WEAPON_UPGRADE_LEVEL
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => handleBossRushIntermissionSelect(option.id)}
                    className={`flex flex-col justify-between text-left rounded-xl p-4 border-2 transition-colors cursor-pointer ${
                      isEvoCard
                        ? 'bg-fuchsia-950/55 border-fuchsia-400 hover:bg-fuchsia-950/75'
                        : isMax
                          ? 'bg-slate-950 border-amber-400 hover:bg-slate-900'
                          : 'bg-slate-800 border-slate-600 hover:border-cyan-400 hover:bg-slate-800/90'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span
                          className={`text-[11px] font-bold font-mono uppercase px-2 py-0.5 rounded border ${
                            isEvoCard
                              ? 'bg-fuchsia-500/25 text-fuchsia-200 border-fuchsia-400/60'
                              : 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40'
                          }`}
                        >
                          {isEvoCard
                            ? 'EVOLUTION UNLOCK'
                            : isMax
                              ? 'LV 4 → LV 5 MAX'
                              : currentLv === 0
                                ? 'NEW • LV 1'
                                : `LV ${currentLv} → LV ${nextLv}`}
                        </span>
                        <span className="text-[11px] text-slate-400">{option.category}</span>
                      </div>
                      <h3 className="text-white font-bold text-base mb-1">{option.name}</h3>
                      {option.description && (
                        <p className="text-xs text-slate-300 line-clamp-2 mb-2">{option.description}</p>
                      )}
                    </div>
                    <div className="space-y-1.5 pt-1">
                      {option.evolutionHint && (
                        <div className="p-2 rounded text-[11px] font-semibold border bg-fuchsia-950/60 border-fuchsia-400/50 text-fuchsia-200">
                          ★ {option.evolutionHint}
                        </div>
                      )}
                      {option.overdriveHint && (
                        <div className="p-2 rounded text-[11px] font-semibold border bg-amber-500/15 border-amber-400/40 text-amber-300">
                          ⚡ {option.overdriveHint}
                        </div>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>

            {rerollsRemaining > 0 &&
              !(bossRushBreakOptions.length === 1 && bossRushBreakOptions[0]?.id === 'overclock_surge') && (
                <div className="flex justify-center mb-3">
                  <button
                    type="button"
                    onClick={handleRerollBossRushBreak}
                    className="px-4 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/60 text-amber-200 text-xs sm:text-sm font-bold whitespace-nowrap transition-colors cursor-pointer"
                  >
                    🎲 Reroll Choices ({rerollsRemaining} left)
                  </button>
                </div>
              )}

            <button
              type="button"
              onClick={() => handleBossRushIntermissionSelect('heal_instead')}
              className="w-full px-4 py-3 rounded-xl bg-emerald-950/70 hover:bg-emerald-900/80 border border-emerald-400/60 text-emerald-200 font-semibold text-sm transition-colors cursor-pointer"
            >
              💚 Skip Upgrade &amp; Full Emergency Repair (+40% HP / +5 Max HP at full HP)
            </button>
          </div>
        </div>
      )}

      {gameState === 'victory_choice' && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/85 backdrop-blur-md z-50 p-4">
          <div className="bg-slate-900 border-2 border-emerald-400 rounded-2xl p-7 max-w-lg w-full text-center shadow-[0_0_50px_rgba(52,211,153,0.28)]">
            <div className="text-xs font-mono tracking-widest uppercase text-emerald-300 mb-2">
              {activeArea.name} • Wave {getAreaMaxWave(activeArea.id)} Cleared
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-yellow-300 mb-3">
              {activeArea.id === 'chronos_singularity'
                ? 'ARCHON MALAKOR VANQUISHED!'
                : activeArea.id === 'molten_starforge'
                  ? 'INFERNO CHAMPION DEFEATED!'
                  : activeArea.id === 'astral_citadel'
                    ? 'ASTRAL SCOURGE VANQUISHED!'
                    : 'SECTOR BOSS DEFEATED!'}
            </h2>
            <p className="text-slate-200 text-sm sm:text-base mb-6">
              You conquered the {activeArea.name} Final Boss! Extract now to lock in your Victory, or
              push into <span className="text-emerald-300 font-bold">Endless Mode</span> with
              full HP, unlocked arena walls, and bosses every 5 waves.
            </p>

            <div className="grid grid-cols-3 gap-3 mb-6 bg-slate-800/80 rounded-xl p-3 border border-slate-700">
              <div>
                <div className="text-[11px] text-slate-400">TIME</div>
                <div className="text-white font-bold font-mono">{timeSurvived}s</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">COINS</div>
                <div className="text-yellow-400 font-bold font-mono">{coins}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">KILLS</div>
                <div className="text-emerald-400 font-bold font-mono">{enemiesDefeated}</div>
              </div>
            </div>

            <div className="space-y-3">
              <button
                onClick={handleContinueEndless}
                className="w-full px-6 py-4 bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-extrabold text-base sm:text-lg rounded-xl transition-all shadow-lg shadow-emerald-500/20"
              >
                GO ON FOREVER (ENDLESS WAVE {getAreaMaxWave(activeArea.id) + 1}+)
              </button>
              <button
                onClick={() => triggerEndGame(true)}
                className="w-full px-6 py-3.5 bg-slate-700 hover:bg-slate-600 text-white font-bold text-base rounded-xl transition-colors border border-slate-500"
              >
                CLAIM VICTORY & EXTRACT
              </button>
            </div>
          </div>
        </div>
      )}

      {gameState === 'endless_setup' && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/90 backdrop-blur-md z-50 p-4 overflow-y-auto">
          <section className="bg-slate-900 border-2 border-emerald-400/80 rounded-2xl p-6 sm:p-7 max-w-3xl w-full shadow-[0_0_50px_rgba(52,211,153,0.22)]">
            <div className="text-center">
              <p className="text-xs font-mono tracking-[0.2em] uppercase text-emerald-300">
                Optional Run Challenges
              </p>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-2">
                ENDLESS MODE
              </h2>
              <p className="text-sm text-slate-300 mt-2">
                Choose any combination, or start with no modifiers. These rules last only for this run.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-6">
              {ENDLESS_MODIFIERS.map((modifier) => {
                const selected = selectedEndlessModifiers.includes(modifier.id)
                return (
                  <button
                    key={modifier.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleSelectedEndlessModifier(modifier.id)}
                    className={`text-left rounded-xl border p-4 transition-all ${
                      selected
                        ? 'bg-slate-800 shadow-lg'
                        : 'bg-slate-950/70 border-slate-700 hover:border-slate-500'
                    }`}
                    style={
                      selected
                        ? {
                            borderColor: `${modifier.accentColor}CC`,
                            boxShadow: `0 0 22px ${modifier.accentColor}22`
                          }
                        : undefined
                    }
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-white">{modifier.name}</span>
                      <span
                        className={`shrink-0 rounded border px-2 py-0.5 text-[10px] font-mono uppercase ${
                          selected ? 'text-white' : 'text-slate-400 border-slate-700'
                        }`}
                        style={selected ? { borderColor: `${modifier.accentColor}99` } : undefined}
                      >
                        {selected ? 'Selected' : 'Optional'}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-300">
                      {modifier.description}
                    </p>
                  </button>
                )
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 mt-5 text-xs text-slate-400">
              <span>
                {selectedEndlessModifiers.length === 0
                  ? 'No modifiers selected'
                  : `${selectedEndlessModifiers.length} modifier${selectedEndlessModifiers.length === 1 ? '' : 's'} selected`}
              </span>
              {selectedEndlessModifiers.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedEndlessModifiers([])}
                  className="font-semibold text-cyan-300 hover:text-cyan-100"
                >
                  Clear selection
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-5">
              <button
                type="button"
                onClick={handleStartEndless}
                className="px-5 py-4 bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-extrabold text-base rounded-xl transition-all"
              >
                {selectedEndlessModifiers.length === 0
                  ? `START ENDLESS WAVE ${getAreaMaxWave(activeArea.id) + 1}`
                  : `START ENDLESS WITH ${selectedEndlessModifiers.length} MODIFIER${selectedEndlessModifiers.length === 1 ? '' : 'S'}`}
              </button>
              <button
                type="button"
                onClick={() => setEngineState('victory_choice')}
                className="px-5 py-4 bg-slate-700 hover:bg-slate-600 text-white font-bold text-base rounded-xl border border-slate-500 transition-colors"
              >
                Back to Victory Screen
              </button>
            </div>
          </section>
        </div>
      )}

      {gameState === 'gameover' && (
        <GameOverScreen
          score={finalScore}
          stats={finalStats}
          isVictory={isVictory}
          isEndless={isEndlessMode}
          waveReached={bossRushRunRef.current ? bossRushStage : wave}
          maxWave={
            dailyChallengeRunRef.current
              ? DAILY_CHALLENGE_MAX_WAVE
              : getAreaMaxWave(areaRef.current.id)
          }
          difficultyName={activeDifficulty.name}
          difficultyCoinLabel={formatDifficultyCoinLabel(activeDifficulty)}
          difficultyColor={activeDifficulty.accentColor}
          practiceMode={bossPracticeRunRef.current}
          bossRushMode={bossRushRunRef.current}
          bossRushStage={bossRushStage}
          bossRushTotalStages={BOSS_RUSH_TOTAL_STAGES}
          dailyChallengeMode={dailyChallengeRunRef.current}
          dailyChallengeTitle={
            dailySummaryState?.title ??
            (dailyChallengeRunRef.current ? dailyChallengeSpecRef.current.title : undefined)
          }
          dailyStreak={dailySummaryState?.streak}
          dailyFirstClearBonusCoins={dailySummaryState?.firstClearBonusCoins}
          dailyFirstClearBonusMaterials={dailySummaryState?.firstClearBonusMaterials}
          onRestart={initRun}
          onQuit={() => {
            flushBankedCoins()
            if (onBack) onBack()
            else setEngineState('menu')
          }}
        />
      )}
    </div>
  )
}

export default GameContainer
