import { EXO_MECH_SPECS, type ExoMechRole } from '../../config/exoMechs'
import type { Enemy, BossTelegraphAttack, BossArenaBounds } from './Enemy'
import type { Vector2 } from '../utils/vector'

export interface ExoMechState {
  role: ExoMechRole
  withdrawn: boolean
  berserk: boolean
  combined: boolean
  time: number
  attackTimer: number
  attackIndex: number
  dash: { x: number; y: number; dx: number; dy: number; elapsed: number; warning: number; duration: number } | null
  segments: Array<{ x: number; y: number; angle: number }>
  ventOpen: boolean
  phaseTwo: boolean
  entrance: { startY: number; targetY: number; duration: number } | null
  entranceRotorPending: boolean
  healthGate: number
  particles: ExoMechParticle[]
  spawnSparkTimer: number
  deathBurstStarted: boolean
}

export interface ExoMechParticle {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  age: number
  life: number
  color: string
  shape: 'spark' | 'shard' | 'orb'
}

export function createExoMechState(role: ExoMechRole): ExoMechState {
  return {
    role, withdrawn: true, berserk: false, combined: false, time: 0,
    attackTimer: role === 'ares' ? 0.9 : role === 'thanatos' ? 2 : 1.5,
    attackIndex: 0, dash: null, segments: [], ventOpen: false, phaseTwo: false,
    entrance: null, entranceRotorPending: false, healthGate: 0.7,
    particles: [], spawnSparkTimer: 0, deathBurstStarted: false
  }
}

function centerLimits(bounds: BossArenaBounds, size: number) {
  const margin = Math.min(80, Math.min(bounds.width, bounds.height) * 0.14) + size / 2
  return {
    left: bounds.left + margin, right: bounds.left + bounds.width - margin,
    top: bounds.top + margin, bottom: bounds.top + bounds.height - margin
  }
}

function clampPoint(point: Vector2, bounds: BossArenaBounds, size: number): Vector2 {
  const lim = centerLimits(bounds, size)
  return {
    x: Math.max(lim.left, Math.min(lim.right, point.x)),
    y: Math.max(lim.top, Math.min(lim.bottom, point.y))
  }
}

const ROLE_PARTICLES: Record<ExoMechRole, string[]> = {
  ares: ['#F472B6', '#FDA4D4', '#FFF1F7'],
  artemis: ['#FB923C', '#FDBA74', '#FFF7ED'],
  apollo: ['#4ADE80', '#86EFAC', '#F0FDF4'],
  thanatos: ['#22D3EE', '#A5F3FC', '#F0FDFF']
}

function pushParticle(enemy: Enemy, shape: ExoMechParticle['shape'], angle: number, speed: number, life: number, radius: number, origin = enemy.getCenter()): void {
  const s = enemy.exoMech!
  const palette = ROLE_PARTICLES[s.role]
  s.particles.push({
    x: origin.x, y: origin.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    radius, age: 0, life, color: palette[Math.floor(Math.random() * palette.length)], shape
  })
}

function burst(enemy: Enemy, count: number, intensity = 1, origin = enemy.getCenter()): void {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2
    pushParticle(
      enemy,
      i % 4 === 0 ? 'shard' : i % 3 === 0 ? 'orb' : 'spark',
      angle,
      (100 + Math.random() * 380) * intensity,
      0.35 + Math.random() * 0.85,
      1.8 + Math.random() * (i % 4 === 0 ? 5.5 : 3.5),
      origin
    )
  }
}

function updateParticles(enemy: Enemy, dt: number): void {
  const s = enemy.exoMech!
  for (let i = s.particles.length - 1; i >= 0; i--) {
    const p = s.particles[i]
    p.age += dt
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.vx *= Math.pow(0.18, dt)
    p.vy *= Math.pow(0.18, dt)
    if (p.age >= p.life) s.particles.splice(i, 1)
  }
}

export function beginExoMechDeath(enemy: Enemy): void {
  const s = enemy.exoMech
  if (!s || s.deathBurstStarted) return
  s.deathBurstStarted = true
  burst(enemy, s.role === 'thanatos' ? 70 : 46, s.berserk ? 1.35 : 1)
}

