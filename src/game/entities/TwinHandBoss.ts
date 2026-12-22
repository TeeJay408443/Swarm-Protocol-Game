/**
 * Malakor — Two-Handed Secret Boss AI, Transitions & Canvas 2D Renderer
 */

import type { Camera } from '../engine/Camera'
import { GAME_ARENA_SIZE } from '../constants'
import {
  TWIN_HAND_AWAKENING_CUTSCENE_DURATION_SECONDS,
  TWIN_HAND_DIVE_SLAM_DROP_SECONDS,
  TWIN_HAND_DIVE_SLAM_SHOCKWAVE_RADIUS,
  TWIN_HAND_MOUTH_LASER_LENGTH,
  TWIN_HAND_SIDE_WAVE_MARGIN,
  TWIN_HAND_SCREAM_DURATION_SECONDS,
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
  screamTriggered: boolean
  attackTimer: number
  synergyTimer: number
  synergyCount: number
  attackIndex: number
  orbitAngle: number
  handsRemaining: number
  sealFractureLevel: number
  anchorX: number | null
  anchorY: number | null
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
  diveSeq: {
    targets: Array<{ x: number; y: number; hover: number }>
    index: number
    phase: 'hover' | 'slam'
    timer: number
  } | null
  headThrow: {
    originX: number
    originY: number
    phase: 'out' | 'back'
  } | null
  sideWaveSeq: {
    sideX: number
    startY: number
    endY: number
    phase: 'approach' | 'wave'
    timer: number
    duration: number
    fireTimer: number
    fireInterval: number
  } | null
  requiemFired: boolean
  requiemHoldTimer: number
  tellTimer: number
  tellKind: '' | 'synergy' | 'requiem'
  spawnEntrance: { elapsed: number; duration: number } | null
  decals: Array<{ x: number; y: number; r: number; born: number; color: string }>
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
    screamTriggered: false,
    attackTimer: role === 'left_hand' ? 1.35 : role === 'right_hand' ? 1.75 : 2.0,
    synergyTimer: 5.0,
    synergyCount: 0,
    attackIndex: 0,
    orbitAngle: role === 'left_hand' ? Math.PI : role === 'right_hand' ? 0 : -Math.PI / 2,
    handsRemaining: 2,
    sealFractureLevel: 0,
    anchorX: null,
    anchorY: null,
    leftHandEnemy: null,
    rightHandEnemy: null,
    coreEnemy: null,
    dashMove: null,
    diveSeq: null,
    headThrow: null,
    sideWaveSeq: null,
    requiemFired: false,
    requiemHoldTimer: 0,
    tellTimer: 0,
    tellKind: '',
    spawnEntrance: null,
    decals: []
  }
}

