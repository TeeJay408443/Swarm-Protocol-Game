import type { EnemiesRow } from '../types/database'
import {
  AREA_THREE_BOSSES,
  GAME_AREAS,
  type BossCutsceneTheme
} from './arenas'

export const DAILY_CHALLENGE_AREA_ID = 'daily_challenge' as const
export const DAILY_CHALLENGE_MAX_WAVE = 10
export const DAILY_CHALLENGE_MID_BOSS_WAVE = 5
export const DAILY_CHALLENGE_BOSS_ID = 'boss_daily_eclipse' as const
export const DAILY_CHALLENGE_FIRST_CLEAR_COINS = 25000
export const DAILY_CHALLENGE_FIRST_CLEAR_BONUS_MATERIALS = 2

export interface DailyChallengeThreatProfile {
  difficultyLabel: string
  enemyHpMultiplier: number
  enemySpeedMultiplier: number
  enemyDamageMultiplier: number
  enemySpawnRateMultiplier: number
  coinBonusMultiplier: number
  coinBonusPercent: number
}

const AREA_THREE_BASELINE =
  GAME_AREAS.find((area) => area.id === 'molten_starforge') ?? GAME_AREAS[GAME_AREAS.length - 1]

/**
 * Baseline threat profile for Daily Challenge runs.
 * Guaranteed >= Area 3 (Molten Starforge) on every combat axis.
 */
export const DAILY_CHALLENGE_BASE_THREAT: DailyChallengeThreatProfile = {
  difficultyLabel: 'Daily Apex (Area 3+ Threat)',
  enemyHpMultiplier: Math.max(2.25, Number((AREA_THREE_BASELINE.enemyHpMultiplier + 0.1).toFixed(2))),
  enemySpeedMultiplier: Math.max(1.18, Number((AREA_THREE_BASELINE.enemySpeedMultiplier + 0.02).toFixed(2))),
  enemyDamageMultiplier: Math.max(1.78, Number((AREA_THREE_BASELINE.enemyDamageMultiplier + 0.06).toFixed(2))),
  enemySpawnRateMultiplier: Math.max(
    1.38,
    Number((AREA_THREE_BASELINE.enemySpawnRateMultiplier + 0.04).toFixed(2))
  ),
  coinBonusMultiplier: 2.0,
  coinBonusPercent: 100
}

export interface DailyModifierEffects {
  enemyHpMultiplier: number
  enemySpeedMultiplier: number
  enemyDamageMultiplier: number
  enemySpawnRateMultiplier: number
  bossAttackRateMultiplier: number
  playerDamageMultiplier: number
  incomingDamageMultiplier: number
  cooldownReductionBonus: number
  healingMultiplier: number
  xpMultiplier: number
  coinMultiplier: number
  miniBossMinWave: number
  hazardIntervalSeconds: number | null
}

export interface DailyModifierDefinition {
  id:
    | 'hyper_swarm'
    | 'plated_vanguard'
    | 'volatile_reactor'
    | 'chronos_overdrive'
    | 'orbital_bombardment'
    | 'coolant_lockout'
  name: string
  shortEffect: string
  description: string
  accentColor: string
  effects: Partial<DailyModifierEffects>
}

