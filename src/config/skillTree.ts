/**
 * Command Upgrade Tree Configuration — Infinite Radial Constellation
 *
 * Combines the 12 Core Foundation Nodes (Rings 1-3 across 3 primary protocols)
 * with 6 procedural Infinite Constellation Sectors (Rings 4 -> Infinity).
 * Explicitly excludes any Second Wind / revive mechanic.
 */

export type SkillBranchId = 'combat' | 'chassis' | 'logistics'

export interface SkillNodePrerequisite {
  nodeId: string
  minRank: number
}

export interface SkillNodeMaterialCost {
  materialId: string
  quantity: number
}

export const LEVELS_PER_SKILL_POINT = 5

export function getEarnedSkillPointsForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(Number(level) || 1))
  return Math.floor(safeLevel / LEVELS_PER_SKILL_POINT)
}

export function getNextSkillPointLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(Number(level) || 1))
  return (Math.floor(safeLevel / LEVELS_PER_SKILL_POINT) + 1) * LEVELS_PER_SKILL_POINT
}

export interface SkillNodeRankCost {
  skillPoints: number
  coins: number
  material?: SkillNodeMaterialCost
}

export interface SkillTreeNodeDef {
  id: string
  branch: SkillBranchId
  tier: 1 | 2 | 3
  lane: 'center' | 'left' | 'right'
  name: string
  shortLabel: string
  icon: string
  maxRank: number
  prerequisites: SkillNodePrerequisite[]
  rankCosts: SkillNodeRankCost[]
  perRankDescription: string
  formatBonusAtRank: (rank: number) => string
}

export interface InfiniteSkillNodeDef extends SkillTreeNodeDef {
  isInfinite: true
  sectorIndex: number
  ring: number
  slot: 0 | 1 | 2 | 3
  isKeystone: boolean
  x: number
  y: number
  angle: number
  radius: number
  accentColor: string
}

export interface ConstellationNodeLayout {
  node: SkillTreeNodeDef
  isCore: boolean
  isKeystone: boolean
  sectorIndex: number
  ring: number
  x: number
  y: number
  angle: number
  radius: number
  accentColor: string
  connections: string[]
}

export interface InfiniteSectorMeta {
  index: number
  id: string
  branch: SkillBranchId
  name: string
  subtitle: string
  accentColor: string
  glowRgba: string
  angleRad: number
  dividerAngleRad: number
  anchorCoreNodeId: string
  anchorCoreMinRank: number
}

export interface SkillBranchMeta {
  id: SkillBranchId
  name: string
  subtitle: string
  accentColor: string
  badgeBgClass: string
  borderClass: string
  textClass: string
}

export interface SkillTreeBonuses {
  damageMultiplierBonus: number
  fireRateMultiplierBonus: number
  critChanceBonus: number
  critDamageBonus: number
  bossDamageMultiplierBonus: number
  bonusHp: number
  damageReductionBonus: number
  speedMultiplierBonus: number
  dashCooldownReduction: number
  magnetRangeMultiplierBonus: number
  xpMultiplierBonus: number
  rerollCharges: number
  banishCharges: number
  bonusCoinChance: number
  extraBossDropChance: number
}

export const SKILL_BRANCHES: ReadonlyArray<SkillBranchMeta> = [
  {
    id: 'combat',
    name: 'Combat Protocol',
    subtitle: 'Amplify weapon output, fire rate, crits, and boss-breaking burst damage.',
    accentColor: '#F87171',
    badgeBgClass: 'bg-rose-500/15',
    borderClass: 'border-rose-400/40',
    textClass: 'text-rose-300'
  },
  {
    id: 'chassis',
    name: 'Tactical Chassis',
    subtitle: 'Reinforce armor integrity, thruster agility, and magnetic salvage sweep.',
    accentColor: '#38BDF8',
    badgeBgClass: 'bg-sky-500/15',
    borderClass: 'border-sky-400/40',
    textClass: 'text-sky-300'
  },
  {
    id: 'logistics',
    name: 'Salvage Logistics',
    subtitle: 'Accelerate combat leveling, draft rerolls, upgrade banishes, and bounty yield.',
    accentColor: '#FACC15',
    badgeBgClass: 'bg-amber-400/15',
    borderClass: 'border-amber-400/40',
    textClass: 'text-amber-300'
  }
]

/**
 * Six symmetrical radial wedge sectors (60 degrees each), with vertical center
 * dividers at -90 deg (top) and +90 deg (bottom).
 */
