/**
 * Audio Service
 * Phase 8: Features & Polish - Audio Preferences System
 * Uses Web Audio API procedural synthesis for generated SFX and multi-voice soundtrack loops
 * (including the Calamity-inspired "Universal Collapse" boss theme). Avatar of Emptiness
 * encounter cues use the original Wrath of the Gods recordings.
 * avoiding failed asset fetches while honoring master/music/sfx volumes & mute.
 */

import { Howl, Howler } from 'howler'
import { AVATAR_ATTACK_SOUND_FILES, type AvatarAttackSoundType } from './avatarAudio'

export type SoundType =
  | 'shoot'
  | 'sword_slash'
  | 'scythe_cleave'
  | 'pistol_shot'
  | 'shotgun_blast'
  | 'railgun_shot'
  | 'laser_beam'
  | 'hammer_slam'
  | 'blade_throw'
  | 'lightning_zap'
  | 'ice_shatter'
  | 'fire_whoosh'
  | 'rocket_launch'
  | 'void_vortex'
  | 'siphon_drain'
  | 'orbital_strike'
  | 'hit'
  | 'crit'
  | 'player_hit'
  | 'dash'
  | 'explosion'
  | 'coin'
  | 'levelup'
  | 'upgrade'
  | 'powerup'
  | 'gameover'
  | 'wave'
  | 'boss_warning'
  | 'click'
  | 'select'
  | 'error'
export type BossEncounterSoundType =
  | AvatarAttackSoundType
  | 'astral_spawn'
  | 'astral_phase'
  | 'astral_ring_charge'
  | 'astral_grid_fire'
  | 'astral_laser'
  | 'astral_rift'
  | 'astral_stardust'
  | 'astral_victory'
  | 'nameless_spawn'
  | 'nameless_phase'
  | 'nameless_telegraph'
  | 'nameless_starburst'
  | 'nameless_snap'
  | 'nameless_slash'
  | 'nameless_dreamcatcher'
  | 'nameless_supernova'
  | 'nameless_quasar'
  | 'nameless_solar'
  | 'nameless_sword'
  | 'nameless_punch'
  | 'nameless_clock'
  | 'nameless_clock_reverse'
  | 'nameless_clock_strike'
  | 'nameless_beam_charge'
  | 'nameless_beam'
  | 'nameless_creation'
  | 'nameless_victory'
  | 'inferno_spawn'
  | 'inferno_phase'
  | 'inferno_spear_volley'
  | 'inferno_fire_column'
  | 'inferno_ram'
  | 'inferno_lances'
  | 'inferno_sunfire'
  | 'inferno_victory'
  | 'archon_shriek'

interface BossEncounterSoundProfile {
  tones: Array<{
    frequency: number
    endFrequency: number
    duration: number
    wave: OscillatorType
    gain: number
    delay?: number
  }>
  noise?: {
    duration: number
    gain: number
    frequency: number
    wave?: BiquadFilterType
    delay?: number
  }
  cooldown?: number
}

