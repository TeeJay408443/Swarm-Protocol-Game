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
  healthGate: number
}

export function createExoMechState(role: ExoMechRole): ExoMechState {
  return {
    role, withdrawn: true, berserk: false, combined: false, time: 0,
    attackTimer: role === 'ares' ? 0.9 : role === 'thanatos' ? 2 : 1.5,
    attackIndex: 0, dash: null, segments: [], ventOpen: false, healthGate: 0.7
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

function volley(enemy: Enemy, origin: Vector2, angle: number, count: number, speed: number, spread: number): void {
  for (let i = 0; i < count; i++) {
    const a = angle + (i - (count - 1) / 2) * spread
    enemy.projectiles.push({
      x: origin.x, y: origin.y, width: 10, height: 8, speed,
      direction: { x: Math.cos(a), y: Math.sin(a) },
      damage: Math.round(enemy.damage * 0.7), color: EXO_MECH_SPECS[enemy.exoMech!.role].color,
      lifetime: 0, maxLifetime: 3.6
    })
  }
}

function updateWeapons(enemy: Enemy, dt: number): void {
  for (let i = enemy.telegraphs.length - 1; i >= 0; i--) {
    const t = enemy.telegraphs[i]
    if (!t.hasTriggered) {
      t.chargeTimer += dt
      if (t.chargeTimer >= t.chargeDuration) t.hasTriggered = true
    } else {
      t.activeTimer += dt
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
    p.x += p.direction.x * p.speed * dt
    p.y += p.direction.y * p.speed * dt
    if (p.lifetime >= p.maxLifetime || p.x < b.left - 80 || p.x > b.left + b.width + 80 ||
      p.y < b.top - 80 || p.y > b.top + b.height + 80) enemy.projectiles.splice(i, 1)
  }
}

export function updateExoMech(enemy: Enemy, dt: number): void {
  const s = enemy.exoMech!
  if (s.withdrawn) {
    enemy.velocity = { x: 0, y: 0 }
    return
  }
  s.time += dt
  enemy.freezeTimer = 0
  enemy.freezeImmuneTimer = 0
  enemy.slowMultiplier = 1
  if (enemy.isSpawning) {
    enemy.spawnTime += dt
    if (enemy.spawnTime >= enemy.spawnDelay) enemy.isSpawning = false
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
  if (s.role === 'ares') {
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
    if (weapon === 0) {
      for (let i = -1; i <= 1; i++) beam(enemy, mount, aim + i * 0.35, warning, 0.45)
    } else if (weapon === 1) {
      volley(enemy, mount, aim, s.berserk ? 7 : 5, 240, 0.18)
    } else if (weapon === 2) {
      for (let i = -1; i <= 1; i++) {
        beam(enemy, { x: target.x + i * 100, y: b.top }, Math.PI / 2, warning + 0.15, 0.4, 22)
      }
    } else {
      volley(enemy, mount, aim, 5, 175, 0.42)
      if (s.berserk) {
        for (let i = 0; i < 4; i++) beam(enemy, at, phase + i * Math.PI / 2, 1.25, 0.5)
      }
    }
  } else if (s.role === 'artemis') {
    const count = s.berserk ? 3 : 1
    for (let i = 0; i < count; i++) beam(enemy, at, aim + (i - (count - 1) / 2) * 0.26, warning, 0.5)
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
  } else {
    volley(enemy, at, aim, s.berserk ? 5 : 3, s.berserk ? 290 : 220, 0.22)
    if (s.role === 'thanatos' && s.ventOpen) {
      for (let i = 3; i < s.segments.length; i += 5) {
        beam(enemy, s.segments[i], aim, warning + 0.2, 0.35, 12)
      }
    }
  }
  const interval = s.role === 'ares' ? 1.55 : s.role === 'thanatos' ? 3.3 : 2.6
  s.attackTimer = interval * (s.berserk ? 0.76 : s.combined ? 1.35 : 1)
}
