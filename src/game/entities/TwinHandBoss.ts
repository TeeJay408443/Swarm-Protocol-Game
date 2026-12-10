/**
 * Archon Malakor — Two-Handed Secret Boss AI, Transitions & Canvas 2D Renderer
 */

import type { Camera } from '../engine/Camera'
import { GAME_ARENA_SIZE } from '../constants'
import {
  TWIN_HAND_AWAKENING_CUTSCENE_DURATION_SECONDS,
  TWIN_HAND_BOSS_PALETTE,
  TWIN_HAND_BOSS_STATS
} from '../../config/twinHandBoss'
import type { BossTelegraphAttack, Enemy, EnemyProjectile } from './Enemy'

export type TwinHandRole = 'core' | 'left_hand' | 'right_hand'

export type TwinHandStage =
  | 'sealed_hands'
  | 'awakening_cutscene'
  | 'unsealed_core'
  | 'enraged_core'

export interface TwinHandBossState {
  role: TwinHandRole
  stage: TwinHandStage
  time: number
  awakeningTimer: number
  attackTimer: number
  attackIndex: number
  orbitAngle: number
  handsRemaining: number
  sealFractureLevel: number
  leftHandEnemy: Enemy | null
  rightHandEnemy: Enemy | null
  coreEnemy: Enemy | null
  dashMove: {
    startX: number
    startY: number
    endX: number
    endY: number
    elapsed: number
    duration: number
  } | null
}

function clampArena(val: number, margin: number): number {
  return Math.max(margin, Math.min(GAME_ARENA_SIZE - margin, val))
}

export function createTwinHandBossState(role: TwinHandRole): TwinHandBossState {
  return {
    role,
    stage: 'sealed_hands',
    time: 0,
    awakeningTimer: 0,
    attackTimer: role === 'left_hand' ? 1.45 : role === 'right_hand' ? 1.85 : 2.1,
    attackIndex: 0,
    orbitAngle: role === 'left_hand' ? Math.PI : role === 'right_hand' ? 0 : -Math.PI / 2,
    handsRemaining: 2,
    sealFractureLevel: 0,
    leftHandEnemy: null,
    rightHandEnemy: null,
    coreEnemy: null,
    dashMove: null
  }
}

export function linkTwinHandEncounter(core: Enemy, leftHand: Enemy, rightHand: Enemy): void {
  if (core.twinHandBoss) {
    core.twinHandBoss.stage = 'sealed_hands'
    core.twinHandBoss.handsRemaining = 2
    core.twinHandBoss.sealFractureLevel = 0
    core.twinHandBoss.leftHandEnemy = leftHand
    core.twinHandBoss.rightHandEnemy = rightHand
    core.twinHandBoss.coreEnemy = core
  }
  if (leftHand.twinHandBoss) {
    leftHand.twinHandBoss.stage = 'sealed_hands'
    leftHand.twinHandBoss.coreEnemy = core
    leftHand.twinHandBoss.leftHandEnemy = leftHand
    leftHand.twinHandBoss.rightHandEnemy = rightHand
  }
  if (rightHand.twinHandBoss) {
    rightHand.twinHandBoss.stage = 'sealed_hands'
    rightHand.twinHandBoss.coreEnemy = core
    rightHand.twinHandBoss.leftHandEnemy = leftHand
    rightHand.twinHandBoss.rightHandEnemy = rightHand
  }
}

export function notifyTwinHandDefeated(
  core: Enemy,
  defeatedHand: Enemy
): {
  handsRemaining: number
  triggerCutscene: boolean
  defeatedSide: 'left' | 'right'
} {
  const side: 'left' | 'right' =
    defeatedHand.twinHandBoss?.role === 'left_hand' ? 'left' : 'right'
  const state = core.twinHandBoss
  if (!state || state.role !== 'core') {
    return { handsRemaining: 0, triggerCutscene: false, defeatedSide: side }
  }

  const leftAlive = Boolean(
    state.leftHandEnemy && state.leftHandEnemy !== defeatedHand && state.leftHandEnemy.isAlive
  )
  const rightAlive = Boolean(
    state.rightHandEnemy && state.rightHandEnemy !== defeatedHand && state.rightHandEnemy.isAlive
  )
  const remaining = (leftAlive ? 1 : 0) + (rightAlive ? 1 : 0)

  state.handsRemaining = remaining
  state.sealFractureLevel = 2 - remaining
  if (state.leftHandEnemy === defeatedHand) {
    defeatedHand.telegraphs = []
  }
  if (state.rightHandEnemy === defeatedHand) {
    defeatedHand.telegraphs = []
  }

  const triggerCutscene = remaining === 0 && state.stage === 'sealed_hands'
  if (triggerCutscene) {
    beginTwinHandAwakeningCutscene(core)
  }

  return {
    handsRemaining: remaining,
    triggerCutscene,
    defeatedSide: side
  }
}

export function beginTwinHandAwakeningCutscene(core: Enemy): void {
  const state = core.twinHandBoss
  if (!state) return
  state.stage = 'awakening_cutscene'
  state.handsRemaining = 0
  state.sealFractureLevel = 2
  state.awakeningTimer = 0
  core.isSpawning = false
  core.cutsceneDelayTimer = TWIN_HAND_AWAKENING_CUTSCENE_DURATION_SECONDS
  core.telegraphs = []
  core.projectiles = []
  core.aoeProjectiles = []
  core.bossPhase = 2
  core.bossTitle = 'ARCHON MALAKOR — UNSEALING...'
}

