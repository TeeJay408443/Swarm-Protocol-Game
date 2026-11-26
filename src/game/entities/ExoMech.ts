import { EXO_MECH_SPECS, type ExoMechRole } from '../../config/exoMechs'
import type { Enemy, BossTelegraphAttack, BossArenaBounds, EnemyProjectile } from './Enemy'
import type { Vector2 } from '../utils/vector'

export interface ExoMechState {
  role: ExoMechRole
  withdrawn: boolean
  berserk: boolean
  combined: boolean
  otherMechActive: boolean
  allThreeActive: boolean
  lastMechAlive: boolean
  enraged: boolean
  time: number
  attackTimer: number
  attackIndex: number
  specialAttackTimer: number
  specialAttackIndex: number
  aresWeaponTimers: { laser: number; tesla: number; plasma: number; gauss: number } | null
  aresOverloadCooldown: number
  aresOverloadRunning: boolean
  dash: { x: number; y: number; dx: number; dy: number; elapsed: number; warning: number; duration: number } | null
  segments: Array<{ x: number; y: number; angle: number; open: boolean; openUntil: number }>
  ventOpen: boolean
  phaseTwo: boolean
  entrance: { startY: number; targetY: number; duration: number } | null
  entranceRotorPending: boolean
  aresLaserAlternate: boolean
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
    role, withdrawn: true, berserk: false, combined: false,
    otherMechActive: false, allThreeActive: false, lastMechAlive: false, enraged: false, time: 0,
    attackTimer: role === 'ares' ? 0.9 : role === 'thanatos' ? 2 : 1.5,
    attackIndex: 0, specialAttackTimer: 6.5, specialAttackIndex: 0,
    aresWeaponTimers: null, aresOverloadCooldown: 10, aresOverloadRunning: false,
    dash: null, segments: [], ventOpen: false, phaseTwo: false,
    entrance: null, entranceRotorPending: false, aresLaserAlternate: false, healthGate: 0.7,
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
function beam(
  enemy: Enemy, origin: Vector2, angle: number, warning: number, active: number, width = 17,
  audio: { charge?: string; trigger?: string; chargeDelay?: number; label?: string } = {}
): void {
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
    damage: enemy.damage, warningLabel: audio.label ?? `${EXO_MECH_SPECS[s.role].name.toUpperCase()} // LOCKED FIRE`,
    wikiSoundCharge: audio.charge, wikiSoundTrigger: audio.trigger, wikiSoundDelay: audio.chargeDelay,
    accentPrimary: EXO_MECH_SPECS[s.role].color, accentSecondary: '#FFFFFF',
    hasTriggered: false, hasDamagedPlayer: false
  }
  enemy.telegraphs.push(attack)
}

function rotatingCross(
  enemy: Enemy,
  origin: Vector2,
  warning: number,
  duration: number,
  initialAngle: number,
  options: {
    beamCount?: number
    turnRate?: number
    turnAcceleration?: number
    maxTurnRate?: number
    lockMovement?: boolean
    chargeCue?: string
    chargeDelay?: number
    triggerCue?: string
    warningLabel?: string
  } = {}
): void {
  const s = enemy.exoMech!
  const radius = Math.hypot(enemy.arenaBounds!.width, enemy.arenaBounds!.height)
  const entranceAttack = s.entranceRotorPending
  enemy.telegraphs.push({
    id: `exo_${s.role}_spin_${s.attackIndex}_${s.time}`,
    kind: 'rotating_cross_lasers',
    x: origin.x, y: origin.y, radius: 13, length: radius,
    angle: initialAngle,
    turnRate: options.turnRate ?? (s.berserk ? 0.32 : entranceAttack ? 0.42 : 0.36),
    turnAcceleration: options.turnAcceleration ?? 0.04,
    maxTurnRate: options.maxTurnRate ?? (entranceAttack ? 0.72 : 0.68),
    beamCount: options.beamCount ?? (s.berserk || entranceAttack ? 8 : 4),
    locksMovement: options.lockMovement ?? entranceAttack,
    particleTimer: 0,
    beamSegments: [[0, radius]],
    chargeTimer: 0, chargeDuration: warning, activeTimer: 0, activeDuration: duration,
    damage: enemy.damage,
    warningLabel: options.warningLabel ?? `${EXO_MECH_SPECS[s.role].name.toUpperCase()} // ROTOR ARRAY`,
    wikiSoundCharge: options.chargeCue, wikiSoundTrigger: options.triggerCue,
    wikiSoundDelay: options.chargeDelay,
    accentPrimary: EXO_MECH_SPECS[s.role].color, accentSecondary: '#FFFFFF',
    hasTriggered: false, hasDamagedPlayer: false
  })
}

