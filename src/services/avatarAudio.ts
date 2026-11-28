import type { NamelessAttackPattern } from '../game/entities/NamelessDeity'

/** Unmodified recordings from WrathOfTheGodsPublic/Assets/Sounds/Custom/Avatar. */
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
  avatar_zero_charge: 'AbsoluteZeroChargeUp.ogg',
  avatar_zero_fire: 'AbsoluteZeroWave.ogg',
  avatar_annihilation_charge: 'UniversalAnnihilationCharge.ogg',
  avatar_annihilation_fire: 'UniversalAnnihilationBlast.ogg',
  avatar_paradise_charge: 'NamelessOpensVortex.ogg',
  avatar_paradise_fire: 'NamelessVortexLoopEnd.ogg'
} as const

export type AvatarAttackSoundType = keyof typeof AVATAR_ATTACK_SOUND_FILES

/** The legacy pattern IDs now represent Avatar attacks; use their actual mod sound families. */
export const AVATAR_ATTACK_AUDIO: Record<NamelessAttackPattern, {
  charge: AvatarAttackSoundType
  fire: AvatarAttackSoundType
}> = {
  starburst: { charge: 'avatar_portal_charge', fire: 'avatar_comet_fire' },
  dimensional_lily_stars: { charge: 'avatar_lily_charge', fire: 'avatar_lily_fire' },
  dimensional_slashes: { charge: 'avatar_thorn_charge', fire: 'avatar_thorn_fire' },
  starburst_ring: { charge: 'avatar_star_charge', fire: 'avatar_star_sever' },
  camellia_bursts: { charge: 'avatar_portal_charge', fire: 'avatar_portal_fire' },
  arm_portal_frenzy: { charge: 'avatar_portal_charge', fire: 'avatar_portal_fire' },
  collapsing_star: { charge: 'avatar_suction_charge', fire: 'avatar_suction_fire' },
  dreamcatcher: { charge: 'avatar_lily_charge', fire: 'avatar_lily_fire' },
  judgement_cut: { charge: 'avatar_erasure_charge', fire: 'avatar_erasure_fire' },
  reality_shatter: { charge: 'avatar_gravity_charge', fire: 'avatar_gravity_fire' },
  solar_sparks: { charge: 'avatar_ice_charge', fire: 'avatar_ice_fire' },
  orion_sword: { charge: 'avatar_deadstar_charge', fire: 'avatar_deadstar_fire' },
  converging_supernova: { charge: 'avatar_planet_charge', fire: 'avatar_planet_fire' },
  vulnerable_state: { charge: 'avatar_weep', fire: 'avatar_weep' },
  light_slashes: { charge: 'avatar_blood_charge', fire: 'avatar_blood_fire' },
  chronos_hand: { charge: 'avatar_zero_charge', fire: 'avatar_zero_fire' },
  nebula_gigabeam: { charge: 'avatar_annihilation_charge', fire: 'avatar_annihilation_fire' },
  moment_of_creation: { charge: 'avatar_paradise_charge', fire: 'avatar_paradise_fire' }
}