export const INFINITE_CONSTELLATION_SECTORS: ReadonlyArray<InfiniteSectorMeta> = [
  {
    index: 0,
    id: 'vanguard_assault',
    branch: 'combat',
    name: 'Assault',
    subtitle: 'Endless weapon damage and boss-breaker clusters',
    accentColor: '#F43F5E',
    glowRgba: 'rgba(244, 63, 94, 0.16)',
    angleRad: -Math.PI / 3, // -60 deg (upper-right)
    dividerAngleRad: -Math.PI / 2, // -90 deg
    anchorCoreNodeId: 'off_overclock',
    anchorCoreMinRank: 2
  },
  {
    index: 1,
    id: 'kinetic_tempo',
    branch: 'combat',
    name: 'Precision',
    subtitle: 'Endless fire rate, critical chance, and crit damage clusters',
    accentColor: '#FB923C',
    glowRgba: 'rgba(251, 146, 60, 0.16)',
    angleRad: 0, // 0 deg (mid-right)
    dividerAngleRad: -Math.PI / 6, // -30 deg
    anchorCoreNodeId: 'off_precision',
    anchorCoreMinRank: 2
  },
  {
    index: 2,
    id: 'fortune_salvage',
    branch: 'logistics',
    name: 'Salvage',
    subtitle: 'Endless Battle Coin luck and boss drop bounty clusters',
    accentColor: '#A855F7',
    glowRgba: 'rgba(168, 85, 247, 0.17)',
    angleRad: Math.PI / 3, // +60 deg (lower-right)
    dividerAngleRad: Math.PI / 6, // +30 deg
    anchorCoreNodeId: 'eco_xp_routing',
    anchorCoreMinRank: 2
  },
  {
    index: 3,
    id: 'combat_telemetry',
    branch: 'logistics',
    name: 'Telemetry',
    subtitle: 'Endless combat XP and salvage matrix clusters',
    accentColor: '#F59E0B',
    glowRgba: 'rgba(245, 158, 11, 0.16)',
    angleRad: (2 * Math.PI) / 3, // +120 deg (lower-left)
    dividerAngleRad: Math.PI / 2, // +90 deg
    anchorCoreNodeId: 'eco_reroll_protocol',
    anchorCoreMinRank: 1
  },
  {
    index: 4,
    id: 'aegis_bastion',
    branch: 'chassis',
    name: 'Bastion',
    subtitle: 'Endless hull plating and damage mitigation clusters',
    accentColor: '#38BDF8',
    glowRgba: 'rgba(56, 189, 248, 0.16)',
    angleRad: Math.PI, // 180 deg (mid-left)
    dividerAngleRad: (5 * Math.PI) / 6, // +150 deg
    anchorCoreNodeId: 'def_reactive_armor',
    anchorCoreMinRank: 2
  },
  {
    index: 5,
    id: 'vector_mobility',
    branch: 'chassis',
    name: 'Velocity',
    subtitle: 'Endless thruster speed, dash cooldown, and magnet sweep clusters',
    accentColor: '#2DD4BF',
    glowRgba: 'rgba(45, 212, 191, 0.16)',
    angleRad: (-2 * Math.PI) / 3, // -120 deg (upper-left)
    dividerAngleRad: (-5 * Math.PI) / 6, // -150 deg
    anchorCoreNodeId: 'def_thrusters',
    anchorCoreMinRank: 2
  }
]

