import type { EnemiesRow } from '../types/database'

/** Secret testing encounter: never add these templates to progression rosters. */
export const EXO_MECHS_ENCOUNTER_ID = 'boss_secret_exo_mechs'
export type ExoMechRole = 'ares' | 'artemis' | 'apollo' | 'thanatos'
export type ExoMechGroup = 'ares' | 'twins' | 'thanatos'

export const EXO_MECH_SPECS: Record<ExoMechRole, {
  name: string
  group: ExoMechGroup
  color: string
  hp: number
  size: number
}> = {
  ares: { name: 'Ares', group: 'ares', color: '#F472B6', hp: 1100000, size: 96 },
  artemis: { name: 'Artemis', group: 'twins', color: '#FB923C', hp: 550000, size: 56 },
  apollo: { name: 'Apollo', group: 'twins', color: '#4ADE80', hp: 550000, size: 56 },
  thanatos: { name: 'Thanatos', group: 'thanatos', color: '#22D3EE', hp: 1100000, size: 64 }
}

export const EXO_MECHS_TEMPLATE: EnemiesRow = {
  id: EXO_MECHS_ENCOUNTER_ID,
  name: 'Exo Mechs',
  category: 'Boss',
  hp: 3300000,
  speed: 1,
  coin_value: 0,
  description: 'Dev-only coordinated mech encounter: four-gun Ares, twin interceptors Artemis & Apollo, and the armored Thanatos serpent.'
}

export function getExoMechTemplate(role: ExoMechRole): EnemiesRow {
  const spec = EXO_MECH_SPECS[role]
  return {
    id: `${EXO_MECHS_ENCOUNTER_ID}_${role}`,
    name: spec.name,
    category: 'Boss',
    hp: spec.hp,
    speed: 1,
    coin_value: 0,
    description: EXO_MECHS_TEMPLATE.description
  }
}

export function isExoMechId(id?: string | null): boolean {
  return id === EXO_MECHS_ENCOUNTER_ID ||
    (Object.keys(EXO_MECH_SPECS) as ExoMechRole[])
      .some((role) => id === getExoMechTemplate(role).id)
}

export const EXO_PHASE_LABELS = [
  'THANATOS // SERPENT DEPLOYMENT',
  'ARES + ARTEMIS + APOLLO // SECOND DEPLOYMENT',
  'EXO MECHS // COORDINATED ASSAULT',
  'EXO MECHS // COMBINED ASSAULT',
  'BERSERK // FIRST ELIMINATION',
  'SURVIVORS // SECOND MECH JOINS',
  'BERSERK // SECOND ELIMINATION',
  'EXO MECHS // SYSTEMS OFFLINE'
] as const
