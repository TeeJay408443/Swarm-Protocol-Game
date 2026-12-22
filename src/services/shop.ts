/**
 * Shop, Supply Crates & Armory Equipment Service
 * Manages high-cost Shop gear, risky Supply Crates (Bad Gear vs Rare Better Gear),
 * Battle Coin wallet, and per-account localStorage + in-memory persistence.
 */

import { useEffect, useState } from 'react'
import { getLocalPlayerTelemetry } from './scores'
import { supabase } from './supabase'
import type { UpgradesRow } from '../types/database'
import {
  ALL_CRAFTING_RECIPES,
  GEAR_FUSION_RECIPES,
  getBossDropSetId,
  PLAYABLE_BOSS_DROP_SETS,
  type BossCraftingRecipe
} from '../config/bossCrafting'

export type ShopItemCategory = 'weapon' | 'accessory' | 'relic'

export type GearRarity =
  | 'scrap'
  | 'faulty'
  | 'common'
  | 'uncommon'
  | 'rare'
  | 'epic'
  | 'legendary'
  | 'mythic'
  | 'celestial'

export const RARITY_META: Record<
  GearRarity,
  { label: string; color: string; isBad: boolean; order: number }
> = {
  scrap: { label: 'Scrap (Bad)', color: '#9CA3AF', isBad: true, order: 0 },
  faulty: { label: 'Faulty (Bad)', color: '#F87171', isBad: true, order: 1 },
  common: { label: 'Common', color: '#E2E8F0', isBad: false, order: 2 },
  uncommon: { label: 'Uncommon', color: '#34D399', isBad: false, order: 3 },
  rare: { label: 'Rare', color: '#38BDF8', isBad: false, order: 4 },
  epic: { label: 'Epic', color: '#C084FC', isBad: false, order: 5 },
  legendary: { label: 'Legendary', color: '#FFD700', isBad: false, order: 6 },
  mythic: { label: 'Mythic', color: '#FF2E63', isBad: false, order: 7 },
  celestial: { label: 'Exotic', color: '#67E8F9', isBad: false, order: 8 }
}

export interface ShopWeaponItem {
  id: string
  kind: 'weapon'
  name: string
  category: string
  rarity: GearRarity
  tierLabel: string
  price: number
  salvageValue: number
  crateOnly?: boolean
  pairedHeroId?: string
  pairedHeroLabel?: string
  damage: number
  cooldown_s: number
  special: string
  function_desc: string
  accentColor: string
}

export interface AccessoryBonuses {
  bonusHp?: number
  damageReduction?: number
  speedMultiplier?: number
  magnetRangeMultiplier?: number
  bonusCoinChance?: number
  cooldownReduction?: number
  damageMultiplier?: number
  hpRegenPerSec?: number
  xpMultiplier?: number
  critChance?: number
  critDamageMultiplier?: number
  bossDamageMultiplier?: number
}

export interface ShopAccessoryItem {
  id: string
  kind: 'accessory'
  name: string
  slotLabel: string
  rarity: GearRarity
  price: number
  salvageValue: number
  crateOnly?: boolean
  statSummary: string
  function_desc: string
  accentColor: string
  bonuses: AccessoryBonuses
}

export interface ShopRelicItem {
  id: string
  kind: 'relic'
  name: string
  slotLabel: string
  rarity: GearRarity
  price: number
  salvageValue: number
  crateOnly?: boolean
  statSummary: string
  effectTag: string
  relicCooldownSeconds: number
  function_desc: string
  accentColor: string
  bonuses: AccessoryBonuses
}

export type ShopCatalogItem = ShopWeaponItem | ShopAccessoryItem | ShopRelicItem

export interface SupplyCrateTier {
  id: string
  name: string
  tagline: string
  price: number
  accentColor: string
  description: string
  rarityWeights: Partial<Record<GearRarity, number>>
}

export const MAX_GEAR_STARS = 5
export const FUSION_COPIES_REQUIRED = 2
export const MAX_OVERCLOCK_LEVEL = 5
export const OVERCLOCK_POWER_STEP = 0.08

export type GearEnchantId =
  | 'boss_slayer'
  | 'lethal_optics'
  | 'executioner_edge'
  | 'chronoshift_coil'
  | 'vanguard_edge'
  | 'thruster_vector'
  | 'aegis_temper'
  | 'midas_harmonic'

export interface GearEnchantSpec {
  id: GearEnchantId
  name: string
  summary: string
  accentColor: string
  bonuses: AccessoryBonuses
}

export const GEAR_ENCHANT_POOL: readonly GearEnchantSpec[] = [
  {
    id: 'boss_slayer',
    name: 'Titanbreaker Rune',
    summary: '+14% Boss Damage',
    accentColor: '#F59E0B',
    bonuses: { bossDamageMultiplier: 0.14 }
  },
  {
    id: 'lethal_optics',
    name: 'Deadeye Sight',
    summary: '+8% Crit Chance',
    accentColor: '#38BDF8',
    bonuses: { critChance: 0.08 }
  },
  {
    id: 'executioner_edge',
    name: 'Rending Edge',
    summary: '+28% Crit Damage',
    accentColor: '#FF2E63',
    bonuses: { critDamageMultiplier: 0.28 }
  },
  {
    id: 'chronoshift_coil',
    name: 'Chronoshift Winding',
    summary: '+10% Fire Rate',
    accentColor: '#A78BFA',
    bonuses: { cooldownReduction: 0.1 }
  },
  {
    id: 'vanguard_edge',
    name: 'Overcharged Core',
    summary: '+12% All Damage',
    accentColor: '#34D399',
    bonuses: { damageMultiplier: 0.12 }
  },
  {
    id: 'thruster_vector',
    name: 'Slipstream Vector',
    summary: '+10% Move Speed',
    accentColor: '#22D3EE',
    bonuses: { speedMultiplier: 0.1 }
  },
  {
    id: 'aegis_temper',
    name: 'Bastion Tempering',
    summary: '-8% Damage Taken · +25 Max HP',
    accentColor: '#60A5FA',
    bonuses: { damageReduction: 0.08, bonusHp: 25 }
  },
  {
    id: 'midas_harmonic',
    name: 'Midas Harmonic',
    summary: '+20% Coins · +35% Pickup Range',
    accentColor: '#FACC15',
    bonuses: { bonusCoinChance: 0.2, magnetRangeMultiplier: 0.35 }
  }
]

const ENCHANT_BY_ID = new Map<string, GearEnchantSpec>(GEAR_ENCHANT_POOL.map((e) => [e.id, e]))

export function getGearEnchantById(enchantId: string | null | undefined): GearEnchantSpec | undefined {
  if (!enchantId) return undefined
  return ENCHANT_BY_ID.get(enchantId)
}

export interface GearStackEntry {
  itemId: string
  stars: number
  count: number
  item: ShopCatalogItem
}

export interface ShopAccountState {
  userId: string
  balance: number
  aetherShards: number
  totalEarned: number
  totalSpent: number
  cratesOpened: number
  ownedIds: string[]
  gearStacks: Record<string, number[]>
  bossMaterials: Record<string, number>
  itemOverclock: Record<string, number>
  itemEnchants: Record<string, GearEnchantId>
  equippedWeaponId: string | null
  equippedWeaponStars: number
  equippedAccessoryIds: string[]
  equippedAccessoryStars: Record<string, number>
  equippedRelicId: string | null
  equippedRelicStars: number
  malakorFirstKillClaimed?: boolean
  updatedAt: string
}

export interface BossDropJournalRecipeProgress {
  id: string
  itemId: string
  itemName: string
  accentColor: string
  ownedResultCount: number
  materialRequirements: Array<{ materialId: string; name: string; quantity: number; owned: number }>
  gearRequirements: Array<{ itemId: string; name: string; quantity: number; owned: number }>
  canCraft: boolean
}

export interface BossDropJournalBossProgress {
  id: string
  name: string
  materials: Array<{
    id: string
    name: string
    description: string
    accentColor: string
    owned: number
  }>
  collectedCount: number
  recipes: BossDropJournalRecipeProgress[]
}

export interface ComputedAccessoryBonuses {
  bonusHp: number
  damageReduction: number
  speedMultiplier: number
  magnetRangeMultiplier: number
  bonusCoinChance: number
  cooldownRateMultiplier: number
  damageMultiplier: number
  hpRegenPerSec: number
  xpMultiplier: number
  critChance: number
  critDamageBonus: number
  bossDamageMultiplier: number
}

export const MAX_EQUIPPED_ACCESSORIES = 3

const SHOP_STORAGE_KEY = 'swarm_protocol_shop_state_v1'

export const SHOP_WEAPONS: ShopWeaponItem[] = [
  // Bad / Crate-Only Weapons (high chance in cheap crates)
  {
    id: 'wpn_rusty_pistol',
    kind: 'weapon',
    name: 'Rusty Scrap Blaster',
    category: 'Projectile',
    rarity: 'scrap',
    tierLabel: 'Scrap',
    price: 50,
    salvageValue: 18,
    crateOnly: true,
    damage: 6,
    cooldown_s: 1.55,
    special: 'Corroded sluggish barrel',
    function_desc: 'Salvaged sidearm with weak muzzle velocity and slow cycling.',
    accentColor: '#9CA3AF'
  },
  {
    id: 'wpn_misfire_coil',
    kind: 'weapon',
    name: 'Faulty Spark Coil',
    category: 'Ranged',
    rarity: 'faulty',
    tierLabel: 'Faulty',
    price: 65,
    salvageValue: 22,
    crateOnly: true,
    damage: 9,
    cooldown_s: 1.9,
    special: 'Short 150px misfire arc',
    function_desc: 'Unstable capacitor sputters weak sparks over short distances.',
    accentColor: '#F87171'
  },
  {
    id: 'wpn_bent_launcher',
    kind: 'weapon',
    name: 'Dented Pea Mortar',
    category: 'AoE Weapon',
    rarity: 'faulty',
    tierLabel: 'Faulty',
    price: 70,
    salvageValue: 24,
    crateOnly: true,
    damage: 14,
    cooldown_s: 2.8,
    special: 'Tiny 38px dud blast',
    function_desc: 'Warped launcher fires sluggish shells with minimal blast radius.',
    accentColor: '#F87171'
  },

  // Common Standard Crate / Budget Weapon
  {
    id: 'wpn_pulse_carbine',
    kind: 'weapon',
    name: 'MK-1 Pulse Carbine',
    category: 'Projectile',
    rarity: 'common',
    tierLabel: 'Common',
    price: 140,
    salvageValue: 45,
    damage: 13,
    cooldown_s: 0.72,
    special: 'Twin standard bolts',
    function_desc: 'Mass-produced militia rifle firing steady dual kinetic bolts.',
    accentColor: '#E2E8F0'
  },

  // Uncommon -> Legendary Direct-Buy & Rare Crate Weapons (Higher Shop Prices)
  {
    id: 'wpn_plasma_lance',
    kind: 'weapon',
    name: 'Plasma Lance Mk.II',
    category: 'Beam Weapon',
    rarity: 'uncommon',
    tierLabel: 'Uncommon',
    price: 240,
    salvageValue: 75,
    damage: 28,
    cooldown_s: 0.75,
    special: '4-target pierce',
    function_desc: 'Fires high-velocity superheated plasma lances that punch through 4 targets.',
    accentColor: '#34D399'
  },
  {
    id: 'wpn_nova_hammer',
    kind: 'weapon',
    name: 'Nova Shock Hammer',
    category: 'Heavy AoE',
    rarity: 'uncommon',
    tierLabel: 'Uncommon',
    price: 380,
    salvageValue: 115,
    damage: 58,
    cooldown_s: 1.85,
    special: '115px shockwave',
    function_desc: 'Slams twin seismic shockwaves onto nearby swarms, blasting back enemies.',
    accentColor: '#34D399'
  },
  {
    id: 'wpn_storm_glaive',
    kind: 'weapon',
    name: 'Storm Boomerang Glaive',
    category: 'Projectile',
    rarity: 'rare',
    tierLabel: 'Rare',
    price: 620,
    salvageValue: 185,
    damage: 34,
    cooldown_s: 1.45,
    special: '9 bounces + pierce',
    function_desc: 'Launches electrified ricochet glaives that slice through dense waves.',
    accentColor: '#38BDF8'
  },
  {
    id: 'wpn_chrono_gatling',
    kind: 'weapon',
    name: 'Chrono Hyper-Gatling',
    category: 'Ranged',
    rarity: 'rare',
    tierLabel: 'Rare',
    price: 850,
    salvageValue: 255,
    damage: 19,
    cooldown_s: 0.44,
    special: '3-round hyper burst',
    function_desc: 'Rapid-cycles a 3-round kinetic burst at the closest threat in range.',
    accentColor: '#38BDF8'
  },
  {
    id: 'wpn_abyss_beam',
    kind: 'weapon',
    name: 'Abyssal Prism Beam',
    category: 'Beam Weapon',
    rarity: 'legendary',
    tierLabel: 'Legendary',
    price: 2150,
    salvageValue: 645,
    damage: 62,
    cooldown_s: 2.05,
    special: 'Dual 280px sweep',
    function_desc: 'Projects dual opposing disintegration beams sweeping 360° around you.',
    accentColor: '#FFD700'
  },
  {
    id: 'wpn_celestial_swarm',
    kind: 'weapon',
    name: 'Celestial Seeker Swarm',
    category: 'Heavy AoE',
    rarity: 'epic',
    tierLabel: 'Epic',
    price: 1450,
    salvageValue: 435,
    damage: 38,
    cooldown_s: 1.5,
    special: '4x homing warheads',
    function_desc: 'Launches 4 lock-on plasma missiles that track and detonate on packs.',
    accentColor: '#C084FC'
  },
  {
    id: 'wpn_cryo_railgun',
    kind: 'weapon',
    name: 'Cryo Railcannon',
    category: 'Beam Weapon',
    rarity: 'rare',
    tierLabel: 'Rare',
    price: 780,
    salvageValue: 235,
    damage: 44,
    cooldown_s: 1.05,
    special: 'Piercing frostburst rail',
    function_desc: 'Fires hypersonic sub-zero rail slugs that pierce dense lines and shatter on impact.',
    accentColor: '#38BDF8'
  },
  {
    id: 'wpn_solar_flail',
    kind: 'weapon',
    name: 'Solar Flare Flail',
    category: 'Heavy AoE',
    rarity: 'legendary',
    tierLabel: 'Legendary',
    price: 2250,
    salvageValue: 675,
    damage: 78,
    cooldown_s: 1.25,
    special: 'Boomerang spinning solar mace · Full-extension fire area',
    function_desc:
      'Launches a blazing spiked solar mace on a molten chain toward enemies, erupting into a scorching magma fire area at full extension before whipping back.',
    accentColor: '#FFD700'
  },
  {
    id: 'wpn_void_reaper',
    kind: 'weapon',
    name: 'Void Singularity Scythe',
    category: 'Melee Weapon',
    rarity: 'legendary',
    tierLabel: 'Legendary',
    price: 2450,
    salvageValue: 735,
    damage: 98,
    cooldown_s: 1.0,
    special: '360° Reaper whirlwind + phantom guillotine cuts + gravity vortex',
    function_desc:
      'Pure melee abyssal scythe that sweeps 360° spectral reaper arcs, carves phantom guillotine cross-cuts with Soul-Sever execute damage, and crushes swarms inward with gravity vortices.',
    accentColor: '#FFD700'
  },
  {
    id: 'wpn_muramasa',
    kind: 'weapon',
    name: 'Muramasa: Calamity Blade',
    category: 'Melee Weapon',
    rarity: 'mythic',
    tierLabel: 'Mythic',
    price: 11000,
    salvageValue: 1500,
    crateOnly: true,
    pairedHeroId: 'hero_01',
    pairedHeroLabel: 'Pairs with Vanguard Blade (+60% DMG · +30% Reach · 28% Faster Swings · Extra Wave)',
    damage: 184,
    cooldown_s: 0.56,
    special: 'Mythic Bloodmoon Storm · +28% Crit · Multi-Wave Cleave · Crimson Rend (+Boss DMG)',
    function_desc:
      'High-frequency Calamity katana tearing through swarms with ultra-fast white-hot crimson lightning crescent waves (+28% Crit Chance, +65% Crit DMG), echoing cross-cuts, and armor-piercing Crimson Rend against bosses. Pairs with Vanguard Blade for +60% damage, +30% reach, 28% faster swings, and extra waves.',
    accentColor: '#FF2E63'
  },
  {
    id: 'wpn_permafrost_spire',
    kind: 'weapon',
    name: 'Glacier Permafrost Spire',
    category: 'Ranged',
    rarity: 'epic',
    tierLabel: 'Epic',
    price: 1380,
    salvageValue: 415,
    damage: 46,
    cooldown_s: 1.2,
    special: '1.5s solid freeze · Cryo burst',
    function_desc:
      'Launches piercing sub-zero frost lances that shatter into icy bursts and freeze enemies solid.',
    accentColor: '#C084FC'
  },
  {
    id: 'wpn_grim_reaper',
    kind: 'weapon',
    name: 'Grim Reaper: Soul Harvester',
    category: 'Summon',
    rarity: 'mythic',
    tierLabel: 'Mythic',
    price: 11500,
    salvageValue: 1560,
    crateOnly: true,
    pairedHeroId: 'hero_03',
    pairedHeroLabel: 'Pairs with Tech Engineer (+60% DMG · +28% Attack Speed · +1 Scythe · +2 Siphon & Heal)',
    damage: 88,
    cooldown_s: 1.05,
    special: 'Mythic Towering Grim Reaper · +20% Crit · Scythes & Life Siphon · Engineer Synergy',
    function_desc:
      'Summons a towering spectral Grim Reaper that throws giant piercing scythes (+20% Crit Chance) and siphons enemy life force back to heal you. Upgrades empower scythe count, size, siphon targets, and attack speed. Pairs with Tech Engineer for massive attack buffs.',
    accentColor: '#FF2E63'
  },
  {
    id: 'wpn_crimson_railblade',
    kind: 'weapon',
    name: 'Crimson Precision Edge',
    category: 'Melee Weapon',
    rarity: 'rare',
    tierLabel: 'Rare',
    price: 890,
    salvageValue: 265,
    damage: 54,
    cooldown_s: 0.92,
    special: '+22% Crit Chance · +30% Crit DMG · Piercing Slash',
    function_desc:
      'Surgical mono-edge crimson blade engineered for lethal weak-point strikes with elevated critical hit rate and crit damage.',
    accentColor: '#38BDF8'
  },
  {
    id: 'wpn_phantom_sniper',
    kind: 'weapon',
    name: 'Deadeye Phantom Railrifle',
    category: 'Ranged',
    rarity: 'epic',
    tierLabel: 'Epic',
    price: 1580,
    salvageValue: 475,
    damage: 74,
    cooldown_s: 1.15,
    special: '+34% Crit Chance · +50% Crit DMG · High-Velocity Pierce',
    function_desc:
      'Fires hyper-accelerated armor-piercing precision bolts that lock onto targets with devastating critical strike accuracy.',
    accentColor: '#C084FC'
  },
  {
    id: 'wpn_tempest_sphere',
    kind: 'weapon',
    name: 'Tempest Sphere: Skyfall',
    category: 'Heavy AoE',
    rarity: 'mythic',
    tierLabel: 'Mythic',
    price: 12000,
    salvageValue: 1590,
    crateOnly: true,
    pairedHeroId: 'hero_07',
    pairedHeroLabel:
      'Pairs with Storm Assassin (+60% DMG · +1 Falling Sphere · +35% Giant Pulse Wave · 22% Faster CD)',
    damage: 118,
    cooldown_s: 1.15,
    special: 'Mythic Sky-Drop Lightning Orb · +25% Crit · Shock Pulse Wave · Storm Synergy',
    function_desc:
      'Calls down a colossal high-voltage lightning sphere from the sky that crashes onto the ground, detonating a crackling pulse wave outward (+25% Crit Chance). Pairs with Storm Assassin for extra spheres, faster drops, and massive pulse waves.',
    accentColor: '#FF2E63'
  },
  {
    id: 'wpn_starheart_wisp',
    kind: 'weapon',
    name: 'Starheart Wisp',
    category: 'Summon',
    rarity: 'legendary',
    tierLabel: 'Legendary',
    price: 2850,
    salvageValue: 855,
    crateOnly: true,
    damage: 58,
    cooldown_s: 0.98,
    special: 'Orbiting star familiar · Upgraded five-lance volleys · Overdrive starburst',
    function_desc:
      'Summons a luminous Starheart Wisp that circles close to you and automatically fires star-lances at nearby enemies. Each upgrade adds another lance and deeper pierce; Overdrive releases a close-range starburst on every volley.',
    accentColor: '#A78BFA'
  },
  {
    id: 'wpn_astral_prism_cannon',
    kind: 'weapon',
    name: 'Astral Prism Railcannon',
    category: 'Beam Weapon',
    rarity: 'legendary',
    tierLabel: 'Legendary',
    price: 2650,
    salvageValue: 795,
    damage: 94,
    cooldown_s: 0.95,
    special: 'Twin prism rail beams + refracting crystal bolts · +18% Crit',
    function_desc:
      'Fires twin iridescent prism beams that shatter into bouncing crystalline bolts on impact across dense waves.',
    accentColor: '#FFD700'
  },
  {
    id: 'wpn_chrono_halberd',
    kind: 'weapon',
    name: 'Chrono Halberd: Paradox',
    category: 'Melee Weapon',
    rarity: 'mythic',
    tierLabel: 'Mythic',
    price: 12500,
    salvageValue: 1635,
    crateOnly: true,
    pairedHeroId: 'hero_05',
    pairedHeroLabel: 'Pairs with Chrono Drifter (+55% DMG · +25% Reach · 25% Faster Swings)',
    damage: 192,
    cooldown_s: 0.72,
    special: 'Temporal cleave arc + stasis freeze + echo shockwaves · +26% Crit',
    function_desc:
      'Sweeps colossal golden-violet halberd crescents that freeze foes in temporal stasis and trigger echoing aftershock rings.',
    accentColor: '#FF2E63'
  },
  {
    id: 'wpn_celestial_seraph_bow',
    kind: 'weapon',
    name: 'Celestial Starbow: Supernova',
    category: 'Ranged',
    rarity: 'celestial',
    tierLabel: 'Exotic',
    price: 14500,
    salvageValue: 3200,
    crateOnly: true,
    pairedHeroId: 'hero_08',
    pairedHeroLabel: 'Pairs with Nova Archer (+65% DMG · +2 Prism Arrows · +30% Blast Radius)',
    damage: 225,
    cooldown_s: 0.62,
    special: 'Exotic 5-arrow prism fan + starfall nova blasts · +32% Crit · +75% Crit DMG',
    function_desc:
      'Apex Exotic bow unleashing hyper-piercing prism star-arrows that erupt into miniature supernovas on contact.',
    accentColor: '#67E8F9'
  },
  {
    id: 'wpn_celestial_judgment',
    kind: 'weapon',
    name: 'Judgment of the Horizon',
    category: 'Heavy AoE',
    rarity: 'celestial',
    tierLabel: 'Exotic',
    price: 16000,
    salvageValue: 3600,
    crateOnly: true,
    pairedHeroId: 'hero_10',
    pairedHeroLabel: 'Pairs with Void Warden (+60% DMG · Larger Singularity Dome · +2 Judgment Spears)',
    damage: 265,
    cooldown_s: 0.85,
    special: 'Exotic Event Horizon dome + raining prism spears + gravity crush · +30% Crit',
    function_desc:
      'Tears open a radiant Exotic event horizon over targets, dragging packs inward before dropping orbital prism spears.',
    accentColor: '#67E8F9'
  },
  {
    id: 'wpn_aegis_drone_core',
    kind: 'weapon',
    name: 'Aegis Drone Core',
    category: 'Summon',
    rarity: 'epic',
    tierLabel: 'Summon Class',
    price: 1650,
    salvageValue: 620,
    damage: 44,
    cooldown_s: 1.1,
    special: 'Deploys 2 orbiting aegis drones firing piercing radiant bolt fans · +18% Crit',
    function_desc:
      'Forged drone core that circles the operative and screens the field with piercing radiant bolts; gains a third drone at Lv 3 and an overcharging pulse at Lv 5.',
    accentColor: '#7DD3FC'
  },
  {
    id: 'wpn_void_serpent_sigil',
    kind: 'weapon',
    name: 'Void Serpent Sigil',
    category: 'Summon',
    rarity: 'mythic',
    tierLabel: 'Summon Class',
    price: 9800,
    salvageValue: 3450,
    damage: 96,
    cooldown_s: 1.3,
    special: 'Coiling void serpent lashes homing fangs that pierce and corrode · +24% Crit',
    function_desc:
      'Mythic sigil binding a coiled void serpent to the operative. It weaves around you, spitting homing void fangs that tear through armor; at Lv 5 it splits into a triple-fang venom fan.',
    accentColor: '#A855F7'
  },
  {
    id: 'wpn_celestial_leviathan',
    kind: 'weapon',
    name: 'Choir of the Celestial Leviathan',
    category: 'Summon',
    rarity: 'celestial',
    tierLabel: 'Exotic Summon',
    price: 14500,
    salvageValue: 5200,
    crateOnly: true,
    damage: 235,
    cooldown_s: 1.15,
    special: 'Exotic celestial leviathan breathes rotating starfire beams + rains seeking star-bolts · +30% Crit',
    function_desc:
      'Ultimate Exotic summon that calls the Celestial Leviathan to your side — a vast star-born leviathan sweeping rotating starfire beams across the battlefield while raining seeking star-bolts on distant packs.',
    accentColor: '#67E8F9'
  },
  {
    id: 'wpn_cinder_hound_pack',
    kind: 'weapon',
    name: 'Ember Hound Bell',
    category: 'Summon',
    rarity: 'rare',
    tierLabel: 'Summon Class',
    price: 920,
    salvageValue: 280,
    damage: 36,
    cooldown_s: 1.0,
    special: 'Free-roaming Ember Hounds charge & ram enemies with fiery slams · +14% Crit',
    function_desc:
      'Calls a pack of molten Ember Hounds that roam freely around you, lock onto advancing packs, and sprint straight into them in blazing ram slams.',
    accentColor: '#FB923C'
  },
  {
    id: 'wpn_arcane_prism_tome',
    kind: 'weapon',
    name: 'Arcane Prism Grimoire',
    category: 'Heavy AoE',
    rarity: 'epic',
    tierLabel: 'Mage Class',
    price: 1520,
    salvageValue: 460,
    damage: 54,
    cooldown_s: 1.05,
    special: 'Homing prism bolts + detonating arcane nova rings · +18% Crit',
    function_desc:
      'Enchanted spellbook releasing fanning prism bolts that curve toward enemies and burst into luminous arcane shock-rings on impact.',
    accentColor: '#C084FC'
  },
  {
    id: 'wpn_solar_astrolabe_staff',
    kind: 'weapon',
    name: 'Solar Astrolabe Staff',
    category: 'Heavy AoE',
    rarity: 'legendary',
    tierLabel: 'Mage Class',
    price: 2750,
    salvageValue: 825,
    damage: 92,
    cooldown_s: 1.15,
    special: 'Radiant solar pillars + piercing star-spear fan · +22% Crit',
    function_desc:
      'Ancient celestial staff aligning a ring of blazing solar pillars over enemy clusters while firing piercing starlight spears outward.',
    accentColor: '#FACC15'
  },
  {
    id: 'wpn_abyssal_comet_scepter',
    kind: 'weapon',
    name: 'Abyssal Comet Scepter',
    category: 'Heavy AoE',
    rarity: 'mythic',
    tierLabel: 'Mage Class',
    price: 11200,
    salvageValue: 1520,
    crateOnly: true,
    damage: 168,
    cooldown_s: 0.96,
    special: 'Crushing void comets + micro singularities + seeking shards · +26% Crit',
    function_desc:
      'Mythic arcane scepter that pulls down blazing abyssal comets from orbit, tearing open crushing gravity wells and scattering homing star-shards.',
    accentColor: '#A855F7'
  }
]

