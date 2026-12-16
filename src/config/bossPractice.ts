import type { ArenaId } from './arenas'

export interface BossPracticeEncounter {
  id: string
  name: string
  description: string
  areaId: ArenaId
  wave: number
  accentColor: string
}

export const BOSS_PRACTICE_ENCOUNTERS: BossPracticeEncounter[] = [
  {
    id: 'carbon-sector-overlord',
    name: 'Omega Overlord',
    description: 'Area 1 · Wave 15 — the campaign’s first final-boss duel.',
    areaId: 'carbon_sector',
    wave: 15,
    accentColor: '#38BDF8'
  },
  {
    id: 'astral-archon',
    name: 'Solar Archon Seraph',
    description: 'Area 2 · Wave 15 — a dedicated boss duel with a cinematic entrance.',
    areaId: 'astral_citadel',
    wave: 15,
    accentColor: '#FBBF24'
  },
  {
    id: 'astral-scourge',
    name: 'Astral Scourge',
    description: 'Area 2 · Wave 20 — the two-phase astral worm and its full endgame fight.',
    areaId: 'astral_citadel',
    wave: 20,
    accentColor: '#A78BFA'
  },
  {
    id: 'searing-juggernaut',
    name: 'Searing Juggernaut',
    description: 'Area 3 · Wave 15 — the Starforge apex encounter.',
    areaId: 'molten_starforge',
    wave: 15,
    accentColor: '#FB923C'
  },
  {
    id: 'inferno-champion',
    name: 'Inferno Champion',
    description: 'Area 3 · Wave 20 — the two-phase Starforge finale.',
    areaId: 'molten_starforge',
    wave: 20,
    accentColor: '#F43F5E'
  },
  {
    id: 'chronos-warden',
    name: 'Chronos Warden',
    description: 'Area 4 · Wave 15 — the Event Horizon Spire apex guardian.',
    areaId: 'chronos_singularity',
    wave: 15,
    accentColor: '#8B5CF6'
  },
  {
    id: 'chronos-oblivion',
    name: 'Archon Malakor',
    description: 'Area 4 · Wave 20 — the massive Twin-Handed Event Horizon Sovereign.',
    areaId: 'chronos_singularity',
    wave: 20,
    accentColor: '#67E8F9'
  }
]

export function getBossPracticeEncounter(id?: string | null): BossPracticeEncounter | undefined {
  return BOSS_PRACTICE_ENCOUNTERS.find((encounter) => encounter.id === id)
}
