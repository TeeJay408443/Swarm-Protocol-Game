/**
 * Game Constants for Swarm Protocol: Survivor
 * All numerical values and game settings are defined here
 */

// ============================================
// GAME SETTINGS
// ============================================

export const GAME_CONFIG = {
  // Target frame rate
  TARGET_FPS: 60,
  
  // Canvas dimensions
  CANVAS_WIDTH: 1280,
  CANVAS_HEIGHT: 720,
  
  // Base player velocity (pixels per second)
  // All speeds are multipliers of this base value
  BASE_PLAYER_SPEED: 220,
  
  // World units convention: All distances in pixels, speeds as multipliers of BASE_PLAYER_SPEED
} as const

// ============================================
// WAVE SYSTEM
// ============================================

// Applied once at the enemy-to-player hit boundary, before player defenses.
export const ENEMY_DAMAGE_MULTIPLIER = 0.7
export const REGULAR_ENEMY_DAMAGE_MULTIPLIER = 0.8
export const REGULAR_ENEMY_MAX_HIT_HEALTH_RATIO = 0.6

export function getEnemyHitDamage(
  damage: number,
  isBossHit = false,
  playerMaxHealth?: number,
  bypassDamageMultiplier = false
): number {
  if (bypassDamageMultiplier) {
    return Math.max(1, Math.round(damage))
  }
  const multiplier = isBossHit ? ENEMY_DAMAGE_MULTIPLIER : REGULAR_ENEMY_DAMAGE_MULTIPLIER
  const scaledDamage = Math.max(1, Math.round(damage * multiplier))
  if (isBossHit || playerMaxHealth === undefined || !Number.isFinite(playerMaxHealth)) return scaledDamage
  const nonLethalHitCap = Math.max(1, Math.floor(playerMaxHealth * REGULAR_ENEMY_MAX_HIT_HEALTH_RATIO))
  return Math.min(scaledDamage, nonLethalHitCap)
}

export const DEFAULT_ATTACK_KNOCKBACK_PX = 3.5
export const HEAVY_ENEMY_KNOCKBACK_MULTIPLIER = 0.4
export const SHIELD_DEFLECT_KNOCKBACK_BASE_PX = 32
export const SHIELD_DEFLECT_KNOCKBACK_PER_LEVEL_PX = 6
export const PALADIN_SHIELD_BASH_KNOCKBACK_PX = 16

export function computeAttackKnockbackDistance(params: {
  isHeavyOrBoss: boolean
  isBurnTick?: boolean
  isStormProc?: boolean
  scale?: number
}): number {
  if (params.isBurnTick || params.isStormProc) return 0
  const base = DEFAULT_ATTACK_KNOCKBACK_PX * (params.scale ?? 1)
  return params.isHeavyOrBoss
    ? Number((base * HEAVY_ENEMY_KNOCKBACK_MULTIPLIER).toFixed(2))
    : Number(base.toFixed(2))
}

export const WAVE_CONFIG = {
  // Duration of active wave (enemies spawn)
  WAVE_DURATION_SECONDS: 30,
  
  // Duration of breather window (no spawns, safe coin collection)
  BREATHER_DURATION_SECONDS: 3,
  
  // Total wave cycle duration
  TOTAL_CYCLE_SECONDS: 33, // WAVE_DURATION + BREATHER_DURATION
  
  // Boss wave interval
  BOSS_WAVE_INTERVAL: 5, // Every 5th wave
  
  // Wave difficulty scaling
  ENEMY_SPAWN_RATE_BASE: 1.8, // Enemies per second at wave 1
  ENEMY_SPAWN_RATE_SCALING: 0.65, // Additional enemies per second per wave
  ENEMY_HP_SCALING: 1.08, // HP multiplier per wave
  ENEMY_SPEED_SCALING: 1.008, // Speed multiplier per wave
  
  // Maximum wave (Wave 15 Final Boss)
  MAX_WAVE: 15,
  MAX_NORMAL_WAVE: 15,
} as const

export const ENEMY_RUNTIME_PACE_MULTIPLIER = 0.78
export const BOSS_RUNTIME_PACE_MULTIPLIER = 0.8

export function getWaveSpawnConfig(
  waveNumber: number,
  survivalSeconds: number = 0
): { spawnRate: number; maxActiveEnemies: number; waveBurst: number } {
  const safeWave = Math.max(1, waveNumber)
  const elapsedMinutes = Math.max(0, survivalSeconds) / 60
  const spawnRate = Number(
    (
      1.98 +
      (safeWave - 1) * 0.72 +
      elapsedMinutes * 0.62
    ).toFixed(2)
  )
  const maxActiveEnemies = Math.min(360, 125 + safeWave * 20)
  const waveBurst = Math.min(16, 6 + safeWave)
  return { spawnRate, maxActiveEnemies, waveBurst }
}

/**
 * Caps ranged Aegis Tech Drone spawns per wave around 5-10, scaling gently at higher endless waves
 */
export function getWaveRangedSpawnLimit(waveNumber: number): number {
  const safeWave = Math.max(1, Math.floor(waveNumber))
  if (safeWave < 3) return 0
  if (safeWave <= 8) {
    return safeWave + 2 // W3: 5, W4: 6, W5: 7, W6: 8, W7: 9, W8: 10
  }
  if (safeWave <= 10) {
    return 10
  }
  return Math.min(16, 10 + Math.floor((safeWave - 8) / 3))
}

/**
 * Selects enemy index from [ene_01, ene_02, ene_03] with reduced ranged sniper spawn rate
 * and enforces the per-wave ranged quota via canSpawnRanged
 */
export function selectEnemyTypeIndexForWave(
  waveNumber: number,
  roll: number = Math.random(),
  canSpawnRanged: boolean = true
): 0 | 1 | 2 {
  if (waveNumber < 2) return 0
  if (waveNumber < 3 || !canSpawnRanged) {
    return roll < 0.65 ? 0 : 1
  }
  // Wave 3+: 56% Spore Zombie, 34% Chitin Bug, 10% Ranged Aegis Tech Drone
  if (roll < 0.56) return 0
  if (roll < 0.9) return 1
  return 2
}

export interface EnemyScalingFactors {
  hpMultiplier: number
  speedMultiplier: number
  damageMultiplier: number
  threatTier: number
}

/**
 * Overtime enemy scaling driven by both wave progression and elapsed survival time
 */
export function getEnemyScaling(waveNumber: number, survivalSeconds: number = 0): EnemyScalingFactors {
  const safeWave = Math.max(1, waveNumber)
  const elapsedMinutes = Math.max(0, survivalSeconds) / 60
  const waveFactor = safeWave - 1
  const threatTier = Number((waveFactor + elapsedMinutes * 0.85).toFixed(2))

  const hpMultiplier = Number(
    (Math.pow(1.205, waveFactor) * (1 + elapsedMinutes * 0.105)).toFixed(2)
  )
  const speedMultiplier = Number(
    Math.min(1.62, 1 + waveFactor * 0.026 + elapsedMinutes * 0.032).toFixed(2)
  )
  const damageMultiplier = Number(
    (1 + waveFactor * 0.13 + elapsedMinutes * 0.095).toFixed(2)
  )

  return {
    hpMultiplier,
    speedMultiplier,
    damageMultiplier,
    threatTier,
  }
}

export const REGULAR_ENEMY_BASE_HP_MULTIPLIER = 1.34