export const SHOP_ACCESSORIES: ShopAccessoryItem[] = [
  // Bad / Crate-Only Accessories
  {
    id: 'acc_cracked_plating',
    kind: 'accessory',
    name: 'Cracked Scrap Plating',
    slotLabel: 'Scrap Armor',
    rarity: 'scrap',
    price: 45,
    salvageValue: 15,
    crateOnly: true,
    statSummary: '+5 Max HP • -4% Move Speed',
    function_desc: 'Bent alloy sheet that barely cushions hits while weighing you down.',
    accentColor: '#9CA3AF',
    bonuses: {
      bonusHp: 5,
      speedMultiplier: -0.04
    }
  },
  {
    id: 'acc_lead_boots',
    kind: 'accessory',
    name: 'Rusted Lead Ballast',
    slotLabel: 'Faulty Rig',
    rarity: 'faulty',
    price: 55,
    salvageValue: 18,
    crateOnly: true,
    statSummary: '-10% Move Speed • +3% Damage',
    function_desc: 'Heavy corroded weights that hamper dodging in exchange for trace punch.',
    accentColor: '#F87171',
    bonuses: {
      speedMultiplier: -0.1,
      damageMultiplier: 0.03
    }
  },
  {
    id: 'acc_shorted_capacitor',
    kind: 'accessory',
    name: 'Shorted Fuse Relay',
    slotLabel: 'Faulty Module',
    rarity: 'faulty',
    price: 60,
    salvageValue: 20,
    crateOnly: true,
    statSummary: '-8% Fire Rate • +12 Max HP',
    function_desc: 'Malfunctioning power splitter that slows weapon cycling.',
    accentColor: '#F87171',
    bonuses: {
      cooldownReduction: -0.08,
      bonusHp: 12
    }
  },

  // Common Accessory
  {
    id: 'acc_alloy_vest',
    kind: 'accessory',
    name: 'Standard Alloy Vest',
    slotLabel: 'Light Armor',
    rarity: 'common',
    price: 110,
    salvageValue: 35,
    statSummary: '+15 Max HP',
    function_desc: 'Standard-issue kinetic mesh adding modest hull durability.',
    accentColor: '#E2E8F0',
    bonuses: {
      bonusHp: 15
    }
  },

  // Uncommon -> Legendary Direct-Buy & Rare Crate Accessories (Higher Prices)
  {
    id: 'acc_titanium_core',
    kind: 'accessory',
    name: 'Titanium Reactor Core',
    slotLabel: 'Armor Core',
    rarity: 'uncommon',
    price: 180,
    salvageValue: 55,
    statSummary: '+40 Max HP • -10% Damage Taken',
    function_desc: 'Reinforces chassis plating with a hardened alloy hull and impact dampening.',
    accentColor: '#34D399',
    bonuses: {
      bonusHp: 40,
      damageReduction: 0.1
    }
  },
  {
    id: 'acc_flux_thrusters',
    kind: 'accessory',
    name: 'Flux Thruster Boots',
    slotLabel: 'Mobility Rig',
    rarity: 'uncommon',
    price: 260,
    salvageValue: 80,
    statSummary: '+18% Move Speed',
    function_desc: 'Micro-vector thrusters raise base movement speed for dodging boss strikes.',
    accentColor: '#34D399',
    bonuses: {
      speedMultiplier: 0.18
    }
  },
  {
    id: 'acc_magnet_array',
    kind: 'accessory',
    name: 'Quantum Coin Magnet',
    slotLabel: 'Collector Array',
    rarity: 'rare',
    price: 420,
    salvageValue: 130,
    statSummary: '+90% Pickup Range • +25% Coins',
    function_desc: 'Expands coin magnetism radius and synthesizes extra Battle Coins per pickup.',
    accentColor: '#38BDF8',
    bonuses: {
      magnetRangeMultiplier: 0.9,
      bonusCoinChance: 0.25
    }
  },
  {
    id: 'acc_overclock_coil',
    kind: 'accessory',
    name: 'Overclock Capacitor',
    slotLabel: 'Cooldown Module',
    rarity: 'rare',
    price: 560,
    salvageValue: 170,
    statSummary: '+15% Fire Rate',
    function_desc: 'Accelerates weapon and autonomous summon cycling speed by 15%.',
    accentColor: '#38BDF8',
    bonuses: {
      cooldownReduction: 0.15
    }
  },
  {
    id: 'acc_crimson_amp',
    kind: 'accessory',
    name: 'Crimson Damage Amplifier',
    slotLabel: 'Power Amplifier',
    rarity: 'epic',
    price: 920,
    salvageValue: 275,
    statSummary: '+22% Weapon Damage',
    function_desc: 'Supercharges all equipped weapons, beams, AoE blasts, and summons by 22%.',
    accentColor: '#C084FC',
    bonuses: {
      damageMultiplier: 0.22
    }
  },
  {
    id: 'acc_regen_matrix',
    kind: 'accessory',
    name: 'Nanite Regeneration Matrix',
    slotLabel: 'Bio-Synth',
    rarity: 'legendary',
    price: 1450,
    salvageValue: 435,
    statSummary: '+2 HP/sec • +15% XP Gain',
    function_desc: 'Continuously repairs hull integrity during waves and boosts combat XP intake.',
    accentColor: '#FFD700',
    bonuses: {
      hpRegenPerSec: 2,
      xpMultiplier: 0.15
    }
  },
  {
    id: 'acc_aegis_plating',
    kind: 'accessory',
    name: 'Aegis Reactive Plating',
    slotLabel: 'Heavy Armor',
    rarity: 'rare',
    price: 490,
    salvageValue: 145,
    statSummary: '+75 Max HP • -14% Damage Taken • +8% Move Speed',
    function_desc: 'Layered ceramic-titanium plating absorbing heavy boss strikes without bogging mobility.',
    accentColor: '#38BDF8',
    bonuses: {
      bonusHp: 75,
      damageReduction: 0.14,
      speedMultiplier: 0.08
    }
  },
  {
    id: 'acc_chrono_accelerator',
    kind: 'accessory',
    name: 'Chrono Surge Core',
    slotLabel: 'Tempo Core',
    rarity: 'epic',
    price: 1080,
    salvageValue: 320,
    statSummary: '+24% Fire Rate • +12% Move Speed • +15% XP Gain',
    function_desc: 'Temporal accelerator compressing weapon cooldowns and amplifying battlefield reflexes.',
    accentColor: '#C084FC',
    bonuses: {
      cooldownReduction: 0.24,
      speedMultiplier: 0.12,
      xpMultiplier: 0.15
    }
  },
  {
    id: 'acc_berserker_crest',
    kind: 'accessory',
    name: 'Bloodforged War Crest',
    slotLabel: 'War Sigil',
    rarity: 'legendary',
    price: 1650,
    salvageValue: 495,
    statSummary: '+35% Weapon Damage • +15% Fire Rate • +1.5 HP/sec',
    function_desc: 'Siphons battlefield fury into relentless attack output and continuous combat sustain.',
    accentColor: '#FFD700',
    bonuses: {
      damageMultiplier: 0.35,
      cooldownReduction: 0.15,
      hpRegenPerSec: 1.5
    }
  },
  {
    id: 'acc_calamity_heart',
    kind: 'accessory',
    name: 'Heart of Calamity',
    slotLabel: 'Mythic Relic',
    rarity: 'mythic',
    price: 9500,
    salvageValue: 1260,
    crateOnly: true,
    statSummary: '+120 Max HP • +48% Weapon Damage • +20% Fire Rate • +15% Crit Chance • -15% Damage Taken • +4 HP/sec',
    function_desc:
      'Apex Calamity reactor core overflowing with crimson energy, elevating every offensive, critical, and defensive stat simultaneously.',
    accentColor: '#FF2E63',
    bonuses: {
      bonusHp: 120,
      damageMultiplier: 0.48,
      cooldownReduction: 0.2,
      damageReduction: 0.15,
      hpRegenPerSec: 4,
      critChance: 0.15
    }
  },
  {
    id: 'acc_targeting_visor',
    kind: 'accessory',
    name: 'Crimson Telemetry Visor',
    slotLabel: 'Optics Unit',
    rarity: 'rare',
    price: 720,
    salvageValue: 215,
    statSummary: '+14% Crit Chance • +10% Weapon Damage',
    function_desc:
      'Locks neural crosshairs onto structural weak points, substantially increasing critical strike frequency across all equipped weapons.',
    accentColor: '#38BDF8',
    bonuses: {
      critChance: 0.14,
      damageMultiplier: 0.1
    }
  },
  {
    id: 'acc_assassin_core',
    kind: 'accessory',
    name: 'Apex Assassin Gyro-Core',
    slotLabel: 'Strike Core',
    rarity: 'epic',
    price: 1390,
    salvageValue: 415,
    statSummary: '+22% Crit Chance • +45% Crit DMG • +8% Move Speed',
    function_desc:
      'Overclocks kinetic reflexes for razor-sharp critical execution and amplified critical strike damage multipliers.',
    accentColor: '#C084FC',
    bonuses: {
      critChance: 0.22,
      critDamageMultiplier: 0.45,
      speedMultiplier: 0.08
    }
  },
  {
    id: 'acc_quantum_overdrive',
    kind: 'accessory',
    name: 'Quantum Harmonic Module',
    slotLabel: 'Harmonic Array',
    rarity: 'epic',
    price: 1280,
    salvageValue: 385,
    statSummary: '+18% Fire Rate • +12% Crit Chance • +8% Boss DMG',
    function_desc:
      'Synchronizes weapon discharge timing across boss encounters, elevating cycle speed and high-value target damage.',
    accentColor: '#C084FC',
    bonuses: {
      cooldownReduction: 0.18,
      critChance: 0.12,
      bossDamageMultiplier: 0.08
    }
  },
  {
    id: 'acc_astral_crown',
    kind: 'accessory',
    name: 'Crown of the Astral Horizon',
    slotLabel: 'Sovereign Halo',
    rarity: 'mythic',
    price: 10000,
    salvageValue: 1320,
    crateOnly: true,
    statSummary: '+32% Weapon Damage • +20% Crit Chance • +55% Crit DMG • +15% Coins',
    function_desc:
      'Prismatic circlet channeling abyssal singularity focus into devastating critical execution and coin telemetry.',
    accentColor: '#FF2E63',
    bonuses: {
      damageMultiplier: 0.32,
      critChance: 0.2,
      critDamageMultiplier: 0.55,
      bonusCoinChance: 0.15
    }
  },
  {
    id: 'acc_celestial_nexus',
    kind: 'accessory',
    name: 'Celestial Singularity Nexus',
    slotLabel: 'Exotic Core',
    rarity: 'celestial',
    price: 13500,
    salvageValue: 3000,
    crateOnly: true,
    statSummary: '+160 Max HP • +56% Weapon Damage • +25% Fire Rate • +22% Crit Chance • -16% Damage Taken',
    function_desc:
      'Iridescent Exotic heartstone harmonizing cosmic energy across every defensive and offensive system.',
    accentColor: '#67E8F9',
    bonuses: {
      bonusHp: 160,
      damageMultiplier: 0.56,
      cooldownReduction: 0.25,
      critChance: 0.22,
      critDamageMultiplier: 0.65,
      damageReduction: 0.16,
      bonusCoinChance: 0.25
    }
  }
]

