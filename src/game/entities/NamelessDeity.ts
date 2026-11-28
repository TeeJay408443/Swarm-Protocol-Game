import { GAME_ARENA_SIZE } from '../constants'
import type { Camera } from '../engine/Camera'
import type { BossTelegraphAttack, CosmicLaserWallLine, Enemy } from './Enemy'

export type NamelessAttackPattern =
  | 'starburst'
  | 'dimensional_lily_stars'
  | 'dimensional_slashes'
  | 'rift_shadow_hands'
  | 'rift_hand_volley'
  | 'rift_suction'
  | 'starburst_ring'
  | 'camellia_bursts'
  | 'arm_portal_frenzy'
  | 'collapsing_star'
  | 'dreamcatcher'
  | 'judgement_cut'
  | 'reality_shatter'
  | 'solar_sparks'
  | 'orion_sword'
  | 'converging_supernova'
  | 'vulnerable_state'
  | 'light_slashes'
  | 'chronos_hand'
  | 'nebula_gigabeam'
  | 'moment_of_creation'

export const AVATAR_PHASE_ATTACKS: Record<number, NamelessAttackPattern[]> = {
  1: [
    'dimensional_slashes', 'starburst_ring', 'collapsing_star',
    'starburst', 'camellia_bursts'
  ],
  2: [
    'orion_sword', 'dreamcatcher', 'reality_shatter', 'judgement_cut',
    'converging_supernova', 'vulnerable_state'
  ],
  3: [
    'starburst', 'solar_sparks', 'chronos_hand', 'camellia_bursts',
    'starburst_ring', 'reality_shatter', 'judgement_cut'
  ],
  4: [
    'nebula_gigabeam', 'reality_shatter', 'judgement_cut', 'solar_sparks',
    'chronos_hand', 'camellia_bursts', 'light_slashes', 'nebula_gigabeam'
  ]
}

export const AVATAR_PHASE_ONE_GROUPS: NamelessAttackPattern[][] = [
  ['dimensional_slashes', 'starburst_ring'],
  ['collapsing_star'],
  ['starburst', 'camellia_bursts'],
  ['rift_shadow_hands'],
  ['rift_hand_volley'],
  ['rift_suction']
]

export const AVATAR_DIMENSION_ATTACKS: Record<'cryonic' | 'visceral' | 'dark', NamelessAttackPattern[]> = {
  cryonic: ['solar_sparks', 'chronos_hand'],
  visceral: ['camellia_bursts', 'starburst'],
  dark: ['reality_shatter', 'arm_portal_frenzy']
}

export const AVATAR_PHASE_FOUR_ATTACKS: Record<'cryonic' | 'visceral' | 'dark', NamelessAttackPattern[]> = {
  cryonic: ['solar_sparks', 'chronos_hand', 'nebula_gigabeam'],
  visceral: ['camellia_bursts', 'starburst', 'light_slashes'],
  dark: ['reality_shatter', 'arm_portal_frenzy', 'nebula_gigabeam']
}

const META: Record<NamelessAttackPattern, {
  label: string
  warning: string
  charge: number
  active: number
  color: string
}> = {
  starburst: { label: 'PLASMA BLAST', warning: 'PALE COMETS AND DARK GAS — FIND A LANE', charge: 1.05, active: 2.8, color: '#C4B5FD' },
  dimensional_lily_stars: { label: 'DIMENSIONAL LILY STARS', warning: 'THE RIFT IS PULLING YOU IN — DODGE THE FOREGROUND BURST', charge: 1.25, active: 3.4, color: '#F472B6' },
  dimensional_slashes: { label: 'OTHERWORLDLY THORNS', warning: 'THORNS UNDERFOOT — MOVE BEFORE THEY RISE', charge: 1.35, active: 5.2, color: '#BC001C' },
  rift_shadow_hands: { label: '', warning: '', charge: 0, active: 1.9, color: '#E11D48' },
  rift_hand_volley: { label: '', warning: '', charge: 1.05, active: 1.25, color: '#E11D48' },
  rift_suction: { label: 'RIFT INHALATION', warning: 'THE RIFT IS PULLING EVERYTHING IN — BREAK ITS GRAVITY', charge: 1.1, active: 7.2, color: '#E11D48' },
  starburst_ring: { label: 'DISGUSTING STARS', warning: 'SUSPENDED STARS — DODGE WHEN THE STRINGS SNAP', charge: 1.15, active: 3.1, color: '#F43F5E' },
  camellia_bursts: { label: 'FLAILING FRENZY', warning: 'RIFT PORTALS OPENING — KEEP MOVING', charge: 1.1, active: 4.6, color: '#991B1B' },
  arm_portal_frenzy: { label: 'ARM PORTAL FRENZY', warning: 'THE SCREEN IS GOING DARK — KEEP MOVING', charge: 1.05, active: 4.8, color: '#A78BFA' },
  collapsing_star: { label: 'SUCTION', warning: 'THE RIFT IS PULLING YOU IN — FIGHT THE CURRENT', charge: 1.25, active: 6.4, color: '#7F1D1D' },
  dreamcatcher: { label: 'LILY STARS', warning: 'RED LILY STARS INCOMING — KEEP MOVING', charge: 0.9, active: 3.2, color: '#E11D48' },
  judgement_cut: { label: 'ERASURE', warning: 'VOID BLOTS WILL SOLIDIFY — CLEAR THE MARKS', charge: 1.25, active: 1.9, color: '#7C3AED' },
  reality_shatter: { label: 'GRAVITY SLAM', warning: 'GRAVITY SURGE — BRACE FOR THE IMPACT', charge: 1.0, active: 5.55, color: '#FB7185' },
  solar_sparks: { label: 'WHIRLING ICE STORM', warning: 'ICE BLASTS AND FROST COLUMNS — KEEP A ROUTE OPEN', charge: 1.1, active: 3.5, color: '#67E8F9' },
  orion_sword: { label: "DYING STAR'S WIND", warning: 'IRON STAR COMPRESSING — WATCH ITS LIT EDGE', charge: 0.9, active: 7.7, color: '#FDE047' },
  converging_supernova: { label: 'PLANET SMASH', warning: 'PLANETOIDS COLLIDING — LEAVE THE IMPACT ZONE', charge: 1.35, active: 3.4, color: '#F97316' },
  vulnerable_state: { label: 'VULNERABLE STATE', warning: 'THE AVATAR WAILS — STRIKE WHILE IT IS EXPOSED', charge: 0.65, active: 3.8, color: '#FDA4AF' },
  light_slashes: { label: 'ANTISHADOW ONSLAUGHT', warning: 'BLOOD TORRENT — FLEE THE BEAM', charge: 0.8, active: 4.2, color: '#E11D48' },
  chronos_hand: { label: 'ABSOLUTE ZERO OUTBURST', warning: 'THE AVATAR IS CHARGING — RUN FROM THE BLAST', charge: 1.15, active: 6.3, color: '#BAE6FD' },
  nebula_gigabeam: { label: 'UNIVERSAL ANNIHILATION', warning: 'STELLAR REMNANTS — ESCAPE THE EXPANDING VOID', charge: 1.4, active: 4.8, color: '#A78BFA' },
  moment_of_creation: { label: 'PARADISE RECLAIMED', warning: 'THE UNIVERSE IS COLLAPSING — KEEP RUNNING', charge: 1.7, active: 6.8, color: '#FFFFFF' }
}

let patternSerial = 0

function lineThrough(
  x: number,
  y: number,
  angle: number,
  length: number,
  width: number,
  color: string
): CosmicLaserWallLine {
  return {
    x1: x - Math.cos(angle) * length / 2,
    y1: y - Math.sin(angle) * length / 2,
    x2: x + Math.cos(angle) * length / 2,
    y2: y + Math.sin(angle) * length / 2,
    width,
    color
  }
}

function ringTargets(
  center: { x: number; y: number },
  count: number,
  radius: number,
  markerRadius = 30
): Array<{ x: number; y: number; radius: number }> {
  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2 - Math.PI / 2
    return {
      x: center.x + Math.cos(angle) * radius,
      y: center.y + Math.sin(angle) * radius,
      radius: markerRadius
    }
  })
}

export function createNamelessAttack(
  enemy: Enemy,
  pattern: NamelessAttackPattern
): BossTelegraphAttack {
  const meta = META[pattern]
  const center = enemy.getCenter()
  const target = enemy.target?.getCenter() ?? center
  const bounds = enemy.arenaBounds ?? { left: 0, top: 0, width: GAME_ARENA_SIZE, height: GAME_ARENA_SIZE }
  const length = Math.hypot(bounds.width, bounds.height) * 1.2
  const attack: BossTelegraphAttack = {
    id: `nameless_${pattern}_${++patternSerial}`,
    kind: 'nameless_pattern',
    namelessPattern: pattern,
    x: center.x,
    y: center.y,
    endX: target.x,
    endY: target.y,
    radius: 36,
    length,
    chargeTimer: 0,
    chargeDuration: meta.charge,
    activeTimer: 0,
    activeDuration: meta.active,
    damage: enemy.damage,
    accentPrimary: meta.color,
    accentSecondary: '#FFFFFF',
    warningLabel: meta.warning,
    hasTriggered: false,
    hasDamagedPlayer: false,
    pulseTimer: 0,
    pulseCount: 0,
    gridLines: [],
    namelessWarningLines: []
  }

  if (pattern === 'rift_shadow_hands') {
    const groundY = Math.min(
      bounds.top + bounds.height - 48,
      Math.max(bounds.top + 120, target.y + 130)
    )
    const columnTopY = Math.max(bounds.top + 32, groundY - bounds.height * 0.42)
    const handCount = 5 + (Math.random() < 0.5 ? 1 : 0)
    const minX = bounds.left + 72
    const maxX = bounds.left + bounds.width - 72
    const minGap = Math.min(140, Math.max(70, bounds.width / 12))
    const handXs: number[] = []
    for (let hand = 0; hand < handCount; hand++) {
      let x = minX
      for (let attempt = 0; attempt < 80; attempt++) {
        x = minX + Math.random() * Math.max(1, maxX - minX)
        if (handXs.every((otherX) => Math.abs(otherX - x) >= minGap)) break
      }
      handXs.push(x)
    }
    attack.x = target.x
    attack.y = columnTopY
    attack.endY = groundY
    attack.subTargets = handXs.map((x) => ({
      x,
      y: groundY,
      radius: 44
    }))
  }
  if (pattern === 'rift_hand_volley') {
    const handCount = 5 + (Math.random() < 0.5 ? 1 : 0)
    const minAngleGap = Math.min(0.72, Math.PI * 2 / handCount * 0.58)
    const handAngles: number[] = []
    for (let hand = 0; hand < handCount; hand++) {
      let angle = 0
      for (let attempt = 0; attempt < 80; attempt++) {
        angle = Math.random() * Math.PI * 2
        if (handAngles.every((other) => {
          const difference = Math.abs(Math.atan2(Math.sin(other - angle), Math.cos(other - angle)))
          return difference >= minAngleGap
        })) break
      }
      handAngles.push(angle)
    }
    attack.radius = 42
    const reach = 32
    attack.x = center.x
    attack.y = center.y
    attack.subTargets = handAngles.map((angle) => ({
      x: Math.cos(angle) * reach,
      y: Math.sin(angle) * reach,
      radius: 44
    }))
  }
  if (pattern === 'rift_suction') {
    attack.x = center.x
    attack.y = center.y
    attack.endX = attack.x
    attack.endY = attack.y
    attack.radius = 42
  }

  if (enemy.bossPhase >= 3 && pattern === 'starburst' && enemy.avatarDimension === 'visceral') {
    attack.warningLabel = 'BLOODY FOUNTAIN — MOVE BETWEEN THE FALLING BLOBS'
    attack.activeDuration = 5.2
    attack.endX = target.x
  } else if (enemy.bossPhase >= 3 && pattern === 'camellia_bursts' && enemy.avatarDimension === 'visceral') {
    attack.warningLabel = 'UNCLOG — BLOOD ERUPTS FROM THE BACK-LILY'
  } else if (enemy.bossPhase >= 4 && pattern === 'light_slashes') {
    attack.warningLabel = 'ANTISHADOW ONSLAUGHT — FLEE THE BLOOD TORRENT'
  }

  switch (pattern) {
    case 'dimensional_lily_stars':
      attack.subTargets = ringTargets(target, 10, 285, 24)
      attack.radius = 285
      break
    case 'dimensional_slashes':
      attack.namelessWarningLines = Array.from({ length: 7 }, (_, index) => {
        const x = Math.max(bounds.left + 55, Math.min(bounds.left + bounds.width - 55, target.x + (index - 3) * 78))
        return lineThrough(x, target.y + 95, Math.PI / 2, 128, 10, meta.color)
      })
      attack.pulseCount = -1
      break
    case 'starburst_ring':
      attack.subTargets = ringTargets(target, 6, 170)
      break
    case 'camellia_bursts':
      if (enemy.bossPhase === 1) {
        attack.subTargets = ringTargets(target, 12, 300, 22)
      } else {
        attack.subTargets = ringTargets(center, 8, 175, 26)
      }
      break
    case 'dreamcatcher':
    case 'chronos_hand':
      attack.subTargets = ringTargets(pattern === 'chronos_hand' ? center : target, 12, 220, 16)
      attack.radius = 220
      break
    case 'arm_portal_frenzy':
      attack.subTargets = ringTargets(target, 14, 285, 24)
      attack.radius = 285
      break
    case 'judgement_cut':
      attack.subTargets = ringTargets(target, 18, 240, 27)
      break
    case 'reality_shatter':
      attack.subTargets = [{ x: target.x, y: target.y, radius: 62 }]
      attack.namelessWarningLines = [
        lineThrough(target.x, target.y, Math.PI / 2, bounds.height * 1.15, 22, meta.color)
      ]
      break
    case 'solar_sparks':
      attack.subTargets = ringTargets(target, 6, 205, 28)
      break
    case 'orion_sword':
      attack.x = center.x
      attack.y = center.y - 210
      attack.subTargets = ringTargets({ x: attack.x, y: attack.y }, 7, 56, 8)
      attack.gridLines = []
      break
    case 'nebula_gigabeam':
      attack.angle = Math.atan2(target.y - center.y, target.x - center.x)
      attack.endX = target.x
      attack.endY = target.y
      attack.gridLines = [lineThrough(center.x, center.y, attack.angle, length, 50, meta.color)]
      break
    case 'converging_supernova':
      attack.subTargets = enemy.bossPhase === 2
        ? [
            { x: target.x - 255, y: target.y, radius: 105 },
            { x: target.x + 255, y: target.y, radius: 105 }
          ]
        : ringTargets(target, 14, 315, 24)
      break
    case 'light_slashes':
      attack.namelessWarningLines = Array.from({ length: 4 }, (_, index) => {
        const angle = index % 2 ? -0.78 : 0.78
        return lineThrough(target.x + (index - 1.5) * 95, target.y, angle, length * 0.48, 7, meta.color)
      })
      break
    case 'moment_of_creation':
      attack.subTargets = ringTargets(target, 8, 245, 34)
      break
    default:
      break
  }
  return attack
}

