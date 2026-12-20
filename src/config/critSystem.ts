/**
 * Critical Strike System, Crit Upgrades & Floating Crit Text Helpers
 * Shared across combat loop, Shop gear, Codex, LevelUpModal, and unit tests.
 */

import type { UpgradesRow } from '../types/database'

export const CRIT_CONFIG = {
  BASE_CRIT_CHANCE: 0,
  BASE_CRIT_MULTIPLIER: 2.0,
  MAX_CRIT_CHANCE: 0.9,
  CRIT_TEXT_COLOR: '#FF2E43',
  CRIT_TEXT_DURATION: 1.25,
  NORMAL_TEXT_DURATION: 0.45,
  CRIT_TEXT_SWAY_SPEED: 9.5,
  CRIT_TEXT_SWAY_AMPLITUDE: 0.24
} as const

export const UNIVERSAL_CRIT_UPGRADES: UpgradesRow[] = [
  {
    id: 'upg_crit_01',
    name: 'Precision Optics Matrix',
    category: 'Passive',
    damage: 0,
    cooldown_s: 0,
    special: '+8%..+30% Crit Chance',
    function_desc:
      'Calibrates neural targeting optics across all weapons, sharply increasing Critical Hit Chance and Critical Damage.'
  },
  {
    id: 'upg_crit_02',
    name: 'Executioner Overclock',
    category: 'Passive',
    damage: 0,
    cooldown_s: 0,
    special: '+5%..+18% Crit · +Weapon DMG',
    function_desc:
      'Amplifies weak-point lethality across all attacks, boosting Critical Hit Chance and total Weapon Damage.'
  }
]

export const UNIVERSAL_CRIT_UPGRADE_IDS = new Set<string>(
  UNIVERSAL_CRIT_UPGRADES.map((u) => u.id)
)

export interface WeaponCritProfile {
  critChanceBonus: number
  critDamageBonus: number
}

const WEAPON_CRIT_PROFILES: Record<string, WeaponCritProfile> = {
  wpn_crimson_railblade: { critChanceBonus: 0.22, critDamageBonus: 0.3 },
  wpn_phantom_sniper: { critChanceBonus: 0.34, critDamageBonus: 0.5 },
  wpn_muramasa: { critChanceBonus: 0.28, critDamageBonus: 0.65 },
  wpn_grim_reaper: { critChanceBonus: 0.2, critDamageBonus: 0.3 },
  wpn_starheart_wisp: { critChanceBonus: 0.12, critDamageBonus: 0.25 },
  wpn_aegis_drone_core: { critChanceBonus: 0.18, critDamageBonus: 0.4 },
  wpn_void_serpent_sigil: { critChanceBonus: 0.24, critDamageBonus: 0.6 },
  wpn_celestial_leviathan: { critChanceBonus: 0.3, critDamageBonus: 0.75 },
  wpn_tempest_sphere: { critChanceBonus: 0.25, critDamageBonus: 0.45 },
  wpn_cryo_railgun: { critChanceBonus: 0.12, critDamageBonus: 0.15 },
  wpn_abyss_beam: { critChanceBonus: 0.1, critDamageBonus: 0.15 },
  wpn_void_reaper: { critChanceBonus: 0.14, critDamageBonus: 0.2 },
  wpn_crafted_aegis_commander: { critChanceBonus: 0.14, critDamageBonus: 0.2 },
  wpn_crafted_emerald_prism_monarch: { critChanceBonus: 0.14, critDamageBonus: 0.25 },
  wpn_crafted_astral_vortex_colossus: { critChanceBonus: 0.12, critDamageBonus: 0.25 },
  wpn_crafted_prismstorm_lance: { critChanceBonus: 0.16, critDamageBonus: 0.3 },
  wpn_crafted_astral_scourge: { critChanceBonus: 0.2, critDamageBonus: 0.35 },
  wpn_crafted_solar_void_reaper: { critChanceBonus: 0.24, critDamageBonus: 0.45 },
  wpn_crafted_astral_tempest: { critChanceBonus: 0.26, critDamageBonus: 0.5 },
  wpn_astral_prism_cannon: { critChanceBonus: 0.18, critDamageBonus: 0.3 },
  wpn_chrono_halberd: { critChanceBonus: 0.26, critDamageBonus: 0.45 },
  wpn_celestial_seraph_bow: { critChanceBonus: 0.32, critDamageBonus: 0.75 },
  wpn_celestial_judgment: { critChanceBonus: 0.3, critDamageBonus: 0.65 },
  wpn_crafted_temporal_sentinel: { critChanceBonus: 0.18, critDamageBonus: 0.35 },
  wpn_crafted_chronos_warden: { critChanceBonus: 0.25, critDamageBonus: 0.5 },
  wpn_crafted_chronos_oblivion: { critChanceBonus: 0.32, critDamageBonus: 0.75 },
  wpn_crafted_eternity_sovereign: { critChanceBonus: 0.36, critDamageBonus: 0.9 },
  wpn_cinder_hound_pack: { critChanceBonus: 0.14, critDamageBonus: 0.28 },
  wpn_arcane_prism_tome: { critChanceBonus: 0.18, critDamageBonus: 0.32 },
  wpn_solar_astrolabe_staff: { critChanceBonus: 0.22, critDamageBonus: 0.42 },
  wpn_abyssal_comet_scepter: { critChanceBonus: 0.26, critDamageBonus: 0.55 },
  wpn_crafted_forge_juggernaut: { critChanceBonus: 0.2, critDamageBonus: 0.45 },
  wpn_crafted_astral_choir: { critChanceBonus: 0.24, critDamageBonus: 0.52 },
  wpn_crafted_starforge_grimoire: { critChanceBonus: 0.26, critDamageBonus: 0.58 },
  wpn_crafted_ember_railbow: { critChanceBonus: 0.26, critDamageBonus: 0.56 },
  wpn_crafted_singularity_ballista: { critChanceBonus: 0.3, critDamageBonus: 0.72 },
  upg_a4_01: { critChanceBonus: 0.1, critDamageBonus: 0.2 },
  upg_a4_03: { critChanceBonus: 0.16, critDamageBonus: 0.3 },
  upg_a2_03: { critChanceBonus: 0.12, critDamageBonus: 0.2 },
  upg_12: { critChanceBonus: 0.1, critDamageBonus: 0.15 },
  upg_06: { critChanceBonus: 0.08, critDamageBonus: 0.15 }
}