export function updateExoMechDeath(enemy: Enemy, dt: number): void {
  if (!enemy.exoMech) return
  updateParticles(enemy, dt)
}

/** Warnings and damage share the very same world-space lines. */
function beam(enemy: Enemy, origin: Vector2, angle: number, warning: number, active: number, width = 17): void {
  const s = enemy.exoMech!
  const bounds = enemy.arenaBounds!
  const length = Math.hypot(bounds.width, bounds.height) * 1.2
  const attack: BossTelegraphAttack = {
    id: `exo_${s.role}_${s.attackIndex}_${enemy.telegraphs.length}_${s.time}`,
    kind: 'cosmic_laser_walls',
    x: origin.x, y: origin.y, radius: width / 2,
    gridLines: [{
      x1: origin.x, y1: origin.y,
      x2: origin.x + Math.cos(angle) * length,
      y2: origin.y + Math.sin(angle) * length,
      width, color: EXO_MECH_SPECS[s.role].color
    }],
    chargeTimer: 0, chargeDuration: warning, activeTimer: 0, activeDuration: active,
    damage: enemy.damage, warningLabel: `${EXO_MECH_SPECS[s.role].name.toUpperCase()} // LOCKED FIRE`,
    accentPrimary: EXO_MECH_SPECS[s.role].color, accentSecondary: '#FFFFFF',
    hasTriggered: false, hasDamagedPlayer: false
  }
  enemy.telegraphs.push(attack)
}

function trackingBurst(enemy: Enemy, warning: number, count: number): void {
  const s = enemy.exoMech!
  const bounds = enemy.arenaBounds!
  const target = enemy.target!.getCenter()
  const blasts = Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2 + s.time * 0.28
    const radius = Math.min(bounds.width, bounds.height) * (0.17 + (index % 2) * 0.035)
    return {
      x: Math.max(bounds.left + 44, Math.min(bounds.left + bounds.width - 44, target.x + Math.cos(angle) * radius)),
      y: Math.max(bounds.top + 44, Math.min(bounds.top + bounds.height - 44, target.y + Math.sin(angle) * radius)),
      radius: 44 + (index % 2) * 14,
      elapsed: 0,
      windup: warning + (index % 2) * 0.22,
      active: 0.24,
      hasDetonated: false,
      hasDamagedPlayer: false
    }
  })
  enemy.telegraphs.push({
    id: `exo_${s.role}_lock_${s.attackIndex}_${s.time}`,
    kind: 'tracking_strikes',
    x: target.x, y: target.y, radius: 54,
    trackingBlasts: blasts, chargeTimer: 0, chargeDuration: warning + 0.3,
    activeTimer: 0, activeDuration: Math.max(...blasts.map((blast) => blast.windup + blast.active)),
    damage: enemy.damage, warningLabel: 'ARTEMIS // TRIANGULATED LOCK',
    accentPrimary: EXO_MECH_SPECS[s.role].color, accentSecondary: '#FFFFFF',
    hasTriggered: true, hasDamagedPlayer: false
  })
}

function rotatingCross(enemy: Enemy, origin: Vector2, warning: number, duration: number, initialAngle: number): void {
  const s = enemy.exoMech!
  const radius = Math.hypot(enemy.arenaBounds!.width, enemy.arenaBounds!.height)
  const entranceAttack = s.entranceRotorPending
  enemy.telegraphs.push({
    id: `exo_${s.role}_spin_${s.attackIndex}_${s.time}`,
    kind: 'rotating_cross_lasers',
    x: origin.x, y: origin.y, radius: 13, length: radius,
    angle: initialAngle,
    turnRate: s.berserk ? 0.32 : entranceAttack ? 0.42 : 0.36,
    turnAcceleration: 0.04,
    beamCount: s.berserk || entranceAttack ? 8 : 4,
    locksMovement: entranceAttack,
    particleTimer: 0,
    beamSegments: [[0, radius]],
    chargeTimer: 0, chargeDuration: warning, activeTimer: 0, activeDuration: duration,
    damage: enemy.damage, warningLabel: `${EXO_MECH_SPECS[s.role].name.toUpperCase()} // ROTOR ARRAY`,
    accentPrimary: EXO_MECH_SPECS[s.role].color, accentSecondary: '#FFFFFF',
    hasTriggered: false, hasDamagedPlayer: false
  })
}