function fire(
  enemy: Enemy,
  x: number,
  y: number,
  angle: number,
  speed: number,
  color: string,
  size = 12,
  damageScale = 0.38,
  extra: Partial<Enemy['projectiles'][number]> = {}
): void {
  enemy.projectiles.push({
    x, y, width: size, height: size, speed,
    direction: { x: Math.cos(angle), y: Math.sin(angle) },
    damage: Math.max(12, Math.round(enemy.damage * damageScale)),
    color,
    avatarVisual: color === '#67E8F9' || color === '#A5F3FC'
      ? 'ice'
      : color === '#FB7185' || color === '#FDA4AF'
        ? 'blood'
        : color === '#E11D48' || color === '#F43F5E' || color === '#C4B5FD' || color === '#A78BFA'
          ? 'star'
          : 'comet',
    lifetime: 0,
    maxLifetime: 5.4,
    ...extra
  })
}

function ringFire(
  enemy: Enemy,
  origin: { x: number; y: number },
  count: number,
  speed: number,
  color: string,
  offset = 0,
  size = 12
): void {
  for (let index = 0; index < count; index++) {
    const angle = offset + index * Math.PI * 2 / count
    fire(enemy, origin.x, origin.y, angle, speed, color, size)
  }
}

function aimedSpread(
  enemy: Enemy,
  origin: { x: number; y: number },
  target: { x: number; y: number },
  count: number,
  speed: number,
  color: string,
  spread = Math.PI * 2
): void {
  const aim = Math.atan2(target.y - origin.y, target.x - origin.x)
  for (let index = 0; index < count; index++) {
    const angle = aim - spread / 2 + (count <= 1 ? 0 : spread * index / (count - 1))
    fire(enemy, origin.x, origin.y, angle, speed, color, 11, 0.34, {
      homingTurnRate: 0.22,
      homingRemaining: 1.1
    })
  }
}

function slashFan(enemy: Enemy, line: CosmicLaserWallLine, count: number, speed: number, color: string): void {
  const angle = Math.atan2(line.y2 - line.y1, line.x2 - line.x1) + Math.PI / 2
  for (const point of [{ x: line.x1, y: line.y1 }, { x: line.x2, y: line.y2 }]) {
    for (let index = 0; index < count; index++) {
      const spread = (index / Math.max(1, count - 1) - 0.5) * 0.82
      fire(enemy, point.x, point.y, angle + spread, speed, color, 9, 0.3)
    }
  }
}

