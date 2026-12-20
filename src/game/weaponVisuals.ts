/**
 * Weapon & Gear Procedural Sprite Renderer
 * Provides unified 2D canvas sprites for:
 *  1) In-game character-held / mounted weapons with live swing, thrust, recoil & muzzle-flash animations
 *  2) Clean Armory / Shop / Codex boxed item sprites for all weapons & accessories
 */

export type WeaponVisualKind =
  | 'melee_swing'
  | 'hammer_swing'
  | 'flail_whip'
  | 'ranged_recoil'
  | 'gatling_spin'
  | 'spear_thrust'
  | 'glaive_spin'
  | 'catalyst_pulse'
  | 'beam_emitter'

export interface WeaponVisualBehavior {
  kind: WeaponVisualKind
  duration: number
  primaryColor: string
  secondaryColor: string
  accentColor: string
  label: string
}

export interface WorldWeaponDrawOptions {
  weaponId: string
  aimAngle: number
  actionProgress: number // 0 = idle, 0..1 = active swing/recoil progress
  swingParity?: number // +1 or -1 for alternating sword arcs
  animTime?: number
  isLv5?: boolean
  scale?: number
  showMuzzleFlash?: boolean
}

const WEAPON_BEHAVIORS: Record<string, WeaponVisualBehavior> = {
  // Hero Starters & Canonical Weapons
  upg_01: {
    kind: 'catalyst_pulse',
    duration: 0.24,
    primaryColor: '#38BDF8',
    secondaryColor: '#1E293B',
    accentColor: '#7DD3FC',
    label: 'Drone Controller'
  },
  upg_02: {
    kind: 'ranged_recoil',
    duration: 0.24,
    primaryColor: '#DC2626',
    secondaryColor: '#334155',
    accentColor: '#FB923C',
    label: 'Rocket Pod'
  },
  upg_03: {
    kind: 'beam_emitter',
    duration: 0.35,
    primaryColor: '#00F0FF',
    secondaryColor: '#0F172A',
    accentColor: '#E0F2FE',
    label: 'Orbital Lens'
  },
  upg_04: {
    kind: 'catalyst_pulse',
    duration: 0.3,
    primaryColor: '#FACC15',
    secondaryColor: '#475569',
    accentColor: '#FEF08A',
    label: 'Magnet Coil'
  },
  upg_05: {
    kind: 'glaive_spin',
    duration: 0.28,
    primaryColor: '#FACC15',
    secondaryColor: '#64748B',
    accentColor: '#FFFFFF',
    label: 'Sawblade'
  },
  upg_06: {
    kind: 'catalyst_pulse',
    duration: 0.24,
    primaryColor: '#38BDF8',
    secondaryColor: '#1E293B',
    accentColor: '#E0F2FE',
    label: 'Tesla Arc Rod'
  },
  upg_07: {
    kind: 'catalyst_pulse',
    duration: 0.32,
    primaryColor: '#FF0055',
    secondaryColor: '#1E293B',
    accentColor: '#FDA4AF',
    label: 'Strike Beacon'
  },
  upg_10: {
    kind: 'ranged_recoil',
    duration: 0.2,
    primaryColor: '#EA580C',
    secondaryColor: '#475569',
    accentColor: '#FDE047',
    label: 'Flamethrower'
  },
  upg_12: {
    kind: 'melee_swing',
    duration: 0.26,
    primaryColor: '#00F0FF',
    secondaryColor: '#1E293B',
    accentColor: '#FFFFFF',
    label: 'Arc Katana'
  },
  upg_13: {
    kind: 'ranged_recoil',
    duration: 0.16,
    primaryColor: '#38BDF8',
    secondaryColor: '#1E293B',
    accentColor: '#BAE6FD',
    label: 'Kinetic Pistol'
  },
  upg_14: {
    kind: 'catalyst_pulse',
    duration: 0.26,
    primaryColor: '#A855F7',
    secondaryColor: '#312E81',
    accentColor: '#E9D5FF',
    label: 'Chrono Focus'
  },
  upg_16: {
    kind: 'ranged_recoil',
    duration: 0.22,
    primaryColor: '#38BDF8',
    secondaryColor: '#0F172A',
    accentColor: '#7DD3FC',
    label: 'Ion Scattergun'
  },
  upg_17: {
    kind: 'catalyst_pulse',
    duration: 0.32,
    primaryColor: '#A855F7',
    secondaryColor: '#1E1B4B',
    accentColor: '#E879F9',
    label: 'Void Orb'
  },
  upg_18: {
    kind: 'catalyst_pulse',
    duration: 0.26,
    primaryColor: '#22D3EE',
    secondaryColor: '#0E7490',
    accentColor: '#ECFEFF',
    label: 'Frost Spire'
  },
  upg_19: {
    kind: 'catalyst_pulse',
    duration: 0.28,
    primaryColor: '#F43F5E',
    secondaryColor: '#4C0519',
    accentColor: '#FDA4AF',
    label: 'Blood Siphon'
  },
  upg_20: {
    kind: 'ranged_recoil',
    duration: 0.2,
    primaryColor: '#F59E0B',
    secondaryColor: '#334155',
    accentColor: '#FEF08A',
    label: 'Turret Relay'
  },
  upg_21: {
    kind: 'catalyst_pulse',
    duration: 0.26,
    primaryColor: '#F97316',
    secondaryColor: '#7C2D12',
    accentColor: '#FEF08A',
    label: 'Inferno Wand'
  },

  // Area 2 Weapons
  upg_a2_01: {
    kind: 'catalyst_pulse',
    duration: 0.3,
    primaryColor: '#38BDF8',
    secondaryColor: '#0F172A',
    accentColor: '#BAE6FD',
    label: 'Cyclone Vane'
  },
  upg_a2_02: {
    kind: 'beam_emitter',
    duration: 0.28,
    primaryColor: '#34D399',
    secondaryColor: '#064E3B',
    accentColor: '#A7F3D0',
    label: 'Strider Relay'
  },
  upg_a2_03: {
    kind: 'spear_thrust',
    duration: 0.24,
    primaryColor: '#34D399',
    secondaryColor: '#065F46',
    accentColor: '#FEF08A',
    label: 'Astral Javelin'
  },
  upg_a2_04: {
    kind: 'catalyst_pulse',
    duration: 0.3,
    primaryColor: '#10B981',
    secondaryColor: '#064E3B',
    accentColor: '#FDE047',
    label: 'Starfall Staff'
  },
  upg_a2_05: {
    kind: 'glaive_spin',
    duration: 0.25,
    primaryColor: '#34D399',
    secondaryColor: '#065F46',
    accentColor: '#FEF08A',
    label: 'Prism Blade'
  },
  upg_a2_06: {
    kind: 'catalyst_pulse',
    duration: 0.28,
    primaryColor: '#38BDF8',
    secondaryColor: '#0C4A6E',
    accentColor: '#E0F2FE',
    label: 'Cryo-Nova Orb'
  },
  upg_a3_01: {
    kind: 'ranged_recoil',
    duration: 0.18,
    primaryColor: '#F97316',
    secondaryColor: '#7C2D12',
    accentColor: '#FDE047',
    label: 'Cinderrail Lance'
  },
  upg_a3_02: {
    kind: 'glaive_spin',
    duration: 0.28,
    primaryColor: '#FB923C',
    secondaryColor: '#7C2D12',
    accentColor: '#FEF3C7',
    label: 'Magma Orbitals'
  },
  upg_a3_03: {
    kind: 'hammer_swing',
    duration: 0.32,
    primaryColor: '#F97316',
    secondaryColor: '#451A03',
    accentColor: '#FDE047',
    label: 'Crucible Starfall'
  },
  upg_a3_04: {
    kind: 'catalyst_pulse',
    duration: 0.3,
    primaryColor: '#FB923C',
    secondaryColor: '#431407',
    accentColor: '#FDBA74',
    label: 'Forgeheart Aegis'
  },
  upg_a3_05: {
    kind: 'catalyst_pulse',
    duration: 0.28,
    primaryColor: '#FACC15',
    secondaryColor: '#7C2D12',
    accentColor: '#FFF7ED',
    label: 'Heartfire Reactor'
  },
  upg_a3_06: {
    kind: 'ranged_recoil',
    duration: 0.2,
    primaryColor: '#F97316',
    secondaryColor: '#451A03',
    accentColor: '#FACC15',
    label: 'Ember Relay'
  },
  // Area 4 Weapons & Passives
  upg_a4_01: {
    kind: 'catalyst_pulse',
    duration: 0.3,
    primaryColor: '#A78BFA',
    secondaryColor: '#1E1B4B',
    accentColor: '#67E8F9',
    label: 'Horizon Vortex'
  },
  upg_a4_02: {
    kind: 'ranged_recoil',
    duration: 0.22,
    primaryColor: '#38BDF8',
    secondaryColor: '#0F172A',
    accentColor: '#FDE047',
    label: 'Chrono Sentinel'
  },
  upg_a4_03: {
    kind: 'beam_emitter',
    duration: 0.28,
    primaryColor: '#67E8F9',
    secondaryColor: '#1E1B4B',
    accentColor: '#E879F9',
    label: 'Prism Constellation'
  },
  upg_a4_04: {
    kind: 'catalyst_pulse',
    duration: 0.28,
    primaryColor: '#FDE047',
    secondaryColor: '#312E81',
    accentColor: '#67E8F9',
    label: 'Temporal Accelerator'
  },

  // Shop / Crate Weapons
  wpn_rusty_pistol: {
    kind: 'ranged_recoil',
    duration: 0.18,
    primaryColor: '#9CA3AF',
    secondaryColor: '#57534E',
    accentColor: '#D6D3D1',
    label: 'Scrap Pistol'
  },
  wpn_misfire_coil: {
    kind: 'catalyst_pulse',
    duration: 0.24,
    primaryColor: '#F87171',
    secondaryColor: '#7F1D1D',
    accentColor: '#FCA5A5',
    label: 'Spark Coil'
  },
  wpn_bent_launcher: {
    kind: 'ranged_recoil',
    duration: 0.26,
    primaryColor: '#F87171',
    secondaryColor: '#44403C',
    accentColor: '#FDBA74',
    label: 'Pea Mortar'
  },
  wpn_pulse_carbine: {
    kind: 'ranged_recoil',
    duration: 0.18,
    primaryColor: '#E2E8F0',
    secondaryColor: '#334155',
    accentColor: '#38BDF8',
    label: 'Pulse Carbine'
  },
  wpn_plasma_lance: {
    kind: 'ranged_recoil',
    duration: 0.2,
    primaryColor: '#00F0FF',
    secondaryColor: '#0F172A',
    accentColor: '#FFFFFF',
    label: 'Plasma Lance'
  },
  wpn_nova_hammer: {
    kind: 'hammer_swing',
    duration: 0.32,
    primaryColor: '#34D399',
    secondaryColor: '#1E293B',
    accentColor: '#FDE047',
    label: 'Nova Hammer'
  },
  wpn_storm_glaive: {
    kind: 'glaive_spin',
    duration: 0.28,
    primaryColor: '#38BDF8',
    secondaryColor: '#1E3A8A',
    accentColor: '#E0F2FE',
    label: 'Storm Glaive'
  },
  wpn_chrono_gatling: {
    kind: 'gatling_spin',
    duration: 0.16,
    primaryColor: '#A855F7',
    secondaryColor: '#1E1B4B',
    accentColor: '#38BDF8',
    label: 'Chrono Gatling'
  },
  wpn_abyss_beam: {
    kind: 'beam_emitter',
    duration: 0.36,
    primaryColor: '#FFD700',
    secondaryColor: '#312E81',
    accentColor: '#FEF9C3',
    label: 'Abyssal Prism'
  },
  wpn_celestial_swarm: {
    kind: 'ranged_recoil',
    duration: 0.24,
    primaryColor: '#C084FC',
    secondaryColor: '#3B0764',
    accentColor: '#F472B6',
    label: 'Seeker Pod'
  },
  wpn_cryo_railgun: {
    kind: 'ranged_recoil',
    duration: 0.22,
    primaryColor: '#38BDF8',
    secondaryColor: '#0F172A',
    accentColor: '#E0F2FE',
    label: 'Cryo Railcannon'
  },
  wpn_solar_flail: {
    kind: 'flail_whip',
    duration: 0.34,
    primaryColor: '#F97316',
    secondaryColor: '#7C2D12',
    accentColor: '#FEF08A',
    label: 'Solar Flail'
  },
  wpn_void_reaper: {
    kind: 'melee_swing',
    duration: 0.36,
    primaryColor: '#A855F7',
    secondaryColor: '#0F172A',
    accentColor: '#F0ABFC',
    label: 'Void Scythe'
  },
  wpn_crafted_solar_void_reaper: {
    kind: 'melee_swing',
    duration: 0.34,
    primaryColor: '#F97316',
    secondaryColor: '#312E81',
    accentColor: '#FEF08A',
    label: 'Solar Void Reaper'
  },
  wpn_crafted_aegis_commander: {
    kind: 'ranged_recoil',
    duration: 0.2,
    primaryColor: '#F87171',
    secondaryColor: '#334155',
    accentColor: '#FECACA',
    label: 'Aegis Redline Carbine'
  },
  wpn_crafted_emerald_prism_monarch: {
    kind: 'glaive_spin',
    duration: 0.26,
    primaryColor: '#10B981',
    secondaryColor: '#064E3B',
    accentColor: '#D1FAE5',
    label: 'Monarch Prism Glaive'
  },
  wpn_crafted_astral_vortex_colossus: {
    kind: 'hammer_swing',
    duration: 0.34,
    primaryColor: '#38BDF8',
    secondaryColor: '#0F172A',
    accentColor: '#E0F2FE',
    label: 'Vortex Singularity Driver'
  },
  wpn_crafted_astral_scourge: {
    kind: 'spear_thrust',
    duration: 0.3,
    primaryColor: '#34D399',
    secondaryColor: '#064E3B',
    accentColor: '#E0F2FE',
    label: 'Astral Riftspike'
  },
  wpn_crafted_prismstorm_lance: {
    kind: 'spear_thrust',
    duration: 0.28,
    primaryColor: '#34D399',
    secondaryColor: '#064E3B',
    accentColor: '#FDE047',
    label: 'Prismstorm Lance'
  },
  wpn_crafted_astral_tempest: {
    kind: 'hammer_swing',
    duration: 0.34,
    primaryColor: '#A78BFA',
    secondaryColor: '#1E1B4B',
    accentColor: '#E0F2FE',
    label: 'Astral Tempest Pike'
  },
  wpn_muramasa: {
    kind: 'melee_swing',
    duration: 0.25,
    primaryColor: '#FF2E63',
    secondaryColor: '#18181B',
    accentColor: '#FFE4E6',
    label: 'Muramasa'
  },
  wpn_permafrost_spire: {
    kind: 'catalyst_pulse',
    duration: 0.26,
    primaryColor: '#C084FC',
    secondaryColor: '#0C4A6E',
    accentColor: '#E0F2FE',
    label: 'Glacier Spire'
  },
  wpn_grim_reaper: {
    kind: 'melee_swing',
    duration: 0.32,
    primaryColor: '#FF2E63',
    secondaryColor: '#1E1B4B',
    accentColor: '#A855F7',
    label: 'Soul Scythe'
  },
  wpn_crimson_railblade: {
    kind: 'melee_swing',
    duration: 0.26,
    primaryColor: '#FF2E43',
    secondaryColor: '#1F2937',
    accentColor: '#FECDD3',
    label: 'Crimson Blade'
  },
  wpn_phantom_sniper: {
    kind: 'ranged_recoil',
    duration: 0.22,
    primaryColor: '#F43F5E',
    secondaryColor: '#0F172A',
    accentColor: '#FFE4E6',
    label: 'Phantom Rifle'
  },
  wpn_tempest_sphere: {
    kind: 'catalyst_pulse',
    duration: 0.32,
    primaryColor: '#A855F7',
    secondaryColor: '#1E1B4B',
    accentColor: '#38BDF8',
    label: 'Tempest Sphere'
  },
  wpn_starheart_wisp: {
    kind: 'catalyst_pulse',
    duration: 0.3,
    primaryColor: '#A78BFA',
    secondaryColor: '#312E81',
    accentColor: '#EDE9FE',
    label: 'Starheart Wisp'
  },
  wpn_astral_prism_cannon: {
    kind: 'beam_emitter',
    duration: 0.26,
    primaryColor: '#FFD700',
    secondaryColor: '#1E1B4B',
    accentColor: '#67E8F9',
    label: 'Prism Railcannon'
  },
  wpn_chrono_halberd: {
    kind: 'melee_swing',
    duration: 0.3,
    primaryColor: '#FF2E63',
    secondaryColor: '#312E81',
    accentColor: '#FDE047',
    label: 'Chrono Halberd'
  },
  wpn_celestial_seraph_bow: {
    kind: 'ranged_recoil',
    duration: 0.22,
    primaryColor: '#67E8F9',
    secondaryColor: '#1E1B4B',
    accentColor: '#FEF08A',
    label: 'Celestial Starbow'
  },
  wpn_celestial_judgment: {
    kind: 'hammer_swing',
    duration: 0.34,
    primaryColor: '#67E8F9',
    secondaryColor: '#0F172A',
    accentColor: '#E879F9',
    label: 'Horizon Judgment'
  },
  wpn_crafted_temporal_sentinel: {
    kind: 'melee_swing',
    duration: 0.3,
    primaryColor: '#38BDF8',
    secondaryColor: '#1E1B4B',
    accentColor: '#A78BFA',
    label: 'Temporal Halberd'
  },
  wpn_crafted_chronos_warden: {
    kind: 'beam_emitter',
    duration: 0.32,
    primaryColor: '#C084FC',
    secondaryColor: '#1E1B4B',
    accentColor: '#67E8F9',
    label: 'Warden Eclipse-Staff'
  },
  wpn_crafted_chronos_oblivion: {
    kind: 'melee_swing',
    duration: 0.32,
    primaryColor: '#67E8F9',
    secondaryColor: '#090D1F',
    accentColor: '#FDE047',
    label: 'Eventide Edge'
  },
  wpn_crafted_eternity_sovereign: {
    kind: 'melee_swing',
    duration: 0.34,
    primaryColor: '#E879F9',
    secondaryColor: '#090D1F',
    accentColor: '#FDE047',
    label: 'Sovereign Requiem'
  },
  wpn_aegis_drone_core: {
    kind: 'beam_emitter',
    duration: 0.26,
    primaryColor: '#7DD3FC',
    secondaryColor: '#0B1220',
    accentColor: '#E0F2FE',
    label: 'Aegis Drone Core'
  },
  wpn_void_serpent_sigil: {
    kind: 'melee_swing',
    duration: 0.3,
    primaryColor: '#A855F7',
    secondaryColor: '#0B1220',
    accentColor: '#E879F9',
    label: 'Void Serpent Sigil'
  },
  wpn_celestial_leviathan: {
    kind: 'beam_emitter',
    duration: 0.34,
    primaryColor: '#67E8F9',
    secondaryColor: '#0B1220',
    accentColor: '#A78BFA',
    label: 'Celestial Leviathan'
  },
  wpn_cinder_hound_pack: {
    kind: 'melee_swing',
    duration: 0.28,
    primaryColor: '#FB923C',
    secondaryColor: '#1C1917',
    accentColor: '#FDE047',
    label: 'Ember Hound Bell'
  },
  wpn_arcane_prism_tome: {
    kind: 'beam_emitter',
    duration: 0.28,
    primaryColor: '#C084FC',
    secondaryColor: '#1E1B4B',
    accentColor: '#67E8F9',
    label: 'Arcane Prism Grimoire'
  },
  wpn_solar_astrolabe_staff: {
    kind: 'hammer_swing',
    duration: 0.32,
    primaryColor: '#FACC15',
    secondaryColor: '#1E1B4B',
    accentColor: '#FB923C',
    label: 'Solar Astrolabe Staff'
  },
  wpn_abyssal_comet_scepter: {
    kind: 'hammer_swing',
    duration: 0.34,
    primaryColor: '#A855F7',
    secondaryColor: '#090D1F',
    accentColor: '#E879F9',
    label: 'Abyssal Comet Scepter'
  },
  wpn_crafted_forge_juggernaut: {
    kind: 'hammer_swing',
    duration: 0.34,
    primaryColor: '#F97316',
    secondaryColor: '#1C1917',
    accentColor: '#FDE047',
    label: 'Forgeborn Juggernaut'
  },
  wpn_crafted_astral_choir: {
    kind: 'beam_emitter',
    duration: 0.3,
    primaryColor: '#34D399',
    secondaryColor: '#0B1220',
    accentColor: '#67E8F9',
    label: 'Astral Choir Sigil'
  },
  wpn_crafted_starforge_grimoire: {
    kind: 'beam_emitter',
    duration: 0.32,
    primaryColor: '#FACC15',
    secondaryColor: '#1C1917',
    accentColor: '#C084FC',
    label: 'Starforge Grimoire'
  },
  wpn_crafted_ember_railbow: {
    kind: 'ranged_recoil',
    duration: 0.24,
    primaryColor: '#FB923C',
    secondaryColor: '#1C1917',
    accentColor: '#FEF08A',
    label: 'Emberforged Railbow'
  },
  wpn_crafted_singularity_ballista: {
    kind: 'ranged_recoil',
    duration: 0.28,
    primaryColor: '#38BDF8',
    secondaryColor: '#0F172A',
    accentColor: '#C084FC',
    label: 'Singularity Ballista'
  }
}