export function unsealTwinHandCore(core: Enemy): void {
  const state = core.twinHandBoss
  if (!state) return
  state.stage = 'unsealed_core'
  state.handsRemaining = 0
  state.sealFractureLevel = 2
  state.attackTimer = 1.15
  state.attackIndex = 0
  core.isSpawning = false
  core.cutsceneDelayTimer = 0
  core.bossPhase = 2
  core.isEnraged = false
  core.bossTitle = 'ARCHON MALAKOR — THE UNSEALED'
  core.health = core.maxHealth
}

function advanceTwinHandProjectiles(enemy: Enemy, deltaTime: number): void {
  for (let i = enemy.projectiles.length - 1; i >= 0; i--) {
    const proj = enemy.projectiles[i]
    if (proj.curveTurnRate) {
      const a = Math.atan2(proj.direction.y, proj.direction.x) + proj.curveTurnRate * deltaTime
      proj.direction = { x: Math.cos(a), y: Math.sin(a) }
    }
    proj.x += proj.direction.x * proj.speed * deltaTime
    proj.y += proj.direction.y * proj.speed * deltaTime
    proj.lifetime += deltaTime
    if (proj.lifetime >= proj.maxLifetime) {
      enemy.projectiles.splice(i, 1)
    }
  }
}

function spawnRadialBolts(
  enemy: Enemy,
  originX: number,
  originY: number,
  count: number,
  speed: number,
  damage: number,
  color: string,
  angleOffset = 0
): void {
  for (let i = 0; i < count; i++) {
    const angle = angleOffset + (i / count) * Math.PI * 2
    const proj: EnemyProjectile = {
      x: originX,
      y: originY,
      width: 12,
      height: 12,
      speed,
      direction: { x: Math.cos(angle), y: Math.sin(angle) },
      damage,
      color,
      lifetime: 0,
      maxLifetime: 4.5
    }
    enemy.projectiles.push(proj)
  }
}

function advanceTwinHandTelegraphs(
  enemy: Enemy,
  state: TwinHandBossState,
  deltaTime: number
): void {
  const center = enemy.getCenter()
  for (let i = enemy.telegraphs.length - 1; i >= 0; i--) {
    const t = enemy.telegraphs[i]
    if (!t.hasTriggered) {
      t.chargeTimer += deltaTime
      if (t.chargeTimer >= t.chargeDuration) {
        t.hasTriggered = true
        t.activeTimer = 0

        if (t.kind === 'orbital_slam') {
          spawnRadialBolts(
            enemy,
            t.x,
            t.y,
            6,
            265,
            Math.max(18, Math.round(t.damage * 0.68)),
            TWIN_HAND_BOSS_PALETTE.amberGold,
            state.time
          )
        } else if (t.kind === 'cosmic_laser_walls' && t.gridLines?.[0]) {
          const line = t.gridLines[0]
          state.dashMove = {
            startX: center.x,
            startY: center.y,
            endX: line.x2,
            endY: line.y2,
            elapsed: 0,
            duration: 0.24
          }
          const dirAngle = Math.atan2(line.y2 - line.y1, line.x2 - line.x1)
          const midX = (line.x1 + line.x2) * 0.5
          const midY = (line.y1 + line.y2) * 0.5
          for (const side of [-1, 1]) {
            const perp = dirAngle + side * (Math.PI / 2)
            enemy.projectiles.push({
              x: midX,
              y: midY,
              width: 13,
              height: 13,
              speed: 310,
              direction: { x: Math.cos(perp), y: Math.sin(perp) },
              damage: Math.max(16, Math.round(t.damage * 0.65)),
              color: TWIN_HAND_BOSS_PALETTE.violetRift,
              lifetime: 0,
              maxLifetime: 3.4
            })
          }
        }
      }
      continue
    }

    t.activeTimer += deltaTime
    if (t.kind === 'rotating_cross_lasers') {
      t.x = center.x
      t.y = center.y
      t.angle = (t.angle ?? 0) + (t.turnRate ?? 0.9) * deltaTime
    } else if (t.kind === 'tracking_strikes' && t.trackingBlasts) {
      let allFinished = true
      for (const blast of t.trackingBlasts) {
        blast.elapsed += deltaTime
        if (!blast.hasDetonated && blast.elapsed >= blast.windup) {
          blast.hasDetonated = true
          spawnRadialBolts(
            enemy,
            blast.x,
            blast.y,
            4,
            245,
            Math.max(18, Math.round(t.damage * 0.6)),
            TWIN_HAND_BOSS_PALETTE.crimson,
            Math.PI / 4
          )
        }
        if (blast.elapsed < blast.windup + blast.active) {
          allFinished = false
        }
      }
      if (allFinished) {
        enemy.telegraphs.splice(i, 1)
      }
      continue
    }

    if (t.activeTimer >= t.activeDuration) {
      enemy.telegraphs.splice(i, 1)
    }
  }
}