const BOSS_ENCOUNTER_SOUND_PROFILES: Record<Exclude<BossEncounterSoundType, AvatarAttackSoundType>, BossEncounterSoundProfile> = {
  astral_spawn: {
    tones: [
      { frequency: 360, endFrequency: 920, duration: 0.9, wave: 'sine', gain: 0.18 },
      { frequency: 740, endFrequency: 1480, duration: 0.72, wave: 'triangle', gain: 0.12, delay: 0.16 }
    ],
    noise: { duration: 0.74, gain: 0.1, frequency: 1800, wave: 'highpass' }
  },
  astral_phase: {
    tones: [
      { frequency: 210, endFrequency: 90, duration: 0.55, wave: 'sawtooth', gain: 0.2 },
      { frequency: 620, endFrequency: 1240, duration: 0.95, wave: 'sine', gain: 0.16, delay: 0.18 },
      { frequency: 930, endFrequency: 1560, duration: 0.72, wave: 'triangle', gain: 0.1, delay: 0.35 }
    ],
    noise: { duration: 0.68, gain: 0.13, frequency: 780, wave: 'lowpass' }
  },
  astral_ring_charge: {
    tones: [
      { frequency: 680, endFrequency: 1180, duration: 0.68, wave: 'sine', gain: 0.1 },
      { frequency: 920, endFrequency: 1510, duration: 0.72, wave: 'triangle', gain: 0.1, delay: 0.1 }
    ],
    noise: { duration: 0.44, gain: 0.045, frequency: 2600, wave: 'highpass' },
    cooldown: 0.16
  },
  astral_grid_fire: {
    tones: [
      { frequency: 1460, endFrequency: 380, duration: 0.3, wave: 'sawtooth', gain: 0.12 },
      { frequency: 740, endFrequency: 220, duration: 0.34, wave: 'triangle', gain: 0.11, delay: 0.035 }
    ],
    noise: { duration: 0.25, gain: 0.11, frequency: 1600, wave: 'bandpass' },
    cooldown: 0.18
  },
  astral_laser: {
    tones: [
      { frequency: 1120, endFrequency: 260, duration: 0.42, wave: 'sawtooth', gain: 0.14 },
      { frequency: 420, endFrequency: 180, duration: 0.24, wave: 'sine', gain: 0.1, delay: 0.08 }
    ],
    noise: { duration: 0.38, gain: 0.08, frequency: 1250, wave: 'bandpass' },
    cooldown: 0.18
  },
  astral_rift: {
    tones: [
      { frequency: 280, endFrequency: 980, duration: 0.46, wave: 'sawtooth', gain: 0.15 },
      { frequency: 860, endFrequency: 260, duration: 0.52, wave: 'sine', gain: 0.1, delay: 0.08 }
    ],
    noise: { duration: 0.56, gain: 0.13, frequency: 520, wave: 'lowpass' }
  },
  astral_stardust: {
    tones: [
      { frequency: 1240, endFrequency: 700, duration: 0.15, wave: 'sine', gain: 0.1 },
      { frequency: 1720, endFrequency: 920, duration: 0.17, wave: 'triangle', gain: 0.08, delay: 0.07 }
    ],
    noise: { duration: 0.12, gain: 0.04, frequency: 3000, wave: 'highpass' },
    cooldown: 0.14
  },
  astral_victory: {
    tones: [
      { frequency: 310, endFrequency: 180, duration: 0.62, wave: 'sine', gain: 0.15 },
      { frequency: 520, endFrequency: 1040, duration: 0.95, wave: 'triangle', gain: 0.17, delay: 0.16 },
      { frequency: 780, endFrequency: 1560, duration: 1.05, wave: 'sine', gain: 0.12, delay: 0.34 }
    ],
    noise: { duration: 0.7, gain: 0.09, frequency: 2300, wave: 'highpass' }
  },
  nameless_spawn: {
    tones: [
      { frequency: 92, endFrequency: 38, duration: 1.25, wave: 'triangle', gain: 0.2 },
      { frequency: 248, endFrequency: 82, duration: 1.08, wave: 'sawtooth', gain: 0.11, delay: 0.1 },
      { frequency: 720, endFrequency: 1480, duration: 1.12, wave: 'sine', gain: 0.12, delay: 0.32 },
      { frequency: 1180, endFrequency: 1880, duration: 0.86, wave: 'triangle', gain: 0.08, delay: 0.55 }
    ],
    noise: { duration: 1.05, gain: 0.12, frequency: 1120, wave: 'lowpass' }
  },
  nameless_phase: {
    tones: [
      { frequency: 110, endFrequency: 44, duration: 0.72, wave: 'sawtooth', gain: 0.17 },
      { frequency: 220, endFrequency: 880, duration: 0.82, wave: 'sine', gain: 0.14, delay: 0.13 },
      { frequency: 660, endFrequency: 1320, duration: 0.68, wave: 'triangle', gain: 0.11, delay: 0.4 },
      { frequency: 1320, endFrequency: 520, duration: 0.5, wave: 'sine', gain: 0.08, delay: 0.68 }
    ],
    noise: { duration: 0.72, gain: 0.13, frequency: 680, wave: 'lowpass' }
  },
  nameless_telegraph: {
    tones: [
      { frequency: 390, endFrequency: 760, duration: 0.3, wave: 'sine', gain: 0.075 },
      { frequency: 1040, endFrequency: 1520, duration: 0.25, wave: 'triangle', gain: 0.065, delay: 0.12 }
    ],
    noise: { duration: 0.16, gain: 0.035, frequency: 2800, wave: 'highpass' },
    cooldown: 0.08
  },
  nameless_starburst: {
    tones: [
      { frequency: 980, endFrequency: 1760, duration: 0.32, wave: 'sine', gain: 0.105 },
      { frequency: 1500, endFrequency: 680, duration: 0.42, wave: 'triangle', gain: 0.075, delay: 0.04 }
    ],
    noise: { duration: 0.18, gain: 0.045, frequency: 3200, wave: 'highpass' },
    cooldown: 0.14
  },
  nameless_snap: {
    tones: [
      { frequency: 1740, endFrequency: 520, duration: 0.1, wave: 'square', gain: 0.08 },
      { frequency: 740, endFrequency: 1480, duration: 0.34, wave: 'sine', gain: 0.08, delay: 0.035 }
    ],
    noise: { duration: 0.085, gain: 0.13, frequency: 2300, wave: 'highpass' },
    cooldown: 0.12
  },
  nameless_slash: {
    tones: [
      { frequency: 2180, endFrequency: 170, duration: 0.31, wave: 'sawtooth', gain: 0.11 },
      { frequency: 1280, endFrequency: 360, duration: 0.24, wave: 'triangle', gain: 0.085, delay: 0.025 }
    ],
    noise: { duration: 0.25, gain: 0.12, frequency: 1550, wave: 'bandpass' },
    cooldown: 0.12
  },
  nameless_dreamcatcher: {
    tones: [
      { frequency: 330, endFrequency: 660, duration: 0.72, wave: 'sine', gain: 0.11 },
      { frequency: 550, endFrequency: 190, duration: 0.9, wave: 'triangle', gain: 0.08, delay: 0.12 },
      { frequency: 1320, endFrequency: 880, duration: 0.66, wave: 'sine', gain: 0.055, delay: 0.28 }
    ],
    noise: { duration: 0.8, gain: 0.07, frequency: 920, wave: 'lowpass' }
  },
  nameless_supernova: {
    tones: [
      { frequency: 130, endFrequency: 36, duration: 0.92, wave: 'sawtooth', gain: 0.18 },
      { frequency: 280, endFrequency: 72, duration: 0.74, wave: 'triangle', gain: 0.12, delay: 0.08 },
      { frequency: 1140, endFrequency: 240, duration: 0.62, wave: 'sine', gain: 0.09, delay: 0.18 }
    ],
    noise: { duration: 0.78, gain: 0.18, frequency: 620, wave: 'lowpass' }
  },
  nameless_quasar: {
    tones: [
      { frequency: 210, endFrequency: 32, duration: 0.86, wave: 'sawtooth', gain: 0.16 },
      { frequency: 98, endFrequency: 26, duration: 1.1, wave: 'sine', gain: 0.14, delay: 0.1 },
      { frequency: 620, endFrequency: 160, duration: 0.58, wave: 'triangle', gain: 0.065, delay: 0.16 }
    ],
    noise: { duration: 0.72, gain: 0.12, frequency: 420, wave: 'lowpass' },
    cooldown: 0.65
  },
  nameless_solar: {
    tones: [
      { frequency: 760, endFrequency: 1680, duration: 0.43, wave: 'sine', gain: 0.095 },
      { frequency: 1220, endFrequency: 360, duration: 0.3, wave: 'triangle', gain: 0.08, delay: 0.16 }
    ],
    noise: { duration: 0.2, gain: 0.07, frequency: 2600, wave: 'highpass' },
    cooldown: 0.18
  },
  nameless_sword: {
    tones: [
      { frequency: 1640, endFrequency: 320, duration: 0.38, wave: 'sawtooth', gain: 0.115 },
      { frequency: 570, endFrequency: 92, duration: 0.25, wave: 'triangle', gain: 0.09, delay: 0.03 },
      { frequency: 920, endFrequency: 1880, duration: 0.28, wave: 'sine', gain: 0.06, delay: 0.12 }
    ],
    noise: { duration: 0.3, gain: 0.095, frequency: 1720, wave: 'bandpass' },
    cooldown: 0.16
  },
  nameless_punch: {
    tones: [
      { frequency: 104, endFrequency: 42, duration: 0.34, wave: 'square', gain: 0.18 },
      { frequency: 240, endFrequency: 66, duration: 0.28, wave: 'sawtooth', gain: 0.12, delay: 0.035 }
    ],
    noise: { duration: 0.32, gain: 0.17, frequency: 380, wave: 'lowpass' },
    cooldown: 0.2
  },
  nameless_clock: {
    tones: [
      { frequency: 940, endFrequency: 940, duration: 0.07, wave: 'square', gain: 0.06 },
      { frequency: 1460, endFrequency: 1120, duration: 0.14, wave: 'sine', gain: 0.055, delay: 0.08 },
      { frequency: 320, endFrequency: 520, duration: 0.48, wave: 'triangle', gain: 0.065, delay: 0.16 }
    ],
    noise: { duration: 0.09, gain: 0.035, frequency: 3400, wave: 'highpass' },
    cooldown: 0.16
  },
  nameless_clock_reverse: {
    tones: [
      { frequency: 760, endFrequency: 180, duration: 0.58, wave: 'sine', gain: 0.1 },
      { frequency: 420, endFrequency: 1140, duration: 0.66, wave: 'triangle', gain: 0.085, delay: 0.04 }
    ],
    noise: { duration: 0.42, gain: 0.06, frequency: 920, wave: 'lowpass' }
  },
  nameless_clock_strike: {
    tones: [
      { frequency: 1460, endFrequency: 360, duration: 0.3, wave: 'sine', gain: 0.12 },
      { frequency: 110, endFrequency: 46, duration: 0.42, wave: 'square', gain: 0.15, delay: 0.06 }
    ],
    noise: { duration: 0.3, gain: 0.14, frequency: 820, wave: 'bandpass' }
  },
  nameless_beam_charge: {
    tones: [
      { frequency: 96, endFrequency: 520, duration: 1.1, wave: 'sawtooth', gain: 0.13 },
      { frequency: 380, endFrequency: 1140, duration: 0.92, wave: 'sine', gain: 0.095, delay: 0.12 },
      { frequency: 880, endFrequency: 1760, duration: 0.78, wave: 'triangle', gain: 0.065, delay: 0.28 }
    ],
    noise: { duration: 0.92, gain: 0.1, frequency: 980, wave: 'bandpass' }
  },
  nameless_beam: {
    tones: [
      { frequency: 132, endFrequency: 48, duration: 3.8, wave: 'sawtooth', gain: 0.12 },
      { frequency: 520, endFrequency: 210, duration: 3.2, wave: 'sine', gain: 0.075, delay: 0.12 },
      { frequency: 1040, endFrequency: 380, duration: 2.8, wave: 'triangle', gain: 0.055, delay: 0.24 }
    ],
    noise: { duration: 0.25, gain: 0.08, frequency: 1380, wave: 'bandpass' },
    cooldown: 0.55
  },
  nameless_creation: {
    tones: [
      { frequency: 520, endFrequency: 82, duration: 1.08, wave: 'sine', gain: 0.14 },
      { frequency: 940, endFrequency: 1940, duration: 0.8, wave: 'triangle', gain: 0.105, delay: 0.15 },
      { frequency: 220, endFrequency: 48, duration: 0.96, wave: 'sawtooth', gain: 0.13, delay: 0.22 }
    ],
    noise: { duration: 0.74, gain: 0.16, frequency: 1240, wave: 'bandpass' }
  },
  nameless_victory: {
    tones: [
      { frequency: 84, endFrequency: 34, duration: 1.25, wave: 'triangle', gain: 0.17 },
      { frequency: 260, endFrequency: 780, duration: 1.02, wave: 'sine', gain: 0.12, delay: 0.12 },
      { frequency: 520, endFrequency: 1560, duration: 1.18, wave: 'sine', gain: 0.1, delay: 0.32 }
    ],
    noise: { duration: 0.92, gain: 0.13, frequency: 1150, wave: 'lowpass' }
  },
  inferno_spawn: {
    tones: [
      { frequency: 105, endFrequency: 55, duration: 0.78, wave: 'sawtooth', gain: 0.2 },
      { frequency: 280, endFrequency: 720, duration: 0.58, wave: 'triangle', gain: 0.12, delay: 0.12 }
    ],
    noise: { duration: 0.66, gain: 0.16, frequency: 680, wave: 'lowpass' }
  },
  inferno_phase: {
    tones: [
      { frequency: 130, endFrequency: 65, duration: 0.68, wave: 'square', gain: 0.18 },
      { frequency: 340, endFrequency: 920, duration: 0.72, wave: 'sawtooth', gain: 0.15, delay: 0.12 },
      { frequency: 520, endFrequency: 260, duration: 0.48, wave: 'triangle', gain: 0.11, delay: 0.22 }
    ],
    noise: { duration: 0.62, gain: 0.18, frequency: 900, wave: 'lowpass' }
  },
  inferno_spear_volley: {
    tones: [
      { frequency: 880, endFrequency: 250, duration: 0.22, wave: 'sawtooth', gain: 0.12 },
      { frequency: 680, endFrequency: 210, duration: 0.2, wave: 'triangle', gain: 0.1, delay: 0.13 }
    ],
    noise: { duration: 0.28, gain: 0.12, frequency: 1450, wave: 'bandpass' },
    cooldown: 0.18
  },
  inferno_fire_column: {
    tones: [
      { frequency: 180, endFrequency: 760, duration: 0.5, wave: 'sawtooth', gain: 0.15 },
      { frequency: 320, endFrequency: 110, duration: 0.58, wave: 'triangle', gain: 0.11, delay: 0.08 }
    ],
    noise: { duration: 0.62, gain: 0.2, frequency: 1150, wave: 'lowpass' },
    cooldown: 0.2
  },
  inferno_ram: {
    tones: [
      { frequency: 170, endFrequency: 52, duration: 0.43, wave: 'sawtooth', gain: 0.18 },
      { frequency: 520, endFrequency: 160, duration: 0.26, wave: 'triangle', gain: 0.12, delay: 0.08 }
    ],
    noise: { duration: 0.4, gain: 0.18, frequency: 760, wave: 'lowpass' },
    cooldown: 0.2
  },
  inferno_lances: {
    tones: [
      { frequency: 710, endFrequency: 310, duration: 0.28, wave: 'square', gain: 0.12 },
      { frequency: 960, endFrequency: 390, duration: 0.22, wave: 'sawtooth', gain: 0.1, delay: 0.11 }
    ],
    noise: { duration: 0.32, gain: 0.11, frequency: 1850, wave: 'highpass' },
    cooldown: 0.18
  },
  inferno_sunfire: {
    tones: [
      { frequency: 240, endFrequency: 880, duration: 0.78, wave: 'sawtooth', gain: 0.16 },
      { frequency: 480, endFrequency: 1240, duration: 0.62, wave: 'sine', gain: 0.1, delay: 0.15 }
    ],
    noise: { duration: 0.78, gain: 0.15, frequency: 1250, wave: 'lowpass' },
    cooldown: 0.22
  },
  inferno_victory: {
    tones: [
      { frequency: 120, endFrequency: 55, duration: 0.72, wave: 'sawtooth', gain: 0.18 },
      { frequency: 260, endFrequency: 520, duration: 0.72, wave: 'triangle', gain: 0.14, delay: 0.19 },
      { frequency: 390, endFrequency: 780, duration: 0.9, wave: 'sine', gain: 0.13, delay: 0.38 }
    ],
    noise: { duration: 0.76, gain: 0.16, frequency: 1000, wave: 'lowpass' }
  },
  archon_shriek: {
    tones: [
      { frequency: 150, endFrequency: 58, duration: 1.35, wave: 'sawtooth', gain: 0.19 },
      { frequency: 280, endFrequency: 1420, duration: 0.95, wave: 'sawtooth', gain: 0.18, delay: 0.06 },
      { frequency: 540, endFrequency: 1780, duration: 0.82, wave: 'square', gain: 0.11, delay: 0.12 },
      { frequency: 1360, endFrequency: 820, duration: 1.15, wave: 'sawtooth', gain: 0.16, delay: 0.48 }
    ],
    noise: { duration: 1.55, gain: 0.24, frequency: 1550, wave: 'bandpass' }
  }
}
export const BOSS_ENCOUNTER_SOUND_TYPES = [
  ...Object.keys(BOSS_ENCOUNTER_SOUND_PROFILES),
  ...Object.keys(AVATAR_ATTACK_SOUND_FILES)
] as BossEncounterSoundType[]