export const DAILY_MODIFIER_POOL: readonly DailyModifierDefinition[] = [
  {
    id: 'hyper_swarm',
    name: 'Hyper Swarm',
    shortEffect: '+22% Spawn Rate · +12% Speed',
    description: 'Swarm pods surge 22% faster and enemy movement speed increases by 12%.',
    accentColor: '#38BDF8',
    effects: {
      enemySpawnRateMultiplier: 1.22,
      enemySpeedMultiplier: 1.12
    }
  },
  {
    id: 'plated_vanguard',
    name: 'Plated Vanguard',
    shortEffect: '+25% Enemy HP · Early Mini-Bosses',
    description: 'Hostiles gain +25% Max HP and Area 3 Mini-Bosses begin deploying at Wave 2.',
    accentColor: '#FB923C',
    effects: {
      enemyHpMultiplier: 1.25,
      miniBossMinWave: 2
    }
  },
  {
    id: 'volatile_reactor',
    name: 'Volatile Reactor',
    shortEffect: '+35% Player DMG · +25% Damage Taken',
    description: 'Operative weapons deal 35% more damage, but incoming enemy hits deal 25% more.',
    accentColor: '#F43F5E',
    effects: {
      playerDamageMultiplier: 1.35,
      incomingDamageMultiplier: 1.25
    }
  },
  {
    id: 'chronos_overdrive',
    name: 'Chronos Overdrive',
    shortEffect: '-18% Weapon CD · +20% Boss Tempo',
    description: 'Player weapon cooldowns drop by 18%, while bosses attack and telegraph 20% faster.',
    accentColor: '#C084FC',
    effects: {
      cooldownReductionBonus: 0.18,
      bossAttackRateMultiplier: 1.2
    }
  },
  {
    id: 'orbital_bombardment',
    name: 'Orbital Bombardment',
    shortEffect: 'Void Rings Every 18s',
    description: 'Targeted void blast rings lock onto your position every 18 seconds across all 10 waves.',
    accentColor: '#FACC15',
    effects: {
      hazardIntervalSeconds: 18
    }
  },
  {
    id: 'coolant_lockout',
    name: 'Coolant Lockout',
    shortEffect: '-40% Healing · +35% XP & Coins',
    description: 'All healing is reduced by 40%, while XP and Battle Coin payouts rise by 35%.',
    accentColor: '#34D399',
    effects: {
      healingMultiplier: 0.6,
      xpMultiplier: 1.35,
      coinMultiplier: 1.35
    }
  }
]

export interface DailyArenaTheme {
  id: string
  name: string
  floorColor: string
  gridColor: string
  borderColor: string
  accentHex: string
}

export const DAILY_ARENA_THEMES: readonly DailyArenaTheme[] = [
  {
    id: 'obsidian_rift',
    name: 'Obsidian Rift Sector',
    floorColor: '#120B1F',
    gridColor: 'rgba(192, 132, 252, 0.14)',
    borderColor: 'rgba(244, 63, 94, 0.78)',
    accentHex: '#C084FC'
  },
  {
    id: 'crimson_crucible',
    name: 'Crimson Crucible',
    floorColor: '#1A0B12',
    gridColor: 'rgba(244, 63, 94, 0.15)',
    borderColor: 'rgba(251, 146, 60, 0.8)',
    accentHex: '#F43F5E'
  },
  {
    id: 'eclipse_spire',
    name: 'Eclipse Bastion',
    floorColor: '#0E1326',
    gridColor: 'rgba(250, 204, 21, 0.13)',
    borderColor: 'rgba(168, 85, 247, 0.78)',
    accentHex: '#FACC15'
  },
  {
    id: 'shattered_singularity',
    name: 'Shattered Singularity',
    floorColor: '#101521',
    gridColor: 'rgba(56, 189, 248, 0.14)',
    borderColor: 'rgba(244, 63, 94, 0.8)',
    accentHex: '#38BDF8'
  }
]

const DAILY_OPERATION_CODENAMES = [
  'OPERATION ECLIPSE',
  'OPERATION ASHEN CROWN',
  'OPERATION RED HORIZON',
  'OPERATION NULL VECTOR',
  'OPERATION SOLAR BREACH',
  'OPERATION VORTEX ZERO',
  'OPERATION CHRONO FALL',
  'OPERATION IRON SHROUD'
] as const

const DAILY_BOSS_EPITHETS = [
  'Warden of Broken Time',
  'The Crimson Singularity',
  'Apex Null Harbinger',
  'Sovereign of the Red Shift',
  'Archon of Eternal Eclipse',
  'Architect of the Tenth Wave',
  'Harbinger of Void Fire'
] as const

export const DAILY_CHALLENGE_BOSS_TEMPLATE: EnemiesRow = {
  id: DAILY_CHALLENGE_BOSS_ID,
  name: 'Chrono-Eclipse Sovereign',
  category: 'Boss',
  hp: 340000,
  speed: 0.44,
  coin_value: 1000,
  description:
    'Unique Wave 10 Daily Challenge boss that weaponizes chrono-laser lattices, cross-arena sweeps, void meteor salvos, and singularity grids across 3 escalating phases.'
}

export const DAILY_CHALLENGE_BOSS_COMBAT_PROFILE = {
  hpMultiplier: 5.5,
  damageMultiplier: 2.05,
  damageReduction: 0.42,
  shootCooldownScale: 0.56,
  specialCooldownScale: 0.58,
  coinMultiplier: 2.2,
  totalPhases: 3
} as const

