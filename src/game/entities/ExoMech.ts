import { EXO_MECH_SPECS, type ExoMechRole } from '../../config/exoMechs'
import type { Enemy, BossTelegraphAttack, BossArenaBounds, EnemyProjectile } from './Enemy'
import type { Vector2 } from '../utils/vector'

interface ThanatosSequenceState {
  kind: 'initial' | 'vent' | 'charge' | 'charge-followup'
  startedAt: number
  interval: number
  count: number
  fired: number
  cursor: number
  stride: number
  vulnerableDuration: number
  maxConcurrent: number
  finishAt: number
  followUpCount: number
}

export interface ExoMechState {
  role: ExoMechRole
  difficultyId: string
  withdrawn: boolean
  berserk: boolean
  combined: boolean
  otherMechActive: boolean
  allThreeActive: boolean
  lastMechAlive: boolean
  twinsActive: boolean
  enraged: boolean
  time: number
  attackTimer: number
  attackIndex: number
  specialAttackTimer: number
  specialAttackIndex: number
  aresWeaponTimers: { laser: number; tesla: number; plasma: number; gauss: number } | null
  aresOverloadCooldown: number
  aresOverloadRunning: boolean
  aresEnragePending: boolean
  comboChargesRemaining: number
  comboReturnTarget: Vector2 | null
  gammaVulnerableUntil: number
  relocationOffsetX: number
  relocationOffsetY: number
  relocationTimer: number
  enrageParticleTimer: number
  thanatosSequence: ThanatosSequenceState | null
  dash: {
    x: number; y: number; dx: number; dy: number; elapsed: number
    warning: number; duration: number; chargeCurve?: boolean; returnTarget?: Vector2
    angle?: number; accelerationDuration?: number; decelerationDuration?: number
    turnSlowRange?: number; baseTurnRate?: number
  } | null
  segments: Array<{
    x: number; y: number; angle: number; open: boolean
    openAt: number; openUntil: number; firingUntil: number
  }>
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

export function createExoMechState(role: ExoMechRole, difficultyId = 'normal'): ExoMechState {
  return {
    role, difficultyId, withdrawn: true, berserk: false, combined: false,
    otherMechActive: false, allThreeActive: false, lastMechAlive: false,
    twinsActive: false, enraged: false, time: 0,
    attackTimer: role === 'ares' ? 0.9 : role === 'thanatos' ? 2 : 1.5,
    attackIndex: 0, specialAttackTimer: role === 'thanatos' ? 6
      : role === 'artemis' ? 6.25 : 6.5, specialAttackIndex: 0,
    aresWeaponTimers: null, aresOverloadCooldown: 10, aresOverloadRunning: false,
    aresEnragePending: false,
    comboChargesRemaining: 0, comboReturnTarget: null, gammaVulnerableUntil: 0,
    relocationOffsetX: 0, relocationOffsetY: 0, relocationTimer: 0, enrageParticleTimer: 0,
    thanatosSequence: null,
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

function updateAresLaserSweep(attack: BossTelegraphAttack, enemy: Enemy): void {
  const sweep = attack.aresLaserSweep
  if (!sweep || !enemy.arenaBounds) return
  const delta = Math.atan2(
    Math.sin(sweep.targetAngle - sweep.startAngle),
    Math.cos(sweep.targetAngle - sweep.startAngle)
  )
  let angle = sweep.startAngle
  if (attack.hasTriggered) {
    const elapsed = attack.activeTimer
    if (elapsed < sweep.sweepDuration) {
      const progress = Math.max(0, elapsed / Math.max(0.001, sweep.sweepDuration))
      const eased = progress * progress * (3 - 2 * progress)
      angle = sweep.startAngle + delta * eased
    } else if (elapsed < sweep.sweepDuration + sweep.holdDuration) {
      angle = sweep.targetAngle
    } else {
      const returnElapsed = elapsed - sweep.sweepDuration - sweep.holdDuration
      const progress = Math.max(0, Math.min(1, returnElapsed / Math.max(0.001, sweep.returnDuration)))
      const eased = progress * progress * (3 - 2 * progress)
      angle = sweep.targetAngle - delta * eased
    }
  }
  attack.angle = angle
  const length = Math.hypot(enemy.arenaBounds.width, enemy.arenaBounds.height) * 1.2
  attack.gridLines = [{
    x1: attack.x, y1: attack.y,
    x2: attack.x + Math.cos(angle) * length,
    y2: attack.y + Math.sin(angle) * length,
    width: 19, color: '#F87171'
  }]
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
    splitAfter?: number
    splitSpeed?: number
    projectileSpeed?: number
    homingStopDistance?: number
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
    projectileSplitAfter: projectileType === 'plasma_core' ? (options.splitAfter ?? 2) : undefined,
    projectileSplitCount: projectileType === 'plasma_core' ? (options.splitCount ?? (s.berserk ? 8 : 4)) : undefined,
    projectileSplitSpeed: projectileType === 'plasma_core' ? (options.splitSpeed ?? 190) : undefined,
    projectileSpeed: options.projectileSpeed,
    projectileHomingStopDistance: options.homingStopDistance,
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

function teslaChain(
  enemy: Enemy,
  target: Vector2,
  warning: number,
  options: {
    count?: number
    activeDuration?: number
    snapArcs?: boolean
    snapDistanceTiles?: number
  } = {}
): void {
  const s = enemy.exoMech!
  const b = enemy.arenaBounds!
  const radius = Math.min(b.width, b.height) * 0.18
  const count = options.count ?? (s.allThreeActive ? 3 : 4)
  const nodes = Array.from({ length: count }, (_, i) => {
    const angle = s.time * 0.35 + i * Math.PI * 2 / count
    const point = clampPoint({
      x: target.x + Math.cos(angle) * radius,
      y: target.y + Math.sin(angle) * radius
    }, b, 12)
    return { ...point, angle }
  })
  const snapDistance = (options.snapDistanceTiles ?? 60) * 16
  const distanceForSnap = nodes.some((node, index) => {
    const next = nodes[(index + 1) % nodes.length]
    return Math.hypot(next.x - node.x, next.y - node.y) > snapDistance
  })
  const snapArcs = options.snapArcs || distanceForSnap
  const lines = snapArcs ? [] : nodes.map((node, index) => {
    const next = nodes[(index + 1) % nodes.length]
    return { x1: node.x, y1: node.y, x2: next.x, y2: next.y, width: 21, color: '#7DD3FC' }
  })
  const attackId = `exo_ares_tesla_${s.attackIndex}_${s.time}`
  const activeDuration = options.activeDuration ?? 2
  const normalOrbitSpeed = s.enraged ? 2.5
    : s.lastMechAlive ? 1.8 : s.berserk ? 1.4 : s.allThreeActive ? 0.7 : 1
  const orbitSpeed = snapArcs ? normalOrbitSpeed * 0.5 : normalOrbitSpeed
  for (const [index, node] of nodes.entries()) {
    enemy.projectiles.push({
      x: node.x, y: node.y, width: 22, height: 22, speed: 0,
      direction: { x: 0, y: 0 }, damage: 0, color: '#7DD3FC',
      lifetime: 0, maxLifetime: warning + activeDuration,
      exoProjectileType: 'tesla_sphere', teslaCenterX: target.x, teslaCenterY: target.y,
      teslaOrbitAngle: node.angle, teslaOrbitRadius: radius,
      teslaOrbitSpeed: orbitSpeed,
      teslaAttackId: attackId,
      teslaSpawnDelay: index * activeDuration / nodes.length,
      teslaElapsed: 0,
      teslaLaunched: false
    })
  }
  enemy.telegraphs.push({
    id: attackId,
    kind: 'cosmic_laser_walls', x: target.x, y: target.y, radius: 10,
    gridLines: lines, subTargets: nodes.map((node) => ({ ...node, radius: 32 })),
    chargeTimer: 0, chargeDuration: warning, activeTimer: 0,
    activeDuration, damage: enemy.damage,
    warningLabel: snapArcs ? 'ARES // SNAPPED TESLA DISCHARGE' : 'ARES // FOUR-SPHERE TESLA CHAIN',
    wikiSoundCharge: 'ares_tesla_charge',
    accentPrimary: '#7DD3FC', accentSecondary: '#FFFFFF',
    hasTriggered: false, hasDamagedPlayer: false
  })
}

function updateWeapons(enemy: Enemy, dt: number): void {
  const s = enemy.exoMech!
  for (let i = enemy.telegraphs.length - 1; i >= 0; i--) {
    const t = enemy.telegraphs[i]
    if (t.aresLaserSweep) updateAresLaserSweep(t, enemy)
    if (!t.hasTriggered) {
      if (s.role === 'ares' && t.warningLabel?.startsWith('ARES //')) {
        t.pulseTimer = (t.pulseTimer ?? 0) - dt
        if (t.pulseTimer <= 0) {
          t.pulseTimer = 0.11
          const color = t.warningLabel.includes('TESLA') ? '#67E8F9'
            : t.warningLabel.includes('PLASMA') ? '#FDBA74'
              : t.warningLabel.includes('GAUSS') ? '#86EFAC' : '#F87171'
          for (let particle = 0; particle < 3; particle++) {
            pushParticle(enemy, particle % 2 ? 'orb' : 'spark',
              Math.random() * Math.PI * 2, 22 + Math.random() * 38, 0.24 + Math.random() * 0.18,
              1.6 + Math.random() * 1.7, { x: t.x, y: t.y })
            s.particles[s.particles.length - 1].color = color
          }
        }
      }
      if (t.warningLabel?.includes('GAMMA') && enemy.target?.isAlive) {
        const locked = enemy.target.getCenter()
        const head = enemy.getCenter()
        const dx = locked.x - head.x
        const dy = locked.y - head.y
        const radius = thanatosSlowRadiusTiles(s) * 16
        const looseness = Math.max(0, 1 - Math.hypot(dx, dy) / radius) * 110
        t.x = locked.x + Math.sin(s.time * 3.2) * looseness
        t.y = locked.y + Math.cos(s.time * 2.7) * looseness * 0.7
        const arm = 40 + looseness * 0.65
        t.gridLines = [
          { x1: t.x - arm, y1: t.y, x2: t.x + arm, y2: t.y, width: 10, color: '#67E8F9' },
          { x1: t.x, y1: t.y - arm, x2: t.x, y2: t.y + arm, width: 10, color: '#67E8F9' },
          { x1: head.x, y1: head.y, x2: t.x, y2: t.y, width: 5, color: '#67E8F9' }
        ]
      }
      t.chargeTimer += dt
      if (t.chargeTimer >= t.chargeDuration) {
        t.hasTriggered = true
        if (t.warningLabel?.includes('GAMMA')) {
          t.gridLines = []
          t.pulseTimer = 0
        }
        burst(enemy, 5, 0.5, { x: t.x, y: t.y })
      }
    }
    if (t.hasTriggered) {
      t.activeTimer += dt
      if (t.aresLaserSweep) updateAresLaserSweep(t, enemy)
      if (t.warningLabel?.includes('GAMMA') && enemy.arenaBounds) {
        const pulseInterval = thanatosGammaPulseInterval(s)
        const pulsePhase = t.activeTimer % pulseInterval
        t.gridLines = pulsePhase < 0.22
          ? thanatosGammaLines(enemy.arenaBounds, { x: t.x, y: t.y }, thanatosGammaGapTiles(s))
          : []
      }
      if (t.kind === 'bullet_hell' && t.projectileLanes) {
        while (
          (t.pulseCount ?? 0) < t.projectileLanes.length &&
          t.activeTimer >= t.projectileLanes[t.pulseCount ?? 0].delay
        ) {
          const lane = t.projectileLanes[t.pulseCount ?? 0]
          const projectile: EnemyProjectile = {
            x: lane.x, y: lane.y, width: 14, height: 12,
            speed: t.projectileSpeed ?? (t.exoProjectileType === 'gauss_nuke' ? 205 : s.berserk ? 340 : 265),
            direction: { x: lane.directionX, y: lane.directionY },
            damage: Math.round(enemy.damage * 0.72), color: EXO_MECH_SPECS[s.role].color,
            lifetime: 0, maxLifetime: 4.2,
            exoProjectileType: t.exoProjectileType,
            splitAfter: t.projectileSplitAfter,
            splitCount: t.projectileSplitCount,
            splitSpeed: t.projectileSplitSpeed,
            homingTurnRate: t.exoProjectileType === 'plasma_rocket' ? 1.7 :
              t.exoProjectileType === 'gauss_nuke' ? 1.2 : undefined,
            homingRemaining: t.exoProjectileType === 'plasma_rocket' ? 999 :
              t.exoProjectileType === 'gauss_nuke' ? 999 : undefined,
            homingStopDistance: t.exoProjectileType === 'plasma_rocket' ? 240 :
              t.exoProjectileType === 'gauss_nuke' ? (t.projectileHomingStopDistance ?? 320) : undefined,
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
        if (s.role === 'ares' && t.warningLabel?.includes('EXO OVERLOAD BEAM')) {
          const spinScale = s.enraged ? 1.45 : s.lastMechAlive ? 1.25 : s.berserk ? 1.1 : 1
          const direction = Math.sign(t.turnRate ?? 1) || 1
          t.turnAcceleration = direction * 0.09 * spinScale
          t.maxTurnRate = 1.08 * spinScale
        }
        const direction = Math.sign(t.turnRate ?? t.turnAcceleration ?? 1) || 1
        const maxTurnRate = Math.abs(t.maxTurnRate ?? (t.locksMovement ? 0.72 : 0.68))
        const currentRate = Math.abs(t.turnRate ?? 0.36)
        const acceleration = Math.abs(t.turnAcceleration ?? 0)
        t.turnRate = direction * Math.min(maxTurnRate, currentRate + acceleration * dt)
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
        chargeTimer: 0, chargeDuration: 0.38, activeTimer: 0, activeDuration: 0.3,
        damage: Math.round(enemy.damage * 1.1), warningLabel: 'ARES // GAUSS NUKE SHOCKWAVE',
        wikiSoundTrigger: 'ares_gauss_explosion',
        accentPrimary: '#86EFAC', accentSecondary: '#FFF7ED',
        hasTriggered: false, hasDamagedPlayer: false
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
    if (p.acceleration) p.speed += p.acceleration * dt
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
    if (p.exoProjectileType === 'plasma_rocket') {
      let separateX = 0
      let separateY = 0
      for (const other of enemy.projectiles) {
        if (other === p || other.exoProjectileType !== 'plasma_rocket') continue
        const dx = p.x - other.x
        const dy = p.y - other.y
        const distance = Math.hypot(dx, dy)
        if (distance > 0 && distance < 48) {
          const weight = (48 - distance) / 48 / distance
          separateX += dx * weight
          separateY += dy * weight
        }
      }
      const separation = Math.hypot(separateX, separateY)
      if (separation > 0.001) {
        p.direction.x = p.direction.x * 0.86 + separateX / separation * 0.14
        p.direction.y = p.direction.y * 0.86 + separateY / separation * 0.14
        const length = Math.hypot(p.direction.x, p.direction.y) || 1
        p.direction.x /= length
        p.direction.y /= length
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
    } else if (
      p.teslaAttackId &&
      p.teslaOrbitAngle !== undefined &&
      p.teslaCenterX !== undefined &&
      p.teslaCenterY !== undefined
    ) {
      const attack = enemy.telegraphs.find((telegraph) => telegraph.id === p.teslaAttackId)
      if (attack?.hasTriggered) {
        p.teslaElapsed = (p.teslaElapsed ?? 0) + dt
        p.teslaLaunched = p.teslaElapsed >= (p.teslaSpawnDelay ?? 0)
        if (p.teslaLaunched) {
          p.teslaOrbitAngle += (p.teslaOrbitSpeed ?? 1) * dt
          p.x = p.teslaCenterX + Math.cos(p.teslaOrbitAngle) * (p.teslaOrbitRadius ?? 0)
          p.y = p.teslaCenterY + Math.sin(p.teslaOrbitAngle) * (p.teslaOrbitRadius ?? 0)
        }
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
          acceleration: 105,
          direction: { x: Math.cos(angle), y: Math.sin(angle) },
          damage: Math.round(p.damage * 0.55), color: '#FDBA74',
          lifetime: 0, maxLifetime: 2.7
        })
      }
      burst(enemy, 18, 0.65, { x: p.x, y: p.y })
      enemy.projectiles.splice(i, 1)
      continue
    }
    const outsideArena = p.x < b.left - 80 || p.x > b.left + b.width + 80 ||
      p.y < b.top - 80 || p.y > b.top + b.height + 80
    if (outsideArena && p.exoProjectileType === 'gauss_nuke') {
      p.detonationRequested = true
      p.x = Math.max(b.left, Math.min(b.left + b.width, p.x))
      p.y = Math.max(b.top, Math.min(b.top + b.height, p.y))
      continue
    }
    if (outsideArena && p.exoProjectileType === 'plasma_core' && !p.splitDone) {
      p.lifetime = Math.max(p.lifetime, p.splitAfter ?? 2)
      p.x = Math.max(b.left, Math.min(b.left + b.width, p.x))
      p.y = Math.max(b.top, Math.min(b.top + b.height, p.y))
      continue
    }
    if (p.lifetime >= p.maxLifetime || outsideArena) enemy.projectiles.splice(i, 1)
  }
  const teslaTelegraph = enemy.telegraphs.find((telegraph) =>
    telegraph.warningLabel?.includes('TESLA')
  )
  if (teslaTelegraph?.hasTriggered) {
    const spheres = enemy.projectiles.filter((projectile) =>
      projectile.exoProjectileType === 'tesla_sphere' &&
      projectile.teslaAttackId === teslaTelegraph.id &&
      projectile.teslaLaunched
    )
    teslaTelegraph.subTargets = spheres.map((sphere) => ({
      x: sphere.x, y: sphere.y, radius: 32
    }))
    if (teslaTelegraph.gridLines?.length) {
      teslaTelegraph.gridLines = spheres.map((sphere, index) => {
        const next = spheres[(index + 1) % spheres.length]
        return {
          x1: sphere.x, y1: sphere.y, x2: next.x, y2: next.y,
          width: 21, color: '#7DD3FC'
        }
      })
    }
  }
}

function aresAim(at: Vector2, target: Vector2, enemy: Enemy, leadSeconds: number): number {
  const velocity = enemy.target?.velocity ?? { x: 0, y: 0 }
  const predicted = {
    x: target.x + velocity.x * leadSeconds,
    y: target.y + velocity.y * leadSeconds
  }
  return Math.atan2(predicted.y - at.y, predicted.x - at.x)
}

function aresCooldown(
  weapon: keyof NonNullable<ExoMechState['aresWeaponTimers']>,
  state: ExoMechState
): number {
  const base = { laser: 7.5, tesla: 3.5, plasma: 3.5, gauss: 12.5 }[weapon]
  const speed = state.enraged
    ? weapon === 'gauss' ? 0.05 : 0.1
    : weapon === 'gauss'
      ? state.lastMechAlive ? 0.1 : state.berserk ? 0.15 : 1
      : weapon === 'laser'
        ? state.lastMechAlive ? 0.3 : state.berserk ? 0.5 : 1
        : state.lastMechAlive ? 0.4 : state.berserk ? 0.7 : 1
  return base * speed
}

function aresPredictiveLead(
  weapon: keyof NonNullable<ExoMechState['aresWeaponTimers']>,
  state: ExoMechState
): number {
  const base = { laser: 0, tesla: 1.2, plasma: 0.8, gauss: 0.35 }[weapon]
  const phaseFactor = weapon === 'tesla' && state.lastMechAlive ? 1.5
    : state.allThreeActive ? 0.25 : state.twinsActive ? 0.5 : 1
  return base * phaseFactor
}

function aresLaserCannon(enemy: Enemy, origin: Vector2, targetAngle: number): void {
  const s = enemy.exoMech!
  const startAngle = s.aresLaserAlternate ? 0 : Math.PI / 2
  s.aresLaserAlternate = !s.aresLaserAlternate
  const stateSpeed = s.enraged ? 0.55 : s.lastMechAlive ? 0.7 : s.berserk ? 0.85 : 1
  const twinSlowdown = s.twinsActive ? 2 : 1
  const sweepDuration = twinSlowdown * stateSpeed
  const holdDuration = 0.24
  const returnDuration = 0.42 * twinSlowdown * stateSpeed
  const attack: BossTelegraphAttack = {
    id: `exo_ares_exothermal_${s.attackIndex}_${s.time}`,
    kind: 'cosmic_laser_walls',
    x: origin.x, y: origin.y, radius: 10,
    angle: startAngle, beamCount: 1,
    chargeTimer: 0, chargeDuration: 2.4, activeTimer: 0,
    activeDuration: sweepDuration + holdDuration + returnDuration,
    damage: enemy.damage,
    warningLabel: 'ARES // EXOTHERMAL LASER SWEEP',
    wikiSoundCharge: 'ares_laser_charge',
    wikiSoundTrigger: 'ares_laser_fire',
    wikiSoundDelay: 0.73,
    accentPrimary: '#F87171', accentSecondary: '#FFF7ED',
    hasTriggered: false, hasDamagedPlayer: false,
    aresLaserSweep: { startAngle, targetAngle, sweepDuration, holdDuration, returnDuration }
  }
  updateAresLaserSweep(attack, enemy)
  enemy.telegraphs.push(attack)
}

function updateAresAttacks(enemy: Enemy, dt: number, target: Vector2): void {
  const s = enemy.exoMech!
  const at = enemy.getCenter()
  const distanceFromPlayer = Math.hypot(target.x - at.x, target.y - at.y)
  if (distanceFromPlayer > 155 * 16) {
    s.enraged = true
    s.aresEnragePending = true
  }
  enemy.isEnraged = s.enraged || s.berserk
  enemy.damageReduction = s.enraged ? 0.85 : 0.35
  s.enrageParticleTimer -= dt
  if ((s.enraged || s.aresOverloadRunning) && s.enrageParticleTimer <= 0) {
    const center = enemy.getCenter()
    for (let i = 0; i < 3; i++) {
      pushParticle(
        enemy, 'orb', -Math.PI / 2 + (Math.random() - 0.5) * 0.8,
        34 + Math.random() * 38, 0.5 + Math.random() * 0.35,
        2 + Math.random() * 2, { x: center.x + (Math.random() - 0.5) * enemy.width, y: center.y }
      )
      s.particles[s.particles.length - 1].color = s.enraged ? '#FF684F' : '#FDBA74'
    }
    const armPoints = [
      { x: center.x - enemy.width * 0.57, y: center.y - enemy.height * 0.5 },
      { x: center.x - enemy.width * 0.57, y: center.y + enemy.height * 0.5 },
      { x: center.x + enemy.width * 0.57, y: center.y + enemy.height * 0.5 },
      { x: center.x + enemy.width * 0.57, y: center.y - enemy.height * 0.5 }
    ]
    for (const [index, origin] of armPoints.entries()) {
      pushParticle(enemy, 'spark', -Math.PI / 2 + (Math.random() - 0.5) * 1.1,
        28 + Math.random() * 42, 0.35 + Math.random() * 0.25, 1.7 + Math.random() * 1.2, origin)
      s.particles[s.particles.length - 1].color = s.enraged
        ? index % 2 ? '#FF684F' : '#FCA5A5'
        : '#FDE68A'
    }
    s.enrageParticleTimer = 0.16
  }
  if (!s.aresWeaponTimers) {
    s.aresWeaponTimers = { laser: 7.5, tesla: 1.33, plasma: 4.33, gauss: 12.5 }
  }
  if (s.entranceRotorPending) {
    const center = { x: enemy.arenaBounds!.left + enemy.arenaBounds!.width / 2,
      y: enemy.arenaBounds!.top + enemy.arenaBounds!.height / 2 }
    rotatingCross(enemy, center, 2.5, 4.2, Math.PI / 8, {
      beamCount: 8, turnRate: 0.4, turnAcceleration: 0.05,
      lockMovement: true, chargeCue: 'ares_circle_laser_start',
      warningLabel: 'ARES // CENTER-LOCKED ROTOR'
    })
    s.entranceRotorPending = false
    burst(enemy, 82, 1.15, at)
  }

  const overloadTelegraph = enemy.telegraphs.some((telegraph) =>
    telegraph.warningLabel?.includes('EXO OVERLOAD BEAM')
  )
  if (s.aresOverloadRunning && !overloadTelegraph) {
    s.aresOverloadRunning = false
    s.aresOverloadCooldown = s.lastMechAlive ? 7 : 10
  }
  if (s.berserk && !s.aresOverloadRunning) {
    s.aresOverloadCooldown -= dt * (s.enraged ? 4 / 3 : 1)
    if (s.aresOverloadCooldown <= 0) {
      const direction = Math.random() < 0.5 ? -1 : 1
      enemy.projectiles = []
      if (s.aresEnragePending) {
        s.enraged = false
        s.aresEnragePending = false
      }
      enemy.isEnraged = true
      const bounds = enemy.arenaBounds!
      const center = { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 }
      const overloadWarning = ({ easy: 2.5, normal: 2, hard: 1.75, expert: 1.5 } as Record<string, number>)[s.difficultyId] ?? 2
      const spinScale = s.enraged ? 1.45 : s.lastMechAlive ? 1.25 : s.berserk ? 1.1 : 1
      rotatingCross(enemy, center, overloadWarning, 10, Math.PI / 8, {
        beamCount: ({ easy: 6, normal: 8, hard: 9, expert: 10 } as Record<string, number>)[s.difficultyId] ?? 8,
        turnRate: direction * 0.16 * spinScale,
        turnAcceleration: direction * 0.09 * spinScale,
        maxTurnRate: 1.08 * spinScale,
        lockMovement: true,
        chargeCue: 'ares_circle_laser_start',
        warningLabel: 'ARES // EXO OVERLOAD BEAM'
      })
      s.aresOverloadRunning = true
      s.aresWeaponTimers.laser = 0.7
      burst(enemy, 38, 0.95, at)
      return
    }
  }

  const overloadActive = s.aresOverloadRunning
  const mounts = {
    laser: { x: at.x - enemy.width * 0.57, y: at.y - enemy.height * 0.5 },
    tesla: { x: at.x - enemy.width * 0.57, y: at.y + enemy.height * 0.5 },
    plasma: { x: at.x + enemy.width * 0.57, y: at.y + enemy.height * 0.5 },
    gauss: { x: at.x + enemy.width * 0.57, y: at.y - enemy.height * 0.5 }
  }
  for (const weapon of ['laser', 'tesla', 'plasma', 'gauss'] as const) {
    if (weapon === 'gauss' && overloadActive) continue
    s.aresWeaponTimers[weapon] -= dt
    if (s.aresWeaponTimers[weapon] > 0) continue
    const origin = mounts[weapon]
    const lead = aresPredictiveLead(weapon, s)
    const aim = aresAim(origin, target, enemy, lead)
    if (weapon === 'laser') {
      if (overloadActive) {
        const count = s.enraged ? 9 : s.lastMechAlive ? 3 : 2
        markedVolley(enemy, origin, aim, count, 0.34, 'pulse', {
          spacing: count > 1 ? 0.8 / (count - 1) : 0.2,
          spread: s.enraged ? 0.12 : 0.05,
          projectileSpeed: s.enraged ? 470 : s.lastMechAlive ? 390 : s.berserk ? 340 : 310,
          triggerCue: 'ares_laser_fire',
          warningLabel: 'ARES // RED OVERLOAD PULSE'
        })
        s.aresWeaponTimers.laser = 1.15
      } else {
        aresLaserCannon(enemy, origin, aim)
        s.aresWeaponTimers.laser = aresCooldown('laser', s)
      }
    } else if (weapon === 'tesla') {
      const count = s.enraged ? 6 : s.berserk ? 5 : s.twinsActive ? 3 : 4
      const snapDistanceTiles = ({ easy: 60, normal: 75, hard: 80, expert: 85 } as Record<string, number>)[s.difficultyId] ?? 75
      teslaChain(enemy, target, 2.4, {
        count,
        activeDuration: overloadActive ? 2.4 : 2,
        snapArcs: overloadActive,
        snapDistanceTiles
      })
      s.aresWeaponTimers.tesla = overloadActive ? 2 : aresCooldown('tesla', s)
    } else if (weapon === 'plasma') {
      const shotCount = s.lastMechAlive ? 3 : 2
      const splitCount = s.otherMechActive || overloadActive ? 4 : 8
      const plasmaSpeedScale = s.enraged ? 1.55 : s.lastMechAlive ? 1.35
        : s.berserk ? 1.2 : s.allThreeActive ? 0.8 : 1
      markedVolley(enemy, origin, aim, shotCount, 2.4, 'plasma_core', {
        spacing: shotCount === 3 ? 1 : 2,
        splitCount, splitAfter: 2, splitSpeed: Math.round(190 * plasmaSpeedScale),
        projectileSpeed: Math.round(275 * plasmaSpeedScale),
        chargeCue: 'ares_plasma_charge',
        warningLabel: 'ARES // PLASMA CANNON'
      })
      s.aresWeaponTimers.plasma = overloadActive ? 2 : aresCooldown('plasma', s)
    } else {
      const nukeSpeed = Math.round(210 * (s.enraged ? 1.6 : s.lastMechAlive ? 1.35
        : s.berserk ? 1.2 : s.allThreeActive ? 0.8 : 1))
      const nukeStopTiles = ({ easy: 20, normal: 18.75, hard: 18.125, expert: 17.5 } as Record<string, number>)[s.difficultyId] ?? 18.75
      markedVolley(enemy, origin, aim, 1, s.enraged ? 1.8 : 3.6, 'gauss_nuke', {
        chargeCue: 'ares_gauss_charge',
        warningLabel: 'ARES // GAUSS NUKE LOCK',
        projectileSpeed: nukeSpeed,
        homingStopDistance: nukeStopTiles * 16
      })
      s.aresWeaponTimers.gauss = s.enraged ? 3 : 6
    }
    s.attackIndex++
  }
}

function thanatosShotCount(s: ExoMechState): number {
  return ({ easy: 20, normal: 25, hard: 28, expert: 30 } as Record<string, number>)[s.difficultyId] ?? 25
}

function thanatosSlowRadiusTiles(s: ExoMechState): number {
  const normalRadius = ({ easy: 62.5, normal: 50, hard: 43.75, expert: 37.5 } as Record<string, number>)[s.difficultyId] ?? 50
  const lastRadius = ({ easy: 37.5, normal: 30, hard: 26.25, expert: 22.5 } as Record<string, number>)[s.difficultyId] ?? 30
  return s.lastMechAlive ? lastRadius : normalRadius
}

function thanatosVulnerabilityDuration(s: ExoMechState): number {
  return s.lastMechAlive ? 1 : s.berserk ? 2 : 3
}

function startThanatosSequence(
  enemy: Enemy,
  kind: ThanatosSequenceState['kind'],
  count: number,
  interval: number,
  followUpCount = 0
): void {
  const s = enemy.exoMech!
  const minClosed = s.berserk ? 1 : s.difficultyId === 'easy' ? 3 : 2
  const stride = Math.max(minClosed + 1, Math.floor(s.segments.length / count))
  const maxConcurrent = s.berserk ? count
    : s.allThreeActive ? 1
      : s.otherMechActive ? Math.max(4, Math.ceil(count / 2)) : count
  s.thanatosSequence = {
    kind, startedAt: s.time, interval, count, fired: 0,
    cursor: Math.floor(Math.random() * Math.max(1, s.segments.length)),
    stride, vulnerableDuration: thanatosVulnerabilityDuration(s),
    maxConcurrent, finishAt: s.time + 0.78, followUpCount
  }
}

function fireThanatosSegmentShot(enemy: Enemy, target: Vector2, sequence: ThanatosSequenceState): boolean {
  const s = enemy.exoMech!
  const segments = s.segments
  const bounds = enemy.arenaBounds!
  const inRange = segments.filter((segment) =>
    Math.hypot(target.x - segment.x, target.y - segment.y) <= 150 * 16
  )
  if (!inRange.length) return false
  const firingCount = segments.filter((segment) => segment.firingUntil > s.time).length
  if (firingCount >= sequence.maxConcurrent) return false

  let segment: typeof segments[number] | undefined
  for (let tries = 0; tries < segments.length; tries++) {
    const candidateIndex = sequence.cursor % segments.length
    sequence.cursor = (candidateIndex + sequence.stride) % segments.length
    const candidate = segments[candidateIndex]
    if (!candidate || candidate.firingUntil > s.time) continue
    if (Math.hypot(target.x - candidate.x, target.y - candidate.y) > 150 * 16) continue
    segment = candidate
    break
  }
  if (!segment) return false

  const velocity = enemy.target?.velocity ?? { x: 0, y: 0 }
  const lead = s.lastMechAlive ? 0.9 : 0.6
  const ahead = { x: target.x + velocity.x * lead, y: target.y + velocity.y * lead }
  const behind = { x: target.x - velocity.x * lead, y: target.y - velocity.y * lead }
  const directAngle = Math.atan2(target.y - segment.y, target.x - segment.x)
  const directions = sequence.kind === 'charge' || sequence.kind === 'charge-followup'
    ? [directAngle]
    : [
        Math.atan2(ahead.y - segment.y, ahead.x - segment.x),
        ...(!s.allThreeActive ? [Math.atan2(behind.y - segment.y, behind.x - segment.x)] : []),
        ...(s.berserk ? [directAngle] : [])
      ]
  const range = Math.hypot(bounds.width, bounds.height) * 1.2
  const gridLines = directions.map((angle) => ({
    x1: segment!.x, y1: segment!.y,
    x2: segment!.x + Math.cos(angle) * range,
    y2: segment!.y + Math.sin(angle) * range,
    width: 13, color: '#F87171'
  }))
  const warning = 0.6
  segment.openAt = s.time
  segment.openUntil = s.time + warning + sequence.vulnerableDuration
  segment.firingUntil = s.time + warning + 0.18
  segment.open = true
  enemy.telegraphs.push({
    id: `exo_thanatos_${sequence.kind}_${s.attackIndex}_${sequence.fired}_${s.time}`,
    kind: 'cosmic_laser_walls',
    x: segment.x, y: segment.y, radius: 14,
    gridLines,
    chargeTimer: 0, chargeDuration: warning, activeTimer: 0, activeDuration: 0.18,
    damage: enemy.damage,
    warningLabel: `THANATOS // ${sequence.kind === 'charge' || sequence.kind === 'charge-followup' ? 'CHARGE LASER' : 'VENT LASER'} ${sequence.fired + 1}`,
    accentPrimary: '#F87171', accentSecondary: '#FFFFFF',
    hasTriggered: false, hasDamagedPlayer: false
  })
  sequence.fired++
  sequence.finishAt = s.time + warning + 0.18
  return true
}

function updateThanatosSequence(enemy: Enemy, target: Vector2): boolean {
  const s = enemy.exoMech!
  const sequence = s.thanatosSequence
  if (!sequence) return false

  const dueShots = Math.floor(
    ((s.time - sequence.startedAt) + 1e-8) / Math.max(0.001, sequence.interval)
  )
  while (sequence.fired < Math.min(sequence.count, dueShots)) {
    if (!fireThanatosSegmentShot(enemy, target, sequence)) break
  }
  if (sequence.fired < sequence.count) return true
  if (s.time < sequence.finishAt) return true

  if (sequence.kind === 'charge' && sequence.followUpCount > 0) {
    const followUpCount = sequence.followUpCount
    startThanatosSequence(enemy, 'charge-followup', followUpCount, 0.05)
    s.thanatosSequence!.cursor = sequence.cursor
    return true
  }
  if (sequence.kind === 'initial') {
    s.specialAttackIndex = 1
    s.attackTimer = 1.6
  } else if (sequence.kind === 'vent') {
    s.attackTimer = s.lastMechAlive ? 4.5 : s.berserk ? 5 : 6.4
  }
  s.thanatosSequence = null
  return true
}

function startThanatosCharge(enemy: Enemy, target: Vector2): void {
  const s = enemy.exoMech!
  const at = enemy.getCenter()
  const aim = Math.atan2(target.y - at.y, target.x - at.x)
  const end = clampPoint({
    x: at.x + Math.cos(aim) * enemy.arenaBounds!.width * 0.75,
    y: at.y + Math.sin(aim) * enemy.arenaBounds!.height * 0.75
  }, enemy.arenaBounds!, enemy.width)
  const accelerationDuration = s.lastMechAlive ? 3 : s.berserk ? 4 : 6
  const decelerationDuration = s.lastMechAlive ? 0.5 : s.berserk ? 0.67 : 1
  const travelDistance = Math.hypot(end.x - at.x, end.y - at.y)
  s.dash = {
    x: at.x, y: at.y,
    dx: Math.cos(aim) * travelDistance, dy: Math.sin(aim) * travelDistance,
    angle: aim, elapsed: 0, warning: 0.6, duration: 7, chargeCurve: true,
    accelerationDuration, decelerationDuration,
    turnSlowRange: (s.lastMechAlive ? 10 : 15) * 16, baseTurnRate: 2.4
  }
  beam(enemy, at, aim, 0.6, 7, 20, { label: 'THANATOS // SEVEN-SECOND SEGMENT CHARGE' })
  const count = thanatosShotCount(s)
  startThanatosSequence(enemy, 'charge', count, 0.05, Math.min(5, Math.ceil(count * 0.2)))
}

function thanatosGammaGapTiles(s: ExoMechState): number {
  return ({ easy: 20, normal: 18, hard: 16, expert: 16 } as Record<string, number>)[s.difficultyId] ?? 18
}

function thanatosGammaPulseInterval(s: ExoMechState): number {
  return s.difficultyId === 'hard' || s.difficultyId === 'expert' ? 1.33 : 2.67
}

function thanatosGammaLines(
  bounds: BossArenaBounds,
  center: Vector2,
  gapTiles: number
): NonNullable<BossTelegraphAttack['gridLines']> {
  const gap = gapTiles * 8
  const offset = 7 * 16
  const lines: NonNullable<BossTelegraphAttack['gridLines']> = []
  for (const y of [center.y - offset, center.y + offset]) {
    lines.push(
      { x1: bounds.left, y1: y, x2: center.x - gap, y2: y, width: 15, color: '#22D3EE' },
      { x1: center.x + gap, y1: y, x2: bounds.left + bounds.width, y2: y, width: 15, color: '#22D3EE' }
    )
  }
  for (const x of [center.x - offset, center.x + offset]) {
    lines.push(
      { x1: x, y1: bounds.top, x2: x, y2: center.y - gap, width: 15, color: '#22D3EE' },
      { x1: x, y1: center.y + gap, x2: x, y2: bounds.top + bounds.height, width: 15, color: '#22D3EE' }
    )
  }
  return lines.filter((line) => Math.hypot(line.x2 - line.x1, line.y2 - line.y1) > 5)
}

function startThanatosGamma(enemy: Enemy): void {
  const s = enemy.exoMech!
  const target = enemy.target!.getCenter()
  const telegraph: BossTelegraphAttack = {
    id: `exo_thanatos_gamma_${s.attackIndex}_${s.time}`,
    kind: 'cosmic_laser_walls', x: target.x, y: target.y, radius: 24,
    gridLines: [
      { x1: target.x - 150, y1: target.y, x2: target.x + 150, y2: target.y, width: 10, color: '#67E8F9' },
      { x1: target.x, y1: target.y - 150, x2: target.x, y2: target.y + 150, width: 10, color: '#67E8F9' },
      { x1: enemy.getCenter().x, y1: enemy.getCenter().y, x2: target.x, y2: target.y, width: 5, color: '#67E8F9' }
    ],
    chargeTimer: 0, chargeDuration: 3, activeTimer: 0, activeDuration: 3,
    damage: enemy.damage, warningLabel: 'THANATOS // GAMMA DISINTEGRATION BEAM',
    accentPrimary: '#22D3EE', accentSecondary: '#FFFFFF',
    hasTriggered: false, hasDamagedPlayer: false
  }
  enemy.telegraphs.push(telegraph)
  s.gammaVulnerableUntil = s.time + 6
  burst(enemy, 34, 1.05)
}

function updateThanatosAttacks(enemy: Enemy, dt: number, target: Vector2): void {
  const s = enemy.exoMech!
  s.attackTimer -= dt
  if (s.thanatosSequence) {
    updateThanatosSequence(enemy, target)
    return
  }
  if (s.specialAttackIndex === 0) {
    s.specialAttackTimer -= dt
    if (s.specialAttackTimer > 0) return
    const count = thanatosShotCount(s)
    startThanatosSequence(enemy, 'initial', count, 1.5 / count)
    return
  }
  if (s.dash) return
  if (s.attackTimer > 0) return
  s.attackIndex++
  if (s.berserk && s.specialAttackIndex % 2 === 1) {
    startThanatosGamma(enemy)
    s.specialAttackIndex++
    s.attackTimer = 6.05
    return
  }
  if (!s.allThreeActive) {
    startThanatosCharge(enemy, target)
    s.specialAttackIndex++
    s.attackTimer = 7.2
  } else {
    const count = thanatosShotCount(s)
    startThanatosSequence(enemy, 'vent', count, 0.05)
    s.specialAttackIndex++
  }
}

function startApolloCharge(enemy: Enemy, target: Vector2, index: number): void {
  const s = enemy.exoMech!
  const bounds = enemy.arenaBounds!
  const at = enemy.getCenter()
  const offset = (index - 1) * 90
  const end = clampPoint({
    x: target.x,
    y: target.y + offset
  }, bounds, enemy.width)
  const angle = Math.atan2(end.y - at.y, end.x - at.x)
  s.dash = {
    x: at.x, y: at.y, dx: end.x - at.x, dy: end.y - at.y,
    elapsed: 0, warning: 0.95, duration: 0.72,
    returnTarget: index === 2 ? s.comboReturnTarget ?? undefined : undefined
  }
  if (index === 2) s.comboReturnTarget = null
  beam(enemy, at, angle, 0.95, 0.72, 20, {
    charge: 'twins_dash_telegraph', trigger: 'twins_dash',
    label: `APOLLO // ZIGZAG CHARGE ${index + 1}`
  })
  markedVolley(enemy, end, angle, 8, 0.95, 'pulse', {
    spacing: 0, spread: Math.PI / 4,
    triggerCue: 'apollo_missile_launch',
    warningLabel: `APOLLO // EIGHT-RAY CHARGE BURST ${index + 1}`
  })
}

function relocateTwin(enemy: Enemy, rangeScale: number): void {
  const s = enemy.exoMech!
  s.relocationOffsetX = (Math.random() * 2 - 1) * 3.125 * 16 * rangeScale
  s.relocationOffsetY = (Math.random() * 2 - 1) * 15.625 * 16 * rangeScale
  s.relocationTimer = 2.2 + Math.random() * 1.8
}

function updateTwinAttacks(enemy: Enemy, dt: number, target: Vector2): void {
  const s = enemy.exoMech!
  const at = enemy.getCenter()
  const bounds = enemy.arenaBounds!
  if (s.comboChargesRemaining > 0 && s.role === 'apollo' && !s.dash) {
    const index = 3 - s.comboChargesRemaining
    startApolloCharge(enemy, target, index)
    s.comboChargesRemaining--
    return
  }
  s.attackTimer -= dt
  if (s.allThreeActive) {
    s.specialAttackTimer = Math.max(0.8, s.specialAttackTimer)
  } else {
    s.specialAttackTimer -= dt
  }
  const aim = Math.atan2(target.y - at.y, target.x - at.x)
  const normalInterval = s.allThreeActive ? 1 : s.otherMechActive ? 1
    : s.role === 'artemis' ? 0.58 : 0.67
  if (s.specialAttackTimer <= 0 && !s.allThreeActive) {
    if (s.role === 'artemis') {
      if (s.phaseTwo && s.specialAttackIndex % 2 === 1) {
        const beamOrigin = clampPoint({ x: target.x, y: target.y - bounds.height * 0.28 }, bounds, enemy.width)
        const beamAim = Math.atan2(target.y - beamOrigin.y, target.x - beamOrigin.x)
        rotatingCross(enemy, beamOrigin, 1, 3, beamAim, {
          beamCount: 1, turnRate: Math.PI * 2 / 3, turnAcceleration: 0,
          maxTurnRate: Math.PI * 2 / 3, lockMovement: true,
          triggerCue: 'artemis_spin_beam', warningLabel: 'ARTEMIS // EXOTHERMAL BEAM'
        })
      } else if (s.phaseTwo) {
        const apollo = enemy.sharedHealthPool?.members.find((member) =>
          member.exoMech?.role === 'apollo'
        )?.exoMech
        const chargeComboActive = Boolean(apollo && apollo.comboChargesRemaining > 0)
        const baseCount = s.difficultyId === 'expert' ? 10
          : s.difficultyId === 'hard' ? 8 : 6
        const count = Math.max(4, baseCount + (chargeComboActive ? -2 : s.lastMechAlive ? 2 : s.berserk ? 1 : 0))
        const spread = Math.PI / 18
        const velocity = enemy.target?.velocity ?? { x: 0, y: 0 }
        const leadScale = s.allThreeActive ? 0.25 : s.otherMechActive ? 0.5 : 1
        const predictiveAim = Math.atan2(
          target.y + velocity.y * 0.48 * 1.5 * leadScale - at.y,
          target.x + velocity.x * 0.48 * 1.5 * leadScale - at.x
        )
        const burstCount = s.lastMechAlive ? 3 : 2
        for (let burstIndex = 0; burstIndex < burstCount; burstIndex++) {
          const warning = (s.lastMechAlive ? 0.35 : 0.5) + burstIndex * 0.65
          markedVolley(enemy, at, predictiveAim, count, warning, 'pulse', {
            spacing: 0.08, spread, triggerCue: 'artemis_shotgun',
            warningLabel: `ARTEMIS // SHOTGUN BURST ${burstIndex + 1}`
          })
        }
      } else {
        const count = s.difficultyId === 'expert' ? 8 : s.difficultyId === 'hard' ? 6 : 4
        markedVolley(enemy, at, aim, count, 0.75, 'pulse', {
          spread: 0.31, triggerCue: 'artemis_shotgun',
          warningLabel: 'ARTEMIS // LASER COLUMN'
        })
        enemy.telegraphs.push({
          id: `exo_artemis_column_${s.attackIndex}_${s.time}`,
          kind: 'cosmic_laser_walls',
          x: target.x, y: bounds.top, radius: 24,
          gridLines: [{
            x1: target.x, y1: bounds.top,
            x2: target.x, y2: bounds.top + bounds.height,
            width: 42, color: '#FB923C'
          }],
          chargeTimer: 0, chargeDuration: 0.75, activeTimer: 0,
          activeDuration: 0, damage: 0,
          warningLabel: 'ARTEMIS // COLUMN MARK',
          accentPrimary: '#FB923C', accentSecondary: '#FFF7ED',
          hasTriggered: false, hasDamagedPlayer: false
        })
        const end = clampPoint(target, bounds, enemy.width)
        s.dash = {
          x: at.x, y: at.y, dx: end.x - at.x, dy: end.y - at.y,
          elapsed: 0, warning: 0.75, duration: 0.7, returnTarget: { ...at }
        }
      }
      s.specialAttackTimer = s.phaseTwo ? (s.lastMechAlive ? 4.25 : s.berserk ? 5 : 6.5) : 6.25
      s.specialAttackIndex++
      s.attackTimer = normalInterval
      s.attackIndex++
      return
    }
    if (s.phaseTwo) {
      if (s.specialAttackIndex % 2 === 0) {
        const count = s.otherMechActive ? 2 : 3
        const rocketSpacing = s.lastMechAlive ? 0.5 : 0.75
        relocateTwin(enemy, (s.allThreeActive ? 0.5 : 1) * 0.5)
        markedVolley(enemy, at, aim, count, 0.55, 'plasma_rocket', {
          spacing: rocketSpacing, spread: 0.16,
          projectileSpeed: Math.round(265 * (s.enraged ? 1.5 : s.lastMechAlive ? 1.3
            : s.berserk ? 1.2 : s.allThreeActive ? 0.8 : 1)),
          triggerCue: 'apollo_missile_launch',
          warningLabel: 'APOLLO // HOMING ROCKET BARRAGE'
        })
      } else {
        s.comboChargesRemaining = 3
        s.comboReturnTarget = { ...at }
      }
      s.specialAttackTimer = s.lastMechAlive ? 4.25 : s.berserk ? 5 : 6.5
      s.specialAttackIndex++
      s.attackTimer = normalInterval
      s.attackIndex++
      return
    }
    // Apollo's first-phase rocket barrage is a 6.5-second special.
    const count = s.otherMechActive ? 2 : 3
    relocateTwin(enemy, (s.allThreeActive ? 0.5 : 1) * 0.5)
    markedVolley(enemy, at, aim, count, 0.6, 'plasma_rocket', {
      spacing: s.lastMechAlive ? 0.5 : 0.75, spread: 0.16,
      projectileSpeed: Math.round(265 * (s.enraged ? 1.5 : s.lastMechAlive ? 1.3
        : s.berserk ? 1.2 : s.allThreeActive ? 0.8 : 1)),
      triggerCue: 'apollo_missile_launch',
      warningLabel: 'APOLLO // HOMING ROCKET BARRAGE'
    })
    s.specialAttackTimer = 6.5
    s.specialAttackIndex++
    s.attackTimer = normalInterval
    s.attackIndex++
    return
  }
  if (s.attackTimer > 0 || s.dash) return
  s.attackIndex++
  if (s.role === 'artemis') {
    const velocity = enemy.target?.velocity ?? { x: 0, y: 0 }
    const lead = s.allThreeActive ? 0.12 : s.otherMechActive ? 0.28 : 0.48
    const predictivePoint = { x: target.x + velocity.x * lead, y: target.y + velocity.y * lead }
    const predictiveAim = Math.atan2(predictivePoint.y - at.y, predictivePoint.x - at.x)
    beam(enemy, at, predictiveAim, 0.5, 0.18, 14, { label: 'ARTEMIS // PREDICTIVE LASER' })
  } else {
    markedVolley(enemy, at, aim, 1, 0.45, 'plasma_core', {
      splitAfter: 1, splitCount: 4, splitSpeed: 185,
      warningLabel: 'APOLLO // FOUR-WAY PLASMA BOLT'
    })
  }
  s.attackTimer = normalInterval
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
  if (s.role === 'artemis' || s.role === 'apollo') {
    s.relocationTimer -= dt
    if (s.relocationTimer <= 0) relocateTwin(enemy, s.allThreeActive ? 0.5 : 1)
  }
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
    const belowPlayer = s.specialAttackIndex === 0 && s.specialAttackTimer > 0
    destination = {
      x: target.x + Math.cos(phase) * b.width * 0.08,
      y: target.y + (belowPlayer ? b.height * 0.25 : 0)
    }
  } else {
    const sign = s.role === 'artemis' ? -1 : 1
    const groupOffset = s.allThreeActive ? 22.5 * 16 : 0
    destination = {
      x: target.x + sign * b.width * 0.2 + s.relocationOffsetX,
      y: target.y - b.height * 0.12 + groupOffset + s.relocationOffsetY +
        Math.sin(phase + sign * 1.7) * b.height * 0.025
    }
  }
  destination = clampPoint(destination, b, enemy.width)
  // The twins and serpent lock a line, then charge without following the target.
  if (s.dash) {
    const dash = s.dash
    dash.elapsed += dt
    if (dash.elapsed >= dash.warning) {
        const flightElapsed = Math.max(0, dash.elapsed - dash.warning)
        let progress = Math.min(1, flightElapsed / dash.duration)
        if (dash.chargeCurve) {
        const acceleration = dash.accelerationDuration ?? 6
        const deceleration = dash.decelerationDuration ?? 1
        const decelerationStart = dash.duration - deceleration
        const totalDistance = 0.5 * acceleration +
          (decelerationStart - acceleration) + 0.5 * deceleration
        let coveredDistance: number
        if (flightElapsed <= acceleration) {
          coveredDistance = 0.5 * flightElapsed * flightElapsed / acceleration
        } else if (flightElapsed <= decelerationStart) {
          coveredDistance = 0.5 * acceleration + (flightElapsed - acceleration)
        } else {
          const remaining = Math.max(0, dash.duration - flightElapsed)
          coveredDistance = totalDistance - 0.5 * remaining * remaining / deceleration
        }
        progress = Math.max(0, Math.min(1, coveredDistance / totalDistance))

        if (enemy.target?.isAlive && dash.angle !== undefined) {
          const lockedTarget = enemy.target.getCenter()
          const head = enemy.getCenter()
          const desiredAngle = Math.atan2(lockedTarget.y - head.y, lockedTarget.x - head.x)
          const delta = Math.atan2(Math.sin(desiredAngle - dash.angle), Math.cos(desiredAngle - dash.angle))
          const distance = Math.hypot(lockedTarget.x - head.x, lockedTarget.y - head.y)
          const slowRange = dash.turnSlowRange ?? 15 * 16
          const nearFactor = Math.max(0.28, Math.min(1, distance / Math.max(1, slowRange)))
          const maxTurn = (dash.baseTurnRate ?? 2.4) * nearFactor * dt
          dash.angle += Math.max(-maxTurn, Math.min(maxTurn, delta))
          const travelDistance = Math.hypot(dash.dx, dash.dy)
          dash.dx = Math.cos(dash.angle) * travelDistance
          dash.dy = Math.sin(dash.angle) * travelDistance
        }
        }
      enemy.x = dash.x + dash.dx * progress - enemy.width / 2
      enemy.y = dash.y + dash.dy * progress - enemy.height / 2
      if (progress >= 1) {
        if (dash.returnTarget) {
          const reached = { x: dash.x + dash.dx, y: dash.y + dash.dy }
          s.dash = {
            x: reached.x, y: reached.y,
            dx: dash.returnTarget.x - reached.x,
            dy: dash.returnTarget.y - reached.y,
            elapsed: 0, warning: 0, duration: 0.65
          }
        } else {
          s.dash = null
        }
      }
    }
  } else {
    const dx = destination.x - c.x
    const dy = destination.y - c.y
    const distance = Math.hypot(dx, dy)
    let movementScale = (s.allThreeActive ? 0.88 : 1) * (s.enraged ? 0.75 : 1)
    if (s.role === 'thanatos') {
      const radius = thanatosSlowRadiusTiles(s) * 16
      if (Math.hypot(target.x - c.x, target.y - c.y) <= radius) movementScale *= 0.22
    }
    const step = Math.min(distance, (s.berserk ? 310 : 215) * movementScale * dt)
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
      s.segments = Array.from({ length: 102 }, () => ({
        x: head.x, y: head.y, angle: 0, open: false, openAt: 0, openUntil: 0, firingUntil: 0
      }))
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
    for (const segment of s.segments) {
      segment.open = segment.openAt <= s.time && segment.openUntil > s.time
    }
    s.ventOpen = s.gammaVulnerableUntil > s.time || s.segments.some((segment) => segment.open)
    enemy.damageReduction = s.ventOpen ? 0.1 : 0.99
    const ventParticleTimer = s.time % 0.06
    if (s.ventOpen && ventParticleTimer < dt) {
      for (const segment of s.segments) {
        if (segment.open) {
          pushParticle(enemy, 'orb', -Math.PI / 2 + (Math.random() - 0.5) * 0.45,
            24 + Math.random() * 35, 0.48, 2.8, segment)
          s.particles[s.particles.length - 1].color = '#FCA5A5'
        }
      }
      if (s.gammaVulnerableUntil > s.time) {
        const head = enemy.getCenter()
        for (let particle = 0; particle < 3; particle++) {
          pushParticle(enemy, 'orb', -Math.PI / 2 + (Math.random() - 0.5) * 0.5,
            30 + Math.random() * 40, 0.5, 3, head)
          s.particles[s.particles.length - 1].color = particle % 2 ? '#F87171' : '#FCA5A5'
        }
      }
    }
  }

  const at = enemy.getCenter()
  if (s.dash) return
  if (s.role === 'ares') updateAresAttacks(enemy, dt, target)
  else if (s.role === 'thanatos') updateThanatosAttacks(enemy, dt, target)
  else updateTwinAttacks(enemy, dt, target)
}