export const SHOP_RELICS: ShopRelicItem[] = [
  {
    id: 'rel_kinetic_capacitor',
    kind: 'relic',
    name: 'Kinetic Pulse Matrix',
    slotLabel: 'Tactical Relic',
    rarity: 'rare',
    price: 820,
    salvageValue: 245,
    statSummary: '+12% Fire Rate • +10% Move Speed • 12s Shockwave Pulse',
    effectTag: 'PULSE WAVE · 12s CD',
    relicCooldownSeconds: 12,
    function_desc:
      'Discharges a 220px electrostatic shockwave every 12s that damages, slows, and pushes back swarming hostiles.',
    accentColor: '#38BDF8',
    bonuses: {
      cooldownReduction: 0.12,
      speedMultiplier: 0.1
    }
  },
  {
    id: 'rel_starlight_aegis',
    kind: 'relic',
    name: 'Starlight Aegis Prism',
    slotLabel: 'Tactical Relic',
    rarity: 'epic',
    price: 1680,
    salvageValue: 505,
    statSummary: '+75 Max HP • -12% Damage Taken • +25% Coins • 14s Aegis Restore',
    effectTag: 'STARLIGHT RESTORE · 14s CD',
    relicCooldownSeconds: 14,
    function_desc:
      'Pulses a curative starlight barrier every 14s restoring Max HP% while blasting nearby enemies and boosting coin yield.',
    accentColor: '#C084FC',
    bonuses: {
      bonusHp: 75,
      damageReduction: 0.12,
      bonusCoinChance: 0.25
    }
  },
  {
    id: 'rel_chrono_stasis',
    kind: 'relic',
    name: 'Chrono Stasis Core',
    slotLabel: 'Tactical Relic',
    rarity: 'legendary',
    price: 3100,
    salvageValue: 930,
    statSummary: '+18% Fire Rate • +14% Crit Chance • Emergency Stasis Dome',
    effectTag: 'CHRONO STASIS · 32s CD',
    relicCooldownSeconds: 32,
    function_desc:
      'Intercepts lethal or critical damage (<25% HP) to grant 2.4s temporal invulnerability and freeze nearby enemies solid.',
    accentColor: '#FFD700',
    bonuses: {
      cooldownReduction: 0.18,
      critChance: 0.14
    }
  },
  {
    id: 'rel_void_sovereign',
    kind: 'relic',
    name: 'Void Sovereign Seal',
    slotLabel: 'Tactical Relic',
    rarity: 'mythic',
    price: 12000,
    salvageValue: 1620,
    crateOnly: true,
    statSummary: '+28% Damage • +18% Crit Chance • +20% Boss DMG • 10s Gravity Collapse',
    effectTag: 'VOID COLLAPSE · 10s CD',
    relicCooldownSeconds: 10,
    function_desc:
      'Manifests a crushing void singularity every 10s that drags threats together and pierces survivors with abyssal bolts.',
    accentColor: '#FF2E63',
    bonuses: {
      damageMultiplier: 0.28,
      critChance: 0.18,
      bossDamageMultiplier: 0.2
    }
  },
  {
    id: 'rel_celestial_astrolabe',
    kind: 'relic',
    name: 'Celestial Astrolabe',
    slotLabel: 'Exotic Relic',
    rarity: 'celestial',
    price: 15000,
    salvageValue: 3350,
    crateOnly: true,
    statSummary: '+100 Max HP • +36% Damage • +22% Fire Rate • +25% Boss DMG • 11s Nova Surge',
    effectTag: 'EXOTIC NOVA · 11s CD',
    relicCooldownSeconds: 11,
    function_desc:
      'Every 11s releases 8 homing Exotic prism star-bolts, heals 4% HP, and triggers a radiant astrolabe shockwave.',
    accentColor: '#67E8F9',
    bonuses: {
      bonusHp: 100,
      damageMultiplier: 0.36,
      cooldownReduction: 0.22,
      critChance: 0.18,
      bossDamageMultiplier: 0.25
    }
  },
  {
    id: 'rel_summoner_conduit',
    kind: 'relic',
    name: 'Sovereign Command Conduit',
    slotLabel: 'Arcane Relic',
    rarity: 'legendary',
    price: 3300,
    salvageValue: 990,
    statSummary: '+18% Damage • +14% Fire Rate • +12% Crit Chance • 12s Arcane Command Pulse',
    effectTag: 'COMMAND PULSE · 12s CD',
    relicCooldownSeconds: 12,
    function_desc:
      'Resonates with allied summons and spellcasters every 12s, unleashing a 250px emerald-violet command shockwave and restoring 3% Max HP.',
    accentColor: '#34D399',
    bonuses: {
      damageMultiplier: 0.18,
      cooldownReduction: 0.14,
      critChance: 0.12
    }
  }
]

/**
 * Crafted gear is available only through boss recipes. Keep it out of
 * SHOP_CATALOG so it never enters direct-buy rotations or crate pools.
 */
export const CRAFTED_WEAPONS: ShopWeaponItem[] = [
  {
    id: 'wpn_crafted_aegis_commander',
    kind: 'weapon',
    name: 'Aegis Redline Carbine',
    category: 'Projectile',
    rarity: 'epic',
    tierLabel: 'Aegis Forged',
    price: 0,
    salvageValue: 450,
    damage: 58,
    cooldown_s: 0.56,
    special: 'Redline burst fan + every 3rd volley Aegis missile strike · +14% Crit',
    function_desc:
      'Overclocked rapid-fire carbine forged from Aegis Commander cores. Unleashes high-velocity piercing laser bursts and calls target-lock Aegis explosive salvos every third volley.',
    accentColor: '#F87171'
  },
  {
    id: 'wpn_crafted_emerald_prism_monarch',
    kind: 'weapon',
    name: 'Monarch Prism Glaive',
    category: 'Beam Weapon',
    rarity: 'legendary',
    tierLabel: 'Monarch Forged',
    price: 0,
    salvageValue: 680,
    damage: 86,
    cooldown_s: 0.82,
    special: 'Ricochet prism glaives + sweeping Monarch beam · +14% Crit',
    function_desc:
      'A refracting crystalline glaive that hurls ricocheting emerald blades while projecting sweeping Emerald Monarch disintegration beams.',
    accentColor: '#10B981'
  },
  {
    id: 'wpn_crafted_astral_vortex_colossus',
    kind: 'weapon',
    name: 'Vortex Singularity Driver',
    category: 'Heavy AoE',
    rarity: 'legendary',
    tierLabel: 'Colossus Forged',
    price: 0,
    salvageValue: 780,
    damage: 108,
    cooldown_s: 1.25,
    special: 'Gravity shells + crushing singularity vortex · +12% Crit',
    function_desc:
      'Heavy Colossus dreadnought cannon that fires detonating singularity shells and tears open crushing gravity wells to drag swarms inward.',
    accentColor: '#38BDF8'
  },
  {
    id: 'wpn_crafted_astral_scourge',
    kind: 'weapon',
    name: 'Astral Riftspike',
    category: 'Heavy AoE',
    rarity: 'mythic',
    tierLabel: 'Scourge Forged',
    price: 0,
    salvageValue: 1150,
    damage: 148,
    cooldown_s: 1.15,
    special: 'Crescent slam + homing star-darts + successive spike waves · +20% Crit',
    function_desc:
      'A mythic lance forged from the Astral Scourge’s starheart and riftborne hide, sweeping close threats aside while sending increasingly powerful waves of star-metal spikes through the ground alongside homing star-shards.',
    accentColor: '#34D399'
  },
  {
    id: 'wpn_crafted_prismstorm_lance',
    kind: 'weapon',
    name: 'Prismstorm Lance',
    category: 'Piercing Weapon',
    rarity: 'legendary',
    tierLabel: 'Monarch Forged',
    price: 0,
    salvageValue: 860,
    damage: 112,
    cooldown_s: 0.88,
    special: 'Ricochet prism spears + chaining prism lightning arc · +16% Crit',
    function_desc:
      'Fuses a plasma lance with the Monarch’s refracting prism to fire high-velocity ricocheting spears while arcing prism lightning across nearby targets.',
    accentColor: '#34D399'
  },
  {
    id: 'wpn_crafted_astral_tempest',
    kind: 'weapon',
    name: 'Astral Tempest Pike',
    category: 'Heavy AoE',
    rarity: 'mythic',
    tierLabel: 'Starheart Forged',
    price: 0,
    salvageValue: 1680,
    damage: 196,
    cooldown_s: 1.18,
    special: 'Fanned cosmic rift-spikes + gravity singularity + star-spear salvo · +26% Crit',
    function_desc:
      'Apex starheart fusion combining the Riftspike and Vortex Driver: drags enemies into a crushing singularity before erupting fanned cosmic star-metal spike lines and piercing star-spears.',
    accentColor: '#A78BFA'
  },
  {
    id: 'wpn_crafted_solar_void_reaper',
    kind: 'weapon',
    name: 'Solar Void Reaper',
    category: 'Melee Weapon',
    rarity: 'mythic',
    tierLabel: 'Eclipse Forged',
    price: 0,
    salvageValue: 1420,
    damage: 205,
    cooldown_s: 0.88,
    special: '360° Eclipse whirlwind + guillotine cross-rifts + burning singularities · +24% Crit',
    function_desc:
      'Fuses Void Singularity Scythe and Solar Flare Flail into a pure-melee Eclipse Reaper that sweeps massive 360° spectral scythe rings, tears blazing guillotine cross-rifts with Eclipse Execute crits, and drags packs into burning black-hole singularities.',
    accentColor: '#F97316'
  },
  {
    id: 'wpn_crafted_temporal_sentinel',
    kind: 'weapon',
    name: 'Temporal Chrono-Halberd',
    category: 'Melee Weapon',
    rarity: 'legendary',
    tierLabel: 'Sentinel Forged',
    price: 0,
    salvageValue: 920,
    damage: 124,
    cooldown_s: 0.86,
    special: 'Violet chrono sweep + piercing stasis bolts · +18% Crit',
    function_desc:
      'Clockwork polearm forged from Area 4 Sentinel components that cleaves swarming lines while launching piercing stasis bolts.',
    accentColor: '#38BDF8'
  },
  {
    id: 'wpn_crafted_chronos_warden',
    kind: 'weapon',
    name: 'Chronos Warden Eclipse-Staff',
    category: 'Beam Weapon',
    rarity: 'mythic',
    tierLabel: 'Warden Forged',
    price: 0,
    salvageValue: 1580,
    damage: 215,
    cooldown_s: 0.78,
    special: 'Rotating chronometric prism beams + seeking horizon orbs · +25% Crit',
    function_desc:
      'Sovereign Area 4 staff projecting sweeping violet chronometric beams and homing prism orbs.',
    accentColor: '#C084FC'
  },
  {
    id: 'wpn_crafted_chronos_oblivion',
    kind: 'weapon',
    name: 'Eventide Celestial Edge',
    category: 'Heavy AoE',
    rarity: 'celestial',
    tierLabel: 'Singularity Forged',
    price: 0,
    salvageValue: 2650,
    damage: 295,
    cooldown_s: 0.70,
    special: 'Exotic singularity crescents + judgment prism spears + collapse wells · +32% Crit',
    function_desc:
      'Apex Exotic weapon forged from Archon Malakor’s black-hole core. Carves full-spectrum crescent waves while opening collapsing singularities and raining prism judgment spears.',
    accentColor: '#67E8F9'
  },
  {
    id: 'wpn_crafted_eternity_sovereign',
    kind: 'weapon',
    name: 'Sovereign Eternity Requiem',
    category: 'Heavy AoE',
    rarity: 'celestial',
    tierLabel: 'Sovereign Forged',
    price: 0,
    salvageValue: 3200,
    damage: 330,
    cooldown_s: 0.66,
    special: 'Sovereign singularity requiem cleaves + wider oblivion wells + prism spear storm · +36% Crit',
    function_desc:
      'Ultimate Exotic fusion of the Eventide Edge and the Warden Eclipse-Staff. Its requiem crescents tear sovereign horizon rifts that collapse into colossal singularities under a storm of prism judgment spears.',
    accentColor: '#E879F9'
  },
  {
    id: 'wpn_crafted_forge_juggernaut',
    kind: 'weapon',
    name: 'Forgeborn Juggernaut Core',
    category: 'Summon',
    rarity: 'legendary',
    tierLabel: 'Juggernaut Forged',
    price: 0,
    salvageValue: 1080,
    damage: 112,
    cooldown_s: 1.05,
    special: 'Heavy free-roaming golem stomps & rams swarms with seismic slams · +20% Crit',
    function_desc:
      'Boss-forged summon core that deploys a hulking Forgeborn Juggernaut. It marches straight into enemy waves and unleashes massive fiery shockwave rams with heavy knockback.',
    accentColor: '#F97316'
  },
  {
    id: 'wpn_crafted_astral_choir',
    kind: 'weapon',
    name: 'Astral Choir Sigil',
    category: 'Summon',
    rarity: 'mythic',
    tierLabel: 'Choir Forged',
    price: 0,
    salvageValue: 1620,
    damage: 138,
    cooldown_s: 0.92,
    special: 'Close-guard Astral Seraphs fire piercing prism lances & healing pulses · +24% Crit',
    function_desc:
      'Mythic fusion uniting the Starheart Wisp and Aegis Drone Core. Calls winged Astral Seraphs that hover tightly beside you and fire synchronized piercing starlight lances.',
    accentColor: '#34D399'
  },
  {
    id: 'wpn_crafted_starforge_grimoire',
    kind: 'weapon',
    name: 'Starforge Cataclysm Tome',
    category: 'Heavy AoE',
    rarity: 'mythic',
    tierLabel: 'Starforge Forged',
    price: 0,
    salvageValue: 1750,
    damage: 198,
    cooldown_s: 0.92,
    special: 'Molten arcane meteors + radial star-bolts + prism shockwaves · +26% Crit',
    function_desc:
      'Mythic spellbook forged from the Arcane Prism Grimoire and Solar Astrolabe Staff, calling overlapping molten arcane meteors and radial seeking prism bolts.',
    accentColor: '#FACC15'
  },
  {
    id: 'wpn_crafted_ember_railbow',
    kind: 'weapon',
    name: 'Emberforged Railbow',
    category: 'Ranged',
    rarity: 'legendary',
    tierLabel: 'Cinder Forged',
    price: 0,
    salvageValue: 1080,
    damage: 136,
    cooldown_s: 0.72,
    special: 'Piercing molten rail-arrows that detonate scorching blasts on hit · +26% Crit',
    function_desc:
      'Boss-forged fusion uniting the Phantom Sniper and Cryo Railgun with Searing Juggernaut slag. Fires blistering rail-arrows that pierce waves and erupt fiery shockwaves along the line.',
    accentColor: '#FB923C'
  },
  {
    id: 'wpn_crafted_singularity_ballista',
    kind: 'weapon',
    name: 'Singularity Star-Ballista',
    category: 'Ranged',
    rarity: 'mythic',
    tierLabel: 'Void Forged',
    price: 0,
    salvageValue: 1850,
    damage: 212,
    cooldown_s: 0.84,
    special: 'Heavy star-bolts that split into seeking shrapnel & implode mini gravity rifts · +30% Crit',
    function_desc:
      'Mythic ballista fused from the Astral Prism Cannon and Chrono Gatling. Launches colossal void-lit bolts that tear through lines, shatter into homing shrapnel, and spawn crushing micro-singularities.',
    accentColor: '#38BDF8'
  }
]