/** Slightly stronger per-wave progression for ordinary enemies; boss curves stay balanced. */
export function getRegularEnemyScaling(
  waveNumber: number,
  survivalSeconds: number = 0
): EnemyScalingFactors {
  const safeWave = Math.max(1, waveNumber)
  const elapsedMinutes = Math.max(0, survivalSeconds) / 60
  const waveFactor = safeWave - 1
  return {
    hpMultiplier: Number((Math.pow(1.26, waveFactor) * (1 + elapsedMinutes * 0.145)).toFixed(2)),
    speedMultiplier: Number(Math.min(1.72, 1 + waveFactor * 0.03 + elapsedMinutes * 0.038).toFixed(2)),
    damageMultiplier: Number((1 + waveFactor * 0.16 + elapsedMinutes * 0.125).toFixed(2)),
    threatTier: Number((waveFactor + elapsedMinutes * 0.85).toFixed(2))
  }
}

// ============================================
// SCORING SYSTEM
// ============================================

export const SCORING_CONFIG = {
  // Score formula: Final Score = (Seconds Survived × SECONDS_MULTIPLIER) + (Coins Collected × COINS_MULTIPLIER)
  SECONDS_MULTIPLIER: 10,
  COINS_MULTIPLIER: 25,
  
  // Bonus multipliers
  WAVE_CLEAR_BONUS: 100, // Bonus for clearing a wave
  BOSS_KILL_BONUS: 500, // Bonus for killing a boss
  DAMAGE_FREE_STREAK_BONUS: 50, // Bonus per consecutive damage-free wave
  
  // High score thresholds
  BRONZE_SCORE: 1000,
  SILVER_SCORE: 5000,
  GOLD_SCORE: 10000,
  PLATINUM_SCORE: 25000,
} as const

// ============================================
// PLAYER CONFIGURATION
// ============================================

export const PLAYER_CONFIG = {
  // Base player stats
  BASE_HP: 100,
  BASE_SPEED: 1.0, // Multiplier of BASE_PLAYER_SPEED
  BASE_DAMAGE: 10,
  
  // Player collision
  PLAYER_RADIUS: 32, // pixels
  
  // Invincibility frames after taking damage
  INVINCIBILITY_DURATION_SECONDS: 1.0,
  
  // Default player name for guests
  DEFAULT_PLAYER_NAME: 'Guest Operative',
  
  // Respawn (disabled - perma death)
  REPAWN_ENABLED: false,
} as const

// ============================================
// ENEMY CONFIGURATION
// ============================================

export const ENEMY_CONFIG = {
  // Base enemy spawn distance from player
  SPAWN_DISTANCE_MIN: 200, // pixels
  SPAWN_DISTANCE_MAX: 300, // pixels
  
  // Enemy detection range (for targeting)
  DETECTION_RANGE: 500, // pixels
  
  // Enemy attack range
  ATTACK_RANGE: 100, // pixels
  
  // Coin drop configuration
  COIN_DROP_CHANCE: 1.0, // 100% chance to drop coins
  COIN_DROP_RADIUS: 50, // pixels from enemy death position
  
  // Enemy collision
  ENEMY_RADIUS_BASE: 24, // pixels (varies by enemy type)
} as const

// ============================================
// UPGRADE SYSTEM
// ============================================

export const UPGRADE_CONFIG = {
  // Number of upgrade options to choose from on level up
  LEVEL_UP_OPTIONS: 3,
  
  // Level up timing
  LEVEL_UP_AFTER_WAVE: 1, // Level up after every wave
  
  // Upgrade rarity (for random drops)
  COMMON_CHANCE: 0.70,
  UNCOMMON_CHANCE: 0.20,
  RARE_CHANCE: 0.08,
  LEGENDARY_CHANCE: 0.02,
  
  // Upgrade tiers (Level 1 -> Level 5 Overdrive)
  MAX_UPGRADE_TIER: 5,
  UPGRADE_TIER_MULTIPLIER: 1.5, // Damage/HP multiplier per tier
} as const

export const MAX_WEAPON_UPGRADE_LEVEL = 5

export const SHIELD_UPGRADE_IDS = ['upg_11', 'upg_15'] as const
export const MAX_LEVEL_SHIELD_DEFLECT_COOLDOWN_SECONDS = 20

export function isShieldUpgradeId(upgradeId: string): boolean {
  return upgradeId === 'upg_11' || upgradeId === 'upg_15'
}

export function getShieldUpgradeCooldownSeconds(
  upgradeId: string,
  level: number,
  scaledCooldownSeconds: number
): number {
  if (isShieldUpgradeId(upgradeId) && level >= MAX_WEAPON_UPGRADE_LEVEL) {
    return MAX_LEVEL_SHIELD_DEFLECT_COOLDOWN_SECONDS
  }
  return scaledCooldownSeconds > 0 ? scaledCooldownSeconds : 8
}

export function getAstralRiftspikeWaveCount(level: number): number {
  return Math.max(1, Math.min(MAX_WEAPON_UPGRADE_LEVEL, Math.floor(level)))
}

export function getUpgradeLevelStats(
  baseDamage: number,
  baseCooldown: number,
  level: number
): { damage: number; cooldown_s: number; isMaxEvolution: boolean } {
  const safeLevel = Math.max(1, Math.min(MAX_WEAPON_UPGRADE_LEVEL, Math.floor(level)))
  // Starts weak at Level 1 (55% damage, 125% cooldown) and ramps cleanly each level to Lv 5 Overdrive
  const damageMultipliers = [0.55, 0.85, 1.25, 1.85, 3.4]
  const cooldownMultipliers = [1.25, 1.05, 0.9, 0.76, 0.56]

  const dmgMult = damageMultipliers[safeLevel - 1]
  const cdMult = cooldownMultipliers[safeLevel - 1]

  const damage =
    baseDamage > 0 ? Math.max(1, Math.round(baseDamage * dmgMult)) : 0
  const cooldown_s =
    baseCooldown > 0
      ? Number(Math.max(0.22, baseCooldown * cdMult).toFixed(2))
      : 0

  return {
    damage,
    cooldown_s,
    isMaxEvolution: safeLevel >= MAX_WEAPON_UPGRADE_LEVEL
  }
}