export function updateNamelessAttack(
  enemy: Enemy,
  attack: BossTelegraphAttack,
  dt: number
): void {
  const pattern = attack.namelessPattern
  if (!pattern || !attack.hasTriggered) return
  const center = enemy.getCenter()
  const target = enemy.target?.getCenter() ?? center
  const bounds = enemy.arenaBounds ?? { left: 0, top: 0, width: GAME_ARENA_SIZE, height: GAME_ARENA_SIZE }
  attack.hitCooldown = (attack.hitCooldown ?? 0) + dt
  if (attack.hitCooldown >= 0.48) {
    attack.hitCooldown = 0
    attack.hasDamagedPlayer = false
  }
  attack.pulseTimer = (attack.pulseTimer ?? 0) + dt
  const pulseEvery = (interval: number, callback: (index: number) => void) => {
    while ((attack.pulseTimer ?? 0) >= interval) {
      attack.pulseTimer = (attack.pulseTimer ?? 0) - interval
      const index = attack.pulseCount ?? 0
      callback(index)
      attack.pulseCount = index + 1
    }
  }

  switch (pattern) {
    case 'starburst':
      if (enemy.bossPhase >= 3 && enemy.avatarDimension === 'visceral') {
        pulseEvery(0.24, (index) => {
          if (index >= 20) return
          const top = bounds.top + 70
          const safeX = attack.endX ?? target.x
          let x = bounds.left + ((index * 211 + 83) % Math.max(1, bounds.width))
          if (Math.abs(x - safeX) < 85) {
            x = safeX + (x < safeX ? -145 : 145)
          }
          fire(enemy, x, top, Math.PI / 2 + (Math.random() - 0.5) * 0.13,
            250 + Math.random() * 65, '#FB7185', 17, 0.3, {
              acceleration: 26,
              maxSpeed: 335
            })
          if (index % 2 === 0) {
            fire(enemy, x + (Math.random() - 0.5) * 120, top - 35, Math.PI / 2,
              215, '#FDA4AF', 11, 0.22)
          }
        })
      } else {
        // Plasma Blast: a broad pale-comet fan followed by slower, dark gas.
        pulseEvery(0.72, (index) => {
          if (index >= 3) return
          const origin = enemy.getCenter()
          const aim = Math.atan2(target.y - origin.y, target.x - origin.x)
          for (let bolt = 0; bolt < 9; bolt++) {
            const spread = (bolt / 8 - 0.5) * 1.55
            fire(enemy, origin.x, origin.y, aim + spread, 265, '#EDE9FE', 13, 0.3, {
              acceleration: 18,
              maxSpeed: 320
            })
          }
          for (let gas = 0; gas < 5; gas++) {
            const spread = (gas / 4 - 0.5) * 0.9
            fire(enemy, origin.x, origin.y, aim + spread, 125, '#312E81', 18, 0.28, {
              acceleration: 12,
              maxSpeed: 155
            })
          }
        })
      }
      break
    case 'dimensional_lily_stars':
      if (attack.namelessStep !== 1) {
        attack.namelessStep = 1
        const pull = { x: center.x - target.x, y: center.y - target.y }
        const distance = Math.max(1, Math.hypot(pull.x, pull.y))
        if (distance < 520) {
          enemy.target!.velocity.x += pull.x / distance * 120
          enemy.target!.velocity.y += pull.y / distance * 120
        }
      }
      pulseEvery(0.48, (index) => {
        if (index >= 6) return
        const origin = enemy.getCenter()
        const aim = Math.atan2(target.y - origin.y, target.x - origin.x)
        const spread = 1.34 - index * 0.09
        for (let star = 0; star < 7; star++) {
          const angle = aim + (star / 6 - 0.5) * spread + (index % 2 ? 0.16 : -0.16)
          fire(enemy, origin.x, origin.y, angle, 235 + index * 9, '#FB7185', 15, 0.3, {
            acceleration: 38,
            maxSpeed: 310,
            homingTurnRate: 0.24,
            homingRemaining: 0.9,
            splitAfter: 1.35,
            splitCount: 2,
            splitSpeed: 190,
            splitColors: ['#F472B6', '#F8FAFC']
          })
        }
      })
      break
    case 'dimensional_slashes': {
      const step = Math.min(6, Math.floor(attack.activeTimer / 0.48))
      const line = attack.namelessWarningLines?.[step]
      attack.namelessStep = step
      attack.gridLines = line ? [{ ...line, width: 13 }] : []
      if (line && step !== (attack.pulseCount ?? 0)) {
        attack.pulseCount = step
        const thornX = (line.x1 + line.x2) / 2
        const thornY = (line.y1 + line.y2) / 2
        for (let thorn = -1; thorn <= 1; thorn++) {
          fire(enemy, thornX + thorn * 18, thornY + 78, -Math.PI / 2 + thorn * 0.09,
            370, '#F43F5E', 14, 0.34, { acceleration: 35, maxSpeed: 440 })
        }
      }
      break
    }
    case 'rift_shadow_hands':
      // The floor hands share one slow rise-and-retract beat.
      attack.pulseCount = attack.activeTimer > 0 ? attack.subTargets?.length ?? 0 : 0
      break
    case 'rift_hand_volley':
      // The rift-born hands extend together, then each throws a small spread
      // of shadow bolts. Upward bolts turn into straight falling columns.
      attack.x = center.x
      attack.y = center.y
      if (attack.activeTimer >= 0.14 && attack.namelessStep !== 1) {
        attack.namelessStep = 1
        for (const hand of attack.subTargets ?? []) {
          const origin = {
            x: center.x + hand.x * 0.86,
            y: center.y + hand.y * 0.86
          }
          const count = 8
          const baseAngle = Math.atan2(hand.y, hand.x) + (Math.random() - 0.5) * 0.26
          for (let shot = 0; shot < count; shot++) {
            const spread = (shot / (count - 1) - 0.5) * 1.48
            const angle = baseAngle + spread
            const direction = { x: Math.cos(angle), y: Math.sin(angle) }
            const rises = direction.y < -0.18
            enemy.projectiles.push({
              x: origin.x + (Math.random() - 0.5) * 22,
              y: origin.y + (Math.random() - 0.5) * 22,
              width: 18,
              height: 18,
              speed: 320 + Math.random() * 60,
              direction,
              damage: Math.max(8, Math.round(enemy.damage * 0.2)),
              color: shot % 2 === 0 ? '#E11D48' : '#7F1D1D',
              avatarVisual: 'shadow',
              shadowFallDelay: rises ? 1 + Math.random() * 0.7 : undefined,
              shadowFallSpeed: rises ? 160 : undefined,
              lifetime: 0,
              maxLifetime: 7.5
            })
          }
        }
      }
      break
    case 'rift_suction': {
      const vortex = {
        x: attack.endX ?? bounds.left + bounds.width / 2,
        y: attack.endY ?? bounds.top + bounds.height / 2
      }
      attack.x = vortex.x
      attack.y = vortex.y
      const formation = Math.min(1, attack.activeTimer / 1.1)
      const collapse = Math.max(0, (attack.activeTimer - 6.25) / 0.95)
      attack.radius = 42 + formation * 76 - collapse * 82

      const pull = { x: vortex.x - target.x, y: vortex.y - target.y }
      const distance = Math.max(1, Math.hypot(pull.x, pull.y))
      if (distance < Math.max(bounds.width, bounds.height) * 0.72) {
        const force = 95 * Math.min(1, distance / 260)
        enemy.target!.velocity.x += pull.x / distance * force * dt
        enemy.target!.velocity.y += pull.y / distance * force * dt
        enemy.target!.x += pull.x / distance * 14 * dt
        enemy.target!.y += pull.y / distance * 14 * dt
      }

      pulseEvery(0.18, (index) => {
        if (index >= 40) return
        const edge = Math.floor(Math.random() * 4)
        const edgePosition = 0.12 + Math.random() * 0.76
        const start = edge === 0
          ? { x: bounds.left + edgePosition * bounds.width, y: bounds.top + 18 }
          : edge === 1
            ? { x: bounds.left + bounds.width - 18, y: bounds.top + edgePosition * bounds.height }
            : edge === 2
              ? { x: bounds.left + edgePosition * bounds.width, y: bounds.top + bounds.height - 18 }
              : { x: bounds.left + 18, y: bounds.top + edgePosition * bounds.height }
        const toward = Math.atan2(vortex.y - start.y, vortex.x - start.x)
        const curve = (index % 2 === 0 ? 1 : -1) * (0.68 + Math.random() * 0.48)
        enemy.projectiles.push({
          x: start.x,
          y: start.y,
          width: 13,
          height: 13,
          speed: 180 + Math.random() * 45,
          direction: { x: Math.cos(toward + curve), y: Math.sin(toward + curve) },
          damage: Math.max(8, Math.round(enemy.damage * 0.18)),
          color: index % 2 === 0 ? '#F43F5E' : '#C4B5FD',
          avatarVisual: index % 2 === 0 ? 'star' : 'comet',
          riftSuctionTargetX: vortex.x,
          riftSuctionTargetY: vortex.y,
          lifetime: 0,
          maxLifetime: 5.2
        })
      })
      break
    }
    case 'starburst_ring':
      pulseEvery(0.42, (index) => {
        if (index >= 6) return
        const mark = attack.subTargets?.[index]
        if (!mark) return
        const aim = Math.atan2(target.y - mark.y, target.x - mark.x)
        for (let bolt = 0; bolt < 4; bolt++) {
          fire(enemy, mark.x, mark.y, aim + (bolt - 1.5) * 0.16, 215, '#F43F5E', 15, 0.3, {
            avatarVisual: 'star',
            acceleration: 42,
            maxSpeed: 285,
            homingTurnRate: 0.24,
            homingRemaining: 2.4
          })
        }
      })
      break
    case 'camellia_bursts':
      if (enemy.bossPhase === 1) {
        // Flailing Frenzy: portals surround the player; hands reach in from
        // alternating angles while the rift twitches above the arena.
        pulseEvery(0.82, (index) => {
          if (index >= 5) return
          const marks = attack.subTargets ?? []
          for (let portal = 0; portal < marks.length; portal += 3) {
            const mark = marks[(portal + index) % marks.length]
            if (!mark) continue
            const aim = Math.atan2(target.y - mark.y, target.x - mark.x)
            fire(enemy, mark.x, mark.y, aim, 290, '#F0ABFC', 20, 0.34, {
              avatarVisual: 'hand',
              acceleration: 30,
              maxSpeed: 345
            })
            if ((portal + index) % 2 === 0) {
              fire(enemy, mark.x, mark.y, aim + 0.18, 250, '#FB7185', 12, 0.25)
            }
          }
        })
      } else {
        // Unclog: blood gathers at the rear lily and erupts in aimed fans.
        pulseEvery(0.7, (index) => {
          if (index >= 5) return
          const origin = { x: center.x, y: center.y - 82 }
          const aim = Math.atan2(target.y - origin.y, target.x - origin.x)
          const count = 7 + Math.min(4, index)
          for (let blob = 0; blob < count; blob++) {
            const offset = (blob / Math.max(1, count - 1) - 0.5) * 1.5
            fire(enemy, origin.x, origin.y, aim + offset, 215 + (blob % 3) * 24,
              blob % 3 === 0 ? '#FCA5A5' : '#E11D48', 13, 0.3, {
                avatarVisual: 'blood',
                acceleration: 14,
                maxSpeed: 265
              })
          }
        })
      }
      break
    case 'arm_portal_frenzy':
      pulseEvery(0.52, (index) => {
        if (index >= 9) return
        const marks = attack.subTargets ?? []
        for (let hand = 0; hand < 4; hand++) {
          const mark = marks[(index * 3 + hand * 4) % Math.max(1, marks.length)]
          if (!mark) continue
          const aim = Math.atan2(target.y - mark.y, target.x - mark.x)
          const isAntimatter = hand === 3 && index % 2 === 0
          fire(enemy, mark.x, mark.y, aim + (hand - 1.5) * 0.12,
            isAntimatter ? 310 : 235, isAntimatter ? '#EDE9FE' : '#C084FC',
            isAntimatter ? 12 : 21, isAntimatter ? 0.24 : 0.35, {
              acceleration: isAntimatter ? 20 : 34,
              maxSpeed: isAntimatter ? 365 : 300,
              homingTurnRate: isAntimatter ? 0.38 : undefined,
              homingRemaining: isAntimatter ? 0.7 : undefined,
              avatarVisual: isAntimatter ? 'comet' : 'hand'
            })
        }
      })
      break
    case 'collapsing_star':
      if (attack.activeTimer < 3.45) {
        pulseEvery(0.82, (index) => {
          if (index >= 4) return
          const origin = enemy.getCenter()
          const flareCount = (enemy.bossPhase >= 2 ? 4 : 2) + index * 2
          ringFire(enemy, origin, flareCount * 2, 185, '#FDBA74', index * 0.14)
          aimedSpread(enemy, origin, target, 4 + flareCount, 205, '#FDE68A', Math.PI * 0.8)
        })
      } else {
        const pull = { x: center.x - target.x, y: center.y - target.y }
        const distance = Math.max(1, Math.hypot(pull.x, pull.y))
        if (distance < 480) {
          enemy.target!.x += pull.x / distance * 26 * dt
          enemy.target!.y += pull.y / distance * 26 * dt
          enemy.target!.velocity.x += pull.x / distance * 85 * dt
          enemy.target!.velocity.y += pull.y / distance * 85 * dt
        }
        if (attack.namelessStep !== 10) {
          attack.namelessStep = 10
          attack.pulseTimer = 0
        }
        pulseEvery(0.3, (index) => {
          const origin = enemy.getCenter()
          const angle = Math.atan2(origin.y - target.y, origin.x - target.x) + index * 0.22
          fire(enemy, origin.x, origin.y, angle, 160, '#A78BFA', 10, 0.28, {
            homingTurnRate: 0.62, homingRemaining: 2.3
          })
        })
      }
      break
    case 'dreamcatcher': {
      if ((attack.namelessStep ?? -1) < 0) {
        attack.namelessStep = 0
        attack.endX = target.x
        attack.endY = target.y
        attack.subTargets = ringTargets(target, 8, 295, 18)
      }
      pulseEvery(0.56, (index) => {
        if (index >= 5) return
        const origin = enemy.getCenter()
        const aim = Math.atan2(target.y - origin.y, target.x - origin.x)
        for (let star = 0; star < 8; star++) {
          const spread = (star / 7 - 0.5) * 1.2
          fire(enemy, origin.x, origin.y, aim + spread, 200 + (star % 3) * 20,
            '#F43F5E', 16, 0.28, {
              acceleration: 32,
              maxSpeed: 295,
              homingTurnRate: 0.32,
              homingRemaining: 1.15,
              splitAfter: 1.25,
              splitCount: 2,
              splitSpeed: 185,
              splitColors: ['#FB7185', '#F8FAFC']
            })
        }
      })
      break
    }
    case 'judgement_cut': {
      const blotsBecomeLethal = attack.activeTimer >= 0.72
      attack.gridLines = []
      if (blotsBecomeLethal && (attack.pulseCount ?? 0) === 0) {
        attack.pulseCount = 1
        for (const blot of attack.subTargets ?? []) {
          ringFire(enemy, blot, 4, 165, '#EDE9FE', attack.activeTimer * 0.3, 11)
        }
      } else if (attack.activeTimer >= 1.25) {
        attack.subTargets = []
      }
      break
    }
    case 'reality_shatter': {
      if (enemy.bossPhase === 2) {
        if (attack.activeTimer < 0.62) {
          attack.namelessWarningLines = [
            lineThrough(target.x, target.y, Math.PI / 2, Math.max(80, bounds.top + bounds.height - target.y), 12, '#FB7185')
          ]
          if (enemy.target) {
            enemy.target.velocity.y = Math.max(enemy.target.velocity.y, 330)
          }
        } else {
          attack.namelessWarningLines = []
          attack.gridLines = attack.activeTimer < 1.25
            ? [lineThrough(target.x, bounds.top + bounds.height - 34, 0, 190, 18, '#F8FAFC')]
            : []
          if ((attack.pulseCount ?? 0) === 0) {
            attack.pulseCount = 1
            const impact = { x: target.x, y: bounds.top + bounds.height - 72 }
            for (let rubble = 0; rubble < 12; rubble++) {
              const angle = -Math.PI + rubble * Math.PI / 11
              fire(enemy, impact.x, impact.y, angle, 190 + (rubble % 4) * 25,
                '#94A3B8', 13, 0.3, {
                  acceleration: 36,
                  maxSpeed: 265,
                  homingTurnRate: 0.22,
                  homingRemaining: 1.3
                })
            }
          }
        }
        break
      }
      if (attack.activeTimer < 0.7) {
        const boss = enemy.getCenter()
        const aim = Math.atan2(target.y - boss.y, target.x - boss.x)
        attack.namelessWarningLines = [lineThrough(
          boss.x,
          boss.y,
          aim,
          Math.hypot(target.x - boss.x, target.y - boss.y) + 90,
          16,
          '#FB7185'
        )]
        attack.gridLines = []
      } else {
        attack.namelessWarningLines = []
        attack.gridLines = [lineThrough(
          attack.endX ?? target.x,
          bounds.top + bounds.height / 2,
          Math.PI / 2,
          bounds.height * 1.25,
          attack.activeTimer < 1.8 ? 30 : 18,
          '#F43F5E'
        )]
        pulseEvery(0.56, (index) => {
          if (index >= 6) return
          const playerNearLeft = target.x - bounds.left < bounds.left + bounds.width - target.x
          const startX = playerNearLeft ? bounds.left + 15 : bounds.left + bounds.width - 15
          const direction = playerNearLeft ? 0 : Math.PI
          const y = Math.max(bounds.top + 35, Math.min(bounds.top + bounds.height - 35,
            target.y + (index - 2.5) * 88))
          for (let comet = 0; comet < 4; comet++) {
            fire(enemy, startX, y + (comet - 1.5) * 15, direction + (comet - 1.5) * 0.025,
              255 + comet * 18, comet % 2 ? '#FCA5A5' : '#C4B5FD', 13, 0.3, {
                acceleration: 18,
                maxSpeed: 315
              })
          }
          if (index >= 4) {
            ringFire(enemy, { x: target.x, y: target.y }, 8, 180, '#FB7185', index * 0.18, 10)
          }
        })
        if (attack.activeTimer >= 2.4) attack.gridLines = []
      }
      break
    }
    case 'solar_sparks': {
      if ((attack.namelessStep ?? -1) < 0) {
        attack.namelessStep = 0
        attack.namelessStageTimer = 0
        attack.subTargets = []
      }
      attack.namelessStageTimer = (attack.namelessStageTimer ?? 0) + dt
      if (attack.namelessStageTimer >= 0.98) {
        attack.namelessStageTimer = 0
        const laneY = Math.max(bounds.top + 70, Math.min(bounds.top + bounds.height - 70,
          target.y + ((attack.namelessStep! % 3) - 1) * 120))
        const fromLeft = attack.namelessStep! % 2 === 0
        const startX = fromLeft ? bounds.left + 8 : bounds.left + bounds.width - 8
        const direction = fromLeft ? 0 : Math.PI
        for (let bolt = 0; bolt < 5; bolt++) {
          fire(enemy, startX, laneY + (bolt - 2) * 20, direction, 270 + bolt * 18,
            '#67E8F9', 14, 0.28, { acceleration: 16, maxSpeed: 330 })
        }
        const predictedX = Math.max(bounds.left + 65, Math.min(bounds.left + bounds.width - 65,
          target.x + (enemy.target?.velocity.x ?? 0) * 0.5))
        attack.subTargets = [{ x: predictedX, y: target.y, radius: 42 }]
        attack.namelessWarningLines = [
          lineThrough(predictedX, bounds.top + bounds.height / 2, Math.PI / 2, bounds.height * 1.12, 16, '#67E8F9')
        ]
        attack.namelessStep = (attack.namelessStep ?? 0) + 1
      } else if (
        attack.namelessStageTimer >= 0.38 &&
        attack.namelessWarningLines?.length
      ) {
        const columnX = attack.subTargets?.[0]?.x ?? target.x
        for (let shard = 0; shard < 7; shard++) {
          fire(enemy, columnX + (shard - 3) * 8, bounds.top + 24, Math.PI / 2,
            340 + shard * 14, '#A5F3FC', 12, 0.31, {
              acceleration: 25,
              maxSpeed: 390
            })
        }
        attack.namelessWarningLines = []
      }
      break
    }
    case 'orion_sword': {
      const interval = 0.9
      const shot = Math.floor(attack.activeTimer / interval)
      const shotElapsed = attack.activeTimer - shot * interval
      const boss = enemy.getCenter()
      const star = { x: boss.x, y: boss.y - 220 }
      attack.x = star.x
      attack.y = star.y
      if (shot < 7) {
        const pointAngle = -Math.PI / 2 + shot * Math.PI * 2 / 7
        const source = {
          x: star.x + Math.cos(pointAngle) * 52,
          y: star.y + Math.sin(pointAngle) * 52
        }
        if (attack.namelessStep !== shot) {
          attack.namelessStep = shot
          attack.angle = Math.atan2(target.y - source.y, target.x - source.x)
          attack.endX = source.x
          attack.endY = source.y
        }
        // The glowing point gives away a committed firing direction. Do not
        // retarget the beam after the player has already dodged its warning.
        const lockedSource = { x: attack.endX ?? source.x, y: attack.endY ?? source.y }
        const aim = attack.angle ?? 0
        attack.subTargets = [ ...ringTargets(star, 7, 52, 7).slice(shot, shot + 1) ]
        const beamLength = Math.hypot(bounds.width, bounds.height)
        const beamCenter = {
          x: lockedSource.x + Math.cos(aim) * beamLength / 2,
          y: lockedSource.y + Math.sin(aim) * beamLength / 2
        }
        const beam = lineThrough(beamCenter.x, beamCenter.y, aim, beamLength, 25, '#FDE047')
        attack.namelessWarningLines = shotElapsed < 0.55
          ? [{ ...beam, width: 9 }]
          : []
        attack.gridLines = shotElapsed >= 0.55 && shotElapsed < 0.78 ? [beam] : []
        if (shotElapsed >= 0.55 && attack.namelessHitStep !== shot) {
          attack.namelessHitStep = shot
          fire(enemy, lockedSource.x, lockedSource.y, aim, 660, '#FDE047', 22, 0.46)
          for (let debris = -1; debris <= 1; debris++) {
            fire(enemy, lockedSource.x, lockedSource.y, aim + debris * 0.24, 275 + Math.abs(debris) * 28,
              '#F8FAFC', 10, 0.2, { acceleration: 70, maxSpeed: 390 })
          }
        }
      } else {
        attack.namelessWarningLines = []
        attack.gridLines = []
      }
      break
    }
    case 'converging_supernova':
      pulseEvery(0.96, (index) => {
        if (index >= 3) return
        const centerMark = { x: attack.endX ?? target.x, y: attack.endY ?? target.y }
        attack.namelessWarningLines = [
          lineThrough(centerMark.x, centerMark.y, 0, 820, 10, '#FB923C')
        ]
        for (const side of [-1, 1]) {
          const start = {
            x: centerMark.x + side * 430,
            y: centerMark.y + (index - 1) * 48
          }
          fire(enemy, start.x, start.y, Math.atan2(centerMark.y - start.y, centerMark.x - start.x),
            285 + index * 18, '#FB923C', 90, 0.42, {
              avatarVisual: 'planet',
              acceleration: 30,
              maxSpeed: 355
            })
        }
        ringFire(enemy, centerMark, 8, 155 + index * 18, '#FDBA74', index * 0.2, 13)
      })
      break
    case 'light_slashes': {
      const interval = 0.82
      const step = Math.floor(attack.activeTimer / interval)
      const stepElapsed = attack.activeTimer - step * interval
      const beamX = center.x + Math.sin(attack.activeTimer * 1.7) * 38
      const beam = lineThrough(
        beamX,
        bounds.top + bounds.height / 2,
        Math.PI / 2,
        bounds.height * 1.25,
        42,
        '#F8FAFC'
      )
      attack.namelessStep = step
      attack.namelessWarningLines = stepElapsed < 0.34
        ? [lineThrough(beamX, bounds.top + bounds.height / 2, Math.PI / 2, bounds.height * 1.25, 12, '#F43F5E')]
        : []
      attack.gridLines = stepElapsed >= 0.34 && stepElapsed < 0.56 ? [beam] : []
      if (stepElapsed >= 0.34 && attack.namelessHitStep !== step) {
        attack.namelessHitStep = step
        for (let stake = -2; stake <= 2; stake++) {
          const x = Math.max(bounds.left + 28, Math.min(bounds.left + bounds.width - 28,
            beamX + stake * 95 + (Math.random() - 0.5) * 38))
          fire(enemy, x, bounds.top + 18, Math.PI / 2, 320 + Math.random() * 80,
            '#E2E8F0', 15, 0.28, {
              acceleration: 38,
              maxSpeed: 430
            })
        }
      }
      break
    }
    case 'chronos_hand':
      // Absolute Zero charges at the Avatar, not on the player's position.
      // Its final bright freeze flash is harmless; the preceding ice is not.
      attack.x = center.x
      attack.y = center.y
      attack.subTargets = []
      attack.gridLines = []
      attack.namelessWarningLines = []
      if (attack.activeTimer < 4.3) {
        attack.radius = 38 + attack.activeTimer * 17
        pulseEvery(0.55, (index) => {
          const direction = index % 2 ? Math.PI : 0
          for (let ice = -2; ice <= 2; ice++) {
            fire(enemy, center.x, center.y + ice * 26, direction, 260,
              '#A5F3FC', 14, 0.28, { acceleration: 30, maxSpeed: 350 })
          }
        })
      } else {
        attack.radius = 110 + (attack.activeTimer - 4.3) * 440
      }
      break
    case 'nebula_gigabeam': {
      const vortex = {
        x: attack.endX ?? bounds.left + bounds.width / 2,
        y: attack.endY ?? bounds.top + bounds.height / 2
      }
      attack.x = vortex.x
      attack.y = vortex.y
      attack.gridLines = []
      attack.radius = Math.min(
        Math.min(bounds.width, bounds.height) * 0.44,
        48 + Math.max(0, attack.activeTimer - 0.95) * 52
      )
      if (attack.activeTimer < 0.95) {
        pulseEvery(0.23, (index) => {
          if (index > 5) return
          const origin = enemy.getCenter()
          ringFire(enemy, origin, 10 + index * 2, 210 + index * 18, '#C4B5FD', index * 0.13, 10)
        })
      } else {
        pulseEvery(0.42, (index) => {
          const count = 4 + Math.min(5, index)
          for (let star = 0; star < count; star++) {
            const edgeAngle = (star / count) * Math.PI * 2 + index * 0.12
            const start = {
              x: vortex.x + Math.cos(edgeAngle) * (Math.max(bounds.width, bounds.height) * 0.46),
              y: vortex.y + Math.sin(edgeAngle) * (Math.max(bounds.width, bounds.height) * 0.46)
            }
            fire(enemy, start.x, start.y, Math.atan2(vortex.y - start.y, vortex.x - start.x),
              175 + index * 8, star % 2 ? '#E2E8F0' : '#A78BFA', 12, 0.3, {
                acceleration: 35,
                maxSpeed: 230
              })
          }
        })
        const pull = { x: vortex.x - target.x, y: vortex.y - target.y }
        const distance = Math.max(1, Math.hypot(pull.x, pull.y))
        if (distance < attack.radius * 2.7) {
          enemy.target!.x += pull.x / distance * 18 * dt
          enemy.target!.y += pull.y / distance * 18 * dt
          enemy.target!.velocity.x += pull.x / distance * 55 * dt
          enemy.target!.velocity.y += pull.y / distance * 55 * dt
        }
      }
      break
    }
    case 'moment_of_creation':
      pulseEvery(0.64, (index) => {
        const mark = attack.subTargets?.[index % Math.max(1, attack.subTargets.length)]
        if (!mark) return
        const x = Math.max(bounds.left + 80, Math.min(bounds.left + bounds.width - 80, mark.x + (Math.random() - 0.5) * 150))
        const y = Math.max(bounds.top + 80, Math.min(bounds.top + bounds.height - 80, mark.y + (Math.random() - 0.5) * 120))
        const pillar = lineThrough(x, y, Math.PI / 2, bounds.height * 0.9, 42, '#FFFFFF')
        attack.gridLines = [...(attack.gridLines ?? []).slice(-3), pillar]
        ringFire(enemy, { x, y }, 10 + Math.min(8, index), 170 + index * 12, '#E9D5FF', index * 0.2, 11)
      })
      break
  }
}