export const CRAFTED_ACCESSORIES: ShopAccessoryItem[] = [
  {
    id: 'acc_crafted_omega_overlord',
    kind: 'accessory',
    name: 'Omega Overlord Reactor',
    slotLabel: 'Overlord Core',
    rarity: 'mythic',
    price: 0,
    salvageValue: 820,
    statSummary: '+75 Max HP • +24% Damage • +12% Fire Rate',
    function_desc: 'A battle reactor rebuilt from Omega Overlord’s final-phase armor.',
    accentColor: '#FF2E63',
    bonuses: { bonusHp: 75, damageMultiplier: 0.24, cooldownReduction: 0.12 }
  },
  {
    id: 'acc_crafted_astral_bastion_warden',
    kind: 'accessory',
    name: 'Bastion Mortar Guard',
    slotLabel: 'Warden Plating',
    rarity: 'epic',
    price: 0,
    salvageValue: 420,
    statSummary: '+55 Max HP • -10% Damage Taken',
    function_desc: 'Armor reinforced with a Warden mortar lens and Citadel anchor stone.',
    accentColor: '#F59E0B',
    bonuses: { bonusHp: 55, damageReduction: 0.1 }
  },
  {
    id: 'acc_crafted_solar_archon_seraph',
    kind: 'accessory',
    name: 'Seraph Sunlattice',
    slotLabel: 'Solar Sigil',
    rarity: 'legendary',
    price: 0,
    salvageValue: 680,
    statSummary: '+18% Damage • +12% Crit Chance • +8% Move Speed',
    function_desc: 'A solar lattice that focuses the Seraph’s radiant power into each strike.',
    accentColor: '#FACC15',
    bonuses: { damageMultiplier: 0.18, critChance: 0.12, speedMultiplier: 0.08 }
  },
  {
    id: 'acc_crafted_eclipse_aegis',
    kind: 'accessory',
    name: 'Eclipse Aegis',
    slotLabel: 'Eclipse Core',
    rarity: 'mythic',
    price: 0,
    salvageValue: 1040,
    statSummary: '+85 Max HP • +18% Damage • +10% Crit Chance',
    function_desc:
      'A fused reactor shield powered by the Overlord and Seraph, stabilized with an Astral Scourge starheart.',
    accentColor: '#FB923C',
    bonuses: { bonusHp: 85, damageMultiplier: 0.18, critChance: 0.1 }
  },
  {
    id: 'acc_crafted_vortex_harness',
    kind: 'accessory',
    name: 'Vortex Harness',
    slotLabel: 'Gravity Harness',
    rarity: 'legendary',
    price: 0,
    salvageValue: 840,
    statSummary: '+70 Max HP • -12% Damage Taken • +8% Fire Rate',
    function_desc:
      'A Warden-plated harness powered by the Colossus singularity drive for durable, rapid strikes.',
    accentColor: '#38BDF8',
    bonuses: { bonusHp: 70, damageReduction: 0.12, cooldownReduction: 0.08 }
  },
  {
    id: 'acc_crafted_crucible_brute',
    kind: 'accessory',
    name: 'Crucible Heartguard',
    slotLabel: 'Crucible Core',
    rarity: 'epic',
    price: 0,
    salvageValue: 480,
    statSummary: '+80 Max HP • -10% Damage Taken',
    function_desc: 'A Brute-forged guard that reinforces the hull and absorbs molten impact.',
    accentColor: '#F97316',
    bonuses: { bonusHp: 80, damageReduction: 0.1 }
  },
  {
    id: 'acc_crafted_cinder_crown',
    kind: 'accessory',
    name: 'Cinder Crown Relay',
    slotLabel: 'Cinder Crown',
    rarity: 'legendary',
    price: 0,
    salvageValue: 640,
    statSummary: '+20% Damage • +10% Fire Rate',
    function_desc: 'A crown relay that converts Cinder Crown energy into faster, stronger attacks.',
    accentColor: '#FB923C',
    bonuses: { damageMultiplier: 0.2, cooldownReduction: 0.1 }
  },
  {
    id: 'acc_crafted_magma_artificer',
    kind: 'accessory',
    name: 'Artificer’s Ember Matrix',
    slotLabel: 'Ember Matrix',
    rarity: 'legendary',
    price: 0,
    salvageValue: 700,
    statSummary: '+18% Damage • +20% XP Gain',
    function_desc: 'Runic forge circuitry strengthens weapons and accelerates upgrade progress.',
    accentColor: '#FACC15',
    bonuses: { damageMultiplier: 0.18, xpMultiplier: 0.2 }
  },
  {
    id: 'acc_crafted_searing_juggernaut',
    kind: 'accessory',
    name: 'Juggernaut Bulwark',
    slotLabel: 'Siege Plating',
    rarity: 'mythic',
    price: 0,
    salvageValue: 900,
    statSummary: '+120 Max HP • -16% Damage Taken',
    function_desc: 'Layered furnace armor built to withstand the Juggernaut’s crushing charges.',
    accentColor: '#C2410C',
    bonuses: { bonusHp: 120, damageReduction: 0.16 }
  },
  {
    id: 'acc_crafted_furnace_leviathan',
    kind: 'accessory',
    name: 'Leviathan Vector Fins',
    slotLabel: 'Vector Fins',
    rarity: 'legendary',
    price: 0,
    salvageValue: 760,
    statSummary: '+18% Move Speed • +12% Fire Rate',
    function_desc: 'A set of forged fins that redirect heat into agile movement and faster attacks.',
    accentColor: '#FDBA74',
    bonuses: { speedMultiplier: 0.18, cooldownReduction: 0.12 }
  },
  {
    id: 'acc_crafted_primordial_starforge',
    kind: 'accessory',
    name: 'Inferno Champion’s Flameheart',
    slotLabel: 'Champion’s Flameheart',
    rarity: 'mythic',
    price: 0,
    salvageValue: 1200,
    statSummary: '+150 Max HP • +20% Damage • -12% Damage Taken',
    function_desc: 'Inferno Champion’s living flame channels molten power into offense and armor.',
    accentColor: '#FDE047',
    bonuses: { bonusHp: 150, damageMultiplier: 0.2, damageReduction: 0.12 }
  },
  {
    id: 'acc_crafted_void_tick_herald',
    kind: 'accessory',
    name: 'Herald’s Stasis Gyro',
    slotLabel: 'Stasis Gyro',
    rarity: 'legendary',
    price: 0,
    salvageValue: 880,
    statSummary: '+105 Max HP • +18% Fire Rate • -12% Damage Taken',
    function_desc: 'Chronometric gyrostabilizer recovered from Area 4 Heralds that shields the hull and speeds cycling.',
    accentColor: '#A78BFA',
    bonuses: { bonusHp: 105, cooldownReduction: 0.18, damageReduction: 0.12 }
  },
  {
    id: 'acc_crafted_parallax_ravager',
    kind: 'accessory',
    name: 'Ravager Paradox Engine',
    slotLabel: 'Paradox Engine',
    rarity: 'mythic',
    price: 0,
    salvageValue: 1320,
    statSummary: '+26% Damage • +16% Crit Chance • +14% Boss DMG',
    function_desc: 'Spatial-fracture amplifier tuned to obliterate heavily armored Area 4 bosses.',
    accentColor: '#E879F9',
    bonuses: { damageMultiplier: 0.26, critChance: 0.16, bossDamageMultiplier: 0.14 }
  },
  {
    id: 'acc_crafted_celestial_paradox',
    kind: 'accessory',
    name: 'Astral Eternity Sovereign Crown',
    slotLabel: 'Exotic Crown',
    rarity: 'celestial',
    price: 0,
    salvageValue: 2450,
    statSummary: '+175 Max HP • +42% Damage • +20% Fire Rate • +20% Crit Chance • -15% Damage Taken',
    function_desc: 'Apex Exotic fusion uniting Eclipse Aegis and Chronos Warden stabilization into a supreme sovereign relic crown.',
    accentColor: '#67E8F9',
    bonuses: {
      bonusHp: 175,
      damageMultiplier: 0.42,
      cooldownReduction: 0.2,
      critChance: 0.2,
      damageReduction: 0.15
    }
  },
  {
    id: 'acc_crafted_eternity_halo',
    kind: 'accessory',
    name: 'Sovereign Eternity Halo',
    slotLabel: 'Eternity Halo',
    rarity: 'celestial',
    price: 0,
    salvageValue: 3100,
    statSummary: '+200 Max HP • +50% Damage • +26% Fire Rate • +26% Crit Chance • +10% Move Speed • -18% Damage Taken',
    function_desc: 'Ultimate Exotic halo fused from the Sovereign Crown and the Vortex Harness; bends eternity itself around the wielder for overwhelming offense and impregnable defense.',
    accentColor: '#FDE047',
    bonuses: {
      bonusHp: 200,
      damageMultiplier: 0.5,
      cooldownReduction: 0.26,
      critChance: 0.26,
      speedMultiplier: 0.1,
      damageReduction: 0.18
    }
  }
]

export const CRAFTED_RELICS: ShopRelicItem[] = [
  {
    id: 'rel_crafted_astral_continuum',
    kind: 'relic',
    name: 'Continuum Meridian Seal',
    slotLabel: 'Continuum Relic',
    rarity: 'mythic',
    price: 0,
    salvageValue: 1480,
    statSummary: '+24% Damage • +16% Fire Rate • +16% Boss DMG • 11s Distortion Pulse',
    effectTag: 'MERIDIAN PULSE · 11s CD',
    relicCooldownSeconds: 11,
    function_desc:
      'Astrolabe relic forged from Astral Continuum lenses; pulses a 240px temporal gravity shockwave every 11s.',
    accentColor: '#67E8F9',
    bonuses: {
      damageMultiplier: 0.24,
      cooldownReduction: 0.16,
      bossDamageMultiplier: 0.16
    }
  },
  {
    id: 'rel_crafted_eternity_core',
    kind: 'relic',
    name: 'Singularity Eternity Heart',
    slotLabel: 'Exotic Relic',
    rarity: 'celestial',
    price: 0,
    salvageValue: 2800,
    statSummary: '+42% Damage • +24% Fire Rate • +22% Crit • +30% Boss DMG • Stasis Save + Pulse',
    effectTag: 'ETERNITY STASIS · 26s CD',
    relicCooldownSeconds: 26,
    function_desc:
      'Supreme Exotic relic fused from Archon Malakor’s heart; triggers emergency Chrono Stasis on critical hits AND unleashes periodic prism singularities.',
    accentColor: '#67E8F9',
    bonuses: {
      damageMultiplier: 0.42,
      cooldownReduction: 0.24,
      critChance: 0.22,
      bossDamageMultiplier: 0.3,
      damageReduction: 0.15,
      hpRegenPerSec: 3.5
    }
  },
  {
    id: 'rel_crafted_sovereign_matrix',
    kind: 'relic',
    name: 'Sovereign Eternity Matrix',
    slotLabel: 'Sovereign Relic',
    rarity: 'celestial',
    price: 0,
    salvageValue: 3600,
    statSummary: '+52% Damage • +28% Fire Rate • +26% Crit • +40% Crit DMG • +42% Boss DMG • Stasis Save + Sovereign Pulse',
    effectTag: 'SOVEREIGN DECREE · 22s CD',
    relicCooldownSeconds: 22,
    function_desc:
      'Ultimate Exotic relic weaving the Eternity Heart into the Champion’s Flameheart; decrees faster emergency Sovereign Stasis and rains colossal prism singularities every 9s.',
    accentColor: '#E879F9',
    bonuses: {
      damageMultiplier: 0.52,
      cooldownReduction: 0.28,
      critChance: 0.26,
      critDamageMultiplier: 0.4,
      bossDamageMultiplier: 0.42,
      damageReduction: 0.18,
      hpRegenPerSec: 5
    }
  }
]

export interface WeaponAccessorySynergy {
  id: string
  weaponId: string
  accessoryId: string
  name: string
  description: string
  effectLabel: string
  abilityName: string
  abilityDescription: string
  cooldownSeconds: number
  bonuses: AccessoryBonuses
}

export const WEAPON_ACCESSORY_SYNERGIES: readonly WeaponAccessorySynergy[] = [
  {
    id: 'synergy_vortex_harness',
    weaponId: 'wpn_crafted_astral_vortex_colossus',
    accessoryId: 'acc_crafted_vortex_harness',
    name: 'Singularity Conduit',
    description: 'The Vortex Harness stabilizes the driver’s gravity pulse and unlocks a focused singularity cast.',
    effectLabel: '+6% damage · Q: Event Horizon',
    abilityName: 'Event Horizon',
    abilityDescription: 'Create a gravity well that pulls nearby enemies inward before detonating.',
    cooldownSeconds: 22,
    bonuses: { damageMultiplier: 0.06 }
  },
  {
    id: 'synergy_solar_seraph',
    weaponId: 'wpn_crafted_solar_void_reaper',
    accessoryId: 'acc_crafted_solar_archon_seraph',
    name: 'Solar Execution',
    description: 'The Seraph Sunlattice sharpens the Reaper’s finishing strikes and opens a burning rift.',
    effectLabel: '+8% crit damage · Q: Riftcleaver',
    abilityName: 'Riftcleaver',
    abilityDescription: 'Tear a long solar-void rift through the battlefield and burn enemies in its path.',
    cooldownSeconds: 18,
    bonuses: { critDamageMultiplier: 0.08 }
  },
  {
    id: 'synergy_astral_eclipse',
    weaponId: 'wpn_crafted_astral_scourge',
    accessoryId: 'acc_crafted_eclipse_aegis',
    name: 'Eclipse Overcharge',
    description: 'The starheart in the Aegis accelerates the Riftspike and unlocks a star-lance barrage.',
    effectLabel: '+5% fire rate · Q: Starfall Array',
    abilityName: 'Starfall Array',
    abilityDescription: 'Unleash a fan of piercing astral lances that seek nearby hostiles.',
    cooldownSeconds: 20,
    bonuses: { cooldownReduction: 0.05 }
  }
]

const CRAFTED_GEAR: ShopCatalogItem[] = [...CRAFTED_WEAPONS, ...CRAFTED_ACCESSORIES, ...CRAFTED_RELICS]
const CRAFTED_GEAR_BY_ID = new Map(CRAFTED_GEAR.map((item) => [item.id, item]))

export const SUPPLY_CRATES: SupplyCrateTier[] = [
  {
    id: 'crate_salvage',
    name: 'Scavenger Salvage Crate',
    tagline: 'High Risk • Low Cost',
    price: 95,
    accentColor: '#9CA3AF',
    description:
      'Recovered from battlefield debris. High chance of Scrap or Faulty gear, with a slim shot at Rare drops.',
    rarityWeights: {
      scrap: 0.28,
      faulty: 0.24,
      common: 0.28,
      uncommon: 0.14,
      rare: 0.05,
      epic: 0.009,
      legendary: 0.001
    }
  },
  {
    id: 'crate_tactical',
    name: 'Tactical Armory Crate',
    tagline: 'Balanced • Standard Issue',
    price: 260,
    accentColor: '#38BDF8',
    description:
      'Military supply drop. Lower defective item risk with better odds for Uncommon & Rare gear.',
    rarityWeights: {
      scrap: 0.12,
      faulty: 0.16,
      common: 0.30,
      uncommon: 0.26,
      rare: 0.12,
      epic: 0.032,
      legendary: 0.008
    }
  },
  {
    id: 'crate_apex',
    name: 'Apex Prototype Crate',
    tagline: 'Premium • High Rare Odds • 1% Mythic',
    price: 650,
    accentColor: '#FFD700',
    description:
      'Experimental vault cache. Minimal faulty risk with elevated Epic & Legendary odds plus a 1% Mythic drop chance.',
    rarityWeights: {
      scrap: 0.04,
      faulty: 0.08,
      common: 0.16,
      uncommon: 0.34,
      rare: 0.24,
      epic: 0.095,
      legendary: 0.035,
      mythic: 0.01
    }
  },
  {
    id: 'crate_mythic',
    name: 'Calamity Mythic Vault',
    tagline: 'No Common/Scrap • 4% Mythic • 0.35% Exotic',
    price: 3200,
    accentColor: '#FF2E63',
    description:
      'Zero Scrap, Faulty, or Common drops. Guarantees Uncommon+ gear with 10% Legendary, 4% Mythic, and a rare 0.35% Exotic drop chance.',
    rarityWeights: {
      uncommon: 0.20,
      rare: 0.40,
      epic: 0.2565,
      legendary: 0.10,
      mythic: 0.04,
      celestial: 0.0035
    }
  },
  {
    id: 'crate_celestial',
    name: 'Exotic Singularity Vault',
    tagline: 'Endgame • 8.5% Mythic • 2.5% Exotic',
    price: 11500,
    accentColor: '#67E8F9',
    description:
      'Rare+ only horizon vault. Packed with Legendary weapons, Mythic cores, and a 2.5% chance for pinnacle Exotic gear.',
    rarityWeights: {
      rare: 0.23,
      epic: 0.44,
      legendary: 0.22,
      mythic: 0.085,
      celestial: 0.025
    }
  }
]

export const SHOP_CATALOG: ShopCatalogItem[] = [...SHOP_WEAPONS, ...SHOP_ACCESSORIES, ...SHOP_RELICS]

export function getShopItemById(itemId: string): ShopCatalogItem | undefined {
  return SHOP_CATALOG.find((item) => item.id === itemId) || CRAFTED_GEAR_BY_ID.get(itemId)
}

export function getShopWeaponById(weaponId: string): ShopWeaponItem | undefined {
  return SHOP_WEAPONS.find((w) => w.id === weaponId) || CRAFTED_WEAPONS.find((w) => w.id === weaponId)
}

export function getShopAccessoryById(accessoryId: string): ShopAccessoryItem | undefined {
  return SHOP_ACCESSORIES.find((a) => a.id === accessoryId) || CRAFTED_ACCESSORIES.find((a) => a.id === accessoryId)
}

export function getShopRelicById(relicId: string): ShopRelicItem | undefined {
  return SHOP_RELICS.find((r) => r.id === relicId) || CRAFTED_RELICS.find((r) => r.id === relicId)
}

export function getActiveWeaponAccessorySynergies(
  equippedWeaponId: string | null | undefined,
  equippedAccessoryIds: ReadonlyArray<string>
): WeaponAccessorySynergy[] {
  if (!equippedWeaponId || equippedAccessoryIds.length === 0) return []
  const accessorySet = new Set(equippedAccessoryIds)
  return WEAPON_ACCESSORY_SYNERGIES.filter(
    (synergy) => synergy.weaponId === equippedWeaponId && accessorySet.has(synergy.accessoryId)
  )
}

export function getSupplyCrateById(crateId: string): SupplyCrateTier | undefined {
  return SUPPLY_CRATES.find((c) => c.id === crateId)
}

export function isBadGearRarity(rarity: GearRarity): boolean {
  return RARITY_META[rarity].isBad
}

export function clampGearStars(stars: number | undefined): number {
  if (typeof stars !== 'number' || !Number.isFinite(stars)) return 0
  return Math.max(0, Math.min(MAX_GEAR_STARS, Math.floor(stars)))
}

export function clampOverclockLevel(level: number | undefined): number {
  if (typeof level !== 'number' || !Number.isFinite(level)) return 0
  return Math.max(0, Math.min(MAX_OVERCLOCK_LEVEL, Math.floor(level)))
}

export function getStarScaledWeaponStats(
  weapon: ShopWeaponItem,
  stars: number = 0,
  overclockLevel: number = 0
): { damage: number; cooldown_s: number; salvageValue: number } {
  const s = clampGearStars(stars)
  const oc = clampOverclockLevel(overclockLevel)
  const ocMult = 1 + oc * OVERCLOCK_POWER_STEP
  const damage = Math.max(1, Math.round(weapon.damage * (1 + s * 0.22) * ocMult))
  const cooldown_s = Math.max(0.15, Number((weapon.cooldown_s * (1 - s * 0.04)).toFixed(2)))
  const salvageValue = Math.max(1, Math.round(weapon.salvageValue * Math.pow(1.7, s)))
  return { damage, cooldown_s, salvageValue }
}

export function getStarScaledAccessoryBonuses(
  acc: ShopAccessoryItem | ShopRelicItem,
  stars: number = 0,
  overclockLevel: number = 0
): AccessoryBonuses {
  const s = clampGearStars(stars)
  const oc = clampOverclockLevel(overclockLevel)
  const posScale = (1 + s * 0.2) * (1 + oc * OVERCLOCK_POWER_STEP)
  const negScale = Math.max(0.2, 1 - s * 0.16)
  const scaleVal = (val: number | undefined, roundInt = false): number | undefined => {
    if (val === undefined) return undefined
    const scaled = val >= 0 ? val * posScale : val * negScale
    return roundInt ? Math.round(scaled) : Number(scaled.toFixed(3))
  }

  return {
    bonusHp: scaleVal(acc.bonuses.bonusHp, true),
    damageReduction: scaleVal(acc.bonuses.damageReduction),
    speedMultiplier: scaleVal(acc.bonuses.speedMultiplier),
    magnetRangeMultiplier: scaleVal(acc.bonuses.magnetRangeMultiplier),
    bonusCoinChance: scaleVal(acc.bonuses.bonusCoinChance),
    cooldownReduction: scaleVal(acc.bonuses.cooldownReduction),
    damageMultiplier: scaleVal(acc.bonuses.damageMultiplier),
    hpRegenPerSec: scaleVal(acc.bonuses.hpRegenPerSec),
    xpMultiplier: scaleVal(acc.bonuses.xpMultiplier),
    critChance: scaleVal(acc.bonuses.critChance),
    critDamageMultiplier: scaleVal(acc.bonuses.critDamageMultiplier),
    bossDamageMultiplier: scaleVal(acc.bonuses.bossDamageMultiplier)
  }
}

export function formatAccessoryStatSummary(
  acc: ShopAccessoryItem | ShopRelicItem,
  stars: number = 0,
  overclockLevel: number = 0
): string {
  const b = getStarScaledAccessoryBonuses(acc, stars, overclockLevel)
  const parts: string[] = []
  if (b.bonusHp) parts.push(`${b.bonusHp >= 0 ? '+' : ''}${b.bonusHp} Max HP`)
  if (b.damageReduction) parts.push(`-${Math.round(b.damageReduction * 100)}% Damage Taken`)
  if (b.speedMultiplier) {
    const pct = Math.round(b.speedMultiplier * 100)
    parts.push(`${pct >= 0 ? '+' : ''}${pct}% Move Speed`)
  }
  if (b.magnetRangeMultiplier) parts.push(`+${Math.round(b.magnetRangeMultiplier * 100)}% Pickup Range`)
  if (b.bonusCoinChance) parts.push(`+${Math.round(b.bonusCoinChance * 100)}% Coins`)
  if (b.cooldownReduction) {
    const pct = Math.round(b.cooldownReduction * 100)
    parts.push(`${pct >= 0 ? '+' : ''}${pct}% Fire Rate`)
  }
  if (b.damageMultiplier) {
    const pct = Math.round(b.damageMultiplier * 100)
    parts.push(`${pct >= 0 ? '+' : ''}${pct}% Damage`)
  }
  if (b.critChance) parts.push(`+${Math.round(b.critChance * 100)}% Crit Chance`)
  if (b.critDamageMultiplier) parts.push(`+${Math.round(b.critDamageMultiplier * 100)}% Crit DMG`)
  if (b.bossDamageMultiplier) parts.push(`+${Math.round(b.bossDamageMultiplier * 100)}% Boss DMG`)
  if (b.hpRegenPerSec) parts.push(`+${Number(b.hpRegenPerSec.toFixed(1))} HP/sec`)
  if (b.xpMultiplier) parts.push(`+${Math.round(b.xpMultiplier * 100)}% XP Gain`)
  return parts.length > 0 ? parts.join(' · ') : acc.statSummary
}