export function getUpgradeLevelPerkHint(upgradeId: string, targetLevel: number): string {
  const lv = Math.max(1, Math.min(MAX_WEAPON_UPGRADE_LEVEL, Math.floor(targetLevel)))
  if (lv >= MAX_WEAPON_UPGRADE_LEVEL) {
    return getUpgradeOverdriveHint(upgradeId)
  }

  const perUpgrade: Record<string, Record<number, string>> = {
    upg_01: {
      1: 'Deploys 1 basic Scout Drone',
      2: 'Faster fire rate & +55% Drone damage',
      3: 'Deploys 2nd Companion Drone + piercing shots',
      4: 'Upgrades drones to 2-target piercing lasers'
    },
    upg_02: {
      1: 'Fires 1 micro-rocket (68px blast)',
      2: 'Larger 84px blast radius & faster reload',
      3: 'Fires 2-rocket volley + 100px blast radius',
      4: 'High-yield 116px twin rocket barrage'
    },
    upg_03: {
      1: 'Sweeps 1 short 200px beam',
      2: 'Extends beam to 235px & sweeps faster',
      3: 'Extends beam to 270px with longer burn',
      4: 'Extends beam to 305px rapid sweep'
    },
    upg_04: {
      1: 'Pulls nearby coins in 148px wave',
      2: '176px wave + deals shockwave damage',
      3: '204px wave + stronger EMP knockback',
      4: '232px wide pulse + heavy shockwave'
    },
    upg_05: {
      1: 'Throws 1 small sawblade (4 bounces)',
      2: 'Larger blade + 6 bounces & 3 pierces',
      3: 'Throws 2 sawblades + 8 bounces each',
      4: 'Heavy dual blades + 10 bounces & 5 pierces'
    },
    upg_06: {
      1: 'Arcs across 3 close enemies (255px)',
      2: 'Chains 5 enemies across 300px range',
      3: 'Chains 7 enemies across 345px range',
      4: 'Chains 9 enemies across 390px range'
    },
    upg_07: {
      1: 'Drops 1 narrow 93px orbital strike',
      2: 'Widens strike radius to 111px',
      3: 'Calls 2 orbital strikes (129px radius)',
      4: 'Twin heavy 147px orbital strikes'
    },
    upg_08: {
      1: '133px frost ring (22% enemy slow)',
      2: '161px frost ring (30% enemy slow)',
      3: '189px ring (38% slow) + frostbite DoT',
      4: '217px ring (46% slow) + heavy frostbite'
    },
    upg_09: {
      1: 'Minor 0.6% Max HP nanite repair',
      2: 'Doubles repair rate to 1.2% Max HP',
      3: 'Restores 1.8% Max HP more frequently',
      4: 'Restores 2.4% Max HP per cycle'
    },
    upg_10: {
      1: 'Narrow 1-stream flame jet',
      2: 'Adds 2nd flame stream & longer reach',
      3: 'Wide 3-stream flame jet + 3 pierces',
      4: '4-stream inferno cone + 4 pierces'
    },
    upg_11: {
      1: 'Blocks hit + small 125px pushback',
      2: '155px blast + deals shockwave damage',
      3: '185px blast + faster barrier recharge',
      4: '215px heavy counter-blast & longer shield'
    },
    upg_12: {
      1: 'Short 97px forward crescent slash',
      2: '119px slash with wider sweep arc',
      3: '141px wide crescent blade wave',
      4: '163px sweeping energy blade'
    },
    upg_13: {
      1: 'Fires 1 sidearm shot per volley',
      2: 'Dual-wield: fires 2 bullets per volley',
      3: 'Tri-shot fan (3 bullets) + faster fire',
      4: 'Quad-shot piercing fan (4 bullets)'
    },
    upg_14: {
      1: '1 Temporal Echo (85px pulse, 1 pierce)',
      2: '105px pulse radius & 2-target pierce',
      3: '125px pulse radius & 3-target pierce',
      4: 'Summons 2nd Echo + 145px pulse radius'
    },
    upg_15: {
      1: 'Absorbs hit + 125px knockback',
      2: '155px EMP knockback + shockwave dmg',
      3: '185px barrier burst & faster recharge',
      4: '215px heavy EMP counter-detonation'
    },
    upg_16: {
      1: 'Fires 3-pellet plasma scatter blast',
      2: 'Adds 4th pellet to scatter cone',
      3: '5-pellet blast + 2-target pierce',
      4: '6-pellet heavy scatter cone'
    },
    upg_17: {
      1: 'Small 107px gravity pull vortex',
      2: '129px vortex + stronger pull force',
      3: '151px vortex crushing wider crowds',
      4: '173px high-gravity singularity'
    },
    upg_18: {
      1: 'Fires 4 radial ice shards (0.85s freeze)',
      2: 'Fires 6 radial shards + 2 pierces (1.0s freeze)',
      3: 'Fires 8 radial shards + 3 pierces (1.15s freeze)',
      4: 'Fires 10 radial shards + 4 pierces (1.3s freeze)'
    },
    upg_19: {
      1: 'Drains 2 enemies within 146px',
      2: 'Drains 3 enemies within 172px',
      3: 'Drains 4 enemies within 198px',
      4: 'Drains 5 enemies within 224px'
    },
    upg_20: {
      1: 'Deploys 1 basic Sentinel Turret',
      2: 'Higher turret damage & faster fire rate',
      3: 'Turret rounds pierce +1 extra target',
      4: 'Upgrades to twin-barrel double shot'
    },
    upg_21: {
      1: 'Throws 1 fireball (72px burning zone)',
      2: 'Wider 90px burn zone & stronger scorch',
      3: 'Throws 2 fireballs + 108px burn zones',
      4: '126px twin inferno pools burn longer'
    },
    wpn_plasma_lance: {
      1: 'Fires 1 piercing plasma lance (4 targets)',
      2: 'Twin parallel lances + faster projectile',
      3: '3-lance spread piercing 6 targets',
      4: 'Wide 4-lance superheated beam volley'
    },
    wpn_nova_hammer: {
      1: 'Drops 1 seismic shockwave ring (115px)',
      2: 'Wider 135px tremor + heavy knockback',
      3: 'Twin staggered shockwaves on nearby pack',
      4: 'Dual 165px seismic shockwave hammers'
    },
    wpn_storm_glaive: {
      1: 'Hurls 1 ricochet storm glaive (9 bounces)',
      2: 'Faster spin + 11 bounces & 5 pierces',
      3: 'Launches 2 storm glaives in wide arc',
      4: 'Twin high-speed 13-bounce lightning glaives'
    },
    wpn_chrono_gatling: {
      1: 'Rapid 3-round kinetic burst fire',
      2: 'Tighter velocity + 4-round hyper burst',
      3: '5-round piercing gatling hailstorm',
      4: '6-round high-velocity phase barrage'
    },
    wpn_abyss_beam: {
      1: 'Dual opposing 280px sweeping beams',
      2: 'Faster sweep speed + 315px beam reach',
      3: 'Longer burn + 350px disintegration beams',
      4: 'Tri-spoke 385px abyssal beam array'
    },
    wpn_celestial_swarm: {
      1: 'Launches 4 homing explosive warheads',
      2: '5 warheads with larger 90px blast radius',
      3: '6 seeking warheads + faster flight',
      4: '7 high-yield seeker rockets'
    },
    wpn_rusty_pistol: {
      1: 'Fires 1 slow corroded slug',
      2: 'Slightly faster reload on rusty slide',
      3: 'Fires 2 wobbly scrap pellets',
      4: 'Jury-rigged double scrap volley'
    },
    wpn_misfire_coil: {
      1: 'Crackles 1 short 150px misfire spark',
      2: 'Arcs across 2 close enemies (175px)',
      3: 'Arcs across 3 enemies (200px)',
      4: 'Stabilized 4-target spark arc'
    },
    wpn_bent_launcher: {
      1: 'Lobs 1 small 38px dud shell',
      2: 'Slightly wider 46px blast wave',
      3: 'Fires 2 sluggish mortar shells',
      4: '58px twin mortar burst'
    },
    wpn_pulse_carbine: {
      1: 'Fires 2 steady kinetic pulse bolts',
      2: 'Faster muzzle velocity & tighter burst',
      3: '3-round pulse rifle burst',
      4: '4-round piercing carbine volley'
    },
    wpn_cryo_railgun: {
      1: 'Fires 1 piercing cryo rail slug (5 pierces)',
      2: 'Wider cryo shatter burst + faster cycle',
      3: 'Fires twin parallel cryo railguns',
      4: 'High-impact frost shatter rails (8 pierces)'
    },
    wpn_solar_flail: {
      1: 'Launches 1 spinning solar mace; ignites fire AoE at full extension',
      2: 'Longer chain reach & wider apex fire AoE detonation',
      3: 'Launches twin solar maces erupting in fire pools at full reach',
      4: 'Larger blazing magma area on full extension & return smash'
    },
    wpn_void_reaper: {
      1: '360° Abyssal scythe whirlwind + phantom guillotine cut + 110px vortex',
      2: 'Wider 202px scythe sweep, inward melee pull & execute bonus',
      3: 'Carves X-crossed phantom guillotine cuts + twin void vortices',
      4: 'Massive 246px spectral reaper ring + twin execute cross-cuts'
    },
    wpn_muramasa: {
      1: 'Sweeps 217px Calamity lightning crescent + Crimson Rend (+24% boss bleed)',
      2: '249px Bloodmoon blade cleave + rapid crimson bleed cuts',
      3: '281px dual counter-sweeping Muramasa lightning waves (+echo slash)',
      4: '313px screen-carving Calamity crescent waves (Vanguard Pair Boost)'
    },
    wpn_grim_reaper: {
      1: 'Summons 1 giant Grim Reaper throwing giant scythes & siphoning HP',
      2: 'Throws twin piercing scythes + drains 3 enemies',
      3: 'Throws 3 huge scythes faster + drains 4 enemies',
      4: 'Unleashes 4-scythe volley + stronger 5-target soul heal'
    },
    wpn_starheart_wisp: {
      1: 'Summons a Starheart Wisp that fires faster star-lances',
      2: 'Wisp fires twin lances with extra pierce',
      3: 'Three-lance volleys pierce through enemy packs',
      4: 'Four-lance volleys gain wider coverage and pierce'
    },
    wpn_permafrost_spire: {
      1: 'Fires freezing frost lance (1.5s freeze)',
      2: 'Wider 64px ice burst & 1.65s solid freeze',
      3: 'Launches twin parallel permafrost lances',
      4: 'Twin 7-pierce cryo lances freezing packs for 1.9s'
    },
    wpn_crimson_railblade: {
      1: 'High-crit crimson shock slash (+22% Crit Chance)',
      2: 'Wider 148px critical cleave & faster draw speed',
      3: 'Dual crimson crescent waves tearing weak points',
      4: 'Massive 186px high-crit execution arc'
    },
    wpn_phantom_sniper: {
      1: 'Piercing deadeye bolt (+34% Crit · 2.5x Crit DMG)',
      2: 'Higher muzzle velocity & +2 extra enemy pierces',
      3: 'Fires twin synchronized deadeye sniper bolts',
      4: 'Triple hyper-velocity critical rail rounds'
    },
    wpn_tempest_sphere: {
      1: 'Drops 1 crackling sky lightning sphere + 205px shock pulse wave',
      2: 'Wider 154px ground slam & 239px electric pulse wave',
      3: 'Calls twin crashing lightning spheres with 273px shockwaves',
      4: '198px crater crash & sweeping 307px storm pulse waves'
    },
    wpn_crafted_aegis_commander: {
      1: 'Fires 3-round redline laser fan + Aegis rocket every 3rd volley',
      2: 'Fires 4-round piercing fan + wider 85px Aegis missile blast',
      3: '5-round fan & twin homing Aegis missiles on command volley',
      4: '6-round hyper-velocity redline fan + twin 105px warheads'
    },
    wpn_crafted_emerald_prism_monarch: {
      1: 'Hurls 1 bouncing emerald glaive + sweeps a 250px Monarch beam',
      2: 'Extends prism beam to 290px & glaive gains +3 pierces',
      3: 'Launches twin prism glaives + opposing 325px Monarch beams',
      4: 'Twin 13-bounce glaives + 360px rapid Monarch beams'
    },
    wpn_crafted_astral_vortex_colossus: {
      1: 'Fires 1 crushing gravity shell & opens a 115px singularity well',
      2: 'Widens singularity pull to 135px + deeper shell blast',
      3: 'Fires twin gravity shells spawning crushing void wells',
      4: 'Twin high-yield gravity shells + massive 170px singularity'
    },
    wpn_crafted_prismstorm_lance: {
      1: 'Fires 3 ricochet prism spears + 3-target prism lightning arc',
      2: 'Fires 4 spears + chains prism lightning across 4 targets',
      3: '5-spear piercing spread + 5-target high-voltage arc',
      4: '6-spear storm volley + 6-target overcharged prism chain'
    },
    wpn_crafted_astral_scourge: {
      1: 'Erupts 1 ground-spike wave aimed toward the nearest foe',
      2: 'Chains a second star-metal spike wave',
      3: 'Chains 3 parallel spike waves with wider ground coverage',
      4: 'Chains 4 rising spike waves across enemy lines'
    },
    wpn_crafted_astral_tempest: {
      1: 'Crushes pack with a singularity + erupts 2 cosmic spike lines',
      2: 'Adds star-spear crossfire & widens 2 cosmic spike rifts',
      3: 'Unleashes 3 fanned cosmic rift-spike waves + gravity well',
      4: '3 wider starheart rifts + 145px singularity + 5 star-spears'
    },
    wpn_crafted_solar_void_reaper: {
      1: '360° Eclipse whirlwind + guillotine cross-cut + rift + burning vortex',
      2: 'Wider 263px spectral scythe ring & deeper solar magma pool',
      3: 'Tears X-crossed eclipse rifts + 3-blade guillotine + twin singularities',
      4: '311px full-circle Eclipse Reap, massive execute crits & burning X-rifts'
    },
    upg_crit_01: {
      1: '+8% Critical Hit Chance across all attacks',
      2: '+13% Crit Chance & +20% Critical Damage',
      3: '+18% Crit Chance & +40% Critical Damage',
      4: '+24% Crit Chance & +60% Critical Damage'
    },
    upg_crit_02: {
      1: '+5% Crit Chance & +8% Weapon Damage',
      2: '+8% Crit Chance & +14% Weapon Damage',
      3: '+11% Crit Chance & +20% Weapon Damage',
      4: '+14% Crit Chance & +26% Weapon Damage'
    },
    upg_a2_01: {
      1: 'Spawns 1 bouncing arena tornado (78px cyclone)',
      2: 'Faster cyclone travel & wider 92px suction',
      3: 'Spawns 2 bouncing tornadoes across the arena',
      4: 'Twin 108px high-velocity cyclones with stronger pull'
    },
    upg_a2_02: {
      1: 'Deploys 1 walking Laser Strider firing aimed beams',
      2: 'Longer 306px aimed laser beam & boosted damage',
      3: 'Deploys 2nd Laser Strider firing non-orbiting beams',
      4: 'Overcharged 362px aimed Citadel disintegration beams'
    },
    upg_a2_03: {
      1: 'Throws 1 piercing spear (5 pierces + 84px end burst)',
      2: '7-target spear pierce + wider 102px AoE burst',
      3: 'Hurls twin piercing spears + 120px shock burst',
      4: 'Throws 3 crystal spears (10 pierces + 138px burst)'
    },
    upg_a2_04: {
      1: 'Calls 1 falling starfall meteor (96px crater)',
      2: 'Calls twin meteors + wider 114px blast crater',
      3: 'Drops 3 staggered starfall meteors on clusters',
      4: 'Calls 4 blazing meteors (142px crater shockwave)'
    },
    upg_a2_05: {
      1: '2 orbiting emerald prism blades slice nearby foes',
      2: 'Adds 3rd orbiting blade & faster spin speed',
      3: '4 spinning prism blades + wider 137px orbit',
      4: '5 high-speed gold-edged prism chakram blades'
    },
    upg_a2_06: {
      1: 'Fires 1 Cryo-Nova frost orb freezing packs (1.5s)',
      2: 'Fires twin frost orbs + 1.65s solid freeze',
      3: 'Twin piercing Cryo-Nova orbs (114px freeze blast)',
      4: 'Launches 3 frost orbs freezing swarms for 2.0s'
    },
    upg_a3_01: {
      1: 'Fires a piercing cinderrail slug with a burning impact burst',
      2: 'Widens the burn burst and pierces through more enemies',
      3: 'Adds a second staggered slug with longer burn',
      4: 'Twin overcharged rail slugs pierce deep into enemy lines'
    },
    upg_a3_02: {
      1: '2 molten orbitals cut nearby enemies and ignite survivors',
      2: 'Adds a 3rd orbital and widens the blade ring',
      3: '4 high-heat blades with stronger burn damage',
      4: '5 furnace blades orbit at maximum reach'
    },
    upg_a3_03: {
      1: 'Calls 1 burning Starforge meteor onto the nearest threat',
      2: 'Calls twin meteors and widens their impact fields',
      3: 'Drops 3 staggered meteors onto enemy clusters',
      4: 'Calls 4 heavy meteors with lingering cinder zones'
    },
    upg_a3_06: {
      1: 'Deploys 1 Ember Relay turret',
      2: 'Turret fires faster and hits harder',
      3: 'Deploys a second Ember Relay turret',
      4: 'Turrets fire overcharged piercing ember rounds'
    },
    upg_a3_04: {
      1: 'Adds 12 maximum health and 4.8% damage reduction',
      2: 'Adds another 12 maximum health and 4.8% damage reduction',
      3: 'Adds another 12 maximum health and 4.8% damage reduction',
      4: 'Adds another 12 maximum health and 4.8% damage reduction'
    },
    upg_a3_05: {
      1: 'Restores 0.7% of maximum health each second',
      2: 'Restores 1.4% of maximum health each second',
      3: 'Restores 2.1% of maximum health each second',
      4: 'Restores 2.8% of maximum health each second'
    },
    upg_a4_01: {
      1: 'Tears 1 horizon rift pulling enemies (110px detonation)',
      2: 'Widens horizon rift to 132px with stronger inward pull',
      3: 'Spawns twin horizon rifts across nearby enemy clusters',
      4: 'Twin 156px singularities with rapid temporal collapse'
    },
    upg_a4_02: {
      1: 'Deploys 1 Chrono Sentinel firing celestial bolts',
      2: 'Increases Sentinel bolt pierce & fire speed',
      3: 'Deploys 2nd Chrono Sentinel firing dual volleys',
      4: 'Dual overcharged Sentinels launch tri-bolt spreads'
    },
    upg_a4_03: {
      1: 'Fires 2 piercing chromatic star-bolts',
      2: 'Fires 3 star-bolts + fracturing prismatic shards',
      3: '4 star-bolts piercing 6 enemies per volley',
      4: '5-bolt constellation fan with high-velocity shards'
    },
    upg_a4_04: {
      1: '+6% Fire Rate, +4% Move Speed & +15% Crit DMG',
      2: '+12% Fire Rate, +8% Move Speed & +30% Crit DMG',
      3: '+18% Fire Rate, +12% Move Speed & +45% Crit DMG',
      4: '+24% Fire Rate, +16% Move Speed & +60% Crit DMG'
    },
    wpn_astral_prism_cannon: {
      1: 'Fires 2 splitting astral prism cannon shells',
      2: 'Wider 105px chromatic blast + 4 prism shards',
      3: '3-shell prism cannon salvo with deeper splash',
      4: '4-shell hyper-prism barrage with piercing shards'
    },
    wpn_chrono_halberd: {
      1: 'Sweeps 190px temporal halberd wave + piercing blade beam',
      2: 'Wider 220px arc + twin piercing halberd beams',
      3: '250px double crescent cleave + extended shock reach',
      4: '280px chronometric execution cleave + 3 beams'
    },
    wpn_celestial_seraph_bow: {
      1: 'Fires 3 high-crit starlight arrows (+24% Crit Chance)',
      2: 'Fires 4 piercing celestial arrows with homing feathers',
      3: '5-arrow golden seraph volley piercing 6 foes',
      4: '6-arrow hyper-velocity starlight storm'
    },
    wpn_celestial_judgment: {
      1: 'Drops twin orbital Judgment beams on dense enemy packs',
      2: 'Widens 135px celestial detonation craters + faster cycle',
      3: 'Calls 3 Judgment pillars leaving burning starfields',
      4: 'Calls 4 towering 165px Judgment pillars'
    },
    wpn_aegis_drone_core: {
      1: 'Deploys 2 orbiting aegis drones firing twin piercing bolts',
      2: 'Faster bolt fans with wider 3-bolt spread',
      3: 'Gains a third drone + piercing radiant lances',
      4: '4-bolt piercing salvos from all three drones'
    },
    wpn_void_serpent_sigil: {
      1: 'Coiling serpent spits single piercing void fangs',
      2: 'Faster coil strikes + 2-fang venom crossfire',
      3: 'Heavier fangs pierce 4 targets + tighter coil',
      4: 'Twin enlarged fangs with corrosive void trails'
    },
    wpn_celestial_leviathan: {
      1: 'Celestial leviathan sweeps twin rotating starfire beams',
      2: 'Faster beam sweep + seeking star-bolt rains',
      3: 'Third beam arc + heavier star-bolt volleys',
      4: 'Wider 380px beam reach + star-dust afterimage trail'
    },
    wpn_crafted_temporal_sentinel: {
      1: 'Fires 3-bolt sentinel volley + rotating astrolabe ring',
      2: '4-bolt volley + wider 135px horizon pulse',
      3: '5-bolt piercing volley + dual sentinel beam',
      4: '6-bolt celestial sentinel fan + 165px shock pulse'
    },
    wpn_crafted_chronos_warden: {
      1: 'Hurls 2 chronometric prism lances + sweeping Warden arc',
      2: '3 piercing lances + 220px counter-sweep slash',
      3: '4-lance crossfire + twin Warden shock rings',
      4: '5-lance warden storm + massive 260px temporal slash'
    },
    wpn_crafted_chronos_oblivion: {
      1: 'Unleashes 4-spoke event-horizon cleave + void-star nova',
      2: 'Widens horizon rifts & launches 6 chasing star-bolts',
      3: '5-spoke Oblivion cross-slash + twin 160px singularities',
      4: 'Cataclysmic 8-star Oblivion nova + triple horizon rifts'
    },
    wpn_crafted_eternity_sovereign: {
      1: 'Wields 5-spoke Sovereign requiem cleave + collapsing eternity well',
      2: 'Widens sovereign horizon rifts & launches 8 chasing zenith bolts',
      3: '6-spoke Requiem cross-slash + twin 210px sovereign singularities',
      4: 'Apocalyptic Sovereign nova + triple horizon rifts + prism spear storm'
    },
    wpn_cinder_hound_pack: {
      1: 'Deploys 2 roaming Ember Hounds that sprint into enemies with fiery rams',
      2: 'Faster hound sprints + wider scorching ram blast radius',
      3: 'Calls a third Ember Hound to hunt surrounding packs',
      4: 'Heavier blazing ram impacts with stronger knockback'
    },
    wpn_arcane_prism_tome: {
      1: 'Fires 4 homing arcane bolts bursting into small prism rings',
      2: '5 homing bolts with wider nova detonation radius',
      3: '6 piercing prism bolts curving across dense packs',
      4: '7 high-velocity arcane bolts with chain nova blasts'
    },
    wpn_solar_astrolabe_staff: {
      1: 'Aligns 3 radiant solar pillars around enemy clusters',
      2: 'Launches bonus piercing star-spears from each solar alignment',
      3: 'Calls 4 scorching solar pillars with wider blast radius',
      4: '5-pillar golden solar constellation + rapid spear volley'
    },
    wpn_abyssal_comet_scepter: {
      1: 'Drops 2 abyssal comets opening micro gravity wells',
      2: 'Comets shatter into 4 seeking void shards on impact',
      3: 'Calls 3 crushing abyssal comets with wider gravity pull',
      4: '6 seeking void shards + heavier singularity crush'
    },
    wpn_crafted_forge_juggernaut: {
      1: 'Deploys a hulking Forgeborn Juggernaut that stomps into swarms',
      2: 'Wider seismic ram blast + faster march speed',
      3: 'Adds a second Forgeborn Juggernaut to pincer enemy packs',
      4: 'Massive molten stomp waves launching enemies backward'
    },
    wpn_crafted_astral_choir: {
      1: 'Calls 2 close-guard Astral Seraphs firing piercing star-lances',
      2: 'Synchronized 3-lance seraph volleys + gentle healing pulse',
      3: 'Summons a third Astral Seraph orbiting tightly beside you',
      4: '4-lance emerald-cyan prism fans with rapid fire rate'
    },
    wpn_crafted_starforge_grimoire: {
      1: 'Calls 3 molten arcane meteors + 4 radial seeking star-bolts',
      2: 'Expands meteor craters & adds 2 extra seeking prism bolts',
      3: '4 overlapping Starforge meteors + fiery shockwave ring',
      4: '5 cataclysmic meteors + piercing prism bolt barrage'
    },
    wpn_crafted_ember_railbow: {
      1: 'Fires twin blazing rail-arrows that pierce & ignite lines',
      2: 'Adds fiery blast shockwaves on center arrow hits',
      3: '3 piercing molten arrows with wider explosion radius',
      4: '4 rapid Emberforged arrows carving scorched lanes'
    },
    wpn_crafted_singularity_ballista: {
      1: 'Launches 2 colossal star-bolts that spawn mini gravity wells',
      2: 'Adds seeking star-shrapnel shards along bolt impacts',
      3: '3 piercing ballista bolts + deeper singularity pull',
      4: '4 heavy void-star bolts detonating dense homing shrapnel'
    }
  }

  return perUpgrade[upgradeId]?.[lv] || `Increases weapon power & scaling to Level ${lv}`
}