/** Original Avatar encounter recordings, sourced from the public Wrath of the Gods repository. */
export const AVATAR_ORIGINAL_SFX_ASSETS: Partial<Record<BossEncounterSoundType, string>> = {
  ...Object.fromEntries(Object.entries(AVATAR_ATTACK_SOUND_FILES).map(([cue, file]) => [cue, `/audio/avatar/${file}`])),
  nameless_spawn: '/audio/avatar/Phase1IntroAppear.ogg',
  nameless_phase: '/audio/avatar/Phase2IntroFaceManifest.ogg',
  nameless_telegraph: '/audio/avatar/OtherworldlyThornTelegraph.ogg',
  nameless_starburst: '/audio/avatar/DisgustingStarExplode1.ogg',
  nameless_snap: '/audio/avatar/DeadStarCoreCrack.ogg',
  nameless_slash: '/audio/avatar/OtherworldlyThornShoot.ogg',
  nameless_dreamcatcher: '/audio/avatar/AntishadowSwirl.ogg',
  nameless_supernova: '/audio/avatar/DeadStarCoreExplode.ogg',
  nameless_quasar: '/audio/avatar/UniversalAnnihilationBlast.ogg',
  nameless_solar: '/audio/avatar/DeadStarBurst.ogg',
  nameless_sword: '/audio/avatar/PortalPierce1.ogg',
  nameless_punch: '/audio/avatar/RealityImpact.ogg',
  nameless_clock: '/audio/avatar/HarshGlitch.ogg',
  nameless_clock_reverse: '/audio/avatar/ErasureRiftClose1.ogg',
  nameless_clock_strike: '/audio/avatar/RealityImpact.ogg',
  nameless_beam_charge: '/audio/avatar/UniversalAnnihilationCharge.ogg',
  nameless_beam: '/audio/avatar/UniversalAnnihilationBlast.ogg',
  nameless_creation: '/audio/avatar/NamelessOpensVortex.ogg',
  nameless_victory: '/audio/avatar/NamelessVortexLoopEnd.ogg'
}

export type ExoMechSoundType =
  | 'mech_deploy'
  | 'mech_lock'
  | 'mech_fire'
  | 'mech_impact'
  | 'mech_destroy'
  | 'exo_spawn'
  | 'exo_enrage'
  | 'exo_killed'
  | 'ares_circle_laser_start'
  | 'ares_circle_laser_loop'
  | 'ares_circle_laser_end'
  | 'ares_enraged'
  | 'ares_laser_charge'
  | 'ares_laser_fire'
  | 'ares_tesla_charge'
  | 'ares_plasma_charge'
  | 'ares_gauss_charge'
  | 'ares_gauss_explosion'
  | 'twins_dash_telegraph'
  | 'twins_dash'
  | 'twins_target_selection'
  | 'artemis_shotgun'
  | 'artemis_spin_beam'
  | 'apollo_missile_launch'
export const EXO_MECH_SOUND_TYPES: ExoMechSoundType[] = [
  'mech_deploy', 'mech_lock', 'mech_fire', 'mech_impact', 'mech_destroy',
  'exo_spawn', 'exo_enrage', 'exo_killed',
  'ares_circle_laser_start', 'ares_circle_laser_loop', 'ares_circle_laser_end',
  'ares_enraged', 'ares_laser_charge', 'ares_laser_fire', 'ares_tesla_charge',
  'ares_plasma_charge', 'ares_gauss_charge', 'ares_gauss_explosion',
  'twins_dash_telegraph', 'twins_dash', 'twins_target_selection',
  'artemis_shotgun', 'artemis_spin_beam', 'apollo_missile_launch'
]
/** Original wiki recordings are streamed from their source pages; no media files are copied into this project. */
export const EXO_MECH_WIKI_SOUND_CUES: Partial<Record<ExoMechSoundType, string>> = {
  ares_circle_laser_start: 'AresCircleLaserStart.ogg',
  ares_circle_laser_loop: 'AresCircleLaserLoop.ogg',
  ares_circle_laser_end: 'AresCircleLaserEnd.ogg',
  ares_enraged: 'AresEnraged.ogg',
  ares_laser_charge: 'AresLaserArmCharge.ogg',
  ares_laser_fire: 'AresLaserArmShoot.ogg',
  ares_tesla_charge: 'AresTeslaArmCharge.ogg',
  ares_plasma_charge: 'AresPlasmaArmCharge.ogg',
  ares_gauss_charge: 'AresGaussNukeArmCharge.ogg',
  ares_gauss_explosion: 'AresGaussNukeExplosion.ogg',
  twins_dash_telegraph: 'ArtemisApolloDashTelegraph.ogg',
  twins_dash: 'ArtemisApolloDash.ogg',
  twins_target_selection: 'ApolloArtemisTargetSelection.ogg',
  artemis_shotgun: 'ArtemisShotgunLaser.ogg',
  artemis_spin_beam: 'ArtemisSpinLaserbeam.ogg',
  apollo_missile_launch: 'ApolloMissileLaunch.ogg'
}
export const EXO_MECH_WIKI_AUDIO_ATTRIBUTION = {
  credit: 'Calamity Mod Wiki contributors',
  license: 'CC BY-NC-SA 3.0',
  licenseUrl: 'https://creativecommons.org/licenses/by-nc-sa/3.0/',
  sourceUrl: 'https://calamitymod.wiki.gg/wiki/Exo_Mechs',
  soundFilesUrl: 'https://calamitymod.wiki.gg/wiki/Category:Sound_effects'
}
export const EXO_MECH_WIKI_AUDIO_URLS: Partial<Record<ExoMechSoundType, string>> = {
  ares_circle_laser_start: 'https://calamitymod.wiki.gg/images/AresCircleLaserStart.ogg?c08e8b',
  ares_circle_laser_loop: 'https://calamitymod.wiki.gg/images/AresCircleLaserLoop.ogg?d6a3db',
  ares_circle_laser_end: 'https://calamitymod.wiki.gg/images/AresCircleLaserEnd.ogg?ea9358',
  ares_enraged: 'https://calamitymod.wiki.gg/images/AresEnraged.ogg',
  ares_laser_charge: 'https://calamitymod.wiki.gg/images/AresLaserArmCharge.ogg?c2a4c8',
  ares_laser_fire: 'https://calamitymod.wiki.gg/images/AresLaserArmShoot.ogg?f6d4e1',
  ares_tesla_charge: 'https://calamitymod.wiki.gg/images/AresTeslaArmCharge.ogg',
  ares_plasma_charge: 'https://calamitymod.wiki.gg/images/AresPlasmaArmCharge.ogg',
  ares_gauss_charge: 'https://calamitymod.wiki.gg/images/AresGaussNukeArmCharge.ogg',
  ares_gauss_explosion: 'https://calamitymod.wiki.gg/images/AresGaussNukeExplosion.ogg',
  twins_dash_telegraph: 'https://calamitymod.wiki.gg/images/ArtemisApolloDashTelegraph.ogg',
  twins_dash: 'https://calamitymod.wiki.gg/images/ArtemisApolloDash.ogg',
  twins_target_selection: 'https://calamitymod.wiki.gg/images/ApolloArtemisTargetSelection.ogg',
  artemis_shotgun: 'https://calamitymod.wiki.gg/images/ArtemisShotgunLaser.ogg',
  artemis_spin_beam: 'https://calamitymod.wiki.gg/images/ArtemisSpinLaserbeam.ogg',
  apollo_missile_launch: 'https://calamitymod.wiki.gg/images/ApolloMissileLaunch.ogg?62119c'
}
export type MusicTrackName =
  | 'main'
  | 'gameplay'
  | 'boss'
  | 'universal_collapse'
  | 'astral_scourge'
  | 'infero_champion'
  | 'avatar_of_emptiness'

export interface AudioSettings {
  masterVolume: number
  musicVolume: number
  sfxVolume: number
  isMuted: boolean
}

export interface AudioServiceConfig {
  soundPath?: string
  musicPath?: string
  defaultSettings?: Partial<AudioSettings>
}

export const DEVOURER_YOUTUBE_URL =
  'https://www.youtube.com/watch?v=EaB1utQkmT8&list=RDEaB1utQkmT8&start_radio=1'
export const DEVOURER_YOUTUBE_VIDEO_ID = 'EaB1utQkmT8'
export const DEVOURER_BEAT_DROP_SECONDS = 11.6
export const ASTRAL_SCOURGE_YOUTUBE_URL =
  'https://www.youtube.com/watch?v=W70Q1R-inLc&list=PLsuCmTriuYXdOYZVaKyex5lIy3lT9K_PW&index=18'
export const ASTRAL_SCOURGE_YOUTUBE_VIDEO_ID = 'W70Q1R-inLc'
export const INFERO_CHAMPION_YOUTUBE_URL =
  'https://www.youtube.com/watch?v=ysBWFTxxoak&list=PLsuCmTriuYXdOYZVaKyex5lIy3lT9K_PW&index=31'
export const INFERO_CHAMPION_YOUTUBE_VIDEO_ID = 'ysBWFTxxoak'
export const AVATAR_OF_EMPTINESS_YOUTUBE_URL =
  'https://www.youtube.com/watch?v=_sVVwv6UKUQ&list=RD_sVVwv6UKUQ&start_radio=1'
export const AVATAR_OF_EMPTINESS_YOUTUBE_VIDEO_ID = '_sVVwv6UKUQ'
export const AVATAR_OF_EMPTINESS_YOUTUBE_START_SECONDS = 16

export function parseYouTubeVideoId(urlOrId: string): string | null {
  const trimmed = urlOrId.trim()
  if (!trimmed) return null
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed
  try {
    const parsed = new URL(trimmed)
    const host = parsed.hostname.replace(/^www\./, '')
    if (host === 'youtu.be') {
      const candidate = parsed.pathname.split('/').filter(Boolean)[0]
      return candidate && /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? candidate : null
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
      const vParam = parsed.searchParams.get('v')
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam
      const segments = parsed.pathname.split('/').filter(Boolean)
      if (
        (segments[0] === 'embed' || segments[0] === 'shorts') &&
        segments[1] &&
        /^[a-zA-Z0-9_-]{11}$/.test(segments[1])
      ) {
        return segments[1]
      }
    }
  } catch {
    return null
  }
  return null
}