export function getItemSalvageValue(item: ShopCatalogItem, stars: number = 0): number {
  const s = clampGearStars(stars)
  return Math.max(1, Math.round(item.salvageValue * Math.pow(1.7, s)))
}

const SHARD_BY_RARITY: Record<GearRarity, number> = {
  scrap: 1,
  faulty: 2,
  common: 3,
  uncommon: 5,
  rare: 9,
  epic: 16,
  legendary: 28,
  mythic: 50,
  celestial: 85
}

export function getItemAetherShardValue(item: ShopCatalogItem, stars: number = 0): number {
  const s = clampGearStars(stars)
  const base = SHARD_BY_RARITY[item.rarity] ?? 3
  return Math.max(1, Math.round(base * (1 + s * 0.65)))
}

export function getOverclockCost(
  item: ShopCatalogItem,
  currentLevel: number
): { shards: number; coins: number } | null {
  const lv = clampOverclockLevel(currentLevel)
  if (lv >= MAX_OVERCLOCK_LEVEL) return null
  const nextLv = lv + 1
  const rarityTier = Math.max(1, RARITY_META[item.rarity].order)
  const shards = Math.max(6, Math.round((4 + rarityTier * 3) * Math.pow(1.45, lv)))
  const coins = Math.max(180, Math.round((120 + rarityTier * 95) * nextLv * 1.15))
  return { shards, coins }
}

export function getEnchantCost(item: ShopCatalogItem): { shards: number; coins: number } {
  const rarityTier = Math.max(1, RARITY_META[item.rarity].order)
  return {
    shards: Math.max(5, Math.round(4 + rarityTier * 2.5)),
    coins: Math.max(150, Math.round(110 + rarityTier * 85))
  }
}

export function shopWeaponToUpgradeRow(
  item: ShopWeaponItem,
  stars: number = 0,
  overclockLevel: number = 0
): UpgradesRow {
  const scaled = getStarScaledWeaponStats(item, stars, overclockLevel)
  return {
    id: item.id,
    name: item.name,
    category: item.category,
    function_desc: item.function_desc,
    damage: scaled.damage,
    cooldown_s: scaled.cooldown_s,
    special: item.special
  }
}

export function shopWeaponsAsUpgrades(
  starOverrides?: Record<string, number>,
  overclockOverrides?: Record<string, number>
): UpgradesRow[] {
  return [...SHOP_WEAPONS, ...CRAFTED_WEAPONS].map((w) =>
    shopWeaponToUpgradeRow(w, starOverrides?.[w.id] ?? 0, overclockOverrides?.[w.id] ?? 0)
  )
}

export function computeEquippedAccessoryBonuses(
  equippedAccessoryIds: ReadonlyArray<string>,
  equippedAccessoryStars?: Record<string, number>,
  equippedWeaponId?: string | null,
  itemOverclock?: Record<string, number>,
  itemEnchants?: Record<string, string>,
  equippedRelicId?: string | null,
  equippedRelicStars: number = 0
): ComputedAccessoryBonuses {
  let bonusHp = 0
  let damageReduction = 0
  let speedBonus = 0
  let magnetBonus = 0
  let bonusCoinChance = 0
  let cooldownBonus = 0
  let damageBonus = 0
  let hpRegenPerSec = 0
  let xpBonus = 0
  let critChance = 0
  let critDamageBonus = 0
  let bossDamageBonus = 0

  const addBonuses = (b: AccessoryBonuses) => {
    if (b.bonusHp) bonusHp += b.bonusHp
    if (b.damageReduction) damageReduction += b.damageReduction
    if (b.speedMultiplier) speedBonus += b.speedMultiplier
    if (b.magnetRangeMultiplier) magnetBonus += b.magnetRangeMultiplier
    if (b.bonusCoinChance) bonusCoinChance += b.bonusCoinChance
    if (b.cooldownReduction) cooldownBonus += b.cooldownReduction
    if (b.damageMultiplier) damageBonus += b.damageMultiplier
    if (b.hpRegenPerSec) hpRegenPerSec += b.hpRegenPerSec
    if (b.xpMultiplier) xpBonus += b.xpMultiplier
    if (b.critChance) critChance += b.critChance
    if (b.critDamageMultiplier) critDamageBonus += b.critDamageMultiplier
    if (b.bossDamageMultiplier) bossDamageBonus += b.bossDamageMultiplier
  }

  for (const id of equippedAccessoryIds) {
    const item = getShopAccessoryById(id)
    if (!item) continue
    const stars = equippedAccessoryStars?.[id] ?? 0
    const oc = itemOverclock?.[id] ?? 0
    addBonuses(getStarScaledAccessoryBonuses(item, stars, oc))
    const enchant = getGearEnchantById(itemEnchants?.[id])
    if (enchant) addBonuses(enchant.bonuses)
  }

  if (equippedRelicId) {
    const relic = getShopRelicById(equippedRelicId)
    if (relic) {
      const oc = itemOverclock?.[relic.id] ?? 0
      addBonuses(getStarScaledAccessoryBonuses(relic, equippedRelicStars, oc))
      const enchant = getGearEnchantById(itemEnchants?.[relic.id])
      if (enchant) addBonuses(enchant.bonuses)
    }
  }

  if (equippedWeaponId) {
    const weaponEnchant = getGearEnchantById(itemEnchants?.[equippedWeaponId])
    if (weaponEnchant) addBonuses(weaponEnchant.bonuses)
  }

  for (const synergy of getActiveWeaponAccessorySynergies(equippedWeaponId, equippedAccessoryIds)) {
    addBonuses(synergy.bonuses)
  }

  return {
    bonusHp,
    damageReduction: Math.max(0, Math.min(0.65, Number(damageReduction.toFixed(2)))),
    speedMultiplier: Math.max(0.45, Number((1 + speedBonus).toFixed(2))),
    magnetRangeMultiplier: Math.max(0.5, Number((1 + magnetBonus).toFixed(2))),
    bonusCoinChance: Math.max(0, Number(bonusCoinChance.toFixed(2))),
    cooldownRateMultiplier: Math.max(0.45, Number((1 + cooldownBonus).toFixed(2))),
    damageMultiplier: Math.max(0.5, Number((1 + damageBonus).toFixed(2))),
    hpRegenPerSec: Math.max(0, Number(hpRegenPerSec.toFixed(2))),
    xpMultiplier: Math.max(0.5, Number((1 + xpBonus).toFixed(2))),
    critChance: Math.max(0, Math.min(0.85, Number(critChance.toFixed(3)))),
    critDamageBonus: Math.max(0, Number(critDamageBonus.toFixed(2))),
    bossDamageMultiplier: Math.max(0, Number(bossDamageBonus.toFixed(2)))
  }
}

const memoryShopStorage = new Map<string, string>()
const shopListeners = new Set<() => void>()

function getShopStorageKey(userId?: string | null): string {
  const effective = !userId || userId === 'guest_user' ? 'guest_user' : userId
  return effective === 'guest_user' ? SHOP_STORAGE_KEY : `${SHOP_STORAGE_KEY}_${effective}`
}

function readRawShopState(userId?: string | null): ShopAccountState | null {
  const key = getShopStorageKey(userId)
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(key)
      if (raw) {
        const parsed = JSON.parse(raw) as ShopAccountState
        memoryShopStorage.set(key, raw)
        return parsed
      }
    }
    const mem = memoryShopStorage.get(key)
    return mem ? (JSON.parse(mem) as ShopAccountState) : null
  } catch {
    const mem = memoryShopStorage.get(key)
    if (mem) {
      try {
        return JSON.parse(mem) as ShopAccountState
      } catch {
        return null
      }
    }
    return null
  }
}

function writeShopState(state: ShopAccountState): void {
  const key = getShopStorageKey(state.userId)
  const serialized = JSON.stringify(state)
  memoryShopStorage.set(key, serialized)
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, serialized)
    }
  } catch {
    // Ignore storage quota errors
  }
  shopListeners.forEach((listener) => {
    try {
      listener()
    } catch {
      // Ignore subscriber errors
    }
  })
}

function emptyStarArray(): number[] {
  return [0, 0, 0, 0, 0, 0]
}

function normalizeStarArray(raw?: unknown): number[] {
  const out = emptyStarArray()
  if (!Array.isArray(raw)) return out
  for (let s = 0; s <= MAX_GEAR_STARS; s++) {
    const n = Number(raw[s] ?? 0)
    out[s] = Number.isFinite(n) && n > 0 ? Math.floor(n) : 0
  }
  return out
}

function deriveOwnedIdsFromStacks(gearStacks: Record<string, number[]>): string[] {
  const owned: string[] = []
  for (const [id, arr] of Object.entries(gearStacks)) {
    if (arr.some((count) => count > 0)) {
      owned.push(id)
    }
  }
  return owned
}

export function getStackCount(state: ShopAccountState, itemId: string, stars: number): number {
  const s = clampGearStars(stars)
  return state.gearStacks?.[itemId]?.[s] ?? 0
}

export function getTotalStackCount(state: ShopAccountState, itemId: string): number {
  const arr = state.gearStacks?.[itemId]
  if (!arr) return 0
  return arr.reduce((sum, n) => sum + (n > 0 ? n : 0), 0)
}

export function getBossDropJournal(state: ShopAccountState): BossDropJournalBossProgress[] {
  return PLAYABLE_BOSS_DROP_SETS.map((boss) => {
    const materials = boss.materials.map((material) => ({
      ...material,
      owned: state.bossMaterials[material.id] || 0
    }))
    const recipes = ALL_CRAFTING_RECIPES.filter((recipe) => recipe.bossId === boss.id).map(
      (recipe): BossDropJournalRecipeProgress => {
        const result = getShopItemById(recipe.itemId)
        if (!result) {
          throw new Error(`Boss journal recipe ${recipe.id} has missing result item ${recipe.itemId}.`)
        }

        const materialRequirements = recipe.materials.map(({ materialId, quantity }) => {
          const material = boss.materials.find((entry) => entry.id === materialId)
          if (!material) {
            throw new Error(`Boss journal recipe ${recipe.id} references unknown material ${materialId}.`)
          }
          return {
            materialId,
            name: material.name,
            quantity,
            owned: state.bossMaterials[materialId] || 0
          }
        })
        const gearRequirements = (recipe.gearIngredients || []).map(({ itemId, quantity }) => {
          const item = getShopItemById(itemId)
          if (!item) {
            throw new Error(`Boss journal recipe ${recipe.id} has missing gear ingredient ${itemId}.`)
          }
          return {
            itemId,
            name: item.name,
            quantity,
            owned: getTotalStackCount(state, itemId)
          }
        })

        return {
          id: recipe.id,
          itemId: result.id,
          itemName: result.name,
          accentColor: result.accentColor,
          ownedResultCount: getTotalStackCount(state, result.id),
          materialRequirements,
          gearRequirements,
          canCraft:
            materialRequirements.every((entry) => entry.owned >= entry.quantity) &&
            gearRequirements.every((entry) => entry.owned >= entry.quantity)
        }
      }
    )

    return {
      id: boss.id,
      name: boss.name,
      materials,
      collectedCount: materials.filter((material) => material.owned > 0).length,
      recipes
    }
  })
}

export function getHighestOwnedStar(state: ShopAccountState, itemId: string): number | null {
  const arr = state.gearStacks?.[itemId]
  if (!arr) return null
  for (let s = MAX_GEAR_STARS; s >= 0; s--) {
    if ((arr[s] ?? 0) > 0) return s
  }
  return null
}

export function getInventoryStacks(state: ShopAccountState): GearStackEntry[] {
  const entries: GearStackEntry[] = []
  const equippedAccessorySet = new Set(state.equippedAccessoryIds)

  for (const [itemId, arr] of Object.entries(state.gearStacks || {})) {
    const item = getShopItemById(itemId)
    if (!item) continue
    for (let s = MAX_GEAR_STARS; s >= 0; s--) {
      const count = arr[s] ?? 0
      if (count > 0) {
        entries.push({ itemId, stars: s, count, item })
      }
    }
  }

  entries.sort((a, b) => {
    const aEquipped =
      (state.equippedWeaponId === a.itemId && state.equippedWeaponStars === a.stars) ||
      (state.equippedRelicId === a.itemId && state.equippedRelicStars === a.stars) ||
      (equippedAccessorySet.has(a.itemId) && (state.equippedAccessoryStars[a.itemId] ?? 0) === a.stars)
    const bEquipped =
      (state.equippedWeaponId === b.itemId && state.equippedWeaponStars === b.stars) ||
      (state.equippedRelicId === b.itemId && state.equippedRelicStars === b.stars) ||
      (equippedAccessorySet.has(b.itemId) && (state.equippedAccessoryStars[b.itemId] ?? 0) === b.stars)
    if (aEquipped !== bEquipped) return aEquipped ? -1 : 1
    if (b.stars !== a.stars) return b.stars - a.stars
    const rarityDiff = RARITY_META[b.item.rarity].order - RARITY_META[a.item.rarity].order
    if (rarityDiff !== 0) return rarityDiff
    return a.item.name.localeCompare(b.item.name)
  })

  return entries
}

export type ArmorySortOption =
  | 'equipped'
  | 'rarity_desc'
  | 'rarity_asc'
  | 'stars_desc'
  | 'count_desc'
  | 'name_asc'
  | 'power_desc'

export function sortGearStacks(
  entries: ReadonlyArray<GearStackEntry>,
  sortBy: ArmorySortOption,
  state?: Pick<
    ShopAccountState,
    | 'equippedWeaponId'
    | 'equippedWeaponStars'
    | 'equippedAccessoryIds'
    | 'equippedAccessoryStars'
    | 'equippedRelicId'
    | 'equippedRelicStars'
  >
): GearStackEntry[] {
  const list = [...entries]
  const equippedAccSet = new Set(state?.equippedAccessoryIds || [])

  const isEquippedEntry = (e: GearStackEntry): boolean =>
    Boolean(
      (state?.equippedWeaponId === e.itemId && state?.equippedWeaponStars === e.stars) ||
        (state?.equippedRelicId === e.itemId && state?.equippedRelicStars === e.stars) ||
        (equippedAccSet.has(e.itemId) && (state?.equippedAccessoryStars?.[e.itemId] ?? 0) === e.stars)
    )

  const getPowerScore = (e: GearStackEntry): number => {
    if (e.item.kind === 'weapon') {
      const scaled = getStarScaledWeaponStats(e.item, e.stars)
      return scaled.cooldown_s > 0 ? scaled.damage / scaled.cooldown_s : scaled.damage
    }
    return getItemSalvageValue(e.item, e.stars)
  }

  list.sort((a, b) => {
    if (sortBy === 'equipped') {
      const aEq = isEquippedEntry(a)
      const bEq = isEquippedEntry(b)
      if (aEq !== bEq) return aEq ? -1 : 1
      if (b.stars !== a.stars) return b.stars - a.stars
      const rarityDiff = RARITY_META[b.item.rarity].order - RARITY_META[a.item.rarity].order
      if (rarityDiff !== 0) return rarityDiff
      return a.item.name.localeCompare(b.item.name)
    }

    if (sortBy === 'rarity_desc') {
      const rarityDiff = RARITY_META[b.item.rarity].order - RARITY_META[a.item.rarity].order
      if (rarityDiff !== 0) return rarityDiff
      if (b.stars !== a.stars) return b.stars - a.stars
      return a.item.name.localeCompare(b.item.name)
    }

    if (sortBy === 'rarity_asc') {
      const rarityDiff = RARITY_META[a.item.rarity].order - RARITY_META[b.item.rarity].order
      if (rarityDiff !== 0) return rarityDiff
      if (b.stars !== a.stars) return b.stars - a.stars
      return a.item.name.localeCompare(b.item.name)
    }

    if (sortBy === 'stars_desc') {
      if (b.stars !== a.stars) return b.stars - a.stars
      const rarityDiff = RARITY_META[b.item.rarity].order - RARITY_META[a.item.rarity].order
      if (rarityDiff !== 0) return rarityDiff
      return a.item.name.localeCompare(b.item.name)
    }

    if (sortBy === 'count_desc') {
      if (b.count !== a.count) return b.count - a.count
      const rarityDiff = RARITY_META[b.item.rarity].order - RARITY_META[a.item.rarity].order
      if (rarityDiff !== 0) return rarityDiff
      return a.item.name.localeCompare(b.item.name)
    }

    if (sortBy === 'power_desc') {
      const diff = getPowerScore(b) - getPowerScore(a)
      if (Math.abs(diff) > 0.001) return diff
      return a.item.name.localeCompare(b.item.name)
    }

    // 'name_asc'
    const nameDiff = a.item.name.localeCompare(b.item.name)
    if (nameDiff !== 0) return nameDiff
    return b.stars - a.stars
  })

  return list
}

function addItemStackToRecord(
  gearStacks: Record<string, number[]>,
  itemId: string,
  stars: number = 0,
  amount: number = 1
): Record<string, number[]> {
  const s = clampGearStars(stars)
  const prevArr = normalizeStarArray(gearStacks[itemId])
  const nextArr = [...prevArr]
  nextArr[s] = Math.max(0, nextArr[s] + amount)
  return {
    ...gearStacks,
    [itemId]: nextArr
  }
}

function consumeItemStackFromRecord(
  gearStacks: Record<string, number[]>,
  itemId: string,
  amount: number
): Record<string, number[]> {
  const nextStacks = normalizeStarArray(gearStacks[itemId])
  let remaining = Math.max(0, Math.floor(amount))

  for (let stars = 0; stars <= MAX_GEAR_STARS && remaining > 0; stars++) {
    const available = nextStacks[stars] || 0
    const consumed = Math.min(available, remaining)
    nextStacks[stars] = available - consumed
    remaining -= consumed
  }

  const next = { ...gearStacks }
  if (nextStacks.some((count) => count > 0)) next[itemId] = nextStacks
  else delete next[itemId]
  return next
}