export function getWeaponCritProfile(weaponId?: string | null): WeaponCritProfile {
  if (!weaponId) return { critChanceBonus: 0, critDamageBonus: 0 }
  return WEAPON_CRIT_PROFILES[weaponId] ?? { critChanceBonus: 0, critDamageBonus: 0 }
}

export interface PassiveCritUpgradeTotals {
  critChanceBonus: number
  critDamageBonus: number
  weaponDamageMultiplierBonus: number
}

export function getPassiveCritUpgradeBonuses(
  upgradeLevels: Record<string, number>
): PassiveCritUpgradeTotals {
  let critChanceBonus = 0
  let critDamageBonus = 0
  let weaponDamageMultiplierBonus = 0

  const opticsLv = Math.max(0, Math.min(5, Math.floor(upgradeLevels['upg_crit_01'] || 0)))
  if (opticsLv > 0) {
    const chanceByLv = [0, 0.08, 0.13, 0.18, 0.24, 0.3]
    const dmgByLv = [0, 0, 0.2, 0.4, 0.6, 0.85]
    critChanceBonus += chanceByLv[opticsLv] ?? 0.3
    critDamageBonus += dmgByLv[opticsLv] ?? 0.85
  }

  const execLv = Math.max(0, Math.min(5, Math.floor(upgradeLevels['upg_crit_02'] || 0)))
  if (execLv > 0) {
    const chanceByLv = [0, 0.05, 0.08, 0.11, 0.14, 0.18]
    const dmgMultByLv = [0, 0.08, 0.14, 0.2, 0.26, 0.34]
    critChanceBonus += chanceByLv[execLv] ?? 0.18
    weaponDamageMultiplierBonus += dmgMultByLv[execLv] ?? 0.34
  }

  const capLv = Math.max(0, Math.min(5, Math.floor(upgradeLevels['upg_a4_04'] || 0)))
  if (capLv > 0) {
    const chanceByLv = [0, 0.04, 0.08, 0.12, 0.16, 0.2]
    const dmgByLv = [0, 0.1, 0.2, 0.3, 0.42, 0.55]
    critChanceBonus += chanceByLv[capLv] ?? 0.2
    critDamageBonus += dmgByLv[capLv] ?? 0.55
  }

  return {
    critChanceBonus: Number(critChanceBonus.toFixed(3)),
    critDamageBonus: Number(critDamageBonus.toFixed(3)),
    weaponDamageMultiplierBonus: Number(weaponDamageMultiplierBonus.toFixed(3))
  }
}