function markedVolley(
  enemy: Enemy, origin: Vector2, angle: number, count: number, warning: number,
  projectileType: ExoMechProjectileType = 'pulse'
): void {
  const s = enemy.exoMech!
  const lanes = Array.from({ length: count }, (_, i) => {
    const a = angle + (i - (count - 1) / 2) * 0.19
    return { x: origin.x, y: origin.y, directionX: Math.cos(a), directionY: Math.sin(a), delay: i * 0.12 }
  })
  enemy.telegraphs.push({
    id: `exo_${s.role}_salvo_${s.attackIndex}_${s.time}`,
    kind: 'bullet_hell', x: origin.x, y: origin.y, radius: 105,
    projectileLanes: lanes, projectileCount: count,
    exoProjectileType: projectileType === 'pulse' ? undefined : projectileType,
    projectileSplitAfter: projectileType === 'plasma_core' ? 0.62 : undefined,
    projectileSplitCount: projectileType === 'plasma_core' ? (s.berserk ? 8 : 6) : undefined,
    projectileSplitSpeed: projectileType === 'plasma_core' ? 190 : undefined,
    chargeTimer: 0, chargeDuration: warning, activeTimer: 0, activeDuration: (count - 1) * 0.12 + 0.2,
    pulseCount: 0,
    damage: enemy.damage, warningLabel: `${EXO_MECH_SPECS[s.role].name.toUpperCase()} // ION SALVO`,
    accentPrimary: EXO_MECH_SPECS[s.role].color, accentSecondary: '#FFFFFF',
    hasTriggered: false, hasDamagedPlayer: false
  })
}

type ExoMechProjectileType = NonNullable<import('./Enemy').EnemyProjectile['exoProjectileType']> | 'pulse'

function teslaChain(enemy: Enemy, target: Vector2, warning: number): void {
  const s = enemy.exoMech!
  const b = enemy.arenaBounds!
  const radius = Math.min(b.width, b.height) * 0.18
  const nodes = Array.from({ length: 3 }, (_, i) => {
    const angle = s.time * 0.35 + i * Math.PI * 2 / 3
    return clampPoint({
      x: target.x + Math.cos(angle) * radius,
      y: target.y + Math.sin(angle) * radius
    }, b, 12)
  })
  const lines = nodes.map((node, index) => {
    const next = nodes[(index + 1) % nodes.length]
    return { x1: node.x, y1: node.y, x2: next.x, y2: next.y, width: 21, color: '#7DD3FC' }
  })
  for (const node of nodes) {
    enemy.projectiles.push({
      x: node.x, y: node.y, width: 22, height: 22, speed: 0,
      direction: { x: 0, y: 0 }, damage: 0, color: '#7DD3FC',
      lifetime: 0, maxLifetime: warning + 0.65, exoProjectileType: 'tesla_sphere'
    })
  }
  enemy.telegraphs.push({
    id: `exo_ares_tesla_${s.attackIndex}_${s.time}`,
    kind: 'cosmic_laser_walls', x: target.x, y: target.y, radius: 10,
    gridLines: lines, chargeTimer: 0, chargeDuration: warning, activeTimer: 0,
    activeDuration: 0.5, damage: enemy.damage, warningLabel: 'ARES // TESLA CONDUIT',
    accentPrimary: '#7DD3FC', accentSecondary: '#FFFFFF',
    hasTriggered: false, hasDamagedPlayer: false
  })
}