function markedVolley(
  enemy: Enemy, origin: Vector2, angle: number, count: number, warning: number,
  projectileType: ExoMechProjectileType = 'pulse',
  options: {
    spacing?: number
    spread?: number
    splitCount?: number
    chargeCue?: string
    triggerCue?: string
    chargeDelay?: number
    warningLabel?: string
  } = {}
): void {
  const s = enemy.exoMech!
  const spacing = options.spacing ?? 0.12
  const spread = options.spread ?? 0.19
  const lanes = Array.from({ length: count }, (_, i) => {
    const a = angle + (i - (count - 1) / 2) * spread
    return { x: origin.x, y: origin.y, directionX: Math.cos(a), directionY: Math.sin(a), delay: i * spacing }
  })
  enemy.telegraphs.push({
    id: `exo_${s.role}_salvo_${s.attackIndex}_${s.time}`,
    kind: 'bullet_hell', x: origin.x, y: origin.y, radius: 105,
    projectileLanes: lanes, projectileCount: count,
    exoProjectileType: projectileType === 'pulse' ? undefined : projectileType,
    projectileSplitAfter: projectileType === 'plasma_core' ? 1 : undefined,
    projectileSplitCount: projectileType === 'plasma_core' ? (options.splitCount ?? (s.berserk ? 8 : 4)) : undefined,
    projectileSplitSpeed: projectileType === 'plasma_core' ? 190 : undefined,
    chargeTimer: 0, chargeDuration: warning, activeTimer: 0, activeDuration: (count - 1) * spacing + 0.2,
    pulseCount: 0,
    damage: enemy.damage,
    warningLabel: options.warningLabel ?? `${EXO_MECH_SPECS[s.role].name.toUpperCase()} // ION SALVO`,
    wikiSoundCharge: options.chargeCue, wikiSoundTrigger: options.triggerCue,
    wikiSoundDelay: options.chargeDelay,
    accentPrimary: EXO_MECH_SPECS[s.role].color, accentSecondary: '#FFFFFF',
    hasTriggered: false, hasDamagedPlayer: false
  })
}

type ExoMechProjectileType = NonNullable<import('./Enemy').EnemyProjectile['exoProjectileType']> | 'pulse'