function triggerLeftHandAttack(
  enemy: Enemy,
  state: TwinHandBossState,
  targetCenter: { x: number; y: number },
  fury: boolean
): void {
  const ec = enemy.getCenter()
  const idx = state.attackIndex++
  const atkDamage = Math.max(24, Math.round(enemy.damage * (fury ? 1.2 : 1.0)))

  if (idx % 2 === 0) {
    const slamX = clampArena(targetCenter.x, 120)
    const slamY = clampArena(targetCenter.y, 120)
    const telegraph: BossTelegraphAttack = {
      id: `twin_left_slam_${Math.round(state.time * 1000)}_${idx}`,
      kind: 'orbital_slam',
      x: slamX,
      y: slamY,
      radius: fury ? 148 : 132,
      chargeTimer: 0,
      chargeDuration: fury ? 0.85 : 1.05,
      activeTimer: 0,
      activeDuration: 0.36,
      damage: Math.round(atkDamage * 1.25),
      hasTriggered: false,
      hasDamagedPlayer: false,
      hitCooldown: 0,
      warningLabel: 'BASTION FIST SLAM'
    }
    enemy.telegraphs.push(telegraph)
  } else {
    const aim = Math.atan2(targetCenter.y - ec.y, targetCenter.x - ec.x)
    const count = fury ? 7 : 5
    const spread = fury ? 0.95 : 0.72
    for (let i = 0; i < count; i++) {
      const a = aim - spread / 2 + (i / (count - 1)) * spread
      enemy.projectiles.push({
        x: ec.x,
        y: ec.y,
        width: 15,
        height: 15,
        speed: fury ? 390 : 340,
        direction: { x: Math.cos(a), y: Math.sin(a) },
        damage: Math.round(atkDamage * 0.82),
        color: i % 2 === 0 ? TWIN_HAND_BOSS_PALETTE.crimson : TWIN_HAND_BOSS_PALETTE.amberGold,
        lifetime: 0,
        maxLifetime: 4.2
      })
    }
  }
}

function triggerRightHandAttack(
  enemy: Enemy,
  state: TwinHandBossState,
  targetCenter: { x: number; y: number },
  fury: boolean
): void {
  const ec = enemy.getCenter()
  const idx = state.attackIndex++
  const atkDamage = Math.max(22, Math.round(enemy.damage * (fury ? 1.2 : 1.0)))

  if (idx % 2 === 0) {
    const angle = Math.atan2(targetCenter.y - ec.y, targetCenter.x - ec.x)
    const dist = Math.min(540, Math.max(360, Math.hypot(targetCenter.x - ec.x, targetCenter.y - ec.y) + 170))
    const endX = clampArena(ec.x + Math.cos(angle) * dist, 96)
    const endY = clampArena(ec.y + Math.sin(angle) * dist, 96)
    const telegraph: BossTelegraphAttack = {
      id: `twin_right_dash_${Math.round(state.time * 1000)}_${idx}`,
      kind: 'cosmic_laser_walls',
      x: ec.x,
      y: ec.y,
      endX,
      endY,
      radius: 36,
      gridLines: [
        {
          x1: ec.x,
          y1: ec.y,
          x2: endX,
          y2: endY,
          width: fury ? 78 : 66,
          color: TWIN_HAND_BOSS_PALETTE.violetRift
        }
      ],
      chargeTimer: 0,
      chargeDuration: fury ? 0.72 : 0.92,
      activeTimer: 0,
      activeDuration: 0.28,
      damage: Math.round(atkDamage * 1.15),
      hasTriggered: false,
      hasDamagedPlayer: false,
      hitCooldown: 0,
      warningLabel: 'RIFT CLAW SLASH'
    }
    enemy.telegraphs.push(telegraph)
  } else {
    const aim = Math.atan2(targetCenter.y - ec.y, targetCenter.x - ec.x)
    const pairs = fury ? 3 : 2
    for (let p = 0; p < pairs; p++) {
      for (const curveSign of [-1, 1]) {
        const a = aim + curveSign * (0.28 + p * 0.14)
        enemy.projectiles.push({
          x: ec.x,
          y: ec.y,
          width: 14,
          height: 14,
          speed: 360 + p * 25,
          direction: { x: Math.cos(a), y: Math.sin(a) },
          curveTurnRate: -curveSign * 0.65,
          damage: Math.round(atkDamage * 0.78),
          color: p % 2 === 0 ? TWIN_HAND_BOSS_PALETTE.violetRift : TWIN_HAND_BOSS_PALETTE.crimson,
          lifetime: 0,
          maxLifetime: 4.0
        })
      }
    }
  }
}

function triggerUnsealedCoreAttack(
  enemy: Enemy,
  state: TwinHandBossState,
  targetCenter: { x: number; y: number }
): void {
  const ec = enemy.getCenter()
  const enraged = state.stage === 'enraged_core'
  const idx = state.attackIndex++
  const atkDamage = Math.max(32, Math.round(enemy.damage * (enraged ? 1.25 : 1.0)))

  const pattern = idx % 3
  if (pattern === 0) {
    // Twin Phantom Fist Strikes around the player
    const blastCount = enraged ? 4 : 3
    const blasts = Array.from({ length: blastCount }, (_, bIdx) => {
      const ang = (bIdx / blastCount) * Math.PI * 2 + state.time
      const offsetDist = bIdx === 0 ? 0 : 125
      return {
        x: clampArena(targetCenter.x + Math.cos(ang) * offsetDist, 120),
        y: clampArena(targetCenter.y + Math.sin(ang) * offsetDist, 120),
        radius: enraged ? 132 : 118,
        elapsed: -bIdx * 0.24,
        windup: enraged ? 0.78 : 0.92,
        active: 0.34,
        hasDetonated: false,
        hasDamagedPlayer: false
      }
    })
    enemy.telegraphs.push({
      id: `twin_core_slams_${Math.round(state.time * 1000)}_${idx}`,
      kind: 'tracking_strikes',
      x: targetCenter.x,
      y: targetCenter.y,
      radius: 124,
      trackingBlasts: blasts,
      chargeTimer: 0,
      chargeDuration: 0.45,
      activeTimer: 0,
      activeDuration: 3.4,
      damage: Math.round(atkDamage * 1.2),
      hasTriggered: false,
      hasDamagedPlayer: false,
      hitCooldown: 0,
      warningLabel: 'PHANTOM GAUNTLET BARRAGE'
    })
  } else if (pattern === 1) {
    // Sweeping Sovereign Cross-Beams
    enemy.telegraphs.push({
      id: `twin_core_cross_${Math.round(state.time * 1000)}_${idx}`,
      kind: 'rotating_cross_lasers',
      x: ec.x,
      y: ec.y,
      radius: enraged ? 28 : 22,
      length: 760,
      angle: Math.atan2(targetCenter.y - ec.y, targetCenter.x - ec.x) + Math.PI / 4,
      turnRate: enraged ? 1.15 : 0.78,
      beamCount: 4,
      chargeTimer: 0,
      chargeDuration: enraged ? 0.9 : 1.1,
      activeTimer: 0,
      activeDuration: enraged ? 2.5 : 2.1,
      damage: Math.round(atkDamage * 1.15),
      hasTriggered: false,
      hasDamagedPlayer: false,
      hitCooldown: 0,
      warningLabel: 'SOVEREIGN CROSS-BEAM'
    })
  } else {
    // Sovereign Nova Volley + Aimed Piercing Spread
    const ringCount = enraged ? 14 : 10
    spawnRadialBolts(
      enemy,
      ec.x,
      ec.y,
      ringCount,
      enraged ? 330 : 280,
      Math.round(atkDamage * 0.85),
      TWIN_HAND_BOSS_PALETTE.coreGold,
      state.time
    )
    const aim = Math.atan2(targetCenter.y - ec.y, targetCenter.x - ec.x)
    for (let s = -2; s <= 2; s++) {
      const a = aim + s * 0.16
      enemy.projectiles.push({
        x: ec.x,
        y: ec.y,
        width: 16,
        height: 16,
        speed: enraged ? 430 : 370,
        direction: { x: Math.cos(a), y: Math.sin(a) },
        damage: Math.round(atkDamage * 0.95),
        color: TWIN_HAND_BOSS_PALETTE.crimson,
        lifetime: 0,
        maxLifetime: 4.5
      })
    }
  }
}