function gaussImpact(enemy: Enemy, target: Vector2, warning: number): void {
  const s = enemy.exoMech!
  enemy.telegraphs.push({
    id: `exo_ares_gauss_${s.attackIndex}_${s.time}`,
    kind: 'bombardment_ring', x: target.x, y: target.y, radius: 86,
    subTargets: [{ x: target.x, y: target.y, radius: 86 }],
    chargeTimer: 0, chargeDuration: warning + 0.9, activeTimer: 0,
    activeDuration: 0.28, damage: Math.round(enemy.damage * 1.25),
    warningLabel: 'ARES // GAUSS NUKE IMPACT',
    accentPrimary: '#FB7185', accentSecondary: '#FFF7ED',
    hasTriggered: false, hasDamagedPlayer: false
  })
}

function updateWeapons(enemy: Enemy, dt: number): void {
  const s = enemy.exoMech!
  for (let i = enemy.telegraphs.length - 1; i >= 0; i--) {
    const t = enemy.telegraphs[i]
    if (!t.hasTriggered) {
      t.chargeTimer += dt
      if (t.chargeTimer >= t.chargeDuration) {
        t.hasTriggered = true
        burst(enemy, 5, 0.5, { x: t.x, y: t.y })
      }
    }
    if (t.hasTriggered) {
      t.activeTimer += dt
      if (t.kind === 'bullet_hell' && t.projectileLanes) {
        while (
          (t.pulseCount ?? 0) < t.projectileLanes.length &&
          t.activeTimer >= t.projectileLanes[t.pulseCount ?? 0].delay
        ) {
          const lane = t.projectileLanes[t.pulseCount ?? 0]
          enemy.projectiles.push({
            x: lane.x, y: lane.y, width: 14, height: 12, speed: s.berserk ? 340 : 265,
            direction: { x: lane.directionX, y: lane.directionY },
            damage: Math.round(enemy.damage * 0.72), color: EXO_MECH_SPECS[s.role].color,
            lifetime: 0, maxLifetime: 4.2,
            exoProjectileType: t.exoProjectileType,
            splitAfter: t.projectileSplitAfter,
            splitCount: t.projectileSplitCount,
            splitSpeed: t.projectileSplitSpeed,
            homingTurnRate: t.exoProjectileType === 'plasma_rocket' ? 1.7 : undefined,
            homingRemaining: t.exoProjectileType === 'plasma_rocket' ? 1.1 : undefined
          })
          t.pulseCount = (t.pulseCount ?? 0) + 1
          burst(enemy, 2, 0.3, lane)
        }
      }
      if (t.kind === 'rotating_cross_lasers') {
        const maxTurnRate = t.locksMovement ? 0.72 : 0.68
        t.turnRate = Math.min(maxTurnRate, (t.turnRate ?? 0.36) + (t.turnAcceleration ?? 0) * dt)
        t.angle = (t.angle ?? 0) + (t.turnRate ?? 0.6) * dt
        if (t.hasTriggered) {
          t.particleTimer = (t.particleTimer ?? 0) - dt
          if ((t.particleTimer ?? 0) <= 0) {
            t.particleTimer = 0.055
            const count = t.beamCount ?? 4
            for (let spark = 0; spark < count; spark++) {
              const angle = (t.angle ?? 0) + spark / count * Math.PI * 2
              for (let trail = 0; trail < 5; trail++) {
                const particleAngle = angle + (Math.random() - 0.5) * 0.2
                const radius = 30 + Math.random() * 150
                const origin = {
                  x: t.x + Math.cos(particleAngle) * radius,
                  y: t.y + Math.sin(particleAngle) * radius
                }
                pushParticle(
                  enemy, (spark + trail) % 2 ? 'spark' : 'orb',
                  particleAngle + Math.PI / 2 + (Math.random() - 0.5) * 0.6,
                  42 + Math.random() * 120,
                  0.35 + Math.random() * 0.28,
                  2.2 + Math.random() * 3.4, origin
                )
              }
            }
          }
        }
      }
      if (t.kind === 'tracking_strikes' && t.trackingBlasts) {
        for (const blast of t.trackingBlasts) {
          blast.elapsed += dt
          if (!blast.hasDetonated && blast.elapsed >= blast.windup) {
            blast.hasDetonated = true
            burst(enemy, 9, 0.5, blast)
          }
        }
      }
      if (t.hasDamagedPlayer) {
        t.hitCooldown = (t.hitCooldown ?? 0) + dt
        if (t.hitCooldown >= 0.6) t.hasDamagedPlayer = false
      }
      if (t.activeTimer >= t.activeDuration) enemy.telegraphs.splice(i, 1)
    }
  }
  const b = enemy.arenaBounds!
  for (let i = enemy.projectiles.length - 1; i >= 0; i--) {
    const p = enemy.projectiles[i]
    p.lifetime += dt
    if (p.exoProjectileType === 'plasma_rocket' && (p.homingRemaining ?? 0) > 0 && enemy.target?.isAlive) {
      const from = { x: p.direction.x, y: p.direction.y }
      const target = enemy.target.getCenter()
      const dx = target.x - p.x
      const dy = target.y - p.y
      const distance = Math.hypot(dx, dy) || 1
      const desired = { x: dx / distance, y: dy / distance }
      const angle = Math.atan2(from.y, from.x)
      const desiredAngle = Math.atan2(desired.y, desired.x)
      let turn = Math.atan2(Math.sin(desiredAngle - angle), Math.cos(desiredAngle - angle))
      turn = Math.max(-1.7 * dt, Math.min(1.7 * dt, turn))
      const nextAngle = angle + turn
      p.direction = { x: Math.cos(nextAngle), y: Math.sin(nextAngle) }
      p.homingRemaining = Math.max(0, (p.homingRemaining ?? 0) - dt)
    }
    if (p.exoProjectileType !== 'tesla_sphere') {
      p.x += p.direction.x * p.speed * dt
      p.y += p.direction.y * p.speed * dt
      p.trailTimer = (p.trailTimer ?? 0) - dt
      if (p.trailTimer <= 0) {
        p.trailTimer = p.exoProjectileType === 'gauss_nuke' ? 0.035 : 0.075
        pushParticle(enemy, p.exoProjectileType === 'plasma_core' ? 'orb' : 'spark',
          Math.atan2(-p.direction.y, -p.direction.x) + (Math.random() - 0.5) * 0.65,
          35 + Math.random() * 60, 0.28 + Math.random() * 0.2,
          p.exoProjectileType === 'gauss_nuke' ? 5 : 2.5, { x: p.x, y: p.y })
      }
    }
    if (
      p.exoProjectileType === 'plasma_core' && p.splitAfter && p.lifetime >= p.splitAfter &&
      !p.splitDone
    ) {
      p.splitDone = true
      const count = p.splitCount ?? 6
      for (let child = 0; child < count; child++) {
        const angle = child * Math.PI * 2 / count + s.time * 0.2
        enemy.projectiles.push({
          x: p.x, y: p.y, width: 9, height: 9, speed: p.splitSpeed ?? 190,
          direction: { x: Math.cos(angle), y: Math.sin(angle) },
          damage: Math.round(p.damage * 0.55), color: '#FDBA74',
          lifetime: 0, maxLifetime: 2.7
        })
      }
      burst(enemy, 18, 0.65, { x: p.x, y: p.y })
      enemy.projectiles.splice(i, 1)
      continue
    }
    if (p.lifetime >= p.maxLifetime || p.x < b.left - 80 || p.x > b.left + b.width + 80 ||
      p.y < b.top - 80 || p.y > b.top + b.height + 80) enemy.projectiles.splice(i, 1)
  }
}

