/**
 * Weapon Class System
 * Every weapon belongs to one of four classes: Melee, Ranged, Magic, or Summon.
 * Each operative is paired with a signature weapon class and deals bonus damage
 * while wielding a weapon of that class.
 */

export type WeaponClass = 'melee' | 'ranged' | 'magic' | 'summon'

export const ALL_WEAPON_CLASSES: readonly WeaponClass[] = ['melee', 'ranged', 'magic', 'summon']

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
  magic: {
    label: 'Magic',
    color: '#C084FC',
    summary: 'Arcane & elemental catalysts — explosive AoE and mystic bolts'
  },
  summon: {
    label: 'Summon',
    color: '#34D399',
    summary: 'Autonomous allies — drones, wisps & spirits that fight for you'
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
  wpn_bent_launcher: 'magic',
  wpn_tempest_sphere: 'magic',
  wpn_celestial_judgment: 'magic',
  wpn_celestial_swarm: 'magic',
  // Shop weapons — Summon
  wpn_grim_reaper: 'summon',
  wpn_starheart_wisp: 'summon',
  wpn_aegis_drone_core: 'summon',
  wpn_void_serpent_sigil: 'summon',
  // Crafted / fused weapons
  wpn_crafted_aegis_commander: 'ranged',
  wpn_crafted_emerald_prism_monarch: 'magic',
  wpn_crafted_astral_vortex_colossus: 'magic',
  wpn_crafted_prismstorm_lance: 'ranged',
  wpn_crafted_astral_scourge: 'melee',
  wpn_crafted_solar_void_reaper: 'melee',
  wpn_crafted_astral_tempest: 'melee',
  wpn_crafted_temporal_sentinel: 'magic',
  wpn_crafted_chronos_warden: 'magic',
  wpn_crafted_chronos_oblivion: 'melee',
  wpn_crafted_eternity_sovereign: 'melee'
}

export function getWeaponClass(weaponId: string): WeaponClass {
  const mapped = WEAPON_CLASS_BY_ID[weaponId]
  if (mapped) return mapped
  return 'magic'
}

export function getWeaponClassFromCategory(category: string): WeaponClass {
  if (category.includes('Melee')) return 'melee'
  if (category.includes('Summon')) return 'summon'
  if (category.includes('Ranged') || category.includes('Beam') || category.includes('Projectile') || category.includes('Piercing')) {
    return 'ranged'
  }
  return 'magic'
}

/** Bonus damage multiplier while a hero wields their signature weapon class. */
export const HERO_SIGNATURE_CLASS_DAMAGE_BONUS = 1.18

const HERO_SIGNATURE_CLASS: Record<string, WeaponClass> = {
  hero_01: 'melee', // Vanguard Blade — frontline blademaster
  hero_02: 'ranged', // Outpost Ranger — marksman
  hero_03: 'summon', // Tech Engineer — drone commander
  hero_04: 'magic', // Chrono Operative — time-warping caster
  hero_05: 'melee', // Shield Paladin — armored bastion
  hero_06: 'ranged', // Pyrotechnic Specialist — incendiary stream specialist
  hero_07: 'melee', // Storm Assassin — close-quarters crit striker
  hero_08: 'melee', // Solar Reaper — lifesteal cleaver
  hero_09: 'magic', // Cryo Sentinel — frost wave warden
  hero_10: 'magic' // Starforge Pyromancer — molten caster
}

export function getHeroSignatureClass(heroId: string): WeaponClass | null {
  return HERO_SIGNATURE_CLASS[heroId] ?? null
}

export function getHeroSignatureClassMultiplier(heroId: string, weaponId: string): number {
  const signature = getHeroSignatureClass(heroId)
  if (!signature) return 1
  return getWeaponClass(weaponId) === signature ? HERO_SIGNATURE_CLASS_DAMAGE_BONUS : 1
}
