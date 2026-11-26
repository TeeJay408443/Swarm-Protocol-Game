import { GAME_ARENA_SIZE } from '../constants'
import type { Camera } from '../engine/Camera'
import type { BossTelegraphAttack, CosmicLaserWallLine, Enemy } from './Enemy'

export type NamelessAttackPattern =
  | 'starburst'
  | 'dimensional_slashes'
  | 'starburst_ring'
  | 'camellia_bursts'
  | 'collapsing_star'
  | 'judgement_cut'
  | 'reality_shatter'
  | 'solar_sparks'
  | 'orion_sword'
  | 'converging_supernova'
  | 'light_slashes'
  | 'chronos_hand'
  | 'nebula_gigabeam'
  | 'moment_of_creation'

export const NAMELESS_DEITY_ATTACK_CYCLES: Record<number, NamelessAttackPattern[]> = {
  1: [
    'starburst', 'dimensional_slashes', 'starburst_ring', 'camellia_bursts',
    'starburst', 'collapsing_star', 'starburst', 'camellia_bursts'
  ],
  2: [
    'judgement_cut', 'reality_shatter', 'solar_sparks', 'orion_sword',
    'converging_supernova', 'reality_shatter', 'solar_sparks', 'collapsing_star',
    'orion_sword', 'converging_supernova'
  ],
  3: [
    'light_slashes', 'chronos_hand', 'orion_sword', 'nebula_gigabeam',
    'moment_of_creation'
  ]
}

const ATTACK_META: Record<NamelessAttackPattern, {
  label: string
  warning: string
  charge: number
  active: number
  color: string
}> = {
  starburst: { label: 'STARBURST', warning: 'RADIANT NOVA // MOVE THROUGH THE GAPS', charge: 1.05, active: 2.65, color: '#F97316' },
  dimensional_slashes: { label: 'DIMENSIONAL SLASHES', warning: 'RIFT MARKERS // CLEAR THE LINES', charge: 1.35, active: 4.9, color: '#C4B5FD' },
  starburst_ring: { label: 'STARBURST RING', warning: 'SIX TWINKLES // KEEP MOVING', charge: 1.15, active: 2.8, color: '#67E8F9' },
  camellia_bursts: { label: 'CAMELLIA BURSTS', warning: 'FLOWER RAYS // CROSS THE SAFE LANE', charge: 1.0, active: 4.8, color: '#F0ABFC' },
  collapsing_star: { label: 'COLLAPSING STAR', warning: 'SOLAR FLARES // QUASAR COLLAPSE', charge: 1.25, active: 6.8, color: '#FDE68A' },
  judgement_cut: { label: 'JUDGEMENT CUT', warning: 'HARMLESS LIGHT NET // SLASH INCOMING', charge: 1.25, active: 1.8, color: '#E2E8F0' },
  reality_shatter: { label: 'REALITY SHATTER PUNCHES', warning: 'FISTS CONVERGING // BREAK FROM THE TEAR', charge: 1.0, active: 4.7, color: '#FB7185' },
  solar_sparks: { label: 'SOLAR SPARKS', warning: 'STARFALL MARKERS // CLEAR THE IMPACT ZONES', charge: 1.05, active: 3.65, color: '#2DD4BF' },
  orion_sword: { label: "ORION'S SWORD", warning: 'CONSTELLATION LOCK // DODGE THE CHARGE', charge: 0.9, active: 7.7, color: '#FDE047' },
  converging_supernova: { label: 'CONVERGING SUPERNOVA', warning: 'THREE FLARE RINGS // LEAVE THE LOCKED CENTER', charge: 1.35, active: 4.1, color: '#FB923C' },
  light_slashes: { label: 'LIGHT SLASHES', warning: 'REALITY CRACK // MOVE BEFORE THE CUT', charge: 0.8, active: 4.2, color: '#F8FAFC' },
  chronos_hand: { label: "CHRONOS' HAND", warning: 'GOLDEN CLOCK // ORBS REVERSE AFTER THE CHIME', charge: 1.15, active: 6.3, color: '#FBBF24' },
  nebula_gigabeam: { label: 'NEBULA GIGABEAM', warning: 'GIGABEAM CHARGING // KEEP MOVING', charge: 1.4, active: 4.8, color: '#A78BFA' },
  moment_of_creation: { label: 'MOMENT OF CREATION', warning: 'NEWBORN GALAXIES // DODGE THE LIGHT PILLARS', charge: 1.7, active: 6.8, color: '#FFFFFF' }
}

let attackSerial = 0