export function updateExoMech(enemy: Enemy, dt: number): void {
  const s = enemy.exoMech!
  updateParticles(enemy, dt)
  if (s.withdrawn) {
    enemy.velocity = { x: 0, y: 0 }
    return
  }
  s.time += dt
  enemy.freezeTimer = 0
  enemy.freezeImmuneTimer = 0
  enemy.slowMultiplier = 1
  if (enemy.isSpawning) {
    if (s.entrance && enemy.arenaBounds) {
      enemy.spawnTime = Math.min(enemy.spawnDelay, enemy.spawnTime + dt)
      const progress = Math.min(1, enemy.spawnTime / Math.max(0.01, s.entrance.duration))
      const eased = progress * progress * (3 - 2 * progress)
      const bounds = enemy.arenaBounds
      const centerX = bounds.left + bounds.width / 2
      const x = centerX - enemy.width / 2
      const y = s.entrance.startY + (s.entrance.targetY - s.entrance.startY) * eased
      enemy.x = x
      enemy.y = y
      s.spawnSparkTimer -= dt
      if (s.spawnSparkTimer <= 0) {
        s.spawnSparkTimer = 0.055
        const center = enemy.getCenter()
        burst(enemy, 5, 0.62, center)
        pushParticle(enemy, 'shard', -Math.PI / 2 + (Math.random() - 0.5) * 0.35,
          140 + Math.random() * 100, 0.5, 3.2, { x: center.x, y: center.y + enemy.height * 0.35 })
      }
      if (progress >= 1) {
        s.entrance = null
        enemy.isSpawning = false
        burst(enemy, 64, 1.25, enemy.getCenter())
      }
      return
    }
    enemy.spawnTime += dt
    s.spawnSparkTimer -= dt
    if (s.spawnSparkTimer <= 0) {
      s.spawnSparkTimer = 0.08
      burst(enemy, s.role === 'thanatos' ? 3 : 2, 0.32)
    }
    if (enemy.spawnTime >= enemy.spawnDelay) enemy.isSpawning = false
    if (!enemy.isSpawning) burst(enemy, s.role === 'thanatos' ? 48 : 32, 0.9)
    return
  }
  if (!enemy.target?.isAlive || !enemy.arenaBounds) return
  updateWeapons(enemy, dt)

  const b = enemy.arenaBounds
  const c = enemy.getCenter()
  const target = enemy.target.getCenter()
  const phase = s.time * (s.berserk ? 0.8 : 0.48)
  const middle = { x: b.left + b.width / 2, y: b.top + b.height / 2 }
  let destination: Vector2
  const holdForRotor = s.role === 'ares' &&
    enemy.telegraphs.some((telegraph) => telegraph.kind === 'rotating_cross_lasers' && telegraph.locksMovement)
  if (s.role === 'ares' && holdForRotor) {
    destination = middle
  } else if (s.role === 'ares') {
    destination = { x: middle.x + Math.sin(phase) * b.width * 0.2, y: b.top + b.height * 0.23 }
  } else if (s.role === 'thanatos') {
    destination = {
      x: middle.x + Math.cos(phase) * b.width * 0.32,
      y: middle.y + Math.sin(phase * 1.3) * b.height * 0.29
    }
  } else {
    const sign = s.role === 'artemis' ? -1 : 1
    destination = {
      x: middle.x + sign * b.width * (0.29 + Math.sin(phase) * 0.07),
      y: middle.y + Math.sin(phase + sign * 1.7) * b.height * 0.25
    }
  }
  destination = clampPoint(destination, b, enemy.width)
  // The twins and serpent lock a line, then charge without following the target.
  if (s.dash) {
    const dash = s.dash
    dash.elapsed += dt
    if (dash.elapsed >= dash.warning) {
      const progress = Math.min(1, (dash.elapsed - dash.warning) / dash.duration)
      enemy.x = dash.x + dash.dx * progress - enemy.width / 2
      enemy.y = dash.y + dash.dy * progress - enemy.height / 2
      if (progress >= 1) s.dash = null
    }
  } else {
    const dx = destination.x - c.x
    const dy = destination.y - c.y
    const distance = Math.hypot(dx, dy)
    const step = Math.min(distance, (s.berserk ? 310 : 215) * dt)
    if (distance > 0.001) {
      enemy.x += dx / distance * step
      enemy.y += dy / distance * step
    }
  }
  const safe = clampPoint(enemy.getCenter(), b, enemy.width)
  enemy.x = safe.x - enemy.width / 2
  enemy.y = safe.y - enemy.height / 2
  enemy.velocity = { x: 0, y: 0 }

  if (s.role === 'thanatos') {
    const head = enemy.getCenter()
    if (!s.segments.length) {
      s.segments = Array.from({ length: 18 }, () => ({ x: head.x, y: head.y, angle: 0 }))
    }
    let previous = head
    for (const segment of s.segments) {
      const angle = Math.atan2(previous.y - segment.y, previous.x - segment.x)
      segment.x = previous.x - Math.cos(angle) * 19
      segment.y = previous.y - Math.sin(angle) * 19
      segment.x = Math.max(b.left + 22, Math.min(b.left + b.width - 22, segment.x))
      segment.y = Math.max(b.top + 22, Math.min(b.top + b.height - 22, segment.y))
      segment.angle = angle
      previous = segment
    }
    // Armor visibly opens for a timed vulnerability window, never total invulnerability.
    s.ventOpen = s.berserk || s.time % 6 >= 3
    enemy.damageReduction = s.ventOpen ? 0.05 : 0.5
    const ventParticleTimer = s.time % 0.06
    if (s.ventOpen && ventParticleTimer < dt) {
      for (let i = 0; i < s.segments.length; i += 4) {
        const segment = s.segments[i]
        pushParticle(enemy, 'spark', segment.angle + Math.PI / 2, 60 + Math.random() * 80, 0.3, 2, segment)
      }
    }
  }

  s.attackTimer -= dt
  if (s.attackTimer > 0 || s.dash) return
  s.attackIndex++
  const at = enemy.getCenter()
  const aim = Math.atan2(target.y - at.y, target.x - at.x)
  const warning = s.berserk ? 0.85 : 1.1
  if (s.role === 'ares') {
    // Four separate weapons, fired in staggered combinations rather than simultaneous spam.
    const weapon = (s.attackIndex - 1) % 4
    const mount = {
      x: at.x + (weapon % 2 ? 1 : -1) * enemy.width * 0.37,
      y: at.y + (weapon < 2 ? -1 : 1) * enemy.width * 0.215
    }
    if (s.entranceRotorPending) {
      rotatingCross(enemy, { x: b.left + b.width / 2, y: b.top + b.height / 2 },
        warning + 0.24, 3.8, aim + Math.PI / 8)
      s.entranceRotorPending = false
      burst(enemy, 82, 1.15, at)
    } else if (s.berserk && s.attackIndex % 5 === 0) {
      rotatingCross(enemy, at, warning, 4.4, aim + Math.PI / 8)
      burst(enemy, 24, 0.75)
    } else if (weapon === 0) {
      for (let i = -1; i <= 1; i++) beam(enemy, mount, aim + i * 0.35, warning, 0.45)
    } else if (weapon === 1) {
      teslaChain(enemy, target, warning + 0.18)
    } else if (weapon === 2) {
      markedVolley(enemy, mount, aim, s.berserk ? 7 : 5, warning, 'plasma_core')
    } else {
      markedVolley(enemy, mount, aim, 1, warning + 0.12, 'gauss_nuke')
      gaussImpact(enemy, {
        x: Math.max(b.left + 92, Math.min(b.left + b.width - 92, target.x)),
        y: Math.max(b.top + 92, Math.min(b.top + b.height - 92, target.y))
      }, warning)
      if (s.berserk) {
        for (let i = 0; i < 4; i++) beam(enemy, at, phase + i * Math.PI / 2, 1.25, 0.5)
      }
    }
  } else if (s.role === 'artemis') {
    if (s.attackIndex % 4 === 0 || (s.phaseTwo && s.attackIndex % 2 === 0)) {
      const sides = s.phaseTwo ? 4 : 3
      for (let i = -sides; i <= sides; i++) beam(enemy, at, aim + i * (s.phaseTwo ? 0.12 : 0.105), warning + 0.15, 0.38, 14)
      burst(enemy, s.phaseTwo ? 22 : 16, 0.65)
    } else if (s.attackIndex % 3 === 0) {
      trackingBurst(enemy, warning, s.berserk || s.phaseTwo ? 5 : 3)
    } else {
      const count = s.berserk || s.phaseTwo ? 3 : 1
      for (let i = 0; i < count; i++) beam(enemy, at, aim + (i - (count - 1) / 2) * 0.26, warning, 0.5)
    }
  } else if (s.role === 'apollo' && s.attackIndex % 3 === 0) {
    // Snapshots the player's lane, leaving clear spaces between each warned beam.
    const vertical = s.attackIndex % 2 === 0
    const spacing = Math.min(vertical ? b.width : b.height, 650) * 0.17
    for (let i = -1; i <= 1; i++) {
      const origin = vertical
        ? { x: target.x + i * spacing, y: b.top }
        : { x: b.left, y: target.y + i * spacing }
      beam(enemy, origin, vertical ? Math.PI / 2 : 0, warning + 0.25, 0.55, 18)
    }
    burst(enemy, 18, 0.7)
  } else if (s.role === 'thanatos' && s.ventOpen && s.attackIndex % 4 === 0) {
    // The exposed head core fires a broad, slow-to-lock pulse-laser sweep.
    for (let i = -2; i <= 2; i++) beam(enemy, at, aim + i * 0.18, warning + 0.28, 0.58, 15)
    burst(enemy, 22, 0.8)
  } else if (s.attackIndex % 2 === 0) {
    const end = clampPoint({
      x: target.x + Math.cos(aim) * 100,
      y: target.y + Math.sin(aim) * 100
    }, b, enemy.width)
    s.dash = {
      x: at.x, y: at.y, dx: end.x - at.x, dy: end.y - at.y,
      elapsed: 0, warning, duration: s.berserk ? 0.45 : 0.65
    }
    beam(enemy, at, aim, warning, s.dash.duration, 16)
  } else if (s.role === 'apollo' && (s.attackIndex % 5 === 0 || (s.phaseTwo && s.attackIndex % 2 === 0))) {
    markedVolley(enemy, at, aim, s.berserk || s.phaseTwo ? 9 : 7, warning + 0.1, 'plasma_rocket')
    burst(enemy, 14, 0.6)
  } else {
    const rocketVolley = s.role === 'apollo' && s.attackIndex % 3 !== 0
    markedVolley(enemy, at, aim, s.berserk ? 7 : 5, warning, rocketVolley ? 'plasma_rocket' : 'plasma_core')
    if (s.role === 'thanatos' && s.ventOpen) {
      if (s.berserk) {
        const arcCount = 6
        const lines: NonNullable<BossTelegraphAttack['gridLines']> = []
        for (let i = 0; i < s.segments.length; i += 3) {
          const segment = s.segments[i]
          const angle = aim + Math.sin(i * 0.8 + s.time) * 0.3
          const length = Math.hypot(b.width, b.height) * 0.8
          lines.push({
            x1: segment.x, y1: segment.y,
            x2: segment.x + Math.cos(angle) * length,
            y2: segment.y + Math.sin(angle) * length,
            width: 10, color: EXO_MECH_SPECS.thanatos.color
          })
          if (lines.length >= arcCount) break
        }
        enemy.telegraphs.push({
          id: `exo_thanatos_coil_${s.attackIndex}_${s.time}`,
          kind: 'cosmic_laser_walls',
          x: at.x, y: at.y, radius: 16, gridLines: lines,
          chargeTimer: 0, chargeDuration: warning + 0.18,
          activeTimer: 0, activeDuration: 0.42,
          damage: enemy.damage, warningLabel: 'THANATOS // COIL DISCHARGE',
          accentPrimary: EXO_MECH_SPECS.thanatos.color, accentSecondary: '#FFFFFF',
          hasTriggered: false, hasDamagedPlayer: false
        })
        burst(enemy, 20, 0.8)
      } else {
        for (let i = 2; i < s.segments.length; i += 4) {
          beam(enemy, s.segments[i], aim, warning + 0.2, 0.35, 12)
        }
      }
    }
  }
  const interval = s.role === 'ares' ? 1.55 : s.role === 'thanatos' ? 3.3 : 2.6
  s.attackTimer = interval * (s.berserk ? 0.76 : s.combined ? 1.35 : 1)
}