function normalizeAccountState(raw: ShopAccountState, effectiveUserId: string): ShopAccountState {
  const normalizedStacks: Record<string, number[]> = {}
  if (raw.gearStacks && typeof raw.gearStacks === 'object') {
    for (const [id, arr] of Object.entries(raw.gearStacks)) {
      const norm = normalizeStarArray(arr)
      if (norm.some((n) => n > 0)) {
        normalizedStacks[id] = norm
      }
    }
  }

  // Migrate legacy ownedIds without gearStacks into 0-star stacks
  if (Array.isArray(raw.ownedIds)) {
    for (const id of raw.ownedIds) {
      if (!normalizedStacks[id]) {
        normalizedStacks[id] = [1, 0, 0, 0, 0, 0]
      }
    }
  }

  const ownedIds = deriveOwnedIdsFromStacks(normalizedStacks)
  const ownedSet = new Set(ownedIds)

  let equippedWeaponId = raw.equippedWeaponId && ownedSet.has(raw.equippedWeaponId) ? raw.equippedWeaponId : null
  let equippedWeaponStars = clampGearStars(raw.equippedWeaponStars)
  if (equippedWeaponId) {
    const arr = normalizedStacks[equippedWeaponId]
    if (!arr || (arr[equippedWeaponStars] ?? 0) <= 0) {
      let best = 0
      for (let s = MAX_GEAR_STARS; s >= 0; s--) {
        if ((arr?.[s] ?? 0) > 0) {
          best = s
          break
        }
      }
      equippedWeaponStars = best
    }
  } else {
    equippedWeaponStars = 0
  }

  const equippedAccessoryIds = Array.isArray(raw.equippedAccessoryIds)
    ? raw.equippedAccessoryIds.filter((id) => ownedSet.has(id)).slice(0, MAX_EQUIPPED_ACCESSORIES)
    : []
  const equippedAccessoryStars: Record<string, number> = {}
  for (const id of equippedAccessoryIds) {
    const arr = normalizedStacks[id]
    const requested = clampGearStars(raw.equippedAccessoryStars?.[id])
    if (arr && (arr[requested] ?? 0) > 0) {
      equippedAccessoryStars[id] = requested
    } else {
      let best = 0
      for (let s = MAX_GEAR_STARS; s >= 0; s--) {
        if ((arr?.[s] ?? 0) > 0) {
          best = s
          break
        }
      }
      equippedAccessoryStars[id] = best
    }
  }

  const bossMaterials: Record<string, number> = {}
  if (raw.bossMaterials && typeof raw.bossMaterials === 'object') {
    for (const [materialId, value] of Object.entries(raw.bossMaterials)) {
      const count = Number(value)
      if (Number.isFinite(count) && count > 0) {
        bossMaterials[materialId] = Math.floor(count)
      }
    }
  }

  const itemOverclock: Record<string, number> = {}
  if (raw.itemOverclock && typeof raw.itemOverclock === 'object') {
    for (const [itemId, value] of Object.entries(raw.itemOverclock)) {
      const lv = clampOverclockLevel(Number(value))
      if (lv > 0) itemOverclock[itemId] = lv
    }
  }

  const itemEnchants: Record<string, GearEnchantId> = {}
  if (raw.itemEnchants && typeof raw.itemEnchants === 'object') {
    for (const [itemId, enchantId] of Object.entries(raw.itemEnchants)) {
      if (typeof enchantId === 'string' && ENCHANT_BY_ID.has(enchantId)) {
        itemEnchants[itemId] = enchantId as GearEnchantId
      }
    }
  }

  let equippedRelicId = raw.equippedRelicId && ownedSet.has(raw.equippedRelicId) ? raw.equippedRelicId : null
  let equippedRelicStars = clampGearStars(raw.equippedRelicStars)
  if (equippedRelicId) {
    const arr = normalizedStacks[equippedRelicId]
    if (!arr || (arr[equippedRelicStars] ?? 0) <= 0) {
      let best = 0
      for (let s = MAX_GEAR_STARS; s >= 0; s--) {
        if ((arr?.[s] ?? 0) > 0) {
          best = s
          break
        }
      }
      equippedRelicStars = best
    }
  } else {
    equippedRelicStars = 0
  }

  return {
    ...raw,
    userId: effectiveUserId,
    aetherShards: Math.max(0, Math.floor(Number(raw.aetherShards) || 0)),
    cratesOpened: raw.cratesOpened || 0,
    ownedIds,
    gearStacks: normalizedStacks,
    bossMaterials,
    itemOverclock,
    itemEnchants,
    equippedWeaponId,
    equippedWeaponStars,
    equippedAccessoryIds,
    equippedAccessoryStars,
    equippedRelicId,
    equippedRelicStars
  }
}

/**
 * Retrieve (or lazily seed from prior lifetime coins) the Shop wallet & Armory gear for an account.
 */
export function getShopAccountState(userId?: string | null): ShopAccountState {
  const effectiveUserId = userId || 'guest_user'
  const existing = readRawShopState(effectiveUserId)
  if (existing) {
    return normalizeAccountState(existing, effectiveUserId)
  }

  const telemetry = getLocalPlayerTelemetry(effectiveUserId)
  const initialCoins = Math.max(0, Math.floor(telemetry.total_coins_collected || 0))
  const seeded: ShopAccountState = {
    userId: effectiveUserId,
    balance: initialCoins,
    aetherShards: 0,
    totalEarned: initialCoins,
    totalSpent: 0,
    cratesOpened: 0,
    ownedIds: [],
    gearStacks: {},
    bossMaterials: {},
    itemOverclock: {},
    itemEnchants: {},
    equippedWeaponId: null,
    equippedWeaponStars: 0,
    equippedAccessoryIds: [],
    equippedAccessoryStars: {},
    equippedRelicId: null,
    equippedRelicStars: 0,
    malakorFirstKillClaimed: false,
    updatedAt: new Date().toISOString()
  }
  writeShopState(seeded)
  return seeded
}

export interface BossLootResult {
  success: boolean
  state: ShopAccountState
  materials?: string[]
  item?: ShopCatalogItem
  error?: string
}

/**
 * Grant the three materials tied to a defeated playable boss.
 */
export function awardBossDrops(
  userId: string | null | undefined,
  bossSetId: string
): BossLootResult {
  const current = getShopAccountState(userId)
  const bossSet = PLAYABLE_BOSS_DROP_SETS.find((boss) => boss.id === bossSetId)
  if (!bossSet) {
    return { success: false, state: current, error: 'Boss drop set not found.' }
  }

  const bossMaterials = { ...current.bossMaterials }
  for (const material of bossSet.materials) {
    bossMaterials[material.id] = (bossMaterials[material.id] || 0) + 1
  }
  const next: ShopAccountState = {
    ...current,
    bossMaterials,
    updatedAt: new Date().toISOString()
  }
  writeShopState(next)
  return { success: true, state: next, materials: bossSet.materials.map((material) => material.id) }
}

/**
 * Resolve the defeated enemy identity and grant its set, if it is a playable
 * boss or mini-boss. The developer-only secret boss intentionally has no set.
 */
export function awardBossDropsForEnemy(
  userId: string | null | undefined,
  enemyId: string,
  isFinalBoss = false
): BossLootResult {
  const bossSetId = getBossDropSetId(enemyId, isFinalBoss)
  if (!bossSetId) {
    return {
      success: false,
      state: getShopAccountState(userId),
      error: 'This enemy has no playable boss drop set.'
    }
  }
  return awardBossDrops(userId, bossSetId)
}

export const MALAKOR_FIRST_KILL_EXOTIC_ID = 'wpn_celestial_judgment'

export interface MalakorFirstKillResult {
  success: boolean
  state: ShopAccountState
  item?: ShopCatalogItem
  error?: string
}

/**
 * One-time Sovereign trophy for defeating Archon Malakor: a guaranteed Exotic weapon.
 */
export function awardMalakorFirstKillBonus(
  userId: string | null | undefined
): MalakorFirstKillResult {
  const current = getShopAccountState(userId)
  if (current.malakorFirstKillClaimed) {
    return { success: false, state: current, error: 'Sovereign trophy already claimed.' }
  }
  const item = getShopItemById(MALAKOR_FIRST_KILL_EXOTIC_ID)
  if (!item) {
    return { success: false, state: current, error: 'Sovereign trophy item is unavailable.' }
  }
  const gearStacks = addItemStackToRecord(current.gearStacks, item.id, 0, 1)
  const next = normalizeAccountState(
    {
      ...current,
      malakorFirstKillClaimed: true,
      gearStacks,
      ownedIds: deriveOwnedIdsFromStacks(gearStacks),
      updatedAt: new Date().toISOString()
    },
    current.userId
  )
  writeShopState(next)
  return { success: true, state: next, item }
}

/**
 * Atomically consume a recipe's boss materials and gear ingredients, then add its result.
 */
export const FUSION_SHARD_COST_PER_MATERIAL = 75

export function getFusionShardAssistCost(
  recipe: BossCraftingRecipe,
  state: Pick<ShopAccountState, 'bossMaterials'>
): number {
  const missingUnits = recipe.materials.reduce(
    (total, { materialId, quantity }) =>
      total + Math.max(0, quantity - (state.bossMaterials[materialId] || 0)),
    0
  )
  return missingUnits * FUSION_SHARD_COST_PER_MATERIAL
}

export function craftBossRecipe(
  userId: string | null | undefined,
  recipeId: string,
  options?: { shardAssist?: boolean }
): BossLootResult {
  const current = getShopAccountState(userId)
  const recipe = ALL_CRAFTING_RECIPES.find((entry) => entry.id === recipeId)
  if (!recipe) {
    return { success: false, state: current, error: 'Crafting recipe not found.' }
  }
  const item = getShopItemById(recipe.itemId)
  if (!item || !CRAFTED_GEAR_BY_ID.has(item.id)) {
    return { success: false, state: current, error: 'Crafting result is unavailable.' }
  }

  const shardAssist = options?.shardAssist === true && GEAR_FUSION_RECIPES.includes(recipe)
  const missingMaterials = recipe.materials.filter(
    ({ materialId, quantity }) => (current.bossMaterials[materialId] || 0) < quantity
  )
  if (missingMaterials.length > 0 && !shardAssist) {
    const materialName =
      PLAYABLE_BOSS_DROP_SETS.flatMap((boss) => boss.materials).find(
        (material) => material.id === missingMaterials[0].materialId
      )?.name || 'required material'
    return {
      success: false,
      state: current,
      item,
      error: `Not enough ${materialName}.`
    }
  }

  const shardCost = shardAssist ? getFusionShardAssistCost(recipe, current) : 0
  if (shardAssist && missingMaterials.length > 0 && (current.aetherShards || 0) < shardCost) {
    return {
      success: false,
      state: current,
      item,
      error: `Need ${shardCost} Aether Shards to substitute the missing boss materials. Salvage spare gear for shards!`
    }
  }

  const missingGear = recipe.gearIngredients?.find(
    ({ itemId, quantity }) => getTotalStackCount(current, itemId) < quantity
  )
  if (missingGear) {
    const gearName = getShopItemById(missingGear.itemId)?.name || 'required gear'
    return {
      success: false,
      state: current,
      item,
      error: `Not enough ${gearName}.`
    }
  }

  const bossMaterials = { ...current.bossMaterials }
  for (const { materialId, quantity } of recipe.materials) {
    const remaining = bossMaterials[materialId] - quantity
    if (remaining > 0) bossMaterials[materialId] = remaining
    else delete bossMaterials[materialId]
  }
  let gearStacks = { ...current.gearStacks }
  for (const ingredient of recipe.gearIngredients || []) {
    gearStacks = consumeItemStackFromRecord(
      gearStacks,
      ingredient.itemId,
      ingredient.quantity
    )
  }
  gearStacks = addItemStackToRecord(gearStacks, item.id, 0, 1)
  const next = normalizeAccountState(
    {
      ...current,
      aetherShards: Math.max(0, (current.aetherShards || 0) - shardCost),
      bossMaterials,
      gearStacks,
      ownedIds: deriveOwnedIdsFromStacks(gearStacks),
      updatedAt: new Date().toISOString()
    },
    current.userId
  )
  writeShopState(next)
  return { success: true, state: next, materials: recipe.materials.map((entry) => entry.materialId), item }
}

/**
 * Credit battle coins earned in combat directly to the operative's Shop balance.
 */
export function creditShopCoins(userId: string | null | undefined, amount: number): ShopAccountState {
  const safeAmount = Math.max(0, Math.floor(amount))
  const current = getShopAccountState(userId)
  if (safeAmount <= 0) return current

  const next: ShopAccountState = {
    ...current,
    balance: current.balance + safeAmount,
    totalEarned: current.totalEarned + safeAmount,
    updatedAt: new Date().toISOString()
  }
  writeShopState(next)
  void adjustRemoteBattleCoins(userId, safeAmount)
  return next
}

/**
 * Atomically deduct Battle Coins from an operative's wallet if balance is sufficient.
 */
export function spendShopCoins(
  userId: string | null | undefined,
  amount: number
): {
  success: boolean
  state: ShopAccountState
  spent: number
  error?: string
} {
  const safeAmount = Math.max(0, Math.floor(amount))
  const current = getShopAccountState(userId)
  if (safeAmount <= 0) {
    return { success: true, state: current, spent: 0 }
  }
  if (current.balance < safeAmount) {
    const needed = safeAmount - current.balance
    return {
      success: false,
      state: current,
      spent: 0,
      error: `Need ${needed.toLocaleString()} more Battle Coins.`
    }
  }

  const next: ShopAccountState = {
    ...current,
    balance: current.balance - safeAmount,
    totalSpent: current.totalSpent + safeAmount,
    updatedAt: new Date().toISOString()
  }
  writeShopState(next)
  void adjustRemoteBattleCoins(userId, -safeAmount)
  return {
    success: true,
    state: next,
    spent: safeAmount
  }
}

/**
 * Refund Battle Coins back to an operative's wallet (e.g. resetting the Upgrade Tree).
 */
export function refundShopCoins(
  userId: string | null | undefined,
  amount: number
): ShopAccountState {
  const safeAmount = Math.max(0, Math.floor(amount))
  const current = getShopAccountState(userId)
  if (safeAmount <= 0) return current

  const next: ShopAccountState = {
    ...current,
    balance: current.balance + safeAmount,
    totalSpent: Math.max(0, current.totalSpent - safeAmount),
    updatedAt: new Date().toISOString()
  }
  writeShopState(next)
  void adjustRemoteBattleCoins(userId, safeAmount)
  return next
}

/**
 * Atomically deduct one or more boss materials if the operative holds sufficient stock.
 */
export function spendBossMaterials(
  userId: string | null | undefined,
  requirements: ReadonlyArray<{ materialId: string; quantity: number }>
): {
  success: boolean
  state: ShopAccountState
  error?: string
} {
  const current = getShopAccountState(userId)
  if (!requirements.length) {
    return { success: true, state: current }
  }

  for (const req of requirements) {
    const qty = Math.max(0, Math.floor(req.quantity))
    if (qty <= 0) continue
    if ((current.bossMaterials[req.materialId] || 0) < qty) {
      const materialName =
        PLAYABLE_BOSS_DROP_SETS.flatMap((boss) => boss.materials).find(
          (mat) => mat.id === req.materialId
        )?.name || req.materialId
      return {
        success: false,
        state: current,
        error: `Need ${qty}× ${materialName}.`
      }
    }
  }

  const nextMaterials = { ...current.bossMaterials }
  for (const req of requirements) {
    const qty = Math.max(0, Math.floor(req.quantity))
    if (qty <= 0) continue
    const remaining = (nextMaterials[req.materialId] || 0) - qty
    if (remaining > 0) nextMaterials[req.materialId] = remaining
    else delete nextMaterials[req.materialId]
  }

  const next: ShopAccountState = {
    ...current,
    bossMaterials: nextMaterials,
    updatedAt: new Date().toISOString()
  }
  writeShopState(next)
  return { success: true, state: next }
}

/**
 * Credit boss crafting materials to an operative's inventory (used for tree refunds & bonus drops).
 */
export function creditBossMaterials(
  userId: string | null | undefined,
  materials: Record<string, number>
): ShopAccountState {
  const current = getShopAccountState(userId)
  const nextMaterials = { ...current.bossMaterials }
  let changed = false

  for (const [materialId, amount] of Object.entries(materials)) {
    const safeAmount = Math.max(0, Math.floor(amount))
    if (safeAmount <= 0) continue
    nextMaterials[materialId] = (nextMaterials[materialId] || 0) + safeAmount
    changed = true
  }

  if (!changed) return current

  const next: ShopAccountState = {
    ...current,
    bossMaterials: nextMaterials,
    updatedAt: new Date().toISOString()
  }
  writeShopState(next)
  return next
}

export interface ShopActionResult {
  success: boolean
  state: ShopAccountState
  error?: string
  item?: ShopCatalogItem
  stars?: number
  newCount?: number
  refundCoins?: number
  refundShards?: number
  overclockLevel?: number
  enchant?: GearEnchantSpec
  pricePaid?: number
  discountPercent?: number
}

export interface CrateOpenResult {
  success: boolean
  state: ShopAccountState
  crate?: SupplyCrateTier
  item?: ShopCatalogItem
  rarity?: GearRarity
  stars?: number
  newCount?: number
  totalOwnedCount?: number
  isNewUnlock?: boolean
  isBadGear?: boolean
  isDuplicate?: boolean
  refundCoins?: number
  error?: string
}

export interface GearFusionResult {
  success: boolean
  state: ShopAccountState
  item?: ShopCatalogItem
  fromStars?: number
  toStars?: number
  remainingSourceCount?: number
  targetCount?: number
  error?: string
}

export interface BatchFusionStepSummary {
  item: ShopCatalogItem
  fusionsPerformed: number
  highestStarReached: number
}

export interface BatchFusionEvent {
  item: ShopCatalogItem
  fromStars: number
  toStars: number
}

export interface BatchGearFusionResult {
  success: boolean
  state: ShopAccountState
  totalFusions: number
  itemsUpgraded: BatchFusionStepSummary[]
  fusionSteps: BatchFusionEvent[]
  error?: string
}

export const SHOP_ROTATION_INTERVAL_MS = 10 * 60 * 1000 // 10 minutes
export const SHOP_ROTATION_WEAPON_SLOTS = 3
export const SHOP_ROTATION_ACCESSORY_SLOTS = 3
const ROTATION_DISCOUNT_CHOICES = [15, 20, 25, 30, 35] as const
const EXOTIC_MARKUP_CHOICES = [120, 150, 180, 220] as const

export interface ShopRotationEntry {
  slotIndex: number
  item: ShopCatalogItem
  originalPrice: number
  salePrice: number
  discountPercent: number
  markupPercent: number
}

export interface ShopRotationSnapshot {
  windowIndex: number
  startsAtMs: number
  endsAtMs: number
  remainingMs: number
  entries: ShopRotationEntry[]
  relicEntry: ShopRotationEntry | null
}

function createRotationPrng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function getRotationWeightForRarity(rarity: GearRarity): number {
  switch (rarity) {
    case 'common':
      return 4
    case 'uncommon':
      return 7
    case 'rare':
      return 8
    case 'epic':
      return 5
    case 'legendary':
      return 2.5
    case 'mythic':
      return 0.75
    case 'celestial':
      return 0.05
    default:
      return 0
  }
}

function pickWeightedUniqueRotationItems<T extends ShopCatalogItem>(
  pool: ReadonlyArray<T>,
  count: number,
  rng: () => number
): T[] {
  const candidates = pool.filter((item) => !isBadGearRarity(item.rarity))
  const chosen: T[] = []
  const remaining = [...candidates]

  while (chosen.length < count && remaining.length > 0) {
    const totalWeight = remaining.reduce(
      (sum, item) => sum + Math.max(0.01, getRotationWeightForRarity(item.rarity)),
      0
    )
    let cursor = rng() * totalWeight
    let pickedIdx = remaining.length - 1
    for (let i = 0; i < remaining.length; i++) {
      cursor -= Math.max(0.01, getRotationWeightForRarity(remaining[i].rarity))
      if (cursor <= 0) {
        pickedIdx = i
        break
      }
    }
    chosen.push(remaining[pickedIdx])
    remaining.splice(pickedIdx, 1)
  }

  return chosen
}