export const SKILL_TREE_NODES: ReadonlyArray<SkillTreeNodeDef> = [
  // Branch 1: Combat Protocol (Offense)
  {
    id: 'off_power_core',
    branch: 'combat',
    tier: 1,
    lane: 'center',
    name: 'Core Calibration',
    shortLabel: 'DMG',
    icon: '⚔️',
    maxRank: 5,
    prerequisites: [],
    rankCosts: [
      { skillPoints: 1, coins: 0 },
      { skillPoints: 1, coins: 0 },
      { skillPoints: 1, coins: 0 },
      { skillPoints: 1, coins: 0 },
      { skillPoints: 1, coins: 0 }
    ],
    perRankDescription: '+1% weapon & summon damage per rank',
    formatBonusAtRank: (rank) => `+${rank * 1}% Weapon Damage`
  },
  {
    id: 'off_overclock',
    branch: 'combat',
    tier: 2,
    lane: 'left',
    name: 'Rapid Cycling',
    shortLabel: 'RATE',
    icon: '⚡',
    maxRank: 4,
    prerequisites: [{ nodeId: 'off_power_core', minRank: 2 }],
    rankCosts: [
      { skillPoints: 1, coins: 0 },
      { skillPoints: 1, coins: 0 },
      { skillPoints: 1, coins: 0 },
      { skillPoints: 1, coins: 0 }
    ],
    perRankDescription: '+1% attack speed & faster weapon cooldowns per rank',
    formatBonusAtRank: (rank) => `+${rank * 1}% Fire Rate`
  },
  {
    id: 'off_precision',
    branch: 'combat',
    tier: 2,
    lane: 'right',
    name: 'Precision Targeting',
    shortLabel: 'CRIT',
    icon: '🎯',
    maxRank: 4,
    prerequisites: [{ nodeId: 'off_power_core', minRank: 2 }],
    rankCosts: [
      { skillPoints: 1, coins: 0 },
      { skillPoints: 1, coins: 0 },
      { skillPoints: 1, coins: 0 },
      { skillPoints: 1, coins: 0 }
    ],
    perRankDescription: '+1% crit chance and +2% crit damage multiplier per rank',
    formatBonusAtRank: (rank) => `+${rank * 1}% Crit · +${rank * 2}% Crit Dmg`
  },
  {
    id: 'off_boss_breaker',
    branch: 'combat',
    tier: 3,
    lane: 'center',
    name: 'Apex Breaker',
    shortLabel: 'BOSS',
    icon: '💥',
    maxRank: 3,
    prerequisites: [
      { nodeId: 'off_overclock', minRank: 2 },
      { nodeId: 'off_precision', minRank: 2 }
    ],
    rankCosts: [
      { skillPoints: 1, coins: 0 },
      { skillPoints: 1, coins: 0 },
      { skillPoints: 1, coins: 0 }
    ],
    perRankDescription: '+3% bonus damage dealt against all bosses & mini-bosses per rank',
    formatBonusAtRank: (rank) => `+${rank * 3}% Boss Damage`
  },

  // Branch 2: Tactical Chassis (Defense & Mobility)
  {
    id: 'def_hull_plating',
    branch: 'chassis',
    tier: 1,
    lane: 'center',
    name: 'Reinforced Hull',
    shortLabel: 'HP',
    icon: '🛡️',
    maxRank: 5,
    prerequisites: [],
    rankCosts: [
      { skillPoints: 1, coins: 0 },
      { skillPoints: 1, coins: 0 },
      { skillPoints: 1, coins: 0 },
      { skillPoints: 1, coins: 0 },
      { skillPoints: 1, coins: 0 }
    ],
    perRankDescription: '+7 starting Max HP per rank',
    formatBonusAtRank: (rank) => `+${rank * 7} Max HP`
  },
  {
    id: 'def_reactive_armor',
    branch: 'chassis',
    tier: 2,
    lane: 'left',
    name: 'Reactive Plating',
    shortLabel: 'ARMOR',
    icon: '🧱',
    maxRank: 4,
    prerequisites: [{ nodeId: 'def_hull_plating', minRank: 2 }],
    rankCosts: [
      { skillPoints: 1, coins: 0 },
      { skillPoints: 1, coins: 0 },
      { skillPoints: 1, coins: 0 },
      { skillPoints: 1, coins: 0 }
    ],
    perRankDescription: '+1% incoming damage reduction per rank',
    formatBonusAtRank: (rank) => `-${rank * 1}% Incoming Damage`
  },
  {
    id: 'def_thrusters',
    branch: 'chassis',
    tier: 2,
    lane: 'right',
    name: 'Vector Thrusters',
    shortLabel: 'SPEED',
    icon: '🚀',
    maxRank: 4,
    prerequisites: [{ nodeId: 'def_hull_plating', minRank: 2 }],
    rankCosts: [
      { skillPoints: 1, coins: 0 },
      { skillPoints: 1, coins: 0 },
      { skillPoints: 1, coins: 0 },
      { skillPoints: 1, coins: 0 }
    ],
    perRankDescription: '+1% move speed & -2% Paladin Dash cooldown per rank',
    formatBonusAtRank: (rank) => `+${rank * 1}% Speed · -${rank * 2}% Dash CD`
  },
  {
    id: 'def_magnet_field',
    branch: 'chassis',
    tier: 3,
    lane: 'center',
    name: 'Tractor Field',
    shortLabel: 'MAGNET',
    icon: '🧲',
    maxRank: 3,
    prerequisites: [
      { nodeId: 'def_reactive_armor', minRank: 2 },
      { nodeId: 'def_thrusters', minRank: 2 }
    ],
    rankCosts: [
      { skillPoints: 1, coins: 0 },
      { skillPoints: 1, coins: 0 },
      { skillPoints: 1, coins: 0 }
    ],
    perRankDescription: '+7% coin pickup magnet range per rank',
    formatBonusAtRank: (rank) => `+${rank * 7}% Magnet Range`
  },

  // Branch 3: Salvage Logistics (Economy & Draft Control)
  {
    id: 'eco_xp_routing',
    branch: 'logistics',
    tier: 1,
    lane: 'center',
    name: 'Tactical Telemetry',
    shortLabel: 'XP',
    icon: '📡',
    maxRank: 4,
    prerequisites: [],
    rankCosts: [
      { skillPoints: 1, coins: 0 },
      { skillPoints: 1, coins: 0 },
      { skillPoints: 1, coins: 0 },
      { skillPoints: 1, coins: 0 }
    ],
    perRankDescription: '+2% combat XP gained per enemy defeated per rank',
    formatBonusAtRank: (rank) => `+${rank * 2}% XP Gain`
  },
  {
    id: 'eco_reroll_protocol',
    branch: 'logistics',
    tier: 2,
    lane: 'left',
    name: 'Draft Rerolls',
    shortLabel: 'REROLL',
    icon: '🎲',
    maxRank: 1,
    prerequisites: [{ nodeId: 'eco_xp_routing', minRank: 1 }],
    rankCosts: [{ skillPoints: 1, coins: 0 }],
    perRankDescription: '+1 Level-Up & Boss Rush upgrade reroll per run',
    formatBonusAtRank: (rank) => `${rank} Reroll${rank === 1 ? '' : 's'} / Run`
  },
  {
    id: 'eco_banish_protocol',
    branch: 'logistics',
    tier: 2,
    lane: 'right',
    name: 'Targeting Filter',
    shortLabel: 'BANISH',
    icon: '🚫',
    maxRank: 1,
    prerequisites: [{ nodeId: 'eco_xp_routing', minRank: 2 }],
    rankCosts: [{ skillPoints: 1, coins: 0 }],
    perRankDescription: '+1 upgrade banish per run to filter unwanted choices out',
    formatBonusAtRank: (rank) => `${rank} Banish${rank === 1 ? '' : 'es'} / Run`
  },
  {
    id: 'eco_bounty_salvage',
    branch: 'logistics',
    tier: 3,
    lane: 'center',
    name: 'Salvage Multiplier',
    shortLabel: 'LOOT',
    icon: '🪙',
    maxRank: 4,
    prerequisites: [{ nodeId: 'eco_reroll_protocol', minRank: 1 }],
    rankCosts: [
      { skillPoints: 1, coins: 0 },
      { skillPoints: 1, coins: 0 },
      { skillPoints: 1, coins: 0 },
      { skillPoints: 1, coins: 0 }
    ],
    perRankDescription: '+2% bonus Battle Coin chance & +4% extra boss material drop chance per rank',
    formatBonusAtRank: (rank) => `+${rank * 2}% Coins · +${rank * 4}% Boss Drop`
  }
]