export function updateTwinHandBoss(enemy: Enemy, deltaTime: number): void {
  const state = enemy.twinHandBoss
  if (!state || !enemy.isAlive) return

  state.time += deltaTime
  enemy.isSpawning = false
  advanceTwinHandProjectiles(enemy, deltaTime)
  advanceTwinHandTelegraphs(enemy, state, deltaTime)

  const targetCenter = enemy.target?.getCenter() ?? {
    x: GAME_ARENA_SIZE / 2,
    y: GAME_ARENA_SIZE / 2
  }
  const center = enemy.getCenter()

  // Handle active dash movement (Right Hand slash dash)
  if (state.dashMove) {
    state.dashMove.elapsed += deltaTime
    const t = Math.min(1, state.dashMove.elapsed / state.dashMove.duration)
    const eased = 1 - Math.pow(1 - t, 3)
    const nx = state.dashMove.startX + (state.dashMove.endX - state.dashMove.startX) * eased
    const ny = state.dashMove.startY + (state.dashMove.endY - state.dashMove.startY) * eased
    enemy.x = nx - enemy.width / 2
    enemy.y = ny - enemy.height / 2
    if (t >= 1) {
      state.dashMove = null
    }
    return
  }

  if (state.role === 'core') {
    if (state.stage === 'sealed_hands') {
      const leftAlive = Boolean(state.leftHandEnemy?.isAlive)
      const rightAlive = Boolean(state.rightHandEnemy?.isAlive)
      state.handsRemaining = (leftAlive ? 1 : 0) + (rightAlive ? 1 : 0)
      state.sealFractureLevel = 2 - state.handsRemaining

      if (state.handsRemaining === 0) {
        beginTwinHandAwakeningCutscene(enemy)
        return
      }

      const desiredX = clampArena(targetCenter.x + Math.sin(state.time * 0.7) * 85, 160)
      const desiredY = clampArena(targetCenter.y - 230 + Math.cos(state.time * 1.1) * 26, 150)
      const follow = Math.min(1, deltaTime * 2.2)
      enemy.x += (desiredX - enemy.width / 2 - enemy.x) * follow
      enemy.y += (desiredY - enemy.height / 2 - enemy.y) * follow
      return
    }

    if (state.stage === 'awakening_cutscene') {
      state.awakeningTimer += deltaTime
      enemy.cutsceneDelayTimer = Math.max(0, enemy.cutsceneDelayTimer - deltaTime)
      return
    }

    // Unsealed Core Phase 2 / Phase 3 Enraged
    if (state.stage === 'unsealed_core' && enemy.health <= enemy.maxHealth * 0.5) {
      state.stage = 'enraged_core'
      enemy.bossPhase = 3
      enemy.isEnraged = true
      enemy.pendingPhaseAnnouncement = 3
      state.attackTimer = 0.85
    }

    const enraged = state.stage === 'enraged_core'
    state.orbitAngle += deltaTime * (enraged ? 0.95 : 0.65)
    const orbitRadius = enraged ? 235 : 275
    const desiredX = clampArena(targetCenter.x + Math.cos(state.orbitAngle) * orbitRadius, 120)
    const desiredY = clampArena(targetCenter.y + Math.sin(state.orbitAngle) * orbitRadius, 120)
    const dx = desiredX - center.x
    const dy = desiredY - center.y
    const dist = Math.hypot(dx, dy) || 1
    const moveSpd = (enraged ? 285 : 215) * enemy.slowMultiplier
    const step = Math.min(dist, moveSpd * deltaTime)
    enemy.x += (dx / dist) * step
    enemy.y += (dy / dist) * step

    state.attackTimer -= deltaTime
    if (state.attackTimer <= 0) {
      triggerUnsealedCoreAttack(enemy, state, targetCenter)
      state.attackTimer = enraged ? 2.25 : 3.05
    }
    return
  }

  // Hand AI (Left Hand: Bastion Fist / Right Hand: Rift Claw)
  const partnerAlive =
    state.role === 'left_hand'
      ? Boolean(state.rightHandEnemy?.isAlive)
      : Boolean(state.leftHandEnemy?.isAlive)
  const fury = !partnerAlive
  enemy.isEnraged = fury

  const coreCenter = state.coreEnemy?.isAlive ? state.coreEnemy.getCenter() : targetCenter
  const anchorCenter = {
    x: targetCenter.x * 0.65 + coreCenter.x * 0.35,
    y: targetCenter.y * 0.65 + coreCenter.y * 0.35
  }
  const baseSideAngle = state.role === 'left_hand' ? Math.PI * 0.88 : Math.PI * 0.12
  const sway = Math.sin(state.time * (fury ? 1.85 : 1.25)) * 0.42
  const orbitDist = fury ? 195 : 225
  const targetX = clampArena(anchorCenter.x + Math.cos(baseSideAngle + sway) * orbitDist, 96)
  const targetY = clampArena(anchorCenter.y + Math.sin(baseSideAngle + sway) * orbitDist, 96)

  const dx = targetX - center.x
  const dy = targetY - center.y
  const dist = Math.hypot(dx, dy) || 1
  const handSpd =
    (state.role === 'right_hand' ? 275 : 235) * (fury ? 1.24 : 1) * enemy.slowMultiplier
  const step = Math.min(dist, handSpd * deltaTime)
  enemy.x += (dx / dist) * step
  enemy.y += (dy / dist) * step

  state.attackTimer -= deltaTime
  if (state.attackTimer <= 0) {
    if (state.role === 'left_hand') {
      triggerLeftHandAttack(enemy, state, targetCenter, fury)
      state.attackTimer = fury ? 2.0 : 2.8
    } else {
      triggerRightHandAttack(enemy, state, targetCenter, fury)
      state.attackTimer = fury ? 1.85 : 2.55
    }
  }
}