export function buildYouTubeEmbedUrl(
  videoId: string,
  options: {
    autoplay?: boolean
    loop?: boolean
    origin?: string
    enableJsApi?: boolean
    startSeconds?: number
  } = {}
): string {
  const cleanId = parseYouTubeVideoId(videoId) || DEVOURER_YOUTUBE_VIDEO_ID
  const params = new URLSearchParams()
  params.set('autoplay', options.autoplay === false ? '0' : '1')
  if (options.enableJsApi !== false) {
    params.set('enablejsapi', '1')
  }
  if (options.loop !== false) {
    params.set('loop', '1')
    params.set('playlist', cleanId)
  }
  params.set('playsinline', '1')
  params.set('rel', '0')
  params.set('modestbranding', '1')
  params.set('iv_load_policy', '3')
  if (options.startSeconds && options.startSeconds > 0) {
    params.set('start', String(Math.floor(options.startSeconds)))
  }
  if (options.origin) {
    params.set('origin', options.origin)
  }
  return `https://www.youtube.com/embed/${cleanId}?${params.toString()}`
}

export interface MusicTrackMetadata {
  id: MusicTrackName
  title: string
  bpm?: number
  stepCount?: number
  youtubeVideoId?: string
  youtubeUrl?: string
  beatDropSeconds?: number
  youtubeStartSeconds?: number
}

export const MUSIC_TRACK_METADATA: Record<MusicTrackName, MusicTrackMetadata> = {
  main: {
    id: 'main',
    title: 'Protocol Standby',
    bpm: 110,
    stepCount: 64
  },
  gameplay: {
    id: 'gameplay',
    title: 'Neon Swarm',
    bpm: 128,
    stepCount: 64
  },
  boss: {
    id: 'boss',
    title: 'Overlord Engagement',
    bpm: 138,
    stepCount: 64
  },
  astral_scourge: {
    id: 'astral_scourge',
    title: 'Astral Scourge',
    youtubeVideoId: ASTRAL_SCOURGE_YOUTUBE_VIDEO_ID,
    youtubeUrl: ASTRAL_SCOURGE_YOUTUBE_URL
  },
  infero_champion: {
    id: 'infero_champion',
    title: 'Inferno Champion',
    youtubeVideoId: INFERO_CHAMPION_YOUTUBE_VIDEO_ID,
    youtubeUrl: INFERO_CHAMPION_YOUTUBE_URL
  },
  avatar_of_emptiness: {
    id: 'avatar_of_emptiness',
    title: 'Avatar of Emptiness',
    youtubeVideoId: AVATAR_OF_EMPTINESS_YOUTUBE_VIDEO_ID,
    youtubeUrl: AVATAR_OF_EMPTINESS_YOUTUBE_URL,
    youtubeStartSeconds: AVATAR_OF_EMPTINESS_YOUTUBE_START_SECONDS
  },
  universal_collapse: {
    id: 'universal_collapse',
    title: 'Universal Collapse',
    bpm: 148,
    stepCount: 128,
    youtubeVideoId: DEVOURER_YOUTUBE_VIDEO_ID,
    youtubeUrl: DEVOURER_YOUTUBE_URL,
    beatDropSeconds: DEVOURER_BEAT_DROP_SECONDS
  }
}

const DEFAULT_SETTINGS: AudioSettings = {
  masterVolume: 70,
  musicVolume: 50,
  sfxVolume: 80,
  isMuted: false
}

interface SoundToneSpec {
  freq: number
  endFreq: number
  duration: number
  wave: OscillatorType
  gain: number
  delay?: number
  attack?: number
  filterFreq?: number
  filterEndFreq?: number
  filterType?: BiquadFilterType
  filterQ?: number
}

interface SoundProfile {
  tones: SoundToneSpec[]
  noise?: {
    duration: number
    gain: number
    frequency: number
    endFrequency?: number
    filterType: BiquadFilterType
    q?: number
    attack?: number
    delay?: number
  }
  cooldownSeconds?: number
  pitchJitter?: number
}