export const SKILL_NODE_MAP: ReadonlyMap<string, SkillTreeNodeDef> = new Map(
  SKILL_TREE_NODES.map((node) => [node.id, node])
)

// Core radial coordinates inside Rings 1-3 so every core node sits cleanly in the star-map
const CORE_NODE_COORDS: Record<
  string,
  { radius: number; angle: number; sectorIndex: number; ring: number; isKeystone?: boolean }
> = {
  off_power_core: { radius: 132, angle: -Math.PI / 6, sectorIndex: 0, ring: 1 },
  off_overclock: { radius: 220, angle: -Math.PI / 3, sectorIndex: 0, ring: 2 },
  off_precision: { radius: 220, angle: 0, sectorIndex: 1, ring: 2 },
  off_boss_breaker: { radius: 306, angle: -Math.PI / 6, sectorIndex: 0, ring: 3, isKeystone: true },

  eco_xp_routing: { radius: 132, angle: Math.PI / 2, sectorIndex: 2, ring: 1 },
  eco_banish_protocol: { radius: 220, angle: Math.PI / 3, sectorIndex: 2, ring: 2 },
  eco_reroll_protocol: { radius: 220, angle: (2 * Math.PI) / 3, sectorIndex: 3, ring: 2 },
  eco_bounty_salvage: { radius: 306, angle: Math.PI / 2, sectorIndex: 2, ring: 3, isKeystone: true },

  def_hull_plating: { radius: 132, angle: (-5 * Math.PI) / 6, sectorIndex: 4, ring: 1 },
  def_reactive_armor: { radius: 220, angle: Math.PI, sectorIndex: 4, ring: 2 },
  def_thrusters: { radius: 220, angle: (-2 * Math.PI) / 3, sectorIndex: 5, ring: 2 },
  def_magnet_field: { radius: 306, angle: (-5 * Math.PI) / 6, sectorIndex: 4, ring: 3, isKeystone: true }
}

const INFINITE_NODE_ID_REGEX = /^inf_(\d+)_r(\d+)_([0-3])$/

export function makeInfiniteNodeId(sectorIndex: number, ring: number, slot: 0 | 1 | 2 | 3): string {
  return `inf_${sectorIndex}_r${ring}_${slot}`
}

export function parseInfiniteNodeId(
  nodeId: string
): { sectorIndex: number; ring: number; slot: 0 | 1 | 2 | 3 } | null {
  const match = INFINITE_NODE_ID_REGEX.exec(nodeId)
  if (!match) return null
  const sectorIndex = Number(match[1])
  const ring = Number(match[2])
  const slot = Number(match[3]) as 0 | 1 | 2 | 3
  if (
    !Number.isInteger(sectorIndex) ||
    sectorIndex < 0 ||
    sectorIndex >= INFINITE_CONSTELLATION_SECTORS.length ||
    !Number.isInteger(ring) ||
    ring < 4 ||
    slot < 0 ||
    slot > 3
  ) {
    return null
  }
  return { sectorIndex, ring, slot }
}

export function isInfiniteSkillNodeId(nodeId: string): boolean {
  return parseInfiniteNodeId(nodeId) !== null
}

function computeInfiniteRingGeometry(
  sectorIndex: number,
  ring: number,
  slot: 0 | 1 | 2 | 3
): { x: number; y: number; angle: number; radius: number } {
  const sector = INFINITE_CONSTELLATION_SECTORS[sectorIndex]
  const baseR = 376 + (ring - 4) * 212
  const ringRadius = slot === 0 ? baseR : slot === 3 ? baseR + 138 : baseR + 68
  const arcSpread = Math.min(0.24, 86 / Math.max(360, baseR + 68))
  const angle =
    slot === 1
      ? sector.angleRad - arcSpread
      : slot === 2
        ? sector.angleRad + arcSpread
        : sector.angleRad
  return {
    x: Math.cos(angle) * ringRadius,
    y: Math.sin(angle) * ringRadius,
    angle,
    radius: ringRadius
  }
}