export function getTemporalCapacitorBonuses(
  upgradeLevels: Record<string, number>
): {
  fireRateMultiplierBonus: number
  speedMultiplierBonus: number
} {
  const capLv = Math.max(0, Math.min(5, Math.floor(upgradeLevels['upg_a4_04'] || 0)))
  if (capLv <= 0) {
    return { fireRateMultiplierBonus: 0, speedMultiplierBonus: 0 }
  }
  const fireRateTable = [0, 0.08, 0.15, 0.22, 0.3, 0.38]
  const speedTable = [0, 0.06, 0.11, 0.16, 0.22, 0.28]
  return {
    fireRateMultiplierBonus: fireRateTable[capLv] ?? 0.38,
    speedMultiplierBonus: speedTable[capLv] ?? 0.28
  }
}

export interface CriticalRollResult {
  damage: number
  isCrit: boolean
  critChance: number
  critMultiplier: number
}

export function rollCriticalHit(params: {
  baseDamage: number
  baseCritChance?: number
  heroCritChance?: number
  accessoryCritChance?: number
  upgradeCritChance?: number
  weaponCritChance?: number
  heroCritDamageBonus?: number
  accessoryCritDamageBonus?: number
  upgradeCritDamageBonus?: number
  weaponCritDamageBonus?: number
  canCrit?: boolean
  rng?: () => number
}): CriticalRollResult {
  const safeBaseDmg = Math.max(1, params.baseDamage)
  const totalChance = Math.max(
    0,
    Math.min(
      CRIT_CONFIG.MAX_CRIT_CHANCE,
      (params.baseCritChance ?? CRIT_CONFIG.BASE_CRIT_CHANCE) +
        (params.heroCritChance ?? 0) +
        (params.accessoryCritChance ?? 0) +
        (params.upgradeCritChance ?? 0) +
        (params.weaponCritChance ?? 0)
    )
  )
  const critMultiplier = Math.max(
    1.25,
    CRIT_CONFIG.BASE_CRIT_MULTIPLIER +
      (params.heroCritDamageBonus ?? 0) +
      (params.accessoryCritDamageBonus ?? 0) +
      (params.upgradeCritDamageBonus ?? 0) +
      (params.weaponCritDamageBonus ?? 0)
  )

  if (params.canCrit === false) {
    return {
      damage: Math.max(1, Math.round(safeBaseDmg)),
      isCrit: false,
      critChance: totalChance,
      critMultiplier
    }
  }

  const rngFn = params.rng ?? Math.random
  const isCrit = rngFn() < totalChance
  const finalDamage = isCrit
    ? Math.max(1, Math.round(safeBaseDmg * critMultiplier))
    : Math.max(1, Math.round(safeBaseDmg))

  return {
    damage: finalDamage,
    isCrit,
    critChance: Number(totalChance.toFixed(4)),
    critMultiplier: Number(critMultiplier.toFixed(2))
  }
}

export interface DamageFloatingTextProfile {
  fontSize: number
  duration: number
  strokeWidth: number
  popBoost: number
}

export function getDamageFloatingTextProfile(
  damage: number,
  isCrit: boolean
): DamageFloatingTextProfile {
  const safeDamage = Math.max(1, Number.isFinite(damage) ? damage : 1)
  const magnitude = Math.min(5.5, Math.max(0, Math.log10(safeDamage) - 1))

  if (isCrit) {
    return {
      fontSize: Number((14.5 + magnitude * 2.0).toFixed(1)),
      duration: Number((CRIT_CONFIG.CRIT_TEXT_DURATION + magnitude * 0.28).toFixed(2)),
      strokeWidth: Number((2.6 + magnitude * 0.26).toFixed(2)),
      popBoost: Number((0.18 + magnitude * 0.035).toFixed(3))
    }
  }

  return {
    fontSize: Number((11.0 + magnitude * 1.6).toFixed(1)),
    duration: Number((CRIT_CONFIG.NORMAL_TEXT_DURATION + magnitude * 0.22).toFixed(2)),
    strokeWidth: Number((1.5 + magnitude * 0.22).toFixed(2)),
    popBoost: Number((magnitude * 0.032).toFixed(3))
  }
}

export function formatDamageFloatingText(damage: number, isCrit: boolean): string {
  const val = Math.max(1, Math.round(damage))
  return isCrit ? `${val}!` : `${val}`
}

export function computeCritTextSwayAngle(
  elapsedSeconds: number,
  phaseOffset: number = 0
): number {
  return (
    Math.sin(elapsedSeconds * CRIT_CONFIG.CRIT_TEXT_SWAY_SPEED + phaseOffset) *
    CRIT_CONFIG.CRIT_TEXT_SWAY_AMPLITUDE
  )
}