const DEFAULT_BEHAVIOR: WeaponVisualBehavior = {
  kind: 'ranged_recoil',
  duration: 0.2,
  primaryColor: '#38BDF8',
  secondaryColor: '#1E293B',
  accentColor: '#FFFFFF',
  label: 'Tactical Arm'
}

export function getWeaponVisualBehavior(weaponId: string): WeaponVisualBehavior {
  return WEAPON_BEHAVIORS[weaponId] || DEFAULT_BEHAVIOR
}

/**
 * Draw weapon geometry oriented along +X from grip/origin (0,0), scaled cleanly for world & box use.
 */
function drawWeaponGeometry(
  ctx: CanvasRenderingContext2D,
  weaponId: string,
  behavior: WeaponVisualBehavior,
  opts: { animTime: number; isLv5: boolean; flashStrength: number }
): void {
  const { primaryColor, secondaryColor, accentColor } = behavior
  const edge = opts.isLv5 ? '#FFD700' : primaryColor
  const glow = opts.isLv5 ? '#FEF9C3' : accentColor

  // Signature crafted silhouettes are deliberately unlike the standard weapon families.
  if (weaponId === 'wpn_crafted_astral_scourge') {
    const shaft = 34
    ctx.strokeStyle = '#0F172A'
    ctx.lineWidth = 5
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(-8, 1)
    ctx.lineTo(shaft, -1)
    ctx.stroke()
    ctx.strokeStyle = edge
    ctx.lineWidth = 2.3
    ctx.beginPath()
    ctx.moveTo(-8, 1)
    ctx.lineTo(shaft, -1)
    ctx.stroke()

    // Long star-crystal head with opposing barbs and a bright starheart.
    ctx.fillStyle = '#064E3B'
    ctx.strokeStyle = glow
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.moveTo(48, -1)
    ctx.lineTo(32, -9)
    ctx.lineTo(37, -2)
    ctx.lineTo(27, -5)
    ctx.lineTo(34, 0)
    ctx.lineTo(27, 5)
    ctx.lineTo(37, 2)
    ctx.lineTo(32, 9)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.arc(18, 0, 3.2, 0, Math.PI * 2)
    ctx.fill()
    for (const y of [-1, 1]) {
      ctx.fillStyle = edge
      ctx.beginPath()
      ctx.moveTo(8, y * 2)
      ctx.lineTo(15, y * 10)
      ctx.lineTo(19, y * 2)
      ctx.closePath()
      ctx.fill()
    }
    if (opts.flashStrength > 0.05) {
      ctx.save()
      ctx.globalAlpha = opts.flashStrength * 0.85
      ctx.strokeStyle = glow
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(54, -1)
      ctx.lineTo(35, -13)
      ctx.lineTo(41, -1)
      ctx.lineTo(35, 11)
      ctx.closePath()
      ctx.stroke()
      ctx.fillStyle = '#FFFFFF'
      ctx.beginPath()
      ctx.arc(18, 0, 5.2, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
    return
  }

  if (weaponId === 'wpn_starheart_wisp') {
    // A short astral baton with a faceted starheart suspended inside its crescent frame.
    ctx.strokeStyle = secondaryColor
    ctx.lineWidth = 5
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(-8, 1)
    ctx.lineTo(27, -1)
    ctx.stroke()
    ctx.strokeStyle = edge
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(-7, 1)
    ctx.lineTo(30, -1)
    ctx.stroke()
    ctx.strokeStyle = glow
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(22, 0, 10, -1.12, 1.12)
    ctx.stroke()
    ctx.fillStyle = secondaryColor
    ctx.strokeStyle = edge
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.moveTo(40, 0)
    ctx.lineTo(27, -9)
    ctx.lineTo(31, -2)
    ctx.lineTo(23, 0)
    ctx.lineTo(31, 2)
    ctx.lineTo(27, 9)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.arc(22, 0, opts.isLv5 ? 4.2 : 3.2, 0, Math.PI * 2)
    ctx.fill()
    if (opts.flashStrength > 0.05) {
      ctx.globalAlpha = opts.flashStrength * 0.75
      ctx.fillStyle = glow
      ctx.beginPath()
      ctx.arc(22, 0, 8, 0, Math.PI * 2)
      ctx.fill()
    }
    return
  }

  if (weaponId === 'wpn_crafted_prismstorm_lance') {
    // A telescoping plasma shaft framed by a faceted emerald prism and rotating guard.
    ctx.strokeStyle = secondaryColor
    ctx.lineWidth = 5
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(-7, 0)
    ctx.lineTo(37, 0)
    ctx.stroke()
    ctx.strokeStyle = edge
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(-6, 0)
    ctx.lineTo(44, 0)
    ctx.stroke()
    ctx.strokeStyle = glow
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(11, -8)
    ctx.lineTo(11, 8)
    ctx.moveTo(7, -5)
    ctx.lineTo(15, 5)
    ctx.stroke()
    ctx.fillStyle = secondaryColor
    ctx.strokeStyle = glow
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(53, 0)
    ctx.lineTo(39, -8)
    ctx.lineTo(43, -2)
    ctx.lineTo(34, 0)
    ctx.lineTo(43, 2)
    ctx.lineTo(39, 8)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.arc(23, 0, 3.5, 0, Math.PI * 2)
    ctx.fill()
    if (opts.flashStrength > 0.05) {
      ctx.save()
      ctx.globalAlpha = opts.flashStrength * 0.85
      ctx.fillStyle = glow
      ctx.beginPath()
      ctx.arc(54, 0, 6 + opts.flashStrength * 4, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
    return
  }

  if (weaponId === 'wpn_crafted_astral_tempest') {
    // Broad three-pronged pike head over a dark gravitational haft.
    ctx.strokeStyle = '#0F172A'
    ctx.lineWidth = 5.5
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(-8, 1)
    ctx.lineTo(34, -1)
    ctx.stroke()
    ctx.strokeStyle = edge
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.moveTo(-8, 1)
    ctx.lineTo(38, -1)
    ctx.stroke()
    ctx.fillStyle = secondaryColor
    ctx.strokeStyle = glow
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(53, 0)
    ctx.lineTo(37, -13)
    ctx.lineTo(41, -4)
    ctx.lineTo(26, -8)
    ctx.lineTo(34, 0)
    ctx.lineTo(26, 8)
    ctx.lineTo(41, 4)
    ctx.lineTo(37, 13)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.strokeStyle = '#C4B5FD'
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.arc(19, 0, 6, -Math.PI * 0.8, Math.PI * 0.8)
    ctx.stroke()
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.arc(19, 0, 2.6, 0, Math.PI * 2)
    ctx.fill()
    if (opts.flashStrength > 0.05) {
      ctx.save()
      ctx.globalAlpha = opts.flashStrength * 0.85
      ctx.strokeStyle = '#FDE047'
      ctx.lineWidth = 2.2
      ctx.beginPath()
      ctx.arc(19, 0, 10 + opts.flashStrength * 4, 0, Math.PI * 2)
      ctx.stroke()
      ctx.fillStyle = '#E0F2FE'
      ctx.beginPath()
      ctx.arc(54, 0, 6 + opts.flashStrength * 4, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
    return
  }

  if (weaponId === 'wpn_crafted_aegis_commander') {
    // Command carbine: offset stock, compact receiver, redline capacitor and twin barrel.
    ctx.fillStyle = secondaryColor
    ctx.strokeStyle = edge
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.moveTo(-8, -4)
    ctx.lineTo(8, -5)
    ctx.lineTo(17, -3)
    ctx.lineTo(17, 4)
    ctx.lineTo(8, 6)
    ctx.lineTo(-8, 3)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#1E293B'
    ctx.fillRect(15, -3, 17, 2.2)
    ctx.fillRect(15, 1, 17, 2.2)
    ctx.strokeStyle = glow
    ctx.lineWidth = 1.4
    ctx.strokeRect(15, -3, 17, 2.2)
    ctx.strokeRect(15, 1, 17, 2.2)
    ctx.fillStyle = edge
    ctx.beginPath()
    ctx.roundRect(1, -10, 9, 5, 2)
    ctx.fill()
    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.arc(9, 0, 2.7, 0, Math.PI * 2)
    ctx.fill()
    if (opts.flashStrength > 0.05) {
      ctx.save()
      ctx.globalAlpha = opts.flashStrength * 0.9
      ctx.fillStyle = '#FCA5A5'
      ctx.beginPath()
      ctx.arc(34, 0, 5 + opts.flashStrength * 4, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
    return
  }

  if (weaponId === 'wpn_crafted_emerald_prism_monarch') {
    // Monarch's asymmetric crystal glaive with a segmented emerald grip.
    ctx.strokeStyle = '#064E3B'
    ctx.lineWidth = 4.5
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(-8, 2)
    ctx.lineTo(27, -1)
    ctx.stroke()
    ctx.strokeStyle = edge
    ctx.lineWidth = 1.6
    for (let x = 0; x < 17; x += 5) {
      ctx.beginPath()
      ctx.moveTo(x, -3)
      ctx.lineTo(x + 3, 2)
      ctx.stroke()
    }
    ctx.fillStyle = secondaryColor
    ctx.strokeStyle = glow
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(28, -2)
    ctx.quadraticCurveTo(43, -5, 50, -15)
    ctx.quadraticCurveTo(48, -1, 35, 2)
    ctx.lineTo(50, 14)
    ctx.quadraticCurveTo(38, 9, 28, 2)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.moveTo(40, -1)
    ctx.lineTo(45, -7)
    ctx.lineTo(43, 0)
    ctx.lineTo(47, 7)
    ctx.closePath()
    ctx.fill()
    if (opts.flashStrength > 0.05) {
      ctx.save()
      ctx.globalAlpha = opts.flashStrength * 0.85
      ctx.strokeStyle = '#6EE7B7'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(41, 0, 12 + opts.flashStrength * 4, -1.1, 1.1)
      ctx.stroke()
      ctx.restore()
    }
    return
  }

  if (weaponId === 'wpn_crafted_astral_vortex_colossus') {
    // Heavy twin-rail gravity driver with a captured singularity between its jaws.
    ctx.fillStyle = secondaryColor
    ctx.strokeStyle = edge
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.roundRect(-7, -9, 27, 18, 4)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#020617'
    ctx.fillRect(17, -7, 22, 4)
    ctx.fillRect(17, 3, 22, 4)
    ctx.strokeStyle = glow
    ctx.lineWidth = 1.5
    ctx.strokeRect(17, -7, 22, 4)
    ctx.strokeRect(17, 3, 22, 4)
    ctx.fillStyle = '#020617'
    ctx.beginPath()
    ctx.arc(16, 0, 6, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = glow
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.ellipse(16, 0, 10, 4, opts.animTime * 2.4, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.arc(16, 0, 2.3, 0, Math.PI * 2)
    ctx.fill()
    if (opts.flashStrength > 0.05) {
      ctx.save()
      ctx.globalAlpha = opts.flashStrength * 0.85
      ctx.fillStyle = '#7DD3FC'
      ctx.beginPath()
      ctx.arc(40, 0, 7 + opts.flashStrength * 5, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
    return
  }

  if (weaponId === 'wpn_crafted_solar_void_reaper') {
    // Eclipse-forged polearm scythe: twin solar-magma & void-violet crescents anchored by a captured eclipse core.
    const flare = opts.isLv5 ? '#FEF08A' : glow

    // Twin-pronged void counterweight pommel + ember core
    ctx.fillStyle = '#0F172A'
    ctx.strokeStyle = '#A855F7'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(-14, 2)
    ctx.lineTo(-8, -3.5)
    ctx.lineTo(-4, 1.5)
    ctx.lineTo(-9, 6.5)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = '#F97316'
    ctx.beginPath()
    ctx.arc(-9, 1.5, 1.8, 0, Math.PI * 2)
    ctx.fill()

    // Heavy obsidian-violet polearm shaft with molten gold spine inlays
    ctx.strokeStyle = '#0F172A'
    ctx.lineWidth = 4.6
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(-8, 1.5)
    ctx.lineTo(35, -1.5)
    ctx.stroke()

    ctx.strokeStyle = '#A855F7'
    ctx.lineWidth = 2.6
    ctx.beginPath()
    ctx.moveTo(-7, 2)
    ctx.lineTo(34, -1)
    ctx.stroke()

    ctx.strokeStyle = flare
    ctx.lineWidth = 1.3
    ctx.beginPath()
    ctx.moveTo(-3, 1.2)
    ctx.lineTo(29, -1.2)
    ctx.stroke()

    // Opposing Void-Violet sickle counter-hook under the collar
    ctx.fillStyle = '#1E1B4B'
    ctx.strokeStyle = '#E879F9'
    ctx.lineWidth = 1.7
    ctx.beginPath()
    ctx.moveTo(29, 1)
    ctx.quadraticCurveTo(41, 10, 21, 15.5)
    ctx.quadraticCurveTo(30, 8, 25, 1.5)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // Massive sweeping Solar-Magma Greatblade with notched inner fangs
    ctx.fillStyle = '#1E1B4B'
    ctx.strokeStyle = '#F97316'
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.moveTo(33, -2.5)
    ctx.quadraticCurveTo(49, -16, 11, -28)
    ctx.quadraticCurveTo(24, -20, 20, -14.5)
    ctx.lineTo(25, -13.5)
    ctx.quadraticCurveTo(28, -8, 28, 0.5)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // Molten orange inner plasma bevel along the greatblade
    ctx.strokeStyle = '#FB923C'
    ctx.lineWidth = 2.6
    ctx.beginPath()
    ctx.moveTo(35, -4)
    ctx.quadraticCurveTo(46, -15.5, 14, -26.5)
    ctx.stroke()

    // Incandescent solar-gold outer cutting edge
    ctx.strokeStyle = flare
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(34, -3)
    ctx.quadraticCurveTo(49, -16, 11, -28)
    ctx.stroke()

    // Captured Eclipse Singularity core at the reaper collar
    ctx.fillStyle = '#020617'
    ctx.strokeStyle = '#F97316'
    ctx.lineWidth = 2.1
    ctx.beginPath()
    ctx.arc(32, -1.5, 4.6, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()

    // Orbiting void accretion ellipse around the eclipse core
    ctx.strokeStyle = '#E879F9'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.ellipse(32, -1.5, 8.2, 3.1, opts.animTime * 3.4 + 0.45, 0, Math.PI * 2)
    ctx.stroke()

    ctx.fillStyle = '#FEF9C3'
    ctx.beginPath()
    ctx.arc(32, -1.5, 1.8, 0, Math.PI * 2)
    ctx.fill()

    if (opts.flashStrength > 0.05) {
      ctx.save()
      ctx.globalAlpha = opts.flashStrength * 0.85
      ctx.strokeStyle = '#F97316'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.arc(24, -6, 22 + opts.flashStrength * 5, -1.85, 0.35)
      ctx.stroke()
      ctx.strokeStyle = '#C084FC'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(24, -6, 17 + opts.flashStrength * 4, -1.7, 0.55)
      ctx.stroke()
      ctx.restore()
    }
    return
  }

  // 1. Katana / Precision Blades (Muramasa, Arc Slash, Crimson Edge)
  if (
    weaponId === 'wpn_muramasa' ||
    weaponId === 'upg_12' ||
    weaponId === 'wpn_crimson_railblade'
  ) {
    const isMuramasa = weaponId === 'wpn_muramasa'
    const bladeLen = isMuramasa ? 44 : weaponId === 'wpn_crimson_railblade' ? 33 : 30
    // Handle + pommel
    ctx.fillStyle = '#0F172A'
    ctx.strokeStyle = edge
    ctx.lineWidth = 1.4
    ctx.fillRect(-6, -2.2, 10, 4.4)
    ctx.strokeRect(-6, -2.2, 10, 4.4)

    // Tsuba handguard (spiked Calamity ring guard on Muramasa)
    ctx.fillStyle = opts.isLv5 ? '#FFD700' : isMuramasa ? '#FF1E56' : '#F43F5E'
    ctx.fillRect(3.5, isMuramasa ? -7.5 : -6, 3.2, isMuramasa ? 15 : 12)

    if (isMuramasa) {
      // Crimson plasma aura along blade edge
      ctx.strokeStyle = 'rgba(255, 30, 86, 0.55)'
      ctx.lineWidth = 5.5
      ctx.beginPath()
      ctx.moveTo(7, -2.8)
      ctx.quadraticCurveTo(bladeLen * 0.65, -5.6, bladeLen + 2, -1)
      ctx.stroke()
    }

    // Curved katana blade spine + glowing edge
    ctx.fillStyle = isMuramasa ? '#3B0712' : secondaryColor
    ctx.strokeStyle = isMuramasa ? '#FF2E63' : edge
    ctx.lineWidth = isMuramasa ? 2.6 : 2.2
    ctx.beginPath()
    ctx.moveTo(6.5, -2.5)
    ctx.quadraticCurveTo(bladeLen * 0.65, -4.8, bladeLen, -1)
    ctx.lineTo(bladeLen - 4, 2.8)
    ctx.quadraticCurveTo(bladeLen * 0.6, 1.5, 6.5, 2)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // Incandescent razor highlight
    ctx.strokeStyle = isMuramasa ? '#FFF1F2' : glow
    ctx.lineWidth = isMuramasa ? 1.9 : 1.5
    ctx.beginPath()
    ctx.moveTo(8, -2.2)
    ctx.quadraticCurveTo(bladeLen * 0.65, -4.5, bladeLen, -1)
    ctx.stroke()
    return
  }

  if (weaponId === 'wpn_void_reaper') {
    const flare = opts.isLv5 ? '#FDE047' : glow

    // Spiked abyssal counterweight pommel
    ctx.fillStyle = '#090B1A'
    ctx.strokeStyle = '#A855F7'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(-14, 2.5)
    ctx.lineTo(-8, -3.5)
    ctx.lineTo(-4, 1.5)
    ctx.lineTo(-9, 6.5)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // Heavy obsidian-violet reaper polearm shaft + neon mana spine
    ctx.strokeStyle = '#0F172A'
    ctx.lineWidth = 4.6
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(-8, 1.5)
    ctx.lineTo(35, -1.5)
    ctx.stroke()

    ctx.strokeStyle = '#9333EA'
    ctx.lineWidth = 2.4
    ctx.beginPath()
    ctx.moveTo(-7, 2)
    ctx.lineTo(33, -1)
    ctx.stroke()

    ctx.strokeStyle = flare
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(-2, 1.2)
    ctx.lineTo(29, -1.2)
    ctx.stroke()

    // Short lower shadow hook under collar
    ctx.fillStyle = '#1E1B4B'
    ctx.strokeStyle = '#C084FC'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(29, 1)
    ctx.quadraticCurveTo(39, 8.5, 22, 13.5)
    ctx.quadraticCurveTo(29, 7, 25, 1.5)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // Sweeping Abyssal Void Greatblade with twin inner fangs
    ctx.fillStyle = '#0B0F24'
    ctx.strokeStyle = '#A855F7'
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.moveTo(33, -2.5)
    ctx.quadraticCurveTo(48, -15, 12, -26.5)
    ctx.quadraticCurveTo(25, -18.5, 20.5, -13.5)
    ctx.lineTo(26, -12.5)
    ctx.quadraticCurveTo(29, -7, 28, 0.5)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // Glowing violet inner bevel + incandescent outer razor edge
    ctx.strokeStyle = '#C084FC'
    ctx.lineWidth = 2.4
    ctx.beginPath()
    ctx.moveTo(35, -4)
    ctx.quadraticCurveTo(45, -14.5, 15, -25)
    ctx.stroke()

    ctx.strokeStyle = flare
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(34, -3)
    ctx.quadraticCurveTo(48, -15, 12, -26.5)
    ctx.stroke()

    // Suspended black-hole singularity core at the reaper collar
    ctx.fillStyle = '#03040B'
    ctx.strokeStyle = '#A855F7'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(32, -1.5, 4.4, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()

    ctx.strokeStyle = '#F0ABFC'
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.ellipse(32, -1.5, 7.8, 2.9, opts.animTime * 3.1 - 0.4, 0, Math.PI * 2)
    ctx.stroke()

    ctx.fillStyle = '#F5D0FE'
    ctx.beginPath()
    ctx.arc(32, -1.5, 1.7, 0, Math.PI * 2)
    ctx.fill()

    if (opts.flashStrength > 0.05) {
      ctx.save()
      ctx.globalAlpha = opts.flashStrength * 0.85
      ctx.strokeStyle = flare
      ctx.lineWidth = 2.8
      ctx.beginPath()
      ctx.arc(24, -6, 21 + opts.flashStrength * 5, -1.85, 0.4)
      ctx.stroke()
      ctx.strokeStyle = '#A855F7'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(24, -6, 16 + opts.flashStrength * 4, -1.7, 0.55)
      ctx.stroke()
      ctx.restore()
    }
    return
  }

  // 2. Scythes (Grim Reaper Soul Harvester)
  if (weaponId === 'wpn_grim_reaper') {
    const shaftLen = 34
    // Dark metal shaft
    ctx.strokeStyle = '#E2E8F0'
    ctx.lineWidth = 3.2
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(-6, 1)
    ctx.lineTo(shaftLen, -1)
    ctx.stroke()

    ctx.strokeStyle = edge
    ctx.lineWidth = 1.6
    ctx.stroke()

    // Curved crescent scythe blade perpendicular from tip
    ctx.fillStyle = secondaryColor
    ctx.strokeStyle = edge
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(shaftLen - 4, -2)
    ctx.quadraticCurveTo(shaftLen + 8, -16, shaftLen - 11, -21)
    ctx.quadraticCurveTo(shaftLen - 2, -11, shaftLen - 5, 2)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // Razor edge highlight + soul core jewel
    ctx.strokeStyle = glow
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.moveTo(shaftLen - 2, -3)
    ctx.quadraticCurveTo(shaftLen + 7, -15, shaftLen - 10, -20)
    ctx.stroke()

    ctx.fillStyle = edge
    ctx.beginPath()
    ctx.arc(shaftLen - 2, -1, 3.3, 0, Math.PI * 2)
    ctx.fill()
    return
  }

  // 3. Heavy Hammer (Nova Shock Hammer)
  if (weaponId === 'wpn_nova_hammer') {
    ctx.strokeStyle = '#94A3B8'
    ctx.lineWidth = 3.6
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(-5, 0)
    ctx.lineTo(24, 0)
    ctx.stroke()

    // Twin anvil hammer head
    ctx.fillStyle = secondaryColor
    ctx.strokeStyle = edge
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.roundRect(18, -12, 11, 24, 3)
    ctx.fill()
    ctx.stroke()

    // Impact glow face
    ctx.fillStyle = glow
    ctx.fillRect(20, -9, 7, 4)
    ctx.fillRect(20, 5, 7, 4)
    return
  }

  // 4. Solar Flare Flail (Chain handle + Spiked Mace Head)
  if (weaponId === 'wpn_solar_flail') {
    // Handle grip
    ctx.fillStyle = secondaryColor
    ctx.strokeStyle = '#FDBA74'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.roundRect(-5, -2.5, 14, 5, 2)
    ctx.fill()
    ctx.stroke()

    // Short taut chain link
    ctx.strokeStyle = glow
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(9, 0)
    ctx.lineTo(19, 0)
    ctx.stroke()

    // Spiked Solar Mace orb
    const cx = 25
    const r = 8
    ctx.fillStyle = edge
    ctx.strokeStyle = glow
    ctx.lineWidth = 1.6
    ctx.beginPath()
    for (let s = 0; s < 12; s++) {
      const a = (s / 12) * Math.PI * 2 + opts.animTime * 4
      const sr = s % 2 === 0 ? r * 1.25 : r * 0.65
      const px = cx + Math.cos(a) * sr
      const py = Math.sin(a) * sr
      if (s === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = '#FEF9C3'
    ctx.beginPath()
    ctx.arc(cx, 0, 3.2, 0, Math.PI * 2)
    ctx.fill()
    return
  }

  // 5. Spears / Javelins (Astral Javelin)
  if (weaponId === 'upg_a2_03') {
    ctx.strokeStyle = '#065F46'
    ctx.lineWidth = 2.8
    ctx.beginPath()
    ctx.moveTo(-8, 0)
    ctx.lineTo(24, 0)
    ctx.stroke()

    ctx.fillStyle = edge
    ctx.strokeStyle = glow
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(37, 0)
    ctx.lineTo(21, -5.5)
    ctx.lineTo(24, 0)
    ctx.lineTo(21, 5.5)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    return
  }

  // 6. Spinning Discs / Glaives / Sawblades (Storm Glaive, Bouncing Sawblade, Prism Blades)
  if (
    weaponId === 'wpn_storm_glaive' ||
    weaponId === 'upg_05' ||
    weaponId === 'upg_a2_05'
  ) {
    ctx.save()
    ctx.translate(14, 0)
    ctx.rotate(opts.animTime * 7)
    const blades = weaponId === 'wpn_storm_glaive' ? 3 : weaponId === 'upg_a2_05' ? 4 : 8
    ctx.fillStyle = secondaryColor
    ctx.strokeStyle = edge
    ctx.lineWidth = 1.8
    ctx.beginPath()
    for (let i = 0; i < blades * 2; i++) {
      const a = (i / (blades * 2)) * Math.PI * 2
      const r = i % 2 === 0 ? 11.5 : 4.8
      const px = Math.cos(a) * r
      const py = Math.sin(a) * r
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.arc(0, 0, 3.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
    return
  }

  // 7. Sniper / Railcannon / Plasma Lance / Prism Cannon (long precision barrels)
  if (
    weaponId === 'wpn_phantom_sniper' ||
    weaponId === 'wpn_plasma_lance' ||
    weaponId === 'wpn_cryo_railgun' ||
    weaponId === 'wpn_pulse_carbine' ||
    weaponId === 'wpn_astral_prism_cannon'
  ) {
    const barrelLen =
      weaponId === 'wpn_phantom_sniper'
        ? 34
        : weaponId === 'wpn_plasma_lance' || weaponId === 'wpn_astral_prism_cannon'
          ? 32
          : 27
    // Stock & body
    ctx.fillStyle = secondaryColor
    ctx.strokeStyle = edge
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.roundRect(-4, -3.5, 16, 7, 2)
    ctx.fill()
    ctx.stroke()

    // Twin magnetic rails
    ctx.fillStyle = '#0F172A'
    ctx.fillRect(10, -3.2, barrelLen - 10, 2.2)
    ctx.fillRect(10, 1, barrelLen - 10, 2.2)
    ctx.strokeStyle = edge
    ctx.lineWidth = 1.3
    ctx.strokeRect(10, -3.2, barrelLen - 10, 2.2)
    ctx.strokeRect(10, 1, barrelLen - 10, 2.2)

    // Glowing plasma core strip
    ctx.fillStyle = glow
    ctx.fillRect(11, -0.8, barrelLen - 12, 1.6)

    // Optic scope for sniper
    if (weaponId === 'wpn_phantom_sniper') {
      ctx.fillStyle = '#F43F5E'
      ctx.fillRect(3, -6.2, 10, 2.5)
    }

    if (opts.flashStrength > 0.05) {
      ctx.fillStyle = glow
      ctx.globalAlpha = opts.flashStrength
      ctx.beginPath()
      ctx.arc(barrelLen + 2, 0, 5 + opts.flashStrength * 4, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 1
    }
    return
  }

  // 7b. Celestial Starbow & crafted railbows/ballistas (curved luminous bowstave + prism string & radiant arrow)
  if (
    weaponId === 'wpn_celestial_seraph_bow' ||
    weaponId === 'wpn_crafted_ember_railbow' ||
    weaponId === 'wpn_crafted_singularity_ballista'
  ) {
    ctx.strokeStyle = edge
    ctx.lineWidth = 3.2
    ctx.beginPath()
    ctx.arc(-2, 0, 22, -1.25, 1.25)
    ctx.stroke()

    ctx.strokeStyle = glow
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.moveTo(Math.cos(-1.25) * 22 - 2, Math.sin(-1.25) * 22)
    ctx.lineTo(1, 0)
    ctx.lineTo(Math.cos(1.25) * 22 - 2, Math.sin(1.25) * 22)
    ctx.stroke()

    ctx.strokeStyle = '#FFFFFF'
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.moveTo(1, 0)
    ctx.lineTo(29, 0)
    ctx.stroke()

    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.moveTo(35, 0)
    ctx.lineTo(25, -4.5)
    ctx.lineTo(27, 0)
    ctx.lineTo(25, 4.5)
    ctx.closePath()
    ctx.fill()
    return
  }

  // 7c. Chrono Halberds, Warden Eclipse-Staff, Judgment Horizon, Eventide Celestial Edge, Sovereign Requiem & Arcane Staffs/Tomes
  if (
    weaponId === 'wpn_chrono_halberd' ||
    weaponId === 'wpn_crafted_temporal_sentinel' ||
    weaponId === 'wpn_crafted_chronos_warden' ||
    weaponId === 'wpn_celestial_judgment' ||
    weaponId === 'wpn_crafted_chronos_oblivion' ||
    weaponId === 'wpn_crafted_eternity_sovereign' ||
    weaponId === 'wpn_arcane_prism_tome' ||
    weaponId === 'wpn_solar_astrolabe_staff' ||
    weaponId === 'wpn_abyssal_comet_scepter' ||
    weaponId === 'wpn_crafted_starforge_grimoire'
  ) {
    ctx.strokeStyle = secondaryColor
    ctx.lineWidth = 4
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(-10, 1)
    ctx.lineTo(32, -1)
    ctx.stroke()

    ctx.strokeStyle = edge
    ctx.lineWidth = 2
    ctx.stroke()

    // Sweeping celestial/chronometric head blade
    ctx.fillStyle = secondaryColor
    ctx.strokeStyle = edge
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(26, -2)
    ctx.quadraticCurveTo(44, -14, 24, -22)
    ctx.quadraticCurveTo(28, -9, 24, 1)
    ctx.lineTo(42, 4)
    ctx.quadraticCurveTo(31, 9, 23, 3)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // Singularity / prism jewel at collar
    ctx.fillStyle = '#020617'
    ctx.beginPath()
    ctx.arc(28, -1, 5.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = glow
    ctx.lineWidth = 1.8
    ctx.stroke()

    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.arc(28, -1, 2.2, 0, Math.PI * 2)
    ctx.fill()
    return
  }

  // 8. Gatling / Heavy Launchers / Scattergun / Flamethrower
  if (
    weaponId === 'wpn_chrono_gatling' ||
    weaponId === 'upg_02' ||
    weaponId === 'wpn_celestial_swarm' ||
    weaponId === 'wpn_bent_launcher' ||
    weaponId === 'upg_16' ||
    weaponId === 'upg_10' ||
    weaponId === 'upg_20'
  ) {
    // Bulky receiver housing
    ctx.fillStyle = secondaryColor
    ctx.strokeStyle = edge
    ctx.lineWidth = 1.7
    ctx.beginPath()
    ctx.roundRect(-3, -5, 19, 10, 2.5)
    ctx.fill()
    ctx.stroke()

    if (weaponId === 'wpn_chrono_gatling') {
      // Multi-barrel rotary cluster
      const jitter = Math.sin(opts.animTime * 40) * 1.4
      ctx.fillStyle = '#1E293B'
      ctx.strokeStyle = edge
      ctx.lineWidth = 1.2
      ctx.fillRect(15, -4 + jitter * 0.4, 13, 2.3)
      ctx.fillRect(15, -1.1, 14, 2.2)
      ctx.fillRect(15, 1.8 - jitter * 0.4, 13, 2.3)
      ctx.strokeRect(15, -4 + jitter * 0.4, 13, 2.3)
      ctx.strokeRect(15, 1.8 - jitter * 0.4, 13, 2.3)
    } else if (weaponId === 'upg_10') {
      // Flamethrower nozzle + live pilot flame
      ctx.fillStyle = '#475569'
      ctx.fillRect(15, -2.5, 11, 5)
      ctx.fillStyle = '#F97316'
      ctx.beginPath()
      ctx.arc(28, 0, 3.8 + Math.sin(opts.animTime * 22) * 1.2, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#FEF08A'
      ctx.beginPath()
      ctx.arc(27, 0, 2, 0, Math.PI * 2)
      ctx.fill()
    } else {
      // Wide cannon / launcher barrel
      ctx.fillStyle = edge
      ctx.fillRect(15, -3.5, 10, 7)
      ctx.fillStyle = glow
      ctx.fillRect(22, -2, 3, 4)
    }

    if (opts.flashStrength > 0.05) {
      ctx.fillStyle = glow
      ctx.globalAlpha = opts.flashStrength
      ctx.beginPath()
      ctx.arc(29, 0, 5.5 + opts.flashStrength * 4, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 1
    }
    return
  }

  // 9. Pistols (Dual Kinetic Pistols, Rusty Scrap Blaster)
  if (weaponId === 'upg_13' || weaponId === 'wpn_rusty_pistol') {
    ctx.fillStyle = secondaryColor
    ctx.strokeStyle = edge
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.roundRect(0, -3, 18, 5.5, 1.5)
    ctx.fill()
    ctx.stroke()

    // Pistol grip
    ctx.fillRect(0, 2, 5, 5)
    ctx.fillStyle = glow
    ctx.fillRect(14, -2, 4, 2)

    if (opts.flashStrength > 0.05) {
      ctx.fillStyle = glow
      ctx.globalAlpha = opts.flashStrength
      ctx.beginPath()
      ctx.arc(20, -0.5, 4 + opts.flashStrength * 3, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 1
    }
    return
  }

  // 10. Tempest Sphere / Void Singularity / Inferno / Frost / Cryo / Tesla / Beams / Staffs
  if (weaponId === 'wpn_tempest_sphere' || weaponId === 'upg_17' || weaponId === 'upg_a2_06') {
    const cx = 16
    const orbR = weaponId === 'wpn_tempest_sphere' ? 8.5 : 7
    // Floating crackling sphere catalyst
    ctx.fillStyle = secondaryColor
    ctx.strokeStyle = edge
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(cx, 0, orbR, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()

    // Orbiting energy ring
    ctx.strokeStyle = glow
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.ellipse(
      cx,
      0,
      orbR * 1.45,
      orbR * 0.52,
      opts.animTime * 4,
      0,
      Math.PI * 2
    )
    ctx.stroke()

    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.arc(cx, 0, orbR * 0.42, 0, Math.PI * 2)
    ctx.fill()
    return
  }

  // Default Staff / Coil / Emitter (Chain Tesla, Orbital Laser, Abyss Beam, Permafrost, Vampiric, etc.)
  ctx.strokeStyle = secondaryColor
  ctx.lineWidth = 3
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(-4, 0)
  ctx.lineTo(18, 0)
  ctx.stroke()

  ctx.strokeStyle = edge
  ctx.lineWidth = 1.6
  ctx.stroke()

  // Emitter crystal / prism head
  ctx.fillStyle = edge
  ctx.strokeStyle = glow
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(26, 0)
  ctx.lineTo(19, -5.5)
  ctx.lineTo(14, 0)
  ctx.lineTo(19, 5.5)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  if (opts.flashStrength > 0.05) {
    ctx.fillStyle = glow
    ctx.globalAlpha = opts.flashStrength
    ctx.beginPath()
    ctx.arc(21, 0, 7 + opts.flashStrength * 4, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1
  }
}

/**
 * Draw an actively held/mounted weapon on the player operative in world space.
 * Coordinates expect `ctx` already translated to player screen center `(cx, cy)`.
 */
export function drawWorldWeaponSprite(
  ctx: CanvasRenderingContext2D,
  opts: WorldWeaponDrawOptions
): void {
  const behavior = getWeaponVisualBehavior(opts.weaponId)
  const scale = opts.scale ?? 1
  const animTime = opts.animTime ?? 0
  const p = Math.max(0, Math.min(1, opts.actionProgress))
  const parity = opts.swingParity ?? 1
  const isLv5 = Boolean(opts.isLv5)

  let renderAngle = opts.aimAngle
  let offsetX = 12 * scale
  let offsetY = 5 * scale
  let flashStrength = 0

  if (behavior.kind === 'melee_swing') {
    const isVoidScythe =
      opts.weaponId === 'wpn_void_reaper' || opts.weaponId === 'wpn_crafted_solar_void_reaper'
    const isMuramasa = opts.weaponId === 'wpn_muramasa'
    if (p > 0) {
      // Smooth wide slash sweep across front arc (extra-wide reaper reap for Void Scythes & Muramasa)
      const ease = 1 - Math.pow(1 - p, isMuramasa ? 2.2 : 2)
      const halfArc = isVoidScythe ? 1.62 : isMuramasa ? 1.48 : 1.25
      const sweep = -halfArc + ease * halfArc * 2
      renderAngle = opts.aimAngle + sweep * parity
      offsetX = (isVoidScythe ? 16 : 14) * scale
      offsetY = 0
      flashStrength = Math.sin(p * Math.PI)
    } else {
      renderAngle = opts.aimAngle + (isVoidScythe ? 0.68 : isMuramasa ? 0.72 : 0.55) * parity
      offsetX = 10 * scale
      offsetY = 7 * scale * parity
    }
  } else if (behavior.kind === 'hammer_swing') {
    if (p > 0) {
      const slamCurve = Math.sin(p * Math.PI)
      renderAngle = opts.aimAngle + (-1.1 + p * 2.2) * parity
      offsetX = (14 + slamCurve * 6) * scale
      offsetY = 0
      flashStrength = slamCurve
    } else {
      renderAngle = opts.aimAngle + 0.65
      offsetX = 9 * scale
      offsetY = 9 * scale
    }
  } else if (behavior.kind === 'flail_whip') {
    if (p > 0) {
      const snap = Math.sin(p * Math.PI)
      renderAngle = opts.aimAngle + Math.sin(p * Math.PI * 2) * 0.45
      offsetX = (12 + snap * 10) * scale
      offsetY = 0
      flashStrength = snap
    } else {
      renderAngle = opts.aimAngle + Math.sin(animTime * 4) * 0.25
      offsetX = 11 * scale
      offsetY = 8 * scale
    }
  } else if (behavior.kind === 'spear_thrust') {
    if (p > 0) {
      const thrust = Math.sin(p * Math.PI)
      offsetX = (10 + thrust * 16) * scale
      offsetY = 3 * scale
      flashStrength = thrust
    }
  } else if (behavior.kind === 'ranged_recoil' || behavior.kind === 'gatling_spin') {
    if (p > 0) {
      const kick = Math.sin(p * Math.PI)
      offsetX = (11 - kick * 5.5) * scale
      flashStrength = Math.max(0, 1 - p * 1.4)
    }
  } else {
    // glaive_spin / catalyst_pulse / beam_emitter
    if (p > 0) {
      const pulse = Math.sin(p * Math.PI)
      offsetX = (13 + pulse * 4) * scale
      flashStrength = pulse
    }
  }

  ctx.save()
  ctx.rotate(renderAngle)
  ctx.translate(offsetX, offsetY)
  ctx.scale(scale, scale)

  // Subtle melee motion blur trail arc during swing (Muramasa renders its own bespoke blade-synced crescent)
  if (
    p > 0 &&
    opts.weaponId !== 'wpn_muramasa' &&
    (behavior.kind === 'melee_swing' || behavior.kind === 'hammer_swing')
  ) {
    const isVoidScythe =
      opts.weaponId === 'wpn_void_reaper' || opts.weaponId === 'wpn_crafted_solar_void_reaper'
    ctx.save()
    ctx.globalAlpha = Math.sin(p * Math.PI) * (isVoidScythe ? 0.65 : 0.45)
    ctx.strokeStyle = isLv5 ? '#FFD700' : behavior.primaryColor
    ctx.lineWidth = isVoidScythe ? 5.2 : 4
    ctx.beginPath()
    ctx.arc(0, 0, isVoidScythe ? 32 : 26, -0.6 * parity, 0.35 * parity, parity < 0)
    ctx.stroke()
    if (isVoidScythe) {
      ctx.strokeStyle = opts.weaponId === 'wpn_crafted_solar_void_reaper' ? '#C084FC' : '#F5D0FE'
      ctx.lineWidth = 2.4
      ctx.beginPath()
      ctx.arc(0, 0, 24, -0.45 * parity, 0.3 * parity, parity < 0)
      ctx.stroke()
    }
    ctx.restore()
  }

  drawWeaponGeometry(ctx, opts.weaponId, behavior, {
    animTime,
    isLv5,
    flashStrength: opts.showMuzzleFlash === false ? 0 : flashStrength
  })
  ctx.restore()
}

const ACCESSORY_COLORS: Record<
  string,
  { primary: string; secondary: string; accent: string; shape: 'armor' | 'boots' | 'coil' | 'orb' | 'crest' | 'visor' | 'magnet' | 'cross' | 'halo' | 'wing' | 'crown' | 'shield' | 'matrix' | 'harness' }
> = {
  acc_cracked_plating: { primary: '#9CA3AF', secondary: '#374151', accent: '#6B7280', shape: 'armor' },
  acc_lead_boots: { primary: '#F87171', secondary: '#44403C', accent: '#A8A29E', shape: 'boots' },
  acc_shorted_capacitor: { primary: '#F87171', secondary: '#450A0A', accent: '#FDE047', shape: 'coil' },
  acc_alloy_vest: { primary: '#E2E8F0', secondary: '#334155', accent: '#94A3B8', shape: 'armor' },
  acc_titanium_core: { primary: '#34D399', secondary: '#064E3B', accent: '#A7F3D0', shape: 'orb' },
  acc_flux_thrusters: { primary: '#34D399', secondary: '#0F172A', accent: '#38BDF8', shape: 'boots' },
  acc_magnet_array: { primary: '#38BDF8', secondary: '#1E3A8A', accent: '#FFD700', shape: 'magnet' },
  acc_overclock_coil: { primary: '#38BDF8', secondary: '#0F172A', accent: '#7DD3FC', shape: 'coil' },
  acc_crimson_amp: { primary: '#C084FC', secondary: '#3B0764', accent: '#FB7185', shape: 'crest' },
  acc_regen_matrix: { primary: '#FFD700', secondary: '#065F46', accent: '#34D399', shape: 'cross' },
  acc_aegis_plating: { primary: '#38BDF8', secondary: '#1E293B', accent: '#E0F2FE', shape: 'armor' },
  acc_chrono_accelerator: { primary: '#C084FC', secondary: '#1E1B4B', accent: '#00F0FF', shape: 'orb' },
  acc_berserker_crest: { primary: '#FFD700', secondary: '#7F1D1D', accent: '#FB7185', shape: 'crest' },
  acc_calamity_heart: { primary: '#FF2E63', secondary: '#18181B', accent: '#FDE047', shape: 'orb' },
  acc_targeting_visor: { primary: '#38BDF8', secondary: '#0F172A', accent: '#FF2E63', shape: 'visor' },
  acc_assassin_core: { primary: '#C084FC', secondary: '#1E1B4B', accent: '#FF2E63', shape: 'crest' },
  acc_crafted_omega_overlord: { primary: '#FF2E63', secondary: '#1F2937', accent: '#FDE047', shape: 'crown' },
  acc_crafted_astral_bastion_warden: { primary: '#F59E0B', secondary: '#451A03', accent: '#FEF3C7', shape: 'shield' },
  acc_crafted_solar_archon_seraph: { primary: '#FACC15', secondary: '#713F12', accent: '#FFF7AE', shape: 'halo' },
  acc_crafted_eclipse_aegis: { primary: '#FB923C', secondary: '#312E81', accent: '#E0F2FE', shape: 'cross' },
  acc_crafted_vortex_harness: { primary: '#38BDF8', secondary: '#0F172A', accent: '#E0F2FE', shape: 'harness' },
  acc_crafted_crucible_brute: { primary: '#F97316', secondary: '#431407', accent: '#FDE68A', shape: 'armor' },
  acc_crafted_cinder_crown: { primary: '#FB923C', secondary: '#7C2D12', accent: '#FEF08A', shape: 'crown' },
  acc_crafted_magma_artificer: { primary: '#FACC15', secondary: '#431407', accent: '#FDBA74', shape: 'matrix' },
  acc_crafted_searing_juggernaut: { primary: '#C2410C', secondary: '#292524', accent: '#FDBA74', shape: 'shield' },
  acc_crafted_furnace_leviathan: { primary: '#FDBA74', secondary: '#7C2D12', accent: '#FEF3C7', shape: 'wing' },
  acc_crafted_primordial_starforge: { primary: '#FDE047', secondary: '#7C2D12', accent: '#FFF7AE', shape: 'halo' },
  acc_quantum_overdrive: { primary: '#C084FC', secondary: '#1E1B4B', accent: '#67E8F9', shape: 'matrix' },
  acc_astral_crown: { primary: '#FF2E63', secondary: '#312E81', accent: '#FDE047', shape: 'crown' },
  acc_celestial_nexus: { primary: '#67E8F9', secondary: '#0F172A', accent: '#E879F9', shape: 'halo' },
  acc_crafted_void_tick_herald: { primary: '#A78BFA', secondary: '#1E1B4B', accent: '#38BDF8', shape: 'harness' },
  acc_crafted_parallax_ravager: { primary: '#E879F9', secondary: '#3B0764', accent: '#67E8F9', shape: 'crest' },
  acc_crafted_celestial_paradox: { primary: '#67E8F9', secondary: '#1E1B4B', accent: '#FDE047', shape: 'crown' },
  acc_crafted_eternity_halo: { primary: '#FDE047', secondary: '#090D1F', accent: '#E879F9', shape: 'halo' },
  // Tactical Relics
  rel_kinetic_capacitor: { primary: '#38BDF8', secondary: '#0F172A', accent: '#BAE6FD', shape: 'coil' },
  rel_starlight_aegis: { primary: '#C084FC', secondary: '#1E1B4B', accent: '#FEF08A', shape: 'shield' },
  rel_chrono_stasis: { primary: '#FFD700', secondary: '#1E1B4B', accent: '#67E8F9', shape: 'halo' },
  rel_void_sovereign: { primary: '#FF2E63', secondary: '#18181B', accent: '#E879F9', shape: 'crest' },
  rel_celestial_astrolabe: { primary: '#67E8F9', secondary: '#090D1F', accent: '#FDE047', shape: 'halo' },
  rel_summoner_conduit: { primary: '#34D399', secondary: '#0B1220', accent: '#C084FC', shape: 'halo' },
  rel_crafted_astral_continuum: { primary: '#67E8F9', secondary: '#1E1B4B', accent: '#A78BFA', shape: 'matrix' },
  rel_crafted_eternity_core: { primary: '#67E8F9', secondary: '#090D1F', accent: '#E879F9', shape: 'orb' },
  rel_crafted_sovereign_matrix: { primary: '#E879F9', secondary: '#090D1F', accent: '#FDE047', shape: 'matrix' }
}

function drawAccessoryGeometry(
  ctx: CanvasRenderingContext2D,
  itemId: string
): void {
  const cfg = ACCESSORY_COLORS[itemId] || {
    primary: '#38BDF8',
    secondary: '#1E293B',
    accent: '#E2E8F0',
    shape: 'orb' as const
  }

  ctx.save()
  if (cfg.shape === 'armor') {
    // Tactical chestplate silhouette
    ctx.fillStyle = cfg.secondary
    ctx.strokeStyle = cfg.primary
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.moveTo(-14, -14)
    ctx.lineTo(-5, -17)
    ctx.lineTo(0, -12)
    ctx.lineTo(5, -17)
    ctx.lineTo(14, -14)
    ctx.lineTo(17, -4)
    ctx.lineTo(12, 15)
    ctx.lineTo(0, 19)
    ctx.lineTo(-12, 15)
    ctx.lineTo(-17, -4)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // Core plate / crack accent
    ctx.strokeStyle = cfg.accent
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(-8, -3)
    ctx.lineTo(0, 3)
    ctx.lineTo(8, -3)
    ctx.stroke()
    if (itemId === 'acc_cracked_plating') {
      ctx.strokeStyle = '#EF4444'
      ctx.beginPath()
      ctx.moveTo(-6, -10)
      ctx.lineTo(1, -2)
      ctx.lineTo(-3, 7)
      ctx.stroke()
    }
  } else if (cfg.shape === 'boots') {
    // Twin angled armored combat boots + jet wake
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.translate(side * 8, side * 2)
      ctx.fillStyle = cfg.secondary
      ctx.strokeStyle = cfg.primary
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(-5, -13)
      ctx.lineTo(4, -13)
      ctx.lineTo(5, 3)
      ctx.lineTo(10, 7)
      ctx.lineTo(10, 12)
      ctx.lineTo(-6, 12)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()

      ctx.fillStyle = cfg.accent
      ctx.fillRect(-5, -7, 9, 3)
      ctx.restore()
    }
  } else if (cfg.shape === 'coil') {
    // High-voltage inductor coil cylinder
    ctx.fillStyle = cfg.secondary
    ctx.strokeStyle = cfg.primary
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.roundRect(-12, -16, 24, 32, 5)
    ctx.fill()
    ctx.stroke()

    ctx.strokeStyle = cfg.accent
    ctx.lineWidth = 2.2
    for (let r = -9; r <= 9; r += 6) {
      ctx.beginPath()
      ctx.moveTo(-10, r)
      ctx.lineTo(10, r)
      ctx.stroke()
    }
    ctx.fillStyle = cfg.accent
    ctx.beginPath()
    ctx.arc(0, -18, 3.5, 0, Math.PI * 2)
    ctx.fill()
  } else if (cfg.shape === 'magnet') {
    // Quantum Coin Magnet horseshoe coil
    ctx.strokeStyle = cfg.primary
    ctx.lineWidth = 7
    ctx.lineCap = 'butt'
    ctx.beginPath()
    ctx.arc(0, -2, 13, Math.PI, 0, false)
    ctx.stroke()
    ctx.fillStyle = cfg.secondary
    ctx.fillRect(-16.5, -2, 7, 14)
    ctx.fillRect(9.5, -2, 7, 14)
    ctx.fillStyle = cfg.accent
    ctx.fillRect(-16.5, 7, 7, 5)
    ctx.fillRect(9.5, 7, 7, 5)
  } else if (cfg.shape === 'cross') {
    // Bio-synth nanite hex core with cross
    ctx.fillStyle = cfg.secondary
    ctx.strokeStyle = cfg.primary
    ctx.lineWidth = 2.2
    ctx.beginPath()
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2
      const px = Math.cos(a) * 17
      const py = Math.sin(a) * 17
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = cfg.accent
    ctx.fillRect(-3.5, -10, 7, 20)
    ctx.fillRect(-10, -3.5, 20, 7)
  } else if (cfg.shape === 'visor') {
    // Sleek cybernetic targeting optics visor
    ctx.fillStyle = cfg.secondary
    ctx.strokeStyle = cfg.primary
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.moveTo(-19, -5)
    ctx.lineTo(0, -10)
    ctx.lineTo(19, -5)
    ctx.lineTo(15, 8)
    ctx.lineTo(3, 5)
    ctx.lineTo(-3, 5)
    ctx.lineTo(-15, 8)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = cfg.accent
    ctx.beginPath()
    ctx.arc(8, -1, 4.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = cfg.accent
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(-13, -1)
    ctx.lineTo(2, -1)
    ctx.stroke()
  } else if (cfg.shape === 'halo') {
    // Radiant relic: split circular halo with three floating solar facets.
    ctx.strokeStyle = cfg.secondary
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.arc(0, 0, 12, -Math.PI * 0.82, Math.PI * 0.82)
    ctx.stroke()
    ctx.strokeStyle = cfg.primary
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(0, 0, 17, Math.PI * 0.12, Math.PI * 0.88)
    ctx.stroke()
    ctx.fillStyle = cfg.accent
    for (const a of [-1.05, 0, 1.05]) {
      const x = Math.cos(a) * 17
      const y = Math.sin(a) * 17
      ctx.beginPath()
      ctx.moveTo(x, y - 4)
      ctx.lineTo(x + 4, y)
      ctx.lineTo(x, y + 4)
      ctx.lineTo(x - 4, y)
      ctx.closePath()
      ctx.fill()
    }
    ctx.fillStyle = cfg.primary
    ctx.beginPath()
    ctx.arc(0, 0, 5, 0, Math.PI * 2)
    ctx.fill()
  } else if (cfg.shape === 'wing') {
    // Paired vector fins, each with a bright heat channel and feathered tip.
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.scale(1, side)
      ctx.fillStyle = cfg.secondary
      ctx.strokeStyle = cfg.primary
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(-4, 2)
      ctx.quadraticCurveTo(-20, -2, -17, -18)
      ctx.lineTo(-5, -12)
      ctx.lineTo(2, -19)
      ctx.lineTo(3, -5)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      ctx.strokeStyle = cfg.accent
      ctx.lineWidth = 1.7
      ctx.beginPath()
      ctx.moveTo(-4, 0)
      ctx.lineTo(-15, -12)
      ctx.moveTo(-2, 2)
      ctx.lineTo(-8, -13)
      ctx.stroke()
      ctx.restore()
    }
  } else if (cfg.shape === 'crown') {
    // Forged crown with three rising prongs and an inset reactor jewel.
    ctx.fillStyle = cfg.secondary
    ctx.strokeStyle = cfg.primary
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.moveTo(-16, -7)
    ctx.lineTo(-11, 11)
    ctx.lineTo(11, 11)
    ctx.lineTo(16, -7)
    ctx.lineTo(7, -1)
    ctx.lineTo(1, -17)
    ctx.lineTo(-5, -3)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.strokeStyle = cfg.accent
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(-9, 5)
    ctx.lineTo(9, 5)
    ctx.stroke()
    ctx.fillStyle = cfg.accent
    ctx.beginPath()
    ctx.arc(0, 1, 3.2, 0, Math.PI * 2)
    ctx.fill()
  } else if (cfg.shape === 'shield') {
    // Layered kite shield with a reinforced center ridge.
    ctx.fillStyle = cfg.secondary
    ctx.strokeStyle = cfg.primary
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(0, -19)
    ctx.lineTo(15, -12)
    ctx.lineTo(13, 6)
    ctx.lineTo(0, 19)
    ctx.lineTo(-13, 6)
    ctx.lineTo(-15, -12)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.strokeStyle = cfg.accent
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(0, -13)
    ctx.lineTo(0, 13)
    ctx.moveTo(-8, -8)
    ctx.lineTo(0, -3)
    ctx.lineTo(8, -8)
    ctx.stroke()
    ctx.fillStyle = cfg.primary
    ctx.beginPath()
    ctx.arc(0, 0, 3.3, 0, Math.PI * 2)
    ctx.fill()
  } else if (cfg.shape === 'matrix') {
    // Forgemaster's hexagonal runic matrix with a glowing inner diamond.
    ctx.fillStyle = cfg.secondary
    ctx.strokeStyle = cfg.primary
    ctx.lineWidth = 2.2
    ctx.beginPath()
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2
      const r = i % 2 === 0 ? 18 : 15
      const x = Math.cos(a) * r
      const y = Math.sin(a) * r
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.strokeStyle = cfg.accent
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(0, -10)
    ctx.lineTo(9, 0)
    ctx.lineTo(0, 10)
    ctx.lineTo(-9, 0)
    ctx.closePath()
    ctx.stroke()
    ctx.fillStyle = cfg.accent
    ctx.beginPath()
    ctx.arc(0, 0, 3, 0, Math.PI * 2)
    ctx.fill()
  } else if (cfg.shape === 'harness') {
    // Gravity harness: opposing shoulder arcs linked through a central core.
    ctx.strokeStyle = cfg.primary
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.arc(0, 0, 16, Math.PI * 0.72, Math.PI * 1.28)
    ctx.arc(0, 0, 16, -Math.PI * 0.28, Math.PI * 0.28)
    ctx.stroke()
    ctx.strokeStyle = cfg.accent
    ctx.lineWidth = 2.3
    ctx.beginPath()
    ctx.moveTo(-12, -10)
    ctx.lineTo(12, 10)
    ctx.moveTo(-12, 10)
    ctx.lineTo(12, -10)
    ctx.stroke()
    ctx.fillStyle = cfg.secondary
    ctx.beginPath()
    ctx.arc(0, 0, 8, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = cfg.primary
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.fillStyle = cfg.accent
    ctx.beginPath()
    ctx.arc(0, 0, 3, 0, Math.PI * 2)
    ctx.fill()
  } else if (cfg.shape === 'crest') {
    // Horned tactical crest / sigil
    ctx.fillStyle = cfg.secondary
    ctx.strokeStyle = cfg.primary
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.moveTo(0, -18)
    ctx.lineTo(7, -8)
    ctx.lineTo(17, -14)
    ctx.lineTo(12, 4)
    ctx.lineTo(0, 18)
    ctx.lineTo(-12, 4)
    ctx.lineTo(-17, -14)
    ctx.lineTo(-7, -8)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = cfg.accent
    ctx.beginPath()
    ctx.moveTo(0, -8)
    ctx.lineTo(6, 1)
    ctx.lineTo(0, 10)
    ctx.lineTo(-6, 1)
    ctx.closePath()
    ctx.fill()
  } else {
    // Reactor Core / Chrono Orb / Calamity Heart
    ctx.fillStyle = cfg.secondary
    ctx.strokeStyle = cfg.primary
    ctx.lineWidth = 2.4
    ctx.beginPath()
    ctx.arc(0, 0, 16, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()

    ctx.strokeStyle = cfg.accent
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.ellipse(0, 0, 19, 7, 0.55, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.ellipse(0, 0, 19, 7, -0.55, 0, Math.PI * 2)
    ctx.stroke()

    ctx.fillStyle = cfg.accent
    ctx.beginPath()
    ctx.arc(0, 0, 6.2, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

export interface BoxSpriteOptions {
  glowColor?: string
  stars?: number
  isEquipped?: boolean
}

/**
 * Draw a centered, crisp item sprite for UI boxes (Armory Grid, Inspect Modal, Equipped Slots).
 */
export function drawCatalogItemSprite(
  ctx: CanvasRenderingContext2D,
  itemId: string,
  size: number,
  opts: BoxSpriteOptions = {}
): void {
  ctx.clearRect(0, 0, size, size)
  const cx = size / 2
  const cy = size / 2

  const isWeapon = itemId.startsWith('wpn_') || itemId.startsWith('upg_')
  const behavior = isWeapon ? getWeaponVisualBehavior(itemId) : null
  const accColor = ACCESSORY_COLORS[itemId]?.primary
  const glowColor = opts.glowColor || behavior?.primaryColor || accColor || '#38BDF8'

  // Subtle radial backdrop aura matching rarity / item accent
  const grad = ctx.createRadialGradient(cx, cy, size * 0.05, cx, cy, size * 0.46)
  grad.addColorStop(0, `${glowColor}44`)
  grad.addColorStop(0.65, `${glowColor}14`)
  grad.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.arc(cx, cy, size * 0.46, 0, Math.PI * 2)
  ctx.fill()

  ctx.save()
  ctx.translate(cx, cy)

  if (isWeapon && behavior) {
    // Center weapon nicely inside the square box at a dynamic -35° showcase angle
    const baseScale = (size / 64) * 1.18
    ctx.rotate(-0.62)
    ctx.translate(-12 * baseScale, 2 * baseScale)
    ctx.scale(baseScale, baseScale)
    drawWeaponGeometry(ctx, itemId, behavior, {
      animTime: 0.4,
      isLv5: (opts.stars ?? 0) >= 5,
      flashStrength: 0
    })
  } else {
    const baseScale = (size / 64) * 1.25
    ctx.scale(baseScale, baseScale)
    drawAccessoryGeometry(ctx, itemId)
  }

  ctx.restore()
}

export interface WorldRelicSpriteOptions {
  relicId: string
  animTime: number
  accentColor?: string
  rarity?: string
  stars?: number
  pulseProgress?: number
}

/**
 * Draw an equipped Tactical Relic floating beside the player on the battlefield.
 * Renders a hovering ground shadow, rarity halo, orbiting motes, activation pulse wave,
 * and the relic's bespoke geometric silhouette.
 */
export function drawWorldRelicSprite(
  ctx: CanvasRenderingContext2D,
  opts: WorldRelicSpriteOptions
): void {
  const cfg = ACCESSORY_COLORS[opts.relicId]
  const primary = opts.accentColor || cfg?.primary || '#38BDF8'
  const secondaryGlow = cfg?.accent || '#E879F9'
  const isExotic = opts.rarity === 'celestial'
  const isMythic = opts.rarity === 'mythic'
  const stars = Math.max(0, opts.stars ?? 0)
  const bob = Math.sin(opts.animTime * 3.4) * 4.5
  const pulse =
    typeof opts.pulseProgress === 'number' && opts.pulseProgress > 0 && opts.pulseProgress < 1
      ? opts.pulseProgress
      : 0
  const pulseBump = pulse > 0 ? Math.sin(pulse * Math.PI) * 0.28 : 0

  ctx.save()

  // Ground shadow below the hovering relic (shrinks slightly as relic bobs upward)
  const shadowScale = 1 - (bob / 4.5) * 0.14
  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)'
  ctx.beginPath()
  ctx.ellipse(0, 17, 10.5 * shadowScale, 4.2 * shadowScale, 0, 0, Math.PI * 2)
  ctx.fill()

  // Hovering coordinate origin
  ctx.translate(0, bob)

  // Expanding activation pulse ring when relic triggers
  if (pulse > 0) {
    ctx.save()
    ctx.globalAlpha = Math.max(0, 1 - pulse) * 0.85
    ctx.strokeStyle = isExotic ? '#67E8F9' : primary
    ctx.lineWidth = 2.6 - pulse * 1.4
    ctx.beginPath()
    ctx.arc(0, 0, 14 + pulse * 24, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }

  // Soft ambient levitation aura
  const auraR = isExotic ? 21 : isMythic ? 19 : 16
  const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, auraR)
  if (isExotic) {
    aura.addColorStop(0, 'rgba(103, 232, 249, 0.42)')
    aura.addColorStop(0.55, 'rgba(232, 121, 249, 0.20)')
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)')
  } else {
    aura.addColorStop(0, `${primary}55`)
    aura.addColorStop(0.65, `${primary}1A`)
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)')
  }
  ctx.fillStyle = aura
  ctx.beginPath()
  ctx.arc(0, 0, auraR, 0, Math.PI * 2)
  ctx.fill()

  // Subtle rotating containment halo for Exotic / Mythic / 5-star relics
  if (isExotic || isMythic || stars >= 3) {
    ctx.save()
    ctx.rotate(opts.animTime * (isExotic ? 1.8 : 1.15))
    ctx.strokeStyle = isExotic ? '#E879F9' : primary
    ctx.globalAlpha = isExotic ? 0.65 : 0.42
    ctx.lineWidth = 1.25
    ctx.setLineDash([5, 5])
    ctx.beginPath()
    ctx.arc(0, 0, 14.5, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }

  // Orbiting light motes
  const moteCount = isExotic ? 3 : isMythic || stars >= 4 ? 2 : 1
  for (let m = 0; m < moteCount; m++) {
    const ang = opts.animTime * (2.4 + m * 0.35) + (m * Math.PI * 2) / moteCount
    const mx = Math.cos(ang) * 14.5
    const my = Math.sin(ang) * 9.5
    ctx.fillStyle =
      isExotic ? (m === 0 ? '#67E8F9' : m === 1 ? '#E879F9' : '#FDE047') : secondaryGlow
    ctx.globalAlpha = 0.9
    ctx.beginPath()
    ctx.arc(mx, my, 1.8, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1

  // Custom relic silhouette floating with gentle sway
  ctx.save()
  ctx.rotate(Math.sin(opts.animTime * 2.1) * 0.1)
  const relicScale = 0.6 * (1 + pulseBump)
  ctx.scale(relicScale, relicScale)
  drawAccessoryGeometry(ctx, opts.relicId)
  ctx.restore()

  ctx.restore()
}