function getInfiniteMaxRank(sectorIndex: number, slot: 0 | 1 | 2 | 3): number {
  if (sectorIndex === 0 && (slot === 0 || slot === 2)) return 2
  if (sectorIndex === 1 && slot === 0) return 2
  if (sectorIndex === 1 && slot === 1) return 1
  if (sectorIndex === 1 && slot === 3) return 2
  if (sectorIndex === 3 && slot === 2) return 2
  if (sectorIndex === 4 && slot === 1) return 1
  if (sectorIndex === 4 && slot === 3) return 2
  if (sectorIndex === 5 && slot === 0) return 2
  return slot === 3 ? 5 : 3
}

function buildInfiniteRankCosts(_ring: number, _isKeystone: boolean, maxRank: number): SkillNodeRankCost[] {
  return Array.from({ length: maxRank }, () => ({
    skillPoints: 1,
    coins: 0
  }))
}

export function generateInfiniteSkillNode(
  sectorIndex: number,
  ring: number,
  slot: 0 | 1 | 2 | 3
): InfiniteSkillNodeDef {
  const sector = INFINITE_CONSTELLATION_SECTORS[sectorIndex]
  const id = makeInfiniteNodeId(sectorIndex, ring, slot)
  const isKeystone = slot === 3
  const maxRank = getInfiniteMaxRank(sectorIndex, slot)
  const geom = computeInfiniteRingGeometry(sectorIndex, ring, slot)

  const prerequisites: SkillNodePrerequisite[] =
    slot === 0
      ? ring === 4
        ? [{ nodeId: sector.anchorCoreNodeId, minRank: sector.anchorCoreMinRank }]
        : [{ nodeId: makeInfiniteNodeId(sectorIndex, ring - 1, 3), minRank: 1 }]
      : slot === 1 || slot === 2
        ? [{ nodeId: makeInfiniteNodeId(sectorIndex, ring, 0), minRank: 1 }]
        : [
            { nodeId: makeInfiniteNodeId(sectorIndex, ring, 1), minRank: 1 },
            { nodeId: makeInfiniteNodeId(sectorIndex, ring, 2), minRank: 1 }
          ]

  const rankCosts = buildInfiniteRankCosts(ring, isKeystone, maxRank)
  const tierLabel = `R${ring}`

  let name = ''
  let shortLabel = ''
  let icon = ''
  let perRankDescription = ''
  let formatBonusAtRank: (rank: number) => string = (r) => `Rank ${r}`

  if (sectorIndex === 0) {
    if (slot === 0) {
      name = `Overcharge Node ${tierLabel}`
      shortLabel = 'DMG'
      icon = '⚔️'
      perRankDescription = '+1% weapon & summon damage per rank'
      formatBonusAtRank = (r) => `+${r}% Weapon Damage`
    } else if (slot === 1) {
      name = `Siege Caliber ${tierLabel}`
      shortLabel = 'BOSS'
      icon = '💥'
      perRankDescription = '+1% bonus damage against bosses & mini-bosses per rank'
      formatBonusAtRank = (r) => `+${r}% Boss Damage`
    } else if (slot === 2) {
      name = `Kinetic Amplifier ${tierLabel}`
      shortLabel = 'AMP'
      icon = '🔥'
      perRankDescription = '+1% weapon damage & +1% fire rate per rank'
      formatBonusAtRank = (r) => `+${r}% Dmg · +${r}% Rate`
    } else {
      name = `Ascendant Arsenal ${tierLabel}`
      shortLabel = 'APEX'
      icon = '🌟'
      perRankDescription = '+1% weapon damage & +1% boss damage per rank'
      formatBonusAtRank = (r) => `+${r}% Dmg · +${r}% Boss`
    }
  } else if (sectorIndex === 1) {
    if (slot === 0) {
      name = `Harmonic Coil ${tierLabel}`
      shortLabel = 'RATE'
      icon = '⚡'
      perRankDescription = '+1% weapon fire rate per rank'
      formatBonusAtRank = (r) => `+${r}% Fire Rate`
    } else if (slot === 1) {
      name = `Lethal Sight ${tierLabel}`
      shortLabel = 'CRIT'
      icon = '🎯'
      perRankDescription = '+1% critical hit chance per rank'
      formatBonusAtRank = (r) => `+${r}% Crit Chance`
    } else if (slot === 2) {
      name = `Edge Resonator ${tierLabel}`
      shortLabel = 'CDMG'
      icon = '🗡️'
      perRankDescription = '+1% critical damage multiplier per rank'
      formatBonusAtRank = (r) => `+${r}% Crit Damage`
    } else {
      name = `Hyper-Velocity Core ${tierLabel}`
      shortLabel = 'SYNC'
      icon = '💫'
      perRankDescription = '+1% fire rate, +1% crit chance & +1% crit damage per rank'
      formatBonusAtRank = (r) => `+${r}% Rate · +${r}% Crit · +${r}% CDmg`
    }
  } else if (sectorIndex === 2) {
    if (slot === 0) {
      name = `Bounty Scanner ${tierLabel}`
      shortLabel = 'COIN'
      icon = '🪙'
      perRankDescription = '+1% bonus Battle Coin chance per rank'
      formatBonusAtRank = (r) => `+${r}% Coin Luck`
    } else if (slot === 1) {
      name = `Relic Extractor ${tierLabel}`
      shortLabel = 'DROP'
      icon = '💎'
      perRankDescription = '+1% extra boss material drop chance per rank'
      formatBonusAtRank = (r) => `+${r}% Boss Drop Luck`
    } else if (slot === 2) {
      name = `Gilded Optics ${tierLabel}`
      shortLabel = 'LUCK'
      icon = '✨'
      perRankDescription = '+1% combat XP & +1% crit damage per rank'
      formatBonusAtRank = (r) => `+${r}% XP · +${r}% Crit Dmg`
    } else {
      name = `Sovereign Treasury ${tierLabel}`
      shortLabel = 'CACHE'
      icon = '👑'
      perRankDescription = '+1% bonus coin chance & +2% extra boss material drop chance per rank'
      formatBonusAtRank = (r) => `+${r}% Coins · +${r * 2}% Boss Drop`
    }
  } else if (sectorIndex === 3) {
    if (slot === 0) {
      name = `Neural Uplink ${tierLabel}`
      shortLabel = 'XP'
      icon = '📡'
      perRankDescription = '+1% combat XP gain per rank'
      formatBonusAtRank = (r) => `+${r}% XP Gain`
    } else if (slot === 1) {
      name = `Tractor Grid ${tierLabel}`
      shortLabel = 'MAG'
      icon = '🧲'
      perRankDescription = '+4% coin pickup magnet range per rank'
      formatBonusAtRank = (r) => `+${r * 4}% Magnet Range`
    } else if (slot === 2) {
      name = `Combat Analytics ${tierLabel}`
      shortLabel = 'DATA'
      icon = '📊'
      perRankDescription = '+1% XP gain & +1% weapon damage per rank'
      formatBonusAtRank = (r) => `+${r}% XP · +${r}% Damage`
    } else {
      name = `Omniscient Matrix ${tierLabel}`
      shortLabel = 'NEXUS'
      icon = '💠'
      perRankDescription = '+1% combat XP gain & +5% pickup magnet range per rank'
      formatBonusAtRank = (r) => `+${r}% XP · +${r * 5}% Magnet`
    }
  } else if (sectorIndex === 4) {
    if (slot === 0) {
      name = `Nanosteel Plating ${tierLabel}`
      shortLabel = 'HP'
      icon = '🛡️'
      perRankDescription = '+5 starting Max HP per rank'
      formatBonusAtRank = (r) => `+${r * 5} Max HP`
    } else if (slot === 1) {
      name = `Kinetic Dampener ${tierLabel}`
      shortLabel = 'ARMOR'
      icon = '🧱'
      perRankDescription = '+1% incoming damage reduction per rank'
      formatBonusAtRank = (r) => `-${r}% Incoming Dmg`
    } else if (slot === 2) {
      name = `Titan Bulkhead ${tierLabel}`
      shortLabel = 'VITAL'
      icon = '💠'
      perRankDescription = '+7 starting Max HP per rank'
      formatBonusAtRank = (r) => `+${r * 7} Max HP`
    } else {
      name = `Immortal Bulwark ${tierLabel}`
      shortLabel = 'AEGIS'
      icon = '🏰'
      perRankDescription = '+9 starting Max HP & +1% incoming damage reduction per rank'
      formatBonusAtRank = (r) => `+${r * 9} HP · -${r}% Dmg`
    }
  } else {
    if (slot === 0) {
      name = `Ion Thruster ${tierLabel}`
      shortLabel = 'SPD'
      icon = '🚀'
      perRankDescription = '+1% move speed per rank'
      formatBonusAtRank = (r) => `+${r}% Move Speed`
    } else if (slot === 1) {
      name = `Phase Capacitor ${tierLabel}`
      shortLabel = 'DASH'
      icon = '🌀'
      perRankDescription = '-1% Paladin Dash cooldown per rank'
      formatBonusAtRank = (r) => `-${r}% Dash Cooldown`
    } else if (slot === 2) {
      name = `Graviton Sweep ${tierLabel}`
      shortLabel = 'PULL'
      icon = '🧲'
      perRankDescription = '+4% coin pickup magnet range per rank'
      formatBonusAtRank = (r) => `+${r * 4}% Magnet Range`
    } else {
      name = `Warp Convergence ${tierLabel}`
      shortLabel = 'WARP'
      icon = '☄️'
      perRankDescription = '+1% move speed & -1% Paladin Dash cooldown per rank'
      formatBonusAtRank = (r) => `+${r}% Speed · -${r}% Dash CD`
    }
  }

  return {
    id,
    isInfinite: true,
    sectorIndex,
    ring,
    slot,
    isKeystone,
    x: geom.x,
    y: geom.y,
    angle: geom.angle,
    radius: geom.radius,
    accentColor: sector.accentColor,
    branch: sector.branch,
    tier: isKeystone ? 3 : slot === 0 ? 1 : 2,
    lane: slot === 1 ? 'left' : slot === 2 ? 'right' : 'center',
    name,
    shortLabel,
    icon,
    maxRank,
    prerequisites,
    rankCosts,
    perRankDescription,
    formatBonusAtRank
  }
}