export function getShopRotation(nowMs: number = Date.now()): ShopRotationSnapshot {
  const safeNow = Number.isFinite(nowMs) ? Math.max(0, nowMs) : Date.now()
  const windowIndex = Math.floor(safeNow / SHOP_ROTATION_INTERVAL_MS)
  const startsAtMs = windowIndex * SHOP_ROTATION_INTERVAL_MS
  const endsAtMs = startsAtMs + SHOP_ROTATION_INTERVAL_MS
  const remainingMs = Math.max(0, endsAtMs - safeNow)

  const rng = createRotationPrng(windowIndex * 2654435761 + 1013904223)
  const weapons = pickWeightedUniqueRotationItems(
    SHOP_WEAPONS,
    SHOP_ROTATION_WEAPON_SLOTS,
    rng
  )
  const accessories = pickWeightedUniqueRotationItems(
    SHOP_ACCESSORIES,
    SHOP_ROTATION_ACCESSORY_SLOTS,
    rng
  )

  const combined: ShopCatalogItem[] = []
  const maxLen = Math.max(weapons.length, accessories.length)
  for (let i = 0; i < maxLen; i++) {
    if (weapons[i]) combined.push(weapons[i])
    if (accessories[i]) combined.push(accessories[i])
  }

  const buildEntry = (item: ShopCatalogItem, slotIndex: number): ShopRotationEntry => {
    if (item.rarity === 'celestial') {
      const markupIndex = Math.floor(rng() * EXOTIC_MARKUP_CHOICES.length)
      const markupPercent = EXOTIC_MARKUP_CHOICES[markupIndex] ?? 150
      const salePrice = Math.max(25, Math.round((item.price * (1 + markupPercent / 100)) / 5) * 5)
      return {
        slotIndex,
        item,
        originalPrice: Math.max(25, item.price),
        salePrice,
        discountPercent: 0,
        markupPercent
      }
    }
    const discountIndex = Math.floor(rng() * ROTATION_DISCOUNT_CHOICES.length)
    const discountPercent = ROTATION_DISCOUNT_CHOICES[discountIndex] ?? 20
    const originalPrice = Math.max(25, item.price)
    const rawSale = originalPrice * (1 - discountPercent / 100)
    const salePrice = Math.max(25, Math.round(rawSale / 5) * 5)
    return {
      slotIndex,
      item,
      originalPrice,
      salePrice,
      discountPercent,
      markupPercent: 0
    }
  }

  const entries: ShopRotationEntry[] = combined.map((item, idx) => buildEntry(item, idx))
  const pickedRelic = pickWeightedUniqueRotationItems(SHOP_RELICS, 1, rng)[0]
  const relicEntry = pickedRelic ? buildEntry(pickedRelic, entries.length) : null

  return {
    windowIndex,
    startsAtMs,
    endsAtMs,
    remainingMs,
    entries,
    relicEntry
  }
}

export function getShopRotationEntry(
  itemId: string,
  nowMs: number = Date.now()
): ShopRotationEntry | undefined {
  const snapshot = getShopRotation(nowMs)
  if (snapshot.relicEntry?.item.id === itemId) return snapshot.relicEntry
  return snapshot.entries.find((entry) => entry.item.id === itemId)
}