export function getUpgradeOverdriveHint(upgradeId: string): string {
  const hints: Record<string, string> = {
    upg_01: 'LV 5 OVERDRIVE: Deploys 3 Drones firing piercing twin cyan lasers',
    upg_02: 'LV 5 OVERDRIVE: Launches 3-rocket salvo with massive 132px blast',
    upg_03: 'LV 5 OVERDRIVE: Dual opposing 340px hyper-beams sweep continuously',
    upg_04: 'LV 5 OVERDRIVE: 260px coin pull & heavy golden EMP detonation',
    upg_05: 'LV 5 OVERDRIVE: Hurls 3 giant gold sawblades with 12 bounces',
    upg_06: 'LV 5 OVERDRIVE: Chains super-arc lightning across 11 enemies (435px)',
    upg_07: 'LV 5 OVERDRIVE: Drops a 3-blast 165px orbital satellite cluster',
    upg_08: 'LV 5 OVERDRIVE: 245px blizzard aura dealing heavy continuous frost damage',
    upg_09: 'LV 5 OVERDRIVE: Restores 5% Max HP rapidly & boosts survivability',
    upg_10: 'LV 5 OVERDRIVE: Wide 5-stream inferno cone with 6-pierce fire jets',
    upg_11: 'LV 5 OVERDRIVE: Deflects attacks every 20s with 245px shockwave & counter-bolts',
    upg_12: 'LV 5 OVERDRIVE: Massive 185px full-sweep crimson-cyan nova slash',
    upg_13: 'LV 5 OVERDRIVE: 5-bullet piercing kinetic bullet storm',
    upg_14: 'LV 5 OVERDRIVE: Dual Phase Shadows with 165px chrono shockwaves',
    upg_15: 'LV 5 OVERDRIVE: Deflects attacks every 20s with 245px EMP counter-blast',
    upg_16: 'LV 5 OVERDRIVE: 7-pellet piercing hyper-scatter blast',
    upg_17: 'LV 5 OVERDRIVE: Twin 195px black hole vortices crush & pull swarms',
    upg_18: 'LV 5 OVERDRIVE: 12 radial piercing cryo shards freeze crowds',
    upg_19: 'LV 5 OVERDRIVE: Siphons HP from 6 enemies within 250px',
    upg_20: 'LV 5 OVERDRIVE: Deploys 2 Twin-Rail Overcharged Piercing Turrets',
    upg_21: 'LV 5 OVERDRIVE: Hurls 3 giant solar fireballs leaving 144px magma burn zones',
    wpn_plasma_lance: 'LV 5 OVERDRIVE: Fires 5-lance golden plasma fan piercing 8 foes',
    wpn_nova_hammer: 'LV 5 OVERDRIVE: Triple 195px golden nova slams crush entire packs',
    wpn_storm_glaive: 'LV 5 OVERDRIVE: Unleashes 3 massive 16-bounce storm glaives',
    wpn_chrono_gatling: 'LV 5 OVERDRIVE: Continuous 7-round piercing laser gatling storm',
    wpn_abyss_beam: 'LV 5 OVERDRIVE: 4-spoke 420px hyper-disintegration prism sweep',
    wpn_celestial_swarm: 'LV 5 OVERDRIVE: 8 homing apex warheads with 120px blasts',
    wpn_rusty_pistol: 'LV 5 OVERDRIVE: Salvaged 3-slug piercing scrap burst',
    wpn_misfire_coil: 'LV 5 OVERDRIVE: Overvolted 5-target 240px chain spark',
    wpn_bent_launcher: 'LV 5 OVERDRIVE: 3-shell 72px jury-rigged cluster mortar',
    wpn_pulse_carbine: 'LV 5 OVERDRIVE: 5-round high-velocity piercing carbine barrage',
    wpn_cryo_railgun: 'LV 5 OVERDRIVE: Tri-barrel 10-pierce sub-zero shatter rail volley',
    wpn_solar_flail: 'LV 5 OVERDRIVE: Launches 3 spinning solar maces detonating huge apex fire areas',
    wpn_void_reaper:
      'LV 5 OVERDRIVE: Cataclysmic 268px spectral scythe whirlwind, triple dimensional guillotine cuts & twin singularities',
    wpn_muramasa: 'LV 5 OVERDRIVE: 3–4 blazing 345px+ Calamity lightning crescent waves + massive Crimson Rend boss bleed',
    wpn_grim_reaper: 'LV 5 OVERDRIVE: Towering Death Reaper unleashes 5 giant scythes & 6-target soul siphon',
    wpn_starheart_wisp:
      'LV 5 OVERDRIVE: Five piercing star-lances trigger a close-range Starburst Pulse',
    wpn_permafrost_spire: 'LV 5 OVERDRIVE: Tri-lance glacial barrage freezing enemies solid for 2.1s',
    wpn_crimson_railblade: 'LV 5 OVERDRIVE: Sweeps dual 220px crimson execution crescents with lethal crits',
    wpn_phantom_sniper: 'LV 5 OVERDRIVE: 4-round piercing Deadeye salvo tearing through entire waves',
    wpn_tempest_sphere: 'LV 5 OVERDRIVE: Drops 3 towering lightning spheres unleashing massive 341px+ skyfall pulse waves',
    wpn_crafted_aegis_commander:
      'LV 5 OVERDRIVE: 7-round piercing Redline barrage + triple homing Aegis warheads',
    wpn_crafted_emerald_prism_monarch:
      'LV 5 OVERDRIVE: 3 bouncing Sovereign glaives + tri-spoke 400px Monarch beams',
    wpn_crafted_astral_vortex_colossus:
      'LV 5 OVERDRIVE: 3 devastating singularity shells + twin 195px black-hole wells',
    wpn_crafted_prismstorm_lance:
      'LV 5 OVERDRIVE: 7 ricochet Prismstorm spears + 8-target prism lightning storm',
    wpn_crafted_astral_scourge:
      'LV 5 OVERDRIVE: Unleashes 5 successive ground-spike waves across the battlefield',
    wpn_crafted_astral_tempest:
      'LV 5 OVERDRIVE: 5 fanned cosmic rift-spike waves + dual singularities + 7 star-spears',
    wpn_crafted_solar_void_reaper:
      'LV 5 OVERDRIVE: Full-circle 335px Eclipse Scythe whirlwind, 4-blade guillotine star-cross rifts & twin burning singularities',
    upg_crit_01: 'LV 5 OVERDRIVE: +30% Critical Hit Chance & +85% Critical Damage across all weapons',
    upg_crit_02: 'LV 5 OVERDRIVE: +18% Crit Chance, +34% Weapon Damage & +35% Critical Damage',
    upg_a2_01: 'LV 5 OVERDRIVE: Spawns 3 hyper-cyclones bouncing wildly with crackling storm cores',
    upg_a2_02: 'LV 5 OVERDRIVE: Twin Apex Laser Striders sweep 3-beam non-orbiting laser arrays',
    upg_a2_03: 'LV 5 OVERDRIVE: Hurls 4 Golden Astral Spears (14 pierces) erupting in 160px supernovas',
    upg_a2_04: 'LV 5 OVERDRIVE: 5 Starfall Meteors bombard the arena leaving 164px super-craters',
    upg_a2_05: 'LV 5 OVERDRIVE: 6 Golden Prism Chakrams orbit at hypersonic speed shredding swarms',
    upg_a2_06: 'LV 5 OVERDRIVE: 4 Permafrost Cryo-Nova orbs freeze entire waves solid for 2.2s',
    upg_a3_01: 'LV 5 OVERDRIVE: A twin-barrel cinderrail pierces 18 targets and ignites the impact zone',
    upg_a3_02: 'LV 5 OVERDRIVE: 6 orbiting magma blades shred swarms in a wide burning ring',
    upg_a3_03: 'LV 5 OVERDRIVE: 5 star-metal meteors create massive overlapping cinder fields',
    upg_a3_04: 'LV 5 OVERDRIVE: Maximum armor and +60 bonus maximum health',
    upg_a3_05: 'LV 5 OVERDRIVE: Rapid reactor regeneration restores 3.5% max health per second',
    upg_a3_06: 'LV 5 OVERDRIVE: 3 paired Ember Relay turrets fire overcharged piercing rounds',
    upg_a4_01: 'LV 5 OVERDRIVE: Triple 180px Singularity Horizon Rifts crush & implode waves',
    upg_a4_02: 'LV 5 OVERDRIVE: Deploys 3 Apex Chrono Sentinels firing piercing celestial streams',
    upg_a4_03: 'LV 5 OVERDRIVE: 7-bolt Constellation Barrage shattering into dense prism shards',
    upg_a4_04: 'LV 5 OVERDRIVE: +30% Fire Rate, +20% Move Speed & +80% Critical Damage',
    wpn_astral_prism_cannon:
      'LV 5 OVERDRIVE: 5-shell Prismatic Cataclysm splitting into 6-shard crystal bursts',
    wpn_chrono_halberd:
      'LV 5 OVERDRIVE: Massive 315px Temporal Halberd cleave + 4-beam horizon wave',
    wpn_celestial_seraph_bow:
      'LV 5 OVERDRIVE: 8-arrow Seraphic Rain piercing 10 enemies with lethal starlight crits',
    wpn_celestial_judgment:
      'LV 5 OVERDRIVE: Calls 5 blinding 190px Judgment Pillars incinerating entire screens',
    wpn_aegis_drone_core:
      'LV 5 OVERDRIVE: 3-drone 4-bolt piercing storms + overcharging radiant pulses',
    wpn_void_serpent_sigil:
      'LV 5 OVERDRIVE: Triple-fang venom fan + corrosive serpent pulse strikes',
    wpn_celestial_leviathan:
      'LV 5 OVERDRIVE: Choir Cataclysm — triple starfire beam storm + 9-bolt seeking starfall',
    wpn_crafted_temporal_sentinel:
      'LV 5 OVERDRIVE: 8-bolt Astrolabe Volley + sweeping 195px Sentinel nova pulse',
    wpn_crafted_chronos_warden:
      'LV 5 OVERDRIVE: 6 piercing Warden Lances + 300px dual chronometric ring slashes',
    wpn_crafted_chronos_oblivion:
      'LV 5 OVERDRIVE: Event Horizon Apocalyptic Slash, 12-star nova & triple 185px singularities',
    wpn_crafted_eternity_sovereign:
      'LV 5 OVERDRIVE: Sovereign Requiem Apocalypse, 14-star nova & triple 240px eternity singularities',
    wpn_cinder_hound_pack:
      'LV 5 OVERDRIVE: Pack of 3 blazing Ember Hounds delivering rapid explosive ram charges',
    wpn_arcane_prism_tome:
      'LV 5 OVERDRIVE: 8-bolt homing Arcane Prism Storm erupting into luminous nova rings',
    wpn_solar_astrolabe_staff:
      'LV 5 OVERDRIVE: 6 golden Solar Pillars + 8-spear radiant astrolabe burst',
    wpn_abyssal_comet_scepter:
      'LV 5 OVERDRIVE: 4 crushing Abyssal Comets, expanded gravity wells & 8 seeking void shards',
    wpn_crafted_forge_juggernaut:
      'LV 5 OVERDRIVE: Twin Forgeborn Juggernauts unleashing colossal 140px seismic magma slams',
    wpn_crafted_astral_choir:
      'LV 5 OVERDRIVE: 3 Astral Seraphs firing golden 5-lance beams & pulsing restorative choir waves',
    wpn_crafted_starforge_grimoire:
      'LV 5 OVERDRIVE: 6 Starforge Cataclysm meteors + 10 radial seeking prism bolts',
    wpn_crafted_ember_railbow:
      'LV 5 OVERDRIVE: 5 blazing rail-arrows piercing 14 enemies with roaring ember explosions',
    wpn_crafted_singularity_ballista:
      'LV 5 OVERDRIVE: 5 colossal star-ballista bolts + triple gravity wells & 8 homing shards'
  }
  return hints[upgradeId] || 'LV 5 OVERDRIVE: Massive damage, speed, and evolved weapon pattern'
}