export function resolveSkillTreeNode(nodeId: string): SkillTreeNodeDef | undefined {
  const core = SKILL_NODE_MAP.get(nodeId)
  if (core) return core
  const parsed = parseInfiniteNodeId(nodeId)
  if (!parsed) return undefined
  return generateInfiniteSkillNode(parsed.sectorIndex, parsed.ring, parsed.slot)
}

export function getSkillTreeNodeById(nodeId: string): SkillTreeNodeDef | undefined {
  return resolveSkillTreeNode(nodeId)
}

export function getSkillTreeNodesForBranch(branch: SkillBranchId): SkillTreeNodeDef[] {
  return SKILL_TREE_NODES.filter((node) => node.branch === branch)
}

export function getTotalMaxSkillRanks(): number {
  return SKILL_TREE_NODES.reduce((sum, node) => sum + node.maxRank, 0)
}

export function getHighestInvestedRing(ranks: Record<string, number>): number {
  let highest = 1
  for (const [nodeId, rank] of Object.entries(ranks)) {
    if ((rank || 0) <= 0) continue
    const coreCoords = CORE_NODE_COORDS[nodeId]
    if (coreCoords) {
      highest = Math.max(highest, coreCoords.ring)
      continue
    }
    const parsed = parseInfiniteNodeId(nodeId)
    if (parsed) {
      highest = Math.max(highest, parsed.ring)
    }
  }
  return highest
}

