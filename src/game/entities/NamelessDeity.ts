import { GAME_ARENA_SIZE } from '../constants'
import type { Camera } from '../engine/Camera'
import type { BossTelegraphAttack, CosmicLaserWallLine, Enemy } from './Enemy'

export type NamelessAttackPattern =
  | 'starburst'
  | 'dimensional_slashes'
  | 'starburst_ring'
  | 'camellia_bursts'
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
    'converging_supernova', 'dreamcatcher', 'collapsing_star'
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

export const AVATAR_DIMENSION_ATTACKS: Record<'cryonic' | 'visceral' | 'dark', NamelessAttackPattern[]> = {
  cryonic: ['solar_sparks', 'chronos_hand'],
  visceral: ['starburst', 'camellia_bursts'],
  dark: ['reality_shatter', 'judgement_cut']
}

export const AVATAR_PHASE_FOUR_ATTACKS: Record<'cryonic' | 'visceral' | 'dark', NamelessAttackPattern[]> = {
  cryonic: ['solar_sparks', 'chronos_hand', 'nebula_gigabeam'],
  visceral: ['starburst', 'camellia_bursts', 'light_slashes'],
  dark: ['reality_shatter', 'judgement_cut', 'nebula_gigabeam']
}

const META: Record<NamelessAttackPattern, {
  label: string
  warning: string
  charge: number
  active: number
  color: string
}> = {
  starburst: { label: 'PLASMA BLAST', warning: 'PALE COMETS AND DARK GAS — FIND A LANE', charge: 1.05, active: 2.8, color: '#C4B5FD' },
  dimensional_slashes: { label: 'OTHERWORLDLY THORNS', warning: 'THORNS UNDERFOOT — MOVE BEFORE THEY RISE', charge: 1.35, active: 5.2, color: '#BC001C' },
  starburst_ring: { label: 'DISGUSTING STARS', warning: 'SUSPENDED STARS — DODGE WHEN THE STRINGS SNAP', charge: 1.15, active: 3.1, color: '#F43F5E' },
  camellia_bursts: { label: 'FLAILING FRENZY', warning: 'RIFT PORTALS OPENING — KEEP MOVING', charge: 1.1, active: 4.6, color: '#991B1B' },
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

  if (enemy.bossPhase === 3 && pattern === 'starburst' && enemy.namelessAttackIndex === 0) {
    attack.warningLabel = 'DIMENSIONAL LILY STARS — DODGE THE FOREGROUND BURST'
  } else if (enemy.bossPhase >= 3 && pattern === 'starburst' && enemy.avatarDimension === 'visceral') {
    attack.warningLabel = 'BLOODY FOUNTAIN — MOVE BETWEEN THE FALLING BLOBS'
  } else if (enemy.bossPhase >= 3 && pattern === 'camellia_bursts') {
    attack.warningLabel = 'UNCLOG — BLOOD ERUPTS FROM THE BACK-LILY'
  } else if (enemy.bossPhase >= 4 && pattern === 'light_slashes') {
    attack.warningLabel = 'ANTISHADOW ONSLAUGHT — FLEE THE BLOOD TORRENT'
  }

  switch (pattern) {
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
      attack.namelessWarningLines = [
        lineThrough(target.x, target.y - 130, 0, length * 0.92, 8, meta.color),
        lineThrough(target.x - 165, target.y, Math.PI / 2, length * 0.76, 8, meta.color),
        lineThrough(target.x, target.y + 130, 0, length * 0.92, 8, meta.color)
      ]
      break
    case 'dreamcatcher':
    case 'chronos_hand':
      attack.subTargets = ringTargets(pattern === 'chronos_hand' ? center : target, 12, 220, 16)
      attack.radius = 220
      break
    case 'judgement_cut':
      attack.namelessWarningLines = Array.from({ length: 15 }, (_, index) => {
        const x = bounds.left + Math.random() * bounds.width
        const y = bounds.top + Math.random() * bounds.height
        return lineThrough(x, y, Math.random() * Math.PI, length * (0.36 + Math.random() * 0.48), 5, meta.color)
      })
      break
    case 'reality_shatter':
      attack.subTargets = [
        { x: bounds.left + bounds.width * 0.14, y: target.y, radius: 64 },
        { x: bounds.left + bounds.width * 0.86, y: target.y, radius: 64 }
      ]
      attack.namelessWarningLines = [
        lineThrough(target.x, target.y, 0, 420, 22, meta.color)
      ]
      break
    case 'solar_sparks':
      attack.subTargets = ringTargets(target, 6, 205, 28)
      break
    case 'orion_sword':
    case 'nebula_gigabeam':
      attack.angle = Math.atan2(target.y - center.y, target.x - center.x)
      attack.gridLines = [lineThrough(center.x, center.y, attack.angle, length, pattern === 'orion_sword' ? 10 : 50, meta.color)]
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
      pulseEvery(0.3, (index) => {
        if (index === 0) ringFire(enemy, enemy.getCenter(), 16, 188, '#FB923C')
        if (index < 3) {
          const origin = enemy.getCenter()
          for (let bolt = 0; bolt < 12; bolt++) {
            fire(enemy, origin.x, origin.y, bolt * Math.PI * 2 / 12 + index * 0.11,
              142 + index * 18, '#67E8F9', 9, 0.28, {
                acceleration: 54,
                maxSpeed: 255,
                homingTurnRate: 0.2,
                homingRemaining: 2.2
              })
          }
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
    case 'starburst_ring':
      pulseEvery(0.42, (index) => {
        if (index >= 6) return
        const mark = attack.subTargets?.[index]
        if (!mark) return
        const aim = Math.atan2(target.y - mark.y, target.x - mark.x)
        for (let bolt = 0; bolt < 4; bolt++) {
          fire(enemy, mark.x, mark.y, aim + (bolt - 1.5) * 0.16, 215, '#60A5FA', 10, 0.3, {
            acceleration: 42,
            maxSpeed: 285,
            homingTurnRate: 0.24,
            homingRemaining: 2.4
          })
        }
      })
      break
    case 'camellia_bursts':
      pulseEvery(1.38, (index) => {
        const verticalPass = index % 3 === 1
        const x = verticalPass ? target.x - 155 : target.x
        const y = verticalPass ? target.y : target.y + (index % 3 === 2 ? 135 : -135)
        const line = lineThrough(x, y, verticalPass ? Math.PI / 2 : 0, attack.length ?? 1500, 16, '#F0ABFC')
        attack.gridLines = [line]
        slashFan(enemy, line, 5, 215, '#E879F9')
        ringFire(enemy, { x, y }, 8, 175, '#F9A8D4', index * 0.19, 10)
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
      attack.x = target.x
      attack.y = target.y
      const count = attack.activeTimer < 1.4 ? 8 : 12
      const lastCount = attack.pulseCount ?? 0
      pulseEvery(0.31, (index) => {
        const angle = index * 0.63 + attack.activeTimer * 0.5
        const radius = 250 + Math.sin(index * 0.75) * 55
        const x = target.x + Math.cos(angle) * radius
        const y = target.y + Math.sin(angle) * radius * 0.7
        fire(enemy, x, y, Math.atan2(target.y - y, target.x - x) + (index % 2 ? 0.45 : -0.45),
          180 + (index % 4) * 16, '#E2E8F0', 10)
      })
      if (lastCount === 0) {
        attack.subTargets = ringTargets(target, count, 248, 14)
      }
      break
    }
    case 'judgement_cut': {
      const firing = attack.activeTimer >= 0.92 && attack.activeTimer < 1.24
      attack.gridLines = firing
        ? (attack.namelessWarningLines ?? []).map((line) => ({ ...line, width: 12 }))
        : []
      if (firing && (attack.pulseCount ?? 0) === 0) {
        attack.pulseCount = 1
        for (const line of attack.namelessWarningLines ?? []) {
          slashFan(enemy, line, 2, 195, '#F8FAFC')
        }
      }
      break
    }
    case 'reality_shatter':
      pulseEvery(0.78, (index) => {
        if (index < 4) {
          const side = index % 2 ? 1 : -1
          const fistX = target.x + side * 215
          attack.gridLines = [lineThrough(target.x, target.y, 0, 420, 24, '#FB7185')]
          fire(enemy, fistX, target.y, side < 0 ? 0 : Math.PI, 470, '#FB7185', 22, 0.5)
          fire(enemy, fistX, target.y - 42, side < 0 ? -0.08 : Math.PI + 0.08, 425, '#FDA4AF', 14, 0.3)
        } else if (index === 4) {
          attack.gridLines = [lineThrough(target.x, target.y, 0, 520, 38, '#FFFFFF')]
          ringFire(enemy, target, 10, 205, '#F43F5E', index * 0.17, 12)
        } else {
          ringFire(enemy, target, 12, 220 + (index - 5) * 22, '#F43F5E', index * 0.17, 11)
        }
      })
      break
    case 'solar_sparks':
      if (attack.namelessStep === -1) {
        attack.namelessStep = 0
        attack.namelessStageTimer = 0
        attack.subTargets = ringTargets(target, 6, 190, 27)
        attack.endX = target.x
        attack.endY = target.y
      } else {
        attack.namelessStageTimer = (attack.namelessStageTimer ?? 0) + dt
        if (attack.namelessStep === 0 && (attack.namelessStageTimer ?? 0) >= 0.5) {
          const marks = attack.subTargets ?? []
          for (const mark of marks) {
            const aim = Math.atan2((attack.endY ?? target.y) - mark.y, (attack.endX ?? target.x) - mark.x)
            for (let bolt = 0; bolt < 4; bolt++) {
              fire(enemy, mark.x, mark.y, aim + (bolt - 1.5) * 0.34, 135 + bolt * 12, '#2DD4BF', 11, 0.32, {
                acceleration: 64,
                maxSpeed: 285,
                homingTurnRate: 0.25,
                homingRemaining: 1.6
              })
            }
          }
          attack.namelessStep = 1
          attack.namelessStageTimer = 0
          attack.endX = target.x
          attack.endY = target.y
        } else if (attack.namelessStep === 1 && (attack.namelessStageTimer ?? 0) >= 0.72) {
          attack.subTargets = ringTargets(target, 10, 205, 27)
          attack.namelessStep = 2
          attack.namelessStageTimer = 0
          attack.endX = target.x
          attack.endY = target.y
        } else if (attack.namelessStep === 2 && (attack.namelessStageTimer ?? 0) >= 0.5) {
          const marks = attack.subTargets ?? []
          for (const mark of marks) {
            const aim = Math.atan2((attack.endY ?? target.y) - mark.y, (attack.endX ?? target.x) - mark.x)
            for (let bolt = 0; bolt < 4; bolt++) {
              fire(enemy, mark.x, mark.y, aim + (bolt - 1.5) * 0.34, 150 + bolt * 12, '#2DD4BF', 11, 0.32, {
                acceleration: 70,
                maxSpeed: 305,
                homingTurnRate: 0.26,
                homingRemaining: 1.6
              })
            }
          }
          attack.namelessStep = 3
          attack.namelessStageTimer = 0
        }
      }
      break
    case 'orion_sword': {
      const strikeDurations = [1.35, 1.25, 1.15, 1.05, 0.95, 0.85, 0.75]
      let strike = 0
      let strikeStart = 0
      while (strike < strikeDurations.length - 1 && attack.activeTimer >= strikeStart + strikeDurations[strike]) {
        strikeStart += strikeDurations[strike]
        strike++
      }
      if (strike !== attack.namelessStep) {
        attack.namelessStep = strike
        attack.namelessHitStep = -1
        const angle = strike * 2.399 + attack.activeTimer * 0.06
        const start = {
          x: Math.max(bounds.left + 100, Math.min(bounds.left + bounds.width - 100, target.x + Math.cos(angle) * 340)),
          y: Math.max(bounds.top + 100, Math.min(bounds.top + bounds.height - 100, target.y + Math.sin(angle) * 260))
        }
        const aim = Math.atan2(target.y - start.y, target.x - start.x)
        enemy.x = start.x - enemy.width / 2
        enemy.y = start.y - enemy.height / 2
        enemy.direction = { x: Math.cos(aim), y: Math.sin(aim) }
        attack.angle = aim
        attack.gridLines = []
        attack.namelessWarningLines = [lineThrough(start.x, start.y, aim, 820, 14, '#FDE047')]
      }
      const strikeElapsed = attack.activeTimer - strikeStart
      if (strikeElapsed >= 0.42 && attack.namelessHitStep !== strike) {
        attack.namelessHitStep = strike
        const start = enemy.getCenter()
        const aim = attack.angle ?? Math.atan2(target.y - start.y, target.x - start.x)
        const strikeLine = lineThrough(start.x, start.y, aim, 820, 22, '#FDE047')
        attack.gridLines = [strikeLine]
        attack.namelessWarningLines = []
        fire(enemy, start.x, start.y, aim, 680 + strike * 30, '#FDE047', 22, 0.52)
        slashFan(enemy, strikeLine, 2, 235, '#FEF08A')
      }
      break
    }
    case 'converging_supernova':
      pulseEvery(1.0, (index) => {
        const centerMark = { x: attack.endX ?? target.x, y: attack.endY ?? target.y }
        const ringCount = 14
        for (let point = 0; point < ringCount; point++) {
          const angle = point * Math.PI * 2 / ringCount + index * 0.15
          const radiusX = 380 + index * 35
          const radiusY = 290 + index * 28
          const start = { x: centerMark.x + Math.cos(angle) * radiusX, y: centerMark.y + Math.sin(angle) * radiusY }
          fire(enemy, start.x, start.y, Math.atan2(centerMark.y - start.y, centerMark.x - start.x), 205, '#FB923C', 14)
        }
        aimedSpread(enemy, centerMark, target, 7, 220, '#60A5FA', Math.PI * 1.7)
      })
      break
    case 'light_slashes': {
      const step = Math.min(3, Math.floor(attack.activeTimer / 0.94))
      if (step !== attack.namelessStep) {
        attack.namelessStep = step
        const velocity = enemy.target?.velocity ?? { x: 0, y: 0 }
        const moveAngle = Math.hypot(velocity.x, velocity.y) > 8
          ? Math.atan2(velocity.y, velocity.x)
          : Math.atan2(target.y - center.y, target.x - center.x)
        const line = lineThrough(
          target.x + Math.cos(moveAngle) * 155,
          target.y + Math.sin(moveAngle) * 120,
          moveAngle + Math.PI / 2,
          610,
          16,
          '#F8FAFC'
        )
        attack.gridLines = [line]
        slashFan(enemy, line, 7, 260, '#E0E7FF')
      }
      break
    }
    case 'chronos_hand':
      attack.x = target.x
      attack.y = target.y
      if (attack.activeTimer < 3.15) {
        pulseEvery(0.22, (index) => {
          const angle = index * 0.39
          const origin = { x: attack.x, y: attack.y }
          const x = origin.x + Math.cos(angle) * attack.radius
          const y = origin.y + Math.sin(angle) * attack.radius
          fire(enemy, x, y, angle + Math.PI / 2, 185, '#FDE68A', 10, 0.29)
        })
      } else if (attack.activeTimer < 5.25) {
        pulseEvery(0.2, (index) => {
          const angle = -index * 0.43
          const x = attack.x + Math.cos(angle) * attack.radius
          const y = attack.y + Math.sin(angle) * attack.radius
          fire(enemy, x, y, angle + Math.PI, 215, '#FB7185', 11, 0.32)
        })
      } else {
        attack.gridLines = [
          lineThrough(attack.x, attack.y, Math.PI / 4, attack.length ?? 1300, 16, '#FDE68A'),
          lineThrough(attack.x, attack.y, -Math.PI / 4, attack.length ?? 1300, 16, '#FDE68A')
        ]
      }
      break
    case 'nebula_gigabeam': {
      const vortex = {
        x: bounds.left + bounds.width / 2,
        y: bounds.top + bounds.height / 2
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
  if (attack.namelessPattern === 'orion_sword') {
    ctx.globalAlpha = active ? 0.9 : 0.35 + progress * 0.5
    ctx.strokeStyle = '#FDE047'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(center.x, center.y, 34 + Math.sin(attack.activeTimer * 8) * 3, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#FEF3C7'
    ctx.beginPath()
    ctx.arc(center.x, center.y, 12, 0, Math.PI * 2)
    ctx.fill()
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
  const pulse = 0.5 + Math.sin(time * 3.2) * 0.5
  const primary = phase === 1 ? '#7F1D1D' : phase === 2 ? '#E11D48' : phase === 3 ? '#A855F7' : '#F8FAFC'
  ctx.save()
  ctx.translate(centerX, centerY + Math.sin(time * 1.5) * 4)

  // A torn, vertical rift frames the Avatar instead of a humanoid silhouette.
  const aura = ctx.createRadialGradient(0, 0, r * 0.12, 0, 0, r * 1.32)
  aura.addColorStop(0, flash ? 'rgba(255,255,255,0.7)' : `${primary}A0`)
  aura.addColorStop(0.48, 'rgba(127,29,29,0.3)')
  aura.addColorStop(1, 'rgba(2,2,8,0)')
  ctx.fillStyle = aura
  ctx.beginPath()
  ctx.ellipse(0, 0, r * 1.25, r * 1.38, 0, 0, Math.PI * 2)
  ctx.fill()

  if (phase === 1) {
    ctx.fillStyle = '#020207'
    ctx.strokeStyle = flash ? '#FFFFFF' : '#BC001C'
    ctx.lineWidth = Math.max(3, r * 0.07)
    ctx.beginPath()
    ctx.ellipse(0, 0, r * 0.47, r * 0.72, Math.sin(time) * 0.08, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.save()
    ctx.rotate(-time * 0.3)
    ctx.strokeStyle = '#E11D48'
    ctx.lineWidth = Math.max(2, r * 0.035)
    for (let ripple = 0; ripple < 3; ripple++) {
      ctx.globalAlpha = 0.75 - ripple * 0.2
      ctx.beginPath()
      ctx.ellipse(0, 0, r * (0.58 + ripple * 0.15), r * (0.86 + ripple * 0.19), ripple * 0.08, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.restore()
    for (let thorn = 0; thorn < 6; thorn++) {
      ctx.save()
      ctx.rotate(thorn * Math.PI / 3 + Math.sin(time * 2 + thorn) * 0.08)
      ctx.strokeStyle = thorn % 2 ? '#7F1D1D' : '#4C0519'
      ctx.lineWidth = Math.max(3, r * 0.065)
      ctx.beginPath()
      ctx.moveTo(0, r * 0.26)
      ctx.quadraticCurveTo(r * 0.46, r * 0.7, r * 0.1, r * 1.04)
      ctx.stroke()
      ctx.restore()
    }
    ctx.restore()
    return
  }

  ctx.save()
  ctx.rotate(Math.sin(time * 0.7) * 0.06)
  ctx.fillStyle = '#030308'
  ctx.strokeStyle = flash ? '#FFFFFF' : primary
  ctx.lineWidth = Math.max(2, r * 0.045)
  ctx.beginPath()
  ctx.moveTo(0, -r * 1.08)
  ctx.bezierCurveTo(r * 0.6, -r * 0.88, r * 0.42, -r * 0.44, r * 0.8, -r * 0.16)
  ctx.lineTo(r * 0.48, r * 0.2)
  ctx.lineTo(r * 0.72, r * 0.62)
  ctx.lineTo(r * 0.2, r * 0.52)
  ctx.lineTo(0, r * 1.08)
  ctx.lineTo(-r * 0.24, r * 0.52)
  ctx.lineTo(-r * 0.76, r * 0.66)
  ctx.lineTo(-r * 0.48, r * 0.18)
  ctx.lineTo(-r * 0.82, -r * 0.2)
  ctx.bezierCurveTo(-r * 0.34, -r * 0.45, -r * 0.62, -r * 0.88, 0, -r * 1.08)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.restore()

  // Long, jointed arms emerge from the rift and flex independently.
  for (let arm = 0; arm < 8; arm++) {
    const angle = arm * Math.PI / 4 + Math.sin(time * 1.8 + arm) * 0.12
    const reach = r * (0.88 + (arm % 3) * 0.16)
    ctx.save()
    ctx.rotate(angle)
    ctx.strokeStyle = flash ? '#FFFFFF' : arm % 2 ? '#991B1B' : '#312E81'
    ctx.lineWidth = Math.max(3, r * 0.065)
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(0, r * 0.18)
    ctx.quadraticCurveTo(r * 0.2, reach * 0.35, -r * 0.04, reach * 0.72)
    ctx.lineTo(r * 0.1, reach)
    ctx.stroke()
    ctx.fillStyle = '#0F0A12'
    ctx.beginPath()
    ctx.moveTo(r * 0.1, reach)
    ctx.lineTo(-r * 0.04, reach - r * 0.16)
    ctx.lineTo(r * 0.22, reach - r * 0.14)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }

  // Spider-lily crown petals bloom from behind the void-mask.
  ctx.save()
  ctx.translate(0, -r * 0.28)
  ctx.rotate(time * (phase >= 3 ? 0.38 : 0.18))
  for (let petal = 0; petal < 10; petal++) {
    ctx.save()
    ctx.rotate(petal * Math.PI * 2 / 10)
    ctx.strokeStyle = flash ? '#FFFFFF' : petal % 2 ? '#FCA5A5' : '#E11D48'
    ctx.fillStyle = petal % 2 ? 'rgba(127,29,29,0.84)' : 'rgba(225,29,72,0.78)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(0, -r * 0.08)
    ctx.quadraticCurveTo(r * 0.52, -r * 0.66, r * 0.08, -r * 0.94)
    ctx.quadraticCurveTo(-r * 0.12, -r * 0.46, 0, -r * 0.08)
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }
  ctx.restore()

  // The face is a starless mask with a narrow, shifting red fissure.
  ctx.fillStyle = '#010105'
  ctx.strokeStyle = flash ? '#FFFFFF' : '#E2E8F0'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.moveTo(-r * 0.32, -r * 0.48)
  ctx.lineTo(r * 0.32, -r * 0.48)
  ctx.lineTo(r * 0.4, -r * 0.06)
  ctx.lineTo(0, r * 0.34)
  ctx.lineTo(-r * 0.4, -r * 0.06)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.shadowColor = '#F43F5E'
  ctx.shadowBlur = 8 + pulse * 12
  ctx.fillStyle = '#FB7185'
  ctx.beginPath()
  ctx.ellipse(0, -r * 0.12, r * (0.13 + pulse * 0.025), r * 0.045, 0, 0, Math.PI * 2)
  ctx.fill()
  if (vulnerable) {
    ctx.shadowBlur = 0
    ctx.strokeStyle = '#DC2626'
    ctx.lineWidth = Math.max(2, r * 0.035)
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(side * r * 0.22, -r * 0.06)
      ctx.quadraticCurveTo(side * r * 0.2, r * 0.16, side * r * 0.26, r * 0.28)
      ctx.stroke()
      ctx.fillStyle = '#F87171'
      ctx.beginPath()
      ctx.arc(side * r * 0.26, r * 0.29, r * 0.045, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Orbiting debris and a distorted halo sell the pressure of the rift.
  ctx.shadowBlur = 0
  ctx.save()
  ctx.rotate(-time * 0.52)
  for (let shard = 0; shard < 7; shard++) {
    const angle = shard * Math.PI * 2 / 7
    const radius = r * (1.02 + Math.sin(time * 2 + shard) * 0.08)
    ctx.fillStyle = shard % 2 ? '#FCA5A5' : '#A78BFA'
    ctx.globalAlpha = 0.55 + pulse * 0.3
    ctx.beginPath()
    ctx.arc(Math.cos(angle) * radius, Math.sin(angle) * radius * 0.76, r * 0.035, 0, Math.PI * 2)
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
  paradiseProgress = 0
): void {
  if (phase < 2) return
  ctx.save()
  ctx.globalAlpha = phase === 2 ? 0.24 : phase === 3 ? 0.18 : 0.28
  ctx.fillStyle = phase === 2 ? '#18080D' : '#02030A'
  ctx.fillRect(0, 0, width, height)
  const dimensionColor = dimension === 'cryonic'
    ? '#67E8F9'
    : dimension === 'visceral'
      ? '#F43F5E'
      : '#A78BFA'
  ctx.globalAlpha = phase === 3 ? 0.1 : 0.18
  const wash = ctx.createRadialGradient(width / 2, height / 2, 8, width / 2, height / 2, Math.hypot(width, height) * 0.68)
  wash.addColorStop(0, `${dimensionColor}55`)
  wash.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = wash
  ctx.fillRect(0, 0, width, height)

  for (let star = 0; star < 56; star++) {
    const x = ((star * 173 + 47) % 997) / 997 * width
    const y = ((star * 307 + 121) % 991) / 991 * height
    const size = 0.7 + ((star * 13) % 4) * 0.45
    const shimmer = 0.25 + (Math.sin(time * (1.2 + (star % 4)) + star) + 1) * 0.25
    ctx.globalAlpha = shimmer * (phase === 4 ? 0.72 : 0.48)
    ctx.fillStyle = star % 4 === 0 ? dimensionColor : '#F8FAFC'
    ctx.beginPath()
    ctx.arc(x, y, size, 0, Math.PI * 2)
    ctx.fill()
  }

  if (phase === 4) {
    const pulse = 0.5 + Math.sin(time * 1.8) * 0.5
    const radius = Math.min(width, height) * (0.16 + pulse * 0.025)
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