const SOUND_PROFILES: Record<SoundType, SoundProfile> = {
  shoot: {
    tones: [
      { freq: 440, endFreq: 118, duration: 0.065, wave: 'triangle', gain: 0.085, attack: 0.004, filterType: 'lowpass', filterFreq: 1650, filterEndFreq: 480 },
      { freq: 210, endFreq: 72, duration: 0.055, wave: 'sine', gain: 0.065, attack: 0.004 }
    ],
    noise: { duration: 0.045, gain: 0.055, frequency: 1900, endFrequency: 620, filterType: 'bandpass', q: 1.2 },
    cooldownSeconds: 0.045,
    pitchJitter: 0.07
  },
  sword_slash: {
    tones: [
      { freq: 1460, endFreq: 780, duration: 0.11, wave: 'triangle', gain: 0.065, attack: 0.008, filterType: 'bandpass', filterFreq: 1950, filterEndFreq: 720, filterQ: 1.8 },
      { freq: 2680, endFreq: 1920, duration: 0.13, wave: 'sine', gain: 0.032, delay: 0.014, attack: 0.006 }
    ],
    noise: { duration: 0.15, gain: 0.135, frequency: 2650, endFrequency: 640, filterType: 'bandpass', q: 2.2, attack: 0.01 },
    cooldownSeconds: 0.06,
    pitchJitter: 0.07
  },
  scythe_cleave: {
    tones: [
      { freq: 720, endFreq: 260, duration: 0.17, wave: 'triangle', gain: 0.085, attack: 0.012, filterType: 'lowpass', filterFreq: 1500, filterEndFreq: 420 },
      { freq: 1480, endFreq: 760, duration: 0.16, wave: 'sine', gain: 0.042, delay: 0.018, attack: 0.01 },
      { freq: 170, endFreq: 68, duration: 0.16, wave: 'sine', gain: 0.09, attack: 0.01 }
    ],
    noise: { duration: 0.21, gain: 0.14, frequency: 1750, endFrequency: 340, filterType: 'bandpass', q: 1.85, attack: 0.014 },
    cooldownSeconds: 0.075,
    pitchJitter: 0.06
  },
  pistol_shot: {
    tones: [
      { freq: 480, endFreq: 105, duration: 0.055, wave: 'triangle', gain: 0.09, attack: 0.003, filterType: 'lowpass', filterFreq: 1900, filterEndFreq: 450 },
      { freq: 195, endFreq: 64, duration: 0.06, wave: 'sine', gain: 0.095, attack: 0.003 }
    ],
    noise: { duration: 0.048, gain: 0.085, frequency: 2150, endFrequency: 560, filterType: 'bandpass', q: 1.35, attack: 0.003 },
    cooldownSeconds: 0.045,
    pitchJitter: 0.08
  },
  shotgun_blast: {
    tones: [
      { freq: 250, endFreq: 48, duration: 0.13, wave: 'triangle', gain: 0.13, attack: 0.004, filterType: 'lowpass', filterFreq: 950, filterEndFreq: 240 },
      { freq: 140, endFreq: 42, duration: 0.14, wave: 'sine', gain: 0.13, attack: 0.004 }
    ],
    noise: { duration: 0.14, gain: 0.145, frequency: 2400, endFrequency: 380, filterType: 'lowpass', q: 0.9, attack: 0.004 },
    cooldownSeconds: 0.08,
    pitchJitter: 0.06
  },
  railgun_shot: {
    tones: [
      { freq: 1620, endFreq: 310, duration: 0.11, wave: 'triangle', gain: 0.095, attack: 0.004, filterType: 'lowpass', filterFreq: 2600, filterEndFreq: 680 },
      { freq: 2550, endFreq: 980, duration: 0.085, wave: 'sine', gain: 0.05, attack: 0.003 },
      { freq: 240, endFreq: 72, duration: 0.12, wave: 'sine', gain: 0.11, attack: 0.004 }
    ],
    noise: { duration: 0.11, gain: 0.105, frequency: 3200, endFrequency: 820, filterType: 'bandpass', q: 1.6, attack: 0.004 },
    cooldownSeconds: 0.065,
    pitchJitter: 0.05
  },
  laser_beam: {
    tones: [
      { freq: 680, endFreq: 390, duration: 0.14, wave: 'sine', gain: 0.075, attack: 0.016 },
      { freq: 520, endFreq: 260, duration: 0.15, wave: 'sawtooth', gain: 0.055, attack: 0.018, filterType: 'lowpass', filterFreq: 1450, filterEndFreq: 640, filterQ: 1.4 }
    ],
    noise: { duration: 0.11, gain: 0.038, frequency: 2200, endFrequency: 1100, filterType: 'bandpass', q: 1.5, attack: 0.015 },
    cooldownSeconds: 0.07,
    pitchJitter: 0.05
  },
  hammer_slam: {
    tones: [
      { freq: 165, endFreq: 38, duration: 0.23, wave: 'sine', gain: 0.19, attack: 0.005 },
      { freq: 340, endFreq: 98, duration: 0.18, wave: 'triangle', gain: 0.11, attack: 0.005, filterType: 'lowpass', filterFreq: 1050, filterEndFreq: 320 },
      { freq: 620, endFreq: 290, duration: 0.13, wave: 'sine', gain: 0.04, delay: 0.01, attack: 0.004 }
    ],
    noise: { duration: 0.2, gain: 0.15, frequency: 680, endFrequency: 170, filterType: 'lowpass', q: 0.85, attack: 0.005 },
    cooldownSeconds: 0.09,
    pitchJitter: 0.05
  },
  blade_throw: {
    tones: [
      { freq: 980, endFreq: 1620, duration: 0.07, wave: 'triangle', gain: 0.065, attack: 0.006, filterType: 'bandpass', filterFreq: 1600, filterQ: 2.0 },
      { freq: 1420, endFreq: 860, duration: 0.09, wave: 'sine', gain: 0.055, delay: 0.035, attack: 0.006 }
    ],
    noise: { duration: 0.12, gain: 0.085, frequency: 2650, endFrequency: 1200, filterType: 'bandpass', q: 2.4, attack: 0.006 },
    cooldownSeconds: 0.065,
    pitchJitter: 0.06
  },
  lightning_zap: {
    tones: [
      { freq: 1850, endFreq: 740, duration: 0.065, wave: 'triangle', gain: 0.07, attack: 0.003, filterType: 'bandpass', filterFreq: 2400, filterQ: 1.5 },
      { freq: 2480, endFreq: 1040, duration: 0.075, wave: 'sine', gain: 0.05, delay: 0.024, attack: 0.003 }
    ],
    noise: { duration: 0.1, gain: 0.115, frequency: 3800, endFrequency: 1300, filterType: 'highpass', q: 1.2, attack: 0.003 },
    cooldownSeconds: 0.065,
    pitchJitter: 0.09
  },
  ice_shatter: {
    tones: [
      { freq: 1567.98, endFreq: 1760, duration: 0.09, wave: 'sine', gain: 0.068, attack: 0.004 },
      { freq: 2349.32, endFreq: 2093, duration: 0.12, wave: 'sine', gain: 0.058, delay: 0.018, attack: 0.004 },
      { freq: 3135.96, endFreq: 2793.83, duration: 0.13, wave: 'sine', gain: 0.038, delay: 0.038, attack: 0.004 }
    ],
    noise: { duration: 0.11, gain: 0.068, frequency: 3600, endFrequency: 1900, filterType: 'highpass', q: 1.1, attack: 0.006 },
    cooldownSeconds: 0.065,
    pitchJitter: 0.05
  },
  fire_whoosh: {
    tones: [
      { freq: 165, endFreq: 76, duration: 0.18, wave: 'sine', gain: 0.085, attack: 0.024 }
    ],
    noise: { duration: 0.22, gain: 0.135, frequency: 480, endFrequency: 1220, filterType: 'bandpass', q: 1.1, attack: 0.028 },
    cooldownSeconds: 0.095,
    pitchJitter: 0.08
  },
  rocket_launch: {
    tones: [
      { freq: 220, endFreq: 68, duration: 0.13, wave: 'sine', gain: 0.11, attack: 0.008 },
      { freq: 360, endFreq: 190, duration: 0.16, wave: 'triangle', gain: 0.055, attack: 0.015, filterType: 'lowpass', filterFreq: 860, filterEndFreq: 380 }
    ],
    noise: { duration: 0.24, gain: 0.125, frequency: 520, endFrequency: 1450, filterType: 'bandpass', q: 1.15, attack: 0.016 },
    cooldownSeconds: 0.08,
    pitchJitter: 0.06
  },
  void_vortex: {
    tones: [
      { freq: 230, endFreq: 78, duration: 0.26, wave: 'sine', gain: 0.11, attack: 0.03 },
      { freq: 175, endFreq: 64, duration: 0.28, wave: 'triangle', gain: 0.08, attack: 0.035, filterType: 'lowpass', filterFreq: 560, filterEndFreq: 220, filterQ: 1.8 }
    ],
    noise: { duration: 0.25, gain: 0.09, frequency: 940, endFrequency: 280, filterType: 'bandpass', q: 1.6, attack: 0.025 },
    cooldownSeconds: 0.11,
    pitchJitter: 0.05
  },
  siphon_drain: {
    tones: [
      { freq: 330, endFreq: 660, duration: 0.16, wave: 'sine', gain: 0.085, attack: 0.022 },
      { freq: 495, endFreq: 990, duration: 0.16, wave: 'sine', gain: 0.055, delay: 0.028, attack: 0.02 }
    ],
    noise: { duration: 0.16, gain: 0.045, frequency: 1300, endFrequency: 2200, filterType: 'bandpass', q: 1.9, attack: 0.02 },
    cooldownSeconds: 0.1,
    pitchJitter: 0.05
  },
  orbital_strike: {
    tones: [
      { freq: 1180, endFreq: 1620, duration: 0.055, wave: 'sine', gain: 0.065, attack: 0.004 },
      { freq: 185, endFreq: 40, duration: 0.26, wave: 'sine', gain: 0.17, delay: 0.045, attack: 0.008 },
      { freq: 340, endFreq: 86, duration: 0.22, wave: 'triangle', gain: 0.095, delay: 0.045, attack: 0.008, filterType: 'lowpass', filterFreq: 1100, filterEndFreq: 260 }
    ],
    noise: { duration: 0.25, gain: 0.145, frequency: 1350, endFrequency: 240, filterType: 'lowpass', q: 0.9, delay: 0.045, attack: 0.008 },
    cooldownSeconds: 0.1,
    pitchJitter: 0.04
  },
  hit: {
    tones: [
      { freq: 195, endFreq: 68, duration: 0.068, wave: 'triangle', gain: 0.095, attack: 0.004, filterType: 'lowpass', filterFreq: 950, filterEndFreq: 280 }
    ],
    noise: { duration: 0.045, gain: 0.06, frequency: 1450, endFrequency: 650, filterType: 'bandpass', q: 1.2 },
    cooldownSeconds: 0.05,
    pitchJitter: 0.09
  },
  crit: {
    tones: [
      { freq: 880, endFreq: 540, duration: 0.075, wave: 'triangle', gain: 0.085, attack: 0.004, filterType: 'lowpass', filterFreq: 2200 },
      { freq: 1318.5, endFreq: 1760, duration: 0.1, wave: 'sine', gain: 0.09, delay: 0.016, attack: 0.004 }
    ],
    noise: { duration: 0.055, gain: 0.065, frequency: 3200, endFrequency: 1800, filterType: 'highpass', q: 1.0 },
    cooldownSeconds: 0.07,
    pitchJitter: 0.05
  },
  player_hit: {
    tones: [
      { freq: 155, endFreq: 54, duration: 0.16, wave: 'triangle', gain: 0.16, attack: 0.006, filterType: 'lowpass', filterFreq: 720, filterEndFreq: 210 },
      { freq: 105, endFreq: 42, duration: 0.19, wave: 'sine', gain: 0.16, attack: 0.006 }
    ],
    noise: { duration: 0.11, gain: 0.11, frequency: 650, endFrequency: 220, filterType: 'lowpass', q: 0.9 },
    cooldownSeconds: 0.12
  },
  dash: {
    tones: [
      { freq: 440, endFreq: 190, duration: 0.14, wave: 'sine', gain: 0.095, attack: 0.01 },
      { freq: 680, endFreq: 310, duration: 0.12, wave: 'sine', gain: 0.06, delay: 0.015, attack: 0.01 }
    ],
    noise: { duration: 0.17, gain: 0.115, frequency: 2100, endFrequency: 680, filterType: 'bandpass', q: 1.5, attack: 0.01 },
    cooldownSeconds: 0.12
  },
  explosion: {
    tones: [
      { freq: 138, endFreq: 34, duration: 0.3, wave: 'triangle', gain: 0.16, attack: 0.008, filterType: 'lowpass', filterFreq: 680, filterEndFreq: 160 },
      { freq: 92, endFreq: 28, duration: 0.35, wave: 'sine', gain: 0.21, attack: 0.008 }
    ],
    noise: { duration: 0.34, gain: 0.17, frequency: 1100, endFrequency: 210, filterType: 'lowpass', q: 0.85, attack: 0.008 },
    cooldownSeconds: 0.085
  },
  coin: {
    tones: [
      { freq: 1046.5, endFreq: 1174.66, duration: 0.055, wave: 'sine', gain: 0.1, attack: 0.004 },
      { freq: 1567.98, endFreq: 1760, duration: 0.095, wave: 'sine', gain: 0.105, delay: 0.04, attack: 0.004 }
    ],
    cooldownSeconds: 0.04,
    pitchJitter: 0.03
  },
  levelup: {
    tones: [
      { freq: 523.25, endFreq: 523.25, duration: 0.12, wave: 'triangle', gain: 0.11, attack: 0.008, filterType: 'lowpass', filterFreq: 1800 },
      { freq: 659.25, endFreq: 659.25, duration: 0.12, wave: 'triangle', gain: 0.11, delay: 0.07, attack: 0.008, filterType: 'lowpass', filterFreq: 2000 },
      { freq: 783.99, endFreq: 783.99, duration: 0.14, wave: 'sine', gain: 0.12, delay: 0.14, attack: 0.008 },
      { freq: 1046.5, endFreq: 1174.66, duration: 0.28, wave: 'sine', gain: 0.14, delay: 0.21, attack: 0.01 }
    ],
    cooldownSeconds: 0.18
  },
  upgrade: {
    tones: [
      { freq: 587.33, endFreq: 659.25, duration: 0.09, wave: 'sine', gain: 0.11, attack: 0.006 },
      { freq: 880, endFreq: 1046.5, duration: 0.15, wave: 'sine', gain: 0.115, delay: 0.055, attack: 0.006 },
      { freq: 1318.5, endFreq: 1568, duration: 0.18, wave: 'sine', gain: 0.085, delay: 0.105, attack: 0.008 }
    ],
    cooldownSeconds: 0.08
  },
  powerup: {
    tones: [
      { freq: 440, endFreq: 880, duration: 0.16, wave: 'sine', gain: 0.12, attack: 0.01 },
      { freq: 659.25, endFreq: 1318.5, duration: 0.2, wave: 'sine', gain: 0.1, delay: 0.045, attack: 0.01 }
    ],
    cooldownSeconds: 0.12
  },
  gameover: {
    tones: [
      { freq: 311.13, endFreq: 277.18, duration: 0.24, wave: 'triangle', gain: 0.14, attack: 0.012, filterType: 'lowpass', filterFreq: 980 },
      { freq: 233.08, endFreq: 196, duration: 0.28, wave: 'triangle', gain: 0.14, delay: 0.18, attack: 0.012, filterType: 'lowpass', filterFreq: 820 },
      { freq: 155.56, endFreq: 73.42, duration: 0.52, wave: 'sine', gain: 0.18, delay: 0.36, attack: 0.015 }
    ],
    cooldownSeconds: 0.4
  },
  wave: {
    tones: [
      { freq: 293.66, endFreq: 440, duration: 0.2, wave: 'sine', gain: 0.11, attack: 0.015 },
      { freq: 440, endFreq: 587.33, duration: 0.24, wave: 'sine', gain: 0.1, delay: 0.08, attack: 0.015 }
    ],
    cooldownSeconds: 0.18
  },
  boss_warning: {
    tones: [
      { freq: 146.83, endFreq: 220, duration: 0.26, wave: 'sawtooth', gain: 0.12, attack: 0.018, filterType: 'lowpass', filterFreq: 720, filterEndFreq: 1100 },
      { freq: 220, endFreq: 130.81, duration: 0.34, wave: 'sawtooth', gain: 0.12, delay: 0.24, attack: 0.018, filterType: 'lowpass', filterFreq: 980, filterEndFreq: 460 },
      { freq: 73.42, endFreq: 55, duration: 0.54, wave: 'sine', gain: 0.17, delay: 0.05, attack: 0.02 }
    ],
    noise: { duration: 0.45, gain: 0.095, frequency: 700, endFrequency: 360, filterType: 'bandpass', q: 1.0 },
    cooldownSeconds: 0.5
  },
  click: {
    tones: [
      { freq: 620, endFreq: 380, duration: 0.032, wave: 'sine', gain: 0.08, attack: 0.003 },
      { freq: 1180, endFreq: 780, duration: 0.022, wave: 'triangle', gain: 0.03, attack: 0.002, filterType: 'lowpass', filterFreq: 1600 }
    ],
    cooldownSeconds: 0.03
  },
  select: {
    tones: [
      { freq: 784, endFreq: 880, duration: 0.06, wave: 'sine', gain: 0.09, attack: 0.005 },
      { freq: 1174.66, endFreq: 1318.5, duration: 0.085, wave: 'sine', gain: 0.072, delay: 0.035, attack: 0.005 }
    ],
    cooldownSeconds: 0.04
  },
  error: {
    tones: [
      { freq: 205, endFreq: 148, duration: 0.1, wave: 'triangle', gain: 0.11, attack: 0.008, filterType: 'lowpass', filterFreq: 760 },
      { freq: 160, endFreq: 108, duration: 0.13, wave: 'triangle', gain: 0.095, delay: 0.08, attack: 0.008, filterType: 'lowpass', filterFreq: 620 }
    ],
    cooldownSeconds: 0.12
  }
}