// ============================================
// COIN SYSTEM
// ============================================

export const COIN_CONFIG = {
  // Coin collection
  COIN_RADIUS: 20, // pixels
  COIN_MAGNET_RANGE: 150, // pixels (auto-collect range)
  COIN_MAGNET_SPEED: 500, // pixels per second
  
  // Coin values (per enemy type)
  COIN_VALUE_SPAWNER: 1,
  COIN_VALUE_FAST: 2,
  COIN_VALUE_RANGED: 5,
  COIN_VALUE_BOSS: 50,
  
  // Coin decay (if not collected)
  COIN_DECAY_ENABLED: false,
  COIN_DECAY_SECONDS: 10,
} as const

// ============================================
// COLLISION SYSTEM
// ============================================

export const COLLISION_CONFIG = {
  // Collision detection type
  COLLISION_TYPE: 'circle-to-circle' as const, // 'circle-to-circle' | 'aabb'
  
  // Circle collision: hit when Distance < (Radius₁ + Radius₂)
  // AABB collision: hit when rectangles overlap
} as const

// ============================================
// LEVEL UP SYSTEM
// ============================================

export const LEVEL_UP_CONFIG = {
  // Experience curve
  XP_PER_WAVE: 100,
  XP_PER_ENEMY_KILL: 10,
  XP_PER_BOSS_KILL: 100,
  
  // XP required for level up (scales smoothly in endless mode, 240 at level 1)
  XP_TO_LEVEL: 240,
  XP_PER_LEVEL_INCREMENT: 48,
  XP_LEVEL_CAP_STEP: 720,
  
  // Endless leveling (no level 10 cap)
  MAX_LEVEL: Number.POSITIVE_INFINITY,
  
  // Card selection timeout
  CARD_SELECTION_TIMEOUT_SECONDS: 30,
  
  // Auto-select if timeout
  AUTO_SELECT_ENABLED: true,
} as const