export function linkTwinHandEncounter(core: Enemy, leftHand: Enemy, rightHand: Enemy): void {
  const cc = core.getCenter()
  const lc = leftHand.getCenter()
  const rc = rightHand.getCenter()
  const initialAnchorX = clampArena((lc.x + rc.x) * 0.5, 220)
  const initialAnchorY = clampArena(Math.max(cc.y + 295, (lc.y + rc.y) * 0.5), 220)

  if (core.twinHandBoss) {
    core.twinHandBoss.stage = 'sealed_hands'
    core.twinHandBoss.handsRemaining = 2
    core.twinHandBoss.sealFractureLevel = 0
    core.twinHandBoss.synergyTimer = 5.0
    core.twinHandBoss.synergyCount = 0
    core.twinHandBoss.requiemFired = false
    core.twinHandBoss.requiemHoldTimer = 0
    core.twinHandBoss.tellTimer = 0
    core.twinHandBoss.tellKind = ''
    core.twinHandBoss.decals = []
    core.twinHandBoss.anchorX = initialAnchorX
    core.twinHandBoss.anchorY = initialAnchorY
    core.twinHandBoss.leftHandEnemy = leftHand
    core.twinHandBoss.rightHandEnemy = rightHand
    core.twinHandBoss.coreEnemy = core
  }
  if (leftHand.twinHandBoss) {
    leftHand.twinHandBoss.stage = 'sealed_hands'
    leftHand.twinHandBoss.anchorX = initialAnchorX
    leftHand.twinHandBoss.anchorY = initialAnchorY
    leftHand.twinHandBoss.coreEnemy = core
    leftHand.twinHandBoss.leftHandEnemy = leftHand
    leftHand.twinHandBoss.rightHandEnemy = rightHand
  }
  if (rightHand.twinHandBoss) {
    rightHand.twinHandBoss.stage = 'sealed_hands'
    rightHand.twinHandBoss.anchorX = initialAnchorX
    rightHand.twinHandBoss.anchorY = initialAnchorY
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

  if (remaining === 1 && state.stage === 'sealed_hands') {
    core.bossTitle = 'MALAKOR (SEAL CRACKED)'
    // Clear pending dual-hand tether beam and unleash a Seal Fracture shockwave pulse
    core.telegraphs = core.telegraphs.filter((t) => !t.id.startsWith('twin_shackle_beam_'))
    const cc = core.getCenter()
    core.telegraphs.push({
      id: `twin_seal_fracture_${Math.round(state.time * 1000)}`,
      kind: 'orbital_slam',
      x: cc.x,
      y: cc.y,
      radius: 260,
      chargeTimer: 0,
      chargeDuration: 0.9,
      activeTimer: 0,
      activeDuration: 0.42,
      damage: Math.max(30, Math.round(core.damage * 0.95)),
      hasTriggered: false,
      hasDamagedPlayer: false,
      hitCooldown: 0,
      warningLabel: 'SEAL FRACTURE PULSE'
    })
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
  state.screamTriggered = false
  core.isSpawning = false
  core.cutsceneDelayTimer = TWIN_HAND_AWAKENING_CUTSCENE_DURATION_SECONDS
  core.telegraphs = []
  core.projectiles = []
  core.aoeProjectiles = []
  core.bossPhase = 2
  core.bossTitle = 'MALAKOR — UNSEALING...'
}

function triggerUnsealOpeningBarrage(enemy: Enemy, state: TwinHandBossState): void {
  const cc = enemy.getCenter()
  const targetCenter = enemy.target?.getCenter() ?? {
    x: GAME_ARENA_SIZE / 2,
    y: GAME_ARENA_SIZE / 2
  }
  const atkDamage = Math.max(22, Math.round(enemy.damage * 1.05))

  // Ascension Crossfire: two scissored sovereign rays slam through the player's sector
  const crossAngle = Math.atan2(targetCenter.y - cc.y, targetCenter.x - cc.x)
  enemy.telegraphs.push({
    id: `twin_unseal_crossfire_${Math.round(state.time * 1000)}`,
    kind: 'cosmic_laser_walls',
    x: cc.x,
    y: cc.y,
    radius: 30,
    gridLines: [crossAngle - 0.42, crossAngle + 0.42].map((a) => ({
      x1: cc.x,
      y1: cc.y,
      x2: cc.x + Math.cos(a) * TWIN_HAND_MOUTH_LASER_LENGTH,
      y2: cc.y + Math.sin(a) * TWIN_HAND_MOUTH_LASER_LENGTH,
      width: 52,
      color: TWIN_HAND_BOSS_PALETTE.violetRift
    })),
    chargeTimer: 0,
    chargeDuration: 1.25,
    activeTimer: 0,
    activeDuration: 0.55,
    damage: Math.round(atkDamage * 1.18),
    hasTriggered: false,
    hasDamagedPlayer: false,
    hitCooldown: 0,
    warningLabel: 'ASCENSION CROSSFIRE'
  })

  // Ascension Skull Ring: six delayed skull detonations spiral outward from the core
  const ringBlasts = Array.from({ length: 6 }, (_, bIdx) => {
    const ang = (bIdx / 6) * Math.PI * 2 + state.time
    return {
      x: clampArena(cc.x + Math.cos(ang) * (96 + bIdx * 54), 60),
      y: clampArena(cc.y + Math.sin(ang) * (96 + bIdx * 54), 60),
      radius: 96,
      elapsed: -bIdx * 0.16,
      windup: 0.6,
      active: 0.28,
      hasDetonated: false,
      hasDamagedPlayer: false,
      boltCount: 4,
      boltSpeed: 240,
      boltColor: TWIN_HAND_BOSS_PALETTE.ivory,
      angleSeed: state.time + bIdx * 0.5
    }
  })
  enemy.telegraphs.push({
    id: `twin_unseal_skull_ring_${Math.round(state.time * 1000)}`,
    kind: 'tracking_strikes',
    x: cc.x,
    y: cc.y,
    radius: 30,
    trackingBlasts: ringBlasts,
    chargeTimer: 0,
    chargeDuration: 0.4,
    activeTimer: 0,
    activeDuration: 0.6 + 6 * 0.16 + 1.3,
    damage: Math.round(atkDamage * 0.82),
    hasTriggered: false,
    hasDamagedPlayer: false,
    hitCooldown: 0,
    warningLabel: 'ASCENSION SKULL RING'
  })

  for (let s = 0; s < 4; s++) {
    const ang = crossAngle + (s - 1.5) * 0.34
    enemy.projectiles.push({
      x: cc.x,
      y: cc.y,
      width: 17,
      height: 17,
      speed: 300,
      direction: { x: Math.cos(ang), y: Math.sin(ang) },
      homingTurnRate: 1.35,
      homingRemaining: 2.2,
      damage: Math.max(18, Math.round(atkDamage * 0.7)),
      color: TWIN_HAND_BOSS_PALETTE.ivory,
      lifetime: 0,
      maxLifetime: 4.6
    })
  }
}

function triggerOblivionRequiem(
  enemy: Enemy,
  state: TwinHandBossState,
  targetCenter: { x: number; y: number }
): void {
  const ec = enemy.getCenter()
  const atkDamage = Math.max(22, Math.round(enemy.damage * 1.28))

  enemy.bossTitle = 'MALAKOR — OBLIVION REQUIEM'

  // Requiem Cross: four faster, wider sovereign beams sweep from the core's final stand
  enemy.telegraphs.push({
    id: `twin_requiem_cross_${Math.round(state.time * 1000)}`,
    kind: 'rotating_cross_lasers',
    x: ec.x,
    y: ec.y,
    angle: Math.atan2(targetCenter.y - ec.y, targetCenter.x - ec.x),
    turnRate: 1.15,
    beamCount: 4,
    beamSegments: [
      [50, 260],
      [400, 610],
      [750, 980],
      [1110, 1360]
    ],
    radius: 26,
    length: 1360,
    hitCooldown: 0,
    chargeTimer: 0,
    chargeDuration: 1.5,
    activeTimer: 0,
    activeDuration: 5.2,
    damage: Math.round(atkDamage * 1.1),
    hasTriggered: false,
    hasDamagedPlayer: false,
    warningLabel: 'OBLIVION REQUIEM'
  })

  // Requiem Meteor Call: seven final craters collapse around the player's sector
  const zoneRadius = 100
  const clampX = (vx: number) =>
    Math.max(zoneRadius + 16, Math.min(GAME_ARENA_SIZE - zoneRadius - 16, vx))
  const clampY = (vy: number) =>
    Math.max(150, Math.min(GAME_ARENA_SIZE - zoneRadius - 16, vy))
  const cx = clampX(targetCenter.x)
  const cy = clampY(targetCenter.y)
  const meteorOffsets: Array<[number, number]> = [
    [0, 0],
    [-195, -135],
    [195, -135],
    [-195, 135],
    [195, 135],
    [-340, 0],
    [340, 0]
  ]
  enemy.telegraphs.push({
    id: `twin_requiem_meteors_${Math.round(state.time * 1000)}`,
    kind: 'void_meteor_salvo',
    x: cx,
    y: cy,
    radius: zoneRadius,
    subTargets: meteorOffsets.map(([ox, oy]) => ({
      x: clampX(cx + ox),
      y: clampY(cy + oy),
      radius: zoneRadius
    })),
    chargeTimer: 0,
    chargeDuration: 1.7,
    activeTimer: 0,
    activeDuration: 0.55,
    damage: Math.round(atkDamage * 1.12),
    hasTriggered: false,
    hasDamagedPlayer: false,
    warningLabel: 'REQUIEM METEOR CALL'
  })

  // Requiem Skull Barrage: eight skull detonations close the ring on the player
  const barrageBlasts = Array.from({ length: 8 }, (_, bIdx) => {
    const ang = (bIdx / 8) * Math.PI * 2 + state.time
    return {
      x: clampArena(targetCenter.x + Math.cos(ang) * 132, 110),
      y: clampArena(targetCenter.y + Math.sin(ang) * 132, 110),
      radius: 108,
      elapsed: -bIdx * 0.14,
      windup: 0.72,
      active: 0.32,
      hasDetonated: false,
      hasDamagedPlayer: false,
      boltCount: 5,
      boltSpeed: 265,
      boltColor: TWIN_HAND_BOSS_PALETTE.ivory,
      angleSeed: state.time + bIdx * 0.48
    }
  })
  enemy.telegraphs.push({
    id: `twin_requiem_barrage_${Math.round(state.time * 1000)}`,
    kind: 'tracking_strikes',
    x: targetCenter.x,
    y: targetCenter.y,
    radius: 126,
    trackingBlasts: barrageBlasts,
    chargeTimer: 0,
    chargeDuration: 0.5,
    activeTimer: 0,
    activeDuration: 0.72 + 8 * 0.14 + 1.5,
    damage: Math.round(atkDamage * 0.85),
    hasTriggered: false,
    hasDamagedPlayer: false,
    hitCooldown: 0,
    warningLabel: 'REQUIEM SKULL BARRAGE'
  })

  spawnRadialBolts(
    enemy,
    ec.x,
    ec.y,
    14,
    320,
    Math.max(18, Math.round(atkDamage * 0.7)),
    TWIN_HAND_BOSS_PALETTE.violetRift,
    state.time
  )
}

export function unsealTwinHandCore(core: Enemy): void {
  const state = core.twinHandBoss
  if (!state) return
  state.stage = 'unsealed_core'
  state.handsRemaining = 0
  state.sealFractureLevel = 2
  state.attackIndex = 0
  state.requiemFired = false
  state.requiemHoldTimer = 0
  triggerUnsealOpeningBarrage(core, state)
  state.attackTimer = 3.6
  core.isSpawning = false
  core.cutsceneDelayTimer = 0
  core.bossPhase = 2
  core.isEnraged = false
  core.bossTitle = 'MALAKOR, THE UNSEALED'
  core.health = core.maxHealth
}

function advanceTwinHandProjectiles(enemy: Enemy, deltaTime: number): void {
  const targetCenter = enemy.target?.getCenter() ?? null
  for (let i = enemy.projectiles.length - 1; i >= 0; i--) {
    const proj = enemy.projectiles[i]
    if (proj.curveTurnRate) {
      const a = Math.atan2(proj.direction.y, proj.direction.x) + proj.curveTurnRate * deltaTime
      proj.direction = { x: Math.cos(a), y: Math.sin(a) }
    }
    if (proj.homingTurnRate && targetCenter) {      const shouldHome =
        (proj.homingRemaining === undefined || proj.homingRemaining > 0) &&
        (proj.homingStopDistance === undefined ||
          Math.hypot(targetCenter.x - proj.x, targetCenter.y - proj.y) > proj.homingStopDistance)
      if (shouldHome) {
        const currentAngle = Math.atan2(proj.direction.y, proj.direction.x)
        const desiredAngle = Math.atan2(targetCenter.y - proj.y, targetCenter.x - proj.x)
        let diff = desiredAngle - currentAngle
        while (diff > Math.PI) diff -= Math.PI * 2
        while (diff < -Math.PI) diff += Math.PI * 2
        const maxStep = proj.homingTurnRate * deltaTime
        const nextAngle =
          Math.abs(diff) <= maxStep ? desiredAngle : currentAngle + Math.sign(diff) * maxStep
        proj.direction = { x: Math.cos(nextAngle), y: Math.sin(nextAngle) }
        if (proj.homingRemaining !== undefined) {
          proj.homingRemaining -= deltaTime
        }
      }
    }
    if (proj.acceleration) {
      proj.speed = Math.min(proj.maxSpeed ?? proj.speed + proj.acceleration, proj.speed + proj.acceleration * deltaTime)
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
  const targetCenter = enemy.target?.getCenter() ?? null
  for (let i = enemy.telegraphs.length - 1; i >= 0; i--) {
    const t = enemy.telegraphs[i]
    if (!t.hasTriggered) {
      // Sovereign Mouth Laser: anchor on the core and slowly lock aim during the charge
      if (
        t.kind === 'pursuit_beam' &&
        state.role === 'core' &&
        t.warningLabel === 'SOVEREIGN MOUTH LASER'
      ) {
        t.x = center.x
        t.y = center.y
        const len = t.length ?? TWIN_HAND_MOUTH_LASER_LENGTH
        const lockRemaining = t.chargeDuration - t.chargeTimer
        if (targetCenter && lockRemaining > 0.3) {
          const desiredAngle = Math.atan2(targetCenter.y - t.y, targetCenter.x - t.x)
          const curAngle = t.angle ?? desiredAngle
          let diff = desiredAngle - curAngle
          while (diff > Math.PI) diff -= Math.PI * 2
          while (diff < -Math.PI) diff += Math.PI * 2
          const maxStep = 0.55 * deltaTime
          const nextAngle =
            Math.abs(diff) <= maxStep ? desiredAngle : curAngle + Math.sign(diff) * maxStep
          t.angle = nextAngle
          t.endX = t.x + Math.cos(nextAngle) * len
          t.endY = t.y + Math.sin(nextAngle) * len
        } else {
          const lockedAngle = t.angle ?? 0
          t.endX = t.x + Math.cos(lockedAngle) * len
          t.endY = t.y + Math.sin(lockedAngle) * len
        }
      }

      // Keep dual-hand shackle beam tethered dynamically to both hands while winding up
      if (
        state.role === 'core' &&
        t.id.startsWith('twin_shackle_beam_') &&
        t.gridLines?.[0] &&
        state.leftHandEnemy?.isAlive &&
        state.rightHandEnemy?.isAlive
      ) {
        const lc = state.leftHandEnemy.getCenter()
        const rc = state.rightHandEnemy.getCenter()
        t.x = (lc.x + rc.x) * 0.5
        t.y = (lc.y + rc.y) * 0.5
        t.endX = rc.x
        t.endY = rc.y
        t.gridLines[0].x1 = lc.x
        t.gridLines[0].y1 = lc.y
        t.gridLines[0].x2 = rc.x
        t.gridLines[0].y2 = rc.y
      }

      t.chargeTimer += deltaTime
      if (t.chargeTimer >= t.chargeDuration) {
        t.hasTriggered = true
        t.activeTimer = 0
        if (t.kind === 'void_meteor_salvo' && t.subTargets) {
          const riftColor = (t.warningLabel ?? '').includes('TEMPORAL RIFTS') ? '#7C3AED' : '#9A3412'
          for (const zone of t.subTargets) {
            pushTwinDecal(state, zone.x, zone.y, zone.radius * 0.85, riftColor)
          }
        }

        if (t.kind === 'orbital_slam') {
          const isArrival = t.warningLabel === 'SOVEREIGN ARRIVAL'
          const isSealPulse = t.warningLabel === 'SEAL FRACTURE PULSE'
          pushTwinDecal(
            state,
            t.x,
            t.y,
            t.radius,
            t.warningLabel === 'PHANTOM CORE DECOY' ? '#7C3AED' : '#DC2626'
          )
          if (isArrival) {
            spawnRadialBolts(
              enemy,
              t.x,
              t.y,
              16,
              335,
              Math.max(18, Math.round(t.damage * 0.72)),
              TWIN_HAND_BOSS_PALETTE.crimson,
              state.time
            )
            spawnRadialBolts(
              enemy,
              t.x,
              t.y,
              12,
              245,
              Math.max(16, Math.round(t.damage * 0.65)),
              TWIN_HAND_BOSS_PALETTE.coreGold,
              state.time + Math.PI / 12
            )
          } else {
            spawnRadialBolts(
              enemy,
              t.x,
              t.y,
              isSealPulse ? 12 : 7,
              isSealPulse ? 295 : 270,
              Math.max(18, Math.round(t.damage * 0.68)),
              isSealPulse
                ? TWIN_HAND_BOSS_PALETTE.coreGold
                : TWIN_HAND_BOSS_PALETTE.amberGold,
              state.time
            )
          }
        } else if (
          t.kind === 'cosmic_laser_walls' &&
          t.gridLines?.[0] &&
          state.role === 'core' &&
          t.warningLabel === 'SOVEREIGN HEAD THROW' &&
          !state.headThrow &&
          !state.dashMove
        ) {
          const line = t.gridLines[0]
          state.headThrow = { originX: center.x, originY: center.y, phase: 'out' }
          state.dashMove = {
            startX: center.x,
            startY: center.y,
            endX: line.x2,
            endY: line.y2,
            elapsed: 0,
            duration: 0.52
          }
        } else if (
          t.kind === 'cosmic_laser_walls' &&
          t.gridLines?.[0] &&
          state.role === 'right_hand' &&
          t.warningLabel === 'RIFT CLAW SLASH'
        ) {
          const line = t.gridLines[0]
          state.dashMove = {
            startX: center.x,
            startY: center.y,
            endX: line.x2,
            endY: line.y2,
            elapsed: 0,
            duration: 0.2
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
              speed: 325,
              direction: { x: Math.cos(perp), y: Math.sin(perp) },
              damage: Math.max(18, Math.round(t.damage * 0.66)),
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
      if (t.hasDamagedPlayer) {
        t.hitCooldown = (t.hitCooldown ?? 0) + deltaTime
        if (t.hitCooldown >= 0.48) {
          t.hitCooldown = 0
          t.hasDamagedPlayer = false
        }
      }
    } else if (
      (t.kind === 'singularity_grid' || t.kind === 'cosmic_laser_walls') &&
      t.hasTriggered &&
      t.hasDamagedPlayer
    ) {
      t.hitCooldown = (t.hitCooldown ?? 0) + deltaTime
      if (t.hitCooldown >= 0.45) {
        t.hitCooldown = 0
        t.hasDamagedPlayer = false
      }
    } else if (
      t.kind === 'cosmic_laser_walls' &&
      t.warningLabel === 'TETHERED SINGULARITY' &&
      t.hasTriggered &&
      t.gridLines?.length
    ) {
      const spin = (t.turnRate ?? 0.8) * deltaTime
      const cos = Math.cos(spin)
      const sin = Math.sin(spin)
      for (const line of t.gridLines) {
        const rx1 = line.x1 - t.x
        const ry1 = line.y1 - t.y
        const rx2 = line.x2 - t.x
        const ry2 = line.y2 - t.y
        line.x1 = t.x + rx1 * cos - ry1 * sin
        line.y1 = t.y + ry1 * cos + rx1 * sin
        line.x2 = t.x + rx2 * cos - ry2 * sin
        line.y2 = t.y + ry2 * cos + rx2 * sin
      }
      if (t.hasDamagedPlayer) {
        t.hitCooldown = (t.hitCooldown ?? 0) + deltaTime
        if (t.hitCooldown >= 0.45) {
          t.hitCooldown = 0
          t.hasDamagedPlayer = false
        }
      }
    } else if (
      t.kind === 'void_meteor_salvo' &&
      t.warningLabel === 'CHRONOVAPOUR TEMPORAL RIFTS' &&
      t.hasTriggered &&
      t.hasDamagedPlayer
    ) {
      t.hitCooldown = (t.hitCooldown ?? 0) + deltaTime
      if (t.hitCooldown >= 1.15) {
        t.hitCooldown = 0
        t.hasDamagedPlayer = false
      }
    } else if (
      t.kind === 'pursuit_beam' &&
      state.role === 'core' &&
      t.warningLabel === 'SOVEREIGN MOUTH LASER'
    ) {
      // Fired mouth laser chases the player with accelerating, coasting angular velocity so it trails behind
      t.x = center.x
      t.y = center.y
      const len = t.length ?? TWIN_HAND_MOUTH_LASER_LENGTH
      const maxTurn = t.maxTurnRate ?? 2.2
      const accel = t.turnAcceleration ?? 0.9
      let omega = t.orbitAngle ?? 0
      if (targetCenter) {
        const desiredAngle = Math.atan2(targetCenter.y - t.y, targetCenter.x - t.x)
        let diff = desiredAngle - (t.angle ?? 0)
        while (diff > Math.PI) diff -= Math.PI * 2
        while (diff < -Math.PI) diff += Math.PI * 2
        const desiredOmega = Math.max(-maxTurn, Math.min(maxTurn, diff * 2.4))
        const omegaStep = accel * deltaTime
        omega += Math.max(-omegaStep, Math.min(omegaStep, desiredOmega - omega))
      } else {
        omega *= Math.max(0, 1 - deltaTime * 2.5)
      }
      t.orbitAngle = omega
      const nextAngle = (t.angle ?? 0) + omega * deltaTime
      t.angle = nextAngle
      t.endX = t.x + Math.cos(nextAngle) * len
      t.endY = t.y + Math.sin(nextAngle) * len
      if (t.hasDamagedPlayer) {
        t.hitCooldown = (t.hitCooldown ?? 0) + deltaTime
        if (t.hitCooldown >= 0.55) {
          t.hitCooldown = 0
          t.hasDamagedPlayer = false
        }
      }
    } else if (t.kind === 'tracking_strikes' && t.trackingBlasts) {
      let allFinished = true
      for (const blast of t.trackingBlasts) {
        blast.elapsed += deltaTime
        if (!blast.hasDetonated && blast.elapsed >= blast.windup) {
          blast.hasDetonated = true
          pushTwinDecal(state, blast.x, blast.y, blast.radius, '#7F1D1D')
          spawnRadialBolts(
            enemy,
            blast.x,
            blast.y,
            blast.boltCount ?? (state.stage === 'enraged_core' ? 6 : 4),
            blast.boltSpeed ?? 255,
            Math.max(18, Math.round(t.damage * 0.6)),
            blast.boltColor ?? TWIN_HAND_BOSS_PALETTE.crimson,
            blast.angleSeed ?? Math.PI / 4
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

function diveSlamHoverDuration(index: number): number {
  return Math.max(0.62, 1.05 - index * 0.14)
}

function triggerTwinHandDiveSlam(
  enemy: Enemy,
  state: TwinHandBossState,
  targetCenter: { x: number; y: number },
  fury: boolean
): void {
  const idx = state.attackIndex++
  const slamCount = fury ? 4 : 3
  const offsets = [0, 118, -118, 236]
  const atkDamage = Math.max(12, Math.round(enemy.damage * 1.15))
  const targets: Array<{ x: number; y: number; hover: number }> = []
  let hoverAcc = 0
  for (let i = 0; i < slamCount; i++) {
    const slamX = clampArena(targetCenter.x + offsets[i], 110)
    const slamY = clampArena(targetCenter.y, 110)
    const hover = diveSlamHoverDuration(i)
    hoverAcc += hover
    enemy.telegraphs.push({
      id: `twin_dive_slam_${Math.round(state.time * 1000)}_${idx}_${i}`,
      kind: 'orbital_slam',
      x: slamX,
      y: slamY,
      radius: fury ? 128 : 112,
      chargeTimer: 0,
      chargeDuration: hoverAcc + (i + 1) * TWIN_HAND_DIVE_SLAM_DROP_SECONDS,
      activeTimer: 0,
      activeDuration: 0.34,
      damage: Math.round(atkDamage * 1.2),
      hasTriggered: false,
      hasDamagedPlayer: false,
      hitCooldown: 0,
      warningLabel: 'SOVEREIGN DIVE SLAM'
    })
    targets.push({ x: slamX, y: slamY, hover })
  }
  state.diveSeq = { targets, index: 0, phase: 'hover', timer: targets[0].hover }
  state.attackTimer = 1.2
}

function finishTwinHandDiveSlam(enemy: Enemy, state: TwinHandBossState): void {
  const seq = state.diveSeq
  if (!seq) return
  const target = seq.targets[seq.index]
  enemy.telegraphs.push({
    id: `twin_dive_shockwave_${Math.round(state.time * 1000)}_${seq.index}`,
    kind: 'orbital_slam',
    x: target.x,
    y: target.y,
    radius: TWIN_HAND_DIVE_SLAM_SHOCKWAVE_RADIUS,
    chargeTimer: 0,
    chargeDuration: 0,
    activeTimer: 0,
    activeDuration: 0.32,
    damage: Math.max(10, Math.round(enemy.damage * 0.9)),
    hasTriggered: false,
    hasDamagedPlayer: false,
    hitCooldown: 0,
    warningLabel: 'DIVE SLAM SHOCKWAVE'
  })
  seq.index += 1
  if (seq.index >= seq.targets.length) {
    state.diveSeq = null
  } else {
    seq.phase = 'hover'
    seq.timer = seq.targets[seq.index].hover
  }
}

function triggerTwinHandSideWave(
  enemy: Enemy,
  state: TwinHandBossState,
  fury: boolean
): void {
  const sideX =
    state.role === 'left_hand' ? TWIN_HAND_SIDE_WAVE_MARGIN : GAME_ARENA_SIZE - TWIN_HAND_SIDE_WAVE_MARGIN
  state.sideWaveSeq = {
    sideX,
    startY: 150,
    endY: GAME_ARENA_SIZE - 190,
    phase: 'approach',
    timer: 0,
    duration: fury ? 1.25 : 1.6,
    fireTimer: 0,
    fireInterval: fury ? 0.24 : 0.32
  }
}

function triggerSkullVolley(
  enemy: Enemy,
  state: TwinHandBossState,
  targetCenter: { x: number; y: number },
  fury: boolean
): void {  const ec = enemy.getCenter()
  const count = fury ? 4 : 3
  const aim = Math.atan2(targetCenter.y - ec.y, targetCenter.x - ec.x)
  for (let i = 0; i < count; i++) {
    const a = aim + (i - (count - 1) / 2) * 0.34
    enemy.projectiles.push({
      x: ec.x,
      y: ec.y,
      width: 17,
      height: 17,
      speed: 195,
      acceleration: 42,
      maxSpeed: 330,
      direction: { x: Math.cos(a), y: Math.sin(a) },
      homingTurnRate: 1.85,
      homingRemaining: 3.4,
      damage: Math.round(enemy.damage * 0.78),
      color: TWIN_HAND_BOSS_PALETTE.ivory,
      malakorSkull: true,
      lifetime: 0,
      maxLifetime: 5.6
    })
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
  const atkDamage = Math.max(16, Math.round(enemy.damage * (fury ? 1.24 : 1.04)))
  const pattern = idx % 7

  if (pattern === 5) {
    triggerTwinHandSideWave(enemy, state, fury)
  } else if (pattern === 3) {
    triggerTwinHandDiveSlam(enemy, state, targetCenter, fury)
  } else if (pattern === 4) {
    triggerSkullVolley(enemy, state, targetCenter, fury)
  } else if (pattern === 6) {
    // Gravity Flail Sweep: sequential gauntlet slams arc around the player and burst bolts
    const blastCount = fury ? 5 : 4
    const baseAngle = Math.atan2(targetCenter.y - ec.y, targetCenter.x - ec.x)
    const blasts = Array.from({ length: blastCount }, (_, bIdx) => {
      const ang = baseAngle + (bIdx - (blastCount - 1) / 2) * 0.72
      const dist = 96 + bIdx * 58
      return {
        x: clampArena(targetCenter.x + Math.cos(ang) * dist, 70),
        y: clampArena(targetCenter.y + Math.sin(ang) * dist, 70),
        radius: 92,
        elapsed: -bIdx * 0.2,
        windup: 0.6,
        active: 0.3,
        hasDetonated: false,
        hasDamagedPlayer: false,
        boltCount: 3,
        boltSpeed: 240,
        boltColor: TWIN_HAND_BOSS_PALETTE.violetRift,
        angleSeed: ang + Math.PI / 2
      }
    })
    enemy.telegraphs.push({
      id: `twin_left_flail_${Math.round(state.time * 1000)}_${idx}`,
      kind: 'tracking_strikes',
      x: targetCenter.x,
      y: targetCenter.y,
      radius: 98,
      trackingBlasts: blasts,
      chargeTimer: 0,
      chargeDuration: 0.35,
      activeTimer: 0,
      activeDuration: 0.55 + blastCount * 0.2 + 1.2,
      damage: Math.round(atkDamage * 0.95),
      hasTriggered: false,
      hasDamagedPlayer: false,
      hitCooldown: 0,
      warningLabel: 'GRAVITY FLAIL SWEEP'
    })
  } else if (pattern === 0) {
    const slamX = clampArena(targetCenter.x, 120)
    const slamY = clampArena(targetCenter.y, 120)
    const telegraph: BossTelegraphAttack = {
      id: `twin_left_slam_${Math.round(state.time * 1000)}_${idx}`,
      kind: 'orbital_slam',
      x: slamX,
      y: slamY,
      radius: fury ? 156 : 138,
      chargeTimer: 0,
      chargeDuration: fury ? 0.8 : 0.98,
      activeTimer: 0,
      activeDuration: 0.36,
      damage: Math.round(atkDamage * 1.28),
      hasTriggered: false,
      hasDamagedPlayer: false,
      hitCooldown: 0,
      warningLabel: 'BASTION FIST SLAM'
    }
    enemy.telegraphs.push(telegraph)
  } else if (pattern === 1) {
    const aim = Math.atan2(targetCenter.y - ec.y, targetCenter.x - ec.x)
    const count = fury ? 7 : 5
    const spread = fury ? 1.02 : 0.78
    for (let i = 0; i < count; i++) {
      const a = aim - spread / 2 + (i / (count - 1)) * spread
      enemy.projectiles.push({
        x: ec.x,
        y: ec.y,
        width: 15,
        height: 15,
        speed: fury ? 405 : 355,
        direction: { x: Math.cos(a), y: Math.sin(a) },
        damage: Math.round(atkDamage * 0.85),
        color: i % 2 === 0 ? TWIN_HAND_BOSS_PALETTE.crimson : TWIN_HAND_BOSS_PALETTE.amberGold,
        lifetime: 0,
        maxLifetime: 5.2
      })
    }
  } else {
    // 3rd Move: Earthshatter Aftershock — double sequential fist stomps
    const count = fury ? 3 : 2
    const blasts = Array.from({ length: count }, (_, bIdx) => {
      const offsetAngle = Math.atan2(targetCenter.y - ec.y, targetCenter.x - ec.x) + (bIdx - 0.5) * 0.65
      const stepDist = bIdx * 110
      return {
        x: clampArena(targetCenter.x + Math.cos(offsetAngle) * stepDist, 120),
        y: clampArena(targetCenter.y + Math.sin(offsetAngle) * stepDist, 120),
        radius: fury ? 128 : 114,
        elapsed: -bIdx * 0.28,
        windup: fury ? 0.72 : 0.88,
        active: 0.32,
        hasDetonated: false,
        hasDamagedPlayer: false
      }
    })
    enemy.telegraphs.push({
      id: `twin_left_aftershock_${Math.round(state.time * 1000)}_${idx}`,
      kind: 'tracking_strikes',
      x: targetCenter.x,
      y: targetCenter.y,
      radius: 120,
      trackingBlasts: blasts,
      chargeTimer: 0,
      chargeDuration: 0.38,
      activeTimer: 0,
      activeDuration: 2.8,
      damage: Math.round(atkDamage * 1.15),
      hasTriggered: false,
      hasDamagedPlayer: false,
      hitCooldown: 0,
      warningLabel: 'EARTHSHATTER AFTERSHOCK'
    })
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
  const atkDamage = Math.max(15, Math.round(enemy.damage * (fury ? 1.24 : 1.04)))
  const pattern = idx % 7

  if (pattern === 5) {
    triggerTwinHandSideWave(enemy, state, fury)
  } else if (pattern === 3) {
    triggerTwinHandDiveSlam(enemy, state, targetCenter, fury)
  } else if (pattern === 4) {
    triggerSkullVolley(enemy, state, targetCenter, fury)
  } else if (pattern === 6) {
    // Cursed Mirror Fan: a weaving fan of curved rift bolts that fold back toward the player
    const aim = Math.atan2(targetCenter.y - ec.y, targetCenter.x - ec.x)
    const fanCount = fury ? 3 : 2
    for (let p = 0; p < fanCount; p++) {
      const curveSign = p % 2 === 0 ? -1 : 1
      for (let s = -1; s <= 1; s++) {
        const a = aim + s * 0.34
        enemy.projectiles.push({
          x: ec.x,
          y: ec.y,
          width: 14,
          height: 14,
          speed: 335 + p * 45,
          direction: { x: Math.cos(a), y: Math.sin(a) },
          curveTurnRate: curveSign * (0.52 + p * 0.16),
          damage: Math.round(atkDamage * 0.82),
          color: p % 2 === 0 ? TWIN_HAND_BOSS_PALETTE.crimson : TWIN_HAND_BOSS_PALETTE.violetRift,
          lifetime: 0,
          maxLifetime: 5.2
        })
      }
    }
  } else if (pattern === 0) {
    const angle = Math.atan2(targetCenter.y - ec.y, targetCenter.x - ec.x)
    const dist = Math.min(
      520,
      Math.max(360, Math.hypot(targetCenter.x - ec.x, targetCenter.y - ec.y) + 120)
    )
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
          width: fury ? 66 : 54,
          color: TWIN_HAND_BOSS_PALETTE.violetRift
        }
      ],
      chargeTimer: 0,
      chargeDuration: fury ? 0.6 : 0.78,
      activeTimer: 0,
      activeDuration: 0.2,
      damage: Math.round(atkDamage * 1.18),
      hasTriggered: false,
      hasDamagedPlayer: false,
      hitCooldown: 0,
      warningLabel: 'RIFT CLAW SLASH'
    }
    enemy.telegraphs.push(telegraph)
  } else if (pattern === 1) {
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
          speed: 375 + p * 25,
          direction: { x: Math.cos(a), y: Math.sin(a) },
          curveTurnRate: -curveSign * 0.68,
          damage: Math.round(atkDamage * 0.8),
          color: p % 2 === 0 ? TWIN_HAND_BOSS_PALETTE.violetRift : TWIN_HAND_BOSS_PALETTE.crimson,
          lifetime: 0,
          maxLifetime: 5.2
        })
      }
    }
  } else {
    // 3rd Move: Scissor Rift X-Cut across the player's current sector
    const halfSpan = fury ? 255 : 220
    const cx = clampArena(targetCenter.x, 120)
    const cy = clampArena(targetCenter.y, 120)
    const baseRot = Math.atan2(targetCenter.y - ec.y, targetCenter.x - ec.x) + Math.PI / 4
    const lines = [baseRot, baseRot + Math.PI / 2].map((ang) => ({
      x1: clampArena(cx - Math.cos(ang) * halfSpan, 40),
      y1: clampArena(cy - Math.sin(ang) * halfSpan, 40),
      x2: clampArena(cx + Math.cos(ang) * halfSpan, 40),
      y2: clampArena(cy + Math.sin(ang) * halfSpan, 40),
      width: fury ? 44 : 38,
      color: TWIN_HAND_BOSS_PALETTE.crimson
    }))
    enemy.telegraphs.push({
      id: `twin_right_xcut_${Math.round(state.time * 1000)}_${idx}`,
      kind: 'cosmic_laser_walls',
      x: cx,
      y: cy,
      radius: 24,
      gridLines: lines,
      chargeTimer: 0,
      chargeDuration: fury ? 0.72 : 0.9,
      activeTimer: 0,
      activeDuration: 0.34,
      damage: Math.round(atkDamage * 1.15),
      hasTriggered: false,
      hasDamagedPlayer: false,
      hitCooldown: 0,
      warningLabel: 'SCISSOR RIFT X-CUT'
    })
  }
}

function triggerCoreDualHandSynergy(
  core: Enemy,
  state: TwinHandBossState,
  targetCenter: { x: number; y: number }
): void {
  if (!state.leftHandEnemy?.isAlive || !state.rightHandEnemy?.isAlive) return
  const lc = state.leftHandEnemy.getCenter()
  const rc = state.rightHandEnemy.getCenter()
  const atkDamage = Math.max(19, Math.round(core.damage * 0.9))
  state.synergyCount += 1

  if (state.synergyCount % 2 === 0) {
    // Twin Sovereign Crossfire: both hands scissor aimed rift lances through the player
    // and follow up with homing cursed skull volleys from each gauntlet
    const aim = Math.atan2(targetCenter.y - ((lc.y + rc.y) / 2), targetCenter.x - ((lc.x + rc.x) / 2))
    const lanceLength = 980
    const lines = [lc, rc].map((origin) => ({
      x1: origin.x,
      y1: origin.y,
      x2: clampArena(origin.x + Math.cos(aim) * lanceLength, 32),
      y2: clampArena(origin.y + Math.sin(aim) * lanceLength, 32),
      width: 48,
      color: TWIN_HAND_BOSS_PALETTE.violetRift
    }))
    core.telegraphs.push({
      id: `twin_crossfire_${Math.round(state.time * 1000)}`,
      kind: 'cosmic_laser_walls',
      x: (lc.x + rc.x) * 0.5,
      y: (lc.y + rc.y) * 0.5,
      endX: lines[0].x2,
      endY: lines[0].y2,
      radius: 26,
      gridLines: lines,
      chargeTimer: 0,
      chargeDuration: 1.15,
      activeTimer: 0,
      activeDuration: 0.5,
      damage: Math.round(atkDamage * 1.1),
      hasTriggered: false,
      hasDamagedPlayer: false,
      hitCooldown: 0,
      warningLabel: 'TWIN SOVEREIGN CROSSFIRE'
    })
    for (const origin of [lc, rc]) {
      for (const side of [-1, 1]) {
        core.projectiles.push({
          x: origin.x,
          y: origin.y,
          width: 15,
          height: 15,
          speed: 300,
          direction: {
            x: Math.cos(aim + side * 0.42),
            y: Math.sin(aim + side * 0.42)
          },
          homingTurnRate: 1.5,
          homingRemaining: 1.9,
          damage: Math.max(14, Math.round(atkDamage * 0.72)),
          color: TWIN_HAND_BOSS_PALETTE.crimson,
          lifetime: 0,
          maxLifetime: 5
        })
      }
    }
    return
  }

  core.telegraphs.push({
    id: `twin_shackle_beam_${Math.round(state.time * 1000)}`,
    kind: 'cosmic_laser_walls',
    x: (lc.x + rc.x) * 0.5,
    y: (lc.y + rc.y) * 0.5,
    endX: rc.x,
    endY: rc.y,
    radius: 26,
    gridLines: [
      {
        x1: lc.x,
        y1: lc.y,
        x2: rc.x,
        y2: rc.y,
        width: 46,
        color: TWIN_HAND_BOSS_PALETTE.amberGold
      }
    ],
    chargeTimer: 0,
    chargeDuration: 1.05,
    activeTimer: 0,
    activeDuration: 0.48,
    damage: atkDamage,
    hasTriggered: false,
    hasDamagedPlayer: false,
    hitCooldown: 0,
    warningLabel: 'OBSIDIAN SHACKLE BEAM'
  })
}

function triggerUnsealedCoreAttack(
  enemy: Enemy,
  state: TwinHandBossState,
  targetCenter: { x: number; y: number }
): void {
  const ec = enemy.getCenter()
  const enraged = state.stage === 'enraged_core'
  const idx = state.attackIndex++
  const atkDamage = Math.max(22, Math.round(enemy.damage * (enraged ? 1.28 : 1.05)))

  const pattern = idx % 15
  if (pattern === 0) {
    // Phantom Gauntlet Pincer Barrage around the player
    const blastCount = enraged ? 5 : 3
    const blasts = Array.from({ length: blastCount }, (_, bIdx) => {
      const ang = (bIdx / blastCount) * Math.PI * 2 + state.time
      const offsetDist = bIdx === 0 ? 0 : 128
      return {
        x: clampArena(targetCenter.x + Math.cos(ang) * offsetDist, 120),
        y: clampArena(targetCenter.y + Math.sin(ang) * offsetDist, 120),
        radius: enraged ? 136 : 120,
        elapsed: -bIdx * 0.22,
        windup: enraged ? 0.74 : 0.88,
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
      radius: 126,
      trackingBlasts: blasts,
      chargeTimer: 0,
      chargeDuration: 0.42,
      activeTimer: 0,
      activeDuration: 3.5,
      damage: Math.round(atkDamage * 1.22),
      hasTriggered: false,
      hasDamagedPlayer: false,
      hitCooldown: 0,
      warningLabel: 'PHANTOM GAUNTLET BARRAGE'
    })
  } else if (pattern === 1) {
    // Sovereign Mouth Laser: the core glides to the arena center, charges a beam in its maw,
    // then the fired beam hunts the player with accelerating, coasting turn speed
    const aimAngle = Math.atan2(targetCenter.y - ec.y, targetCenter.x - ec.x)
    enemy.telegraphs.push({
      id: `twin_core_mouth_laser_${Math.round(state.time * 1000)}_${idx}`,
      kind: 'pursuit_beam',
      x: ec.x,
      y: ec.y,
      endX: ec.x + Math.cos(aimAngle) * TWIN_HAND_MOUTH_LASER_LENGTH,
      endY: ec.y + Math.sin(aimAngle) * TWIN_HAND_MOUTH_LASER_LENGTH,
      angle: aimAngle,
      turnRate: 0.55,
      turnAcceleration: enraged ? 0.8 : 0.62,
      maxTurnRate: enraged ? 2.05 : 1.55,
      radius: enraged ? 100 : 80,
      length: TWIN_HAND_MOUTH_LASER_LENGTH,
      chargeTimer: 0,
      chargeDuration: enraged ? 1.6 : 2.0,
      activeTimer: 0,
      activeDuration: enraged ? 6.5 : 5.4,
      damage: Math.round(atkDamage * 1.25),
      hasTriggered: false,
      hasDamagedPlayer: false,
      warningLabel: 'SOVEREIGN MOUTH LASER'
    })
  } else if (pattern === 2) {
    // Sovereign Nova Volley + Aimed Crimson Spear Fan
    const ringCount = enraged ? 16 : 11
    spawnRadialBolts(
      enemy,
      ec.x,
      ec.y,
      ringCount,
      enraged ? 345 : 295,
      Math.round(atkDamage * 0.86),
      TWIN_HAND_BOSS_PALETTE.coreGold,
      state.time
    )
    const aim = Math.atan2(targetCenter.y - ec.y, targetCenter.x - ec.x)
    const fanHalf = enraged ? 3 : 2
    for (let s = -fanHalf; s <= fanHalf; s++) {
      const a = aim + s * 0.14
      enemy.projectiles.push({
        x: ec.x,
        y: ec.y,
        width: 16,
        height: 16,
        speed: enraged ? 445 : 385,
        direction: { x: Math.cos(a), y: Math.sin(a) },
        damage: Math.round(atkDamage * 0.96),
        color: TWIN_HAND_BOSS_PALETTE.crimson,
        lifetime: 0,
        maxLifetime: 4.5
      })
    }
  } else if (pattern === 4) {
    // Sovereign Skull Spiral: rotating ring bursts of bone-white bolts
    const burstCount = enraged ? 7 : 5
    const blasts = Array.from({ length: burstCount }, (_, bIdx) => ({
      x: ec.x,
      y: ec.y,
      radius: 26,
      elapsed: -bIdx * 0.17,
      windup: 0.5,
      active: 0.2,
      hasDetonated: false,
      hasDamagedPlayer: false,
      boltCount: 5,
      boltSpeed: 250 + bIdx * 14,
      boltColor: TWIN_HAND_BOSS_PALETTE.ivory,
      angleSeed: state.time + bIdx * 0.52
    }))
    enemy.telegraphs.push({
      id: `twin_core_skull_spiral_${Math.round(state.time * 1000)}_${idx}`,
      kind: 'tracking_strikes',
      x: ec.x,
      y: ec.y,
      radius: 30,
      trackingBlasts: blasts,
      chargeTimer: 0,
      chargeDuration: 0.3,
      activeTimer: 0,
      activeDuration: 0.5 + burstCount * 0.17 + 1.4,
      damage: Math.round(atkDamage * 0.75),
      hasTriggered: false,
      hasDamagedPlayer: false,
      hitCooldown: 0,
      warningLabel: 'SOVEREIGN SKULL SPIRAL'
    })
  } else if (pattern === 5) {
    // Sovereign Head Throw: spinning skull rockets across the arena through the player's sector
    const throwAngle = Math.atan2(targetCenter.y - ec.y, targetCenter.x - ec.x)
    const throwDist = 900
    const endX = clampArena(ec.x + Math.cos(throwAngle) * throwDist, 60)
    const endY = clampArena(ec.y + Math.sin(throwAngle) * throwDist, 60)
    enemy.telegraphs.push({
      id: `twin_core_head_throw_${Math.round(state.time * 1000)}_${idx}`,
      kind: 'cosmic_laser_walls',
      x: ec.x,
      y: ec.y,
      endX,
      endY,
      radius: 30,
      gridLines: [
        {
          x1: ec.x,
          y1: ec.y,
          x2: endX,
          y2: endY,
          width: 42,
          color: TWIN_HAND_BOSS_PALETTE.coreGold
        }
      ],
      chargeTimer: 0,
      chargeDuration: enraged ? 0.8 : 0.95,
      activeTimer: 0,
      activeDuration: 0.3,
      damage: Math.round(atkDamage * 1.05),
      hasTriggered: false,
      hasDamagedPlayer: false,
      hitCooldown: 0,
      warningLabel: 'SOVEREIGN HEAD THROW'
    })
  } else if (pattern === 6) {
    // Phantom Hand Sweep: ghost gauntlets spin around the core, slamming outward in a widening spiral
    const sweepCount = enraged ? 10 : 7
    const baseAngle = Math.atan2(targetCenter.y - ec.y, targetCenter.x - ec.x)
    const blasts = Array.from({ length: sweepCount }, (_, bIdx) => {
      const ang = baseAngle + bIdx * (enraged ? 0.82 : 0.66)
      const dist = 70 + bIdx * 62
      return {
        x: clampArena(ec.x + Math.cos(ang) * dist, 60),
        y: clampArena(ec.y + Math.sin(ang) * dist, 60),
        radius: 92,
        elapsed: -bIdx * 0.15,
        windup: 0.55,
        active: 0.3,
        hasDetonated: false,
        hasDamagedPlayer: false,
        boltCount: 3,
        boltSpeed: 235,
        boltColor: TWIN_HAND_BOSS_PALETTE.violetRift,
        angleSeed: ang
      }
    })
    enemy.telegraphs.push({
      id: `twin_core_hand_sweep_${Math.round(state.time * 1000)}_${idx}`,
      kind: 'tracking_strikes',
      x: ec.x,
      y: ec.y,
      radius: 96,
      trackingBlasts: blasts,
      chargeTimer: 0,
      chargeDuration: 0.35,
      activeTimer: 0,
      activeDuration: 0.55 + sweepCount * 0.15 + 1.2,
      damage: Math.round(atkDamage * 0.9),
      hasTriggered: false,
      hasDamagedPlayer: false,
      hitCooldown: 0,
      warningLabel: 'PHANTOM HAND SWEEP'
    })
  } else if (pattern === 7) {
    // Brimstone Hellstorm Wall: a towering flame wall crosses the arena with a single safe gap
    const wallY = clampArena(targetCenter.y, 150)
    const gapX = clampArena(150 + ((idx * 197) % Math.max(1, GAME_ARENA_SIZE - 300)), 160)
    const gapHalf = enraged ? 96 : 118
    const wallColor = enraged ? TWIN_HAND_BOSS_PALETTE.violetRift : TWIN_HAND_BOSS_PALETTE.crimson
    const segments = [
      {
        x1: clampArena(30, 32),
        y1: wallY,
        x2: clampArena(gapX - gapHalf, 32),
        y2: wallY,
        width: 56,
        color: wallColor
      },
      {
        x1: clampArena(gapX + gapHalf, 32),
        y1: wallY,
        x2: clampArena(GAME_ARENA_SIZE - 30, 32),
        y2: wallY,
        width: 56,
        color: wallColor
      }
    ].filter((seg) => seg.x2 - seg.x1 > 60)
    if (segments.length > 0) {
      enemy.telegraphs.push({
        id: `twin_core_hellstorm_${Math.round(state.time * 1000)}_${idx}`,
        kind: 'cosmic_laser_walls',
        x: gapX,
        y: wallY,
        radius: 30,
        gridLines: segments,
        chargeTimer: 0,
        chargeDuration: enraged ? 1.0 : 1.25,
        activeTimer: 0,
        activeDuration: 0.5,
        damage: Math.round(atkDamage * 1.18),
        hasTriggered: false,
        hasDamagedPlayer: false,
        hitCooldown: 0,
        warningLabel: 'BRIMSTONE HELLSTORM'
      })
    }
  } else if (pattern === 8) {
    // Shadowflame Rays: Calamitas-style triple aimed beams bursting from the core
    const aim = Math.atan2(targetCenter.y - ec.y, targetCenter.x - ec.x)
    const rayLen = TWIN_HAND_MOUTH_LASER_LENGTH
    const rayOffsets = enraged ? [-0.38, 0, 0.38] : [-0.3, 0.3]
    const rayLines = rayOffsets.map((off, rIdx) => {
      const a = aim + off
      return {
        x1: ec.x,
        y1: ec.y,
        x2: ec.x + Math.cos(a) * rayLen,
        y2: ec.y + Math.sin(a) * rayLen,
        width: rIdx === rayOffsets.indexOf(0) || rayOffsets.length === 2 ? 48 : 54,
        color: rIdx === 1 && rayOffsets.length === 3 ? TWIN_HAND_BOSS_PALETTE.violetRift : TWIN_HAND_BOSS_PALETTE.crimson
      }
    })
    enemy.telegraphs.push({
      id: `twin_core_shadowflame_${Math.round(state.time * 1000)}_${idx}`,
      kind: 'cosmic_laser_walls',
      x: ec.x,
      y: ec.y,
      radius: 30,
      gridLines: rayLines,
      chargeTimer: 0,
      chargeDuration: enraged ? 0.85 : 1.05,
      activeTimer: 0,
      activeDuration: 0.44,
      damage: Math.round(atkDamage * 1.2),
      hasTriggered: false,
      hasDamagedPlayer: false,
      hitCooldown: 0,
      warningLabel: 'SHADOWFLAME RAYS'
    })
  } else if (pattern === 9) {
    // Oblivion Cross: four sweeping sovereign beams anchored on the core with wide dodge gaps
    const initialAngle = Math.atan2(targetCenter.y - ec.y, targetCenter.x - ec.x)
    enemy.telegraphs.push({
      id: `twin_core_oblivion_cross_${Math.round(state.time * 1000)}_${idx}`,
      kind: 'rotating_cross_lasers',
      x: ec.x,
      y: ec.y,
      angle: initialAngle,
      turnRate: enraged ? 0.95 : 0.72,
      beamCount: 4,
      beamSegments: [
        [50, 210],
        [370, 530],
        [690, 860],
        [1020, 1360]
      ],
      radius: 26,
      length: 1360,
      hitCooldown: 0,
      chargeTimer: 0,
      chargeDuration: enraged ? 1.15 : 1.4,
      activeTimer: 0,
      activeDuration: enraged ? 2.8 : 2.4,
      damage: Math.round(atkDamage * 1.05),
      hasTriggered: false,
      hasDamagedPlayer: false,
      warningLabel: 'OBLIVION CROSS'
    })
  } else if (pattern === 10) {
    // Chronovapour Singularity: full-arena laser strips form 9 cells with one safe lattice gap
    const beamThick = 92
    const bounds = { left: 0, top: 0, width: GAME_ARENA_SIZE, height: GAME_ARENA_SIZE }
    const v1 = bounds.width * 0.3 - beamThick / 2
    const v2 = bounds.width * 0.7 - beamThick / 2
    const h1 = bounds.height * 0.34 - beamThick / 2
    const h2 = bounds.height * 0.72 - beamThick / 2
    enemy.telegraphs.push({
      id: `twin_core_chronovapour_${Math.round(state.time * 1000)}_${idx}`,
      kind: 'singularity_grid',
      x: bounds.width / 2,
      y: bounds.height / 2,
      radius: beamThick / 2,
      bounds,
      gridRects: [
        { x: v1, y: bounds.top, width: beamThick, height: bounds.height },
        { x: v2, y: bounds.top, width: beamThick, height: bounds.height },
        { x: bounds.left, y: h1, width: bounds.width, height: beamThick },
        { x: bounds.left, y: h2, width: bounds.width, height: beamThick }
      ],
      chargeTimer: 0,
      chargeDuration: enraged ? 1.2 : 1.45,
      activeTimer: 0,
      activeDuration: enraged ? 0.7 : 0.6,
      damage: Math.round(atkDamage * 1.1),
      hasTriggered: false,
      hasDamagedPlayer: false,
      hitCooldown: 0,
      accentPrimary: TWIN_HAND_BOSS_PALETTE.crimson,
      accentSecondary: TWIN_HAND_BOSS_PALETTE.coreGold,
      warningLabel: 'CHRONOVAPOUR SINGULARITY'
    })
  } else if (pattern === 11) {
    // Oblivion Meteor Call: seven craters frame the player's zone with dodge pockets between them
    const zoneRadius = enraged ? 96 : 86
    const clampX = (vx: number) => Math.max(zoneRadius + 16, Math.min(GAME_ARENA_SIZE - zoneRadius - 16, vx))
    const clampY = (vy: number) => Math.max(150, Math.min(GAME_ARENA_SIZE - zoneRadius - 16, vy))
    const cx = clampX(targetCenter.x)
    const cy = clampY(targetCenter.y)
    const offsets: Array<[number, number]> = [
      [0, 0],
      [-195, -135],
      [195, -135],
      [-195, 135],
      [195, 135],
      [-340, 0],
      [340, 0]
    ]
    enemy.telegraphs.push({
      id: `twin_core_meteor_call_${Math.round(state.time * 1000)}_${idx}`,
      kind: 'void_meteor_salvo',
      x: cx,
      y: cy,
      radius: zoneRadius,
      subTargets: offsets.map(([ox, oy]) => ({
        x: clampX(cx + ox),
        y: clampY(cy + oy),
        radius: zoneRadius
      })),
      chargeTimer: 0,
      chargeDuration: enraged ? 1.25 : 1.42,
      activeTimer: 0,
      activeDuration: 0.45,
      damage: Math.round(atkDamage * 1.12),
      hasTriggered: false,
      hasDamagedPlayer: false,
      warningLabel: 'OBLIVION METEOR CALL'
    })
  } else if (pattern === 12) {
    // Chronovapour Temporal Rifts: lingering void zones that flare periodically and sap the hero's ability time
    const zoneRadius = enraged ? 118 : 106
    const clampRift = (v: number) => Math.max(zoneRadius + 14, Math.min(GAME_ARENA_SIZE - zoneRadius - 14, v))
    const baseAngle = Math.atan2(targetCenter.y - ec.y, targetCenter.x - ec.x) + state.time * 0.7
    const riftOffsets: Array<[number, number]> = [
      [0, 0],
      [-236, 96],
      [236, 96]
    ]
    enemy.telegraphs.push({
      id: `twin_core_temporal_rifts_${Math.round(state.time * 1000)}_${idx}`,
      kind: 'void_meteor_salvo',
      x: clampRift(targetCenter.x),
      y: clampRift(targetCenter.y),
      radius: zoneRadius,
      subTargets: riftOffsets.map(([ox, oy]) => {
        const ang = baseAngle
        const rx = ox * Math.cos(ang) - oy * Math.sin(ang)
        const ry = ox * Math.sin(ang) + oy * Math.cos(ang)
        return {
          x: clampRift(targetCenter.x + rx),
          y: clampRift(targetCenter.y + ry),
          radius: zoneRadius
        }
      }),
      chargeTimer: 0,
      chargeDuration: enraged ? 1.05 : 1.25,
      activeTimer: 0,
      activeDuration: enraged ? 5.4 : 4.6,
      damage: Math.round(atkDamage * 0.78),
      hasTriggered: false,
      hasDamagedPlayer: false,
      hitCooldown: 0,
      accentPrimary: TWIN_HAND_BOSS_PALETTE.violetRift,
      accentSecondary: TWIN_HAND_BOSS_PALETTE.coreGold,
      warningLabel: 'CHRONOVAPOUR TEMPORAL RIFTS'
    })
  } else if (pattern === 13) {
    // Tethered Singularity: two void nodes chained by a rift tether that rotates around their midpoint
    const nodeDist = enraged ? 315 : 270
    const tetherAngle = Math.atan2(targetCenter.y - ec.y, targetCenter.x - ec.x) + 0.7
    const midX = clampArena(ec.x + Math.cos(tetherAngle) * 120, 140)
    const midY = clampArena(ec.y + Math.sin(tetherAngle) * 120, 140)
    const halfX = Math.cos(tetherAngle) * nodeDist
    const halfY = Math.sin(tetherAngle) * nodeDist
    const perpX = -Math.sin(tetherAngle) * 34
    const perpY = Math.cos(tetherAngle) * 34
    enemy.telegraphs.push({
      id: `twin_core_tether_${Math.round(state.time * 1000)}_${idx}`,
      kind: 'cosmic_laser_walls',
      x: midX,
      y: midY,
      radius: 30,
      turnRate: enraged ? 1.05 : 0.8,
      gridLines: [
        {
          x1: midX - halfX,
          y1: midY - halfY,
          x2: midX + halfX,
          y2: midY + halfY,
          width: 40,
          color: TWIN_HAND_BOSS_PALETTE.violetRift
        },
        {
          x1: midX - halfX - perpX,
          y1: midY - halfY - perpY,
          x2: midX - halfX + perpX,
          y2: midY - halfY + perpY,
          width: 26,
          color: TWIN_HAND_BOSS_PALETTE.crimson
        },
        {
          x1: midX + halfX - perpX,
          y1: midY + halfY - perpY,
          x2: midX + halfX + perpX,
          y2: midY + halfY + perpY,
          width: 26,
          color: TWIN_HAND_BOSS_PALETTE.crimson
        }
      ],
      chargeTimer: 0,
      chargeDuration: enraged ? 1.1 : 1.3,
      activeTimer: 0,
      activeDuration: enraged ? 3.6 : 3.1,
      damage: Math.round(atkDamage * 0.95),
      hasTriggered: false,
      hasDamagedPlayer: false,
      hitCooldown: 0,
      warningLabel: 'TETHERED SINGULARITY'
    })
  } else if (pattern === 14) {
    // Phantom Core Split: two decoy cores flare beside the real one — only the true core leaves unharmed
    const decoyRadius = enraged ? 142 : 128
    const splitBase = Math.atan2(targetCenter.y - ec.y, targetCenter.x - ec.x)
    for (const side of [-1, 1]) {
      const ang = splitBase + side * 1.05
      enemy.telegraphs.push({
        id: `twin_core_phantom_${side}_${Math.round(state.time * 1000)}_${idx}`,
        kind: 'orbital_slam',
        x: clampArena(targetCenter.x + Math.cos(ang) * 205, 100),
        y: clampArena(targetCenter.y + Math.sin(ang) * 205, 100),
        radius: decoyRadius,
        chargeTimer: 0,
        chargeDuration: enraged ? 1.15 : 1.4,
        activeTimer: 0,
        activeDuration: 0.5,
        damage: Math.round(atkDamage * 1.08),
        hasTriggered: false,
        hasDamagedPlayer: false,
        hitCooldown: 0,
        warningLabel: 'PHANTOM CORE DECOY'
      })
    }
    if (!state.dashMove && !state.diveSeq && !state.headThrow) {
      const fleeAngle = splitBase + (state.time % 2 < 1 ? 2.4 : -2.4)
      state.dashMove = {
        startX: ec.x,
        startY: ec.y,
        endX: clampArena(ec.x + Math.cos(fleeAngle) * 250, 110),
        endY: clampArena(ec.y + Math.sin(fleeAngle) * 250, 110),
        elapsed: 0,
        duration: 0.55
      }
    }
  } else {
    // Pattern 3: Shackle Prison Lattice around player's sector
    const cx = clampArena(targetCenter.x, 160)
    const cy = clampArena(targetCenter.y, 160)
    const half = enraged ? 210 : 235
    const gap = enraged ? 112 : 126
    const lines = [
      { x1: cx - half, y1: cy - gap, x2: cx + half, y2: cy - gap, width: 34, color: TWIN_HAND_BOSS_PALETTE.crimson },
      { x1: cx - half, y1: cy + gap, x2: cx + half, y2: cy + gap, width: 34, color: TWIN_HAND_BOSS_PALETTE.crimson },
      { x1: cx - gap, y1: cy - half, x2: cx - gap, y2: cy + half, width: 34, color: TWIN_HAND_BOSS_PALETTE.amberGold },
      { x1: cx + gap, y1: cy - half, x2: cx + gap, y2: cy + half, width: 34, color: TWIN_HAND_BOSS_PALETTE.amberGold }
    ].map((ln) => ({
      ...ln,
      x1: clampArena(ln.x1, 32),
      y1: clampArena(ln.y1, 32),
      x2: clampArena(ln.x2, 32),
      y2: clampArena(ln.y2, 32)
    }))
    enemy.telegraphs.push({
      id: `twin_core_lattice_${Math.round(state.time * 1000)}_${idx}`,
      kind: 'cosmic_laser_walls',
      x: cx,
      y: cy,
      radius: 26,
      gridLines: lines,
      chargeTimer: 0,
      chargeDuration: enraged ? 0.84 : 1.02,
      activeTimer: 0,
      activeDuration: 0.44,
      damage: Math.round(atkDamage * 1.15),
      hasTriggered: false,
      hasDamagedPlayer: false,
      hitCooldown: 0,
      warningLabel: 'SHACKLE PRISON LATTICE'
    })
  }
}

export function updateTwinHandBoss(enemy: Enemy, deltaTime: number): void {
  const state = enemy.twinHandBoss
  if (!state || !enemy.isAlive) return

  state.time += deltaTime

  for (let di = state.decals.length - 1; di >= 0; di--) {
    const decal = state.decals[di]
    if (!decal) continue
    decal.born += deltaTime
    if (decal.born > 5) state.decals.splice(di, 1)
  }

  if (state.spawnEntrance) {
    enemy.isSpawning = true
    state.spawnEntrance.elapsed += deltaTime
    if (state.spawnEntrance.elapsed >= state.spawnEntrance.duration) {
      state.spawnEntrance = null
      enemy.isSpawning = false
      const arrivalCenter = enemy.getCenter()
      const targetPos = enemy.target?.getCenter() ?? {
        x: arrivalCenter.x,
        y: arrivalCenter.y + 260
      }
      const stamp = Math.round(state.time * 1000)
      pushTwinDecal(state, arrivalCenter.x, arrivalCenter.y, 290, '#F43F5E')
      pushTwinDecal(state, arrivalCenter.x, arrivalCenter.y, 185, '#FDE68A')
      if (state.leftHandEnemy?.isAlive) {
        const lc = state.leftHandEnemy.getCenter()
        pushTwinDecal(state, lc.x, lc.y, 108, '#A855F7')
      }
      if (state.rightHandEnemy?.isAlive) {
        const rc = state.rightHandEnemy.getCenter()
        pushTwinDecal(state, rc.x, rc.y, 108, '#A855F7')
      }
      enemy.telegraphs.push({
        id: `twin_arrival_shock_${stamp}`,
        kind: 'orbital_slam',
        x: arrivalCenter.x,
        y: arrivalCenter.y,
        radius: 320,
        chargeTimer: 0,
        chargeDuration: 0.42,
        activeTimer: 0,
        activeDuration: 0.5,
        damage: Math.max(12, Math.round(enemy.damage * 0.65)),
        hasTriggered: false,
        hasDamagedPlayer: false,
        hitCooldown: 0,
        warningLabel: 'SOVEREIGN ARRIVAL'
      })

      // 6-ray star fissure aimed relative to the player's lane with clear dodge gaps
      const aimToPlayer = Math.atan2(targetPos.y - arrivalCenter.y, targetPos.x - arrivalCenter.x)
      const rayLength = 920
      const crossLines = Array.from({ length: 6 }, (_, i) => {
        const angle = aimToPlayer + (i / 6) * Math.PI * 2
        return {
          x1: arrivalCenter.x,
          y1: arrivalCenter.y,
          x2: clampArena(arrivalCenter.x + Math.cos(angle) * rayLength, 24),
          y2: clampArena(arrivalCenter.y + Math.sin(angle) * rayLength, 24),
          width: 44,
          color: i % 2 === 0 ? TWIN_HAND_BOSS_PALETTE.crimson : TWIN_HAND_BOSS_PALETTE.amberGold
        }
      })
      enemy.telegraphs.push({
        id: `twin_arrival_cross_${stamp}`,
        kind: 'cosmic_laser_walls',
        x: arrivalCenter.x,
        y: arrivalCenter.y,
        endX: crossLines[0].x2,
        endY: crossLines[0].y2,
        radius: 26,
        gridLines: crossLines,
        chargeTimer: 0,
        chargeDuration: 0.88,
        activeTimer: 0,
        activeDuration: 0.36,
        damage: Math.max(12, Math.round(enemy.damage * 0.62)),
        hasTriggered: false,
        hasDamagedPlayer: false,
        hitCooldown: 0,
        warningLabel: 'CATACLYSM CROSS'
      })

      // Delayed outer meteor ring encircling the player's escape route
      const aftershockZones = Array.from({ length: 5 }, (_, i) => {
        const ringAngle = aimToPlayer + ((i - 2) * Math.PI) / 5
        const dist = i === 2 ? 0 : 195
        const baseX = i === 2 ? targetPos.x : targetPos.x + Math.cos(ringAngle) * dist
        const baseY = i === 2 ? targetPos.y : targetPos.y + Math.sin(ringAngle) * dist
        return {
          x: clampArena(baseX, 92),
          y: clampArena(baseY, 92),
          radius: 88
        }
      })
      enemy.telegraphs.push({
        id: `twin_arrival_aftershock_${stamp}`,
        kind: 'void_meteor_salvo',
        x: targetPos.x,
        y: targetPos.y,
        radius: 88,
        subTargets: aftershockZones,
        chargeTimer: 0,
        chargeDuration: 1.08,
        activeTimer: 0,
        activeDuration: 0.38,
        damage: Math.max(12, Math.round(enemy.damage * 0.55)),
        hasTriggered: false,
        hasDamagedPlayer: false,
        hitCooldown: 0,
        warningLabel: 'CRATER AFTERSHOCK'
      })
    }
    return
  }
  if (state.role !== 'core' && state.coreEnemy?.twinHandBoss?.spawnEntrance) {
    enemy.isSpawning = true
    return
  }

  enemy.isSpawning = false
  advanceTwinHandProjectiles(enemy, deltaTime)
  advanceTwinHandTelegraphs(enemy, state, deltaTime)

  const targetCenter = enemy.target?.getCenter() ?? {
    x: GAME_ARENA_SIZE / 2,
    y: GAME_ARENA_SIZE / 2
  }
  const center = enemy.getCenter()

  // Attack tells: the Sovereign flares visibly for a beat before committing to its signature attacks
  if (state.role === 'core' && state.tellTimer > 0) {
    state.tellTimer -= deltaTime
    if (state.tellTimer <= 0) {
      const kind = state.tellKind
      state.tellKind = ''
      if (kind === 'synergy' && state.stage === 'sealed_hands' && state.handsRemaining === 2) {
        triggerCoreDualHandSynergy(enemy, state, targetCenter)
        state.synergyTimer = 5.6
      } else if (kind === 'requiem' && !state.requiemFired) {
        state.requiemFired = true
        triggerOblivionRequiem(enemy, state, targetCenter)
        state.requiemHoldTimer = 6.8
        state.attackTimer = 10.4
      }
    }
    return
  }

  // Handle active dash movement (Right Hand slash dash, dive slams, Sovereign head throw)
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
      if (state.diveSeq && state.diveSeq.phase === 'slam') {
        finishTwinHandDiveSlam(enemy, state)
      } else if (state.headThrow) {
        const landed = enemy.getCenter()
        if (state.headThrow.phase === 'out') {
          state.headThrow.phase = 'back'
          state.dashMove = {
            startX: landed.x,
            startY: landed.y,
            endX: state.headThrow.originX,
            endY: state.headThrow.originY,
            elapsed: 0,
            duration: 0.66
          }
        } else {
          state.headThrow = null
        }
      }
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

      if (state.handsRemaining === 2) {
        state.synergyTimer -= deltaTime
        if (state.synergyTimer <= 0 && state.tellTimer <= 0 && state.tellKind === '') {
          state.tellTimer = 0.55
          state.tellKind = 'synergy'
          state.synergyTimer = 5.6
        }
      }

      const sharedAnchor = state.coreEnemy?.twinHandBoss ?? state
      if (sharedAnchor.anchorX === null || sharedAnchor.anchorY === null) {
        sharedAnchor.anchorX = clampArena(targetCenter.x, 220)
        sharedAnchor.anchorY = clampArena(targetCenter.y, 220)
      }
      const adx = targetCenter.x - sharedAnchor.anchorX
      const ady = targetCenter.y - sharedAnchor.anchorY
      const anchorDist = Math.hypot(adx, ady)
      if (anchorDist > 540) {
        const drift = Math.min(anchorDist - 540, 36 * deltaTime)
        sharedAnchor.anchorX = clampArena(sharedAnchor.anchorX + (adx / anchorDist) * drift, 220)
        sharedAnchor.anchorY = clampArena(sharedAnchor.anchorY + (ady / anchorDist) * drift, 220)
      }

      const desiredX = clampArena(sharedAnchor.anchorX + Math.sin(state.time * 0.55) * 32, 180)
      const desiredY = clampArena(sharedAnchor.anchorY - 295 + Math.cos(state.time * 0.9) * 18, 150)
      const follow = Math.min(1, deltaTime * 1.8)
      enemy.x += (desiredX - enemy.width / 2 - enemy.x) * follow
      enemy.y += (desiredY - enemy.height / 2 - enemy.y) * follow
      return
    }

    if (state.stage === 'awakening_cutscene') {
      state.awakeningTimer += deltaTime
      enemy.cutsceneDelayTimer = Math.max(0, enemy.cutsceneDelayTimer - deltaTime)

      // Final scream: rings of sonic force burst outward right before the seal fully breaks
      if (
        !state.screamTriggered &&
        state.awakeningTimer >=
          TWIN_HAND_AWAKENING_CUTSCENE_DURATION_SECONDS - TWIN_HAND_SCREAM_DURATION_SECONDS
      ) {
        state.screamTriggered = true
        enemy.bossTitle = 'MALAKOR — SOVEREIGN SCREAM'
        const cc = enemy.getCenter()
        for (let ring = 0; ring < 3; ring++) {
          enemy.telegraphs.push({
            id: `twin_scream_ring_${Math.round(state.time * 1000)}_${ring}`,
            kind: 'orbital_slam',
            x: cc.x,
            y: cc.y,
            radius: 216 - ring * 48,
            chargeTimer: 0,
            chargeDuration: 0.12 + ring * 0.3,
            activeTimer: 0,
            activeDuration: 0.3,
            damage: Math.max(10, Math.round(enemy.damage * (0.6 - ring * 0.12))),
            hasTriggered: false,
            hasDamagedPlayer: false,
            hitCooldown: 0,
            warningLabel: 'SOVEREIGN SCREAM'
          })
        }
      }
      return
    }

    // Unsealed Core Phase 2 / Phase 3 Enraged
    if (state.stage === 'unsealed_core' && enemy.health <= enemy.maxHealth * 0.5) {
      state.stage = 'enraged_core'
      enemy.bossPhase = 3
      enemy.isEnraged = true
      enemy.pendingPhaseAnnouncement = 3
      enemy.bossTitle = 'MALAKOR, THE UNSEALED — OVERDRIVE SOVEREIGN'
      state.attackTimer = 0.75
    }

    const enraged = state.stage === 'enraged_core'

    // Oblivion Requiem: one final combined onslaught below 12% HP, then a guaranteed safe window
    if (
      enraged &&
      !state.requiemFired &&
      state.tellKind !== 'requiem' &&
      enemy.health <= enemy.maxHealth * 0.12
    ) {
      state.tellTimer = 0.7
      state.tellKind = 'requiem'
      return
    }

    if (state.requiemHoldTimer > 0) {
      state.requiemHoldTimer -= deltaTime
      const arenaMid = GAME_ARENA_SIZE / 2
      const rdx = arenaMid - center.x
      const rdy = arenaMid - center.y
      const rdist = Math.hypot(rdx, rdy)
      if (rdist > 6) {
        const rstep = Math.min(rdist, 300 * deltaTime)
        enemy.x += (rdx / rdist) * rstep
        enemy.y += (rdy / rdist) * rstep
      }
      return
    }

    // Sovereign Mouth Laser: hold the arena center while charging and firing the hunting beam
    const firingMouthLaser = enemy.telegraphs.some(
      (t) => t.kind === 'pursuit_beam' && t.warningLabel === 'SOVEREIGN MOUTH LASER'
    )
    if (firingMouthLaser) {
      const arenaMid = GAME_ARENA_SIZE / 2
      const mdx = arenaMid - center.x
      const mdy = arenaMid - center.y
      const mdist = Math.hypot(mdx, mdy)
      if (mdist > 6) {
        const mstep = Math.min(mdist, 370 * deltaTime)
        enemy.x += (mdx / mdist) * mstep
        enemy.y += (mdy / mdist) * mstep
      }
      return
    }

    state.orbitAngle += deltaTime * (enraged ? 0.82 : 0.55)
    const orbitRadius = enraged ? 235 : 275
    const desiredX = clampArena(targetCenter.x + Math.cos(state.orbitAngle) * orbitRadius, 120)
    const desiredY = clampArena(targetCenter.y + Math.sin(state.orbitAngle) * orbitRadius, 120)
    const dx = desiredX - center.x
    const dy = desiredY - center.y
    const dist = Math.hypot(dx, dy) || 1
    const moveSpd = (enraged ? 235 : 175) * enemy.slowMultiplier
    const step = Math.min(dist, moveSpd * deltaTime)
    enemy.x += (dx / dist) * step
    enemy.y += (dy / dist) * step

    state.attackTimer -= deltaTime
    if (state.attackTimer <= 0) {
      triggerUnsealedCoreAttack(enemy, state, targetCenter)
      state.attackTimer = enraged ? 2.15 : 2.85
    }
    return
  }

  // Hand AI (Left Hand: Bastion Fist / Right Hand: Rift Claw)
  // Surround the encounter anchor wide apart rather than locking tightly onto the player
  const partnerAlive =
    state.role === 'left_hand'
      ? Boolean(state.rightHandEnemy?.isAlive)
      : Boolean(state.leftHandEnemy?.isAlive)
  const fury = !partnerAlive
  enemy.isEnraged = fury

  if (state.diveSeq) {
    const seq = state.diveSeq
    if (seq.phase === 'hover') {
      const tgt = seq.targets[seq.index]
      const hoverX = clampArena(tgt.x, 96)
      const hoverY = clampArena(tgt.y - 178, 96)
      const ddx = hoverX - center.x
      const ddy = hoverY - center.y
      const dd = Math.hypot(ddx, ddy) || 1
      const diveStep = Math.min(dd, 360 * deltaTime)
      enemy.x += (ddx / dd) * diveStep
      enemy.y += (ddy / dd) * diveStep
      seq.timer -= deltaTime
      if (seq.timer <= 0) {
        seq.phase = 'slam'
        state.dashMove = {
          startX: center.x,
          startY: center.y,
          endX: tgt.x,
          endY: tgt.y,
          elapsed: 0,
          duration: TWIN_HAND_DIVE_SLAM_DROP_SECONDS
        }
      }
    }
    return
  }

  if (state.sideWaveSeq) {
    const seq = state.sideWaveSeq
    if (seq.phase === 'approach') {
      const ddx = seq.sideX - center.x
      const ddy = seq.startY - center.y
      const dd = Math.hypot(ddx, ddy) || 1
      const approachStep = Math.min(dd, 430 * deltaTime)
      enemy.x += (ddx / dd) * approachStep
      enemy.y += (ddy / dd) * approachStep
      if (dd <= 28) {
        seq.phase = 'wave'
        seq.timer = 0
        seq.fireTimer = 0.14
      }
      return
    }
    seq.timer += deltaTime
    const waveProgress = Math.min(1, seq.timer / seq.duration)
    const pinStep = Math.abs(seq.sideX - center.x)
    if (pinStep > 2) {
      enemy.x += ((seq.sideX - center.x) / pinStep) * Math.min(pinStep, 330 * deltaTime)
    }
    enemy.y = seq.startY + (seq.endY - seq.startY) * waveProgress
    seq.fireTimer -= deltaTime
    if (seq.fireTimer <= 0) {
      seq.fireTimer = seq.fireInterval
      const aim = Math.atan2(targetCenter.y - center.y, targetCenter.x - center.x)
      enemy.projectiles.push({
        x: center.x,
        y: center.y,
        width: 16,
        height: 16,
        speed: fury ? 400 : 350,
        direction: { x: Math.cos(aim), y: Math.sin(aim) },
        homingTurnRate: 1.4,
        homingRemaining: 1.7,
        damage: Math.max(10, Math.round(enemy.damage * 0.82)),
        color:
          state.role === 'left_hand'
            ? TWIN_HAND_BOSS_PALETTE.amberGold
            : TWIN_HAND_BOSS_PALETTE.violetRift,
        lifetime: 0,
        maxLifetime: 5
      })
    }
    if (waveProgress >= 1) {
      state.sideWaveSeq = null
    }
    return
  }

  const sharedAnchor = state.coreEnemy?.twinHandBoss ?? state
  if (sharedAnchor.anchorX === null || sharedAnchor.anchorY === null) {
    sharedAnchor.anchorX = clampArena(targetCenter.x, 220)
    sharedAnchor.anchorY = clampArena(targetCenter.y, 220)
  }
  const anchorX = sharedAnchor.anchorX
  const anchorY = sharedAnchor.anchorY

  const sideSign = state.role === 'left_hand' ? -1 : 1
  const flankSpread = fury ? 330 : 420
  const patrolPhase = state.time * (fury ? 1.45 : 0.95) + (state.role === 'left_hand' ? 0 : Math.PI)
  const targetX = clampArena(
    anchorX + sideSign * flankSpread + Math.cos(patrolPhase * 0.7) * 38,
    96
  )
  const targetY = clampArena(anchorY + 25 + Math.sin(patrolPhase) * 95, 110)

  const dx = targetX - center.x
  const dy = targetY - center.y
  const dist = Math.hypot(dx, dy) || 1
  const handSpd =
    (state.role === 'right_hand' ? 215 : 180) * (fury ? 1.18 : 1) * enemy.slowMultiplier
  const step = Math.min(dist, handSpd * deltaTime)
  enemy.x += (dx / dist) * step
  enemy.y += (dy / dist) * step

  state.attackTimer -= deltaTime
  if (state.attackTimer <= 0) {
    if (state.role === 'left_hand') {
      triggerLeftHandAttack(enemy, state, targetCenter, fury)
      state.attackTimer = fury ? 1.75 : 2.35
    } else {
      triggerRightHandAttack(enemy, state, targetCenter, fury)
      state.attackTimer = fury ? 1.6 : 2.2
    }
  }
}

function drawSkullMark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  spin: number,
  color: string
): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(Math.sin(spin) * 0.35)
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(0, -size * 0.15, size * 0.72, Math.PI, 0)
  ctx.lineTo(size * 0.6, size * 0.45)
  ctx.lineTo(size * 0.24, size * 0.45)
  ctx.lineTo(size * 0.24, size * 0.72)
  ctx.lineTo(-size * 0.24, size * 0.72)
  ctx.lineTo(-size * 0.24, size * 0.45)
  ctx.lineTo(-size * 0.6, size * 0.45)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#0F172A'
  ctx.beginPath()
  ctx.arc(-size * 0.26, -size * 0.18, size * 0.16, 0, Math.PI * 2)
  ctx.arc(size * 0.26, -size * 0.18, size * 0.16, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillRect(-size * 0.18, size * 0.16, size * 0.36, size * 0.12)
  ctx.restore()
}

function drawVoidRiftPool(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  time: number,
  intensity: number,
  rgb: string
): void {
  const poolR = r * (1.75 + Math.sin(time * 2.2) * 0.08)
  ctx.save()
  const poolGrad = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, poolR)
  poolGrad.addColorStop(0, `rgba(2, 4, 10, ${0.66 * intensity})`)
  poolGrad.addColorStop(0.55, `rgba(${rgb}, ${0.2 * intensity})`)
  poolGrad.addColorStop(1, 'rgba(2, 4, 10, 0)')
  ctx.fillStyle = poolGrad
  ctx.beginPath()
  ctx.arc(cx, cy, poolR, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = `rgba(${rgb}, ${0.5 * intensity})`
  ctx.lineWidth = 2
  ctx.setLineDash([12, 8])
  ctx.beginPath()
  ctx.arc(cx, cy, r * 1.34, time * 0.9, time * 0.9 + Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.strokeStyle = `rgba(253, 230, 138, ${0.34 * intensity})`
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.arc(cx, cy, r * 1.14, -time * 1.5, -time * 1.5 + Math.PI * 1.55)
  ctx.stroke()
  for (let glyph = 0; glyph < 8; glyph++) {
    const a = -time * 1.5 + (glyph / 8) * Math.PI * 2
    ctx.fillStyle = `rgba(253, 230, 138, ${0.55 * intensity})`
    ctx.beginPath()
    ctx.arc(cx + Math.cos(a) * r * 1.14, cy + Math.sin(a) * r * 1.14, 2.2, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function drawOrbitingShards(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  time: number,
  count: number,
  spin: number,
  colorA: string,
  colorB: string
): void {
  ctx.save()
  for (let i = 0; i < count; i++) {
    const seed = i * 2.399963
    const orbitR = r * (1.35 + ((Math.sin(seed * 7.3) + 1) / 2) * 0.85)
    const a = time * spin + seed
    const sx = cx + Math.cos(a) * orbitR
    const sy = cy + Math.sin(a) * orbitR * 0.72
    const shardLen = r * (0.22 + ((Math.cos(seed * 3.1) + 1) / 2) * 0.2)
    const depth = (Math.sin(a) + 1) / 2
    ctx.save()
    ctx.translate(sx, sy)
    ctx.rotate(a + Math.PI / 2)
    ctx.globalAlpha = 0.35 + depth * 0.55
    ctx.fillStyle = i % 2 === 0 ? colorA : colorB
    ctx.shadowColor = i % 2 === 0 ? colorA : colorB
    ctx.shadowBlur = 8
    ctx.beginPath()
    ctx.moveTo(0, -shardLen)
    ctx.lineTo(shardLen * 0.3, 0)
    ctx.lineTo(0, shardLen)
    ctx.lineTo(-shardLen * 0.3, 0)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }
  ctx.restore()
}

function drawEmberStorm(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  time: number,
  count: number,
  color: string
): void {
  ctx.save()
  for (let i = 0; i < count; i++) {
    const seed = i * 4.11253
    const cycle = (time * (0.5 + ((Math.sin(seed) + 1) / 2) * 0.5) + (Math.sin(seed * 2.7) + 1)) % 1
    const a = seed + time * 0.6
    const dist = r * (1.15 - cycle * 0.9)
    const ex = cx + Math.cos(a) * dist
    const ey = cy + Math.sin(a) * dist * 0.8
    ctx.globalAlpha = Math.max(0, cycle * (1 - cycle) * 2.2) * 0.85
    ctx.fillStyle = i % 3 === 0 ? '#FFFBEB' : color
    ctx.beginPath()
    ctx.arc(ex, ey, Math.max(1.2, r * 0.045 * (1 - cycle * 0.5)), 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function drawLightningArc(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  time: number,
  seed: number,
  color: string,
  width = 2
): void {
  const dist = Math.hypot(x2 - x1, y2 - y1)
  if (dist < 8) return
  const flicker = Math.sin(time * 31 + seed * 11.3) > -0.55
  if (!flicker) return
  const segments = Math.max(4, Math.floor(dist / 26))
  ctx.save()
  ctx.globalAlpha = 0.55 + Math.sin(time * 47 + seed) * 0.25
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.shadowColor = color
  ctx.shadowBlur = 8
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  for (let s = 1; s < segments; s++) {
    const f = s / segments
    const jitter = Math.sin(time * 24 + seed * 5 + s * 2.7) * dist * 0.06
    const px = x1 + (x2 - x1) * f + Math.cos(Math.atan2(y2 - y1, x2 - x1) + Math.PI / 2) * jitter
    const py = y1 + (y2 - y1) * f + Math.sin(Math.atan2(y2 - y1, x2 - x1) + Math.PI / 2) * jitter
    ctx.lineTo(px, py)
  }
  ctx.lineTo(x2, y2)
  ctx.stroke()
  ctx.restore()
}

function pushTwinDecal(
  state: TwinHandBossState,
  x: number,
  y: number,
  r: number,
  color: string
): void {
  state.decals.push({ x, y, r, born: 0, color })
  if (state.decals.length > 14) state.decals.shift()
}

function stateTimeForDraw(enemy: Enemy): number {
  return enemy.twinHandBoss?.time ?? 0
}

function getTwinEntranceProgress(state: TwinHandBossState): number | null {
  const entrance =
    state.role === 'core' ? state.spawnEntrance : state.coreEnemy?.twinHandBoss?.spawnEntrance ?? null
  if (!entrance) return null
  return Math.max(0, Math.min(1, entrance.elapsed / Math.max(0.01, entrance.duration)))
}

function getTwinEntranceTransform(
  role: TwinHandBossState['role'],
  prog: number,
  zoom: number
): { offsetX: number; offsetY: number; scale: number; alpha: number; landed: number } {
  const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
  const easeInCubic = (v: number) => v * v * v
  const easeOutBack = (v: number) => {
    const c1 = 1.70158
    const c3 = c1 + 1
    return 1 + c3 * Math.pow(v - 1, 3) + c1 * Math.pow(v - 1, 2)
  }

  if (role === 'core') {
    const dropFrac = clamp01((prog - 0.1) / 0.72)
    const settleFrac = clamp01((prog - 0.82) / 0.18)
    const dropEased = easeInCubic(dropFrac)
    const bounce = settleFrac > 0 ? Math.sin(settleFrac * Math.PI) * (1 - settleFrac) * 26 * zoom : 0
    const offsetY = -(1 - dropEased) * 620 * zoom - bounce
    const scale =
      prog < 0.82
        ? 0.42 + Math.pow(dropFrac, 0.7) * 0.64
        : 1.06 - settleFrac * 0.06 + Math.sin(settleFrac * Math.PI) * 0.06
    const alpha = clamp01((prog - 0.06) / 0.22)
    return { offsetX: 0, offsetY, scale, alpha, landed: dropEased }
  }

  const isLeft = role === 'left_hand'
  const start = isLeft ? 0.2 : 0.3
  const end = isLeft ? 0.74 : 0.82
  const local = clamp01((prog - start) / (end - start))
  const settle = clamp01((prog - end) / Math.max(0.05, 1 - end))
  const dropEased = easeInCubic(local)
  const slideEased = easeOutBack(local)
  const dir = isLeft ? -1 : 1
  const bounce = settle > 0 ? Math.sin(settle * Math.PI) * (1 - settle) * 18 * zoom : 0
  const offsetX = dir * (1 - slideEased) * 95 * zoom
  const offsetY = -(1 - dropEased) * 390 * zoom - bounce
  const scale = local < 1 ? 0.3 + Math.pow(local, 0.65) * 0.78 : 1.08 - settle * 0.08
  const alpha = clamp01((prog - (start - 0.04)) / 0.18)
  return { offsetX, offsetY, scale, alpha, landed: dropEased }
}

function drawEntrancePortal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  prog: number,
  time: number,
  zoom: number,
  primaryRgb: string,
  accentHex: string,
  isCore: boolean
): void {
  const open = Math.min(1, prog * 3.4)
  const pulse = 0.92 + Math.sin(time * 9) * 0.08
  const curRx = Math.max(4, rx * (0.25 + open * 0.75) * pulse)
  const curRy = Math.max(2, ry * (0.25 + open * 0.75) * pulse)

  ctx.save()
  // Abyssal void well
  const well = ctx.createRadialGradient(x, y, 2, x, y, curRx)
  well.addColorStop(0, `rgba(2, 4, 12, ${0.88 * open})`)
  well.addColorStop(0.52, `rgba(${primaryRgb}, ${0.58 * open})`)
  well.addColorStop(0.84, `rgba(124, 58, 237, ${0.28 * open})`)
  well.addColorStop(1, 'rgba(15, 23, 42, 0)')
  ctx.fillStyle = well
  ctx.beginPath()
  ctx.ellipse(x, y, curRx, curRy, 0, 0, Math.PI * 2)
  ctx.fill()

  // Subtle radial ground rift cracks (core gets 4 short fractures; hands stay clean)
  if (isCore) {
    ctx.strokeStyle = prog > 0.65 ? 'rgba(253, 230, 138, 0.36)' : `rgba(${primaryRgb}, 0.34)`
    ctx.lineWidth = 1.6 * zoom
    for (let i = 0; i < 4; i++) {
      const baseAngle = (i / 4) * Math.PI * 2 + 0.38
      const reach = open * 1.18
      ctx.beginPath()
      ctx.moveTo(x + Math.cos(baseAngle) * curRx * 0.45, y + Math.sin(baseAngle) * curRy * 0.45)
      for (let seg = 1; seg <= 2; seg++) {
        const f = seg / 2
        const jitter = Math.sin(i * 7.3 + seg * 4.1 + time * 1.1) * 0.08
        const a = baseAngle + jitter
        ctx.lineTo(
          x + Math.cos(a) * curRx * (0.45 + (reach - 0.45) * f),
          y + Math.sin(a) * curRy * (0.45 + (reach - 0.45) * f)
        )
      }
      ctx.stroke()
    }
  }

  // Outer counter-rotating chronometric rune ring
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(1, Math.max(0.2, curRy / Math.max(1, curRx)))
  ctx.strokeStyle = prog > 0.68 ? '#FDE68A' : accentHex
  ctx.lineWidth = (isCore ? 3.5 : 2.4) * zoom
  ctx.globalAlpha = 0.55 + open * 0.45
  ctx.setLineDash(isCore ? [18 * zoom, 10 * zoom] : [12 * zoom, 8 * zoom])
  ctx.beginPath()
  ctx.arc(0, 0, curRx * 0.94, time * 1.5, time * 1.5 + Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])

  // Inner counter-rotating ring
  ctx.strokeStyle = `rgba(${primaryRgb}, 0.92)`
  ctx.lineWidth = (isCore ? 2.6 : 1.8) * zoom
  ctx.beginPath()
  ctx.arc(0, 0, curRx * 0.68, -time * 2.4, -time * 2.4 + Math.PI * 1.65)
  ctx.stroke()

  // Orbiting rune glyphs on the ring
  const glyphCount = isCore ? 12 : 6
  ctx.fillStyle = prog > 0.62 ? '#FFFBEB' : '#FDE68A'
  for (let g = 0; g < glyphCount; g++) {
    const a = time * 1.5 + (g / glyphCount) * Math.PI * 2
    ctx.beginPath()
    ctx.arc(Math.cos(a) * curRx * 0.94, Math.sin(a) * curRx * 0.94, (isCore ? 3.8 : 2.6) * zoom, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()

  // Vertical god-ray descent pillar
  const pillarFade = prog < 0.85 ? 0.25 + open * 0.65 : Math.max(0, 1 - (prog - 0.85) / 0.15) * 0.9
  const pillarW = (isCore ? 86 : 46) * zoom * (0.45 + 0.55 * (1 - Math.abs(prog - 0.55)))
  const pillarTop = y - (isCore ? 880 : 620) * zoom
  const beamGrad = ctx.createLinearGradient(x - pillarW, y, x + pillarW, y)
  beamGrad.addColorStop(0, 'rgba(124, 58, 237, 0)')
  beamGrad.addColorStop(0.28, `rgba(${primaryRgb}, ${0.38 * pillarFade})`)
  beamGrad.addColorStop(0.5, `rgba(255, 251, 235, ${0.72 * pillarFade})`)
  beamGrad.addColorStop(0.72, `rgba(${primaryRgb}, ${0.38 * pillarFade})`)
  beamGrad.addColorStop(1, 'rgba(124, 58, 237, 0)')
  ctx.fillStyle = beamGrad
  ctx.fillRect(x - pillarW, pillarTop, pillarW * 2, y - pillarTop)

  // Descending horizontal energy rings racing down the pillar
  for (let rIdx = 0; rIdx < (isCore ? 3 : 2); rIdx++) {
    const phase = (prog * 3.4 + rIdx * 0.33) % 1
    const ringY = pillarTop * (1 - phase) + y * phase
    const ringR = curRx * (0.35 + (1 - phase) * 0.25)
    ctx.strokeStyle = `rgba(253, 230, 138, ${(1 - phase * 0.5) * 0.7 * pillarFade})`
    ctx.lineWidth = (isCore ? 2.6 : 1.8) * zoom
    ctx.beginPath()
    ctx.ellipse(x, ringY, ringR, ringR * 0.3, 0, 0, Math.PI * 2)
    ctx.stroke()
  }

  // Converging void embers / falling star shards around the portal
  const shardCount = isCore ? 14 : 6
  for (let s = 0; s < shardCount; s++) {
    const angle = (s / shardCount) * Math.PI * 2 + time * 1.1
    const life = (prog * 2.8 + s * 0.17) % 1
    const dist = curRx * (1.7 - life * 1.45)
    const sx = x + Math.cos(angle) * dist
    const sy = y + Math.sin(angle) * dist * 0.42 - life * (isCore ? 55 : 32) * zoom
    ctx.fillStyle = s % 2 === 0 ? '#FDE68A' : accentHex
    ctx.globalAlpha = Math.sin(life * Math.PI) * 0.85
    ctx.beginPath()
    ctx.arc(sx, sy, (isCore ? 3.2 : 2.1) * zoom, 0, Math.PI * 2)
    ctx.fill()
  }

  // Final pre-impact expanding flash ring
  if (prog > 0.78) {
    const imp = (prog - 0.78) / 0.22
    ctx.globalAlpha = (1 - imp) * 0.9
    ctx.strokeStyle = '#FFFBEB'
    ctx.lineWidth = (isCore ? 5.5 : 3.5) * zoom
    ctx.beginPath()
    ctx.ellipse(x, y, curRx * (0.9 + imp * 0.95), curRy * (0.9 + imp * 0.95), 0, 0, Math.PI * 2)
    ctx.stroke()
  }

  ctx.restore()
}

export function drawTwinHandBossTelegraphs(
  ctx: CanvasRenderingContext2D,
  camera: Camera,
  enemy: Enemy
): void {
  if (!enemy.isAlive) return
  const twinState = enemy.twinHandBoss
  if (twinState && twinState.role === 'core') {
    if (twinState.spawnEntrance) {
      const prog = Math.min(
        1,
        twinState.spawnEntrance.elapsed / Math.max(0.01, twinState.spawnEntrance.duration)
      )
      const center = enemy.getCenter()
      const p = camera.worldToScreen(center.x, center.y)

      // Core Event Horizon portal
      drawEntrancePortal(
        ctx,
        p.x,
        p.y,
        225 * camera.zoom,
        86 * camera.zoom,
        prog,
        twinState.time,
        camera.zoom,
        '244, 63, 94',
        '#A855F7',
        true
      )

      // Staggered flanking summon portals for Bastion Fist & Rift Claw
      if (twinState.leftHandEnemy?.isAlive && prog > 0.1) {
        const lProg = Math.min(1, (prog - 0.1) / 0.9)
        const lc = twinState.leftHandEnemy.getCenter()
        const lp = camera.worldToScreen(lc.x, lc.y)
        drawEntrancePortal(
          ctx,
          lp.x,
          lp.y,
          104 * camera.zoom,
          42 * camera.zoom,
          lProg,
          twinState.time + 1.2,
          camera.zoom,
          '168, 85, 247',
          '#C084FC',
          false
        )
        if (prog > 0.25) {
          drawLightningArc(ctx, lp.x, lp.y, p.x, p.y, twinState.time, 1.9, '#C4B5FD', 2.4 * camera.zoom)
          drawLightningArc(ctx, lp.x, lp.y, p.x, p.y, twinState.time, 4.3, '#FDE68A', 1.5 * camera.zoom)
        }
      }
      if (twinState.rightHandEnemy?.isAlive && prog > 0.2) {
        const rProg = Math.min(1, (prog - 0.2) / 0.8)
        const rc = twinState.rightHandEnemy.getCenter()
        const rp = camera.worldToScreen(rc.x, rc.y)
        drawEntrancePortal(
          ctx,
          rp.x,
          rp.y,
          104 * camera.zoom,
          42 * camera.zoom,
          rProg,
          twinState.time + 2.4,
          camera.zoom,
          '244, 63, 94',
          '#FB7185',
          false
        )
        if (prog > 0.35) {
          drawLightningArc(ctx, rp.x, rp.y, p.x, p.y, twinState.time, 6.2, '#FB7185', 2.4 * camera.zoom)
          drawLightningArc(ctx, rp.x, rp.y, p.x, p.y, twinState.time, 8.8, '#FDE68A', 1.5 * camera.zoom)
        }
      }
    }
    if (twinState.tellTimer > 0) {
      const tellFrac = Math.min(1, twinState.tellTimer / 0.7)
      const center = enemy.getCenter()
      const p = camera.worldToScreen(center.x, center.y)
      const pulse = 0.6 + 0.4 * Math.sin(stateTimeForDraw(enemy) * 18)
      const rr = (enemy.width / 2 + 34 + (1 - tellFrac) * 26) * camera.zoom
      ctx.save()
      ctx.globalAlpha = (0.35 + tellFrac * 0.45) * pulse
      ctx.strokeStyle = twinState.tellKind === 'requiem' ? '#A855F7' : '#FDE68A'
      ctx.lineWidth = 3.5
      ctx.beginPath()
      ctx.arc(p.x, p.y, rr, 0, Math.PI * 2)
      ctx.stroke()
      ctx.lineWidth = 2
      for (let arm = 0; arm < 4; arm++) {
        const a = stateTimeForDraw(enemy) * 6 + (arm / 4) * Math.PI * 2
        ctx.beginPath()
        ctx.arc(p.x, p.y, rr * 0.72, a, a + 1.2)
        ctx.stroke()
      }
      ctx.restore()
    }
    if (twinState.decals.length > 0) {
      ctx.save()
      for (const d of twinState.decals) {
        const fade = Math.max(0, 1 - d.born / 5)
        if (fade <= 0) continue
        const p = camera.worldToScreen(d.x, d.y)
        const r = d.r * camera.zoom
        ctx.globalAlpha = fade * 0.4
        const grd = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, r)
        grd.addColorStop(0, 'rgba(15, 10, 20, 0.85)')
        grd.addColorStop(0.7, `${d.color}55`)
        grd.addColorStop(1, 'rgba(15, 10, 20, 0)')
        ctx.fillStyle = grd
        ctx.beginPath()
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = fade * 0.5
        ctx.strokeStyle = d.color
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.arc(p.x, p.y, r * 0.8, 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.restore()
    }
  }
  if (enemy.telegraphs.length === 0) return

  for (const t of enemy.telegraphs) {
    const chargeProgress =
      t.chargeDuration > 0 ? Math.max(0, Math.min(1, t.chargeTimer / t.chargeDuration)) : 1

    if (t.kind === 'orbital_slam') {
      const p = camera.worldToScreen(t.x, t.y)
      const r = t.radius * camera.zoom
      const label = t.warningLabel ?? ''
      const activeFrac =
        t.activeDuration > 0 ? Math.max(0, Math.min(1, t.activeTimer / t.activeDuration)) : 1
      ctx.save()

      if (label === 'SOVEREIGN DIVE SLAM') {
        // Growing shadow blob under the hovering hand + falling hand silhouette
        ctx.globalAlpha = 0.16 + chargeProgress * 0.3
        ctx.fillStyle = '#0B0F19'
        ctx.beginPath()
        ctx.ellipse(p.x, p.y, r * (0.45 + chargeProgress * 0.55), r * 0.6, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = 1
        ctx.strokeStyle = '#FB7185'
        ctx.lineWidth = 2.5
        ctx.setLineDash([9, 6])
        ctx.beginPath()
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
        ctx.stroke()
        ctx.setLineDash([])
        if (!t.hasTriggered) {
          const dropOffset = (1 - chargeProgress) * 150 * camera.zoom
          ctx.globalAlpha = 0.35 + chargeProgress * 0.55
          ctx.fillStyle = '#F43F5E'
          ctx.strokeStyle = '#FFFBEB'
          ctx.lineWidth = 1.8
          ctx.beginPath()
          ctx.roundRect(
            p.x - 18 * camera.zoom,
            p.y - 20 * camera.zoom - dropOffset,
            36 * camera.zoom,
            34 * camera.zoom,
            6
          )
          ctx.fill()
          ctx.stroke()
        }
      } else if (label === 'SOVEREIGN ARRIVAL') {
        const tNow = stateTimeForDraw(enemy)
        if (!t.hasTriggered) {
          // Clean obsidian-crimson impact circle with converging slam ring
          const warnFill = ctx.createRadialGradient(p.x, p.y, 6, p.x, p.y, r)
          warnFill.addColorStop(0, `rgba(244, 63, 94, ${0.14 + chargeProgress * 0.26})`)
          warnFill.addColorStop(0.72, `rgba(124, 58, 237, ${0.08 + chargeProgress * 0.14})`)
          warnFill.addColorStop(1, 'rgba(15, 23, 42, 0.02)')
          ctx.fillStyle = warnFill
          ctx.beginPath()
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
          ctx.fill()

          ctx.strokeStyle = chargeProgress > 0.65 ? '#FDE68A' : '#FB7185'
          ctx.lineWidth = (2.8 + chargeProgress * 1.4) * camera.zoom
          ctx.setLineDash([14 * camera.zoom, 10 * camera.zoom])
          ctx.beginPath()
          ctx.arc(p.x, p.y, r, tNow * 1.8, tNow * 1.8 + Math.PI * 2)
          ctx.stroke()
          ctx.setLineDash([])

          // Converging collapse ring tightening to ground zero
          const collapseR = Math.max(12, r * (1 - chargeProgress * 0.85))
          ctx.strokeStyle = '#FFFBEB'
          ctx.globalAlpha = 0.35 + chargeProgress * 0.45
          ctx.lineWidth = 2.4 * camera.zoom
          ctx.beginPath()
          ctx.arc(p.x, p.y, collapseR, 0, Math.PI * 2)
          ctx.stroke()
        } else {
          // Clean dual expanding shockwave with soft core bloom and subtle lightning accents
          const blastFade = Math.max(0, 1 - activeFrac)
          const coreGlow = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, r * (0.55 + activeFrac * 0.45))
          coreGlow.addColorStop(0, `rgba(255, 251, 235, ${0.58 * blastFade})`)
          coreGlow.addColorStop(0.48, `rgba(244, 63, 94, ${0.34 * blastFade})`)
          coreGlow.addColorStop(1, 'rgba(15, 23, 42, 0)')
          ctx.fillStyle = coreGlow
          ctx.beginPath()
          ctx.arc(p.x, p.y, r * (0.55 + activeFrac * 0.45), 0, Math.PI * 2)
          ctx.fill()

          const rings = [
            { color: '#FDE68A', scale: 0.28 + activeFrac * 0.92, lw: 4 },
            { color: '#F43F5E', scale: 0.42 + activeFrac * 1.15, lw: 4.5 }
          ]
          for (const ring of rings) {
            ctx.globalAlpha = blastFade * 0.78
            ctx.strokeStyle = ring.color
            ctx.lineWidth = Math.max(1.5, ring.lw * blastFade * camera.zoom)
            ctx.beginPath()
            ctx.arc(p.x, p.y, r * ring.scale, 0, Math.PI * 2)
            ctx.stroke()
          }

          ctx.globalAlpha = blastFade * 0.45
          for (let bolt = 0; bolt < 4; bolt++) {
            const a = (bolt / 4) * Math.PI * 2 + 0.52
            const reach = r * (0.38 + activeFrac * 0.52)
            drawLightningArc(
              ctx,
              p.x + Math.cos(a) * r * 0.16,
              p.y + Math.sin(a) * r * 0.16,
              p.x + Math.cos(a) * reach,
              p.y + Math.sin(a) * reach,
              tNow,
              bolt * 2.1,
              bolt % 2 === 0 ? '#FDE68A' : '#FB7185',
              1.8 * camera.zoom
            )
          }
        }
      } else if (label === 'DIVE SLAM SHOCKWAVE') {
        // Fast double expanding pulse ring
        ctx.globalAlpha = Math.max(0, 1 - activeFrac) * 0.9
        ctx.strokeStyle = '#FDE68A'
        ctx.lineWidth = 4
        ctx.beginPath()
        ctx.arc(p.x, p.y, r * (0.35 + activeFrac * 0.75), 0, Math.PI * 2)
        ctx.stroke()
        ctx.strokeStyle = '#FFFBEB'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(p.x, p.y, r * (0.2 + activeFrac * 0.55), 0, Math.PI * 2)
        ctx.stroke()
        ctx.globalAlpha = Math.max(0, 1 - activeFrac) * 0.3
        ctx.fillStyle = 'rgba(253, 230, 138, 0.5)'
        ctx.beginPath()
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
        ctx.fill()
      } else if (label === 'SOVEREIGN SCREAM') {
        // Concentric sonic arcs pulsing outward
        ctx.globalAlpha = Math.max(0, 1 - activeFrac) * 0.85
        for (let ring = 0; ring < 3; ring++) {
          const ringFrac = Math.max(0, Math.min(1, activeFrac * 1.5 - ring * 0.25))
          if (ringFrac <= 0) continue
          ctx.strokeStyle = ring % 2 === 0 ? '#FDE68A' : '#FB7185'
          ctx.lineWidth = 3.5 - ring
          ctx.beginPath()
          ctx.arc(p.x, p.y, r * (0.3 + ringFrac), 0, Math.PI * 2)
          ctx.stroke()
        }
        if (!t.hasTriggered) {
          ctx.globalAlpha = 0.25 + chargeProgress * 0.4
          ctx.strokeStyle = '#FDE68A'
          ctx.lineWidth = 2.5
          ctx.setLineDash([6, 5])
          ctx.beginPath()
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
          ctx.stroke()
          ctx.setLineDash([])
        }
      } else if (label === 'SEAL FRACTURE PULSE') {
        // Cracked seal ring with radiating fracture lines
        ctx.fillStyle = t.hasTriggered
          ? 'rgba(244, 63, 94, 0.34)'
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
        const crackLen = t.hasTriggered ? 1 : chargeProgress
        ctx.strokeStyle = '#F59E0B'
        ctx.lineWidth = 2.2
        for (let c = 0; c < 8; c++) {
          const a = (c / 8) * Math.PI * 2 + 0.4
          ctx.beginPath()
          ctx.moveTo(p.x + Math.cos(a) * r * 0.35, p.y + Math.sin(a) * r * 0.35)
          ctx.lineTo(p.x + Math.cos(a) * r * (0.5 + crackLen * 0.55), p.y + Math.sin(a) * r * (0.5 + crackLen * 0.55))
          ctx.stroke()
        }
      } else if (label === 'PHANTOM CORE DECOY') {
        // Spectral phantom core flickering into view before bursting into rift bolts
        const flicker = 0.55 + 0.45 * Math.sin(stateTimeForDraw(enemy) * 21 + t.x)
        if (!t.hasTriggered) {
          ctx.globalAlpha = (0.1 + chargeProgress * 0.3) * flicker
          ctx.fillStyle = '#7C3AED'
          ctx.beginPath()
          ctx.arc(p.x, p.y, r * (0.4 + chargeProgress * 0.6), 0, Math.PI * 2)
          ctx.fill()
          ctx.globalAlpha = (0.35 + chargeProgress * 0.5) * flicker
          drawSkullMark(ctx, p.x, p.y, Math.max(9, r * 0.42), stateTimeForDraw(enemy) * 3, '#DDD6FE')
          ctx.globalAlpha = 0.3 + chargeProgress * 0.35
          ctx.strokeStyle = '#A855F7'
          ctx.lineWidth = 2
          ctx.setLineDash([7, 6])
          ctx.beginPath()
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
          ctx.stroke()
          ctx.setLineDash([])
        } else {
          const activeFrac = Math.max(0, Math.min(1, t.activeTimer / Math.max(0.01, t.activeDuration)))
          ctx.globalAlpha = Math.max(0, 1 - activeFrac) * 0.9
          ctx.strokeStyle = '#C4B5FD'
          ctx.lineWidth = 4
          ctx.beginPath()
          ctx.arc(p.x, p.y, r * (0.4 + activeFrac * 0.7), 0, Math.PI * 2)
          ctx.stroke()
          ctx.strokeStyle = '#7C3AED'
          ctx.lineWidth = 2.5
          for (let sp = 0; sp < 6; sp++) {
            const a = (sp / 6) * Math.PI * 2 + activeFrac * 2
            ctx.beginPath()
            ctx.moveTo(p.x + Math.cos(a) * r * 0.5, p.y + Math.sin(a) * r * 0.5)
            ctx.lineTo(p.x + Math.cos(a) * r * (0.8 + activeFrac * 0.4), p.y + Math.sin(a) * r * (0.8 + activeFrac * 0.4))
            ctx.stroke()
          }
        }
      } else {
        // Bastion Fist Slam: charge ring + descending spectral fist emblem + corner cracks
        ctx.fillStyle = t.hasTriggered
          ? 'rgba(244, 63, 94, 0.28)'
          : `rgba(244, 63, 94, ${0.05 + chargeProgress * 0.1})`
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
          ctx.fillStyle = 'rgba(251, 113, 133, 0.15)'
          ctx.beginPath()
          ctx.arc(p.x, p.y, r * chargeProgress, 0, Math.PI * 2)
          ctx.fill()

          const dropOffset = (1 - chargeProgress) * 32 * camera.zoom
          ctx.globalAlpha = 0.35 + chargeProgress * 0.45
          ctx.fillStyle = '#F59E0B'
          ctx.strokeStyle = '#FFFBEB'
          ctx.lineWidth = 1.6
          ctx.beginPath()
          ctx.roundRect(p.x - 16 * camera.zoom, p.y - 16 * camera.zoom - dropOffset, 32 * camera.zoom, 30 * camera.zoom, 5)
          ctx.fill()
          ctx.stroke()
        } else {
          ctx.globalAlpha = Math.max(0, 1 - activeFrac)
          ctx.strokeStyle = '#FB7185'
          ctx.lineWidth = 2
          for (let c = 0; c < 4; c++) {
            const a = (c / 4) * Math.PI * 2 + Math.PI / 4
            ctx.beginPath()
            ctx.moveTo(p.x + Math.cos(a) * r * 0.7, p.y + Math.sin(a) * r * 0.7)
            ctx.lineTo(p.x + Math.cos(a) * r * (1.05 + activeFrac * 0.3), p.y + Math.sin(a) * r * (1.05 + activeFrac * 0.3))
            ctx.stroke()
          }
        }
      }
      ctx.restore()
    } else if (t.kind === 'cosmic_laser_walls' && t.gridLines && t.gridLines.length > 0) {
      const label = t.warningLabel ?? ''
      ctx.save()
      ctx.lineCap = 'round'
      if (label === 'OBSIDIAN SHACKLE BEAM') {
        // Chain-tether: dark cable with glowing links lighting up along its length
        for (const line of t.gridLines) {
          const s = camera.worldToScreen(line.x1, line.y1)
          const e = camera.worldToScreen(line.x2, line.y2)
          ctx.strokeStyle = t.hasTriggered ? '#FDE68A' : '#1E293B'
          ctx.lineWidth = line.width * camera.zoom * 0.55
          ctx.beginPath()
          ctx.moveTo(s.x, s.y)
          ctx.lineTo(e.x, e.y)
          ctx.stroke()
          const dist = Math.hypot(e.x - s.x, e.y - s.y)
          const links = Math.max(4, Math.floor(dist / 22))
          for (let li = 0; li <= links; li++) {
            const f = li / links
            const lit = t.hasTriggered || f <= chargeProgress
            ctx.globalAlpha = lit ? 0.95 : 0.3
            ctx.fillStyle = lit ? '#F59E0B' : '#475569'
            ctx.beginPath()
            ctx.arc(s.x + (e.x - s.x) * f, s.y + (e.y - s.y) * f, Math.max(2.5, line.width * 0.16 * camera.zoom), 0, Math.PI * 2)
            ctx.fill()
          }
          ctx.globalAlpha = 1
        }
      } else if (label === 'SOVEREIGN HEAD THROW') {
        // Gold launch line with spinning skull emblem and arrowhead
        const line = t.gridLines[0]
        const s = camera.worldToScreen(line.x1, line.y1)
        const e = camera.worldToScreen(line.x2, line.y2)
        const angle = Math.atan2(e.y - s.y, e.x - s.x)
        ctx.strokeStyle = t.hasTriggered ? '#FFFBEB' : `rgba(253, 230, 138, ${0.35 + chargeProgress * 0.55})`
        ctx.lineWidth = line.width * camera.zoom * (t.hasTriggered ? 1 : 0.7)
        ctx.setLineDash(t.hasTriggered ? [] : [16, 10])
        ctx.beginPath()
        ctx.moveTo(s.x, s.y)
        ctx.lineTo(e.x, e.y)
        ctx.stroke()
        ctx.setLineDash([])
        const headLen = 22 * camera.zoom
        for (const wing of [-1, 1]) {
          const wa = angle + Math.PI + wing * 0.5
          ctx.beginPath()
          ctx.moveTo(e.x, e.y)
          ctx.lineTo(e.x + Math.cos(wa) * headLen, e.y + Math.sin(wa) * headLen)
          ctx.stroke()
        }
        drawSkullMark(
          ctx,
          s.x,
          s.y,
          Math.max(10, line.width * 0.42 * camera.zoom),
          (enemy.twinHandBoss?.time ?? 0) * 6,
          t.hasTriggered ? '#FFFBEB' : '#FDE68A'
        )
      } else if (label === 'SCISSOR RIFT X-CUT') {
        for (const line of t.gridLines) {
          const s = camera.worldToScreen(line.x1, line.y1)
          const e = camera.worldToScreen(line.x2, line.y2)
          ctx.strokeStyle = t.hasTriggered
            ? 'rgba(244, 63, 94, 0.9)'
            : `rgba(168, 85, 247, ${0.3 + chargeProgress * 0.45})`
          ctx.lineWidth = line.width * camera.zoom * (t.hasTriggered ? 1 : 0.8)
          ctx.beginPath()
          ctx.moveTo(s.x, s.y)
          ctx.lineTo(e.x, e.y)
          ctx.stroke()
          ctx.strokeStyle = t.hasTriggered ? '#FFFBEB' : '#F0ABFC'
          ctx.lineWidth = 2
          ctx.setLineDash(t.hasTriggered ? [] : [8, 6])
          ctx.beginPath()
          ctx.moveTo(s.x, s.y)
          ctx.lineTo(e.x, e.y)
          ctx.stroke()
          ctx.setLineDash([])
        }
        const first = t.gridLines[0]
        const pivot = camera.worldToScreen(
          (first.x1 + first.x2) / 2,
          (first.y1 + first.y2) / 2
        )
        ctx.globalAlpha = 0.5 + chargeProgress * 0.5
        ctx.fillStyle = t.hasTriggered ? '#FFFBEB' : '#A855F7'
        ctx.beginPath()
        ctx.arc(pivot.x, pivot.y, Math.max(4, 8 * camera.zoom * (0.6 + chargeProgress * 0.6)), 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = 1
      } else if (label === 'SHACKLE PRISON LATTICE') {
        // Double-dashed chain walls closing into a prison box
        for (const line of t.gridLines) {
          const s = camera.worldToScreen(line.x1, line.y1)
          const e = camera.worldToScreen(line.x2, line.y2)
          const baseColor = line.color === TWIN_HAND_BOSS_PALETTE.amberGold ? '245, 158, 11' : '244, 63, 94'
          ctx.strokeStyle = t.hasTriggered ? '#FFFBEB' : `rgba(${baseColor}, ${0.3 + chargeProgress * 0.45})`
          ctx.lineWidth = line.width * camera.zoom * 0.6
          ctx.setLineDash([14, 9])
          ctx.beginPath()
          ctx.moveTo(s.x, s.y)
          ctx.lineTo(e.x, e.y)
          ctx.stroke()
          ctx.lineWidth = line.width * camera.zoom * 0.25
          ctx.setLineDash([5, 12])
          ctx.strokeStyle = t.hasTriggered ? '#FDE68A' : `rgba(${baseColor}, 0.85)`
          ctx.beginPath()
          ctx.moveTo(s.x, s.y)
          ctx.lineTo(e.x, e.y)
          ctx.stroke()
          ctx.setLineDash([])
        }
      } else if (label === 'BRIMSTONE HELLSTORM') {
        // Terraria-style flame wall: layered fire body with licking flames and glowing gap edges
        const flicker = Math.sin(stateTimeForDraw(enemy) * 17) * 0.5 + 0.5
        for (const line of t.gridLines) {
          const s = camera.worldToScreen(line.x1, line.y1)
          const e = camera.worldToScreen(line.x2, line.y2)
          const w = line.width * camera.zoom
          if (!t.hasTriggered) {
            ctx.globalAlpha = 0.14 + chargeProgress * 0.3
            ctx.strokeStyle = '#DC2626'
            ctx.lineWidth = Math.max(3, w * 0.35)
            ctx.setLineDash([18, 12])
            ctx.beginPath()
            ctx.moveTo(s.x, s.y)
            ctx.lineTo(e.x, e.y)
            ctx.stroke()
            ctx.setLineDash([])
            ctx.globalAlpha = 0.3 + chargeProgress * 0.5
            ctx.fillStyle = '#F59E0B'
            for (const end of [s, e]) {
              ctx.beginPath()
              ctx.arc(end.x, end.y, Math.max(3, 7 * camera.zoom * chargeProgress), 0, Math.PI * 2)
              ctx.fill()
            }
            ctx.globalAlpha = 1
            continue
          }
          const flameFrac = Math.max(0, Math.min(1, t.activeTimer / Math.max(0.01, t.activeDuration)))
          ctx.globalAlpha = Math.max(0, 1 - flameFrac * 0.55) * 0.85
          ctx.strokeStyle = '#7F1D1D'
          ctx.lineWidth = w * 1.15
          ctx.beginPath()
          ctx.moveTo(s.x, s.y)
          ctx.lineTo(e.x, e.y)
          ctx.stroke()
          ctx.strokeStyle = '#DC2626'
          ctx.lineWidth = w * 0.8
          ctx.beginPath()
          ctx.moveTo(s.x, s.y)
          ctx.lineTo(e.x, e.y)
          ctx.stroke()
          ctx.strokeStyle = '#F59E0B'
          ctx.lineWidth = w * 0.42
          ctx.beginPath()
          ctx.moveTo(s.x, s.y)
          ctx.lineTo(e.x, e.y)
          ctx.stroke()
          ctx.strokeStyle = '#FFFBEB'
          ctx.lineWidth = Math.max(2, w * 0.14)
          ctx.beginPath()
          ctx.moveTo(s.x, s.y)
          ctx.lineTo(e.x, e.y)
          ctx.stroke()
          const segs = Math.max(6, Math.floor(Math.hypot(e.x - s.x, e.y - s.y) / 26))
          ctx.globalAlpha = Math.max(0, 1 - flameFrac) * 0.75
          ctx.fillStyle = '#F97316'
          for (let f = 0; f <= segs; f++) {
            const fr = f / segs
            const fx = s.x + (e.x - s.x) * fr
            const fy = s.y + (e.y - s.y) * fr
            const lick = (10 + 9 * Math.sin(stateTimeForDraw(enemy) * 11 + f * 1.7)) * camera.zoom
            ctx.beginPath()
            ctx.moveTo(fx - 5 * camera.zoom, fy)
            ctx.quadraticCurveTo(fx, fy - lick * (0.7 + flicker * 0.6), fx + 5 * camera.zoom, fy)
            ctx.fill()
          }
          ctx.globalAlpha = 1
        }
      } else if (label === 'SHADOWFLAME RAYS') {
        // Calamitas-style layered shadow beams with a seething dark-flame core
        const swirl = stateTimeForDraw(enemy) * 9
        for (const line of t.gridLines) {
          const s = camera.worldToScreen(line.x1, line.y1)
          const e = camera.worldToScreen(line.x2, line.y2)
          const w = line.width * camera.zoom
          const midColor = line.color === TWIN_HAND_BOSS_PALETTE.violetRift ? '#A855F7' : '#DC2626'
          const glowColor = line.color === TWIN_HAND_BOSS_PALETTE.violetRift ? '168, 85, 247' : '220, 38, 38'
          if (!t.hasTriggered) {
            ctx.globalAlpha = 0.2 + chargeProgress * 0.35
            ctx.strokeStyle = `rgba(${glowColor}, 0.8)`
            ctx.lineWidth = Math.max(2, w * 0.3 * chargeProgress)
            ctx.setLineDash([10, 14])
            ctx.beginPath()
            ctx.moveTo(s.x, s.y)
            ctx.lineTo(e.x, e.y)
            ctx.stroke()
            ctx.setLineDash([])
            ctx.globalAlpha = 1
            continue
          }
          const beamFrac = Math.max(0, Math.min(1, t.activeTimer / Math.max(0.01, t.activeDuration)))
          const fade = Math.max(0.25, 1 - beamFrac * 0.6)
          ctx.globalAlpha = fade * 0.4
          ctx.strokeStyle = `rgba(${glowColor}, 0.9)`
          ctx.lineWidth = w * 1.5
          ctx.beginPath()
          ctx.moveTo(s.x, s.y)
          ctx.lineTo(e.x, e.y)
          ctx.stroke()
          ctx.globalAlpha = fade * 0.95
          ctx.strokeStyle = '#1C0F24'
          ctx.lineWidth = w * 0.85
          ctx.beginPath()
          ctx.moveTo(s.x, s.y)
          ctx.lineTo(e.x, e.y)
          ctx.stroke()
          ctx.strokeStyle = midColor
          ctx.lineWidth = w * 0.5
          ctx.beginPath()
          ctx.moveTo(s.x, s.y)
          ctx.lineTo(e.x, e.y)
          ctx.stroke()
          ctx.strokeStyle = '#F5D0FE'
          ctx.lineWidth = Math.max(2, w * 0.16)
          ctx.beginPath()
          ctx.moveTo(s.x, s.y)
          ctx.lineTo(e.x, e.y)
          ctx.stroke()
          const pulses = Math.max(4, Math.floor(Math.hypot(e.x - s.x, e.y - s.y) / 60))
          ctx.globalAlpha = fade * 0.8
          ctx.fillStyle = midColor
          for (let pu = 0; pu <= pulses; pu++) {
            const fr = ((pu / pulses + swirl * 0.08) % 1)
            const px = s.x + (e.x - s.x) * fr
            const py = s.y + (e.y - s.y) * fr
            ctx.beginPath()
            ctx.arc(px, py, Math.max(2.5, w * 0.2), 0, Math.PI * 2)
            ctx.fill()
          }
          ctx.globalAlpha = 1
        }
      } else if (label === 'ASCENSION CROSSFIRE') {
        // Two scissored sovereign rays with converging charge glints, then a white-hot crossing flash
        for (const line of t.gridLines) {
          const s = camera.worldToScreen(line.x1, line.y1)
          const e = camera.worldToScreen(line.x2, line.y2)
          const w = line.width * camera.zoom
          ctx.globalAlpha = t.hasTriggered ? 0.9 : 0.2 + chargeProgress * 0.4
          ctx.strokeStyle = t.hasTriggered ? 'rgba(168, 85, 247, 0.85)' : 'rgba(168, 85, 247, 0.6)'
          ctx.lineWidth = t.hasTriggered ? w : Math.max(2.5, w * 0.4)
          ctx.beginPath()
          ctx.moveTo(s.x, s.y)
          ctx.lineTo(e.x, e.y)
          ctx.stroke()
          ctx.strokeStyle = t.hasTriggered ? '#F5D0FE' : '#C4B5FD'
          ctx.lineWidth = t.hasTriggered ? Math.max(3, w * 0.32) : 2
          ctx.beginPath()
          ctx.moveTo(s.x, s.y)
          ctx.lineTo(e.x, e.y)
          ctx.stroke()
          if (!t.hasTriggered) {
            const glFrac = (chargeProgress * 1.6) % 1
            const gx = s.x + (e.x - s.x) * glFrac
            const gy = s.y + (e.y - s.y) * glFrac
            ctx.globalAlpha = 0.35 + glFrac * 0.5
            ctx.fillStyle = '#E9D5FF'
            ctx.beginPath()
            ctx.arc(gx, gy, Math.max(3, 8 * camera.zoom), 0, Math.PI * 2)
            ctx.fill()
          }
          ctx.globalAlpha = 1
        }
      } else if (label === 'TETHERED SINGULARITY') {
        // Crackling void chain between two node vortices
        const nodeR = 30 * camera.zoom
        for (const line of t.gridLines) {
          const s = camera.worldToScreen(line.x1, line.y1)
          const e = camera.worldToScreen(line.x2, line.y2)
          const isNodeCap = Math.hypot(e.x - s.x, e.y - s.y) < nodeR * 2.6
          if (isNodeCap) {
            const mid = { x: (s.x + e.x) / 2, y: (s.y + e.y) / 2 }
            ctx.globalAlpha = t.hasTriggered ? 0.95 : 0.3 + chargeProgress * 0.5
            ctx.fillStyle = '#A855F7'
            ctx.beginPath()
            ctx.arc(mid.x, mid.y, nodeR * 0.55, 0, Math.PI * 2)
            ctx.fill()
            ctx.strokeStyle = '#F0ABFC'
            ctx.lineWidth = 2.5
            for (let arm = 0; arm < 3; arm++) {
              const a = stateTimeForDraw(enemy) * 5 + (arm / 3) * Math.PI * 2
              ctx.beginPath()
              ctx.arc(mid.x, mid.y, nodeR * (0.5 + 0.25 * (1 + Math.sin(stateTimeForDraw(enemy) * 7 + arm))), a, a + 1.4)
              ctx.stroke()
            }
            ctx.globalAlpha = 1
            continue
          }
          const dist = Math.hypot(e.x - s.x, e.y - s.y)
          const links = Math.max(6, Math.floor(dist / 16))
          ctx.globalAlpha = t.hasTriggered ? 0.9 : 0.3 + chargeProgress * 0.4
          ctx.strokeStyle = t.hasTriggered ? '#C084FC' : '#6D28D9'
          ctx.lineWidth = Math.max(3, line.width * 0.5 * camera.zoom)
          ctx.beginPath()
          ctx.moveTo(s.x, s.y)
          for (let li = 1; li < links; li++) {
            const f = li / links
            const jx = (Math.sin(stateTimeForDraw(enemy) * 23 + li * 2.4) * 5) * camera.zoom
            const jy = (Math.cos(stateTimeForDraw(enemy) * 19 + li * 1.9) * 5) * camera.zoom
            ctx.lineTo(s.x + (e.x - s.x) * f + jx, s.y + (e.y - s.y) * f + jy)
          }
          ctx.lineTo(e.x, e.y)
          ctx.stroke()
          ctx.strokeStyle = t.hasTriggered ? '#F5D0FE' : '#A855F7'
          ctx.lineWidth = Math.max(1.5, line.width * 0.16 * camera.zoom)
          ctx.stroke()
          ctx.globalAlpha = 1
        }
      } else {
        // Rift Claw Slash: violet crescent slash with speed lines
        for (const line of t.gridLines) {
          const s = camera.worldToScreen(line.x1, line.y1)
          const e = camera.worldToScreen(line.x2, line.y2)
          ctx.strokeStyle = t.hasTriggered
            ? 'rgba(244, 63, 94, 0.85)'
            : `rgba(168, 85, 247, ${0.28 + chargeProgress * 0.45})`
          ctx.lineWidth = line.width * camera.zoom * (t.hasTriggered ? 1 : 0.85)
          ctx.setLineDash([])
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
          ctx.setLineDash([])

          if (!t.hasTriggered) {
            const angle = Math.atan2(e.y - s.y, e.x - s.x)
            const midX = (s.x + e.x) / 2
            const midY = (s.y + e.y) / 2
            for (const side of [-1, 1]) {
              const crescentAngle = angle + side * (Math.PI / 2)
              const crescentDist = (28 + chargeProgress * 10) * camera.zoom
              ctx.globalAlpha = 0.4 + chargeProgress * 0.4
              ctx.strokeStyle = '#A855F7'
              ctx.lineWidth = 2.5
              ctx.beginPath()
              ctx.arc(
                midX + Math.cos(crescentAngle) * crescentDist,
                midY + Math.sin(crescentAngle) * crescentDist,
                16 * camera.zoom,
                crescentAngle - Math.PI * 0.65,
                crescentAngle + Math.PI * 0.65
              )
              ctx.stroke()
            }
            ctx.globalAlpha = 1
          }
        }
      }
      ctx.restore()
    } else if (t.kind === 'tracking_strikes' && t.trackingBlasts) {
      const label = t.warningLabel ?? ''
      for (let bIndex = 0; bIndex < t.trackingBlasts.length; bIndex++) {
        const blast = t.trackingBlasts[bIndex]
        if (blast.elapsed < -0.15) continue
        const p = camera.worldToScreen(blast.x, blast.y)
        const r = blast.radius * camera.zoom
        const wFrac = Math.max(0, Math.min(1, blast.elapsed / Math.max(0.01, blast.windup)))
        ctx.save()
        if (label === 'SOVEREIGN SKULL SPIRAL') {
          // Rotating bone spiral: skull emblems with spinning guide arcs
          ctx.globalAlpha = blast.hasDetonated ? 0.85 : 0.4 + wFrac * 0.5
          drawSkullMark(ctx, p.x, p.y, Math.max(6, r * 0.5), wFrac * 7, blast.hasDetonated ? '#FFFBEB' : '#E7E5E4')
          ctx.globalAlpha = blast.hasDetonated ? 0.5 : 0.25 + wFrac * 0.35
          ctx.strokeStyle = '#FDE68A'
          ctx.lineWidth = 1.8
          ctx.beginPath()
          ctx.arc(p.x, p.y, r * (0.6 + wFrac * 0.5), wFrac * 5, wFrac * 5 + Math.PI * 1.3)
          ctx.stroke()
        } else if (label === 'PHANTOM HAND SWEEP') {
          // Sweeping phantom wedge with violet hand stamps
          ctx.globalAlpha = blast.hasDetonated ? 0.5 : 0.18 + wFrac * 0.3
          ctx.fillStyle = 'rgba(168, 85, 247, 0.5)'
          ctx.beginPath()
          ctx.arc(p.x, p.y, r * (0.5 + wFrac * 0.5), 0, Math.PI * 2)
          ctx.fill()
          ctx.globalAlpha = 1
          ctx.strokeStyle = blast.hasDetonated ? '#F0ABFC' : '#A855F7'
          ctx.lineWidth = blast.hasDetonated ? 3.5 : 2.2
          ctx.beginPath()
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
          ctx.stroke()
          if (!blast.hasDetonated) {
            ctx.globalAlpha = 0.45 + wFrac * 0.4
            ctx.fillStyle = '#A855F7'
            ctx.beginPath()
            ctx.roundRect(p.x - 12 * camera.zoom, p.y - 12 * camera.zoom, 24 * camera.zoom, 22 * camera.zoom, 4)
            ctx.fill()
          }
        } else if (label === 'EARTHSHATTER AFTERSHOCK') {
          // Quake ring with radial shatter cracks
          ctx.fillStyle = blast.hasDetonated
            ? 'rgba(245, 158, 11, 0.4)'
            : `rgba(244, 63, 94, ${0.1 + wFrac * 0.18})`
          ctx.beginPath()
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
          ctx.fill()
          ctx.strokeStyle = blast.hasDetonated ? '#FFFBEB' : '#F59E0B'
          ctx.lineWidth = blast.hasDetonated ? 4 : 2.5
          ctx.beginPath()
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
          ctx.stroke()
          ctx.lineWidth = 2
          const crackFrac = blast.hasDetonated ? 1 : wFrac
          for (let c = 0; c < 6; c++) {
            const a = (c / 6) * Math.PI * 2 + bIndex * 0.5
            ctx.beginPath()
            ctx.moveTo(p.x + Math.cos(a) * r * 0.4, p.y + Math.sin(a) * r * 0.4)
            ctx.lineTo(p.x + Math.cos(a) * r * (0.55 + crackFrac * 0.5), p.y + Math.sin(a) * r * (0.55 + crackFrac * 0.5))
            ctx.stroke()
          }
        } else if (label.includes('SKULL RING') || label.includes('SKULL BARRAGE')) {
          // Ascension / Requiem skull ring: rising bone skulls with a widening doom ring
          ctx.globalAlpha = blast.hasDetonated ? 0.9 : 0.3 + wFrac * 0.5
          const skullSize = Math.max(7, r * (0.4 + wFrac * 0.35))
          drawSkullMark(
            ctx,
            p.x,
            p.y - (blast.hasDetonated ? 0 : (1 - wFrac) * 26 * camera.zoom),
            skullSize,
            wFrac * 6 + bIndex,
            blast.hasDetonated ? '#FFFBEB' : '#E7E5E4'
          )
          ctx.globalAlpha = blast.hasDetonated ? 0.55 : 0.15 + wFrac * 0.4
          ctx.strokeStyle = blast.hasDetonated ? '#FDE68A' : '#E7E5E4'
          ctx.lineWidth = blast.hasDetonated ? 3.5 : 1.8
          ctx.beginPath()
          ctx.arc(p.x, p.y, r * (blast.hasDetonated ? 1 : 0.45 + wFrac * 0.55), 0, Math.PI * 2)
          ctx.stroke()
          if (!blast.hasDetonated) {
            ctx.globalAlpha = 0.2 + wFrac * 0.35
            ctx.strokeStyle = '#A8A29E'
            ctx.lineWidth = 1.5
            for (let rib = 0; rib < 4; rib++) {
              const ra = (rib / 4) * Math.PI * 2 + bIndex * 0.7
              ctx.beginPath()
              ctx.moveTo(p.x + Math.cos(ra) * r * 0.55, p.y + Math.sin(ra) * r * 0.55)
              ctx.lineTo(p.x + Math.cos(ra) * r * (0.7 + wFrac * 0.3), p.y + Math.sin(ra) * r * (0.7 + wFrac * 0.3))
              ctx.stroke()
            }
          }
        } else {
          // Phantom Gauntlet Barrage: alternating ghostly fist / claw stamps
          ctx.fillStyle = blast.hasDetonated
            ? 'rgba(245, 158, 11, 0.3)'
            : `rgba(244, 63, 94, ${0.06 + wFrac * 0.11})`
          ctx.beginPath()
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
          ctx.fill()

          ctx.strokeStyle = blast.hasDetonated ? '#FFFBEB' : '#F59E0B'
          ctx.lineWidth = blast.hasDetonated ? 4 : 2.5
          ctx.beginPath()
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
          ctx.stroke()

          if (!blast.hasDetonated) {
            ctx.fillStyle = 'rgba(253, 230, 138, 0.15)'
            ctx.beginPath()
            ctx.arc(p.x, p.y, r * wFrac, 0, Math.PI * 2)
            ctx.fill()

            const drop = (1 - wFrac) * 28 * camera.zoom
            ctx.globalAlpha = 0.4 + wFrac * 0.45
            ctx.fillStyle = bIndex % 2 === 0 ? TWIN_HAND_BOSS_PALETTE.amberGold : TWIN_HAND_BOSS_PALETTE.violetRift
            ctx.beginPath()
            ctx.roundRect(p.x - 14 * camera.zoom, p.y - 14 * camera.zoom - drop, 28 * camera.zoom, 26 * camera.zoom, 4)
            ctx.fill()
          }
        }
        ctx.restore()
      }
    } else if (t.kind === 'pursuit_beam') {
      // Sovereign Mouth Laser: converging maw charge, then a thick hunting beam
      const start = camera.worldToScreen(t.x, t.y)
      const angle = t.angle ?? 0
      const len = t.length ?? TWIN_HAND_MOUTH_LASER_LENGTH
      const halfW = Math.max(8, t.radius) * camera.zoom
      const lockRemaining = t.chargeDuration - t.chargeTimer
      ctx.save()
      ctx.translate(start.x, start.y)
      ctx.rotate(angle)
      if (!t.hasTriggered) {
        const locked = lockRemaining <= 0.3
        ctx.globalAlpha = locked ? 0.4 : 0.12 + chargeProgress * 0.16
        ctx.fillStyle = '#F43F5E'
        ctx.fillRect(0, -halfW, len, halfW * 2)
        ctx.globalAlpha = locked ? 0.55 : 0.2 + chargeProgress * 0.3
        ctx.fillStyle = locked ? '#FFFFFF' : '#FDE68A'
        const innerH = Math.max(2, halfW * 1.4 * chargeProgress)
        ctx.fillRect(0, -innerH / 2, len, innerH)
        ctx.globalAlpha = 1
        // Converging energy orbs streaming into the maw
        for (let orb = 0; orb < 5; orb++) {
          const orbFrac = (chargeProgress * 2.2 + orb / 5) % 1
          const orbDist = len * 0.42 * (1 - orbFrac)
          ctx.globalAlpha = 0.25 + orbFrac * 0.55
          ctx.fillStyle = '#FDE68A'
          ctx.beginPath()
          ctx.arc(orbDist, 0, Math.max(2.5, 7 * camera.zoom * (1 - orbFrac * 0.4)), 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.globalAlpha = 0.7 + chargeProgress * 0.3
        ctx.fillStyle = locked ? '#FFFFFF' : '#F43F5E'
        ctx.beginPath()
        ctx.arc(0, 0, Math.max(6, 16 * camera.zoom * (0.5 + chargeProgress * 0.8)), 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = 1
        ctx.strokeStyle = locked ? '#FFFFFF' : '#FB7185'
        ctx.lineWidth = 2.5
        ctx.setLineDash(locked ? [] : [12, 8])
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(len, 0)
        ctx.stroke()
        ctx.setLineDash([])
      } else {
        const activeFrac = t.activeDuration > 0 ? Math.min(1, t.activeTimer / t.activeDuration) : 1
        const alpha = activeFrac > 0.85 ? Math.max(0.25, 1 - (activeFrac - 0.85) / 0.15) : 1
        const beamTime = t.activeTimer
        ctx.globalCompositeOperation = 'lighter'
        const wavyBand = (
          halfWidth: number,
          waveFreq: number,
          waveSpeed: number,
          phase: number,
          depth: number
        ) => {
          ctx.beginPath()
          ctx.moveTo(0, -halfWidth)
          for (let s = 1; s <= 26; s++) {
            const f = s / 26
            const w = halfWidth * (1 - depth + depth * Math.sin(f * waveFreq - beamTime * waveSpeed + phase))
            ctx.lineTo(f * len, -w)
          }
          for (let s = 26; s >= 0; s--) {
            const f = s / 26
            const w = halfWidth * (1 - depth + depth * Math.sin(f * waveFreq - beamTime * waveSpeed + phase + Math.PI))
            ctx.lineTo(f * len, w)
          }
          ctx.closePath()
          ctx.fill()
        }
        ctx.globalAlpha = alpha * 0.3
        ctx.fillStyle = '#F43F5E'
        wavyBand(halfW * 1.45, 21, 15, 0, 0.15)
        ctx.globalAlpha = alpha * 0.82
        ctx.fillStyle = '#F59E0B'
        wavyBand(halfW * 0.78, 17, 11, 1.4, 0.12)
        ctx.globalAlpha = alpha
        ctx.fillStyle = '#FFFFFF'
        ctx.fillRect(0, -halfW * 0.3, len, halfW * 0.6)
        for (let p = 0; p < 6; p++) {
          const pulseFrac = (beamTime * 0.85 + p / 6) % 1
          ctx.globalAlpha = alpha * (0.45 + 0.4 * Math.sin(pulseFrac * Math.PI))
          ctx.fillStyle = '#FDE68A'
          ctx.beginPath()
          ctx.ellipse(
            pulseFrac * len,
            0,
            halfW * 0.16,
            halfW * (0.9 + 0.25 * Math.sin(beamTime * 9 + p)),
            0,
            0,
            Math.PI * 2
          )
          ctx.fill()
        }
        for (let k = 0; k < 12; k++) {
          const sparkFrac = (beamTime * 0.6 + k * 0.087) % 1
          const side = k % 2 === 0 ? -1 : 1
          const spread = Math.sin(beamTime * 5 + k * 2.1) * 0.5 + 0.5
          ctx.globalAlpha = alpha * (1 - sparkFrac) * 0.8
          ctx.fillStyle = k % 3 === 0 ? '#FEF3C7' : '#FB7185'
          ctx.beginPath()
          ctx.arc(
            sparkFrac * len,
            side * (halfW * 0.95 + spread * halfW * 1.4),
            Math.max(1.5, 3.4 * (1 - sparkFrac)),
            0,
            Math.PI * 2
          )
          ctx.fill()
        }
        ctx.globalAlpha = alpha * 0.95
        ctx.fillStyle = '#FDE68A'
        ctx.beginPath()
        ctx.arc(0, 0, halfW * 1.55, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = alpha
        ctx.fillStyle = '#FFFFFF'
        ctx.beginPath()
        ctx.arc(0, 0, halfW * 0.7, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalCompositeOperation = 'source-over'
      }
      ctx.restore()
    } else if (t.kind === 'rotating_cross_lasers') {
      // Layered sweeping sovereign beams that honor their dodge-gap segments
      const origin = camera.worldToScreen(t.x, t.y)
      const beams = t.beamCount ?? 4
      const segments = t.beamSegments ?? [[0, t.length ?? 760]]
      const baseA = t.angle ?? 0
      const isRequiem = (t.warningLabel ?? '').includes('REQUIEM')
      const midColor = isRequiem ? '#A855F7' : '#DC2626'
      const glowColor = isRequiem ? '168, 85, 247' : '220, 38, 38'
      ctx.save()
      ctx.lineCap = 'round'
      for (let b = 0; b < beams; b++) {
        const a = baseA + (b / beams) * Math.PI * 2
        const cosA = Math.cos(a)
        const sinA = Math.sin(a)
        for (const [segStart, segEnd] of segments) {
          const sx = origin.x + cosA * segStart * camera.zoom
          const sy = origin.y + sinA * segStart * camera.zoom
          const ex = origin.x + cosA * segEnd * camera.zoom
          const ey = origin.y + sinA * segEnd * camera.zoom
          if (!t.hasTriggered) {
            ctx.globalAlpha = 0.22 + chargeProgress * 0.4
            ctx.strokeStyle = isRequiem ? 'rgba(168, 85, 247, 0.8)' : 'rgba(245, 158, 11, 0.8)'
            ctx.lineWidth = Math.max(2, 3.5 * camera.zoom)
            ctx.setLineDash([14, 11])
            ctx.beginPath()
            ctx.moveTo(sx, sy)
            ctx.lineTo(ex, ey)
            ctx.stroke()
            ctx.setLineDash([])
            continue
          }
          const liveFrac = Math.max(0, Math.min(1, t.activeTimer / Math.max(0.01, t.activeDuration)))
          const fade = Math.max(0.3, 1 - liveFrac * 0.5)
          ctx.globalAlpha = fade * 0.45
          ctx.strokeStyle = `rgba(${glowColor}, 0.9)`
          ctx.lineWidth = t.radius * 3.2 * camera.zoom
          ctx.beginPath()
          ctx.moveTo(sx, sy)
          ctx.lineTo(ex, ey)
          ctx.stroke()
          ctx.globalAlpha = fade * 0.95
          ctx.strokeStyle = midColor
          ctx.lineWidth = t.radius * 1.9 * camera.zoom
          ctx.beginPath()
          ctx.moveTo(sx, sy)
          ctx.lineTo(ex, ey)
          ctx.stroke()
          ctx.strokeStyle = '#FFFBEB'
          ctx.lineWidth = Math.max(3, t.radius * 0.7 * camera.zoom)
          ctx.beginPath()
          ctx.moveTo(sx, sy)
          ctx.lineTo(ex, ey)
          ctx.stroke()
          const embers = Math.max(3, Math.floor((segEnd - segStart) / 130))
          ctx.globalAlpha = fade * 0.75
          ctx.fillStyle = midColor
          for (let em = 0; em <= embers; em++) {
            const fr = ((em / embers + stateTimeForDraw(enemy) * 0.9) % 1)
            const px = sx + (ex - sx) * fr
            const py = sy + (ey - sy) * fr
            ctx.beginPath()
            ctx.arc(px, py, Math.max(2.5, t.radius * 0.42 * camera.zoom), 0, Math.PI * 2)
            ctx.fill()
          }
          ctx.globalAlpha = 1
        }
      }
      if (t.hasTriggered) {
        ctx.globalAlpha = 0.85
        ctx.fillStyle = isRequiem ? '#A855F7' : '#F59E0B'
        ctx.beginPath()
        ctx.arc(origin.x, origin.y, Math.max(6, t.radius * 1.4 * camera.zoom), 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#FFFBEB'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(origin.x, origin.y, Math.max(8, t.radius * 2.2 * camera.zoom), 0, Math.PI * 2)
        ctx.stroke()
      } else {
        ctx.globalAlpha = 0.35 + chargeProgress * 0.45
        ctx.strokeStyle = isRequiem ? '#C084FC' : '#F59E0B'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(origin.x, origin.y, Math.max(6, 16 * camera.zoom * (0.5 + chargeProgress)), 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.globalAlpha = 1
      ctx.restore()
    } else if (t.kind === 'void_meteor_salvo' && t.subTargets) {
      // Void meteor call & temporal rifts: crater rings with falling meteor streaks, then eruption
      const isRift = (t.warningLabel ?? '').includes('TEMPORAL RIFTS')
      const isRequiem = (t.warningLabel ?? '').includes('REQUIEM')
      const ringColor = isRift ? '#A855F7' : isRequiem ? '#C084FC' : '#F59E0B'
      const glowColor = isRift ? '168, 85, 247' : isRequiem ? '192, 132, 252' : '245, 158, 11'
      ctx.save()
      for (let z = 0; z < t.subTargets.length; z++) {
        const zone = t.subTargets[z]
        const p = camera.worldToScreen(zone.x, zone.y)
        const r = zone.radius * camera.zoom
        const delay = isRift ? 0 : z * 0.16
        const zProgress = Math.max(0, Math.min(1, (t.chargeTimer - delay) / Math.max(0.01, t.chargeDuration)))
        if (!t.hasTriggered) {
          if (zProgress <= 0) continue
          // Cracked crater rim filling with doom
          ctx.globalAlpha = 0.1 + zProgress * 0.2
          ctx.fillStyle = `rgba(${glowColor}, 0.9)`
          ctx.beginPath()
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
          ctx.fill()
          ctx.globalAlpha = 0.45 + zProgress * 0.45
          ctx.strokeStyle = ringColor
          ctx.lineWidth = 2.5
          ctx.beginPath()
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
          ctx.stroke()
          const cracks = 7
          ctx.lineWidth = 1.8
          for (let c = 0; c < cracks; c++) {
            const a = (c / cracks) * Math.PI * 2 + z * 0.5
            ctx.beginPath()
            ctx.moveTo(p.x + Math.cos(a) * r * 0.55, p.y + Math.sin(a) * r * 0.55)
            ctx.lineTo(p.x + Math.cos(a) * r * (0.72 + zProgress * 0.28), p.y + Math.sin(a) * r * (0.72 + zProgress * 0.28))
            ctx.stroke()
          }
          // Falling meteor streak with a burning head
          const fallFrac = Math.max(0, Math.min(1, zProgress * 1.25 - 0.25))
          if (fallFrac > 0) {
            const dropHeight = r * 3.2 * (1 - fallFrac)
            const headX = p.x + r * 0.22
            const headY = p.y - dropHeight
            ctx.globalAlpha = 0.55 + fallFrac * 0.45
            ctx.strokeStyle = ringColor
            ctx.lineWidth = Math.max(2, r * 0.14)
            ctx.beginPath()
            ctx.moveTo(headX + r * 0.3, headY - r * 0.9)
            ctx.lineTo(headX, headY)
            ctx.stroke()
            ctx.fillStyle = '#FFFBEB'
            ctx.beginPath()
            ctx.arc(headX, headY, Math.max(3, r * 0.16), 0, Math.PI * 2)
            ctx.fill()
          }
          if (isRift) {
            // Temporal rift vortex: swirling clock-hands spiral inside the rim
            ctx.globalAlpha = 0.3 + zProgress * 0.4
            ctx.strokeStyle = '#C084FC'
            ctx.lineWidth = 2
            for (let arm = 0; arm < 3; arm++) {
              const spin = stateTimeForDraw(enemy) * 4 + (arm / 3) * Math.PI * 2
              ctx.beginPath()
              ctx.arc(p.x, p.y, r * 0.55, spin, spin + 1.8)
              ctx.stroke()
            }
          }
          ctx.globalAlpha = 1
          continue
        }
        const activeFrac = Math.max(0, Math.min(1, t.activeTimer / Math.max(0.01, t.activeDuration)))
        const pulse = 0.6 + 0.4 * Math.sin(stateTimeForDraw(enemy) * 9 + z)
        if (isRift) {
          // Lingering rift: breathing void vortex with an eerie rim
          ctx.globalAlpha = Math.max(0, 1 - activeFrac * 0.25) * (0.3 + 0.18 * pulse)
          ctx.fillStyle = `rgba(${glowColor}, 0.9)`
          ctx.beginPath()
          ctx.arc(p.x, p.y, r * (0.86 + 0.06 * pulse), 0, Math.PI * 2)
          ctx.fill()
          ctx.globalAlpha = Math.max(0, 1 - activeFrac * 0.2) * 0.9
          ctx.strokeStyle = ringColor
          ctx.lineWidth = 3
          ctx.beginPath()
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
          ctx.stroke()
          ctx.strokeStyle = '#F5D0FE'
          ctx.lineWidth = 1.8
          for (let arm = 0; arm < 4; arm++) {
            const spin = stateTimeForDraw(enemy) * 6 + (arm / 4) * Math.PI * 2
            ctx.beginPath()
            ctx.arc(p.x, p.y, r * 0.62, spin, spin + 1.5)
            ctx.stroke()
          }
          ctx.globalAlpha = 1
          continue
        }
        // Eruption: blazing ember burst that rolls outward and fades
        ctx.globalAlpha = Math.max(0, 1 - activeFrac) * 0.85
        ctx.fillStyle = `rgba(${glowColor}, 0.9)`
        ctx.beginPath()
        ctx.arc(p.x, p.y, r * (0.55 + activeFrac * 0.45), 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#FFFBEB'
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.arc(p.x, p.y, r * (0.35 + activeFrac * 0.75), 0, Math.PI * 2)
        ctx.stroke()
        const embers = 10
        ctx.fillStyle = ringColor
        for (let em = 0; em < embers; em++) {
          const a = (em / embers) * Math.PI * 2 + z
          const dist = r * (0.4 + activeFrac * 0.85)
          ctx.beginPath()
          ctx.arc(p.x + Math.cos(a) * dist, p.y + Math.sin(a) * dist, Math.max(2, r * 0.09), 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.globalAlpha = 1
      }
      ctx.restore()
    }
  }

  // Projectile overlay: twin-hand bolts render as Terraria-style comets and cursed skulls, not bare dots
  for (const proj of enemy.projectiles) {
    const p = camera.worldToScreen(proj.x, proj.y)
    const size = Math.max(5, Math.max(proj.width, proj.height) * 0.85 * camera.zoom)
    const isSkull = Boolean(proj.malakorSkull)
    const isIvory = proj.color === TWIN_HAND_BOSS_PALETTE.ivory
    ctx.save()
    if (isSkull || isIvory) {
      drawSkullMark(ctx, p.x, p.y, size * 1.15, stateTimeForDraw(enemy) * 8, isSkull ? '#E7E5E4' : '#F5F5F4')
      ctx.globalAlpha = 0.4
      ctx.fillStyle = '#A855F7'
      ctx.beginPath()
      ctx.arc(p.x, p.y, size * 1.5, 0, Math.PI * 2)
      ctx.fill()
    } else {
      ctx.globalAlpha = 0.32
      ctx.fillStyle = proj.color
      ctx.beginPath()
      ctx.arc(p.x, p.y, size * 1.75, 0, Math.PI * 2)
      ctx.fill()
      const dirX = proj.direction?.x ?? 0
      const dirY = proj.direction?.y ?? 0
      ctx.globalAlpha = 0.55
      ctx.strokeStyle = proj.color
      ctx.lineCap = 'round'
      ctx.lineWidth = size * 1.1
      ctx.beginPath()
      ctx.moveTo(p.x, p.y)
      ctx.lineTo(p.x - dirX * size * 3.4, p.y - dirY * size * 3.4)
      ctx.stroke()
      ctx.globalAlpha = 0.95
      ctx.fillStyle = proj.color
      ctx.beginPath()
      ctx.arc(p.x, p.y, size * 0.8, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#FFFBEB'
      ctx.beginPath()
      ctx.arc(p.x, p.y, size * 0.38, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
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

  // Burning rift pool beneath the gauntlet
  drawVoidRiftPool(ctx, 0, 0, r, time, isEnraged ? 0.8 : 0.55, '245, 158, 11')

  // Wrist cuff
  ctx.fillStyle = isFlashing ? '#FFFFFF' : '#1E293B'
  ctx.strokeStyle = isEnraged ? '#FDE68A' : '#FB7185'
  ctx.lineWidth = 2.6
  ctx.beginPath()
  ctx.roundRect(-r * 0.45, -r * 0.92, r * 0.9, r * 0.38, 6)
  ctx.fill()
  ctx.stroke()

  // Furnace seams glowing across the wrist cuff
  ctx.strokeStyle = `rgba(245, 158, 11, ${0.4 + 0.3 * Math.sin(time * 5)})`
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.moveTo(-r * 0.3, -r * 0.86)
  ctx.lineTo(-r * 0.12, -r * 0.66)
  ctx.moveTo(r * 0.12, -r * 0.88)
  ctx.lineTo(r * 0.28, -r * 0.68)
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

  // 4 Armored Knuckle Plates with battering spikes
  const knuckleOffsets = [-0.52, -0.18, 0.18, 0.52]
  for (const ko of knuckleOffsets) {
    ctx.fillStyle = isFlashing ? '#FFFFFF' : '#334155'
    ctx.strokeStyle = '#FDE68A'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.roundRect(ko * r - r * 0.14, r * 0.52, r * 0.28, r * 0.42, 4)
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = isEnraged ? '#FDE68A' : '#F59E0B'
    ctx.beginPath()
    ctx.moveTo(ko * r, r * 0.5 + r * 0.42)
    ctx.lineTo(ko * r + r * 0.07, r * 1.06)
    ctx.lineTo(ko * r - r * 0.07, r * 1.06)
    ctx.closePath()
    ctx.fill()
  }

  // Molten veins crawling across the gauntlet plate
  const veinGlow = 0.4 + 0.3 * Math.sin(time * 4.2)
  ctx.strokeStyle = `rgba(244, 63, 94, ${veinGlow})`
  ctx.lineWidth = 1.8
  ctx.beginPath()
  ctx.moveTo(-r * 0.5, -r * 0.3)
  ctx.lineTo(-r * 0.18, -r * 0.05)
  ctx.lineTo(-r * 0.38, r * 0.3)
  ctx.moveTo(r * 0.42, -r * 0.34)
  ctx.lineTo(r * 0.14, -r * 0.02)
  ctx.lineTo(r * 0.34, r * 0.34)
  ctx.stroke()

  // Glowing fist core rune
  ctx.fillStyle = isEnraged ? '#FDE68A' : '#FB7185'
  ctx.shadowColor = isEnraged ? '#F59E0B' : '#F43F5E'
  ctx.shadowBlur = 14
  ctx.beginPath()
  ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2)
  ctx.fill()
  ctx.shadowBlur = 0

  if (isEnraged) {
    drawEmberStorm(ctx, 0, 0, r, time, 8, '#F59E0B')
  }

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

  // Void rift pool beneath the claw
  drawVoidRiftPool(ctx, 0, 0, r, time, isEnraged ? 0.8 : 0.55, '168, 85, 247')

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

  // 4 Hooked Scythe Talons with glowing rift arcs strung between the tips
  const clawAngles = [-0.55, -0.2, 0.2, 0.55]
  const talonTips: Array<{ x: number; y: number }> = []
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
    talonTips.push({ x: ca * r, y: r * 0.32 + r * 0.86 })
    ctx.restore()
  }
  for (let ti = 0; ti < talonTips.length - 1; ti++) {
    const from = talonTips[ti]
    const to = talonTips[ti + 1]
    drawLightningArc(
      ctx,
      from.x,
      from.y,
      to.x,
      to.y,
      time,
      ti * 2.9,
      isEnraged ? '#FB7185' : '#A855F7',
      1.6
    )
  }

  // Rift eye sigil in palm
  ctx.fillStyle = isEnraged ? '#F43F5E' : '#E879F9'
  ctx.shadowColor = isEnraged ? '#F43F5E' : '#A855F7'
  ctx.shadowBlur = 12
  ctx.beginPath()
  ctx.ellipse(0, -r * 0.06, r * 0.15, r * 0.28, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.shadowBlur = 0

  if (isEnraged) {
    drawEmberStorm(ctx, 0, 0, r, time, 8, '#A855F7')
  }

  ctx.restore()
}

function drawArchonSovereignSkull(
  ctx: CanvasRenderingContext2D,
  r: number,
  options: {
    time: number
    isFlashing: boolean
    isEnraged: boolean
    loomWeight: number
    shriekIntensity: number
    jawOpenFrac: number
    showAcousticWaves?: boolean
  }
): void {
  const { time, isFlashing, isEnraged, loomWeight, shriekIntensity, jawOpenFrac, showAcousticWaves } =
    options

  // Abyssal aura behind the horned skull
  const haloR = Math.max(2, r * (1.52 + shriekIntensity * 0.45 + (isEnraged ? 0.16 : 0)))
  const headGlow = ctx.createRadialGradient(0, 0, Math.max(1, r * 0.15), 0, 0, haloR)
  headGlow.addColorStop(0, isEnraged ? 'rgba(244, 63, 94, 0.78)' : 'rgba(244, 63, 94, 0.64)')
  headGlow.addColorStop(0.48, isEnraged ? 'rgba(245, 158, 11, 0.34)' : 'rgba(168, 85, 247, 0.36)')
  headGlow.addColorStop(1, 'rgba(15, 23, 42, 0)')
  ctx.fillStyle = headGlow
  ctx.beginPath()
  ctx.arc(0, 0, haloR, 0, Math.PI * 2)
  ctx.fill()

  // Curved Sovereign Horns with blazing tips
  for (const side of [-1, 1]) {
    ctx.fillStyle = isFlashing ? '#FFFFFF' : '#090D16'
    ctx.strokeStyle = isEnraged || shriekIntensity > 0.2 ? '#FDE68A' : '#F43F5E'
    ctx.lineWidth = 2.6
    ctx.beginPath()
    ctx.moveTo(side * r * 0.42, -r * 0.56)
    ctx.quadraticCurveTo(side * r * 1.18, -r * 0.86, side * r * 0.84, -r * 1.46)
    ctx.quadraticCurveTo(side * r * 0.78, -r * 0.98, side * r * 0.2, -r * 0.74)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    ctx.save()
    ctx.globalAlpha = 0.65 + 0.35 * Math.sin(time * 6 + side)
    ctx.fillStyle = isEnraged ? '#FDE68A' : '#FB7185'
    ctx.shadowColor = isEnraged ? '#F59E0B' : '#F43F5E'
    ctx.shadowBlur = 10
    ctx.beginPath()
    ctx.arc(side * r * 0.84, -r * 1.46, Math.max(1.5, r * 0.09), 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  // Upper armored skull & split brow crest
  ctx.fillStyle = isFlashing ? '#FFFFFF' : '#111827'
  ctx.strokeStyle = isEnraged ? '#FB7185' : '#F59E0B'
  ctx.lineWidth = 2.8
  ctx.beginPath()
  ctx.moveTo(0, -r * 0.88)
  ctx.lineTo(r * 0.68, -r * 0.48)
  ctx.lineTo(r * 0.58, r * 0.08)
  ctx.lineTo(0, r * 0.22)
  ctx.lineTo(-r * 0.58, r * 0.08)
  ctx.lineTo(-r * 0.68, -r * 0.48)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Cheekplate ridges for crisp skull silhouette
  ctx.strokeStyle = isEnraged ? '#FDE68A' : 'rgba(245, 158, 11, 0.75)'
  ctx.lineWidth = 1.8
  for (const side of [-1, 1]) {
    ctx.beginPath()
    ctx.moveTo(side * r * 0.52, -r * 0.36)
    ctx.lineTo(side * r * 0.34, -r * 0.04)
    ctx.lineTo(side * r * 0.44, r * 0.06)
    ctx.stroke()
  }

  // Glowing Crimson-Gold Third Eye Rune on Forehead
  ctx.fillStyle = isEnraged ? '#FB7185' : '#FDE68A'
  ctx.shadowColor = isEnraged ? '#F43F5E' : '#F59E0B'
  ctx.shadowBlur = 16
  ctx.beginPath()
  ctx.moveTo(0, -r * 0.64)
  ctx.lineTo(r * 0.14, -r * 0.44)
  ctx.lineTo(0, -r * 0.24)
  ctx.lineTo(-r * 0.14, -r * 0.44)
  ctx.closePath()
  ctx.fill()
  ctx.shadowBlur = 0

  // Fierce Blazing Sovereign Eyes
  for (const side of [-1, 1]) {
    ctx.save()
    ctx.translate(side * r * 0.28, -r * 0.18)
    ctx.rotate(side * 0.22)
    ctx.fillStyle = '#F43F5E'
    ctx.shadowColor = '#FB7185'
    ctx.shadowBlur = 14
    ctx.beginPath()
    ctx.ellipse(0, 0, Math.max(1, r * 0.16), Math.max(1, r * 0.085), 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#FFFBEB'
    ctx.beginPath()
    ctx.ellipse(0, 0, Math.max(0.5, r * 0.09), Math.max(0.5, r * 0.042), 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  // Ember trails bleeding upward from the eye sockets
  for (const side of [-1, 1]) {
    for (let e = 0; e < 3; e++) {
      const cycle = (time * 0.7 + e / 3 + (side > 0 ? 0.5 : 0)) % 1
      const ex = side * r * 0.28 + Math.sin(time * 5 + e * 2.4 + side) * r * 0.06
      const ey = -r * 0.18 - cycle * r * 0.6
      ctx.globalAlpha = Math.max(0, (1 - cycle) * 0.7)
      ctx.fillStyle = e === 0 ? '#FFFBEB' : '#F43F5E'
      ctx.beginPath()
      ctx.arc(ex, ey, Math.max(1, r * 0.035 * (1 - cycle * 0.6)), 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.globalAlpha = 1

  // Hinged Abyssal Jaw
  const jawDrop = r * (0.1 + loomWeight * 0.16 + jawOpenFrac * 0.46)
  const mouthCenterY = r * 0.14 + jawDrop * 0.48

  // Glowing open mouth cavity
  ctx.fillStyle = '#09030E'
  ctx.strokeStyle = isEnraged ? '#F43F5E' : '#FB7185'
  ctx.lineWidth = 2.2
  ctx.beginPath()
  ctx.moveTo(-r * 0.46, r * 0.06)
  ctx.lineTo(r * 0.46, r * 0.06)
  ctx.lineTo(r * 0.34, r * 0.12 + jawDrop)
  ctx.lineTo(0, r * 0.26 + jawDrop)
  ctx.lineTo(-r * 0.34, r * 0.12 + jawDrop)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Throat core flare inside open mouth
  const throatIntensity = Math.max(shriekIntensity, jawOpenFrac * 0.72, isEnraged ? 0.38 : 0.18)
  if (throatIntensity > 0.04) {
    const roarCoreR = Math.max(1, r * (0.14 + throatIntensity * 0.24))
    const roarGrad = ctx.createRadialGradient(0, mouthCenterY, 1, 0, mouthCenterY, roarCoreR)
    roarGrad.addColorStop(0, '#FFFBEB')
    roarGrad.addColorStop(0.45, '#FB7185')
    roarGrad.addColorStop(1, 'rgba(244, 63, 94, 0)')
    ctx.fillStyle = roarGrad
    ctx.beginPath()
    ctx.arc(0, mouthCenterY, roarCoreR, 0, Math.PI * 2)
    ctx.fill()
  }

  // Lower Armored Jawbone
  ctx.fillStyle = isFlashing ? '#FFFFFF' : '#1E293B'
  ctx.strokeStyle = isEnraged ? '#FB7185' : '#F59E0B'
  ctx.lineWidth = 2.4
  ctx.beginPath()
  ctx.moveTo(-r * 0.42, r * 0.08 + jawDrop)
  ctx.lineTo(r * 0.42, r * 0.08 + jawDrop)
  ctx.lineTo(r * 0.26, r * 0.42 + jawDrop)
  ctx.lineTo(0, r * 0.5 + jawDrop)
  ctx.lineTo(-r * 0.26, r * 0.42 + jawDrop)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Upper & Lower Jagged Sovereign Fangs
  const fangSlots = [-0.3, -0.15, 0, 0.15, 0.3]
  ctx.fillStyle = '#FFFBEB'
  for (const fs of fangSlots) {
    const fx = fs * r
    const fangLen = Math.abs(fs) > 0.2 ? r * 0.18 : r * 0.13
    ctx.beginPath()
    ctx.moveTo(fx - r * 0.045, r * 0.06)
    ctx.lineTo(fx + r * 0.045, r * 0.06)
    ctx.lineTo(fx, r * 0.06 + fangLen)
    ctx.closePath()
    ctx.fill()

    ctx.beginPath()
    ctx.moveTo(fx - r * 0.04, r * 0.12 + jawDrop)
    ctx.lineTo(fx + r * 0.04, r * 0.12 + jawDrop)
    ctx.lineTo(fx, r * 0.12 + jawDrop - fangLen * 0.85)
    ctx.closePath()
    ctx.fill()
  }

  // Acoustic Shriek Shockwave Rings & Jagged Scream Rays exploding from Maw
  if (showAcousticWaves && shriekIntensity > 0.05) {
    for (let waveIdx = 0; waveIdx < 4; waveIdx++) {
      const cycle = (time * 2.8 + waveIdx * 0.25) % 1
      const waveR = Math.max(2, r * (0.28 + cycle * 2.35))
      const alpha = Math.max(0, (1 - cycle) * shriekIntensity * 0.85)
      ctx.save()
      ctx.globalAlpha = alpha
      ctx.strokeStyle = waveIdx % 2 === 0 ? '#FFFBEB' : '#F43F5E'
      ctx.lineWidth = Math.max(1.2, 4.8 - cycle * 3.2)
      ctx.beginPath()
      ctx.arc(0, mouthCenterY, waveR, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
    }

    ctx.save()
    ctx.globalAlpha = shriekIntensity * 0.82
    for (let ray = 0; ray < 10; ray++) {
      const ang = (ray / 10) * Math.PI * 2 + Math.sin(time * 22 + ray) * 0.08
      const innerR = r * 0.24
      const midR = r * (0.85 + Math.sin(time * 36 + ray * 1.7) * 0.22)
      const outerR = r * (1.6 + Math.cos(time * 28 + ray) * 0.35)
      ctx.strokeStyle = ray % 2 === 0 ? '#FDE68A' : '#FB7185'
      ctx.lineWidth = 2.4
      ctx.beginPath()
      ctx.moveTo(Math.cos(ang) * innerR, mouthCenterY + Math.sin(ang) * innerR)
      ctx.lineTo(
        Math.cos(ang + 0.07) * midR,
        mouthCenterY + Math.sin(ang + 0.07) * midR
      )
      ctx.lineTo(Math.cos(ang) * outerR, mouthCenterY + Math.sin(ang) * outerR)
      ctx.stroke()
    }
    ctx.restore()
  }
}

export function drawTwinHandBoss(
  ctx: CanvasRenderingContext2D,
  camera: Camera,
  enemy: Enemy
): void {
  const state = enemy.twinHandBoss
  if (!state || !enemy.isAlive) return

  // Draw projectiles
  for (const proj of enemy.projectiles) {
    const sp = camera.worldToScreen(proj.x, proj.y)
    const pr = Math.max(4, (proj.width / 2) * camera.zoom)
    ctx.save()
    if (proj.malakorSkull) {
      ctx.shadowColor = '#FDE68A'
      ctx.shadowBlur = 12
      drawSkullMark(ctx, sp.x, sp.y, pr * 1.5, state.time * 4 + proj.lifetime * 3, '#FFFBEB')
    } else {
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
    }
    ctx.restore()
  }

  const pos = camera.worldToScreen(enemy.x, enemy.y)
  const w = enemy.width * camera.zoom
  const h = enemy.height * camera.zoom
  const baseCx = pos.x + w / 2
  const baseCy = pos.y + h / 2
  const entranceProg = getTwinEntranceProgress(state)
  const entranceXform =
    entranceProg !== null ? getTwinEntranceTransform(state.role, entranceProg, camera.zoom) : null
  const cx = baseCx + (entranceXform ? entranceXform.offsetX : 0)
  const cy = baseCy + (entranceXform ? entranceXform.offsetY : 0)
  const r = Math.max(12, w / 2)
  const isFlashing = enemy.isHitFlashing

  if (entranceXform && entranceXform.alpha <= 0.01) {
    return
  }

  // Growing ground contact shadow while descending during spawn entrance
  if (entranceXform) {
    ctx.save()
    ctx.fillStyle = 'rgba(2, 4, 12, 0.62)'
    ctx.globalAlpha = 0.25 + entranceXform.landed * 0.55
    const sScale = 0.35 + entranceXform.landed * 0.75
    ctx.beginPath()
    ctx.ellipse(baseCx, baseCy + r * 0.36, r * 1.15 * sScale, r * 0.42 * sScale, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  if (state.role === 'left_hand' || state.role === 'right_hand') {
    ctx.save()
    if (entranceXform) {
      ctx.globalAlpha = entranceXform.alpha
      ctx.translate(cx, cy)
      ctx.scale(entranceXform.scale, entranceXform.scale)
      ctx.translate(-cx, -cy)
    }
    if (state.role === 'left_hand') {
      drawLeftBastionFist(ctx, cx, cy, r, state.time, isFlashing, enemy.isEnraged)
    } else {
      drawRightRiftClaw(ctx, cx, cy, r, state.time, isFlashing, enemy.isEnraged)
    }
    ctx.restore()
    return
  }

  // Core: Malakor — void rift pool burning beneath the Sovereign in every stage
  const coreIntensity = state.stage === 'sealed_hands' ? 0.7 : state.stage === 'awakening_cutscene' ? 1 : 0.95
  drawVoidRiftPool(ctx, cx, cy, r * (entranceXform ? entranceXform.scale : 1), state.time, coreIntensity, '244, 63, 94')

  // Draw obsidian chain tethers (and forging lightning during spawn) to living hands while sealed
  if (state.stage === 'sealed_hands') {
    if (state.leftHandEnemy?.isAlive) {
      const lc = state.leftHandEnemy.getCenter()
      const lsRaw = camera.worldToScreen(lc.x, lc.y)
      const lxform =
        entranceProg !== null ? getTwinEntranceTransform('left_hand', entranceProg, camera.zoom) : null
      const lsX = lsRaw.x + (lxform ? lxform.offsetX : 0)
      const lsY = lsRaw.y + (lxform ? lxform.offsetY : 0)
      if (!lxform || lxform.alpha > 0.12) {
        drawChainTether(ctx, cx - r * 0.45, cy, lsX, lsY, state.time, state.sealFractureLevel)
        if (state.sealFractureLevel > 0 || entranceProg !== null) {
          drawLightningArc(ctx, cx - r * 0.45, cy, lsX, lsY, state.time, 3.1, '#FDE68A', entranceProg !== null ? 2.4 : 1.6)
        }
      }
    }
    if (state.rightHandEnemy?.isAlive) {
      const rc = state.rightHandEnemy.getCenter()
      const rsRaw = camera.worldToScreen(rc.x, rc.y)
      const rxform =
        entranceProg !== null ? getTwinEntranceTransform('right_hand', entranceProg, camera.zoom) : null
      const rsX = rsRaw.x + (rxform ? rxform.offsetX : 0)
      const rsY = rsRaw.y + (rxform ? rxform.offsetY : 0)
      if (!rxform || rxform.alpha > 0.12) {
        drawChainTether(ctx, cx + r * 0.45, cy, rsX, rsY, state.time, state.sealFractureLevel)
        if (state.sealFractureLevel > 0 || entranceProg !== null) {
          drawLightningArc(ctx, cx + r * 0.45, cy, rsX, rsY, state.time, 7.7, '#FDE68A', entranceProg !== null ? 2.4 : 1.6)
        }
      }
    }
  }

  ctx.save()
  ctx.translate(cx, cy)
  if (entranceXform) {
    ctx.globalAlpha = entranceXform.alpha
    ctx.scale(entranceXform.scale, entranceXform.scale)
  }

  if (state.stage === 'sealed_hands' || state.stage === 'awakening_cutscene') {
    const tFrac =
      state.stage === 'awakening_cutscene'
        ? Math.max(
            0,
            Math.min(1, state.awakeningTimer / Math.max(0.5, TWIN_HAND_AWAKENING_CUTSCENE_DURATION_SECONDS))
          )
        : 0
    const shatterProgress =
      state.stage === 'awakening_cutscene' ? tFrac : state.sealFractureLevel * 0.25

    // Outer arcane seal ring
    ctx.save()
    ctx.rotate(state.time * (0.4 + shatterProgress * 2.4))
    ctx.strokeStyle =
      shatterProgress > 0.3 ? 'rgba(253, 230, 138, 0.88)' : 'rgba(244, 63, 94, 0.72)'
    ctx.lineWidth = 3.5 + shatterProgress * 1.5
    ctx.setLineDash([14, 9])
    ctx.beginPath()
    ctx.arc(0, 0, Math.max(1, r * (1.28 + shatterProgress * 0.36)), 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()

    // During awakening cutscene, mask splits open and Sovereign Skull lowers toward screen with an acoustic shriek
    if (state.stage === 'awakening_cutscene') {
      const easeOutCubic = (x: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3)
      const lowerIn = easeOutCubic((tFrac - 0.32) / 0.2)
      const retractOut = tFrac > 0.84 ? easeOutCubic((tFrac - 0.84) / 0.16) : 0
      const loomWeight = Math.max(0, Math.min(1, lowerIn * (1 - retractOut * 0.82)))

      const screamStartFrac = Math.max(
        0,
        (TWIN_HAND_AWAKENING_CUTSCENE_DURATION_SECONDS - TWIN_HAND_SCREAM_DURATION_SECONDS) /
          TWIN_HAND_AWAKENING_CUTSCENE_DURATION_SECONDS
      )
      const screamFrac = state.screamTriggered
        ? Math.max(
            0,
            Math.min(1, (tFrac - screamStartFrac) / Math.max(0.01, 1 - screamStartFrac))
          )
        : 0
      const shriekIntensity = screamFrac

      // Shattering veil monolith splitting apart behind the emerging skull
      const splitGap = Math.max(0, tFrac - 0.2) * r * 0.72
      for (const side of [-1, 1]) {
        ctx.save()
        ctx.translate(side * splitGap, -splitGap * 0.25)
        ctx.rotate(side * Math.max(0, tFrac - 0.2) * 0.55)
        ctx.globalAlpha = Math.max(0.15, 1 - tFrac * 0.75)
        ctx.fillStyle = isFlashing ? '#FFFFFF' : '#0F172A'
        ctx.strokeStyle = '#F59E0B'
        ctx.lineWidth = 2.8
        ctx.beginPath()
        ctx.moveTo(0, -r * 1.15)
        ctx.lineTo(side * r * 0.88, -r * 0.35)
        ctx.lineTo(side * r * 0.68, r * 0.92)
        ctx.lineTo(0, r * 1.12)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
        ctx.restore()
      }

      // Rift lightning arcing between the splitting halves + ember updraft
      if (splitGap > r * 0.08) {
        for (let arc = 0; arc < 3; arc++) {
          const arcY = -r * 0.5 + arc * r * 0.55
          drawLightningArc(
            ctx,
            -splitGap * 0.55,
            arcY - splitGap * 0.2,
            splitGap * 0.55,
            arcY - splitGap * 0.2,
            state.time,
            arc * 3.3,
            arc === 1 ? '#FDE68A' : '#F43F5E',
            2
          )
        }
        drawEmberStorm(ctx, 0, 0, r, state.time, 14, '#F43F5E')
      }

      const headDropY = loomWeight * r * 0.92
      const headScale = 1 + loomWeight * 1.18
      const tremorX = shriekIntensity * Math.sin(state.time * 76) * 5.2
      const tremorY = shriekIntensity * Math.cos(state.time * 91) * 4.2

      ctx.save()
      ctx.translate(tremorX, headDropY + tremorY)
      ctx.scale(headScale, headScale)
      drawArchonSovereignSkull(ctx, r, {
        time: state.time,
        isFlashing,
        isEnraged: true,
        loomWeight,
        shriekIntensity,
        jawOpenFrac: shriekIntensity,
        showAcousticWaves: true
      })
      ctx.restore()

      if (screamFrac > 0) {
        for (let ring = 0; ring < 3; ring++) {
          const ringFrac = Math.max(0, Math.min(1, screamFrac * 1.6 - ring * 0.22))
          if (ringFrac <= 0) continue
          ctx.save()
          ctx.globalAlpha = (1 - ringFrac) * 0.75
          ctx.strokeStyle = ring % 2 === 0 ? '#FDE68A' : '#F43F5E'
          ctx.lineWidth = 4 - ring
          ctx.beginPath()
          ctx.arc(0, headDropY, r * (1.1 + ringFrac * (2.6 + ring * 0.7)), 0, Math.PI * 2)
          ctx.stroke()
          ctx.restore()
        }
      }
      ctx.restore()
      return
    }

    // Rotating sovereign rune ring behind the monolith
    ctx.save()
    ctx.rotate(-state.time * 0.55)
    ctx.strokeStyle = `rgba(245, 158, 11, ${0.3 + shatterProgress * 0.4})`
    ctx.lineWidth = 2
    ctx.setLineDash([4, 14])
    ctx.beginPath()
    ctx.arc(0, 0, r * 1.72, 0, Math.PI * 2)
    ctx.stroke()
    ctx.setLineDash([])
    for (let glyph = 0; glyph < 10; glyph++) {
      const a = (glyph / 10) * Math.PI * 2
      const gx = Math.cos(a) * r * 1.72
      const gy = Math.sin(a) * r * 1.72
      ctx.save()
      ctx.translate(gx, gy)
      ctx.rotate(a + Math.PI / 2)
      ctx.strokeStyle = `rgba(253, 230, 138, ${0.5 + shatterProgress * 0.4})`
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.moveTo(-3, -5)
      ctx.lineTo(3, 0)
      ctx.lineTo(-3, 5)
      ctx.stroke()
      ctx.restore()
    }
    ctx.restore()

    drawOrbitingShards(
      ctx,
      0,
      0,
      r,
      state.time,
      4 + state.sealFractureLevel * 3,
      0.9 + shatterProgress * 1.6,
      '#F43F5E',
      '#A855F7'
    )

    // Veiled Obsidian Monolith Body (Sealed Phase 1)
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

    // Glowing fracture cracks when 1 hand is defeated
    if (state.sealFractureLevel >= 1) {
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
    ctx.arc(0, -r * 0.16, Math.max(1, r * (0.2 + shatterProgress * 0.14)), 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1

    // Pulsing crimson veins seeping through the obsidian shell
    const veinPulse = 0.3 + 0.35 * (0.5 + 0.5 * Math.sin(state.time * 4.5))
    ctx.strokeStyle = `rgba(244, 63, 94, ${veinPulse})`
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.moveTo(-r * 0.2, -r * 0.9)
    ctx.lineTo(-r * 0.3, -r * 0.3)
    ctx.lineTo(-r * 0.12, r * 0.1)
    ctx.lineTo(-r * 0.3, r * 0.6)
    ctx.moveTo(r * 0.24, -r * 0.82)
    ctx.lineTo(r * 0.34, -r * 0.2)
    ctx.lineTo(r * 0.16, r * 0.26)
    ctx.lineTo(r * 0.34, r * 0.72)
    ctx.stroke()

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

    ctx.restore()
    return
  }

  // Stage 2 & 3: UNSEALED SOVEREIGN SKULL MODEL (with hovering phantom gauntlets)
  const enraged = state.stage === 'enraged_core'
  const attackRoaring = enemy.telegraphs.length > 0 || state.attackTimer < 0.35
  const breathe = 0.5 + Math.sin(state.time * (enraged ? 7.5 : 4.2)) * 0.5
  const jawOpenFrac = attackRoaring ? 0.58 + breathe * 0.28 : (enraged ? 0.28 : 0.14) + breathe * 0.14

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
    const rad = p % 2 === 0 ? r * 1.52 : r * 1.12
    if (p === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad)
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad)
  }
  ctx.closePath()
  ctx.stroke()
  ctx.restore()

  // Floating spiked crown rotating against the halo
  ctx.save()
  ctx.rotate(state.time * (enraged ? 1.35 : 0.7))
  for (let spike = 0; spike < 6; spike++) {
    const a = (spike / 6) * Math.PI * 2
    const sx = Math.cos(a) * r * 1.78
    const sy = Math.sin(a) * r * 1.78
    ctx.save()
    ctx.translate(sx, sy)
    ctx.rotate(a + Math.PI / 2)
    ctx.globalAlpha = 0.85
    ctx.fillStyle = enraged ? '#F43F5E' : '#FDE68A'
    ctx.shadowColor = enraged ? '#F43F5E' : '#F59E0B'
    ctx.shadowBlur = 10
    ctx.beginPath()
    ctx.moveTo(0, -r * 0.3)
    ctx.lineTo(r * 0.09, r * 0.12)
    ctx.lineTo(-r * 0.09, r * 0.12)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }
  ctx.restore()

  drawOrbitingShards(
    ctx,
    0,
    0,
    r,
    state.time,
    enraged ? 9 : 6,
    enraged ? 1.7 : 1.15,
    '#F43F5E',
    '#A855F7'
  )
  drawEmberStorm(ctx, 0, 0, r, state.time, enraged ? 12 : 8, '#F43F5E')

  // Spectral Flanking Twin Phantom Hands hovering beside the skull
  const wingSpread = r * 1.5
  const phantomLift = Math.sin(state.time * 4.5) * 9
  const leftPhantomX = -wingSpread
  const leftPhantomY = phantomLift + r * 0.1
  const rightPhantomX = wingSpread
  const rightPhantomY = -phantomLift + r * 0.1

  ctx.save()
  ctx.translate(leftPhantomX, leftPhantomY)
  ctx.scale(0.54, 0.54)
  ctx.globalAlpha = 0.88
  drawLeftBastionFist(ctx, 0, 0, r, state.time, isFlashing, enraged)
  ctx.restore()

  ctx.save()
  ctx.translate(rightPhantomX, rightPhantomY)
  ctx.scale(0.54, 0.54)
  ctx.globalAlpha = 0.88
  drawRightRiftClaw(ctx, 0, 0, r, state.time, isFlashing, enraged)
  ctx.restore()

  // Hovering Horned Sovereign Skull centerpiece
  const hoverY = Math.sin(state.time * (enraged ? 5.2 : 3.2)) * 4
  const skullScale = enraged ? 1.08 : 1.0
  ctx.save()
  ctx.translate(0, hoverY)
  ctx.scale(skullScale, skullScale)
  drawArchonSovereignSkull(ctx, r, {
    time: state.time,
    isFlashing,
    isEnraged: enraged,
    loomWeight: enraged ? 0.35 : 0.18,
    shriekIntensity: enraged && attackRoaring ? 0.55 : 0,
    jawOpenFrac,
    showAcousticWaves: enraged && attackRoaring
  })
  ctx.restore()

  ctx.restore()
}

export const TWIN_HAND_DEFAULT_CONSTANTS = {
  sizeCore: TWIN_HAND_BOSS_STATS.coreSize,
  sizeHand: TWIN_HAND_BOSS_STATS.handSize
}