export function getWeaponSoundType(upgradeId: string): SoundType {
  switch (upgradeId) {
    case 'wpn_muramasa':
    case 'wpn_crimson_railblade':
    case 'wpn_chrono_halberd':
    case 'wpn_crafted_temporal_sentinel':
    case 'upg_12':
      return 'sword_slash'
    case 'wpn_void_reaper':
    case 'wpn_crafted_solar_void_reaper':
    case 'wpn_crafted_chronos_oblivion':
    case 'wpn_crafted_eternity_sovereign':
    case 'wpn_grim_reaper':
      return 'scythe_cleave'
    case 'wpn_rusty_pistol':
    case 'wpn_pulse_carbine':
    case 'wpn_crafted_aegis_commander':
    case 'upg_13':
      return 'pistol_shot'
    case 'upg_16':
      return 'shotgun_blast'
    case 'wpn_phantom_sniper':
    case 'wpn_cryo_railgun':
    case 'wpn_crafted_prismstorm_lance':
    case 'wpn_celestial_seraph_bow':
    case 'wpn_crafted_ember_railbow':
    case 'wpn_crafted_singularity_ballista':
    case 'upg_a2_03':
    case 'upg_a4_03':
      return 'railgun_shot'
    case 'wpn_plasma_lance':
    case 'wpn_chrono_gatling':
    case 'wpn_abyss_beam':
    case 'wpn_astral_prism_cannon':
    case 'wpn_crafted_chronos_warden':
    case 'wpn_aegis_drone_core':
    case 'wpn_void_serpent_sigil':
    case 'wpn_celestial_leviathan':
    case 'wpn_crafted_astral_choir':
    case 'wpn_arcane_prism_tome':
    case 'upg_03':
    case 'upg_a3_01':
    case 'upg_a4_02':
      return 'laser_beam'
    case 'wpn_nova_hammer':
    case 'wpn_solar_flail':
    case 'wpn_cinder_hound_pack':
    case 'wpn_crafted_forge_juggernaut':
      return 'hammer_slam'
    case 'wpn_storm_glaive':
    case 'wpn_crafted_emerald_prism_monarch':
    case 'upg_05':
      return 'blade_throw'
    case 'wpn_misfire_coil':
    case 'wpn_tempest_sphere':
    case 'upg_06':
      return 'lightning_zap'
    case 'wpn_permafrost_spire':
    case 'wpn_crafted_astral_vortex_colossus':
    case 'upg_18':
    case 'upg_a2_06':
      return 'ice_shatter'
    case 'upg_10':
    case 'upg_21':
    case 'upg_a2_04':
    case 'upg_a3_03':
    case 'wpn_crafted_starforge_grimoire':
      return 'fire_whoosh'
    case 'wpn_bent_launcher':
    case 'wpn_celestial_swarm':
    case 'upg_02':
      return 'rocket_launch'
    case 'wpn_crafted_astral_scourge':
    case 'wpn_crafted_astral_tempest':
    case 'wpn_abyssal_comet_scepter':
    case 'upg_17':
    case 'upg_a2_01':
    case 'upg_a4_01':
      return 'void_vortex'
    case 'upg_19':
    case 'wpn_starheart_wisp':
      return 'siphon_drain'
    case 'wpn_celestial_judgment':
    case 'wpn_solar_astrolabe_staff':
    case 'upg_07':
      return 'orbital_strike'
    case 'upg_04':
      return 'powerup'
    default:
      return 'shoot'
  }
}

const midiToHz = (midi: number): number => 440 * Math.pow(2, (midi - 69) / 12)

// MIDI note constants for standard arena procedural themes
const NOTE = {
  E2: 40,
  Fs2: 42,
  G2: 43,
  A2: 45,
  B2: 47,
  C3: 48,
  D3: 50,
  E3: 52,
  G3: 55,
  A3: 57,
  B3: 59,
  C4: 60
} as const

/**
 * Audio Service for managing sound effects and music
 */
export class AudioService {
  private settings: AudioSettings
  private soundCache: Map<string, Howl> = new Map()
  private musicCache: Map<string, Howl> = new Map()
  private currentMusic: Howl | null = null
  private currentMusicName: MusicTrackName | null = null
  private isMusicPaused: boolean = false
  private externalYouTubeActive: boolean = false
  private audioCtx: AudioContext | null = null
  private musicGainNode: GainNode | null = null
  private noiseBuffer: AudioBuffer | null = null
  private schedulerTimer: ReturnType<typeof setInterval> | null = null
  private nextStepTime: number = 0
  private currentStep: number = 0
  private isInitialized: boolean = false
  private exoSoundCooldowns: Partial<Record<ExoMechSoundType, number>> = {}
  private bossEncounterSoundCooldowns: Partial<Record<BossEncounterSoundType, number>> = {}
  private soundCooldowns: Partial<Record<SoundType, number>> = {}
  private avatarOriginalGlobalCooldownUntil = 0
  private storageKey: string = 'swarm-protocol-audio-settings'

  constructor(config: AudioServiceConfig = {}) {
    void config.soundPath
    void config.musicPath
    this.settings = { ...DEFAULT_SETTINGS, ...config.defaultSettings }
    this.loadSettings()
  }

  /**
   * Initialize the audio service
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return
    this.updateGlobalVolume()
    this.isInitialized = true
  }

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!this.audioCtx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (Ctx) {
        this.audioCtx = new Ctx()
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {})
    }
    if (this.audioCtx && !this.musicGainNode) {
      this.musicGainNode = this.audioCtx.createGain()
      this.musicGainNode.gain.setValueAtTime(
        this.settings.isMuted ? 0 : this.getMusicVolume(),
        this.audioCtx.currentTime
      )
      this.musicGainNode.connect(this.audioCtx.destination)
    }
    return this.audioCtx
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer | null {
    if (this.noiseBuffer) return this.noiseBuffer
    try {
      const length = Math.floor(ctx.sampleRate * 0.55)
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1
      }
      this.noiseBuffer = buffer
      return buffer
    } catch {
      return null
    }
  }

  private syncMusicGainNode(): void {
    if (!this.audioCtx || !this.musicGainNode) return
    const suppressProcedural =
      this.externalYouTubeActive &&
      Boolean(this.currentMusicName && MUSIC_TRACK_METADATA[this.currentMusicName]?.youtubeVideoId)
    const targetGain = this.settings.isMuted || suppressProcedural ? 0 : this.getMusicVolume()
    try {
      this.musicGainNode.gain.setTargetAtTime(targetGain, this.audioCtx.currentTime, 0.03)
    } catch {
      this.musicGainNode.gain.value = targetGain
    }
  }

  setExternalYouTubeActive(active: boolean): void {
    this.externalYouTubeActive = active
    this.syncMusicGainNode()
  }

  isExternalYouTubeActive(): boolean {
    return this.externalYouTubeActive
  }

  getEffectiveMusicVolumePercent(): number {
    if (this.settings.isMuted) return 0
    return Math.max(0, Math.min(100, Math.round(this.getMusicVolume() * 100)))
  }

  /** Resume/create Web Audio API context safely on first user gesture */
  unlock(): void {
    this.getAudioContext()
  }

