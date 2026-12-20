/**
 * Weapon Evolution / Overdrive Synergies
 * Paired upgrade evolutions whose dedicated Evolution Upgrade card unlocks in the
 * level-up menu once an operative owns items from both halves of a pairing and brings
 * at least one matched item to Lv.5. Selecting that upgrade activates the evolution.
 */

export interface WeaponEvolutionSpec {
  id: string
  name: string
  tagline: string
  description: string
  effectSummary: string
  accentColor: string
  groupALabel: string
  groupBLabel: string
  groupAIds: readonly string[]
  groupBIds: readonly string[]
}

export const WEAPON_EVOLUTIONS: readonly WeaponEvolutionSpec[] = [
  {
    id: 'evo_eclipse_counter',
    name: 'Eclipse Counter-Nova',
    tagline: 'Shield Deflect × Reaper Cleave',
    description:
      'Pair Defensive Matrix or Plasma Barrier with Void Scythe, Solar Void Reaper, Muramasa, Crimson Railblade, or Arc Slash (Lv.5 catalyst).',
    effectSummary:
      'Every Lv.5 shield deflect erupts a 290px Void-Solar scythe ring dealing 240+ AoE damage and launching 4 bonus counter-bolts.',
    accentColor: '#C084FC',
    groupALabel: 'Shield Barrier',
    groupBLabel: 'Scythe / Crescent Blade',
    groupAIds: ['upg_11', 'upg_15'],
    groupBIds: [
      'wpn_void_reaper',
      'wpn_crafted_solar_void_reaper',
      'wpn_chrono_halberd',
      'wpn_crafted_temporal_sentinel',
      'upg_12',
      'wpn_muramasa',
      'wpn_crimson_railblade'
    ]
  },
  {
    id: 'evo_shatter_prism',
    name: 'Shatter Prism Refractors',
    tagline: 'Cryo Field × Beams & Prisms',
    description:
      'Pair Cryo-Aura, Frost Nova Spire, Permafrost Cryo-Nova, or Cryo Railgun with Orbital Laser, Laser Strider, Prism Blades, or Emerald Monarch (Lv.5 catalyst).',
    effectSummary:
      'Cryo pulses refract into 4 piercing frost-laser rays and amplify damage against chilled or frozen targets by +35%.',
    accentColor: '#38BDF8',
    groupALabel: 'Cryo Pulse / Nova',
    groupBLabel: 'Beam / Prism Blades',
    groupAIds: ['upg_08', 'upg_18', 'upg_a2_06', 'wpn_cryo_railgun', 'wpn_permafrost_spire'],
    groupBIds: ['upg_03', 'upg_a2_02', 'upg_a2_05', 'wpn_abyss_beam', 'wpn_astral_prism_cannon', 'wpn_crafted_emerald_prism_monarch', 'wpn_crafted_chronos_warden']
  },
  {
    id: 'evo_hellforge_sawstorm',
    name: 'Hellforge Sawstorm',
    tagline: 'Starforge Fire × Sawblades & Orbitals',
    description:
      'Pair Flamethrower Pulse, Inferno Fireball, Cinderrail Lance, Heartfire, or Solar Flail with Bouncing Sawblade, Orbitals, or Storm Glaive (Lv.5 catalyst).',
    effectSummary:
      'Orbiting blades spin 30% faster, deal +35% bonus damage, and accelerate sawblade/orbital strikes with scorching burns.',
    accentColor: '#FB923C',
    groupALabel: 'Thermal / Ignition',
    groupBLabel: 'Sawblades / Orbitals',
    groupAIds: ['upg_10', 'upg_21', 'upg_a3_01', 'upg_a3_03', 'upg_a3_05', 'wpn_solar_flail', 'wpn_cinder_hound_pack', 'wpn_crafted_forge_juggernaut', 'wpn_solar_astrolabe_staff', 'wpn_crafted_starforge_grimoire'],
    groupBIds: ['upg_05', 'upg_a2_05', 'upg_a3_02', 'wpn_storm_glaive']
  },
  {
    id: 'evo_overclocked_arc',
    name: 'Overclocked Arc Network',
    tagline: 'Autonomous Summons × High-Voltage Arcs',
    description:
      'Pair Companion Robots, Temporal Echoes, Turrets, or Laser Striders with Chain Tesla, Orbital Strike, Tempest Sphere, or Prismstorm Lance (Lv.5 catalyst).',
    effectSummary:
      'Autonomous summons continuously tether high-voltage lightning bolts across up to 3 nearby enemies every 1.1s.',
    accentColor: '#FACC15',
    groupALabel: 'Autonomous Summons',
    groupBLabel: 'Lightning / Rail',
    groupAIds: ['upg_01', 'upg_14', 'upg_20', 'upg_a2_02', 'upg_a3_06', 'wpn_starheart_wisp', 'wpn_aegis_drone_core', 'wpn_void_serpent_sigil', 'wpn_celestial_leviathan', 'wpn_cinder_hound_pack', 'wpn_crafted_forge_juggernaut', 'wpn_crafted_astral_choir'],
    groupBIds: [
      'upg_06',
      'upg_07',
      'upg_a3_01',
      'wpn_misfire_coil',
      'wpn_tempest_sphere',
      'wpn_crafted_prismstorm_lance'
    ]
  },
  {
    id: 'evo_blade_ballistic',
    name: 'Blade-Ballistic Flurry',
    tagline: 'Ballistic Volley × Precision Crit Optics',
    description:
      'Pair Rapid Kinetic, Dual Pistols, Scattergun, or Gatling with Precision Optics Matrix, Executioner Overclock, or Phantom Sniper (Lv.5 catalyst).',
    effectSummary:
      'Critical hits fire twin emerald kinetic tracers and erupt a +18% explosive kinetic shockwave.',
    accentColor: '#34D399',
    groupALabel: 'Ballistic Volley',
    groupBLabel: 'Precision Crit Optics',
    groupAIds: [
      'upg_02',
      'upg_13',
      'upg_16',
      'wpn_pulse_carbine',
      'wpn_chrono_gatling',
      'wpn_crafted_aegis_commander',
      'wpn_crafted_ember_railbow',
      'wpn_crafted_singularity_ballista'
    ],
    groupBIds: ['upg_crit_01', 'upg_crit_02', 'wpn_phantom_sniper', 'wpn_plasma_lance']
  },
  {
    id: 'evo_chrono_singularity',
    name: 'Chrono Gravity Singularity',
    tagline: 'Gravity / Vortex × Homing / Echo Matrix',
    description:
      'Pair Void Singularity, Cyclone Tempest, or Astral Vortex with Temporal Echoes, Astral Javelin, Celestial Swarm, or Astral Scourge (Lv.5 catalyst).',
    effectSummary:
      'Heavy detonations compress into micro gravity vortices that drag and crush nearby hostiles.',
    accentColor: '#E879F9',
    groupALabel: 'Gravity / Vortex',
    groupBLabel: 'Homing / Echo Matrix',
    groupAIds: [
      'upg_17',
      'upg_a2_01',
      'upg_a4_01',
      'wpn_crafted_astral_vortex_colossus',
      'wpn_crafted_astral_tempest',
      'wpn_celestial_judgment',
      'wpn_abyssal_comet_scepter',
      'wpn_crafted_starforge_grimoire',
      'wpn_crafted_chronos_oblivion',
      'wpn_crafted_singularity_ballista'
    ],
    groupBIds: [
      'upg_14',
      'upg_a2_02',
      'upg_a2_03',
      'upg_a4_02',
      'wpn_celestial_swarm',
      'wpn_arcane_prism_tome',
      'wpn_celestial_seraph_bow',
      'wpn_crafted_astral_scourge',
      'wpn_crafted_astral_choir'
    ]
  },
  {
    id: 'evo_pack_alpha',
    name: 'Pack Alpha Protocol',
    tagline: 'Summon Legion × Tactical Command',
    description:
      'Pair any Summon weapon or Drone with Precision Optics, Executioner Overclock, Temporal Capacitor, or Shield Barrier (Lv.5 catalyst).',
    effectSummary:
      'Every 4.2s your active summons surge together: rammers immediately launch synchronized shockwave charges and shooters unleash bonus radial volleys.',
    accentColor: '#FB923C',
    groupALabel: 'Summon Legion',
    groupBLabel: 'Command Catalyst',
    groupAIds: [
      'upg_01',
      'upg_14',
      'upg_20',
      'upg_a2_02',
      'upg_a3_06',
      'upg_a4_02',
      'wpn_grim_reaper',
      'wpn_starheart_wisp',
      'wpn_aegis_drone_core',
      'wpn_void_serpent_sigil',
      'wpn_celestial_leviathan',
      'wpn_cinder_hound_pack',
      'wpn_crafted_forge_juggernaut',
      'wpn_crafted_astral_choir'
    ],
    groupBIds: ['upg_crit_01', 'upg_crit_02', 'upg_a4_04', 'upg_11', 'upg_15', 'upg_09']
  }
]