function lineThrough(x: number, y: number, angle: number, length: number, width: number, color: string): CosmicLaserWallLine {
  return {
    x1: x - Math.cos(angle) * length / 2,
    y1: y - Math.sin(angle) * length / 2,
    x2: x + Math.cos(angle) * length / 2,
    y2: y + Math.sin(angle) * length / 2,
    width,
    color
  }
}

function randomLine(center: { x: number; y: number }, length: number, color: string, width = 5): CosmicLaserWallLine {
  return lineThrough(
    center.x + (Math.random() - 0.5) * 620,
    center.y + (Math.random() - 0.5) * 420,
    Math.random() * Math.PI,
    length,
    width,
    color
  )
}

function ringTargets(center: { x: number; y: number }, count: number, radius: number): NonNullable<BossTelegraphAttack['subTargets']> {
  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2 - Math.PI / 2
    return {
      x: center.x + Math.cos(angle) * radius,
      y: center.y + Math.sin(angle) * radius,
      radius: 30
    }
  })
}

export function createNamelessAttack(
  enemy: Enemy,
  pattern: NamelessAttackPattern
): BossTelegraphAttack {
  const meta = ATTACK_META[pattern]
  const center = enemy.getCenter()
  const target = enemy.target?.getCenter() ?? center
  const bounds = enemy.arenaBounds ?? {
    left: 0, top: 0, width: GAME_ARENA_SIZE, height: GAME_ARENA_SIZE
  }
  const length = Math.hypot(bounds.width, bounds.height) * 1.15
  const attack: BossTelegraphAttack = {
    id: `nameless_${pattern}_${++attackSerial}`,
    kind: 'nameless_pattern',
    namelessPattern: pattern,
    x: center.x,
    y: center.y,
    endX: target.x,
    endY: target.y,
    radius: pattern === 'nebula_gigabeam' ? 48 : 30,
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
    namelessWarningLines: [],
    gridLines: []
  }

  switch (pattern) {
    case 'dimensional_slashes':
      attack.namelessWarningLines = Array.from({ length: 10 }, (_, i) =>
        lineThrough(
          bounds.left + bounds.width * (0.16 + (i % 5) * 0.17),
          bounds.top + bounds.height * (0.18 + Math.floor(i / 5) * 0.62),
          i < 5 ? 0 : Math.PI / 2,
          length * 0.72,
          7,
          meta.color
        )
      )
      break
    case 'starburst_ring':
      attack.subTargets = ringTargets(target, 6, 154)
      break
    case 'camellia_bursts':
      attack.namelessWarningLines = [
        lineThrough(target.x, target.y - 118, length * 0, length * 0.88, 7, meta.color),
        lineThrough(target.x - 175, target.y, Math.PI / 2, length * 0.72, 7, meta.color),
        lineThrough(target.x, target.y + 126, 0, length * 0.88, 7, meta.color)
      ]
      break
    case 'judgement_cut':
      attack.namelessWarningLines = Array.from({ length: 14 }, () =>
        randomLine(center, length * 0.82, meta.color, 4)
      )
      break
    case 'reality_shatter':
      attack.subTargets = [
        { x: bounds.left + bounds.width * 0.18, y: target.y, radius: 70 },
        { x: bounds.left + bounds.width * 0.82, y: target.y, radius: 70 }
      ]
      break
    case 'solar_sparks':
    case 'moment_of_creation':
      attack.subTargets = ringTargets(target, pattern === 'solar_sparks' ? 6 : 8, 210)
      break
    case 'orion_sword':
      attack.gridLines = [lineThrough(center.x, center.y, Math.atan2(target.y - center.y, target.x - center.x), length, 9, meta.color)]
      break
    case 'converging_supernova':
      attack.subTargets = ringTargets(target, 12, 300)
      attack.endX = target.x
      attack.endY = target.y
      break
    case 'light_slashes':
      attack.namelessWarningLines = Array.from({ length: 4 }, (_, i) =>
        lineThrough(
          target.x + (i - 1.5) * 105,
          target.y + (i % 2 ? -88 : 88),
          (i % 2 ? 0.72 : -0.72),
          length * 0.44,
          6,
          meta.color
        )
      )
      break
    case 'chronos_hand':
      attack.subTargets = ringTargets(center, 12, 205)
      attack.radius = 205
      break
    case 'nebula_gigabeam':
      attack.angle = Math.atan2(target.y - center.y, target.x - center.x)
      attack.gridLines = [lineThrough(center.x, center.y, attack.angle, length, 52, meta.color)]
      break
    case 'moment_of_creation':
      attack.namelessWarningLines = attack.subTargets?.map((mark) =>
        lineThrough(mark.x, bounds.top + bounds.height / 2, Math.PI / 2, bounds.height * 0.9, 5, meta.color)
      ) ?? []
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
  damageScale = 0.46,
  extra: Partial<Enemy['projectiles'][number]> = {}
): void {
  enemy.projectiles.push({
    x, y, width: size, height: size, speed,
    direction: { x: Math.cos(angle), y: Math.sin(angle) },
    damage: Math.max(12, Math.round(enemy.damage * damageScale)),
    color, lifetime: 0, maxLifetime: 5.2, ...extra
  })
}

function fireRing(
  enemy: Enemy,
  center: { x: number; y: number },
  count: number,
  speed: number,
  color: string,
  rotation = 0,
  extra: Partial<Enemy['projectiles'][number]> = {}
): void {
  for (let i = 0; i < count; i++) {
    const angle = rotation + i * Math.PI * 2 / count
    fire(enemy, center.x, center.y, angle, speed, color, 11, 0.35, extra)
  }
}

function fireAimedRing(
  enemy: Enemy,
  origin: { x: number; y: number },
  target: { x: number; y: number },
  count: number,
  speed: number,
  color: string,
  spread = Math.PI * 2
): void {
  const aim = Math.atan2(target.y - origin.y, target.x - origin.x)
  for (let i = 0; i < count; i++) {
    const angle = aim - spread / 2 + (count <= 1 ? 0 : i * spread / (count - 1))
    fire(enemy, origin.x, origin.y, angle, speed, color, 12, 0.42, {
      homingTurnRate: 0.26,
      homingRemaining: 1.1
    })
  }
}

function emitLineDaggers(enemy: Enemy, line: CosmicLaserWallLine, count: number, speed: number, color: string): void {
  const angle = Math.atan2(line.y2 - line.y1, line.x2 - line.x1) + Math.PI / 2
  for (const end of [
    { x: line.x1, y: line.y1 },
    { x: line.x2, y: line.y2 }
  ]) {
    for (let i = 0; i < count; i++) {
      const spread = count <= 1 ? 0 : (i / (count - 1) - 0.5) * 0.72
      fire(enemy, end.x, end.y, angle + spread, speed, color, 9, 0.32)
    }
  }
}

export function updateNamelessAttack(enemy: Enemy, attack: BossTelegraphAttack, dt: number): void {
  const pattern = attack.namelessPattern
  if (!pattern || !attack.hasTriggered) return
  const center = enemy.getCenter()
  const target = enemy.target?.getCenter() ?? center
  attack.hitCooldown = (attack.hitCooldown ?? 0) + dt
  if (attack.hitCooldown >= 0.48) {
    attack.hitCooldown = 0
    attack.hasDamagedPlayer = false
  }
  attack.pulseTimer = (attack.pulseTimer ?? 0) + dt
  const pulseInterval = (seconds: number, callback: () => void) => {
    while ((attack.pulseTimer ?? 0) >= seconds) {
      attack.pulseTimer = (attack.pulseTimer ?? 0) - seconds
      callback()
      attack.pulseCount = (attack.pulseCount ?? 0) + 1
    }
  }
  const pulse = attack.pulseCount ?? 0
  const base = attack.accentPrimary ?? '#E9D5FF'

  switch (pattern) {
    case 'starburst':
      pulseInterval(0.78, () => {
        const burstCenter = enemy.getCenter()
        fireRing(enemy, burstCenter, 14, 205, '#FB923C', (attack.pulseCount ?? 0) * 0.11)
        fireAimedRing(enemy, burstCenter, target, 8, 245, '#67E8F9', Math.PI * 2)
      })
      break
    case 'dimensional_slashes': {
      const step = Math.min(9, Math.floor(attack.activeTimer / 0.46))
      const line = attack.namelessWarningLines?.[step]
      attack.namelessStep = step
      attack.gridLines = line ? [{ ...line, width: 16 }] : []
      if (step !== pulse && line) {
        attack.pulseCount = step
        emitLineDaggers(enemy, line, 6, 220, '#C4B5FD')
      }
      break
    }
    case 'starburst_ring':
      pulseInterval(0.82, () => {
        const targets = attack.subTargets ?? []
        const targetIndex = (attack.pulseCount ?? 0) % Math.max(1, targets.length)
        const mark = targets[targetIndex]
        if (!mark) return
        fireAimedRing(enemy, mark, target, 4, 250, '#60A5FA', Math.PI * 0.72)
      })
      break
    case 'camellia_bursts':
      pulseInterval(1.48, () => {
        const pass = attack.pulseCount ?? 0
        const x = pass === 1 ? target.x - 160 : target.x
        const y = pass === 1 ? target.y : target.y + (pass === 2 ? 128 : -128)
        const angle = pass === 1 ? 0 : Math.PI / 2
        const ray = lineThrough(x, y, angle, attack.length ?? 1500, 13, '#F0ABFC')
        attack.gridLines = [ray]
        emitLineDaggers(enemy, ray, 5, 210, '#E879F9')
        fireRing(enemy, { x, y }, 8, 175, '#F9A8D4', pass * 0.2)
      })
      break
    case 'collapsing_star':
      if (attack.activeTimer < 4.5) {
        pulseInterval(0.92, () => {
          const flareCount = 2 + (attack.pulseCount ?? 0) * 2
          const pulseCenter = enemy.getCenter()
          const aim = Math.atan2(target.y - pulseCenter.y, target.x - pulseCenter.x)
          fireRing(enemy, pulseCenter, flareCount * 2, 190, '#FDBA74', aim)
          fireAimedRing(enemy, pulseCenter, target, 6 + flareCount, 225, '#FDE68A', Math.PI * 2)
        })
      } else {
        pulseInterval(0.28, () => {
          const pulseCenter = enemy.getCenter()
          const angle = Math.atan2(pulseCenter.y - target.y, pulseCenter.x - target.x) +
            (attack.pulseCount ?? 0) * 0.22
          fire(enemy, pulseCenter.x, pulseCenter.y, angle, 155, '#A78BFA', 10, 0.28, {
            homingTurnRate: 0.64, homingRemaining: 2.5
          })
        })
      }
      break
    case 'judgement_cut': {
      const firing = attack.activeTimer >= 0.88 && attack.activeTimer <= 1.26
      attack.gridLines = firing
        ? (attack.namelessWarningLines ?? []).map((line) => ({ ...line, width: 13 }))
        : []
      if (firing && pulse === 0) {
        attack.pulseCount = 1
        for (const line of attack.namelessWarningLines ?? []) {
          fire(enemy, line.x1, line.y1, Math.atan2(line.y2 - line.y1, line.x2 - line.x1),
            190, '#E2E8F0', 8, 0.28)
        }
      }
      break
    }
    case 'reality_shatter':
      pulseInterval(0.79, () => {
        const side = (attack.pulseCount ?? 0) % 2 === 0 ? -1 : 1
        const x = target.x + side * 210
        const y = target.y
        const horizontal = lineThrough(target.x, y, 0, 420, 28, '#FB7185')
        attack.gridLines = [horizontal]
        if ((attack.pulseCount ?? 0) >= 4) {
          fireRing(enemy, target, 12, 240, '#F43F5E', (attack.pulseCount ?? 0) * 0.14)
        } else {
          fire(enemy, x, y, side < 0 ? 0 : Math.PI, 500, '#FB7185', 22, 0.55)
          fire(enemy, x, y, side < 0 ? 0.28 : Math.PI - 0.28, 470, '#FCA5A5', 14, 0.38)
        }
      })
      break
    case 'solar_sparks':
      pulseInterval(1.45, () => {
        const targetCount = (attack.pulseCount ?? 0) === 0 ? 6 : 10
        const marks = ringTargets(target, targetCount, 190)
        attack.subTargets = marks
        for (const [index, mark] of marks.entries()) {
          const angle = Math.atan2(target.y - mark.y, target.x - mark.x)
          for (let bolt = 0; bolt < 4; bolt++) {
            const a = angle + (bolt - 1.5) * 0.42
            fire(enemy, mark.x, mark.y, a, 160 + bolt * 12, '#2DD4BF', 12, 0.38, {
              acceleration: 55,
              homingTurnRate: 0.32,
              homingRemaining: 1.5
            })
          }
          if (index % 2 === 0) fire(enemy, mark.x, mark.y, angle, 90, '#99F6E4', 16, 0.3)
        }
      })
      break
    case 'orion_sword': {
      const strikeDuration = attack.activeDuration / 7
      const strike = Math.min(6, Math.floor(attack.activeTimer / strikeDuration))
      attack.namelessStep = strike
      if (strike !== pulse && attack.activeTimer < attack.activeDuration) {
        attack.pulseCount = strike
        const b = enemy.arenaBounds ?? { left: 0, top: 0, width: GAME_ARENA_SIZE, height: GAME_ARENA_SIZE }
        const angle = strike * 2.399 + enemy.animTime * 0.12
        const start = {
          x: Math.max(b.left + 90, Math.min(b.left + b.width - 90, target.x + Math.cos(angle) * 340)),
          y: Math.max(b.top + 90, Math.min(b.top + b.height - 90, target.y + Math.sin(angle) * 250))
        }
        const aim = Math.atan2(target.y - start.y, target.x - start.x)
        enemy.x = start.x - enemy.width / 2
        enemy.y = start.y - enemy.height / 2
        enemy.facingAngle = aim
        attack.gridLines = [lineThrough(start.x, start.y, aim, 780, 18, '#FDE047')]
        fire(enemy, start.x, start.y, aim, 690 + strike * 34, '#FDE047', 22, 0.58)
        emitLineDaggers(enemy, attack.gridLines[0], 2, 230, '#FEF08A')
      }
      break
    }
    case 'converging_supernova':
      pulseInterval(1.05, () => {
        const pulseCenter = { x: attack.endX ?? target.x, y: attack.endY ?? target.y }
        const flareCount = 12
        for (let i = 0; i < flareCount; i++) {
          const angle = i * Math.PI * 2 / flareCount + (attack.pulseCount ?? 0) * 0.15
          const start = {
            x: pulseCenter.x + Math.cos(angle) * (390 + (attack.pulseCount ?? 0) * 22),
            y: pulseCenter.y + Math.sin(angle) * (300 + (attack.pulseCount ?? 0) * 20)
          }
          fire(enemy, start.x, start.y, Math.atan2(pulseCenter.y - start.y, pulseCenter.x - start.x),
            205, '#FB923C', 15, 0.4, { homingTurnRate: 0.18, homingRemaining: 0.8 })
        }
        fireAimedRing(enemy, pulseCenter, target, 6, 230, '#60A5FA', Math.PI * 1.7)
      })
      break
    case 'light_slashes': {
      const step = Math.min(3, Math.floor(attack.activeTimer / 0.92))
      if (step !== pulse) {
        attack.pulseCount = step
        const velocity = enemy.target?.velocity ?? { x: 0, y: 0 }
        const moveAngle = Math.hypot(velocity.x, velocity.y) > 8
          ? Math.atan2(velocity.y, velocity.x)
          : Math.atan2(target.y - center.y, target.x - center.x)
        const crackPoint = {
          x: target.x + Math.cos(moveAngle) * 160,
          y: target.y + Math.sin(moveAngle) * 130
        }
        const crack = lineThrough(crackPoint.x, crackPoint.y, moveAngle + Math.PI / 2, 560, 17, '#F8FAFC')
        attack.gridLines = [crack]
        emitLineDaggers(enemy, crack, 8, 265, '#E0E7FF')
      }
      break
    }
    case 'chronos_hand':
      if (attack.activeTimer < 3.2) {
        pulseInterval(0.24, () => {
          const angle = (attack.pulseCount ?? 0) * 0.37
          const origin = { x: attack.x, y: attack.y }
          const radius = 205
          const start = { x: origin.x + Math.cos(angle) * radius, y: origin.y + Math.sin(angle) * radius }
          fire(enemy, start.x, start.y, angle + Math.PI / 2, 185, '#FDE68A', 10, 0.3)
        })
      } else if (attack.activeTimer < 5.3) {
        pulseInterval(0.19, () => {
          const angle = -(attack.pulseCount ?? 0) * 0.42
          fire(enemy, attack.x + Math.cos(angle) * 205, attack.y + Math.sin(angle) * 205,
            angle + Math.PI, 220, '#FB7185', 11, 0.34)
        })
      } else {
        const clockLines = [0, Math.PI / 2].map((angle) =>
          lineThrough(attack.x, attack.y, angle + Math.PI / 4, attack.length ?? 1200, 15, '#FDE68A')
        )
        attack.gridLines = clockLines
      }
      break
    case 'nebula_gigabeam': {
      const turn = (attack.turnRate ?? 0.24) * dt * (attack.activeTimer < 2.4 ? 1 : 0.44)
      attack.angle = (attack.angle ?? 0) + turn
      attack.x = center.x
      attack.y = center.y
      attack.gridLines = [lineThrough(center.x, center.y, attack.angle, attack.length ?? 1600, 58, '#A78BFA')]
      pulseInterval(0.78, () => {
        const slashCount = 6
        fireRing(enemy, center, slashCount, 270, '#E9D5FF', (attack.pulseCount ?? 0) * 0.18)
        if (Math.hypot(target.x - center.x, target.y - center.y) < 160) {
          fireAimedRing(enemy, center, target, 1, 380, '#F472B6')
        }
      })
      break
    }
    case 'moment_of_creation':
      pulseInterval(0.58, () => {
        const b = enemy.arenaBounds ?? { left: 0, top: 0, width: GAME_ARENA_SIZE, height: GAME_ARENA_SIZE }
        const index = attack.pulseCount ?? 0
        const mark = attack.subTargets?.[index % Math.max(1, attack.subTargets.length)]
        if (!mark) return
        const x = Math.max(b.left + 80, Math.min(b.left + b.width - 80, mark.x + (Math.random() - 0.5) * 160))
        const y = Math.max(b.top + 80, Math.min(b.top + b.height - 80, mark.y + (Math.random() - 0.5) * 120))
        const pillar = lineThrough(x, y, Math.PI / 2, b.height * 0.88, 42, '#FFFFFF')
        attack.gridLines = [...(attack.gridLines ?? []).slice(-3), pillar]
        fireRing(enemy, { x, y }, 10 + Math.min(8, index), 180 + index * 11, '#E9D5FF', index * 0.23, {
          homingTurnRate: 0.1, homingRemaining: 0.45
        })
      })
      break
  }
}

export function drawNamelessAttackTelegraph(
  ctx: CanvasRenderingContext2D,
  camera: Camera,
  attack: BossTelegraphAttack
): void {
  const pattern = attack.namelessPattern
  if (!pattern) return
  const charge = attack.chargeDuration > 0
    ? Math.max(0, Math.min(1, attack.chargeTimer / attack.chargeDuration))
    : 1
  const active = attack.hasTriggered
  const time = attack.activeTimer
  const primary = attack.accentPrimary ?? '#E9D5FF'
  const center = camera.worldToScreen(attack.x, attack.y)
  const warningLines = attack.namelessWarningLines ?? []
  const activeLines = attack.gridLines ?? []

  ctx.save()
  ctx.lineCap = 'round'
  ctx.shadowColor = primary
  ctx.shadowBlur = active ? 18 : 10
  for (const line of warningLines) {
    const a = camera.worldToScreen(line.x1, line.y1)
    const b = camera.worldToScreen(line.x2, line.y2)
    ctx.globalAlpha = active ? 0.2 : 0.16 + charge * 0.48
    ctx.strokeStyle = primary
    ctx.lineWidth = Math.max(1.5, line.width * (active ? 0.55 : 0.42))
    ctx.setLineDash(active ? [] : [14, 11])
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.stroke()
  }
  ctx.setLineDash([])
  for (const line of activeLines) {
    const a = camera.worldToScreen(line.x1, line.y1)
    const b = camera.worldToScreen(line.x2, line.y2)
    ctx.globalAlpha = active ? 0.9 : 0.35 + charge * 0.45
    ctx.strokeStyle = line.color ?? primary
    ctx.lineWidth = line.width
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.stroke()
    if (active) {
      ctx.globalAlpha = 0.9
      ctx.strokeStyle = '#FFFFFF'
      ctx.lineWidth = Math.max(2, line.width * 0.25)
      ctx.beginPath()
      ctx.moveTo(a.x, a.y)
      ctx.lineTo(b.x, b.y)
      ctx.stroke()
    }
  }

  for (const target of attack.subTargets ?? []) {
    const point = camera.worldToScreen(target.x, target.y)
    const pulse = 1 + Math.sin((active ? time : charge * 8) * 5) * 0.1
    ctx.globalAlpha = active ? 0.72 : 0.28 + charge * 0.5
    ctx.strokeStyle = primary
    ctx.lineWidth = active ? 2.5 : 2
    ctx.beginPath()
    ctx.arc(point.x, point.y, target.radius * pulse, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(point.x, point.y, target.radius * 0.55 * pulse, 0, Math.PI * 2)
    ctx.stroke()
  }

  if (attack.zoneRect) {
    const rect = attack.zoneRect
    const a = camera.worldToScreen(rect.x, rect.y)
    const b = camera.worldToScreen(rect.x + rect.width, rect.y + rect.height)
    ctx.globalAlpha = active ? 0.48 : 0.18 + charge * 0.42
    ctx.fillStyle = primary
    ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y)
    ctx.strokeStyle = primary
    ctx.lineWidth = 2
    ctx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y)
  }

  if (pattern === 'collapsing_star') {
    const sunRadius = active ? 54 + Math.sin(time * 9) * 5 : 32 + charge * 18
    const glow = ctx.createRadialGradient(center.x, center.y, 3, center.x, center.y, sunRadius * 2.7)
    glow.addColorStop(0, 'rgba(255,255,255,0.95)')
    glow.addColorStop(0.2, 'rgba(253,230,138,0.88)')
    glow.addColorStop(0.55, 'rgba(249,115,22,0.38)')
    glow.addColorStop(1, 'rgba(249,115,22,0)')
    ctx.globalAlpha = 0.8
    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.arc(center.x, center.y, sunRadius * 2.7, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.arc(center.x, center.y, sunRadius, 0, Math.PI * 2)
    ctx.fill()
  }
  if (pattern === 'chronos_hand') {
    ctx.globalAlpha = active ? 0.82 : 0.32 + charge * 0.5
    ctx.strokeStyle = '#FDE68A'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(center.x, center.y, attack.radius, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(center.x, center.y)
    ctx.lineTo(center.x + Math.cos(time * (time < 3.2 ? 1 : -1)) * attack.radius * 0.88,
      center.y + Math.sin(time * (time < 3.2 ? 1 : -1)) * attack.radius * 0.88)
    ctx.stroke()
  }
  if (pattern === 'moment_of_creation') {
    ctx.globalAlpha = active ? 0.16 : 0.08 + charge * 0.12
    ctx.fillStyle = '#030712'
    ctx.fillRect(0, 0, camera.width, camera.height)
    ctx.globalAlpha = active ? 0.9 : 0.32 + charge * 0.48
    ctx.strokeStyle = '#FFFFFF'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(center.x, center.y, 24 + Math.sin(active ? time * 6 : charge * 5) * 5, 0, Math.PI * 2)
    ctx.stroke()
  }

  if (!active) {
    const remaining = Math.max(0, attack.chargeDuration - attack.chargeTimer).toFixed(1)
    ctx.globalAlpha = 0.94
    ctx.fillStyle = 'rgba(2, 6, 23, 0.88)'
    ctx.fillRect(center.x - 190, center.y - 50, 380, 28)
    ctx.strokeStyle = primary
    ctx.lineWidth = 1.7
    ctx.strokeRect(center.x - 190, center.y - 50, 380, 28)
    ctx.fillStyle = '#F8FAFC'
    ctx.font = 'bold 12px monospace'
    ctx.textAlign = 'center'
    ctx.fillText(`${attack.warningLabel ?? 'DIVINE ATTACK'}  ${remaining}s`, center.x, center.y - 31)
  }
  ctx.restore()
}

export function drawNamelessDeity(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  size: number,
  time: number,
  phase: number,
  isFlashing: boolean
): void {
  const r = size / 2
  const pulse = 0.5 + Math.sin(time * 4) * 0.5
  ctx.save()
  ctx.translate(centerX, centerY + Math.sin(time * 1.8) * 5)

  // Concentric rotating rings and the moth-like celestial crown.
  ctx.save()
  ctx.rotate(-time * 0.28)
  for (let ring = 0; ring < 3; ring++) {
    ctx.strokeStyle = ring === 1 ? 'rgba(103,232,249,0.68)' : 'rgba(216,180,254,0.72)'
    ctx.lineWidth = ring === 1 ? 2 : 3
    ctx.beginPath()
    ctx.ellipse(0, 0, r * (1.2 + ring * 0.16), r * (0.76 + ring * 0.1), ring * 0.18, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()

  // Six feathered light wings radiate from the faceless figure.
  for (let wing = 0; wing < 6; wing++) {
    const angle = (wing / 6) * Math.PI * 2 + Math.sin(time * 1.4) * 0.045
    ctx.save()
    ctx.rotate(angle)
    ctx.globalAlpha = 0.68
    ctx.fillStyle = isFlashing ? '#FFFFFF' : wing % 2 ? '#C4B5FD' : '#E0F2FE'
    ctx.strokeStyle = '#FDE68A'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(-r * 0.16, -r * 0.38)
    ctx.quadraticCurveTo(-r * 0.9, -r * 0.95, -r * 1.22, -r * (0.18 + pulse * 0.06))
    ctx.quadraticCurveTo(-r * 0.86, r * 0.08, -r * 0.17, r * 0.24)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    for (let feather = 0; feather < 4; feather++) {
      ctx.globalAlpha = 0.5
      ctx.beginPath()
      ctx.moveTo(-r * 0.25, -r * 0.2 + feather * r * 0.1)
      ctx.quadraticCurveTo(-r * 0.76, -r * 0.44 + feather * r * 0.13, -r * (0.98 - feather * 0.03), r * (0.02 + feather * 0.04))
      ctx.stroke()
    }
    ctx.restore()
  }

  // Six articulated paper arms with metallic joints.
  for (let arm = 0; arm < 6; arm++) {
    const angle = (arm / 6) * Math.PI * 2 + Math.PI / 6
    const reach = r * (0.92 + (arm % 2) * 0.16)
    ctx.save()
    ctx.rotate(angle + Math.sin(time * 1.1 + arm) * 0.04)
    ctx.strokeStyle = arm % 2 ? '#E9D5FF' : '#FDE68A'
    ctx.lineWidth = r * 0.085
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(0, r * 0.18)
    ctx.lineTo(0, reach * 0.56)
    ctx.lineTo(r * 0.08, reach)
    ctx.stroke()
    ctx.fillStyle = '#94A3B8'
    ctx.beginPath()
    ctx.arc(0, reach * 0.56, r * 0.075, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#FFFFFF'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(r * 0.08, reach)
    ctx.lineTo(-r * 0.05, reach + r * 0.17)
    ctx.moveTo(r * 0.08, reach)
    ctx.lineTo(r * 0.21, reach + r * 0.15)
    ctx.stroke()
    ctx.restore()
  }

  // Robed central silhouette and layered lotus petals.
  ctx.fillStyle = isFlashing ? '#FFFFFF' : '#312E81'
  ctx.strokeStyle = '#E9D5FF'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(0, -r * 0.64)
  ctx.quadraticCurveTo(r * 0.42, -r * 0.55, r * 0.38, -r * 0.08)
  ctx.lineTo(r * 0.65, r * 0.68)
  ctx.quadraticCurveTo(0, r * 0.93, -r * 0.65, r * 0.68)
  ctx.lineTo(-r * 0.38, -r * 0.08)
  ctx.quadraticCurveTo(-r * 0.42, -r * 0.55, 0, -r * 0.64)
  ctx.fill()
  ctx.stroke()

  ctx.save()
  ctx.rotate(time * 0.5)
  for (let petal = 0; petal < 8; petal++) {
    ctx.save()
    ctx.rotate(petal * Math.PI / 4)
    ctx.fillStyle = petal % 2 ? '#F0ABFC' : '#FDE68A'
    ctx.globalAlpha = 0.82
    ctx.beginPath()
    ctx.ellipse(0, -r * 0.16, r * 0.105, r * 0.27, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  ctx.restore()

  // The signature censored face; keep it abstract and original.
  ctx.fillStyle = isFlashing ? '#030712' : '#0F172A'
  ctx.fillRect(-r * 0.3, -r * 0.53, r * 0.6, r * 0.22)
  ctx.fillStyle = '#FFFFFF'
  for (let pixel = 0; pixel < 9; pixel++) {
    if (Math.sin(time * 12 + pixel * 4) > 0.1) {
      ctx.fillRect(-r * 0.27 + pixel * r * 0.067, -r * 0.49 + Math.sin(time * 9 + pixel) * r * 0.035, r * 0.026, r * 0.035)
    }
  }
  ctx.fillStyle = '#FFFFFF'
  ctx.shadowColor = '#E9D5FF'
  ctx.shadowBlur = 28 + pulse * 12
  ctx.beginPath()
  ctx.arc(0, r * 0.1, r * (0.19 + pulse * 0.025), 0, Math.PI * 2)
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.fillStyle = '#A78BFA'
  ctx.beginPath()
  ctx.arc(0, r * 0.1, r * 0.11, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

export function drawNamelessKaleidoscope(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: number,
  time: number
): void {
  if (phase < 2) return
  ctx.save()
  ctx.globalAlpha = phase === 2 ? 0.25 : 0.32
  ctx.fillStyle = phase === 2 ? '#111827' : '#09031C'
  ctx.fillRect(0, 0, width, height)
  const centerX = width / 2
  const centerY = height / 2
  const radius = Math.hypot(width, height) * 0.76
  const petals = 12
  ctx.translate(centerX, centerY)
  ctx.rotate(time * (phase === 2 ? 0.08 : -0.12))
  for (let i = 0; i < petals; i++) {
    const angle = i * Math.PI * 2 / petals
    ctx.save()
    ctx.rotate(angle)
    ctx.globalAlpha = phase === 2 ? 0.1 : 0.14
    ctx.fillStyle = phase === 2
      ? i % 2 ? '#CBD5E1' : '#64748B'
      : ['#A78BFA', '#67E8F9', '#F0ABFC', '#FDE68A'][i % 4]
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.quadraticCurveTo(radius * 0.22, -radius * 0.08, radius * 0.98, 0)
    ctx.quadraticCurveTo(radius * 0.22, radius * 0.08, 0, 0)
    ctx.fill()
    ctx.restore()
  }
  ctx.restore()
}
