/**
 * Weapon Class System
 * Every weapon belongs to one of four classes: Melee, Ranged, Magic, or Summon.
 * Each operative is paired with a signature weapon class and deals bonus damage
 * while wielding a weapon of that class.
 */

export type WeaponClass = 'melee' | 'ranged' | 'mage' | 'summoner'

export const ALL_WEAPON_CLASSES: readonly WeaponClass[] = ['melee', 'ranged', 'mage', 'summoner']

export interface WeaponClassMeta {
  label: string
  color: string
  summary: string
}

export const WEAPON_CLASS_META: Record<WeaponClass, WeaponClassMeta> = {
  melee: {
    label: 'Melee',
    color: '#F43F5E',
    summary: 'Blades, glaives & hammers — close-range cleaves and heavy arcs'
  },
  ranged: {
    label: 'Ranged',
    color: '#38BDF8',
    summary: 'Guns, bows & railguns — sustained projectiles and beams'
  },
  mage: {
    label: 'Mage',
    color: '#C084FC',
    summary: 'Arcane & elemental catalysts — explosive AoE and mystic bolts'
  },
  summoner: {
    label: 'Summoner',
    color: '#34D399',
    summary: 'Autonomous allies — drones, wisps, serpents & leviathans that fight for you'
  }
}

const WEAPON_CLASS_BY_ID: Record<string, WeaponClass> = {
  // Shop weapons — Melee
  wpn_nova_hammer: 'melee',
  wpn_solar_flail: 'melee',
  wpn_void_reaper: 'melee',
  wpn_muramasa: 'melee',
  wpn_chrono_halberd: 'melee',
  wpn_crimson_railblade: 'melee',
  wpn_storm_glaive: 'melee',
  // Shop weapons — Ranged
  wpn_rusty_pistol: 'ranged',
  wpn_misfire_coil: 'ranged',
  wpn_pulse_carbine: 'ranged',
  wpn_chrono_gatling: 'ranged',
  wpn_phantom_sniper: 'ranged',
  wpn_permafrost_spire: 'ranged',
  wpn_cryo_railgun: 'ranged',
  wpn_plasma_lance: 'ranged',
  wpn_abyss_beam: 'ranged',
  wpn_astral_prism_cannon: 'ranged',
  wpn_celestial_seraph_bow: 'ranged',
  // Shop weapons — Magic
  wpn_bent_launcher: 'mage',
  wpn_tempest_sphere: 'mage',
  wpn_celestial_judgment: 'mage',
  wpn_celestial_swarm: 'mage',
  // Shop weapons — Summon
  wpn_grim_reaper: 'summoner',
  wpn_starheart_wisp: 'summoner',
  wpn_aegis_drone_core: 'summoner',
  wpn_void_serpent_sigil: 'summoner',
  wpn_celestial_leviathan: 'summoner',
  // Crafted / fused weapons
  wpn_crafted_aegis_commander: 'ranged',
  wpn_crafted_emerald_prism_monarch: 'mage',
  wpn_crafted_astral_vortex_colossus: 'mage',
  wpn_crafted_prismstorm_lance: 'ranged',
  wpn_crafted_astral_scourge: 'melee',
  wpn_crafted_solar_void_reaper: 'melee',
  wpn_crafted_astral_tempest: 'melee',
  wpn_crafted_temporal_sentinel: 'mage',
  wpn_crafted_chronos_warden: 'mage',
  wpn_crafted_chronos_oblivion: 'melee',
  wpn_crafted_eternity_sovereign: 'melee'
}

export function getWeaponClass(weaponId: string): WeaponClass {
  const mapped = WEAPON_CLASS_BY_ID[weaponId]
  if (mapped) return mapped
  return 'mage'
}

export function getWeaponClassFromCategory(category: string): WeaponClass {
  if (category.includes('Melee')) return 'melee'
  if (category.includes('Summon')) return 'summoner'
  if (category.includes('Ranged') || category.includes('Beam') || category.includes('Projectile') || category.includes('Piercing')) {
    return 'ranged'
  }
  return 'mage'
}

/** Active class ability unlocked by wielding a weapon of the class (press E in combat). */
export interface WeaponClassAbility {
  name: string
  description: string
  cooldownSeconds: number
  durationSeconds: number
}

export const WEAPON_CLASS_ABILITIES: Record<WeaponClass, WeaponClassAbility> = {
  melee: {
    name: 'Bladestorm',
    description: 'A whirl of spectral blades circles you for 5s, shredding everything nearby.',
    cooldownSeconds: 40,
    durationSeconds: 5
  },
  ranged: {
    name: 'Deadeye Volley',
    description: 'Instantly unleash a volley of 14 homing precision bolts.',
    cooldownSeconds: 40,
    durationSeconds: 0
  },
  mage: {
    name: 'Arcane Cataclysm',
    description: 'A surging energy blast follows your cursor for 6 seconds, incinerating everything it touches.',
    cooldownSeconds: 40,
    durationSeconds: 6
  },
  summoner: {
    name: 'Spirit Legion',
    description: 'For 9s your summons deal double damage and 2 astral wisps fight beside you.',
    cooldownSeconds: 45,
    durationSeconds: 9
  }
}

export function getWeaponClassAbility(weaponClass: WeaponClass): WeaponClassAbility {
  return WEAPON_CLASS_ABILITIES[weaponClass]
}

export const WEAPON_CLASS_ABILITY_COLORS: Record<WeaponClass, string> = {
  melee: '#F43F5E',
  ranged: '#38BDF8',
  mage: '#C084FC',
  summoner: '#34D399'
}

/**
 * Class-ability power scales with the wielded weapon's upgrade level (Lv 1-5)
 * and the operative's hero mastery tier, rewarding investment in both.
 */
export function getWeaponClassAbilityPower(weaponLevel: number, masteryTier: number): number {
  const level = Math.max(1, Math.min(5, Math.floor(weaponLevel)))
  const tier = Math.max(0, Math.floor(masteryTier))
  return 1 + (level - 1) * 0.3 + tier * 0.15
}

/** Bonus damage multiplier while a hero wields their signature weapon class. */
export const HERO_SIGNATURE_CLASS_DAMAGE_BONUS = 1.18

const HERO_SIGNATURE_CLASS: Record<string, WeaponClass> = {
  hero_01: 'melee', // Vanguard Blade — frontline blademaster
  hero_02: 'ranged', // Outpost Ranger — marksman
  hero_03: 'summoner', // Tech Engineer — drone commander
  hero_04: 'mage', // Chrono Operative — time-warping caster
  hero_05: 'melee', // Shield Paladin — armored bastion
  hero_06: 'ranged', // Pyrotechnic Specialist — incendiary stream specialist
  hero_07: 'melee', // Storm Assassin — close-quarters crit striker
  hero_08: 'melee', // Solar Reaper — lifesteal cleaver
  hero_09: 'mage', // Cryo Sentinel — frost wave warden
  hero_10: 'mage' // Starforge Pyromancer — molten caster
}

export function getHeroSignatureClass(heroId: string): WeaponClass | null {
  return HERO_SIGNATURE_CLASS[heroId] ?? null
}

export function getHeroSignatureClassMultiplier(heroId: string, weaponId: string): number {
  const signature = getHeroSignatureClass(heroId)
  if (!signature) return 1
  return getWeaponClass(weaponId) === signature ? HERO_SIGNATURE_CLASS_DAMAGE_BONUS : 1
}