const MAX_EVOLUTION_CATALYST_LEVEL = 5
export const EVOLUTION_UPGRADE_CARD_PREFIX = 'evo_upg:'

export function getEvolutionUpgradeCardId(evolutionId: string): string {
  return `${EVOLUTION_UPGRADE_CARD_PREFIX}${evolutionId}`
}

export function parseEvolutionUpgradeCardId(cardId: string): string | null {
  if (!cardId.startsWith(EVOLUTION_UPGRADE_CARD_PREFIX)) return null
  const id = cardId.slice(EVOLUTION_UPGRADE_CARD_PREFIX.length)
  return id.length > 0 ? id : null
}

/** True when both halves of a pairing are owned and at least one matched item reached Lv.5. */
export function isWeaponEvolutionEligible(
  evolution: WeaponEvolutionSpec,
  upgradeLevels: Record<string, number>
): boolean {
  let maxA = 0
  let maxB = 0
  for (const id of evolution.groupAIds) {
    const lv = upgradeLevels[id] || 0
    if (lv > maxA) maxA = lv
  }
  for (const id of evolution.groupBIds) {
    const lv = upgradeLevels[id] || 0
    if (lv > maxB) maxB = lv
  }
  return maxA > 0 && maxB > 0 && (maxA >= MAX_EVOLUTION_CATALYST_LEVEL || maxB >= MAX_EVOLUTION_CATALYST_LEVEL)
}

