/**
 * Unlockable Heroes Registry
 * Keeps canonical 6 seedData heroes (35-entity validation) untouched while adding unlockable operatives.
 */

import { heroes as seedHeroes } from '../db/seedData'
import type { HeroesRow } from '../types/database'

export interface UnlockableHeroSpec extends HeroesRow {
  unlockCoinCost: number
  unlockWave: number
  unlockSummary: string
  tagline: string
  accentColor: string
}

export const UNLOCKABLE_HEROES: UnlockableHeroSpec[] = [
  {
    id: 'hero_07',
    name: 'Storm Assassin',
    archetype: 'Crit Striker',
    hp: 115,
    speed: 1.42,
    starting_upgrade_id: 'upg_06',
    lore: 'High-voltage shadow assassin whose Overcharge Optics (+22%..+56% Crit, +15%..+35% Fire Rate) unleash crackling Storm Overload lightning arcs, crit shockwaves, and single-target thunderstrikes.',
    unlockCoinCost: 1500,
    unlockWave: 8,
    unlockSummary: 'Reach Wave 8 or Recruit for 1,500 Coins',
    tagline: 'Hyper-Crit & Storm Overload Assassin',
    accentColor: '#A855F7'
  },
  {
    id: 'hero_08',
    name: 'Solar Reaper',
    archetype: 'Lifesteal Bruiser',
    hp: 135,
    speed: 1.24,
    starting_upgrade_id: 'upg_12',
    lore: 'Crimson vanguard forged for close-quarters endurance. Siphons vitality on strikes, detonates Crimson Harvest bursts on eliminations, and widens melee slash arcs.',
    unlockCoinCost: 2200,
    unlockWave: 12,
    unlockSummary: 'Reach Wave 12 or Recruit for 2,200 Coins',
    tagline: 'Lifesteal Cleave & Crimson Harvest Bruiser',
    accentColor: '#F43F5E'
  },
  {
    id: 'hero_09',
    name: 'Cryo Sentinel',
    archetype: 'Frost Vanguard',
    hp: 155,
    speed: 1.08,
    starting_upgrade_id: 'upg_08',
    lore: 'Armored permafrost warden encased in cryo-plating. Pulses freezing shatter waves, resists incoming hits, and crushes chilled targets for bonus Shatter damage.',
    unlockCoinCost: 2800,
    unlockWave: 15,
    unlockSummary: 'Reach Wave 15 or Recruit for 2,800 Coins',
    tagline: 'Permafrost Armor & Cryo Shatter Tank',
    accentColor: '#38BDF8'
  },
  {
    id: 'hero_10',
    name: 'Starforge Pyromancer',
    archetype: 'Inferno Caster',
    hp: 120,
    speed: 1.28,
    starting_upgrade_id: 'upg_04',
    lore: 'Starforge pyrokinetic channeling molten cores. Supercharges Hellfire burn ticks, triggers chain cinder blasts on burning kills, and scorches a magma trail behind her.',
    unlockCoinCost: 3400,
    unlockWave: 18,
    unlockSummary: 'Reach Wave 18 or Recruit for 3,400 Coins',
    tagline: 'Molten Trail & Cinder Chain Pyromancer',
    accentColor: '#F97316'
  },
  {
    id: 'hero_11',
    name: 'Aether Mage',
    archetype: 'Arcane Caster',
    hp: 105,
    speed: 1.15,
    starting_upgrade_id: 'upg_03',
    lore: 'Scholar of the aether weaves who channel raw arcana into a sustained prismatic laser. The Aether Lance melts through enemy ranks while residual mana shimmer hardens against incoming strikes.',
    unlockCoinCost: 4200,
    unlockWave: 22,
    unlockSummary: 'Reach Wave 22 or Recruit for 4,200 Coins',
    tagline: 'Aether Laser & Mana Shimmer Mage',
    accentColor: '#C084FC'
  },
  {
    id: 'hero_12',
    name: 'Feral Beastmaster',
    archetype: 'Pack Summoner',
    hp: 138,
    speed: 1.28,
    starting_upgrade_id: 'upg_01',
    lore: 'Frontier pack-caller commanding rabid ember hounds and forge golems. Expands ramming summon packs, accelerates their hunting stride, and supercharges every slam into booming knockback shockwaves.',
    unlockCoinCost: 3600,
    unlockWave: 16,
    unlockSummary: 'Reach Wave 16 or Recruit for 3,600 Coins',
    tagline: 'Rammer Pack & Shockwave Summoner',
    accentColor: '#FB923C'
  },
  {
    id: 'hero_13',
    name: 'Starline Commander',
    archetype: 'Volley Tactician',
    hp: 122,
    speed: 1.26,
    starting_upgrade_id: 'upg_13',
    lore: 'Orbital fleet marksman coordinating precision fire and close-guard gun drones. Accelerates weapon fire rate, boosts critical strike lethality, and unleashes synchronized Broadside Volleys.',
    unlockCoinCost: 3800,
    unlockWave: 19,
    unlockSummary: 'Reach Wave 19 or Recruit for 3,800 Coins',
    tagline: 'Rapid Volley & Precision Ranged Commander',
    accentColor: '#38BDF8'
  }
]

export const ALL_HEROES: HeroesRow[] = [...seedHeroes, ...UNLOCKABLE_HEROES]

export const UNLOCKABLE_HERO_IDS = new Set<string>(UNLOCKABLE_HEROES.map((h) => h.id))

export function isUnlockableHero(heroId: string): boolean {
  return UNLOCKABLE_HERO_IDS.has(heroId)
}

export function getUnlockableHeroSpec(heroId: string): UnlockableHeroSpec | undefined {
  return UNLOCKABLE_HEROES.find((h) => h.id === heroId)
}

export function getAllHeroes(): HeroesRow[] {
  return ALL_HEROES
}

export function getHeroFromRoster(heroId: string): HeroesRow | undefined {
  return ALL_HEROES.find((h) => h.id === heroId)
}
