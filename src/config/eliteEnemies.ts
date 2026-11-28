export type EliteVariant = 'bulwark' | 'skirmisher' | 'artillerist'

export interface EliteProfile {
  hpMultiplier: number
  speedMultiplier: number
  damageMultiplier: number
  coinMultiplier: number
  shootCooldownMultiplier: number
  sizeMultiplier: number
}

export const ELITE_SPAWN_CHANCE = 0.075
export const ELITE_MIN_WAVE = 4
export const ELITE_MAX_ACTIVE = 2

const ELITE_PROFILES: Record<EliteVariant, EliteProfile> = {
  bulwark: {
    hpMultiplier: 1.6,
    speedMultiplier: 0.84,
    damageMultiplier: 1.08,
    coinMultiplier: 2.2,
    shootCooldownMultiplier: 1,
    sizeMultiplier: 1.12
  },
  skirmisher: {
    hpMultiplier: 1.18,
    speedMultiplier: 1.32,
    damageMultiplier: 1.06,
    coinMultiplier: 2,
    shootCooldownMultiplier: 1,
    sizeMultiplier: 1.05
  },
  artillerist: {
    hpMultiplier: 1.28,
    speedMultiplier: 0.94,
    damageMultiplier: 1.08,
    coinMultiplier: 2.25,
    shootCooldownMultiplier: 0.78,
    sizeMultiplier: 1.08
  }
}

export function getEliteProfile(variant: EliteVariant): EliteProfile {
  return ELITE_PROFILES[variant]
}

export function getEliteVariantForCategory(category: string): EliteVariant | null {
  switch (category) {
    case 'Swarm':
    case 'Heavy Swarm':
      return 'bulwark'
    case 'Fast Flanker':
      return 'skirmisher'
    case 'Ranged Sniper':
    case 'Ranged Caster':
      return 'artillerist'
    default:
      return null
  }
}

export function shouldSpawnElite(
  waveNumber: number,
  activeEliteCount: number,
  roll: number,
  bossWaveInterval = 5
): boolean {
  return (
    waveNumber >= ELITE_MIN_WAVE &&
    waveNumber % bossWaveInterval !== 0 &&
    activeEliteCount < ELITE_MAX_ACTIVE &&
    roll < ELITE_SPAWN_CHANCE
  )
}

export function getEliteColor(
  areaId: string,
  variant: EliteVariant
): string {
  if (areaId === 'molten_starforge') {
    return variant === 'bulwark' ? '#FDBA74' : variant === 'skirmisher' ? '#FDE047' : '#FB7185'
  }
  if (areaId === 'astral_citadel') {
    return variant === 'bulwark' ? '#6EE7B7' : variant === 'skirmisher' ? '#67E8F9' : '#C4B5FD'
  }
  return variant === 'bulwark' ? '#FBBF24' : variant === 'skirmisher' ? '#FB7185' : '#38BDF8'
}