/**
 * Endless XP curve: 240 XP at level 1, scaling smoothly (+48/level, capped step growth at +720 -> 960 XP/level)
 */
export function getXpForNextLevel(currentLevel: number): number {
  const safeLevel = Math.max(1, Math.floor(currentLevel))
  return (
    LEVEL_UP_CONFIG.XP_TO_LEVEL +
    Math.min(LEVEL_UP_CONFIG.XP_LEVEL_CAP_STEP, (safeLevel - 1) * LEVEL_UP_CONFIG.XP_PER_LEVEL_INCREMENT)
  )
}

// ============================================
// ACHIEVEMENT THRESHOLDS
// ============================================

export const ACHIEVEMENT_THRESHOLDS = {
  // ach_01: First Contact
  FIRST_CONTACT_ENEMIES: 100,
  
  // ach_02: Gold Hoarder
  GOLD_HOARDER_COINS: 500,
  
  // ach_03: Swarmslayer
  SWARMSLAYER_ENEMIES: 1000,
  
  // ach_04: Untouchable
  UNTOUCHABLE_STREAK: 3,
  
  // Additional thresholds for display
  KILL_STREAK_THRESHOLDS: [5, 10, 20, 50, 100],
  WAVE_STREAK_THRESHOLDS: [3, 5, 10, 20, 50],
  COIN_COLLECTION_THRESHOLDS: [100, 500, 1000, 5000, 10000],
} as const