  /**
   * Play a sound effect (Howl cache if loaded, otherwise synthesized multi-voice Web Audio SFX)
   */
  playSound(soundType: SoundType): void {
    if (this.settings.isMuted) return

    const sfxLevel = this.getSfxVolume()
    if (sfxLevel <= 0) return

    const sound = this.soundCache.get(soundType)
    if (sound) {
      sound.volume(sfxLevel)
      sound.play()
      return
    }

    const ctx = this.getAudioContext()
    const profile = SOUND_PROFILES[soundType] || SOUND_PROFILES.click
    if (!ctx) return

    const nowMs = typeof performance === 'undefined' ? Date.now() : performance.now()
    const cooldownMs = (profile.cooldownSeconds ?? 0.03) * 1000
    const nextAllowedMs = this.soundCooldowns[soundType] ?? 0
    if (nowMs < nextAllowedMs) return
    this.soundCooldowns[soundType] = nowMs + cooldownMs

    try {
      const now = ctx.currentTime
      const jitter = profile.pitchJitter
        ? 1 + (Math.random() * 2 - 1) * profile.pitchJitter
        : 1

      for (const tone of profile.tones) {
        const startsAt = now + (tone.delay ?? 0)
        const osc = ctx.createOscillator()
        const gainNode = ctx.createGain()

        osc.type = tone.wave
        osc.frequency.setValueAtTime(Math.max(20, tone.freq * jitter), startsAt)
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(20, tone.endFreq * jitter),
          startsAt + tone.duration
        )

        const attack = Math.min(tone.duration * 0.45, Math.max(0.002, tone.attack ?? 0.008))
        const peak = Math.max(0.0008, tone.gain * sfxLevel)
        gainNode.gain.setValueAtTime(0.0005, startsAt)
        gainNode.gain.exponentialRampToValueAtTime(peak, startsAt + attack)
        gainNode.gain.exponentialRampToValueAtTime(0.0005, startsAt + tone.duration)

        if (tone.filterType && tone.filterFreq) {
          const filter = ctx.createBiquadFilter()
          filter.type = tone.filterType
          const startCutoff = Math.max(40, tone.filterFreq * jitter)
          const endCutoff = Math.max(40, (tone.filterEndFreq ?? tone.filterFreq) * jitter)
          filter.frequency.setValueAtTime(startCutoff, startsAt)
          if (endCutoff !== startCutoff) {
            filter.frequency.exponentialRampToValueAtTime(endCutoff, startsAt + tone.duration)
          }
          filter.Q.setValueAtTime(tone.filterQ ?? 1.0, startsAt)
          osc.connect(filter)
          filter.connect(gainNode)
        } else {
          osc.connect(gainNode)
        }
        gainNode.connect(ctx.destination)

        osc.start(startsAt)
        osc.stop(startsAt + tone.duration + 0.015)
      }

      if (profile.noise) {
        const noiseBuffer = this.getNoiseBuffer(ctx)
        if (noiseBuffer) {
          const startsAt = now + (profile.noise.delay ?? 0)
          const source = ctx.createBufferSource()
          const filter = ctx.createBiquadFilter()
          const gainNode = ctx.createGain()

          source.buffer = noiseBuffer
          filter.type = profile.noise.filterType
          const startCutoff = Math.max(40, profile.noise.frequency * jitter)
          const endCutoff = Math.max(40, (profile.noise.endFrequency ?? profile.noise.frequency) * jitter)
          filter.frequency.setValueAtTime(startCutoff, startsAt)
          if (endCutoff !== startCutoff) {
            filter.frequency.exponentialRampToValueAtTime(endCutoff, startsAt + profile.noise.duration)
          }
          filter.Q.setValueAtTime(profile.noise.q ?? 0.9, startsAt)

          const attack = Math.min(profile.noise.duration * 0.4, Math.max(0.003, profile.noise.attack ?? 0.008))
          const peak = Math.max(0.0008, profile.noise.gain * sfxLevel)
          gainNode.gain.setValueAtTime(0.0005, startsAt)
          gainNode.gain.exponentialRampToValueAtTime(peak, startsAt + attack)
          gainNode.gain.exponentialRampToValueAtTime(0.0005, startsAt + profile.noise.duration)

          source.connect(filter)
          filter.connect(gainNode)
          gainNode.connect(ctx.destination)

          source.start(startsAt)
          source.stop(startsAt + profile.noise.duration + 0.015)
        }
      }
    } catch {
      // Ignore autoplay blocks prior to user gesture
    }
  }

  /** Plays original Avatar recordings or synthesized cues for the other encounters. */
  playBossEncounterSound(soundType: BossEncounterSoundType): void {
    if (this.settings.isMuted) return
    const volume = this.getSfxVolume()
    if (volume <= 0) return

    const avatarAsset = AVATAR_ORIGINAL_SFX_ASSETS[soundType]
    if (avatarAsset) {
      // Howler applies master gain globally; do not multiply it a second time.
      this.playOriginalAvatarSound(soundType, avatarAsset, this.settings.sfxVolume / 100)
      return
    }

    const ctx = this.getAudioContext()
    if (!ctx) return
    const profile = BOSS_ENCOUNTER_SOUND_PROFILES[soundType as keyof typeof BOSS_ENCOUNTER_SOUND_PROFILES]
    if (!profile) return
    const now = ctx.currentTime
    if (now < (this.bossEncounterSoundCooldowns[soundType] ?? 0)) return
    this.bossEncounterSoundCooldowns[soundType] = now + (profile.cooldown ?? 0.12)

    try {
      for (const tone of profile.tones) {
        const startsAt = now + (tone.delay ?? 0)
        const oscillator = ctx.createOscillator()
        const gain = ctx.createGain()
        oscillator.type = tone.wave
        oscillator.frequency.setValueAtTime(Math.max(20, tone.frequency), startsAt)
        oscillator.frequency.exponentialRampToValueAtTime(
          Math.max(20, tone.endFrequency),
          startsAt + tone.duration
        )
        gain.gain.setValueAtTime(0.001, startsAt)
        gain.gain.exponentialRampToValueAtTime(Math.max(0.001, tone.gain * volume), startsAt + 0.012)
        gain.gain.exponentialRampToValueAtTime(0.001, startsAt + tone.duration)
        oscillator.connect(gain)
        gain.connect(ctx.destination)
        oscillator.start(startsAt)
        oscillator.stop(startsAt + tone.duration + 0.015)
      }

      if (profile.noise) {
        const noiseBuffer = this.getNoiseBuffer(ctx)
        if (noiseBuffer) {
          const startsAt = now + (profile.noise.delay ?? 0)
          const source = ctx.createBufferSource()
          const filter = ctx.createBiquadFilter()
          const gain = ctx.createGain()
          source.buffer = noiseBuffer
          filter.type = profile.noise.wave ?? 'bandpass'
          filter.frequency.setValueAtTime(profile.noise.frequency, startsAt)
          filter.Q.setValueAtTime(0.7, startsAt)
          gain.gain.setValueAtTime(0.001, startsAt)
          gain.gain.exponentialRampToValueAtTime(
            Math.max(0.001, profile.noise.gain * volume),
            startsAt + 0.015
          )
          gain.gain.exponentialRampToValueAtTime(0.001, startsAt + profile.noise.duration)
          source.connect(filter)
          filter.connect(gain)
          gain.connect(ctx.destination)
          source.start(startsAt)
          source.stop(startsAt + profile.noise.duration + 0.015)
        }
      }
    } catch {
      // Some browsers block new nodes until the first user gesture.
    }
  }

  private playOriginalAvatarSound(
    soundType: BossEncounterSoundType,
    assetPath: string,
    volume: number
  ): void {
    if (typeof window === 'undefined') return

    const now = typeof performance === 'undefined' ? Date.now() / 1000 : performance.now() / 1000
    const priorityAvatarCue =
      soundType === 'nameless_spawn' ||
      soundType === 'nameless_phase' ||
      soundType === 'nameless_creation' ||
      soundType === 'nameless_victory' ||
      soundType === 'avatar_scream'
    if (!priorityAvatarCue && now < this.avatarOriginalGlobalCooldownUntil) return
    const cooldown = priorityAvatarCue ? 0.2 : 0.38
    if (now < (this.bossEncounterSoundCooldowns[soundType] ?? 0)) return
    this.bossEncounterSoundCooldowns[soundType] = now + cooldown
    if (!priorityAvatarCue) this.avatarOriginalGlobalCooldownUntil = now + 0.24

    const cacheKey = `avatar_original_${assetPath}`
    let sound = this.soundCache.get(cacheKey)
    if (!sound) {
      sound = new Howl({
        src: [assetPath],
        format: ['ogg'],
        preload: true,
        volume,
        onloaderror: (_id, error) => {
          console.warn(`Failed to load original Avatar sound ${assetPath}`, error)
        }
      })
      this.soundCache.set(cacheKey, sound)
    }
    sound.volume(volume)
    if (sound.playing()) return
    sound.play()
  }

  /** Streams the corresponding original wiki recording under the user's SFX volume setting. */
  playExoMechSound(soundType: ExoMechSoundType): void {
    if (this.settings.isMuted) return
    const volume = this.getSfxVolume()
    if (volume <= 0) return
    const src = EXO_MECH_WIKI_AUDIO_URLS[soundType]
    if (!src) return
    const now = typeof performance === 'undefined' ? Date.now() / 1000 : performance.now() / 1000
    const cooldown = soundType === 'ares_circle_laser_loop' ? 0.2 : 0.08
    if (now < (this.exoSoundCooldowns[soundType] ?? 0)) return
    this.exoSoundCooldowns[soundType] = now + cooldown

    const cacheKey = `exo_wiki_${soundType}`
    let sound = this.soundCache.get(cacheKey)
    if (!sound) {
      sound = new Howl({
        src: [src],
        format: ['ogg'],
        html5: true,
        preload: true,
        loop: soundType === 'ares_circle_laser_loop',
        volume,
        onloaderror: (_id, error) => {
          const message = String(error ?? '')
          if (!message.toLowerCase().includes('no audio support')) {
            console.warn(`Failed to load wiki mech sound ${EXO_MECH_WIKI_SOUND_CUES[soundType]}`, error)
          }
        }
      })
      this.soundCache.set(cacheKey, sound)
    }
    sound.volume(volume)
    if (soundType === 'ares_circle_laser_loop' && sound.playing()) return
    sound.play()
  }

  stopExoMechSound(soundType: ExoMechSoundType): void {
    this.soundCache.get(`exo_wiki_${soundType}`)?.stop()
  }

  /**
   * Play music track (YouTube stream for YouTube-backed boss themes, otherwise Howl/Web Audio synth)
   */
  playMusic(name: MusicTrackName): void {
    this.stopMusic()
    this.currentMusicName = name
    this.isMusicPaused = false

    if (MUSIC_TRACK_METADATA[name]?.youtubeVideoId) {
      // YouTube-backed boss themes play strictly via the hidden player.
      this.externalYouTubeActive = true
      this.syncMusicGainNode()
      return
    }

    const music = this.musicCache.get(name)
    if (music) {
      if (!this.settings.isMuted) {
        music.volume(this.getMusicVolume())
        music.play()
      }
      this.currentMusic = music
      return
    }

    this.startProceduralMusic(name)
  }

  private startProceduralMusic(name: MusicTrackName): void {
    if (MUSIC_TRACK_METADATA[name]?.youtubeVideoId) return
    const ctx = this.getAudioContext()
    if (!ctx || !this.musicGainNode) return

    this.syncMusicGainNode()
    const meta = MUSIC_TRACK_METADATA[name]
    const stepDuration = 60 / (meta.bpm ?? 120) / 4 // 16th-note grid
    const stepCount = meta.stepCount ?? 64
    this.currentStep = 0
    this.nextStepTime = ctx.currentTime + 0.04

    const scheduleAheadTime = 0.14
    this.schedulerTimer = setInterval(() => {
      if (!this.audioCtx || !this.currentMusicName || this.isMusicPaused) return
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {})
      }
      while (this.nextStepTime < this.audioCtx.currentTime + scheduleAheadTime) {
        this.scheduleMusicStep(this.currentMusicName, this.currentStep, this.nextStepTime, stepDuration)
        this.nextStepTime += stepDuration
        this.currentStep = (this.currentStep + 1) % stepCount
      }
    }, 35)
  }

  private scheduleMusicStep(
    track: MusicTrackName,
    step: number,
    time: number,
    stepDur: number
  ): void {
    const ctx = this.audioCtx
    const dest = this.musicGainNode
    if (!ctx || !dest || this.settings.isMuted || this.getMusicVolume() <= 0) return
    if (MUSIC_TRACK_METADATA[track]?.youtubeVideoId) return

    if (track === 'boss') {
      const bassPattern = [NOTE.E2, NOTE.E2, NOTE.G2, NOTE.A2, NOTE.B2, NOTE.A2, NOTE.G2, NOTE.Fs2]
      const chordIdx = Math.floor(step / 16) % 4
      const root = bassPattern[chordIdx * 2 + (Math.floor(step / 8) % 2)]
      if (step % 2 === 0) {
        this.triggerSynthTone(ctx, dest, midiToHz(root), time, stepDur * 1.5, 'sawtooth', 0.14, 900)
      }
      if (step % 4 === 0) {
        this.triggerKick(ctx, dest, time, 0.24)
      }
      if (step % 8 === 4) {
        this.triggerSnare(ctx, dest, time, 0.14)
      }
      if (step % 2 === 1) {
        this.triggerHiHat(ctx, dest, time, 0.05)
      }
      return
    }

    if (track === 'gameplay') {
      const arpNotes = [NOTE.A2, NOTE.E3, NOTE.A3, NOTE.C4, NOTE.B3, NOTE.E3, NOTE.G3, NOTE.B3]
      if (step % 2 === 0) {
        const idx = (step / 2) % arpNotes.length
        this.triggerSynthTone(ctx, dest, midiToHz(arpNotes[idx]), time, stepDur * 1.4, 'triangle', 0.09, 1400)
      }
      if (step % 4 === 0) {
        this.triggerKick(ctx, dest, time, 0.18)
      }
      if (step % 8 === 4) {
        this.triggerSnare(ctx, dest, time, 0.09)
      }
      return
    }

    // 'main' ambient standby pulse
    if (step % 16 === 0) {
      const padNotes = [NOTE.E3, NOTE.B3, NOTE.C3, NOTE.D3]
      const n = padNotes[Math.floor(step / 16) % padNotes.length]
      this.triggerSynthTone(ctx, dest, midiToHz(n), time, stepDur * 12, 'sine', 0.08, 800)
    }
  }

  private triggerSynthTone(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    time: number,
    duration: number,
    wave: OscillatorType,
    peakGain: number,
    cutoffHz: number
  ): void {
    try {
      const osc = ctx.createOscillator()
      const filter = ctx.createBiquadFilter()
      const gain = ctx.createGain()

      osc.type = wave
      osc.frequency.setValueAtTime(freq, time)

      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(cutoffHz, time)

      gain.gain.setValueAtTime(0.0001, time)
      gain.gain.linearRampToValueAtTime(peakGain, time + 0.008)
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration)

      osc.connect(filter)
      filter.connect(gain)
      gain.connect(dest)

      osc.start(time)
      osc.stop(time + duration + 0.02)
    } catch {
      // Ignore Web Audio scheduling errors
    }
  }

  private triggerKick(ctx: AudioContext, dest: AudioNode, time: number, peakGain: number): void {
    try {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(145, time)
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.09)
      gain.gain.setValueAtTime(peakGain, time)
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.13)
      osc.connect(gain)
      gain.connect(dest)
      osc.start(time)
      osc.stop(time + 0.14)
    } catch {
      // Ignore
    }
  }

  private triggerSnare(ctx: AudioContext, dest: AudioNode, time: number, peakGain: number): void {
    const noiseBuf = this.getNoiseBuffer(ctx)
    try {
      if (noiseBuf) {
        const noise = ctx.createBufferSource()
        noise.buffer = noiseBuf
        const filter = ctx.createBiquadFilter()
        filter.type = 'bandpass'
        filter.frequency.setValueAtTime(1850, time)
        const nGain = ctx.createGain()
        nGain.gain.setValueAtTime(peakGain, time)
        nGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.12)
        noise.connect(filter)
        filter.connect(nGain)
        nGain.connect(dest)
        noise.start(time)
        noise.stop(time + 0.13)
      }
      const body = ctx.createOscillator()
      const bGain = ctx.createGain()
      body.type = 'triangle'
      body.frequency.setValueAtTime(195, time)
      body.frequency.exponentialRampToValueAtTime(95, time + 0.06)
      bGain.gain.setValueAtTime(peakGain * 0.75, time)
      bGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.08)
      body.connect(bGain)
      bGain.connect(dest)
      body.start(time)
      body.stop(time + 0.09)
    } catch {
      // Ignore
    }
  }

  private triggerHiHat(ctx: AudioContext, dest: AudioNode, time: number, peakGain: number): void {
    const noiseBuf = this.getNoiseBuffer(ctx)
    if (!noiseBuf) return
    try {
      const noise = ctx.createBufferSource()
      noise.buffer = noiseBuf
      const filter = ctx.createBiquadFilter()
      filter.type = 'highpass'
      filter.frequency.setValueAtTime(6800, time)
      const gain = ctx.createGain()
      gain.gain.setValueAtTime(peakGain, time)
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045)
      noise.connect(filter)
      filter.connect(gain)
      gain.connect(dest)
      noise.start(time)
      noise.stop(time + 0.05)
    } catch {
      // Ignore
    }
  }

  /**
   * Stop music
   */
  stopMusic(): void {
    if (this.schedulerTimer !== null) {
      clearInterval(this.schedulerTimer)
      this.schedulerTimer = null
    }
    if (this.currentMusic) {
      this.currentMusic.stop()
      this.currentMusic = null
    }
    this.currentMusicName = null
    this.isMusicPaused = false
    this.externalYouTubeActive = false
    this.syncMusicGainNode()
  }

  /**
   * Pause music
   */
  pauseMusic(): void {
    if (this.currentMusic) {
      this.currentMusic.pause()
    }
    this.isMusicPaused = true
  }

  /**
   * Resume music
   */
  resumeMusic(): void {
    if (this.currentMusic) {
      this.currentMusic.play()
    }
    this.isMusicPaused = false
    if (this.audioCtx) {
      this.nextStepTime = this.audioCtx.currentTime + 0.04
    }
  }

  /**
   * Stop all sounds
   */
  stopAll(): void {
    Howler.stop()
    this.stopMusic()
  }

  getCurrentMusicTrack(): MusicTrackName | null {
    return this.currentMusicName
  }

  isMusicPlaying(): boolean {
    return this.currentMusicName !== null && !this.isMusicPaused && !this.settings.isMuted
  }

  /**
   * Update audio settings
   */
  updateSettings(settings: Partial<AudioSettings>): void {
    this.settings = { ...this.settings, ...settings }
    this.saveSettings()
    this.updateGlobalVolume()
    this.syncMusicGainNode()

    for (const [key, sound] of this.soundCache) {
      if (key.startsWith('avatar_original_')) {
        sound.volume(this.settings.sfxVolume / 100)
        sound.mute(this.settings.isMuted)
      }
    }

    if (this.currentMusic) {
      this.currentMusic.volume(this.getMusicVolume())
    }
  }

  /**
   * Get current settings
   */
  getSettings(): AudioSettings {
    return { ...this.settings }
  }

  setMasterVolume(volume: number): void {
    this.updateSettings({ masterVolume: Math.max(0, Math.min(100, volume)) })
  }

  setMusicVolume(volume: number): void {
    this.updateSettings({ musicVolume: Math.max(0, Math.min(100, volume)) })
  }

  setSfxVolume(volume: number): void {
    this.updateSettings({ sfxVolume: Math.max(0, Math.min(100, volume)) })
  }

  toggleMute(): void {
    this.updateSettings({ isMuted: !this.settings.isMuted })
  }

  private getMasterVolume(): number {
    return this.settings.masterVolume / 100
  }

  private getMusicVolume(): number {
    return (this.settings.musicVolume / 100) * this.getMasterVolume()
  }

  private getSfxVolume(): number {
    return (this.settings.sfxVolume / 100) * this.getMasterVolume()
  }

  private updateGlobalVolume(): void {
    Howler.volume(this.getMasterVolume())
  }

  private saveSettings(): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.settings))
    } catch {
      // Ignore storage errors
    }
  }

  private loadSettings(): void {
    try {
      const saved = localStorage.getItem(this.storageKey)
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<AudioSettings>
        this.settings = { ...this.settings, ...parsed }
      }
    } catch {
      // Ignore storage errors
    }
  }

  resetSettings(): void {
    this.settings = { ...DEFAULT_SETTINGS }
    this.saveSettings()
    this.updateGlobalVolume()
    this.syncMusicGainNode()
  }

  isReady(): boolean {
    return this.isInitialized
  }

  getSoundTypes(): SoundType[] {
    return Object.keys(SOUND_PROFILES) as SoundType[]
  }

  getMusicTypes(): MusicTrackName[] {
    return Object.keys(MUSIC_TRACK_METADATA) as MusicTrackName[]
  }

  destroy(): void {
    this.stopAll()
    this.soundCache.clear()
    this.musicCache.clear()
    this.currentMusic = null
    if (this.audioCtx && this.audioCtx.state !== 'closed') {
      this.audioCtx.close().catch(() => {})
      this.audioCtx = null
    }
    this.musicGainNode = null
    this.noiseBuffer = null
    this.isInitialized = false
  }
}

let audioServiceInstance: AudioService | null = null

export const getAudioService = (config?: AudioServiceConfig): AudioService => {
  if (!audioServiceInstance) {
    audioServiceInstance = new AudioService(config)
  }
  return audioServiceInstance
}

export const initializeAudio = async (config?: AudioServiceConfig): Promise<AudioService> => {
  const service = getAudioService(config)
  await service.initialize()
  return service
}

export const playSound = (soundType: SoundType): void => {
  const service = getAudioService()
  if (service.isReady()) {
    service.playSound(soundType)
  }
}

export const playMusic = (name: MusicTrackName): void => {
  const service = getAudioService()
  if (service.isReady()) {
    service.playMusic(name)
  }
}

export const stopMusic = (): void => {
  const service = getAudioService()
  service.stopMusic()
}

export default AudioService