export function formatRotationCountdown(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

/**
 * Purchase an item currently featured in the active 10-minute Rotating Shop (Weapons & Accessories).
 * Adds +1 stack at 0★ using Battle Coins at its active discounted sale price.
 */
export function purchaseShopItem(
  userId: string | null | undefined,
  itemId: string,
  nowMs: number = Date.now()
): ShopActionResult {
  const current = getShopAccountState(userId)
  const item = getShopItemById(itemId)
  if (!item) {
    return { success: false, state: current, error: 'Shop item not found.' }
  }

  const rotationEntry = getShopRotationEntry(itemId, nowMs)
  if (!rotationEntry) {
    return {
      success: false,
      state: current,
      error: `${item.name} is not currently on sale in the 10-minute Shop Rotation. Wait for the next rotation or open Supply Crates.`,
      item
    }
  }

  const price = rotationEntry.salePrice
  if (current.balance < price) {
    const needed = price - current.balance
    return {
      success: false,
      state: current,
      error: `Need ${needed.toLocaleString()} more Battle Coins to buy ${item.name} on sale.`,
      item
    }
  }

  const nextStacks = addItemStackToRecord(current.gearStacks, item.id, 0, 1)
  const next: ShopAccountState = normalizeAccountState(
    {
      ...current,
      balance: current.balance - price,
      totalSpent: current.totalSpent + price,
      gearStacks: nextStacks,
      ownedIds: deriveOwnedIdsFromStacks(nextStacks),
      updatedAt: new Date().toISOString()
    },
    current.userId
  )
  writeShopState(next)
  return {
    success: true,
    state: next,
    item,
    stars: 0,
    newCount: getStackCount(next, item.id, 0),
    pricePaid: price,
    discountPercent: rotationEntry.discountPercent
  }
}

export function pickRarityFromCrate(
  crate: SupplyCrateTier,
  roll: number = Math.random()
): GearRarity {
  const entries = (Object.entries(crate.rarityWeights) as Array<[GearRarity, number]>).filter(
    ([, weight]) => typeof weight === 'number' && weight > 0
  )
  const totalWeight = entries.reduce((sum, [, weight]) => sum + weight, 0)
  if (entries.length === 0 || totalWeight <= 0) return 'common'

  let cursor = Math.max(0, Math.min(0.999999, roll)) * totalWeight
  for (const [rarity, weight] of entries) {
    cursor -= weight
    if (cursor <= 0) return rarity
  }
  return entries[entries.length - 1][0]
}

/**
 * Open a Supply Crate for a random chance at Scrap/Faulty gear vs Rare/Epic/Legendary gear.
 * All dropped items start at 0★ and stack in the Armory Inventory for Fusion!
 */
export function openSupplyCrate(
  userId: string | null | undefined,
  crateId: string,
  rng: () => number = Math.random
): CrateOpenResult {
  const current = getShopAccountState(userId)
  const crate = getSupplyCrateById(crateId)
  if (!crate) {
    return { success: false, state: current, error: 'Supply crate not found.' }
  }
  if (current.balance < crate.price) {
    const needed = crate.price - current.balance
    return {
      success: false,
      state: current,
      crate,
      error: `Need ${needed} more Battle Coins to open ${crate.name}.`
    }
  }

  const rolledRarity = pickRarityFromCrate(crate, rng())
  const matchingPool = SHOP_CATALOG.filter((item) => item.rarity === rolledRarity)
  const pool = matchingPool.length > 0 ? matchingPool : SHOP_CATALOG
  const pickIndex = Math.min(pool.length - 1, Math.floor(Math.max(0, Math.min(0.999999, rng())) * pool.length))
  const droppedItem = pool[pickIndex]

  const hadBefore = getTotalStackCount(current, droppedItem.id) > 0
  const nextStacks = addItemStackToRecord(current.gearStacks, droppedItem.id, 0, 1)

  const next: ShopAccountState = normalizeAccountState(
    {
      ...current,
      balance: current.balance - crate.price,
      totalSpent: current.totalSpent + crate.price,
      cratesOpened: (current.cratesOpened || 0) + 1,
      gearStacks: nextStacks,
      ownedIds: deriveOwnedIdsFromStacks(nextStacks),
      updatedAt: new Date().toISOString()
    },
    current.userId
  )
  writeShopState(next)

  return {
    success: true,
    state: next,
    crate,
    item: droppedItem,
    rarity: droppedItem.rarity,
    stars: 0,
    newCount: getStackCount(next, droppedItem.id, 0),
    totalOwnedCount: getTotalStackCount(next, droppedItem.id),
    isNewUnlock: !hadBefore,
    isBadGear: isBadGearRarity(droppedItem.rarity),
    isDuplicate: hadBefore,
    refundCoins: 0
  }
}

export interface CrateDropEntry {
  item: ShopCatalogItem
  rarity: GearRarity
  stars: number
  isNewUnlock: boolean
  isBadGear: boolean
  isDuplicate: boolean
  newCount: number
  totalOwnedCount: number
}

export interface BatchCrateOpenResult {
  success: boolean
  state: ShopAccountState
  crate?: SupplyCrateTier
  countRequested: number
  drops: CrateDropEntry[]
  highestRarity?: GearRarity
  hasCelestial: boolean
  hasMythic: boolean
  hasLegendary: boolean
  totalCost: number
  error?: string
}

/**
 * Open multiple Supply Crates (e.g., 10 at once) in a single atomic transaction.
 */
export function openMultipleSupplyCrates(
  userId: string | null | undefined,
  crateId: string,
  count: number = 10,
  rng: () => number = Math.random
): BatchCrateOpenResult {
  const safeCount = Math.max(1, Math.min(10, Math.floor(count)))
  const current = getShopAccountState(userId)
  const crate = getSupplyCrateById(crateId)
  if (!crate) {
    return {
      success: false,
      state: current,
      countRequested: safeCount,
      drops: [],
      hasCelestial: false,
      hasMythic: false,
      hasLegendary: false,
      totalCost: 0,
      error: 'Supply crate not found.'
    }
  }

  const totalCost = crate.price * safeCount
  if (current.balance < totalCost) {
    const needed = totalCost - current.balance
    return {
      success: false,
      state: current,
      crate,
      countRequested: safeCount,
      drops: [],
      hasCelestial: false,
      hasMythic: false,
      hasLegendary: false,
      totalCost,
      error: `Need ${needed.toLocaleString()} more Battle Coins to open ${safeCount}× ${crate.name}.`
    }
  }

  let runningStacks = { ...current.gearStacks }
  const rawDrops: Array<{
    item: ShopCatalogItem
    rarity: GearRarity
    isNewUnlock: boolean
    isBadGear: boolean
    isDuplicate: boolean
  }> = []

  let highestRarity: GearRarity = 'scrap'
  let highestOrder = -1

  for (let i = 0; i < safeCount; i++) {
    const rolledRarity = pickRarityFromCrate(crate, rng())
    const matchingPool = SHOP_CATALOG.filter((item) => item.rarity === rolledRarity)
    const pool = matchingPool.length > 0 ? matchingPool : SHOP_CATALOG
    const pickIndex = Math.min(
      pool.length - 1,
      Math.floor(Math.max(0, Math.min(0.999999, rng())) * pool.length)
    )
    const droppedItem = pool[pickIndex]

    const prevCountForItem = (runningStacks[droppedItem.id] || []).reduce(
      (sum, n) => sum + (n > 0 ? n : 0),
      0
    )
    const hadBefore = prevCountForItem > 0
    runningStacks = addItemStackToRecord(runningStacks, droppedItem.id, 0, 1)

    if (RARITY_META[droppedItem.rarity].order > highestOrder) {
      highestOrder = RARITY_META[droppedItem.rarity].order
      highestRarity = droppedItem.rarity
    }

    rawDrops.push({
      item: droppedItem,
      rarity: droppedItem.rarity,
      isNewUnlock: !hadBefore,
      isBadGear: isBadGearRarity(droppedItem.rarity),
      isDuplicate: hadBefore
    })
  }

  const next: ShopAccountState = normalizeAccountState(
    {
      ...current,
      balance: current.balance - totalCost,
      totalSpent: current.totalSpent + totalCost,
      cratesOpened: (current.cratesOpened || 0) + safeCount,
      gearStacks: runningStacks,
      ownedIds: deriveOwnedIdsFromStacks(runningStacks),
      updatedAt: new Date().toISOString()
    },
    current.userId
  )
  writeShopState(next)

  const drops: CrateDropEntry[] = rawDrops.map((entry) => ({
    ...entry,
    stars: 0,
    newCount: getStackCount(next, entry.item.id, 0),
    totalOwnedCount: getTotalStackCount(next, entry.item.id)
  }))

  return {
    success: true,
    state: next,
    crate,
    countRequested: safeCount,
    drops,
    highestRarity,
    hasCelestial: drops.some((d) => d.rarity === 'celestial'),
    hasMythic: drops.some((d) => d.rarity === 'mythic'),
    hasLegendary: drops.some((d) => d.rarity === 'legendary'),
    totalCost
  }
}

/**
 * Fuse 2 copies of the same gear at `sourceStars` (0..4) into 1 copy at `sourceStars + 1` (1..5).
 */
export function fuseGearStacks(
  userId: string | null | undefined,
  itemId: string,
  sourceStars: number
): GearFusionResult {
  const current = getShopAccountState(userId)
  const item = getShopItemById(itemId)
  if (!item) {
    return { success: false, state: current, error: 'Gear item not found.' }
  }

  const fromStars = clampGearStars(sourceStars)
  if (fromStars >= MAX_GEAR_STARS) {
    return {
      success: false,
      state: current,
      item,
      error: `${item.name} is already at maximum ${MAX_GEAR_STARS}★.`
    }
  }

  const available = getStackCount(current, item.id, fromStars)
  if (available < FUSION_COPIES_REQUIRED) {
    return {
      success: false,
      state: current,
      item,
      error: `Need ${FUSION_COPIES_REQUIRED} copies of ${item.name} (${fromStars}★) to fuse (have ${available}).`
    }
  }

  const toStars = fromStars + 1
  const prevArr = normalizeStarArray(current.gearStacks[item.id])
  const nextArr = [...prevArr]
  nextArr[fromStars] = prevArr[fromStars] - FUSION_COPIES_REQUIRED
  nextArr[toStars] = prevArr[toStars] + 1

  const nextStacks = {
    ...current.gearStacks,
    [item.id]: nextArr
  }

  let nextEquippedWeaponStars = current.equippedWeaponStars
  if (current.equippedWeaponId === item.id) {
    if (toStars > current.equippedWeaponStars || (nextArr[current.equippedWeaponStars] ?? 0) <= 0) {
      nextEquippedWeaponStars = toStars
    }
  }

  let nextEquippedRelicStars = current.equippedRelicStars
  if (current.equippedRelicId === item.id) {
    if (toStars > current.equippedRelicStars || (nextArr[current.equippedRelicStars] ?? 0) <= 0) {
      nextEquippedRelicStars = toStars
    }
  }

  const nextEquippedAccStars = { ...current.equippedAccessoryStars }
  if (current.equippedAccessoryIds.includes(item.id)) {
    const curAccStar = current.equippedAccessoryStars[item.id] ?? 0
    if (toStars > curAccStar || (nextArr[curAccStar] ?? 0) <= 0) {
      nextEquippedAccStars[item.id] = toStars
    }
  }

  const next: ShopAccountState = normalizeAccountState(
    {
      ...current,
      gearStacks: nextStacks,
      ownedIds: deriveOwnedIdsFromStacks(nextStacks),
      equippedWeaponStars: nextEquippedWeaponStars,
      equippedAccessoryStars: nextEquippedAccStars,
      equippedRelicStars: nextEquippedRelicStars,
      updatedAt: new Date().toISOString()
    },
    current.userId
  )
  writeShopState(next)

  return {
    success: true,
    state: next,
    item,
    fromStars,
    toStars,
    remainingSourceCount: nextArr[fromStars],
    targetCount: nextArr[toStars]
  }
}

/**
 * Count the total cascading fusions available across all owned stacks in an account.
 */
export function countPossibleFusions(state: ShopAccountState): number {
  let total = 0
  for (const [itemId, rawArr] of Object.entries(state.gearStacks)) {
    if (!getShopItemById(itemId)) continue
    const arr = normalizeStarArray(rawArr)
    for (let s = 0; s < MAX_GEAR_STARS; s++) {
      const fusions = Math.floor(arr[s] / FUSION_COPIES_REQUIRED)
      if (fusions > 0) {
        total += fusions
        arr[s] -= fusions * FUSION_COPIES_REQUIRED
        arr[s + 1] += fusions
      }
    }
  }
  return total
}

/**
 * Perform all available cascading fusions (0★ → 5★) across every fusable stack in one action.
 */
export function fuseAllGearStacks(
  userId: string | null | undefined
): BatchGearFusionResult {
  const current = getShopAccountState(userId)
  const nextStacks: Record<string, number[]> = {}
  for (const [id, arr] of Object.entries(current.gearStacks)) {
    nextStacks[id] = normalizeStarArray(arr)
  }

  let totalFusions = 0
  const itemsUpgraded: BatchFusionStepSummary[] = []
  const fusionSteps: BatchFusionEvent[] = []
  let nextEquippedWeaponStars = current.equippedWeaponStars
  let nextEquippedRelicStars = current.equippedRelicStars
  const nextEquippedAccStars = { ...current.equippedAccessoryStars }

  for (const itemId of Object.keys(nextStacks)) {
    const item = getShopItemById(itemId)
    if (!item) continue

    const arr = nextStacks[itemId]
    let itemFusions = 0
    let highestStarReached = 0

    for (let s = 0; s < MAX_GEAR_STARS; s++) {
      const countAtTier = arr[s] ?? 0
      const fusionsAtTier = Math.floor(countAtTier / FUSION_COPIES_REQUIRED)
      if (fusionsAtTier <= 0) continue

      arr[s] = countAtTier - fusionsAtTier * FUSION_COPIES_REQUIRED
      arr[s + 1] = (arr[s + 1] ?? 0) + fusionsAtTier
      itemFusions += fusionsAtTier
      highestStarReached = Math.max(highestStarReached, s + 1)
      for (let k = 0; k < fusionsAtTier; k++) {
        fusionSteps.push({
          item,
          fromStars: s,
          toStars: s + 1
        })
      }
    }

    if (itemFusions <= 0) continue

    totalFusions += itemFusions
    itemsUpgraded.push({
      item,
      fusionsPerformed: itemFusions,
      highestStarReached
    })

    if (current.equippedWeaponId === item.id) {
      if (
        highestStarReached > nextEquippedWeaponStars ||
        (arr[nextEquippedWeaponStars] ?? 0) <= 0
      ) {
        const bestOwned = arr.reduce((best, cnt, star) => (cnt > 0 ? star : best), 0)
        nextEquippedWeaponStars = Math.max(highestStarReached, bestOwned)
      }
    }

    if (current.equippedRelicId === item.id) {
      if (
        highestStarReached > nextEquippedRelicStars ||
        (arr[nextEquippedRelicStars] ?? 0) <= 0
      ) {
        const bestOwned = arr.reduce((best, cnt, star) => (cnt > 0 ? star : best), 0)
        nextEquippedRelicStars = Math.max(highestStarReached, bestOwned)
      }
    }

    if (current.equippedAccessoryIds.includes(item.id)) {
      const curAccStar = nextEquippedAccStars[item.id] ?? 0
      if (highestStarReached > curAccStar || (arr[curAccStar] ?? 0) <= 0) {
        const bestOwned = arr.reduce((best, cnt, star) => (cnt > 0 ? star : best), 0)
        nextEquippedAccStars[item.id] = Math.max(highestStarReached, bestOwned)
      }
    }
  }

  if (totalFusions === 0) {
    return {
      success: false,
      state: current,
      totalFusions: 0,
      itemsUpgraded: [],
      fusionSteps: [],
      error: `No stacks currently have ${FUSION_COPIES_REQUIRED}+ copies below ${MAX_GEAR_STARS}★ to fuse.`
    }
  }

  const next: ShopAccountState = normalizeAccountState(
    {
      ...current,
      gearStacks: nextStacks,
      ownedIds: deriveOwnedIdsFromStacks(nextStacks),
      equippedWeaponStars: nextEquippedWeaponStars,
      equippedAccessoryStars: nextEquippedAccStars,
      equippedRelicStars: nextEquippedRelicStars,
      updatedAt: new Date().toISOString()
    },
    current.userId
  )
  writeShopState(next)

  return {
    success: true,
    state: next,
    totalFusions,
    itemsUpgraded,
    fusionSteps
  }
}

/**
 * Salvage 1 copy of an owned item stack (defaults to lowest star stack if stars omitted) for Battle Coins & Aether Shards.
 */
export function salvageShopItem(
  userId: string | null | undefined,
  itemId: string,
  stars?: number
): ShopActionResult {
  const current = getShopAccountState(userId)
  const item = getShopItemById(itemId)
  if (!item) {
    return { success: false, state: current, error: 'Item not found.' }
  }

  const arr = normalizeStarArray(current.gearStacks[item.id])
  let targetStars = stars !== undefined ? clampGearStars(stars) : -1
  if (targetStars >= 0) {
    if ((arr[targetStars] ?? 0) <= 0) {
      return {
        success: false,
        state: current,
        error: `No ${targetStars}★ copies of ${item.name} left to salvage.`,
        item
      }
    }
  } else {
    for (let s = 0; s <= MAX_GEAR_STARS; s++) {
      if (arr[s] > 0) {
        targetStars = s
        break
      }
    }
    if (targetStars < 0) {
      return { success: false, state: current, error: `You do not own ${item.name}.`, item }
    }
  }

  const nextArr = [...arr]
  nextArr[targetStars] = Math.max(0, nextArr[targetStars] - 1)
  const nextStacks = { ...current.gearStacks }
  if (nextArr.some((n) => n > 0)) {
    nextStacks[item.id] = nextArr
  } else {
    delete nextStacks[item.id]
  }

  const refundCoins = getItemSalvageValue(item, targetStars)
  const refundShards = getItemAetherShardValue(item, targetStars)
  const next: ShopAccountState = normalizeAccountState(
    {
      ...current,
      balance: current.balance + refundCoins,
      aetherShards: (current.aetherShards || 0) + refundShards,
      gearStacks: nextStacks,
      ownedIds: deriveOwnedIdsFromStacks(nextStacks),
      updatedAt: new Date().toISOString()
    },
    current.userId
  )
  writeShopState(next)
  return {
    success: true,
    state: next,
    item,
    stars: targetStars,
    newCount: nextArr[targetStars] ?? 0,
    refundCoins,
    refundShards
  }
}

/**
 * Bulk-salvage all unequipped Scrap/Faulty stacks for Battle Coins & Aether Shards.
 */
export function salvageBadGearItems(userId: string | null | undefined): {
  success: boolean
  state: ShopAccountState
  salvagedCount: number
  refundCoins: number
  refundShards: number
  error?: string
} {
  const current = getShopAccountState(userId)
  const nextStacks: Record<string, number[]> = { ...current.gearStacks }
  let salvagedCount = 0
  let refundCoins = 0
  let refundShards = 0
  const accSet = new Set(current.equippedAccessoryIds)

  for (const [itemId, rawArr] of Object.entries(current.gearStacks)) {
    const item = getShopItemById(itemId)
    if (!item || !isBadGearRarity(item.rarity)) continue
    const arr = normalizeStarArray(rawArr)
    const remainingArr = [...arr]

    for (let s = 0; s <= MAX_GEAR_STARS; s++) {
      const count = arr[s] || 0
      if (count <= 0) continue
      const isEquippedStack =
        (current.equippedWeaponId === itemId && current.equippedWeaponStars === s) ||
        (current.equippedRelicId === itemId && current.equippedRelicStars === s) ||
        (accSet.has(itemId) && (current.equippedAccessoryStars?.[itemId] ?? 0) === s)
      const toSalvage = isEquippedStack ? Math.max(0, count - 1) : count
      if (toSalvage <= 0) continue
      salvagedCount += toSalvage
      refundCoins += getItemSalvageValue(item, s) * toSalvage
      refundShards += getItemAetherShardValue(item, s) * toSalvage
      remainingArr[s] = count - toSalvage
    }

    if (remainingArr.some((n) => n > 0)) {
      nextStacks[itemId] = remainingArr
    } else {
      delete nextStacks[itemId]
    }
  }

  if (salvagedCount === 0) {
    return {
      success: false,
      state: current,
      salvagedCount: 0,
      refundCoins: 0,
      refundShards: 0,
      error: 'No unequipped Scrap or Faulty gear copies available to salvage.'
    }
  }

  const next = normalizeAccountState(
    {
      ...current,
      balance: current.balance + refundCoins,
      aetherShards: (current.aetherShards || 0) + refundShards,
      gearStacks: nextStacks,
      ownedIds: deriveOwnedIdsFromStacks(nextStacks),
      updatedAt: new Date().toISOString()
    },
    current.userId
  )
  writeShopState(next)
  return {
    success: true,
    state: next,
    salvagedCount,
    refundCoins,
    refundShards
  }
}

/**
 * Spend Aether Shards + Battle Coins to Overclock (+1 to +5) an owned item.
 */
export function overclockShopItem(
  userId: string | null | undefined,
  itemId: string
): ShopActionResult {
  const current = getShopAccountState(userId)
  const item = getShopItemById(itemId)
  if (!item) {
    return { success: false, state: current, error: 'Item not found.' }
  }
  if (getTotalStackCount(current, itemId) <= 0) {
    return { success: false, state: current, item, error: `Unlock ${item.name} before overclocking.` }
  }

  const currentLevel = clampOverclockLevel(current.itemOverclock?.[itemId])
  const cost = getOverclockCost(item, currentLevel)
  if (!cost) {
    return {
      success: false,
      state: current,
      item,
      overclockLevel: currentLevel,
      error: `${item.name} is already at maximum Overclock +${MAX_OVERCLOCK_LEVEL}.`
    }
  }
  if ((current.aetherShards || 0) < cost.shards) {
    return {
      success: false,
      state: current,
      item,
      error: `Need ${cost.shards} Aether Shards (have ${current.aetherShards || 0}). Salvage spare gear for shards!`
    }
  }
  if (current.balance < cost.coins) {
    return {
      success: false,
      state: current,
      item,
      error: `Need ${cost.coins.toLocaleString()} Battle Coins to Overclock.`
    }
  }

  const nextLevel = currentLevel + 1
  const next = normalizeAccountState(
    {
      ...current,
      balance: current.balance - cost.coins,
      totalSpent: current.totalSpent + cost.coins,
      aetherShards: (current.aetherShards || 0) - cost.shards,
      itemOverclock: {
        ...current.itemOverclock,
        [item.id]: nextLevel
      },
      updatedAt: new Date().toISOString()
    },
    current.userId
  )
  writeShopState(next)
  return {
    success: true,
    state: next,
    item,
    overclockLevel: nextLevel,
    pricePaid: cost.coins
  }
}

/**
 * Spend Aether Shards + Battle Coins to Enchant / Reroll a bonus trait on an owned item.
 */
export function enchantShopItem(
  userId: string | null | undefined,
  itemId: string,
  rng: () => number = Math.random
): ShopActionResult {
  const current = getShopAccountState(userId)
  const item = getShopItemById(itemId)
  if (!item) {
    return { success: false, state: current, error: 'Item not found.' }
  }
  if (getTotalStackCount(current, itemId) <= 0) {
    return { success: false, state: current, item, error: `Unlock ${item.name} before enchanting.` }
  }

  const cost = getEnchantCost(item)
  if ((current.aetherShards || 0) < cost.shards) {
    return {
      success: false,
      state: current,
      item,
      error: `Need ${cost.shards} Aether Shards (have ${current.aetherShards || 0}). Salvage spare gear for shards!`
    }
  }
  if (current.balance < cost.coins) {
    return {
      success: false,
      state: current,
      item,
      error: `Need ${cost.coins.toLocaleString()} Battle Coins to Enchant.`
    }
  }

  const currentEnchantId = current.itemEnchants?.[item.id]
  const candidates = GEAR_ENCHANT_POOL.filter((entry) => entry.id !== currentEnchantId)
  const pool = candidates.length > 0 ? candidates : GEAR_ENCHANT_POOL
  const rolledIndex = Math.min(
    pool.length - 1,
    Math.floor(Math.max(0, Math.min(0.999999, rng())) * pool.length)
  )
  const rolled = pool[rolledIndex]

  const next = normalizeAccountState(
    {
      ...current,
      balance: current.balance - cost.coins,
      totalSpent: current.totalSpent + cost.coins,
      aetherShards: (current.aetherShards || 0) - cost.shards,
      itemEnchants: {
        ...current.itemEnchants,
        [item.id]: rolled.id
      },
      updatedAt: new Date().toISOString()
    },
    current.userId
  )
  writeShopState(next)
  return {
    success: true,
    state: next,
    item,
    enchant: rolled,
    pricePaid: cost.coins
  }
}

/**
 * Equip or unequip an owned Weapon in the Armory (defaults to highest star copy owned).
 */
export function equipShopWeapon(
  userId: string | null | undefined,
  weaponId: string | null,
  stars?: number
): ShopActionResult {
  const current = getShopAccountState(userId)
  if (weaponId === null) {
    const next: ShopAccountState = {
      ...current,
      equippedWeaponId: null,
      equippedWeaponStars: 0,
      updatedAt: new Date().toISOString()
    }
    writeShopState(next)
    return { success: true, state: next }
  }

  const weapon = getShopWeaponById(weaponId)
  if (!weapon) {
    return { success: false, state: current, error: 'Weapon not found.' }
  }

  const highest = getHighestOwnedStar(current, weapon.id)
  if (highest === null) {
    return {
      success: false,
      state: current,
      error: `Unlock ${weapon.name} in Supply Crates before equipping.`,
      item: weapon
    }
  }

  const chosenStars =
    stars !== undefined && getStackCount(current, weapon.id, clampGearStars(stars)) > 0
      ? clampGearStars(stars)
      : highest

  const next: ShopAccountState = {
    ...current,
    equippedWeaponId: weapon.id,
    equippedWeaponStars: chosenStars,
    updatedAt: new Date().toISOString()
  }
  writeShopState(next)
  return { success: true, state: next, item: weapon, stars: chosenStars }
}

/**
 * Toggle equipping/unequipping an owned Accessory in the Armory (up to 3 slots).
 */
export function toggleEquipAccessory(
  userId: string | null | undefined,
  accessoryId: string,
  stars?: number
): ShopActionResult {
  const current = getShopAccountState(userId)
  const accessory = getShopAccessoryById(accessoryId)
  if (!accessory) {
    return { success: false, state: current, error: 'Accessory not found.' }
  }

  const highest = getHighestOwnedStar(current, accessory.id)
  if (highest === null) {
    return {
      success: false,
      state: current,
      error: `Unlock ${accessory.name} in the Shop or Crates before equipping.`,
      item: accessory
    }
  }

  const chosenStars =
    stars !== undefined && getStackCount(current, accessory.id, clampGearStars(stars)) > 0
      ? clampGearStars(stars)
      : highest

  const alreadyEquipped = current.equippedAccessoryIds.includes(accessory.id)
  const currentlyEquippedStars = current.equippedAccessoryStars?.[accessory.id] ?? 0

  // If already equipped at a DIFFERENT star rating and user clicked Equip on a specific star stack, switch star rating cleanly
  if (alreadyEquipped && stars !== undefined && currentlyEquippedStars !== chosenStars) {
    const next: ShopAccountState = {
      ...current,
      equippedAccessoryStars: {
        ...current.equippedAccessoryStars,
        [accessory.id]: chosenStars
      },
      updatedAt: new Date().toISOString()
    }
    writeShopState(next)
    return { success: true, state: next, item: accessory, stars: chosenStars }
  }

  if (alreadyEquipped) {
    const nextAccStars = { ...current.equippedAccessoryStars }
    delete nextAccStars[accessory.id]
    const next: ShopAccountState = {
      ...current,
      equippedAccessoryIds: current.equippedAccessoryIds.filter((id) => id !== accessory.id),
      equippedAccessoryStars: nextAccStars,
      updatedAt: new Date().toISOString()
    }
    writeShopState(next)
    return { success: true, state: next, item: accessory, stars: currentlyEquippedStars }
  }

  if (current.equippedAccessoryIds.length >= MAX_EQUIPPED_ACCESSORIES) {
    return {
      success: false,
      state: current,
      error: `All ${MAX_EQUIPPED_ACCESSORIES} accessory slots are full. Unequip one first.`,
      item: accessory
    }
  }

  const next: ShopAccountState = {
    ...current,
    equippedAccessoryIds: [...current.equippedAccessoryIds, accessory.id],
    equippedAccessoryStars: {
      ...current.equippedAccessoryStars,
      [accessory.id]: chosenStars
    },
    updatedAt: new Date().toISOString()
  }
  writeShopState(next)
  return { success: true, state: next, item: accessory, stars: chosenStars }
}

/**
 * Equip or unequip an owned Tactical Relic in the Armory (defaults to highest star copy owned).
 */
export function equipShopRelic(
  userId: string | null | undefined,
  relicId: string | null,
  stars?: number
): ShopActionResult {
  const current = getShopAccountState(userId)
  if (relicId === null) {
    const next: ShopAccountState = {
      ...current,
      equippedRelicId: null,
      equippedRelicStars: 0,
      updatedAt: new Date().toISOString()
    }
    writeShopState(next)
    return { success: true, state: next }
  }

  const relic = getShopRelicById(relicId)
  if (!relic) {
    return { success: false, state: current, error: 'Tactical Relic not found.' }
  }

  const highest = getHighestOwnedStar(current, relic.id)
  if (highest === null) {
    return {
      success: false,
      state: current,
      error: `Unlock ${relic.name} before equipping.`,
      item: relic
    }
  }

  const chosenStars =
    stars !== undefined && getStackCount(current, relic.id, clampGearStars(stars)) > 0
      ? clampGearStars(stars)
      : highest

  const next: ShopAccountState = {
    ...current,
    equippedRelicId: relic.id,
    equippedRelicStars: chosenStars,
    updatedAt: new Date().toISOString()
  }
  writeShopState(next)
  return { success: true, state: next, item: relic, stars: chosenStars }
}

export function setShopBalance(
  userId: string | null | undefined,
  newBalance: number
): ShopAccountState {
  const safeBalance = Math.max(0, Math.min(999999999, Math.floor(Number(newBalance) || 0)))
  const current = getShopAccountState(userId)
  const delta = safeBalance - current.balance
  const next: ShopAccountState = {
    ...current,
    balance: safeBalance,
    totalEarned: delta > 0 ? current.totalEarned + delta : current.totalEarned,
    totalSpent: delta < 0 ? current.totalSpent + Math.abs(delta) : current.totalSpent,
    updatedAt: new Date().toISOString()
  }
  writeShopState(next)
  return next
}

export function grantShopGearItem(
  userId: string | null | undefined,
  itemId: string,
  stars: number = 0,
  amount: number = 1
): ShopActionResult {
  const current = getShopAccountState(userId)
  const item = getShopItemById(itemId)
  if (!item) {
    return { success: false, state: current, error: 'Gear item not found.' }
  }
  const safeStars = clampGearStars(stars)
  const safeAmount = Math.max(1, Math.min(99, Math.floor(amount)))
  const nextStacks = addItemStackToRecord(current.gearStacks, item.id, safeStars, safeAmount)
  const next = normalizeAccountState(
    {
      ...current,
      gearStacks: nextStacks,
      ownedIds: deriveOwnedIdsFromStacks(nextStacks),
      updatedAt: new Date().toISOString()
    },
    current.userId
  )
  writeShopState(next)
  return {
    success: true,
    state: next,
    item,
    stars: safeStars,
    newCount: getStackCount(next, item.id, safeStars)
  }
}

export function hydrateShopAccountState(
  userId: string | null | undefined,
  patch: Partial<ShopAccountState>
): ShopAccountState {
  const effectiveUserId = userId || 'guest_user'
  const current = getShopAccountState(effectiveUserId)
  const next = normalizeAccountState(
    {
      ...current,
      ...patch,
      userId: effectiveUserId,
      updatedAt: patch.updatedAt || new Date().toISOString()
    },
    effectiveUserId
  )
  writeShopState(next)
  return next
}

export function subscribeShopState(listener: () => void): () => void {
  shopListeners.add(listener)
  return () => {
    shopListeners.delete(listener)
  }
}

export function useShopState(userId?: string | null) {
  const effectiveUserId = userId || 'guest_user'
  const [state, setState] = useState<ShopAccountState>(() => getShopAccountState(effectiveUserId))
  const [rotationNowMs, setRotationNowMs] = useState<number>(() => Date.now())

  useEffect(() => {
    setState(getShopAccountState(effectiveUserId))
    if (effectiveUserId !== 'guest_user' && supabase) {
      void hydrateRemoteBattleCoins(effectiveUserId)
    }
    const unsubscribe = subscribeShopState(() => {
      setState(getShopAccountState(effectiveUserId))
    })
    return unsubscribe
  }, [effectiveUserId])

  useEffect(() => {
    const intervalId = setInterval(() => {
      setRotationNowMs(Date.now())
    }, 1000)
    return () => clearInterval(intervalId)
  }, [])

  const rotation = getShopRotation(rotationNowMs)

  return {
    shopState: state,
    rotation,
    inventoryStacks: getInventoryStacks(state),
    bonuses: computeEquippedAccessoryBonuses(
      state.equippedAccessoryIds,
      state.equippedAccessoryStars,
      state.equippedWeaponId,
      state.itemOverclock,
      state.itemEnchants,
      state.equippedRelicId,
      state.equippedRelicStars
    ),
    equippedWeapon: state.equippedWeaponId ? getShopWeaponById(state.equippedWeaponId) || null : null,
    equippedWeaponStars: state.equippedWeaponStars || 0,
    equippedAccessories: state.equippedAccessoryIds
      .map((id) => getShopAccessoryById(id))
      .filter((a): a is ShopAccessoryItem => Boolean(a)),
    equippedRelic: state.equippedRelicId ? getShopRelicById(state.equippedRelicId) || null : null,
    equippedRelicStars: state.equippedRelicStars || 0,
    buyItem: (itemId: string) => purchaseShopItem(effectiveUserId, itemId),
    openCrate: (crateId: string) => openSupplyCrate(effectiveUserId, crateId),
    openCrates: (crateId: string, count: number) =>
      openMultipleSupplyCrates(effectiveUserId, crateId, count),
    salvageItem: (itemId: string, stars?: number) => salvageShopItem(effectiveUserId, itemId, stars),
    salvageBadGear: () => salvageBadGearItems(effectiveUserId),
    overclockItem: (itemId: string) => overclockShopItem(effectiveUserId, itemId),
    enchantItem: (itemId: string) => enchantShopItem(effectiveUserId, itemId),
    fuseItem: (itemId: string, sourceStars: number) => fuseGearStacks(effectiveUserId, itemId, sourceStars),
    fuseAll: () => fuseAllGearStacks(effectiveUserId),
    setEquippedWeapon: (weaponId: string | null, stars?: number) =>
      equipShopWeapon(effectiveUserId, weaponId, stars),
    toggleAccessory: (accessoryId: string, stars?: number) =>
      toggleEquipAccessory(effectiveUserId, accessoryId, stars),
    setEquippedRelic: (relicId: string | null, stars?: number) =>
      equipShopRelic(effectiveUserId, relicId, stars)
  }
}

async function adjustRemoteBattleCoins(userId: string | null | undefined, delta: number): Promise<void> {
  if (!userId || userId === 'guest_user' || !supabase) return
  const { data: session } = await supabase.auth.getSession()
  if (session.session?.user.id !== userId) return
  await supabase.rpc('player_adjust_own_battle_coins', { p_delta: delta })
}

async function hydrateRemoteBattleCoins(userId: string): Promise<void> {
  if (!supabase) return
  const { data: session } = await supabase.auth.getSession()
  if (session.session?.user.id !== userId) return
  const { data } = await supabase.from('player_profiles').select('battle_coins').eq('user_id', userId).maybeSingle()
  if (data) {
    const current = getShopAccountState(userId)
    writeShopState({ ...current, balance: Number(data.battle_coins), updatedAt: new Date().toISOString() })
  } else {
    const localBalance = getShopAccountState(userId).balance
    await supabase.rpc('player_adjust_own_battle_coins', { p_delta: localBalance })
  }
}