// ============================================
// GAME STATE MACHINE
// ============================================

export type GameState = 
  | 'MENU'
  | 'LOADOUT_SELECT'
  | 'PLAYING'
  | 'WAVE_BREATHER'
  | 'LEVEL_UP'
  | 'LEVEL_UP_PAUSE'
  | 'GAME_OVER'
  | 'PAUSED'

// Transition map
// MENU -> LOADOUT_SELECT -> PLAYING -> WAVE_BREATHER -> LEVEL_UP -> PLAYING
// PLAYING -> LEVEL_UP_PAUSE (when wave ends)
// PLAYING -> GAME_OVER (on player death)
// Any -> PAUSED (on pause)
// PAUSED -> Previous state (on resume)

// ============================================
// RENDERING CONFIGURATION
// ============================================

export const RENDER_CONFIG = {
  // Camera follow
  CAMERA_FOLLOW_SMOOTHING: 0.1, // 0 = instant, 1 = very smooth
  
  // Zoom level
  ZOOM_LEVEL: 1.0,
  MIN_ZOOM: 0.5,
  MAX_ZOOM: 2.0,
  
  // Particle effects
  PARTICLE_ENABLED: true,
  MAX_PARTICLES: 100,
  
  // Blood/splatter effects
  ENABLE_GORE: true,
  
  // Screen shake
  SCREEN_SHAKE_ENABLED: true,
  SCREEN_SHAKE_INTENSITY: 5, // pixels
  SCREEN_SHAKE_DURATION: 0.1, // seconds
} as const

