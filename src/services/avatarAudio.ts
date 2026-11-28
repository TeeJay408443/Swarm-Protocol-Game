import type { NamelessAttackPattern } from '../game/entities/NamelessDeity'

/** Avatar recordings from WrathOfTheGodsPublic/Assets/Sounds/Custom/Avatar. */
export const AVATAR_ATTACK_SOUND_FILES = {
  avatar_thorn_charge: 'OtherworldlyThornTelegraph.ogg',
  avatar_thorn_fire: 'OtherworldlyThornShoot.ogg',
  avatar_star_charge: 'DisgustingStarSummon.ogg',
  avatar_star_sever: 'DisgustingStarSever.ogg',
  avatar_portal_charge: 'RiftOpen.ogg',
  avatar_portal_fire: 'PortalHandReach1.ogg',
  avatar_comet_fire: 'ExplosionTeleport.ogg',
  avatar_suction_charge: 'Inhale.ogg',
  avatar_suction_fire: 'RiftPlayerAbsorb.ogg',
  avatar_suction_eject: 'RiftEject.ogg',
  avatar_lily_charge: 'LilyActivate.ogg',
  avatar_lily_fire: 'LilyFireStart.ogg',
  avatar_erasure_charge: 'ErasureRiftOpen1.ogg',
  avatar_erasure_fire: 'ErasureRiftClose1.ogg',
  avatar_gravity_charge: 'RocksRedirect.ogg',
  avatar_gravity_fire: 'GravitySlamImpact.ogg',
  avatar_ice_charge: 'FrostColumnChargeUp.ogg',
  avatar_ice_fire: 'FrostColumnBurst.ogg',
  avatar_deadstar_charge: 'StarKill.ogg',
  avatar_deadstar_fire: 'DeadStarTelegraph.ogg',
  avatar_planet_charge: 'PlanetoidRumble.ogg',
  avatar_planet_fire: 'PlanetoidExplosion.ogg',
  avatar_weep: 'BloodCry.ogg',
  avatar_blood_charge: 'AntishadowSwirl.ogg',
  avatar_blood_fire: 'BloodFountainErupt.ogg',
  avatar_arm_rip: 'AvatarArmTear.ogg',
  avatar_zero_charge: 'AbsoluteZeroChargeUp.ogg',
  avatar_zero_fire: 'AbsoluteZeroWave.ogg',
  avatar_annihilation_charge: 'UniversalAnnihilationCharge.ogg',
  avatar_annihilation_fire: 'UniversalAnnihilationBlast.ogg',
  avatar_paradise_charge: 'NamelessOpensVortex.ogg',
  avatar_paradise_fire: 'NamelessVortexLoopEnd.ogg',
  avatar_scream: 'Scream.ogg'
} as const

export type AvatarAttackSoundType = keyof typeof AVATAR_ATTACK_SOUND_FILES

export interface AvatarAttackAudioEvent {
  event: string
  cue: AvatarAttackSoundType
}

/** Map each attack to the corresponding source-mod cue; omit sounds the source does not play. */
export const AVATAR_ATTACK_AUDIO: Record<NamelessAttackPattern, {
  charge?: AvatarAttackSoundType
  fire?: AvatarAttackSoundType
  fireDelaySeconds?: number
  followUp?: { event: string; cue: AvatarAttackSoundType; atSeconds: number }
}> = {
  starburst: { fire: 'avatar_comet_fire' },
  dimensional_lily_stars: { charge: 'avatar_lily_charge', fire: 'avatar_lily_fire' },
  dimensional_slashes: { charge: 'avatar_thorn_charge', fire: 'avatar_thorn_fire' },
  rift_shadow_hands: { fire: 'avatar_thorn_fire' },
  rift_hand_volley: {
    charge: 'avatar_portal_charge',
    fire: 'avatar_portal_fire',
    fireDelaySeconds: 0.14
  },
  rift_suction: {
    charge: 'avatar_suction_charge',
    fire: 'avatar_suction_fire',
    fireDelaySeconds: 0.15,
    followUp: { event: 'suction-release', cue: 'avatar_suction_eject', atSeconds: 6.65 }
  },
  starburst_ring: { charge: 'avatar_star_charge', fire: 'avatar_star_sever' },
  camellia_bursts: { charge: 'avatar_portal_charge', fire: 'avatar_portal_fire' },
  arm_portal_frenzy: { charge: 'avatar_portal_charge', fire: 'avatar_portal_fire' },
  collapsing_star: {
    fire: 'avatar_suction_charge',
    followUp: { event: 'suction-release', cue: 'avatar_suction_eject', atSeconds: 6.1 }
  },
  dreamcatcher: { charge: 'avatar_lily_charge', fire: 'avatar_lily_fire' },
  judgement_cut: { charge: 'avatar_erasure_charge', fire: 'avatar_erasure_fire' },
  reality_shatter: { charge: 'avatar_gravity_charge', fire: 'avatar_gravity_fire' },
  solar_sparks: { charge: 'avatar_ice_charge', fire: 'avatar_ice_fire' },
  orion_sword: { charge: 'avatar_deadstar_charge', fire: 'avatar_deadstar_fire' },
  converging_supernova: { charge: 'avatar_planet_charge', fire: 'avatar_planet_fire' },
  vulnerable_state: { fire: 'avatar_weep' },
  light_slashes: { charge: 'avatar_blood_charge', fire: 'avatar_blood_fire' },
  chronos_hand: { charge: 'avatar_zero_charge', fire: 'avatar_zero_fire', fireDelaySeconds: 4.3 },
  nebula_gigabeam: {
    charge: 'avatar_annihilation_charge',
    fire: 'avatar_annihilation_fire',
    fireDelaySeconds: 0.95
  },
  moment_of_creation: {
    charge: 'avatar_paradise_charge',
    fire: 'avatar_paradise_fire',
    fireDelaySeconds: 6.1
  }
}

/** At most one cue per attack beat, plus a small number of distinct source-authentic finales. */
export function getAvatarAttackAudioEvents(
  pattern: NamelessAttackPattern,
  hasTriggered: boolean,
  activeTimer: number
): AvatarAttackAudioEvent[] {
  const audio = AVATAR_ATTACK_AUDIO[pattern]
  if (!hasTriggered) {
    return audio.charge ? [{ event: 'charge', cue: audio.charge }] : []
  }

  const events: AvatarAttackAudioEvent[] = []
  if (audio.fire && activeTimer >= (audio.fireDelaySeconds ?? 0)) {
    events.push({ event: 'fire', cue: audio.fire })
  }
  if (audio.followUp && activeTimer >= audio.followUp.atSeconds) {
    events.push({ event: audio.followUp.event, cue: audio.followUp.cue })
  }
  return events
}