export const DAILY_CHALLENGE_MID_BOSS_CHOICES: readonly EnemiesRow[] = [
  AREA_THREE_BOSSES[0], // Cinder Crown
  AREA_THREE_BOSSES[1] // Magma Artificer
]

export interface DailyBossBriefing {
  baseHp: number
  armorPercent: number
  totalPhases: number
  phaseSummaries: readonly string[]
}

export const DAILY_CHALLENGE_BOSS_BRIEFING: DailyBossBriefing = {
  baseHp: Math.round(DAILY_CHALLENGE_BOSS_TEMPLATE.hp * DAILY_CHALLENGE_BOSS_COMBAT_PROFILE.hpMultiplier),
  armorPercent: Math.round(DAILY_CHALLENGE_BOSS_COMBAT_PROFILE.damageReduction * 100),
  totalPhases: DAILY_CHALLENGE_BOSS_COMBAT_PROFILE.totalPhases,
  phaseSummaries: [
    'Phase 1: Sweeping Cosmic Laser Walls, targeted Tracking Strikes, Pursuit Beams & radial Bullet Hell bursts.',
    'Phase 2: Adds Rotating Cross Lasers, Void Meteor Salvos & Closing Side Laser corridors.',
    'Phase 3: Unleashes full-arena Singularity Grids alongside overlapping cross-lasers, meteor salvos & pursuit beams.'
  ]
}

export interface DailyChallengeSpec {
  dateKey: string
  displayDate: string
  codename: string
  title: string
  arenaTheme: DailyArenaTheme
  modifiers: DailyModifierDefinition[]
  effects: DailyModifierEffects
  midBossTemplate: EnemiesRow
  finalBossTemplate: EnemiesRow
  finalBossBriefing: DailyBossBriefing
  bossEpithet: string
  baseThreat: DailyChallengeThreatProfile
  maxWave: number
  firstClearBonusCoins: number
  firstClearMaterialCount: number
}

export function getDailyDateKey(date: Date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function hashDailySeed(seed: string): number {
  let hash = 2166136261
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function createMulberry32(seed: number): () => number {
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

export function aggregateDailyModifierEffects(
  modifiers: readonly DailyModifierDefinition[]
): DailyModifierEffects {
  const result: DailyModifierEffects = {
    enemyHpMultiplier: 1,
    enemySpeedMultiplier: 1,
    enemyDamageMultiplier: 1,
    enemySpawnRateMultiplier: 1,
    bossAttackRateMultiplier: 1,
    playerDamageMultiplier: 1,
    incomingDamageMultiplier: 1,
    cooldownReductionBonus: 0,
    healingMultiplier: 1,
    xpMultiplier: 1,
    coinMultiplier: 1,
    miniBossMinWave: 3,
    hazardIntervalSeconds: null
  }

  for (const mod of modifiers) {
    const fx = mod.effects
    if (fx.enemyHpMultiplier) result.enemyHpMultiplier *= fx.enemyHpMultiplier
    if (fx.enemySpeedMultiplier) result.enemySpeedMultiplier *= fx.enemySpeedMultiplier
    if (fx.enemyDamageMultiplier) result.enemyDamageMultiplier *= fx.enemyDamageMultiplier
    if (fx.enemySpawnRateMultiplier) result.enemySpawnRateMultiplier *= fx.enemySpawnRateMultiplier
    if (fx.bossAttackRateMultiplier) result.bossAttackRateMultiplier *= fx.bossAttackRateMultiplier
    if (fx.playerDamageMultiplier) result.playerDamageMultiplier *= fx.playerDamageMultiplier
    if (fx.incomingDamageMultiplier) result.incomingDamageMultiplier *= fx.incomingDamageMultiplier
    if (fx.cooldownReductionBonus) {
      result.cooldownReductionBonus = Math.min(0.45, result.cooldownReductionBonus + fx.cooldownReductionBonus)
    }
    if (fx.healingMultiplier) result.healingMultiplier *= fx.healingMultiplier
    if (fx.xpMultiplier) result.xpMultiplier *= fx.xpMultiplier
    if (fx.coinMultiplier) result.coinMultiplier *= fx.coinMultiplier
    if (typeof fx.miniBossMinWave === 'number') {
      result.miniBossMinWave = Math.min(result.miniBossMinWave, fx.miniBossMinWave)
    }
    if (typeof fx.hazardIntervalSeconds === 'number') {
      result.hazardIntervalSeconds =
        result.hazardIntervalSeconds === null
          ? fx.hazardIntervalSeconds
          : Math.min(result.hazardIntervalSeconds, fx.hazardIntervalSeconds)
    }
  }

  return result
}

function formatReadableDateKey(dateKey: string): string {
  const parts = dateKey.split('-').map(Number)
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return dateKey
  }
  const [y, m, d] = parts
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC'
  })
}