/**
 * Build full radial constellation node coordinates + parent/seal links up to `maxRing`
 * (supports endless outward rings cleanly without overlap).
 */
export function buildConstellationGraph(maxRing: number): ConstellationNodeLayout[] {
  const safeMaxRing = Math.max(4, Math.floor(maxRing))
  const result: ConstellationNodeLayout[] = []

  for (const core of SKILL_TREE_NODES) {
    const coords = CORE_NODE_COORDS[core.id]
    const sector = INFINITE_CONSTELLATION_SECTORS[coords.sectorIndex]
    const connections =
      core.prerequisites.length > 0 ? core.prerequisites.map((p) => p.nodeId) : ['__CORE_SEAL__']
    result.push({
      node: core,
      isCore: true,
      isKeystone: Boolean(coords.isKeystone),
      sectorIndex: coords.sectorIndex,
      ring: coords.ring,
      x: Math.cos(coords.angle) * coords.radius,
      y: Math.sin(coords.angle) * coords.radius,
      angle: coords.angle,
      radius: coords.radius,
      accentColor: sector.accentColor,
      connections
    })
  }

  for (let ring = 4; ring <= safeMaxRing; ring++) {
    for (const sector of INFINITE_CONSTELLATION_SECTORS) {
      for (const slot of [0, 1, 2, 3] as const) {
        const infNode = generateInfiniteSkillNode(sector.index, ring, slot)
        result.push({
          node: infNode,
          isCore: false,
          isKeystone: infNode.isKeystone,
          sectorIndex: sector.index,
          ring,
          x: infNode.x,
          y: infNode.y,
          angle: infNode.angle,
          radius: infNode.radius,
          accentColor: sector.accentColor,
          connections: infNode.prerequisites.map((p) => p.nodeId)
        })
      }
    }
  }

  return result
}

export function areSkillPrerequisitesMet(
  node: SkillTreeNodeDef,
  ranks: Record<string, number>
): boolean {
  return node.prerequisites.every((req) => (ranks[req.nodeId] || 0) >= req.minRank)
}

export function getMissingSkillPrerequisites(
  node: SkillTreeNodeDef,
  ranks: Record<string, number>
): Array<{ node: SkillTreeNodeDef; requiredRank: number; currentRank: number }> {
  const missing: Array<{ node: SkillTreeNodeDef; requiredRank: number; currentRank: number }> = []
  for (const req of node.prerequisites) {
    const cur = ranks[req.nodeId] || 0
    if (cur < req.minRank) {
      const parent = resolveSkillTreeNode(req.nodeId)
      if (parent) {
        missing.push({ node: parent, requiredRank: req.minRank, currentRank: cur })
      }
    }
  }
  return missing
}

export function getNextSkillRankCost(
  node: SkillTreeNodeDef,
  currentRank: number
): SkillNodeRankCost | null {
  if (currentRank >= node.maxRank) return null
  return node.rankCosts[currentRank] ?? null
}