function teslaChain(enemy: Enemy, target: Vector2, warning: number): void {
  const s = enemy.exoMech!
  const b = enemy.arenaBounds!
  const radius = Math.min(b.width, b.height) * 0.18
  const nodes = Array.from({ length: 4 }, (_, i) => {
    const angle = s.time * 0.35 + i * Math.PI * 2 / 4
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
      lifetime: 0, maxLifetime: warning + 2, exoProjectileType: 'tesla_sphere'
    })
  }
  enemy.telegraphs.push({
    id: `exo_ares_tesla_${s.attackIndex}_${s.time}`,
    kind: 'cosmic_laser_walls', x: target.x, y: target.y, radius: 10,
    gridLines: lines, chargeTimer: 0, chargeDuration: warning, activeTimer: 0,
    activeDuration: 2, damage: enemy.damage, warningLabel: 'ARES // FOUR-SPHERE TESLA CHAIN',
    wikiSoundCharge: 'ares_tesla_charge',
    accentPrimary: '#7DD3FC', accentSecondary: '#FFFFFF',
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
          const projectile: EnemyProjectile = {
            x: lane.x, y: lane.y, width: 14, height: 12,
            speed: t.exoProjectileType === 'gauss_nuke' ? 205 : s.berserk ? 340 : 265,
            direction: { x: lane.directionX, y: lane.directionY },
            damage: Math.round(enemy.damage * 0.72), color: EXO_MECH_SPECS[s.role].color,
            lifetime: 0, maxLifetime: 4.2,
            exoProjectileType: t.exoProjectileType,
            splitAfter: t.projectileSplitAfter,
            splitCount: t.projectileSplitCount,
            splitSpeed: t.projectileSplitSpeed,
            homingTurnRate: t.exoProjectileType === 'plasma_rocket' ? 1.7 :
              t.exoProjectileType === 'gauss_nuke' ? 1.2 : undefined,
            homingRemaining: t.exoProjectileType === 'plasma_rocket' ? 1.1 :
              t.exoProjectileType === 'gauss_nuke' ? 3 : undefined,
            homingStopDistance: t.exoProjectileType === 'plasma_rocket' ? 240 :
              t.exoProjectileType === 'gauss_nuke' ? 320 : undefined,
            detonateAfter: t.exoProjectileType === 'gauss_nuke' ? 3 : undefined,
            explosionRadius: t.exoProjectileType === 'gauss_nuke' ? 165 : undefined
          }
          enemy.projectiles.push(projectile)
          if (t.exoProjectileType === 'gauss_nuke') {
            const sparkCount = 12
            for (let spark = 0; spark < sparkCount; spark++) {
              const angle = spark / sparkCount * Math.PI * 2
              enemy.projectiles.push({
                x: lane.x, y: lane.y, width: 8, height: 8, speed: 150,
                direction: { x: Math.cos(angle), y: Math.sin(angle) },
                damage: Math.round(enemy.damage * 0.28), color: '#A7F3D0',
                lifetime: 0, maxLifetime: 2.6, gravity: 220, exoProjectileType: 'gauss_spark'
              })
            }
          }
          t.pulseCount = (t.pulseCount ?? 0) + 1
          burst(enemy, 2, 0.3, lane)
        }
      }
      if (t.kind === 'rotating_cross_lasers') {
        const maxTurnRate = t.maxTurnRate ?? (t.locksMovement ? 0.72 : 0.68)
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
    if (
      p.exoProjectileType === 'gauss_nuke' &&
      (p.detonationRequested || (p.detonateAfter !== undefined && p.lifetime >= p.detonateAfter))
    ) {
      const radius = p.explosionRadius ?? 165
      enemy.telegraphs.push({
        id: `exo_ares_nuke_blast_${s.attackIndex}_${s.time}_${p.x}_${p.y}`,
        kind: 'bombardment_ring', x: p.x, y: p.y, radius,
        subTargets: [{ x: p.x, y: p.y, radius }],
        chargeTimer: 0, chargeDuration: 0, activeTimer: 0, activeDuration: 0.42,
        damage: Math.round(enemy.damage * 1.1), warningLabel: 'ARES // GAUSS NUKE SHOCKWAVE',
        wikiSoundTrigger: 'ares_gauss_explosion',
        accentPrimary: '#86EFAC', accentSecondary: '#FFF7ED',
        hasTriggered: true, hasDamagedPlayer: false
      })
      burst(enemy, 34, 1.1, { x: p.x, y: p.y })
      enemy.projectiles.splice(i, 1)
      continue
    }
    if (p.gravity) {
      p.direction.y += p.gravity * dt / Math.max(1, p.speed)
      const directionLength = Math.hypot(p.direction.x, p.direction.y) || 1
      p.direction.x /= directionLength
      p.direction.y /= directionLength
    }
    if (
      (p.exoProjectileType === 'plasma_rocket' || p.exoProjectileType === 'gauss_nuke') &&
      (p.homingRemaining ?? 0) > 0 && enemy.target?.isAlive
    ) {
      const from = { x: p.direction.x, y: p.direction.y }
      const target = enemy.target.getCenter()
      const dx = target.x - p.x
      const dy = target.y - p.y
      const distance = Math.hypot(dx, dy) || 1
      if (p.homingStopDistance !== undefined && distance <= p.homingStopDistance) {
        p.homingRemaining = 0
      } else {
        const desired = { x: dx / distance, y: dy / distance }
        const angle = Math.atan2(from.y, from.x)
        const desiredAngle = Math.atan2(desired.y, desired.x)
        let turn = Math.atan2(Math.sin(desiredAngle - angle), Math.cos(desiredAngle - angle))
        const turnRate = p.homingTurnRate ?? 1.7
        turn = Math.max(-turnRate * dt, Math.min(turnRate * dt, turn))
        const nextAngle = angle + turn
        p.direction = { x: Math.cos(nextAngle), y: Math.sin(nextAngle) }
        p.homingRemaining = Math.max(0, (p.homingRemaining ?? 0) - dt)
      }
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
  const lockedSweep = enemy.telegraphs.find((telegraph) =>
    telegraph.kind === 'rotating_cross_lasers' && telegraph.locksMovement
  )
  const holdForAresRotor = s.role === 'ares' && lockedSweep?.wikiSoundCharge === 'ares_circle_laser_start'
  if (holdForAresRotor) {
    destination = middle
  } else if (s.role === 'artemis' && lockedSweep) {
    destination = { x: lockedSweep.x, y: lockedSweep.y }
  } else if (s.role === 'ares') {
    destination = { x: target.x, y: target.y - b.height * 0.28 }
  } else if (s.role === 'thanatos') {
    const belowPlayer = s.time % 9 < 6
    destination = {
      x: target.x + Math.cos(phase) * b.width * 0.08,
      y: target.y + (belowPlayer ? b.height * 0.25 : 0)
    }
  } else {
    const sign = s.role === 'artemis' ? -1 : 1
    destination = {
      x: target.x + sign * b.width * (0.22 + Math.sin(phase) * 0.035),
      y: target.y - b.height * 0.12 + (s.combined ? b.height * 0.12 : 0) +
        Math.sin(phase + sign * 1.7) * b.height * 0.04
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
      s.segments = Array.from({ length: 102 }, () => ({ x: head.x, y: head.y, angle: 0, open: false, openUntil: 0 }))
    }
    let previous = head
    for (const segment of s.segments) {
      const angle = Math.atan2(previous.y - segment.y, previous.x - segment.x)
      const spacing = Math.max(6, Math.min(11, Math.min(b.width, b.height) / 60))
      segment.x = previous.x - Math.cos(angle) * spacing
      segment.y = previous.y - Math.sin(angle) * spacing
      segment.x = Math.max(b.left + 22, Math.min(b.left + b.width - 22, segment.x))
      segment.y = Math.max(b.top + 22, Math.min(b.top + b.height - 22, segment.y))
      segment.angle = angle
      previous = segment
    }
    // Open roughly one quarter of the spaced segments at a time, matching Thanatos's vents.
    s.ventOpen = s.berserk || s.time % 6 >= 3
    const openOffset = Math.floor(s.time / 6) % 4
    const openSpacing = s.berserk ? 2 : 4
    for (let i = 0; i < s.segments.length; i++) {
      const segment = s.segments[i]
      const periodicOpen = s.ventOpen && i % openSpacing === openOffset % openSpacing
      if (periodicOpen) segment.openUntil = Math.max(segment.openUntil, s.time + 0.05)
      segment.open = periodicOpen || segment.openUntil > s.time
    }
    enemy.damageReduction = s.ventOpen ? 0.1 : 0.5
    const ventParticleTimer = s.time % 0.06
    if (s.ventOpen && ventParticleTimer < dt) {
      for (let i = 0; i < s.segments.length; i += openSpacing) {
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
    // Each of Ares's four limbs keeps its own documented attack identity.
    const weapon = (s.attackIndex - 1) % 4
    const mount = {
      x: at.x + (weapon % 2 ? 1 : -1) * enemy.width * 0.37,
      y: at.y + (weapon < 2 ? -1 : 1) * enemy.width * 0.215
    }
    if (s.entranceRotorPending) {
      rotatingCross(enemy, { x: b.left + b.width / 2, y: b.top + b.height / 2 },
        warning + 0.24, 3.8, aim + Math.PI / 8, {
          chargeCue: 'ares_circle_laser_start',
          warningLabel: 'ARES // CENTER-LOCKED ROTOR'
        })
      s.entranceRotorPending = false
      burst(enemy, 82, 1.15, at)
    } else if (s.berserk && s.attackIndex % (s.combined ? 6 : 5) === 0) {
      // Berserk body attack: lock in place, clear old shots, then accelerate the X rotor.
      enemy.projectiles = []
      rotatingCross(enemy, at, 2.5, 10, aim + Math.PI / 8, {
        beamCount: 8, turnRate: 0.08, turnAcceleration: 0.11, maxTurnRate: 1.25,
        lockMovement: true, chargeCue: 'ares_circle_laser_start',
        warningLabel: 'ARES // EXO OVERLOAD BEAM'
      })
      burst(enemy, 24, 0.75)
    } else if (weapon === 0) {
      const startAngle = s.aresLaserAlternate ? 0 : Math.PI / 2
      const turn = Math.atan2(Math.sin(aim - startAngle), Math.cos(aim - startAngle))
      s.aresLaserAlternate = !s.aresLaserAlternate
      rotatingCross(enemy, mount, 2.4, 1, startAngle, {
        beamCount: 1, turnRate: turn, turnAcceleration: 0,
        maxTurnRate: Math.max(0.01, Math.abs(turn)), lockMovement: false,
        chargeCue: 'ares_laser_charge', chargeDelay: 0.73, triggerCue: 'ares_laser_fire',
        warningLabel: 'ARES // EXOTHERMAL LASER SWEEP'
      })
    } else if (weapon === 1) {
      teslaChain(enemy, target, 2.4)
    } else if (weapon === 2) {
      markedVolley(enemy, mount, aim, 2, 2.4, 'plasma_core', {
        spacing: 1, splitCount: s.combined ? 4 : 8,
        chargeCue: 'ares_plasma_charge', warningLabel: 'ARES // PLASMA CANNON'
      })
    } else {
      markedVolley(enemy, mount, aim, 1, 3.6, 'gauss_nuke', {
        chargeCue: 'ares_gauss_charge', warningLabel: 'ARES // GAUSS NUKE LOCK'
      })
    }
  } else if (s.role === 'artemis') {
    if (s.phaseTwo && s.attackIndex % 2 === 0) {
      // Phase two alternates two six-shot laser shotgun bursts.
      const count = s.berserk ? 8 : 6
      const spread = s.berserk ? 0.22 : 0.19
      markedVolley(enemy, at, aim, count, 0.85, 'pulse', {
        spacing: 0.3, spread, triggerCue: 'artemis_shotgun',
        warningLabel: 'ARTEMIS // SHOTGUN BURST 1'
      })
      markedVolley(enemy, at, aim, count, 1.6, 'pulse', {
        spacing: 0.3, spread, triggerCue: 'artemis_shotgun',
        warningLabel: 'ARTEMIS // SHOTGUN BURST 2'
      })
    } else if (s.phaseTwo) {
      // The beam stays anchored above the player and completes one slow sweep.
      const beamOrigin = clampPoint({ x: target.x, y: target.y - b.height * 0.28 }, b, enemy.width)
      rotatingCross(enemy, beamOrigin, 1, 3, aim - Math.PI / 2, {
        beamCount: 1, turnRate: Math.PI * 2 / 3, turnAcceleration: 0,
        maxTurnRate: Math.PI * 2 / 3, lockMovement: true, triggerCue: 'artemis_spin_beam',
        warningLabel: 'ARTEMIS // EXOTHERMAL BEAM'
      })
    } else if (!s.combined && s.attackIndex % 8 === 0) {
      // The occasional column windup ends in a broad laser spread and a locked charge.
      const count = s.berserk ? 8 : 4
      markedVolley(enemy, at, aim, count, 0.75, 'pulse', {
        spread: 0.31, triggerCue: 'artemis_shotgun',
        warningLabel: 'ARTEMIS // LASER COLUMN'
      })
      s.dash = {
        x: at.x, y: at.y, dx: target.x - at.x, dy: target.y - at.y,
        elapsed: 0, warning: 0.75, duration: 0.7
      }
    } else {
      const velocity = enemy.target?.velocity ?? { x: 0, y: 0 }
      const predictivePoint = {
        x: target.x + velocity.x * 0.5,
        y: target.y + velocity.y * 0.5
      }
      const predictiveAim = Math.atan2(predictivePoint.y - at.y, predictivePoint.x - at.x)
      beam(enemy, at, predictiveAim, 0.5, 0.18, 14, {
        label: 'ARTEMIS // PREDICTIVE LASER'
      })
    }
  } else if (s.role === 'apollo') {
    const rocketPattern = s.phaseTwo
      ? s.attackIndex % 2 === 0
      : s.attackIndex % 9 === 0
    if (rocketPattern) {
      const count = s.combined ? 2 : 3
      markedVolley(enemy, at, aim, count, 0.65, 'plasma_rocket', {
        spacing: s.combined ? 0.75 : 0.75, spread: 0.16,
        triggerCue: 'apollo_missile_launch',
        warningLabel: 'APOLLO // HOMING ROCKET BARRAGE'
      })
    } else if (s.phaseTwo && s.attackIndex % 2 === 1) {
      const end = clampPoint(target, b, enemy.width)
      s.dash = {
        x: at.x, y: at.y, dx: end.x - at.x, dy: end.y - at.y,
        elapsed: 0, warning: 0.85, duration: 0.72
      }
      beam(enemy, at, aim, 0.85, 0.32, 18, {
        charge: 'twins_dash_telegraph', trigger: 'twins_dash',
        label: 'APOLLO // CHARGE COMBO'
      })
      markedVolley(enemy, end, aim, 2, 1.45, 'plasma_rocket', {
        spacing: 0.75, triggerCue: 'apollo_missile_launch'
      })
    } else {
      markedVolley(enemy, at, aim, 1, 0.5, 'plasma_core', {
        splitCount: 4, warningLabel: 'APOLLO // VOLATILE PLASMA BLAST'
      })
    }
  } else if (s.berserk && s.attackIndex % 3 === 0) {
    // Thanatos's lock-on Gamma beam replaces every other burrow/charge cycle.
    const lines: NonNullable<BossTelegraphAttack['gridLines']> = []
    const xOffsets = [-0.28, 0, 0.28].map((ratio) => b.width * ratio)
    const yOffsets = [-0.24, 0, 0.24].map((ratio) => b.height * ratio)
    for (const offset of xOffsets) {
      lines.push({
        x1: at.x + offset, y1: b.top,
        x2: at.x + offset, y2: b.top + b.height,
        width: 12, color: EXO_MECH_SPECS.thanatos.color
      })
    }
    for (const offset of yOffsets) {
      lines.push({
        x1: b.left, y1: at.y + offset,
        x2: b.left + b.width, y2: at.y + offset,
        width: 12, color: EXO_MECH_SPECS.thanatos.color
      })
    }
    enemy.telegraphs.push({
      id: `exo_thanatos_gamma_${s.attackIndex}_${s.time}`,
      kind: 'cosmic_laser_walls', x: at.x, y: at.y, radius: 16, gridLines: lines,
      chargeTimer: 0, chargeDuration: 3, activeTimer: 0, activeDuration: 3,
      damage: enemy.damage, warningLabel: 'THANATOS // GAMMA DISINTEGRATION BEAM',
      accentPrimary: '#22D3EE', accentSecondary: '#FFFFFF',
      hasTriggered: false, hasDamagedPlayer: false
    })
    burst(enemy, 30, 1.05)
  } else {
    // Opened segments fire one locked pair, or a single line while all mechs are active.
    const openSegments = s.segments.filter((segment) => segment.open)
    const count = s.combined ? 5 : s.berserk ? 9 : 8
    for (let shot = 0; shot < count; shot++) {
      const segment = openSegments[(shot * Math.max(1, Math.floor(openSegments.length / count))) % Math.max(1, openSegments.length)]
        ?? s.segments[(shot * 7) % s.segments.length]
      segment.open = true
      segment.openUntil = s.time + 3
      beam(enemy, segment, aim, 0.6, 0.28, 12, {
        label: 'THANATOS // SEGMENT PULSE'
      })
      if (!s.combined) {
        beam(enemy, segment, aim + Math.PI, 0.6, 0.28, 12, {
          label: 'THANATOS // REAR SEGMENT PULSE'
        })
      }
    }
    if (s.attackIndex % 2 === 0) {
      const end = clampPoint(target, b, enemy.width)
      s.dash = {
        x: at.x, y: at.y, dx: end.x - at.x, dy: end.y - at.y,
        elapsed: 0, warning: 0.75, duration: s.berserk ? 0.9 : 1.25
      }
      beam(enemy, at, aim, 0.75, s.dash.duration, 18, {
        label: 'THANATOS // LOCKED BURROW CHARGE'
      })
    }
  }
  const interval = s.role === 'ares' ? 1.55 : s.role === 'thanatos' ? 3.3 : 0.75
  s.attackTimer = interval * (s.berserk ? 0.76 : 1)
  if (s.phaseTwo && s.role === 'artemis') {
    s.attackTimer = s.attackIndex % 2 === 0 ? 3.4 : 4
  } else if (s.phaseTwo && s.role === 'apollo') {
    s.attackTimer = 2.2
  }
}