export function isWeaponEvolutionActive(
  evolution: WeaponEvolutionSpec,
  upgradeLevels: Record<string, number>,
  claimedEvolutionIds?: ReadonlySet<string>
): boolean {
  if (!isWeaponEvolutionEligible(evolution, upgradeLevels)) return false
  if (claimedEvolutionIds && !claimedEvolutionIds.has(evolution.id)) return false
  return true
}

export function getEligibleUnclaimedEvolutions(
  upgradeLevels: Record<string, number>,
  claimedEvolutionIds: ReadonlySet<string>
): WeaponEvolutionSpec[] {
  return WEAPON_EVOLUTIONS.filter(
    (evo) => isWeaponEvolutionEligible(evo, upgradeLevels) && !claimedEvolutionIds.has(evo.id)
  )
}

export function getActiveWeaponEvolutions(
  upgradeLevels: Record<string, number>,
  claimedEvolutionIds?: ReadonlySet<string>
): WeaponEvolutionSpec[] {
  return WEAPON_EVOLUTIONS.filter((evo) =>
    isWeaponEvolutionActive(evo, upgradeLevels, claimedEvolutionIds)
  )
}

export function getEvolutionActivationHint(
  upgradeId: string,
  nextLevel: number,
  upgradeLevels: Record<string, number>
): string | null {
  const simulatedLevels: Record<string, number> = {
    ...upgradeLevels,
    [upgradeId]: nextLevel
  }

  for (const evo of WEAPON_EVOLUTIONS) {
    const inA = evo.groupAIds.includes(upgradeId)
    const inB = evo.groupBIds.includes(upgradeId)
    if (!inA && !inB) continue

    const wasEligible = isWeaponEvolutionEligible(evo, upgradeLevels)
    const becomesEligible = isWeaponEvolutionEligible(evo, simulatedLevels)
    if (!wasEligible && becomesEligible) {
      return `Unlocks Evolution Upgrade: ${evo.name}`
    }

    const otherIds = inA ? evo.groupBIds : evo.groupAIds
    const hasPartner = otherIds.some((id) => (upgradeLevels[id] || 0) > 0)
    if (!wasEligible && hasPartner && nextLevel < MAX_EVOLUTION_CATALYST_LEVEL) {
      return `Pairs into ${evo.name} (reach Lv.5 on either item)`
    }
  }
  return null
}