// ============================================
// AUDIO CONFIGURATION
// ============================================

export const AUDIO_CONFIG = {
  // Master volume (0-1)
  MASTER_VOLUME: 0.7,
  
  // Individual volume channels
  MUSIC_VOLUME: 0.5,
  SFX_VOLUME: 0.8,
  AMBIENCE_VOLUME: 0.3,
  
  // Audio files (to be implemented)
  SOUNDTRACK_FILES: [
    'soundtrack_01.mp3',
    'soundtrack_02.mp3',
    'soundtrack_03.mp3',
  ],
  
  // SFX files
  SFX_FILES: {
    PLAYER_HIT: 'sfx_player_hit.mp3',
    ENEMY_HIT: 'sfx_enemy_hit.mp3',
    ENEMY_DEATH: 'sfx_enemy_death.mp3',
    COIN_COLLECT: 'sfx_coin_collect.mp3',
    LEVEL_UP: 'sfx_level_up.mp3',
    GAME_OVER: 'sfx_game_over.mp3',
    WAVE_START: 'sfx_wave_start.mp3',
    BOSS_SPAWN: 'sfx_boss_spawn.mp3',
  },
} as const

// ============================================
// ACCESSIBILITY CONFIGURATION
// ============================================

export const ACCESSIBILITY_CONFIG = {
  // High contrast mode
  HIGH_CONTRAST_ENABLED: false,
  
  // Colorblind modes
  COLORBLIND_MODE: 'none' as 'none' | 'deuteranopia' | 'protanopia' | 'tritanopia',
  
  // Screen reader support
  SCREEN_READER_ENABLED: false,
  
  // Reduced motion
  REDUCED_MOTION_ENABLED: false,
  
  // Text size
  TEXT_SIZE: 'normal' as 'small' | 'normal' | 'large' | 'xlarge',
  
  // UI scale
  UI_SCALE: 1.0,
} as const