export function getDailyChallengeSpec(dateOrKey: Date | string = new Date()): DailyChallengeSpec {
  const dateKey = typeof dateOrKey === 'string' ? dateOrKey : getDailyDateKey(dateOrKey)
  const rng = createMulberry32(hashDailySeed(`swarm_daily_challenge:${dateKey}`))

  const arenaTheme = DAILY_ARENA_THEMES[Math.floor(rng() * DAILY_ARENA_THEMES.length)]
  const codename =
    DAILY_OPERATION_CODENAMES[Math.floor(rng() * DAILY_OPERATION_CODENAMES.length)]
  const bossEpithet = DAILY_BOSS_EPITHETS[Math.floor(rng() * DAILY_BOSS_EPITHETS.length)]
  const midBossTemplate =
    DAILY_CHALLENGE_MID_BOSS_CHOICES[
      Math.floor(rng() * DAILY_CHALLENGE_MID_BOSS_CHOICES.length)
    ]

  // Deterministically shuffle pool to pick 2 distinct daily modifiers
  const poolCopy = [...DAILY_MODIFIER_POOL]
  for (let i = poolCopy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[poolCopy[i], poolCopy[j]] = [poolCopy[j], poolCopy[i]]
  }
  const modifiers = poolCopy.slice(0, 2)
  const effects = aggregateDailyModifierEffects(modifiers)

  return {
    dateKey,
    displayDate: formatReadableDateKey(dateKey),
    codename,
    title: `${codename} · ${arenaTheme.name}`,
    arenaTheme,
    modifiers,
    effects,
    midBossTemplate,
    finalBossTemplate: DAILY_CHALLENGE_BOSS_TEMPLATE,
    finalBossBriefing: DAILY_CHALLENGE_BOSS_BRIEFING,
    bossEpithet,
    baseThreat: DAILY_CHALLENGE_BASE_THREAT,
    maxWave: DAILY_CHALLENGE_MAX_WAVE,
    firstClearBonusCoins: DAILY_CHALLENGE_FIRST_CLEAR_COINS,
    firstClearMaterialCount: DAILY_CHALLENGE_FIRST_CLEAR_BONUS_MATERIALS
  }
}

export function getDailyBossCutsceneTheme(spec?: DailyChallengeSpec): BossCutsceneTheme {
  const subtitle = spec
    ? `DAILY CHALLENGE (${spec.displayDate}) · ${spec.bossEpithet.toUpperCase()}`
    : 'DAILY CHALLENGE WAVE 10 FINAL BOSS DETECTED'
  return {
    kind: 'w15_omega',
    durationSeconds: 5.8,
    revealDelaySeconds: 2.1,
    presentation: 'warning',
    particleStyle: 'cosmic_rift',
    speaker: 'Chrono-Eclipse Sovereign',
    line1: '',
    line2: '',
    warningTitle: 'DAILY APEX // CHRONO-ECLIPSE SOVEREIGN',
    warningSubtitle: subtitle,
    warningCriticalText: 'TEMPORAL ECLIPSE SINGULARITY IMMINENT',
    primaryColor: '#F43F5E',
    secondaryColor: '#C084FC',
    coreColor: '#FDE047',
    palette: ['#F43F5E', '#C084FC', '#FDE047', '#A855F7', '#FB7185'],
    stripeHex: '#F43F5E',
    flashBuildColor: '#F5D0FE',
    flashDropColor: '#FFF1F2',
    vignetteInnerRgba: 'rgba(136, 19, 55, 1)',
    vignetteOuterRgba: 'rgba(126, 34, 206, 1)',
    borderClass: 'border-rose-500/90 shadow-[0_0_38px_rgba(244,63,94,0.5)]',
    speakerClass: 'text-purple-200',
    line1Class: 'text-rose-300 drop-shadow-[0_0_14px_rgba(244,63,94,0.8)]',
    line2Class: 'text-amber-200 drop-shadow-[0_0_10px_rgba(253,224,71,0.7)]'
  }
}