export function drawNamelessAttackTelegraph(
  ctx: CanvasRenderingContext2D,
  camera: Camera,
  attack: BossTelegraphAttack
): void {
  if (!attack.namelessPattern) return
  if (attack.namelessPattern === 'rift_suction') {
    const center = camera.worldToScreen(attack.endX ?? attack.x, attack.endY ?? attack.y)
    const active = attack.hasTriggered
    const progress = active
      ? Math.max(0, Math.min(1, attack.activeTimer / attack.activeDuration))
      : Math.max(0, Math.min(1, attack.chargeTimer / attack.chargeDuration))
    const radius = Math.max(28, attack.radius ?? 42)
    const pulse = 0.94 + Math.sin((active ? attack.activeTimer : attack.chargeTimer) * 7) * 0.06
    ctx.save()
    ctx.globalAlpha = active ? 0.92 : 0.48 + progress * 0.38
    const aura = ctx.createRadialGradient(center.x, center.y, 2, center.x, center.y, radius * 2.5)
    aura.addColorStop(0, 'rgba(225,29,72,0.74)')
    aura.addColorStop(0.42, 'rgba(127,29,29,0.36)')
    aura.addColorStop(1, 'rgba(2,2,8,0)')
    ctx.fillStyle = aura
    ctx.beginPath()
    ctx.arc(center.x, center.y, radius * 2.5, 0, Math.PI * 2)
    ctx.fill()

    // The fixed red-black rift visibly forms at center; surrounding strands
    // contract inward without rotating the rift itself.
    for (let strand = 0; strand < 12; strand++) {
      const angle = strand * Math.PI / 6
      const outer = radius * (1.75 + (strand % 3) * 0.18)
      const inner = radius * (0.56 + (strand % 2) * 0.12)
      const start = { x: center.x + Math.cos(angle) * outer, y: center.y + Math.sin(angle) * outer }
      const end = { x: center.x + Math.cos(angle) * inner, y: center.y + Math.sin(angle) * inner }
      ctx.globalAlpha = active ? 0.2 + progress * 0.34 : 0.16 + progress * 0.24
      ctx.strokeStyle = strand % 3 === 0 ? '#F43F5E' : '#C084FC'
      ctx.lineWidth = strand % 3 === 0 ? 3 : 1.6
      ctx.beginPath()
      ctx.moveTo(start.x, start.y)
      ctx.quadraticCurveTo(
        center.x + Math.cos(angle + 0.12) * radius * 0.88,
        center.y + Math.sin(angle + 0.12) * radius * 0.88,
        end.x,
        end.y
      )
      ctx.stroke()
    }

    // Shards and streaks stream inward in a looping flow. The rift itself
    // stays upright and fixed; only the debris around it moves.
    const suctionTime = active ? attack.activeTimer : attack.chargeTimer * 0.7
    const debrisReach = Math.max(
      radius * 2.1,
      Math.min(540, Math.max(120, Math.max(camera.width, camera.height) * 0.44))
    )
    const debrisCount = 28
    for (let shard = 0; shard < debrisCount; shard++) {
      const progressAroundPath = (suctionTime * 0.72 + shard / debrisCount) % 1
      const angle = shard * 2.399963 + Math.sin(suctionTime * 1.4 + shard * 0.7) * 0.22
      const distance = radius * 1.45 + (debrisReach - radius * 1.45) * (1 - progressAroundPath)
      const x = center.x + Math.cos(angle) * distance
      const y = center.y + Math.sin(angle) * distance
      const size = 2.4 + (shard % 4) * 0.72
      ctx.globalAlpha = active ? 0.38 + (1 - progressAroundPath) * 0.45 : 0.2 + progress * 0.4
      ctx.strokeStyle = shard % 3 === 0 ? '#F43F5E' : '#C4B5FD'
      ctx.lineWidth = shard % 5 === 0 ? 2.4 : 1.4
      ctx.beginPath()
      ctx.moveTo(x + Math.cos(angle) * size * 2.8, y + Math.sin(angle) * size * 2.8)
      ctx.lineTo(x, y)
      ctx.stroke()
      ctx.fillStyle = shard % 3 === 0 ? '#FDA4AF' : '#E9D5FF'
      ctx.beginPath()
      ctx.moveTo(x + Math.cos(angle) * size, y + Math.sin(angle) * size)
      ctx.lineTo(x - Math.sin(angle) * size * 0.72, y + Math.cos(angle) * size * 0.72)
      ctx.lineTo(x - Math.cos(angle) * size, y - Math.sin(angle) * size)
      ctx.lineTo(x + Math.sin(angle) * size * 0.72, y - Math.cos(angle) * size * 0.72)
      ctx.closePath()
      ctx.fill()
    }

    ctx.globalAlpha = 0.96
    ctx.fillStyle = '#020106'
    ctx.beginPath()
    ctx.ellipse(center.x, center.y, radius * 0.76 * pulse, radius * 1.12 * pulse, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#E11D48'
    ctx.lineWidth = 4
    ctx.shadowColor = '#F43F5E'
    ctx.shadowBlur = 18 + progress * 18
    ctx.beginPath()
    ctx.ellipse(center.x, center.y, radius * pulse, radius * 1.34 * pulse, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.shadowBlur = 0
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.88)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(center.x, center.y - radius * 0.82)
    ctx.lineTo(center.x, center.y + radius * 0.82)
    ctx.stroke()
    ctx.restore()

    if (!active) {
      ctx.save()
      ctx.fillStyle = 'rgba(2, 6, 23, 0.88)'
      ctx.fillRect(center.x - 190, center.y - 74, 380, 26)
      ctx.strokeStyle = '#E11D48'
      ctx.lineWidth = 1.5
      ctx.strokeRect(center.x - 190, center.y - 74, 380, 26)
      ctx.fillStyle = '#F8FAFC'
      ctx.font = 'bold 12px monospace'
      ctx.textAlign = 'center'
      ctx.fillText(
        `${attack.warningLabel ?? 'RIFT INHALATION'} • ${(attack.chargeDuration - attack.chargeTimer).toFixed(1)}s`,
        center.x,
        center.y - 56
      )
      ctx.restore()
    }
    return
  }
  if (attack.namelessPattern === 'rift_shadow_hands') {
    if (!attack.hasTriggered) return
    const groundY = attack.endY ?? attack.y
    const fullColumnHeight = Math.max(220, groundY - attack.y)
    ctx.save()
    ctx.lineCap = 'round'
    for (const mark of attack.subTargets ?? []) {
      const localTime = attack.activeTimer
      if (localTime < 0 || localTime >= 1.78) continue
      const rise = localTime < 0.42
        ? 0.12 + (localTime / 0.42) * 0.08
        : localTime < 1.08
          ? 0.2 + ((localTime - 0.42) / 0.66) * 0.8
          : localTime < 1.48
            ? 1
            : Math.max(0, 1 - (localTime - 1.48) / 0.3)
      const height = fullColumnHeight * rise
      const base = camera.worldToScreen(mark.x, groundY)
      const width = 58 + rise * 26
      const alpha = Math.min(1, 0.42 + rise * 0.58)
      ctx.save()
      ctx.translate(base.x, base.y)
      ctx.globalAlpha = alpha
      ctx.shadowColor = '#E11D48'
      ctx.shadowBlur = 22 + rise * 24
      ctx.fillStyle = '#020106'
      ctx.strokeStyle = '#E11D48'
      ctx.lineWidth = 5
      // Each floor eruption is a jagged, rift-edged spike rather than a hand.
      ctx.beginPath()
      ctx.moveTo(-width * 0.5, 0)
      ctx.lineTo(-width * 0.38, -height * 0.58)
      ctx.lineTo(-width * 0.23, -height * 0.48)
      ctx.lineTo(0, -height)
      ctx.lineTo(width * 0.16, -height * 0.66)
      ctx.lineTo(width * 0.31, -height * 0.76)
      ctx.lineTo(width * 0.5, 0)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      ctx.shadowBlur = 0
      ctx.strokeStyle = 'rgba(255, 110, 145, 0.9)'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(-width * 0.24, -height * 0.14)
      ctx.lineTo(-width * 0.13, -height * 0.48)
      ctx.lineTo(0, -height * 0.9)
      ctx.lineTo(width * 0.08, -height * 0.56)
      ctx.stroke()
      ctx.strokeStyle = '#7F1D1D'
      ctx.lineWidth = 5
      for (const side of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(side * width * 0.23, -height * 0.15)
        ctx.lineTo(side * width * 0.42, -height * 0.34)
        ctx.lineTo(side * width * 0.25, -height * 0.38)
        ctx.stroke()
      }
      ctx.restore()
    }
    ctx.restore()
    return
  }
  if (attack.namelessPattern === 'rift_hand_volley') {
    const center = camera.worldToScreen(attack.x, attack.y)
    const extension = attack.hasTriggered
      ? 1
      : Math.max(0.12, Math.min(1, attack.chargeTimer / attack.chargeDuration))
    ctx.save()
    ctx.lineCap = 'round'
    for (const hand of attack.subTargets ?? []) {
      const handAngle = Math.atan2(hand.y, hand.x)
      const handLength = Math.hypot(hand.x, hand.y) * extension
      ctx.save()
      ctx.translate(center.x, center.y)
      ctx.rotate(handAngle)
      ctx.scale(0.4, 0.4)
      ctx.globalAlpha = Math.min(1, 0.38 + extension * 0.62)
      ctx.shadowColor = '#E11D48'
      ctx.shadowBlur = 24 + extension * 18
      ctx.strokeStyle = '#E11D48'
      ctx.lineWidth = 38
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.quadraticCurveTo(handLength * 0.42, -20, handLength, 0)
      ctx.stroke()
      ctx.fillStyle = '#020106'
      ctx.strokeStyle = '#F43F5E'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(0, -15)
      ctx.quadraticCurveTo(handLength * 0.42, -31, handLength, -18)
      ctx.lineTo(handLength + 6, 0)
      ctx.quadraticCurveTo(handLength * 0.4, 28, 0, 15)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()

      // A broad black palm and hooked red-rimmed claws emerge from the rift.
      const palmX = handLength
      ctx.fillStyle = '#030107'
      ctx.strokeStyle = '#F43F5E'
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.ellipse(palmX, 0, 36, 27, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.shadowBlur = 0
      ctx.strokeStyle = 'rgba(225, 29, 72, 0.82)'
      for (let finger = 0; finger < 5; finger++) {
        const spread = (finger - 2) * 13
        ctx.strokeStyle = '#020106'
        ctx.lineWidth = 13 - Math.abs(finger - 2)
        ctx.beginPath()
        ctx.moveTo(palmX + 17, spread)
        ctx.quadraticCurveTo(
          palmX + 46,
          spread + (finger - 2) * 5,
          palmX + 70 - Math.abs(finger - 2) * 6,
          spread + (finger - 2) * 12
        )
        ctx.stroke()
        ctx.strokeStyle = '#F43F5E'
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.moveTo(palmX + 70 - Math.abs(finger - 2) * 6, spread + (finger - 2) * 12)
        ctx.lineTo(palmX + 62 - Math.abs(finger - 2) * 6, spread + (finger - 2) * 12 + 6)
        ctx.stroke()
      }
      ctx.restore()
    }
    ctx.restore()
    return
  }
  const progress = attack.chargeDuration > 0
    ? Math.max(0, Math.min(1, attack.chargeTimer / attack.chargeDuration))
    : 1
  const color = attack.accentPrimary ?? '#E9D5FF'
  const active = attack.hasTriggered
  const center = camera.worldToScreen(attack.x, attack.y)
  ctx.save()
  ctx.lineCap = 'round'
  ctx.shadowColor = color
  ctx.shadowBlur = active ? 17 : 10
  for (const line of attack.namelessWarningLines ?? []) {
    const start = camera.worldToScreen(line.x1, line.y1)
    const end = camera.worldToScreen(line.x2, line.y2)
    ctx.globalAlpha = active ? 0.16 : 0.18 + progress * 0.48
    ctx.strokeStyle = color
    ctx.lineWidth = Math.max(1.5, line.width * 0.45)
    ctx.setLineDash(active ? [] : [13, 10])
    ctx.beginPath()
    ctx.moveTo(start.x, start.y)
    ctx.lineTo(end.x, end.y)
    ctx.stroke()
  }
  ctx.setLineDash([])
  for (const line of attack.gridLines ?? []) {
    const start = camera.worldToScreen(line.x1, line.y1)
    const end = camera.worldToScreen(line.x2, line.y2)
    ctx.globalAlpha = active ? 0.9 : 0.35 + progress * 0.4
    ctx.strokeStyle = line.color ?? color
    ctx.lineWidth = line.width
    ctx.beginPath()
    ctx.moveTo(start.x, start.y)
    ctx.lineTo(end.x, end.y)
    ctx.stroke()
    if (active) {
      ctx.strokeStyle = '#FFFFFF'
      ctx.lineWidth = Math.max(2, line.width * 0.24)
      ctx.beginPath()
      ctx.moveTo(start.x, start.y)
      ctx.lineTo(end.x, end.y)
      ctx.stroke()
    }
  }
  for (const target of attack.subTargets ?? []) {
    const point = camera.worldToScreen(target.x, target.y)
    const pulse = 1 + Math.sin((active ? attack.activeTimer : progress * 7) * 5) * 0.08
    ctx.globalAlpha = active ? 0.68 : 0.28 + progress * 0.48
    ctx.strokeStyle = color
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(point.x, point.y, target.radius * pulse, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(point.x, point.y, target.radius * 0.5 * pulse, 0, Math.PI * 2)
    ctx.stroke()
  }
  if (attack.namelessPattern === 'starburst_ring' && attack.subTargets?.length) {
    const anchor = camera.worldToScreen(attack.endX ?? attack.x, attack.endY ?? attack.y)
    ctx.globalAlpha = active ? 0.26 : 0.18 + progress * 0.24
    ctx.strokeStyle = '#FCA5A5'
    ctx.lineWidth = 1.5
    ctx.setLineDash([5, 7])
    for (const target of attack.subTargets) {
      const point = camera.worldToScreen(target.x, target.y)
      ctx.beginPath()
      ctx.moveTo(anchor.x, anchor.y)
      ctx.lineTo(point.x, point.y)
      ctx.stroke()
    }
    ctx.setLineDash([])
  }
  if (
    (attack.namelessPattern === 'arm_portal_frenzy' ||
      (attack.namelessPattern === 'camellia_bursts' && attack.subTargets?.length)) &&
    attack.subTargets?.length
  ) {
    for (let portal = 0; portal < attack.subTargets.length; portal++) {
      const mark = camera.worldToScreen(attack.subTargets[portal].x, attack.subTargets[portal].y)
      const portalAngle = attack.activeTimer * (portal % 2 ? -0.8 : 0.8) + portal * 0.44
      ctx.save()
      ctx.translate(mark.x, mark.y)
      ctx.rotate(portalAngle)
      ctx.globalAlpha = active ? 0.64 : 0.2 + progress * 0.45
      ctx.strokeStyle = portal % 2 ? '#F43F5E' : '#C4B5FD'
      ctx.lineWidth = active ? 3 : 2
      ctx.beginPath()
      ctx.ellipse(0, 0, attack.subTargets[portal].radius * 1.3, attack.subTargets[portal].radius * 0.62, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(0, 0, attack.subTargets[portal].radius * 0.6, Math.PI * 0.1, Math.PI * 1.35)
      ctx.stroke()
      ctx.restore()
    }
  }
  if (attack.namelessPattern === 'dimensional_lily_stars' && attack.subTargets?.length) {
    const anchor = camera.worldToScreen(attack.endX ?? attack.x, attack.endY ?? attack.y)
    ctx.save()
    ctx.translate(anchor.x, anchor.y)
    ctx.rotate(-attack.activeTimer * 0.72)
    ctx.globalAlpha = active ? 0.55 : 0.2 + progress * 0.35
    ctx.strokeStyle = '#F472B6'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.ellipse(0, 0, 120 + Math.sin(attack.activeTimer * 4) * 8, 205, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }
  if (attack.namelessPattern === 'orion_sword') {
    const starGlow = ctx.createRadialGradient(center.x, center.y, 3, center.x, center.y, 66)
    starGlow.addColorStop(0, 'rgba(254,243,199,0.98)')
    starGlow.addColorStop(0.18, 'rgba(245,158,11,0.9)')
    starGlow.addColorStop(0.55, 'rgba(120,53,15,0.76)')
    starGlow.addColorStop(1, 'rgba(2,2,8,0)')
    ctx.globalAlpha = active ? 0.92 : 0.4 + progress * 0.45
    ctx.fillStyle = starGlow
    ctx.beginPath()
    ctx.arc(center.x, center.y, 66, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#FDE047'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.arc(center.x, center.y, 40 + Math.sin(attack.activeTimer * 8) * 3, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#FDE047'
    ctx.beginPath()
    ctx.arc(center.x, center.y, 9, 0, Math.PI * 2)
    ctx.fill()
    // Dark iron crust and glowing fissures surround the dying stellar core.
    ctx.strokeStyle = '#292524'
    ctx.lineWidth = 9
    for (let crust = 0; crust < 7; crust++) {
      const angle = crust * Math.PI * 2 / 7
      ctx.beginPath()
      ctx.arc(center.x, center.y, 31, angle + 0.06, angle + 0.65)
      ctx.stroke()
    }
    ctx.strokeStyle = '#FEF3C7'
    ctx.lineWidth = 1.5
    for (let crack = 0; crack < 7; crack++) {
      const angle = crack * Math.PI * 2 / 7 + 0.35
      ctx.beginPath()
      ctx.moveTo(center.x + Math.cos(angle) * 12, center.y + Math.sin(angle) * 12)
      ctx.lineTo(center.x + Math.cos(angle + 0.13) * 24, center.y + Math.sin(angle + 0.13) * 24)
      ctx.lineTo(center.x + Math.cos(angle) * 39, center.y + Math.sin(angle) * 39)
      ctx.stroke()
    }
  }
  if (attack.namelessPattern === 'chronos_hand') {
    const radius = active ? attack.radius : 38 + progress * 15
    const blast = active && attack.activeTimer >= 4.3
    const fade = blast ? Math.max(0, 1 - (attack.activeTimer - 4.3) / 2) : 0.7
    const glow = ctx.createRadialGradient(center.x, center.y, 0, center.x, center.y, radius)
    glow.addColorStop(0, 'rgba(255,255,255,0.95)')
    glow.addColorStop(0.22, 'rgba(165,243,252,0.8)')
    glow.addColorStop(0.72, 'rgba(103,232,249,0.3)')
    glow.addColorStop(1, 'rgba(186,230,253,0)')
    ctx.globalAlpha = fade
    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.arc(center.x, center.y, radius, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#E0F2FE'
    ctx.lineWidth = blast ? 7 : 2
    ctx.beginPath()
    ctx.arc(center.x, center.y, radius * 0.82, 0, Math.PI * 2)
    ctx.stroke()
  }
  if (
    attack.namelessPattern === 'judgement_cut' &&
    active &&
    attack.activeTimer >= 0.72 &&
    attack.subTargets?.length
  ) {
    ctx.globalAlpha = 0.8
    ctx.fillStyle = '#F8FAFC'
    for (const target of attack.subTargets) {
      const point = camera.worldToScreen(target.x, target.y)
      ctx.beginPath()
      ctx.arc(point.x, point.y, target.radius * 0.42, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  if (
    attack.namelessPattern === 'collapsing_star' ||
    attack.namelessPattern === 'moment_of_creation' ||
    attack.namelessPattern === 'nebula_gigabeam'
  ) {
    const isAnnihilation = attack.namelessPattern === 'nebula_gigabeam'
    const radius = isAnnihilation
      ? Math.max(24, attack.radius ?? 48)
      : attack.namelessPattern === 'collapsing_star' ? 46 : 24
    const glow = ctx.createRadialGradient(center.x, center.y, 2, center.x, center.y, radius * (isAnnihilation ? 2.8 : 2.6))
    glow.addColorStop(0, isAnnihilation ? 'rgba(0,0,0,0.98)' : 'rgba(255,255,255,0.95)')
    glow.addColorStop(0.25, isAnnihilation
      ? `rgba(139,92,246,${active ? 0.82 : progress * 0.72})`
      : `rgba(253,230,138,${active ? 0.9 : progress * 0.8})`)
    glow.addColorStop(1, 'rgba(167,139,250,0)')
    ctx.fillStyle = glow
    ctx.globalAlpha = 0.88
    ctx.beginPath()
    ctx.arc(center.x, center.y, radius * (isAnnihilation ? 2.8 : 2.6), 0, Math.PI * 2)
    ctx.fill()
    if (isAnnihilation) {
      ctx.save()
      ctx.translate(center.x, center.y)
      ctx.rotate(-attack.activeTimer * 0.44)
      for (let ring = 0; ring < 4; ring++) {
        ctx.globalAlpha = active ? 0.45 - ring * 0.07 : 0.22 + progress * 0.2
        ctx.strokeStyle = ring % 2 ? '#F8FAFC' : '#C4B5FD'
        ctx.lineWidth = ring === 0 ? 4 : 2
        ctx.beginPath()
        ctx.ellipse(0, 0, radius * (1.08 + ring * 0.11), radius * (0.34 + ring * 0.06), ring * 0.12, 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.restore()
      ctx.fillStyle = '#020208'
      ctx.beginPath()
      ctx.arc(center.x, center.y, radius * 0.76, 0, Math.PI * 2)
      ctx.fill()
    } else {
      ctx.fillStyle = '#FFFFFF'
      ctx.beginPath()
      ctx.arc(center.x, center.y, radius, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  if (!active) {
    const remaining = Math.max(0, attack.chargeDuration - attack.chargeTimer).toFixed(1)
    ctx.globalAlpha = 0.96
    ctx.fillStyle = 'rgba(2, 6, 23, 0.88)'
    ctx.fillRect(center.x - 190, center.y - 50, 380, 27)
    ctx.strokeStyle = color
    ctx.lineWidth = 1.5
    ctx.strokeRect(center.x - 190, center.y - 50, 380, 27)
    ctx.fillStyle = '#F8FAFC'
    ctx.font = 'bold 12px monospace'
    ctx.textAlign = 'center'
    ctx.fillText(`${attack.warningLabel ?? 'DIVINE ATTACK'}  ${remaining}s`, center.x, center.y - 32)
  }
  ctx.restore()
}

/** Draw one of the Avatar's torn wings as an independently transformable part. */
export function drawAvatarWing(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  size: number,
  side: -1 | 1,
  flash: boolean,
  extension = 1
): void {
  const r = size / 2
  const progress = Math.max(0, Math.min(1, extension))
  if (progress === 0) return
  ctx.save()
  ctx.translate(centerX, centerY)
  ctx.scale(side * progress, progress)
  const wing = ctx.createLinearGradient(r * 0.08, -r * 0.5, r * 2.15, r * 0.12)
  wing.addColorStop(0, flash ? '#FFFFFF' : '#FFF7F8')
  wing.addColorStop(0.46, flash ? '#FFFFFF' : '#F8FAFC')
  wing.addColorStop(0.76, side < 0 ? '#FCA5A5' : '#A5F3FC')
  wing.addColorStop(1, side < 0 ? '#7F1D1D' : '#0891B2')
  ctx.fillStyle = wing
  ctx.strokeStyle = side < 0 ? (flash ? '#FFFFFF' : '#E11D48') : (flash ? '#FFFFFF' : '#67E8F9')
  ctx.lineWidth = Math.max(2, r * 0.022)
  ctx.beginPath()
  ctx.moveTo(r * 0.08, -r * 0.52)
  ctx.bezierCurveTo(r * 0.55, -r * 1.02, r * 1.42, -r * 1.02, r * 2.06, -r * 0.74)
  ctx.lineTo(r * 1.72, -r * 0.48)
  ctx.lineTo(r * 2.15, -r * 0.25)
  ctx.lineTo(r * 1.62, -r * 0.12)
  ctx.lineTo(r * 1.92, r * 0.13)
  ctx.lineTo(r * 1.35, r * 0.16)
  ctx.lineTo(r * 1.56, r * 0.42)
  ctx.lineTo(r * 0.98, r * 0.28)
  ctx.lineTo(r * 0.64, r * 0.55)
  ctx.lineTo(r * 0.28, r * 0.17)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  for (let feather = 0; feather < 7; feather++) {
    const startX = r * (0.28 + feather * 0.18)
    const startY = -r * (0.44 - feather * 0.075)
    ctx.globalAlpha = 0.56
    ctx.strokeStyle = feather % 2
      ? (side < 0 ? '#BE123C' : '#0E7490')
      : '#64748B'
    ctx.lineWidth = Math.max(1.5, r * 0.014)
    ctx.beginPath()
    ctx.moveTo(startX, startY)
    ctx.quadraticCurveTo(startX + r * 0.34, startY + r * 0.24, startX + r * 0.62, startY + r * 0.42)
    ctx.stroke()
  }
  ctx.restore()
}

/** Draw one of the Avatar's long, clawed arms as an independent sprite part. */
export function drawAvatarArm(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  size: number,
  side: -1 | 1,
  flash: boolean,
  extension = 1
): void {
  const r = size / 2
  const progress = Math.max(0, Math.min(1, extension))
  if (progress === 0) return
  ctx.save()
  ctx.translate(centerX, centerY)
  ctx.scale(side * progress, progress)
  const armGradient = ctx.createLinearGradient(r * 0.42, -r * 0.12, r * 1.68, r * 1.58)
  armGradient.addColorStop(0, flash ? '#FFFFFF' : '#FFF7F8')
  armGradient.addColorStop(0.52, side < 0 ? '#F8FAFC' : '#CFFAFE')
  armGradient.addColorStop(0.83, side < 0 ? '#FDA4AF' : '#22D3EE')
  armGradient.addColorStop(1, side < 0 ? '#7F1D1D' : '#0E7490')
  ctx.fillStyle = armGradient
  ctx.strokeStyle = side < 0 ? '#F43F5E' : '#67E8F9'
  ctx.lineWidth = Math.max(2.5, r * 0.025)
  ctx.beginPath()
  ctx.moveTo(r * 0.44, -r * 0.25)
  ctx.quadraticCurveTo(r * 1.08, -r * 0.58, r * 1.63, -r * 0.44)
  ctx.quadraticCurveTo(r * 1.83, -r * 0.14, r * 1.71, r * 0.24)
  ctx.lineTo(r * 1.51, r * 0.9)
  ctx.lineTo(r * 1.46, r * 1.2)
  ctx.lineTo(r * 1.2, r * 1.6)
  ctx.lineTo(r * 1.25, r * 1.22)
  ctx.lineTo(r * 1.08, r * 1.55)
  ctx.lineTo(r * 1.09, r * 1.16)
  ctx.lineTo(r * 0.93, r * 1.46)
  ctx.lineTo(r * 0.98, r * 1.03)
  ctx.lineTo(r * 1.14, r * 0.78)
  ctx.lineTo(r * 1.31, r * 0.2)
  ctx.quadraticCurveTo(r * 1.4, -r * 0.12, r * 1.16, -r * 0.13)
  ctx.lineTo(r * 0.5, r * 0.04)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.strokeStyle = side < 0 ? '#9F1239' : '#0E7490'
  ctx.lineWidth = Math.max(2, r * 0.02)
  for (let mark = 0; mark < 4; mark++) {
    const y = r * (0.22 + mark * 0.22)
    ctx.beginPath()
    ctx.moveTo(r * (1.34 - mark * 0.055), y)
    ctx.quadraticCurveTo(r * 1.48, y + r * 0.1, r * (1.66 - mark * 0.055), y + r * 0.04)
    ctx.stroke()
  }
  ctx.restore()
}

/** Draw the Avatar's torso and colored fissure-ribbons separately from its limbs. */
export function drawAvatarTorso(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  size: number,
  flash: boolean
): void {
  const r = size / 2
  const crimson = flash ? '#FFFFFF' : '#E11D48'
  const cyan = flash ? '#FFFFFF' : '#67E8F9'
  ctx.save()
  ctx.translate(centerX, centerY)
  const body = ctx.createLinearGradient(0, -r * 0.78, 0, r * 1.35)
  body.addColorStop(0, '#170812')
  body.addColorStop(0.35, '#05040B')
  body.addColorStop(0.78, '#100813')
  body.addColorStop(1, '#020207')
  ctx.fillStyle = body
  ctx.strokeStyle = flash ? '#FFFFFF' : '#4C1D3D'
  ctx.lineWidth = Math.max(2, r * 0.025)
  ctx.beginPath()
  ctx.moveTo(0, -r * 0.76)
  ctx.quadraticCurveTo(r * 0.58, -r * 0.68, r * 0.62, -r * 0.28)
  ctx.lineTo(r * 0.45, r * 0.36)
  ctx.lineTo(r * 0.3, r * 1.22)
  ctx.lineTo(0, r * 1.42)
  ctx.lineTo(-r * 0.3, r * 1.22)
  ctx.lineTo(-r * 0.45, r * 0.36)
  ctx.lineTo(-r * 0.62, -r * 0.28)
  ctx.quadraticCurveTo(-r * 0.58, -r * 0.68, 0, -r * 0.76)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  for (const side of [-1, 1] as const) {
    ctx.strokeStyle = side < 0 ? crimson : cyan
    ctx.globalAlpha = 0.86
    ctx.lineWidth = Math.max(3, r * 0.038)
    ctx.beginPath()
    ctx.moveTo(side * r * 0.54, -r * 0.48)
    ctx.bezierCurveTo(side * r * 0.88, -r * 0.12, side * r * 0.48, r * 0.04, side * r * 0.7, r * 0.45)
    ctx.bezierCurveTo(side * r * 0.42, r * 0.76, side * r * 0.5, r * 0.96, side * r * 0.2, r * 1.14)
    ctx.stroke()
  }
  ctx.restore()
}

/** Draw the Avatar's crown and mask as a movable head/face component. */
export function drawAvatarHead(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  size: number,
  time: number,
  flash: boolean,
  faceProgress = 1
): void {
  const r = size / 2
  const pulse = 0.5 + Math.sin(time * 3.4) * 0.5
  const faceAlpha = Math.max(0, Math.min(1, faceProgress))
  ctx.save()
  ctx.translate(centerX, centerY)
  ctx.save()
  ctx.translate(0, -r * 0.52)
  for (let spike = 0; spike < 18; spike++) {
    const angle = -1.4 + spike * 2.8 / 17
    const inner = r * (0.12 + (spike % 3) * 0.04)
    const outer = r * (0.66 + (spike % 4) * 0.12)
    ctx.save()
    ctx.rotate(angle)
    ctx.fillStyle = spike % 4 === 0 ? '#5B0B25' : (flash ? '#FFFFFF' : '#E11D48')
    ctx.strokeStyle = flash ? '#FFFFFF' : '#7F1D1D'
    ctx.lineWidth = Math.max(1.5, r * 0.016)
    ctx.beginPath()
    ctx.moveTo(-inner * 0.18, 0)
    ctx.quadraticCurveTo(-inner * 0.36, -outer * 0.46, 0, -outer)
    ctx.quadraticCurveTo(inner * 0.44, -outer * 0.43, inner * 0.18, 0)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }
  ctx.shadowColor = '#F43F5E'
  ctx.shadowBlur = 20 + pulse * 18
  ctx.fillStyle = flash ? '#FFFFFF' : '#FF1744'
  ctx.beginPath()
  ctx.ellipse(0, -r * 0.05, r * (0.27 + pulse * 0.025), r * 0.15, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  if (faceAlpha > 0) {
    ctx.save()
    ctx.globalAlpha *= faceAlpha
    ctx.translate(0, r * 0.22)
    ctx.scale(0.82, 1.12)
    ctx.fillStyle = flash ? '#FFFFFF' : '#CFFAFE'
    ctx.strokeStyle = flash ? '#111827' : '#67E8F9'
    ctx.lineWidth = Math.max(2.5, r * 0.03)
    ctx.beginPath()
    ctx.moveTo(0, -r * 0.42)
    ctx.bezierCurveTo(r * 0.42, -r * 0.4, r * 0.46, -r * 0.03, r * 0.32, r * 0.24)
    ctx.bezierCurveTo(r * 0.18, r * 0.48, -r * 0.18, r * 0.48, -r * 0.32, r * 0.24)
    ctx.bezierCurveTo(-r * 0.46, -r * 0.03, -r * 0.42, -r * 0.4, 0, -r * 0.42)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#02030A'
    ctx.beginPath()
    ctx.ellipse(0, -r * 0.22, r * 0.28, r * 0.13, 0, Math.PI, Math.PI * 2)
    ctx.fill()
    for (const side of [-1, 1] as const) {
      ctx.beginPath()
      ctx.ellipse(side * r * 0.16, r * 0.015, r * 0.093, r * 0.075, side * 0.25, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.beginPath()
    ctx.moveTo(-r * 0.06, r * 0.19)
    ctx.lineTo(r * 0.06, r * 0.19)
    ctx.lineTo(0, r * 0.29)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#02030A'
    ctx.beginPath()
    ctx.ellipse(0, r * 0.27, r * 0.14, r * 0.1, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#02030A'
    ctx.lineWidth = r * 0.028
    for (const side of [-1, 1] as const) {
      ctx.beginPath()
      ctx.moveTo(side * r * 0.1, -r * 0.4)
      ctx.lineTo(side * r * 0.06, -r * 0.31)
      ctx.lineTo(side * r * 0.15, -r * 0.17)
      ctx.stroke()
    }
    ctx.restore()
  }

  ctx.fillStyle = flash ? '#FFFFFF' : '#22D3EE'
  ctx.shadowColor = '#67E8F9'
  ctx.shadowBlur = 10 + pulse * 12
  ctx.beginPath()
  ctx.arc(0, r * 0.55, r * 0.08, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

/** Draw one dangling tendril as an independently extendable lower limb. */
export function drawAvatarLowerLimb(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  size: number,
  limb: number,
  flash: boolean,
  extension = 1
): void {
  const r = size / 2
  const progress = Math.max(0, Math.min(1, extension))
  if (progress === 0) return
  const side = limb % 2 === 0 ? -1 : 1
  const offset = (Math.floor(limb / 2) - 1) * r * 0.22
  const startY = r * 0.58
  const drop = r * (1.14 + (limb % 3) * 0.15)
  const currentDrop = startY + (drop - startY) * progress
  ctx.save()
  ctx.translate(centerX, centerY)
  ctx.strokeStyle = limb % 2 ? (flash ? '#FFFFFF' : '#0E7490') : (flash ? '#FFFFFF' : '#7F1D1D')
  ctx.lineWidth = Math.max(2, r * 0.035)
  ctx.beginPath()
  ctx.moveTo(offset * 0.4, startY)
  ctx.quadraticCurveTo(offset + side * r * 0.26, startY + (r * 0.85 - startY) * progress,
    offset + side * r * 0.18, currentDrop)
  ctx.stroke()
  ctx.strokeStyle = limb % 2 ? '#22D3EE' : '#F43F5E'
  ctx.lineWidth = Math.max(3, r * 0.055)
  ctx.beginPath()
  ctx.moveTo(offset + side * r * 0.18, startY + (r * 0.88 - startY) * progress)
  ctx.lineTo(offset + side * r * 0.18, startY + (r * 1.02 - startY) * progress)
  ctx.stroke()
  ctx.restore()
}

export function drawAvatarOfEmptiness(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  size: number,
  time: number,
  phase: number,
  flash: boolean,
  vulnerable = false
): void {
  const r = size / 2
  const pulse = 0.5 + Math.sin(time * 3.4) * 0.5
  const trueForm = phase > 1
  const bob = Math.sin(time * 1.8) * r * 0.018
  const crimson = flash ? '#FFFFFF' : '#E11D48'
  const violet = flash ? '#FFFFFF' : '#A855F7'
  const cyan = flash ? '#FFFFFF' : '#67E8F9'
  ctx.save()
  ctx.translate(centerX, centerY + bob)

  // The video shows the Avatar emerging from a huge red-black wound in space.
  const aura = ctx.createRadialGradient(0, -r * 0.08, r * 0.12, 0, -r * 0.08, r * 2.25)
  aura.addColorStop(0, flash ? 'rgba(255,255,255,0.78)' : 'rgba(196,0,38,0.82)')
  aura.addColorStop(0.3, 'rgba(112,0,31,0.48)')
  aura.addColorStop(0.72, 'rgba(30,4,27,0.2)')
  aura.addColorStop(1, 'rgba(2,2,8,0)')
  ctx.fillStyle = aura
  ctx.beginPath()
  ctx.ellipse(0, -r * 0.08, r * 2.22, r * 1.72, 0, 0, Math.PI * 2)
  ctx.fill()

  // Torn red event horizon, with a black opening behind the body.
  ctx.save()
  for (let ring = 0; ring < 5; ring++) {
    ctx.globalAlpha = (trueForm ? 0.56 : 0.4) - ring * 0.055
    ctx.strokeStyle = ring % 2 ? crimson : (flash ? '#FFFFFF' : '#4C0519')
    ctx.lineWidth = Math.max(2, r * (0.018 + (ring % 2) * 0.008))
    ctx.beginPath()
    ctx.ellipse(0, -r * 0.08, r * (1.05 + ring * 0.24), r * (1.26 + ring * 0.15),
      ring * 0.025, 0, Math.PI * (1.82 + ring * 0.035))
    ctx.stroke()
  }
  ctx.restore()
  ctx.fillStyle = 'rgba(1,1,7,0.68)'
  ctx.beginPath()
  ctx.ellipse(0, -r * 0.08, r * 0.7, r * 1.18, 0, 0, Math.PI * 2)
  ctx.fill()

  if (phase === 1) {
    // Phase one remains a distant, ragged silhouette before the full reveal.
    ctx.save()
    ctx.fillStyle = '#020207'
    ctx.strokeStyle = flash ? '#FFFFFF' : '#64112F'
    ctx.lineWidth = Math.max(3, r * 0.06)
    ctx.beginPath()
    ctx.moveTo(0, -r * 0.9)
    ctx.bezierCurveTo(r * 0.42, -r * 0.5, r * 0.28, r * 0.25, r * 0.11, r * 1.28)
    ctx.lineTo(-r * 0.2, r * 0.92)
    ctx.bezierCurveTo(-r * 0.4, r * 0.22, -r * 0.32, -r * 0.48, 0, -r * 0.9)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.restore()

    // Long purple-black tendrils and red fissures make the first form read as
    // the narrow, spiked entity visible before its wings open in the footage.
    for (let tendril = 0; tendril < 14; tendril++) {
      const angle = tendril * Math.PI * 2 / 14
      const reach = r * (1.02 + (tendril % 4) * 0.19)
      ctx.save()
      ctx.rotate(angle)
      ctx.strokeStyle = tendril % 3 === 0 ? crimson : (tendril % 2 ? '#35104D' : '#7E22CE')
      ctx.globalAlpha = 0.62 + pulse * 0.3
      ctx.lineWidth = Math.max(2, r * (tendril % 3 === 0 ? 0.035 : 0.022))
      ctx.beginPath()
      ctx.moveTo(0, -r * 0.38)
      ctx.bezierCurveTo(r * 0.42, -r * 0.62, -r * 0.16, -reach * 0.74, r * 0.08, -reach)
      ctx.stroke()
      ctx.restore()
    }

    ctx.shadowColor = crimson
    ctx.shadowBlur = 12 + pulse * 18
    ctx.fillStyle = flash ? '#FFFFFF' : '#FF1744'
    ctx.beginPath()
    ctx.ellipse(0, -r * 0.18, r * 0.15, r * 0.055, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.shadowBlur = 0
    for (let mote = 0; mote < 18; mote++) {
      const angle = mote * Math.PI * 2 / 18
      const radius = r * 1.38
      ctx.globalAlpha = 0.28 + pulse * 0.45
      ctx.fillStyle = mote % 3 ? '#C084FC' : '#FB7185'
      ctx.beginPath()
      ctx.arc(Math.cos(angle) * radius, Math.sin(angle) * radius * 0.7, r * 0.022, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
    return
  }

  // True form is composed from independently movable sprite parts.
  for (const side of [-1, 1] as const) drawAvatarWing(ctx, 0, 0, size, side, flash)
  for (const side of [-1, 1] as const) drawAvatarArm(ctx, 0, 0, size, side, flash)
  drawAvatarTorso(ctx, 0, 0, size, flash)
  drawAvatarHead(ctx, 0, 0, size, time, flash)

  if (vulnerable) {
    ctx.strokeStyle = '#F8FAFC'
    ctx.lineWidth = Math.max(3, r * 0.04)
    ctx.setLineDash([r * 0.08, r * 0.06])
    ctx.beginPath()
    ctx.ellipse(0, r * 0.12, r * 0.78, r * 1.1, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.setLineDash([])
  }

  for (let limb = 0; limb < 6; limb++) drawAvatarLowerLimb(ctx, 0, 0, size, limb, flash)

  // Fixed fragments shimmer without rotating the silhouette or the rift.
  ctx.save()
  for (let shard = 0; shard < 14; shard++) {
    const angle = shard * Math.PI * 2 / 14
    const radius = r * 1.78
    ctx.fillStyle = shard % 3 === 0 ? '#67E8F9' : shard % 2 ? '#FCA5A5' : '#C084FC'
    ctx.globalAlpha = 0.48 + pulse * 0.35
    ctx.beginPath()
    ctx.moveTo(Math.cos(angle) * radius, Math.sin(angle) * radius * 0.62)
    ctx.lineTo(Math.cos(angle + 0.045) * radius * 1.08, Math.sin(angle + 0.045) * radius * 0.68)
    ctx.lineTo(Math.cos(angle + 0.09) * radius * 0.82, Math.sin(angle + 0.09) * radius * 0.54)
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()
  ctx.restore()
}

export function drawNamelessDeity(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  size: number,
  time: number,
  phase: number,
  flash: boolean
): void {
  const r = size / 2
  const pulse = 0.5 + Math.sin(time * 4) * 0.5
  ctx.save()
  ctx.translate(centerX, centerY + Math.sin(time * 1.8) * 5)
  ctx.save()
  ctx.rotate(-time * 0.27)
  for (let ring = 0; ring < 3; ring++) {
    ctx.strokeStyle = ring === 1 ? 'rgba(103,232,249,0.75)' : 'rgba(216,180,254,0.72)'
    ctx.lineWidth = ring === 1 ? 2 : 3
    ctx.beginPath()
    ctx.ellipse(0, 0, r * (1.12 + ring * 0.18), r * (0.78 + ring * 0.1), ring * 0.16, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()

  for (let wing = 0; wing < 6; wing++) {
    ctx.save()
    ctx.rotate(wing * Math.PI / 3 + Math.sin(time * 1.3) * 0.05)
    ctx.globalAlpha = 0.72
    ctx.fillStyle = flash ? '#FFFFFF' : wing % 2 ? '#C4B5FD' : '#E0F2FE'
    ctx.strokeStyle = '#FDE68A'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(-r * 0.14, -r * 0.34)
    ctx.quadraticCurveTo(-r * 0.82, -r * 0.96, -r * 1.2, -r * 0.17)
    ctx.quadraticCurveTo(-r * 0.72, r * 0.1, -r * 0.15, r * 0.24)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    for (let feather = 0; feather < 4; feather++) {
      ctx.globalAlpha = 0.48
      ctx.beginPath()
      ctx.moveTo(-r * 0.2, -r * 0.16 + feather * r * 0.09)
      ctx.quadraticCurveTo(-r * 0.68, -r * 0.43 + feather * r * 0.12, -r * 0.98, r * (0.02 + feather * 0.04))
      ctx.stroke()
    }
    ctx.restore()
  }

  for (let arm = 0; arm < 6; arm++) {
    const angle = arm * Math.PI / 3 + Math.PI / 6
    const reach = r * (0.94 + (arm % 2) * 0.16)
    ctx.save()
    ctx.rotate(angle + Math.sin(time * 1.1 + arm) * 0.04)
    ctx.strokeStyle = arm % 2 ? '#E9D5FF' : '#FDE68A'
    ctx.lineWidth = r * 0.075
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(0, r * 0.12)
    ctx.lineTo(0, reach * 0.58)
    ctx.lineTo(r * 0.07, reach)
    ctx.stroke()
    ctx.fillStyle = '#94A3B8'
    ctx.beginPath()
    ctx.arc(0, reach * 0.58, r * 0.07, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  ctx.fillStyle = flash ? '#FFFFFF' : phase === 3 ? '#3B0764' : '#312E81'
  ctx.strokeStyle = '#E9D5FF'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(0, -r * 0.66)
  ctx.quadraticCurveTo(r * 0.42, -r * 0.56, r * 0.38, -r * 0.08)
  ctx.lineTo(r * 0.64, r * 0.68)
  ctx.quadraticCurveTo(0, r * 0.93, -r * 0.64, r * 0.68)
  ctx.lineTo(-r * 0.38, -r * 0.08)
  ctx.quadraticCurveTo(-r * 0.42, -r * 0.56, 0, -r * 0.66)
  ctx.fill()
  ctx.stroke()

  ctx.save()
  ctx.rotate(time * 0.48)
  for (let petal = 0; petal < 8; petal++) {
    ctx.save()
    ctx.rotate(petal * Math.PI / 4)
    ctx.fillStyle = petal % 2 ? '#F0ABFC' : '#FDE68A'
    ctx.globalAlpha = 0.82
    ctx.beginPath()
    ctx.ellipse(0, -r * 0.14, r * 0.1, r * 0.26, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  ctx.restore()

  // Original stylized blank face and luminous core; no external sprite is copied.
  ctx.fillStyle = flash ? '#030712' : '#0F172A'
  ctx.fillRect(-r * 0.31, -r * 0.54, r * 0.62, r * 0.23)
  ctx.fillStyle = '#FFFFFF'
  for (let mark = 0; mark < 8; mark++) {
    if (Math.sin(time * 11 + mark * 3) > 0.05) {
      ctx.fillRect(-r * 0.26 + mark * r * 0.066, -r * 0.5 + Math.sin(time * 8 + mark) * r * 0.025, r * 0.026, r * 0.035)
    }
  }
  ctx.fillStyle = '#FFFFFF'
  ctx.shadowColor = '#E9D5FF'
  ctx.shadowBlur = 24 + pulse * 13
  ctx.beginPath()
  ctx.arc(0, r * 0.11, r * (0.18 + pulse * 0.025), 0, Math.PI * 2)
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.fillStyle = '#A78BFA'
  ctx.beginPath()
  ctx.arc(0, r * 0.11, r * 0.1, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

export function drawAvatarOfEmptinessBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: number,
  time: number,
  dimension: 'cryonic' | 'visceral' | 'dark' = 'dark',
  paradiseProgress = 0,
  activePattern?: NamelessAttackPattern,
  attackProgress = 0,
  dimensionShiftTimer = 0
): void {
  ctx.save()
  const dimensionColor = dimension === 'cryonic'
    ? '#67E8F9'
    : dimension === 'visceral'
      ? '#F43F5E'
      : '#A78BFA'
  ctx.globalAlpha = phase <= 2 ? 0.56 : phase === 3 ? 0.34 : 0.42
  ctx.fillStyle = phase <= 2 ? '#12060D' : '#02030A'
  ctx.fillRect(0, 0, width, height)
  const atmosphereColor = phase <= 2 ? '#9F1239' : dimensionColor
  ctx.globalAlpha = phase <= 2 ? 0.28 : 0.2
  const wash = ctx.createRadialGradient(width / 2, height * 0.44, 8, width / 2, height * 0.44, Math.hypot(width, height) * 0.68)
  wash.addColorStop(0, `${atmosphereColor}66`)
  wash.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = wash
  ctx.fillRect(0, 0, width, height)

  // The opening arena stays in the red rift; later phase-three attacks
  // replace it with visibly different universes instead of a color-only tint.
  if (phase <= 2) {
    ctx.save()
    for (let band = 0; band < 4; band++) {
      const y = height * (0.16 + band * 0.19)
      ctx.globalAlpha = 0.08 + band * 0.018
      ctx.strokeStyle = band % 2 ? '#FB7185' : '#7F1D1D'
      ctx.lineWidth = 22 + band * 7
      ctx.beginPath()
      for (let x = -20; x <= width + 20; x += 24) {
        const offset = Math.sin(x * 0.014 + time * (0.7 + band * 0.14)) * (13 + band * 3)
        if (x === -20) ctx.moveTo(x, y + offset)
        else ctx.lineTo(x, y + offset)
      }
      ctx.stroke()
    }
    const portalX = width * 0.5
    const portalY = height * 0.29
    ctx.translate(portalX, portalY)
    for (let ring = 0; ring < 4; ring++) {
      ctx.globalAlpha = 0.28 - ring * 0.045
      ctx.strokeStyle = ring % 2 ? '#F472B6' : '#7F1D1D'
      ctx.lineWidth = 3 + ring
      ctx.beginPath()
      ctx.ellipse(0, 0, 72 + ring * 22 + Math.sin(time * 1.7 + ring) * 5, 124 + ring * 24, 0, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.restore()
  } else if (phase >= 3 && dimension === 'cryonic') {
    ctx.save()
    ctx.globalAlpha = 0.15
    ctx.strokeStyle = '#BAE6FD'
    ctx.lineWidth = 2
    for (let stripe = -height; stripe < width + height; stripe += 42) {
      const slide = (time * 72) % 42
      ctx.beginPath()
      ctx.moveTo(stripe + slide, 0)
      ctx.lineTo(stripe - height + slide, height)
      ctx.stroke()
    }
    ctx.restore()
  } else if (phase >= 3 && dimension === 'visceral') {
    for (let stream = 0; stream < 13; stream++) {
      const x = ((stream * 167 + 29) % 997) / 997 * width
      const sway = Math.sin(time * 1.4 + stream) * 18
      const fall = (time * (58 + stream % 5 * 17) + stream * 71) % Math.max(1, height)
      ctx.globalAlpha = 0.13 + (stream % 3) * 0.035
      ctx.fillStyle = stream % 2 ? '#7F1D1D' : '#E11D48'
      ctx.fillRect(x + sway, fall - height * 0.4, 5 + stream % 4, height * 0.5)
    }
  } else if (phase >= 3 && dimension === 'dark') {
    ctx.save()
    ctx.translate(width / 2, height / 2)
    for (let ring = 0; ring < 7; ring++) {
      ctx.globalAlpha = 0.08 + ring * 0.012
      ctx.strokeStyle = ring % 2 ? '#F43F5E' : '#4C0519'
      ctx.lineWidth = 7
      ctx.beginPath()
      ctx.ellipse(0, 0, width * (0.16 + ring * 0.055), height * (0.12 + ring * 0.055), ring * 0.13, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.restore()
  }
  if (dimensionShiftTimer > 0) {
    const transition = Math.min(1, dimensionShiftTimer / 1.15)
    ctx.globalAlpha = transition * 0.58
    ctx.fillStyle = '#020208'
    ctx.fillRect(0, 0, width, height)
    ctx.save()
    ctx.translate(width / 2, height / 2)
    for (let ring = 0; ring < 5; ring++) {
      ctx.globalAlpha = transition * (0.48 - ring * 0.07)
      ctx.strokeStyle = ring % 2 ? '#F8FAFC' : dimensionColor
      ctx.lineWidth = 2 + ring % 2
      ctx.beginPath()
      ctx.ellipse(0, 0, width * (0.12 + ring * 0.09), height * (0.16 + ring * 0.1), ring * 0.16, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.restore()
  }

  for (let star = 0; star < 56; star++) {
    const x = ((star * 173 + 47) % 997) / 997 * width
    const y = ((star * 307 + 121) % 991) / 991 * height
    const size = 0.7 + ((star * 13) % 4) * 0.45
    const shimmer = 0.25 + (Math.sin(time * (1.2 + (star % 4)) + star) + 1) * 0.25
    ctx.globalAlpha = shimmer * (phase === 4 ? 0.72 : 0.48)
    ctx.fillStyle = star % 4 === 0 ? atmosphereColor : '#F8FAFC'
    ctx.beginPath()
    ctx.arc(x, y, size, 0, Math.PI * 2)
    ctx.fill()
  }

  if (activePattern === 'nebula_gigabeam') {
    const pulse = 0.5 + Math.sin(time * 1.8) * 0.5
    const expansion = Math.max(0, Math.min(1, (attackProgress - 0.95) / 3.2))
    const radius = Math.min(width, height) * (0.025 + expansion * 0.31 + pulse * 0.006)
    const centerX = width / 2
    const centerY = height / 2
    ctx.globalAlpha = 0.92
    const halo = ctx.createRadialGradient(centerX, centerY, radius * 0.75, centerX, centerY, radius * 2.1)
    halo.addColorStop(0, 'rgba(0,0,0,0.96)')
    halo.addColorStop(0.55, 'rgba(2,2,12,0.85)')
    halo.addColorStop(0.78, 'rgba(167,139,250,0.24)')
    halo.addColorStop(1, 'rgba(2,2,8,0)')
    ctx.fillStyle = halo
    ctx.beginPath()
    ctx.arc(centerX, centerY, radius * 2.1, 0, Math.PI * 2)
    ctx.fill()
    ctx.save()
    ctx.translate(centerX, centerY)
    ctx.rotate(-time * 0.32)
    for (let ring = 0; ring < 4; ring++) {
      ctx.globalAlpha = 0.5 - ring * 0.08
      ctx.strokeStyle = ring % 2 ? '#F8FAFC' : '#A78BFA'
      ctx.lineWidth = ring === 0 ? 4 : 1.5
      ctx.beginPath()
      ctx.ellipse(0, 0, radius * (1.12 + ring * 0.13), radius * (0.34 + ring * 0.07), ring * 0.1, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.restore()
  }
  if (activePattern === 'dimensional_lily_stars') {
    ctx.globalAlpha = 0.2
    ctx.fillStyle = '#7F1D1D'
    ctx.fillRect(0, 0, width, height)
    ctx.save()
    ctx.translate(width / 2, height / 2)
    ctx.rotate(-time * 0.42)
    for (let ring = 0; ring < 8; ring++) {
      ctx.globalAlpha = 0.18 - ring * 0.012
      ctx.strokeStyle = ring % 2 ? '#F43F5E' : '#F472B6'
      ctx.lineWidth = 3 + ring % 3
      ctx.beginPath()
      ctx.ellipse(0, 0, width * (0.12 + ring * 0.07), height * (0.1 + ring * 0.065), ring * 0.11, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.restore()
  }
  if (activePattern === 'reality_shatter') {
    ctx.globalAlpha = 0.21
    ctx.fillStyle = '#DC2626'
    ctx.fillRect(0, 0, width / 2, height)
    ctx.fillStyle = '#2563EB'
    ctx.fillRect(width / 2, 0, width / 2, height)
    ctx.globalAlpha = 0.86
    const tear = width / 2 + Math.sin(time * 13) * 5
    const splitGlow = ctx.createLinearGradient(tear - 28, 0, tear + 28, 0)
    splitGlow.addColorStop(0, 'rgba(251,113,133,0)')
    splitGlow.addColorStop(0.5, 'rgba(255,255,255,0.92)')
    splitGlow.addColorStop(1, 'rgba(96,165,250,0)')
    ctx.fillStyle = splitGlow
    ctx.fillRect(tear - 28, 0, 56, height)
  } else if (activePattern === 'arm_portal_frenzy') {
    ctx.globalAlpha = 0.45
    ctx.fillStyle = '#010108'
    ctx.fillRect(0, 0, width, height)
    for (let portal = 0; portal < 9; portal++) {
      const angle = portal * Math.PI * 2 / 9 + time * 0.12
      const x = width / 2 + Math.cos(angle) * width * 0.37
      const y = height / 2 + Math.sin(angle) * height * 0.34
      ctx.globalAlpha = 0.22 + Math.sin(time * 5 + portal) * 0.05
      ctx.strokeStyle = portal % 2 ? '#A78BFA' : '#F43F5E'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.ellipse(x, y, 19 + portal % 3 * 4, 35 + portal % 2 * 5, angle, 0, Math.PI * 2)
      ctx.stroke()
    }
  } else if (activePattern === 'light_slashes') {
    ctx.globalAlpha = 0.54
    ctx.fillStyle = '#B91C1C'
    ctx.fillRect(0, 0, width, height)
    ctx.globalAlpha = 0.76
    ctx.fillStyle = '#050308'
    ctx.beginPath()
    ctx.moveTo(width * 0.48, height * 0.12)
    ctx.lineTo(width * 0.57, height * 0.18)
    ctx.lineTo(width * 0.54, height * 0.49)
    ctx.lineTo(width * 0.63, height * 0.68)
    ctx.lineTo(width * 0.56, height * 0.72)
    ctx.lineTo(width * 0.49, height * 0.54)
    ctx.lineTo(width * 0.42, height * 0.75)
    ctx.lineTo(width * 0.36, height * 0.68)
    ctx.lineTo(width * 0.45, height * 0.42)
    ctx.closePath()
    ctx.fill()
  }
  if (paradiseProgress > 0) {
    const progress = Math.max(0, Math.min(1, paradiseProgress))
    ctx.globalAlpha = 0.76
    ctx.fillStyle = '#020207'
    ctx.fillRect(0, 0, width, height)
    const riseY = height * (1 - progress)
    ctx.beginPath()
    ctx.moveTo(0, height)
    ctx.lineTo(0, riseY)
    for (let x = 0; x <= width; x += 24) {
      const wave = Math.sin(x * 0.034 + time * 3.2) * 10 + Math.sin(x * 0.011 - time * 1.7) * 18
      ctx.lineTo(x, riseY + wave)
    }
    ctx.lineTo(width, height)
    ctx.closePath()
    const staticGradient = ctx.createLinearGradient(0, riseY, 0, height)
    staticGradient.addColorStop(0, '#F8FAFC')
    staticGradient.addColorStop(0.08, '#94A3B8')
    staticGradient.addColorStop(1, '#030308')
    ctx.fillStyle = staticGradient
    ctx.fill()
    for (let shard = 0; shard < 62; shard++) {
      const x = (shard * 167 + 41) % Math.max(1, width)
      const fallY = ((time * (90 + shard % 7 * 18) + shard * 83) % Math.max(1, height))
      const shardHeight = 5 + shard % 13
      ctx.globalAlpha = 0.22 + (shard % 4) * 0.1
      ctx.fillStyle = shard % 3 === 0 ? '#FFFFFF' : '#94A3B8'
      ctx.fillRect(x, fallY, 1 + shard % 3, shardHeight)
    }
    if (progress > 0.82) {
      ctx.globalAlpha = Math.min(1, (progress - 0.82) / 0.18)
      ctx.fillStyle = '#FFFFFF'
      ctx.fillRect(0, 0, width, height)
    }
  }
  ctx.restore()
}