function accumulateInfiniteNodeBonus(
  bonuses: SkillTreeBonuses,
  sectorIndex: number,
  slot: 0 | 1 | 2 | 3,
  rank: number
): void {
  if (rank <= 0) return
  if (sectorIndex === 0) {
    if (slot === 0) bonuses.damageMultiplierBonus += rank * 0.01
    else if (slot === 1) bonuses.bossDamageMultiplierBonus += rank * 0.01
    else if (slot === 2) {
      bonuses.damageMultiplierBonus += rank * 0.01
      bonuses.fireRateMultiplierBonus += rank * 0.01
    } else {
      bonuses.damageMultiplierBonus += rank * 0.01
      bonuses.bossDamageMultiplierBonus += rank * 0.01
    }
  } else if (sectorIndex === 1) {
    if (slot === 0) bonuses.fireRateMultiplierBonus += rank * 0.01
    else if (slot === 1) bonuses.critChanceBonus += rank * 0.01
    else if (slot === 2) bonuses.critDamageBonus += rank * 0.01
    else {
      bonuses.fireRateMultiplierBonus += rank * 0.01
      bonuses.critChanceBonus += rank * 0.01
      bonuses.critDamageBonus += rank * 0.01
    }
  } else if (sectorIndex === 2) {
    if (slot === 0) bonuses.bonusCoinChance += rank * 0.01
    else if (slot === 1) bonuses.extraBossDropChance += rank * 0.01
    else if (slot === 2) {
      bonuses.xpMultiplierBonus += rank * 0.01
      bonuses.critDamageBonus += rank * 0.01
    } else {
      bonuses.bonusCoinChance += rank * 0.01
      bonuses.extraBossDropChance += rank * 0.02
    }
  } else if (sectorIndex === 3) {
    if (slot === 0) bonuses.xpMultiplierBonus += rank * 0.01
    else if (slot === 1) bonuses.magnetRangeMultiplierBonus += rank * 0.04
    else if (slot === 2) {
      bonuses.xpMultiplierBonus += rank * 0.01
      bonuses.damageMultiplierBonus += rank * 0.01
    } else {
      bonuses.xpMultiplierBonus += rank * 0.01
      bonuses.magnetRangeMultiplierBonus += rank * 0.05
    }
  } else if (sectorIndex === 4) {
    if (slot === 0) bonuses.bonusHp += rank * 5
    else if (slot === 1) bonuses.damageReductionBonus += rank * 0.01
    else if (slot === 2) bonuses.bonusHp += rank * 7
    else {
      bonuses.bonusHp += rank * 9
      bonuses.damageReductionBonus += rank * 0.01
    }
  } else if (sectorIndex === 5) {
    if (slot === 0) bonuses.speedMultiplierBonus += rank * 0.01
    else if (slot === 1) bonuses.dashCooldownReduction += rank * 0.01
    else if (slot === 2) bonuses.magnetRangeMultiplierBonus += rank * 0.04
    else {
      bonuses.speedMultiplierBonus += rank * 0.01
      bonuses.dashCooldownReduction += rank * 0.01
    }
  }
}

export function computeSkillTreeBonuses(ranks: Record<string, number>): SkillTreeBonuses {
  const r = (id: string) => {
    const def = SKILL_NODE_MAP.get(id)
    const raw = Math.floor(Number(ranks[id]) || 0)
    return def ? Math.max(0, Math.min(def.maxRank, raw)) : 0
  }

  const bonuses: SkillTreeBonuses = {
    damageMultiplierBonus: r('off_power_core') * 0.01,
    fireRateMultiplierBonus: r('off_overclock') * 0.01,
    critChanceBonus: r('off_precision') * 0.01,
    critDamageBonus: r('off_precision') * 0.02,
    bossDamageMultiplierBonus: r('off_boss_breaker') * 0.03,
    bonusHp: r('def_hull_plating') * 7,
    damageReductionBonus: r('def_reactive_armor') * 0.01,
    speedMultiplierBonus: r('def_thrusters') * 0.01,
    dashCooldownReduction: r('def_thrusters') * 0.02,
    magnetRangeMultiplierBonus: r('def_magnet_field') * 0.07,
    xpMultiplierBonus: r('eco_xp_routing') * 0.02,
    rerollCharges: r('eco_reroll_protocol'),
    banishCharges: r('eco_banish_protocol'),
    bonusCoinChance: r('eco_bounty_salvage') * 0.02,
    extraBossDropChance: r('eco_bounty_salvage') * 0.04
  }

  for (const [nodeId, rawRank] of Object.entries(ranks)) {
    const parsed = parseInfiniteNodeId(nodeId)
    if (!parsed) continue
    const def = generateInfiniteSkillNode(parsed.sectorIndex, parsed.ring, parsed.slot)
    const clamped = Math.max(0, Math.min(def.maxRank, Math.floor(Number(rawRank) || 0)))
    accumulateInfiniteNodeBonus(bonuses, parsed.sectorIndex, parsed.slot, clamped)
  }

  // Keep mitigation & dash cooldown capped safely for endless infinite rings
  bonuses.damageReductionBonus = Math.min(0.32, bonuses.damageReductionBonus)
  bonuses.dashCooldownReduction = Math.min(0.32, bonuses.dashCooldownReduction)

  return bonuses
}

export function computeSpentSkillTreeResources(ranks: Record<string, number>): {
  skillPoints: number
  coins: number
  materials: Record<string, number>
  totalRanks: number
} {
  let skillPoints = 0
  let coins = 0
  let totalRanks = 0
  const materials: Record<string, number> = {}

  for (const [nodeId, rawRank] of Object.entries(ranks)) {
    const node = resolveSkillTreeNode(nodeId)
    if (!node) continue
    const invested = Math.max(0, Math.min(node.maxRank, Math.floor(Number(rawRank) || 0)))
    totalRanks += invested
    for (let idx = 0; idx < invested; idx++) {
      const rankCost = node.rankCosts[idx]
      if (!rankCost) continue
      skillPoints += rankCost.skillPoints
      coins += rankCost.coins
      if (rankCost.material && rankCost.material.quantity > 0) {
        materials[rankCost.material.materialId] =
          (materials[rankCost.material.materialId] || 0) + rankCost.material.quantity
      }
    }
  }

  return { skillPoints, coins, materials, totalRanks }
}