export function drawTwinHandBossTelegraphs(
  ctx: CanvasRenderingContext2D,
  camera: Camera,
  enemy: Enemy
): void {
  if (!enemy.isAlive || enemy.telegraphs.length === 0) return

  for (const t of enemy.telegraphs) {
    const chargeProgress =
      t.chargeDuration > 0 ? Math.max(0, Math.min(1, t.chargeTimer / t.chargeDuration)) : 1

    if (t.kind === 'orbital_slam') {
      const p = camera.worldToScreen(t.x, t.y)
      const r = t.radius * camera.zoom
      ctx.save()
      ctx.fillStyle = t.hasTriggered
        ? 'rgba(244, 63, 94, 0.38)'
        : `rgba(244, 63, 94, ${0.08 + chargeProgress * 0.16})`
      ctx.beginPath()
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
      ctx.fill()

      ctx.strokeStyle = t.hasTriggered ? '#FDE68A' : '#FB7185'
      ctx.lineWidth = t.hasTriggered ? 4 : 2.5
      ctx.setLineDash(t.hasTriggered ? [] : [10, 7])
      ctx.beginPath()
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([])

      if (!t.hasTriggered) {
        ctx.fillStyle = 'rgba(251, 113, 133, 0.25)'
        ctx.beginPath()
        ctx.arc(p.x, p.y, r * chargeProgress, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    } else if (t.kind === 'cosmic_laser_walls' && t.gridLines?.[0]) {
      const line = t.gridLines[0]
      const s = camera.worldToScreen(line.x1, line.y1)
      const e = camera.worldToScreen(line.x2, line.y2)
      ctx.save()
      ctx.lineCap = 'round'
      ctx.strokeStyle = t.hasTriggered
        ? 'rgba(244, 63, 94, 0.85)'
        : `rgba(168, 85, 247, ${0.28 + chargeProgress * 0.45})`
      ctx.lineWidth = line.width * camera.zoom * (t.hasTriggered ? 1 : 0.85)
      ctx.beginPath()
      ctx.moveTo(s.x, s.y)
      ctx.lineTo(e.x, e.y)
      ctx.stroke()

      ctx.strokeStyle = t.hasTriggered ? '#FFFBEB' : '#F472B6'
      ctx.lineWidth = t.hasTriggered ? 5 : 2.5
      ctx.setLineDash(t.hasTriggered ? [] : [12, 8])
      ctx.beginPath()
      ctx.moveTo(s.x, s.y)
      ctx.lineTo(e.x, e.y)
      ctx.stroke()
      ctx.restore()
    } else if (t.kind === 'tracking_strikes' && t.trackingBlasts) {
      for (const blast of t.trackingBlasts) {
        if (blast.elapsed < -0.15) continue
        const p = camera.worldToScreen(blast.x, blast.y)
        const r = blast.radius * camera.zoom
        const wFrac = Math.max(0, Math.min(1, blast.elapsed / Math.max(0.01, blast.windup)))
        ctx.save()
        ctx.fillStyle = blast.hasDetonated
          ? 'rgba(245, 158, 11, 0.44)'
          : `rgba(244, 63, 94, ${0.1 + wFrac * 0.18})`
        ctx.beginPath()
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
        ctx.fill()

        ctx.strokeStyle = blast.hasDetonated ? '#FFFBEB' : '#F59E0B'
        ctx.lineWidth = blast.hasDetonated ? 4 : 2.5
        ctx.beginPath()
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
        ctx.stroke()

        if (!blast.hasDetonated) {
          ctx.fillStyle = 'rgba(253, 230, 138, 0.24)'
          ctx.beginPath()
          ctx.arc(p.x, p.y, r * wFrac, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
      }
    } else if (t.kind === 'rotating_cross_lasers') {
      const origin = camera.worldToScreen(t.x, t.y)
      const len = (t.length ?? 760) * camera.zoom
      const beams = t.beamCount ?? 4
      const baseA = t.angle ?? 0
      ctx.save()
      for (let b = 0; b < beams; b++) {
        const a = baseA + (b / beams) * Math.PI * 2
        const ex = origin.x + Math.cos(a) * len
        const ey = origin.y + Math.sin(a) * len
        ctx.strokeStyle = t.hasTriggered
          ? 'rgba(244, 63, 94, 0.78)'
          : `rgba(245, 158, 11, ${0.24 + chargeProgress * 0.4})`
        ctx.lineWidth = t.hasTriggered ? t.radius * 2 * camera.zoom : 4
        ctx.setLineDash(t.hasTriggered ? [] : [12, 10])
        ctx.beginPath()
        ctx.moveTo(origin.x, origin.y)
        ctx.lineTo(ex, ey)
        ctx.stroke()
        if (t.hasTriggered) {
          ctx.strokeStyle = '#FFFBEB'
          ctx.lineWidth = Math.max(3, t.radius * 0.55 * camera.zoom)
          ctx.beginPath()
          ctx.moveTo(origin.x, origin.y)
          ctx.lineTo(ex, ey)
          ctx.stroke()
        }
      }
      ctx.restore()
    }
  }
}

function drawChainTether(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  time: number,
  fractureLevel: number
): void {
  const dx = x2 - x1
  const dy = y2 - y1
  const dist = Math.hypot(dx, dy)
  if (dist < 10) return
  const steps = Math.max(6, Math.floor(dist / 26))
  const angle = Math.atan2(dy, dx)

  ctx.save()
  ctx.strokeStyle =
    fractureLevel > 0 ? 'rgba(245, 158, 11, 0.68)' : 'rgba(244, 63, 94, 0.52)'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()

  for (let i = 1; i < steps; i++) {
    const f = i / steps
    const lx = x1 + dx * f
    const ly = y1 + dy * f
    const wobble = Math.sin(time * 5 + i * 0.9) * 3
    ctx.save()
    ctx.translate(lx + Math.cos(angle + Math.PI / 2) * wobble, ly + Math.sin(angle + Math.PI / 2) * wobble)
    ctx.rotate(angle)
    ctx.fillStyle = '#0F172A'
    ctx.strokeStyle = fractureLevel > 0 ? '#FDE68A' : '#FB7185'
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.roundRect(-7, -3.5, 14, 7, 3)
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }
  ctx.restore()
}

function drawLeftBastionFist(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  time: number,
  isFlashing: boolean,
  isEnraged: boolean
): void {
  ctx.save()
  ctx.translate(cx, cy)
  const bob = Math.sin(time * 3.8) * 3
  ctx.translate(0, bob)
  ctx.rotate(Math.sin(time * 2.1) * 0.08)

  // Aura ring
  ctx.fillStyle = isEnraged ? 'rgba(245, 158, 11, 0.24)' : 'rgba(244, 63, 94, 0.2)'
  ctx.beginPath()
  ctx.arc(0, 0, r * 1.28, 0, Math.PI * 2)
  ctx.fill()

  // Wrist cuff
  ctx.fillStyle = isFlashing ? '#FFFFFF' : '#1E293B'
  ctx.strokeStyle = isEnraged ? '#FDE68A' : '#FB7185'
  ctx.lineWidth = 2.6
  ctx.beginPath()
  ctx.roundRect(-r * 0.45, -r * 0.92, r * 0.9, r * 0.38, 6)
  ctx.fill()
  ctx.stroke()

  // Armored gauntlet palm
  ctx.fillStyle = isFlashing ? '#FFFFFF' : '#111827'
  ctx.strokeStyle = isEnraged ? '#F59E0B' : '#F43F5E'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(-r * 0.72, -r * 0.48)
  ctx.lineTo(r * 0.72, -r * 0.48)
  ctx.lineTo(r * 0.86, r * 0.22)
  ctx.lineTo(r * 0.54, r * 0.78)
  ctx.lineTo(-r * 0.54, r * 0.78)
  ctx.lineTo(-r * 0.86, r * 0.22)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // 4 Armored Knuckle Plates
  const knuckleOffsets = [-0.52, -0.18, 0.18, 0.52]
  for (const ko of knuckleOffsets) {
    ctx.fillStyle = isFlashing ? '#FFFFFF' : '#334155'
    ctx.strokeStyle = '#FDE68A'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.roundRect(ko * r - r * 0.14, r * 0.52, r * 0.28, r * 0.42, 4)
    ctx.fill()
    ctx.stroke()
  }

  // Glowing fist core rune
  ctx.fillStyle = isEnraged ? '#FDE68A' : '#FB7185'
  ctx.beginPath()
  ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()
}

function drawRightRiftClaw(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  time: number,
  isFlashing: boolean,
  isEnraged: boolean
): void {
  ctx.save()
  ctx.translate(cx, cy)
  const bob = Math.cos(time * 4.2) * 3
  ctx.translate(0, bob)
  ctx.rotate(Math.cos(time * 2.4) * 0.1)

  // Void aura
  ctx.fillStyle = isEnraged ? 'rgba(244, 63, 94, 0.24)' : 'rgba(168, 85, 247, 0.22)'
  ctx.beginPath()
  ctx.arc(0, 0, r * 1.28, 0, Math.PI * 2)
  ctx.fill()

  // Razor wrist vambrace
  ctx.fillStyle = isFlashing ? '#FFFFFF' : '#1E1B4B'
  ctx.strokeStyle = isEnraged ? '#FB7185' : '#C084FC'
  ctx.lineWidth = 2.6
  ctx.beginPath()
  ctx.roundRect(-r * 0.42, -r * 0.92, r * 0.84, r * 0.36, 5)
  ctx.fill()
  ctx.stroke()

  // Sleek obsidian claw palm
  ctx.fillStyle = isFlashing ? '#FFFFFF' : '#0F172A'
  ctx.strokeStyle = isEnraged ? '#F43F5E' : '#A855F7'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(-r * 0.65, -r * 0.52)
  ctx.lineTo(r * 0.65, -r * 0.52)
  ctx.lineTo(r * 0.72, r * 0.25)
  ctx.lineTo(0, r * 0.58)
  ctx.lineTo(-r * 0.72, r * 0.25)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // 4 Hooked Scythe Talons
  const clawAngles = [-0.55, -0.2, 0.2, 0.55]
  for (const ca of clawAngles) {
    ctx.save()
    ctx.translate(ca * r, r * 0.32)
    ctx.rotate(ca * 0.45)
    ctx.fillStyle = isFlashing ? '#FFFFFF' : isEnraged ? '#F43F5E' : '#C084FC'
    ctx.strokeStyle = '#FFFBEB'
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.moveTo(-r * 0.1, 0)
    ctx.lineTo(r * 0.1, 0)
    ctx.lineTo(0, r * 0.86)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }

  // Rift eye sigil in palm
  ctx.fillStyle = isEnraged ? '#F43F5E' : '#E879F9'
  ctx.beginPath()
  ctx.ellipse(0, -r * 0.06, r * 0.15, r * 0.28, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()
}

export function drawTwinHandBoss(
  ctx: CanvasRenderingContext2D,
  camera: Camera,
  enemy: Enemy
): void {
  const state = enemy.twinHandBoss
  if (!state || !enemy.isAlive) return

  // Draw active telegraphs before entities if needed, plus projectiles
  for (const proj of enemy.projectiles) {
    const sp = camera.worldToScreen(proj.x, proj.y)
    const pr = Math.max(4, (proj.width / 2) * camera.zoom)
    ctx.save()
    ctx.fillStyle = proj.color
    ctx.shadowColor = proj.color
    ctx.shadowBlur = 10
    ctx.beginPath()
    ctx.arc(sp.x, sp.y, pr, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#FFFBEB'
    ctx.beginPath()
    ctx.arc(sp.x, sp.y, pr * 0.45, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  const pos = camera.worldToScreen(enemy.x, enemy.y)
  const w = enemy.width * camera.zoom
  const h = enemy.height * camera.zoom
  const cx = pos.x + w / 2
  const cy = pos.y + h / 2
  const r = Math.max(12, w / 2)
  const isFlashing = enemy.isHitFlashing

  if (state.role === 'left_hand') {
    drawLeftBastionFist(ctx, cx, cy, r, state.time, isFlashing, enemy.isEnraged)
    return
  }
  if (state.role === 'right_hand') {
    drawRightRiftClaw(ctx, cx, cy, r, state.time, isFlashing, enemy.isEnraged)
    return
  }

  // Core: Archon Malakor
  // Draw obsidian chain tethers to living hands while sealed
  if (state.stage === 'sealed_hands') {
    if (state.leftHandEnemy?.isAlive) {
      const lc = state.leftHandEnemy.getCenter()
      const ls = camera.worldToScreen(lc.x, lc.y)
      drawChainTether(ctx, cx - r * 0.45, cy, ls.x, ls.y, state.time, state.sealFractureLevel)
    }
    if (state.rightHandEnemy?.isAlive) {
      const rc = state.rightHandEnemy.getCenter()
      const rs = camera.worldToScreen(rc.x, rc.y)
      drawChainTether(ctx, cx + r * 0.45, cy, rs.x, rs.y, state.time, state.sealFractureLevel)
    }
  }

  ctx.save()
  ctx.translate(cx, cy)

  if (state.stage === 'sealed_hands' || state.stage === 'awakening_cutscene') {
    const shatterProgress =
      state.stage === 'awakening_cutscene'
        ? Math.min(1, state.awakeningTimer / Math.max(0.5, TWIN_HAND_AWAKENING_CUTSCENE_DURATION_SECONDS))
        : state.sealFractureLevel * 0.25

    // Outer arcane seal ring
    ctx.save()
    ctx.rotate(state.time * (0.4 + shatterProgress * 2.2))
    ctx.strokeStyle =
      shatterProgress > 0.3 ? 'rgba(253, 230, 138, 0.85)' : 'rgba(244, 63, 94, 0.72)'
    ctx.lineWidth = 3.5
    ctx.setLineDash([14, 9])
    ctx.beginPath()
    ctx.arc(0, 0, r * (1.28 + shatterProgress * 0.22), 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()

    // Veiled Obsidian Monolith Body
    ctx.fillStyle = isFlashing ? '#FFFFFF' : '#0F172A'
    ctx.strokeStyle = shatterProgress > 0.3 ? '#F59E0B' : '#F43F5E'
    ctx.lineWidth = 3.2
    ctx.beginPath()
    ctx.moveTo(0, -r * 1.15)
    ctx.lineTo(r * 0.88, -r * 0.35)
    ctx.lineTo(r * 0.68, r * 0.92)
    ctx.lineTo(0, r * 1.12)
    ctx.lineTo(-r * 0.68, r * 0.92)
    ctx.lineTo(-r * 0.88, -r * 0.35)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // Crossed lock chains across chest
    const chainAlpha = Math.max(0.12, 1 - shatterProgress * 0.95)
    ctx.save()
    ctx.globalAlpha = chainAlpha
    ctx.strokeStyle = '#94A3B8'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(-r * 0.82, -r * 0.45)
    ctx.lineTo(r * 0.82, r * 0.45)
    ctx.moveTo(r * 0.82, -r * 0.45)
    ctx.lineTo(-r * 0.82, r * 0.45)
    ctx.stroke()
    ctx.restore()

    // Glowing fracture cracks when 1 hand is defeated or during awakening
    if (state.sealFractureLevel >= 1 || state.stage === 'awakening_cutscene') {
      ctx.strokeStyle = '#FDE68A'
      ctx.lineWidth = 2.4 + shatterProgress * 2
      ctx.shadowColor = '#F59E0B'
      ctx.shadowBlur = 14
      ctx.beginPath()
      ctx.moveTo(-r * 0.42, -r * 0.58)
      ctx.lineTo(-r * 0.08, -r * 0.1)
      ctx.lineTo(-r * 0.38, r * 0.38)
      ctx.moveTo(r * 0.42, -r * 0.48)
      ctx.lineTo(r * 0.1, 0)
      ctx.lineTo(r * 0.46, r * 0.48)
      ctx.stroke()
      ctx.shadowBlur = 0
    }

    // Awakening eye / crest glowing inside monolith
    const eyeGlow = 0.45 + 0.55 * shatterProgress
    ctx.fillStyle = '#F43F5E'
    ctx.globalAlpha = eyeGlow
    ctx.beginPath()
    ctx.arc(0, -r * 0.16, r * (0.2 + shatterProgress * 0.14), 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1

    if (state.stage === 'sealed_hands') {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)'
      ctx.strokeStyle = state.handsRemaining === 1 ? '#F59E0B' : '#F43F5E'
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.roundRect(-84, -r * 1.56, 168, 22, 6)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = state.handsRemaining === 1 ? '#FDE68A' : '#FDA4AF'
      ctx.font = 'bold 11px monospace'
      ctx.textAlign = 'center'
      ctx.fillText(
        state.handsRemaining === 1 ? 'SEAL CRACKED (1 HAND)' : 'SEALED (2 HANDS)',
        0,
        -r * 1.56 + 15
      )
    }

    ctx.restore()
    return
  }

  // Stage 2 & 3: UNSEALED SOVEREIGN FORM
  const enraged = state.stage === 'enraged_core'
  const pulse = 0.85 + Math.sin(state.time * (enraged ? 11 : 6)) * 0.15

  // Sovereign Crown Halo
  ctx.save()
  ctx.rotate(-state.time * (enraged ? 1.8 : 0.9))
  ctx.strokeStyle = enraged ? '#F43F5E' : '#F59E0B'
  ctx.lineWidth = 3
  ctx.shadowColor = enraged ? '#F43F5E' : '#F59E0B'
  ctx.shadowBlur = 18
  ctx.beginPath()
  for (let p = 0; p < 12; p++) {
    const a = (p / 12) * Math.PI * 2
    const rad = p % 2 === 0 ? r * 1.48 : r * 1.08
    if (p === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad)
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad)
  }
  ctx.closePath()
  ctx.stroke()
  ctx.restore()

  // Sweeping Horned Sovereign Mantle
  ctx.fillStyle = isFlashing ? '#FFFFFF' : '#111827'
  ctx.strokeStyle = enraged ? '#FB7185' : '#FDE68A'
  ctx.lineWidth = 3.2
  ctx.beginPath()
  ctx.moveTo(0, -r * 1.18)
  ctx.lineTo(r * 0.56, -r * 1.38)
  ctx.lineTo(r * 0.92, -r * 0.42)
  ctx.lineTo(r * 0.74, r * 0.88)
  ctx.lineTo(0, r * 1.16)
  ctx.lineTo(-r * 0.74, r * 0.88)
  ctx.lineTo(-r * 0.92, -r * 0.42)
  ctx.lineTo(-r * 0.56, -r * 1.38)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Spectral Flanking Twin Phantom Hands hovering beside shoulders
  const wingSpread = r * 1.38
  const phantomLift = Math.sin(state.time * 4.5) * 9
  for (const side of [-1, 1]) {
    ctx.save()
    ctx.translate(side * wingSpread, phantomLift * side)
    ctx.globalAlpha = 0.86
    ctx.fillStyle = enraged ? 'rgba(244, 63, 94, 0.72)' : 'rgba(245, 158, 11, 0.65)'
    ctx.strokeStyle = '#FFFBEB'
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.roundRect(-r * 0.28, -r * 0.28, r * 0.56, r * 0.58, 6)
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }

  // Radiant Chest Sigil & Twin Eyes
  ctx.fillStyle = enraged ? '#F43F5E' : '#FDE68A'
  ctx.shadowColor = enraged ? '#F43F5E' : '#F59E0B'
  ctx.shadowBlur = 16 * pulse
  ctx.beginPath()
  ctx.arc(0, r * 0.14, r * 0.26 * pulse, 0, Math.PI * 2)
  ctx.fill()
  ctx.shadowBlur = 0

  ctx.fillStyle = '#FFFBEB'
  ctx.beginPath()
  ctx.arc(-r * 0.24, -r * 0.34, r * 0.1, 0, Math.PI * 2)
  ctx.arc(r * 0.24, -r * 0.34, r * 0.1, 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()
}

export const TWIN_HAND_DEFAULT_CONSTANTS = {
  sizeCore: TWIN_HAND_BOSS_STATS.coreSize,
  sizeHand: TWIN_HAND_BOSS_STATS.handSize
}
