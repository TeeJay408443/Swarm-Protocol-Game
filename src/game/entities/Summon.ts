/**
 * Summon Entity (Companion Robot, Starheart Wisp, Temporal Echo & Sentinel Turret)
 * Autonomous allied units with dedicated animated sprites, targeting, Lv 1-5 scaling, and Overdrive attacks.
 */

import { Camera } from '../engine/Camera'
import { Vector2 } from '../utils/vector'
import { Enemy } from './Enemy'
import { Player } from './Player'
import type { ProjectileType } from './Projectile'

export type SummonKind =
  | 'companion_robot'
  | 'temporal_echo'
  | 'sentinel_turret'
  | 'laser_strider'
  | 'grim_reaper'
  | 'starheart_wisp'
  | 'chrono_sentinel'
  | 'aegis_drone'
  | 'void_serpent'
  | 'celestial_leviathan'
  | 'cinder_hound'
  | 'forge_juggernaut'
  | 'astral_seraph'

/** Ram summons free-roam widely, walk/charge straight into enemies for impact damage;
 * shoot summons stay close around the player and fire ranged attacks. */
const SUMMON_COMBAT_STYLE: Record<SummonKind, 'shoot' | 'ram'> = {
  companion_robot: 'shoot',
  temporal_echo: 'shoot',
  sentinel_turret: 'shoot',
  laser_strider: 'shoot',
  grim_reaper: 'shoot',
  starheart_wisp: 'shoot',
  chrono_sentinel: 'shoot',
  aegis_drone: 'shoot',
  void_serpent: 'ram',
  celestial_leviathan: 'shoot',
  cinder_hound: 'ram',
  forge_juggernaut: 'ram',
  astral_seraph: 'shoot'
}

/** Terraria-style free-roam: summons acquire and hunt targets across the whole battlefield. */
const HUNT_ACQUIRE_RANGE = 980
/** Shooters hold fire beyond this range while closing in on a hunted target. */
const SHOOTER_ATTACK_RANGE = 680

export interface SummonAttackResult {
  projectile?: {
    x: number
    y: number
    direction: Vector2
    speed: number
    damage: number
    color: string
    type: ProjectileType
    maxPierces: number
    width: number
    height: number
    maxLifetime?: number
  }
  extraProjectiles?: Array<{
    x: number
    y: number
    direction: Vector2
    speed: number
    damage: number
    color: string
    type: ProjectileType
    maxPierces: number
    width: number
    height: number
    maxLifetime?: number
  }>
  beams?: Array<{
    angle: number
    length: number
    duration: number
    damage: number
    color: string
    angularSpeed?: number
  }>
  siphon?: {
    targets: Array<{
      x: number
      y: number
      damage: number
      enemy: Enemy
    }>
    healAmount: number
    color: string
  }
  pulse?: {
    x: number
    y: number
    radius: number
    damage: number
    color: string
  }
  ram?: {
    x: number
    y: number
    damage: number
    radius: number
    color: string
    knockback: number
    enemy: Enemy
  }
}

export interface SummonOptions {
  kind: SummonKind
  upgradeId: string
  x: number
  y: number
  damage: number
  cooldown: number
  level?: number
  slotIndex?: number
  totalSlots?: number
  isPairedHero?: boolean
  scytheCount?: number
  siphonTargetCount?: number
  healPerTarget?: number
}

export class Summon {
  kind: SummonKind
  upgradeId: string
  x: number
  y: number
  damage: number
  cooldown: number
  level: number
  cooldownTimer: number = 0.15
  slotIndex: number
  totalSlots: number
  isPairedHero: boolean
  scytheCount: number
  siphonTargetCount: number
  healPerTarget: number
  aimAngle: number = 0
  private animTime: number = Math.random() * Math.PI * 2
  private scytheSwingTimer: number = 0
  private trailHistory: Array<{ x: number; y: number }> = []
  private afterimages: Array<{ x: number; y: number; alpha: number }> = []
  private wanderAngle: number = Math.random() * Math.PI * 2
  private wanderRadius: number = 68 + Math.random() * 110
  private wanderTimer: number = Math.random() * 2
  private ramState: 'idle' | 'charging' | 'recover' = 'idle'
  private ramTargetX: number = 0
  private ramTargetY: number = 0
  private ramChargeTimer: number = 0
  private ramRecoverTimer: number = 0
  packAlphaTimer: number = 0
  readonly combatStyle: 'shoot' | 'ram'

  constructor(options: SummonOptions) {
    this.kind = options.kind
    this.upgradeId = options.upgradeId
    this.x = options.x
    this.y = options.y
    this.damage = options.damage
    this.cooldown = Math.max(0.22, options.cooldown)
    this.level = Math.max(1, Math.min(5, options.level ?? 1))
    this.slotIndex = options.slotIndex ?? 0
    this.totalSlots = Math.max(1, options.totalSlots ?? 1)
    this.isPairedHero = Boolean(options.isPairedHero)
    this.scytheCount = Math.max(1, options.scytheCount ?? (this.level >= 5 ? 3 : this.level >= 3 ? 2 : 1))
    this.siphonTargetCount = Math.max(
      1,
      options.siphonTargetCount ?? (this.level >= 4 ? 3 : this.level >= 2 ? 2 : 1)
    )
    this.healPerTarget = Math.max(1, options.healPerTarget ?? (this.level >= 5 ? 3 : 2))
    this.combatStyle = SUMMON_COMBAT_STYLE[this.kind] ?? 'shoot'
  }

  /** Idle drift around the player when no target is acquired; hunting is handled by updateHunt. */
  private updateWander(deltaTime: number, pc: Vector2): { x: number; y: number } {
    const isRammer = this.combatStyle === 'ram'
    const minRadius = isRammer ? 78 : 38
    const radiusSpan = isRammer ? 128 : 64
    this.wanderTimer -= deltaTime
    const clampedRadius = Math.max(minRadius, Math.min(minRadius + radiusSpan, this.wanderRadius))
    const wx = pc.x + Math.cos(this.wanderAngle) * clampedRadius
    const wy = pc.y + Math.sin(this.wanderAngle) * clampedRadius * 0.86
    if (this.wanderTimer <= 0 || Math.hypot(wx - this.x, wy - this.y) < 16) {
      this.wanderAngle += (Math.random() - 0.5) * 2.8
      this.wanderRadius = minRadius + Math.random() * radiusSpan
      this.wanderTimer = isRammer ? 1.2 + Math.random() * 1.9 : 1.6 + Math.random() * 2.4
    }
    return { x: wx, y: wy }
  }

  /** Terraria-style hunt: fly to a strafing hover point around the target enemy, wherever it is. */
  private updateHunt(
    deltaTime: number,
    enemy: Enemy,
    hoverDist: number,
    speed: number,
    bobAmp: number = 0
  ): void {
    const ec = enemy.getCenter()
    const strafe = Math.sin(this.animTime * 1.7) * 0.4
    const ang = Math.atan2(this.y - ec.y, this.x - ec.x) + strafe
    const desiredX = ec.x + Math.cos(ang) * hoverDist
    const desiredY = ec.y + Math.sin(ang) * hoverDist * 0.85 + Math.sin(this.animTime * 3.4) * bobAmp
    const dx = desiredX - this.x
    const dy = desiredY - this.y
    const dist = Math.hypot(dx, dy)
    if (dist <= 2) return
    const step = Math.min(speed * deltaTime, dist)
    this.x += (dx / dist) * step
    this.y += (dy / dist) * step
  }

  triggerPackAlphaSurge(duration: number = 1.6): void {
    this.packAlphaTimer = Math.max(this.packAlphaTimer, duration)
    if (this.combatStyle === 'ram') {
      this.cooldownTimer = 0
      if (this.ramState === 'recover') {
        this.ramState = 'idle'
        this.ramRecoverTimer = 0
      }
    }
  }

  update(
    deltaTime: number,
    player: Player,
    enemies: Enemy[],
    playerTrail: ReadonlyArray<{ x: number; y: number }>
  ): SummonAttackResult | null {
    this.animTime += deltaTime
    if (this.packAlphaTimer > 0) {
      this.packAlphaTimer = Math.max(0, this.packAlphaTimer - deltaTime)
    }
    if (this.scytheSwingTimer > 0) {
      this.scytheSwingTimer = Math.max(0, this.scytheSwingTimer - deltaTime)
    }
    const pc = player.getCenter()

    // Acquire nearest living enemy within 640px early for movement + aiming
    let nearest: Enemy | null = null
    let nearestDist = HUNT_ACQUIRE_RANGE
    for (const enemy of enemies) {
      if (!enemy.isAlive || enemy.isSpawning || enemy.isUntargetableSeal) continue
      const ec = enemy.getCenter()
      const dist = Math.hypot(ec.x - this.x, ec.y - this.y)
      if (dist < nearestDist) {
        nearestDist = dist
        nearest = enemy
      }
    }

    if (
      this.kind === 'companion_robot' ||
      this.kind === 'chrono_sentinel' ||
      this.kind === 'aegis_drone' ||
      this.kind === 'astral_seraph'
    ) {
      // Free-roam hover: hunts beside the target enemy across the field, otherwise idles beside the operative
      if (nearest) {
        const huntSpeed = this.kind === 'astral_seraph' ? 400 + this.level * 14 : 340 + this.level * 14
        this.updateHunt(deltaTime, nearest, 135, huntSpeed, 4)
      } else {
        const roam = this.updateWander(deltaTime, pc)
        const bob = Math.sin(this.animTime * 4) * 4
        const desiredX = roam.x
        const desiredY = roam.y + bob

        const followRate = Math.min(1, deltaTime * (this.kind === 'astral_seraph' ? 8.2 : 7.5))
        this.x += (desiredX - this.x) * followRate
        this.y += (desiredY - this.y) * followRate
      }
    } else if (
      this.kind === 'void_serpent' ||
      this.kind === 'cinder_hound' ||
      this.kind === 'forge_juggernaut'
    ) {
      // Ram / walk-in summons: free-roam a wider band around the player, proactively walk into nearby enemies,
      // and lunge/slam for impact damage & knockback before returning to roam.
      const isJuggernaut = this.kind === 'forge_juggernaut'
      const isHound = this.kind === 'cinder_hound'
      const chargeSpeed = isJuggernaut
        ? 420 + this.level * 24
        : isHound
          ? 500 + this.level * 30
          : 560 + this.level * 34
      const walkSpeed = isJuggernaut
        ? 235 + this.level * 14
        : isHound
          ? 285 + this.level * 16
          : 310 + this.level * 18

      if (this.ramState === 'charging') {
        this.ramChargeTimer -= deltaTime
        if (nearest && (isHound || isJuggernaut)) {
          const nc = nearest.getCenter()
          if (Math.hypot(nc.x - pc.x, nc.y - pc.y) <= 720) {
            this.ramTargetX = nc.x
            this.ramTargetY = nc.y
          }
        }
        const dx = this.ramTargetX - this.x
        const dy = this.ramTargetY - this.y
        const dist = Math.hypot(dx, dy)
        const moveDist = chargeSpeed * deltaTime
        if (dist > moveDist && this.ramChargeTimer > 0) {
          this.x += (dx / dist) * moveDist
          this.y += (dy / dist) * moveDist
        } else if (dist > 0 && this.ramChargeTimer > 0) {
          // Snap onto target and let the contact-impact check below trigger before recovering
          this.x = this.ramTargetX
          this.y = this.ramTargetY
          this.ramChargeTimer = 0
        } else {
          this.ramState = 'recover'
          this.ramRecoverTimer = isJuggernaut ? 0.65 : isHound ? 0.55 : 0.7
        }
        if (Math.random() < (isJuggernaut ? 0.55 : 0.8)) {
          this.afterimages.push({ x: this.x, y: this.y, alpha: 0.62 })
          if (this.afterimages.length > 8) this.afterimages.shift()
        }
      } else {
        let desiredX: number
        let desiredY: number
        if (this.ramState === 'idle' && nearest) {
          const nc = nearest.getCenter()
          // Terraria-style hunter: stalk any acquired enemy across the whole field to prepare a ram
          const dx = nc.x - this.x
          const dy = nc.y - this.y
          const dist = Math.hypot(dx, dy) || 1
          this.x += (dx / dist) * walkSpeed * deltaTime
          this.y += (dy / dist) * walkSpeed * deltaTime
        } else {
          const roam = this.updateWander(deltaTime, pc)
          const weave = Math.sin(this.animTime * 3.1) * (isJuggernaut ? 5 : 11)
          desiredX = roam.x + Math.cos(this.animTime * 2.1) * (isJuggernaut ? 6 : 12)
          desiredY = roam.y + Math.sin(this.animTime * 2.1) * (isJuggernaut ? 5 : 9) + weave
          const followRate = Math.min(1, deltaTime * (this.ramState === 'recover' ? 5.5 : 8.5))
          this.x += (desiredX - this.x) * followRate
          this.y += (desiredY - this.y) * followRate
        }
        if (this.ramState === 'recover') {
          this.ramRecoverTimer -= deltaTime
          if (this.ramRecoverTimer <= 0) this.ramState = 'idle'
        }
        if (Math.random() < 0.35) {
          this.afterimages.push({ x: this.x, y: this.y, alpha: 0.48 })
          if (this.afterimages.length > 6) this.afterimages.shift()
        }
      }
      for (let index = this.afterimages.length - 1; index >= 0; index--) {
        this.afterimages[index].alpha -= deltaTime * 2.1
        if (this.afterimages[index].alpha <= 0) this.afterimages.splice(index, 1)
      }
    } else if (this.kind === 'celestial_leviathan') {
      // Vast leviathan glides after hunted targets across the field, trailing starfire
      if (nearest) {
        this.updateHunt(deltaTime, nearest, 230, 280 + this.level * 10, 10)
      } else {
        const roam = this.updateWander(deltaTime, pc)
        const glideSway = Math.sin(this.animTime * 1.7) * 12
        const desiredX = roam.x + glideSway
        const desiredY = roam.y * 1 + Math.sin(this.animTime * 1.3) * 10
        const followRate = Math.min(1, deltaTime * 6.5)
        this.x += (desiredX - this.x) * followRate
        this.y += (desiredY - this.y) * followRate
      }

      if (Math.random() < 0.5) {
        this.afterimages.push({ x: this.x, y: this.y, alpha: 0.55 })
        if (this.afterimages.length > 8) this.afterimages.shift()
      }
      for (let index = this.afterimages.length - 1; index >= 0; index--) {
        this.afterimages[index].alpha -= deltaTime * 1.6
        if (this.afterimages[index].alpha <= 0) this.afterimages.splice(index, 1)
      }
    } else if (this.kind === 'starheart_wisp') {
      // Free-roaming wisp: chases hunted targets across the field, drifts around the operative when idle
      if (nearest) {
        this.updateHunt(deltaTime, nearest, 150, 300 + this.level * 10, 6)
      } else {
        const roam = this.updateWander(deltaTime, pc)
        const desiredX = roam.x
        const desiredY = roam.y + Math.sin(this.animTime * 2.4) * 6
        const followRate = Math.min(1, deltaTime * 6.5)
        this.x += (desiredX - this.x) * followRate
        this.y += (desiredY - this.y) * followRate
      }

      if (Math.random() < 0.28) {
        this.afterimages.push({ x: this.x, y: this.y, alpha: 0.42 })
        if (this.afterimages.length > 4) this.afterimages.shift()
      }
      for (let index = this.afterimages.length - 1; index >= 0; index--) {
        this.afterimages[index].alpha -= deltaTime * 1.8
        if (this.afterimages[index].alpha <= 0) this.afterimages.splice(index, 1)
      }
    } else if (this.kind === 'laser_strider') {
      // Autonomous walking combat strider: marches to the fight and holds a firing perch
      if (nearest) {
        this.updateHunt(deltaTime, nearest, 260, 300 + this.level * 18)
      } else {
        const roam = this.updateWander(deltaTime, pc)
        const targetX = roam.x
        const targetY = roam.y
        const dx = targetX - this.x
        const dy = targetY - this.y
        const dist = Math.hypot(dx, dy)
        if (dist > 4) {
          const walkSpeed = Math.min(dist / Math.max(0.016, deltaTime), 270 + this.level * 18)
          this.x += (dx / dist) * walkSpeed * deltaTime
          this.y += (dy / dist) * walkSpeed * deltaTime
        }
      }
    } else if (this.kind === 'grim_reaper') {
      // Hovering spectral Grim Reaper that glides after enemy packs wherever they roam
      if (nearest) {
        this.updateHunt(deltaTime, nearest, 175, 340, 6)
      } else {
        const roam = this.updateWander(deltaTime, pc)
        const desiredX = roam.x
        const desiredY = roam.y + Math.sin(this.animTime * 3.5) * 6
        const glideRate = Math.min(1, deltaTime * 6.5)
        this.x += (desiredX - this.x) * glideRate
        this.y += (desiredY - this.y) * glideRate
      }

      if (Math.random() < 0.55) {
        this.afterimages.push({ x: this.x, y: this.y, alpha: 0.48 })
        if (this.afterimages.length > 6) {
          this.afterimages.shift()
        }
      }
      for (let i = this.afterimages.length - 1; i >= 0; i--) {
        this.afterimages[i].alpha -= deltaTime * 1.5
        if (this.afterimages[i].alpha <= 0) {
          this.afterimages.splice(i, 1)
        }
      }
    } else if (this.kind === 'sentinel_turret') {
      // Planted automated gun platform: holds position, but redeploys when the fight leaves its reach
      const distFromPlayer = Math.hypot(this.x - pc.x, this.y - pc.y)
      const enemyCenter = nearest?.getCenter()
      const turretToEnemy = enemyCenter
        ? Math.hypot(enemyCenter.x - this.x, enemyCenter.y - this.y)
        : Infinity
      if (enemyCenter && turretToEnemy > 560) {
        const perchAngle = Math.atan2(enemyCenter.y - pc.y, enemyCenter.x - pc.x)
        const targetX = pc.x + Math.cos(perchAngle) * 240
        const targetY = pc.y + Math.sin(perchAngle) * 240
        const repositionRate = Math.min(1, deltaTime * 4.2)
        this.x += (targetX - this.x) * repositionRate
        this.y += (targetY - this.y) * repositionRate
      } else if (distFromPlayer > 210) {
        const slotAngle =
          (this.slotIndex / Math.max(1, this.totalSlots)) * Math.PI * 2 + 0.65
        const targetX = pc.x + Math.cos(slotAngle) * 95
        const targetY = pc.y + Math.sin(slotAngle) * 95
        const repositionRate = Math.min(1, deltaTime * 5.2)
        this.x += (targetX - this.x) * repositionRate
        this.y += (targetY - this.y) * repositionRate
      }
    } else {
      // Temporal Echo follows delayed player movement trail or orbits slowly when stationary
      const delaySteps = 12 + this.slotIndex * 10
      const targetIndex = Math.max(0, playerTrail.length - 1 - delaySteps)
      const trailPoint = playerTrail[targetIndex]
      const distFromPlayer = trailPoint ? Math.hypot(trailPoint.x - pc.x, trailPoint.y - pc.y) : 0

      let desiredX = pc.x
      let desiredY = pc.y
      if (trailPoint && distFromPlayer > 14) {
        desiredX = trailPoint.x
        desiredY = trailPoint.y
      } else {
        const angle = -this.animTime * 1.8 + this.slotIndex * Math.PI
        desiredX = pc.x + Math.cos(angle) * 56
        desiredY = pc.y + Math.sin(angle) * 56
      }

      const followRate = Math.min(1, deltaTime * 11)
      this.x += (desiredX - this.x) * followRate
      this.y += (desiredY - this.y) * followRate

      this.trailHistory.push({ x: this.x, y: this.y })
      if (this.trailHistory.length > 6) {
        this.trailHistory.shift()
      }
      if (Math.random() < 0.45) {
        this.afterimages.push({ x: this.x, y: this.y, alpha: 0.45 })
        if (this.afterimages.length > 5) {
          this.afterimages.shift()
        }
      }
      for (let i = this.afterimages.length - 1; i >= 0; i--) {
        this.afterimages[i].alpha -= deltaTime * 1.4
        if (this.afterimages[i].alpha <= 0) {
          this.afterimages.splice(i, 1)
        }
      }
    }

    if (nearest) {
      const ec = nearest.getCenter()
      this.aimAngle = Math.atan2(ec.y - this.y, ec.x - this.x)
    } else if (
      this.kind === 'companion_robot' ||
      this.kind === 'starheart_wisp' ||
      this.kind === 'sentinel_turret' ||
      this.kind === 'laser_strider' ||
      this.kind === 'grim_reaper' ||
      this.kind === 'chrono_sentinel' ||
      this.kind === 'aegis_drone' ||
      this.kind === 'void_serpent' ||
      this.kind === 'celestial_leviathan' ||
      this.kind === 'cinder_hound' ||
      this.kind === 'forge_juggernaut' ||
      this.kind === 'astral_seraph'
    ) {
      this.aimAngle += deltaTime * 1.6
    } else {
      this.aimAngle = Math.atan2(pc.y - this.y, pc.x - this.x) + Math.PI
    }

    this.cooldownTimer -= deltaTime

    if (this.combatStyle === 'ram') {
      const isJuggernaut = this.kind === 'forge_juggernaut'
      const isHound = this.kind === 'cinder_hound'
      const ramColor = isJuggernaut ? '#F97316' : isHound ? '#FB923C' : '#A855F7'
      const hitPad = isJuggernaut ? 28 : isHound ? 22 : 18
      const baseRadius = isJuggernaut ? 102 + this.level * 8 : isHound ? 74 + this.level * 6 : 68 + this.level * 6
      const dmgMult = isJuggernaut ? 1.55 : isHound ? 1.2 : 1.3
      const kb = isJuggernaut ? 320 + this.level * 28 : isHound ? 220 + this.level * 18 : 240 + this.level * 20
      const lungeRange = isJuggernaut ? 240 : isHound ? 300 : 420

      if (this.ramState === 'charging') {
        if (nearest) {
          const nc = nearest.getCenter()
          const impactDist = Math.hypot(nc.x - this.x, nc.y - this.y)
          if (impactDist <= nearest.width / 2 + hitPad) {
            this.ramState = 'recover'
            this.ramRecoverTimer = isJuggernaut ? 0.65 : isHound ? 0.52 : 0.7
            this.cooldownTimer = Math.max(0.48, this.cooldown)
            return {
              ram: {
                x: this.x,
                y: this.y,
                damage: Math.max(1, Math.round(this.damage * dmgMult)),
                radius: baseRadius,
                color: ramColor,
                knockback: kb,
                enemy: nearest
              }
            }
          }
        }
        return null
      }
      if (this.cooldownTimer > 0 || !nearest) return null
      const rc = nearest.getCenter()
      if (Math.hypot(rc.x - this.x, rc.y - this.y) <= lungeRange) {
        this.ramState = 'charging'
        this.ramTargetX = rc.x
        this.ramTargetY = rc.y
        this.ramChargeTimer = isJuggernaut ? 0.95 : 1.1
        this.aimAngle = Math.atan2(rc.y - this.y, rc.x - this.x)
      }
      return null
    }

    if (this.cooldownTimer > 0 || !nearest) {
      return null
    }
    if (nearestDist > SHOOTER_ATTACK_RANGE) {
      return null
    }

    this.cooldownTimer = Math.max(0.22, this.cooldown)
    const dir = { x: Math.cos(this.aimAngle), y: Math.sin(this.aimAngle) }
    const isLv5 = this.level >= 5

    if (this.kind === 'companion_robot') {
      const muzzleDist = 14
      const botSpeed = 500 + this.level * 28
      if (isLv5) {
        // Level 5 Overdrive: fires piercing twin cyan burst
        const perp = { x: -dir.y, y: dir.x }
        return {
          projectile: {
            x: this.x + dir.x * muzzleDist + perp.x * 4,
            y: this.y + dir.y * muzzleDist + perp.y * 4,
            direction: dir,
            speed: botSpeed,
            damage: this.damage,
            color: '#00F0FF',
            type: 'Laser',
            maxPierces: 2,
            width: 12,
            height: 12
          },
          extraProjectiles: [
            {
              x: this.x + dir.x * muzzleDist - perp.x * 4,
              y: this.y + dir.y * muzzleDist - perp.y * 4,
              direction: dir,
              speed: botSpeed,
              damage: this.damage,
              color: '#00F0FF',
              type: 'Laser',
              maxPierces: 2,
              width: 12,
              height: 12
            }
          ]
        }
      }

      return {
        projectile: {
          x: this.x + dir.x * muzzleDist,
          y: this.y + dir.y * muzzleDist,
          direction: dir,
          speed: botSpeed,
          damage: this.damage,
          color: '#00F0FF',
          type: 'Laser',
          maxPierces: this.level >= 4 ? 2 : this.level >= 3 ? 1 : 0,
          width: 7 + this.level,
          height: 7 + this.level
        }
      }
    }

    if (this.kind === 'chrono_sentinel') {
      const boltCount = isLv5 ? 3 : this.level >= 2 ? 2 : 1
      const span = boltCount > 1 ? 0.2 : 0
      const speed = 590 + this.level * 36
      const pierces = 2 + this.level
      const bolts: NonNullable<SummonAttackResult['projectile']>[] = []
      for (let i = 0; i < boltCount; i++) {
        const off = boltCount === 1 ? 0 : -span / 2 + (i / (boltCount - 1)) * span
        const a = this.aimAngle + off
        const d = { x: Math.cos(a), y: Math.sin(a) }
        bolts.push({
          x: this.x + d.x * 16,
          y: this.y + d.y * 16,
          direction: d,
          speed,
          damage: this.damage,
          color: isLv5 ? '#FDE047' : i % 2 === 0 ? '#67E8F9' : '#C084FC',
          type: 'Laser',
          maxPierces: pierces,
          width: isLv5 ? 14 : 9 + this.level,
          height: isLv5 ? 10 : 7 + this.level * 0.6
        })
      }
      return {
        projectile: bolts[0],
        extraProjectiles: bolts.slice(1),
        pulse: isLv5
          ? {
              x: this.x,
              y: this.y,
              radius: 105,
              damage: Math.max(1, Math.round(this.damage * 0.4)),
              color: 'rgba(139, 92, 246, 0.45)'
            }
          : undefined
      }
    }

    if (this.kind === 'starheart_wisp') {
      const boltCount = Math.min(5, this.level)
      const span = boltCount > 1 ? 0.24 + (boltCount - 2) * 0.1 : 0
      const speed = 445 + this.level * 34
      const pierces =
        this.level >= 5 ? 6 : this.level >= 4 ? 4 : this.level >= 3 ? 3 : this.level >= 2 ? 2 : 0
      const shots: NonNullable<SummonAttackResult['projectile']>[] = []
      for (let index = 0; index < boltCount; index++) {
        const offset = boltCount === 1 ? 0 : -span / 2 + (index / (boltCount - 1)) * span
        const angle = this.aimAngle + offset
        const direction = { x: Math.cos(angle), y: Math.sin(angle) }
        const isCenterBolt = boltCount % 2 === 1 && index === Math.floor(boltCount / 2)
        const damageScale =
          boltCount === 1 ? 1 : isCenterBolt ? 1 : boltCount === 2 ? 0.78 : 0.42
        shots.push({
          x: this.x + direction.x * 15,
          y: this.y + direction.y * 15,
          direction,
          speed,
          damage: Math.max(1, Math.round(this.damage * damageScale)),
          color: isLv5 ? '#FDE68A' : '#C4B5FD',
          type: 'Spear',
          maxPierces: pierces,
          width: isLv5 ? 15 : 10 + this.level,
          height: isLv5 ? 11 : 7 + this.level
        })
      }
      return {
        projectile: shots[0],
        extraProjectiles: shots.slice(1),
        pulse: isLv5
          ? {
              x: this.x,
              y: this.y,
              radius: 92,
              damage: Math.max(1, Math.round(this.damage * 0.28)),
              color: 'rgba(253, 230, 138, 0.42)'
            }
          : undefined
      }
    }

    if (this.kind === 'aegis_drone') {
      const boltCount = this.level >= 5 ? 4 : this.level >= 3 ? 3 : 2
      const span = 0.3 + (boltCount - 2) * 0.12
      const speed = 480 + this.level * 32
      const shots: NonNullable<SummonAttackResult['projectile']>[] = []
      for (let index = 0; index < boltCount; index++) {
        const offset = -span / 2 + (index / Math.max(1, boltCount - 1)) * span
        const angle = this.aimAngle + offset
        const direction = { x: Math.cos(angle), y: Math.sin(angle) }
        shots.push({
          x: this.x + direction.x * 16,
          y: this.y + direction.y * 16,
          direction,
          speed,
          damage: Math.max(1, Math.round(this.damage * (boltCount > 2 ? 0.62 : 0.82))),
          color: isLv5 ? '#E0F2FE' : '#7DD3FC',
          type: 'Laser',
          maxPierces: this.level >= 5 ? 5 : this.level >= 3 ? 3 : 2,
          width: 12 + this.level,
          height: 6 + this.level
        })
      }
      return {
        projectile: shots[0],
        extraProjectiles: shots.slice(1),
        pulse: isLv5
          ? {
              x: this.x,
              y: this.y,
              radius: 84,
              damage: Math.max(1, Math.round(this.damage * 0.32)),
              color: 'rgba(125, 211, 252, 0.4)'
            }
          : undefined
      }
    }

    if (this.kind === 'astral_seraph') {
      const lanceCount = isLv5 ? 5 : this.level >= 4 ? 4 : this.level >= 2 ? 3 : 2
      const span = 0.24 + (lanceCount - 2) * 0.1
      const speed = 600 + this.level * 30
      const shots: NonNullable<SummonAttackResult['projectile']>[] = []
      for (let index = 0; index < lanceCount; index++) {
        const offset = -span / 2 + (index / Math.max(1, lanceCount - 1)) * span
        const angle = this.aimAngle + offset
        const direction = { x: Math.cos(angle), y: Math.sin(angle) }
        shots.push({
          x: this.x + direction.x * 16,
          y: this.y + direction.y * 16,
          direction,
          speed,
          damage: Math.max(1, Math.round(this.damage * (lanceCount >= 4 ? 0.62 : 0.78))),
          color: isLv5 ? '#FDE047' : index % 2 === 0 ? '#34D399' : '#67E8F9',
          type: 'Spear',
          maxPierces: isLv5 ? 7 : 3 + this.level,
          width: isLv5 ? 16 : 12 + this.level,
          height: isLv5 ? 10 : 7 + this.level * 0.6
        })
      }
      const siphonHeal =
        this.level >= 2 && nearest
          ? {
              targets: [
                {
                  x: nearest.getCenter().x,
                  y: nearest.getCenter().y,
                  damage: Math.max(8, Math.round(this.damage * 0.35)),
                  enemy: nearest
                }
              ],
              healAmount: isLv5 ? 4 : 2,
              color: '#34D399'
            }
          : undefined
      return {
        projectile: shots[0],
        extraProjectiles: shots.slice(1),
        siphon: siphonHeal,
        pulse: isLv5
          ? {
              x: this.x,
              y: this.y,
              radius: 112,
              damage: Math.max(1, Math.round(this.damage * 0.42)),
              color: 'rgba(52, 211, 153, 0.42)'
            }
          : undefined
      }
    }

    if (this.kind === 'celestial_leviathan') {
      const beams: NonNullable<SummonAttackResult['beams']> = [
        {
          angle: this.aimAngle,
          length: 300 + this.level * 24,
          duration: 0.5,
          damage: Math.max(1, Math.round(this.damage * 0.85)),
          color: '#67E8F9',
          angularSpeed: 1.6
        },
        {
          angle: this.aimAngle + Math.PI,
          length: 300 + this.level * 24,
          duration: 0.5,
          damage: Math.max(1, Math.round(this.damage * 0.85)),
          color: '#A78BFA',
          angularSpeed: 1.6
        }
      ]
      const boltCount = this.level >= 5 ? 5 : this.level >= 3 ? 4 : 3
      const shots: NonNullable<SummonAttackResult['projectile']>[] = []
      for (let index = 0; index < boltCount; index++) {
        const spread = (index - (boltCount - 1) / 2) * 0.16
        const angle = this.aimAngle + spread
        const direction = { x: Math.cos(angle), y: Math.sin(angle) }
        shots.push({
          x: this.x + direction.x * 22,
          y: this.y + direction.y * 22,
          direction,
          speed: 620 + this.level * 26,
          damage: Math.max(1, Math.round(this.damage * 0.55)),
          color: index % 2 === 0 ? '#67E8F9' : '#FDE047',
          type: 'Spear',
          maxPierces: this.level >= 4 ? 5 : 3,
          width: 16 + this.level,
          height: 10 + this.level
        })
      }
      return {
        projectile: shots[0],
        extraProjectiles: shots.slice(1),
        beams,
        pulse: isLv5
          ? {
              x: this.x,
              y: this.y,
              radius: 120,
              damage: Math.max(1, Math.round(this.damage * 0.35)),
              color: 'rgba(103, 232, 249, 0.4)'
            }
          : undefined
      }
    }

    if (this.kind === 'sentinel_turret') {
      const muzzleDist = 16
      const turretSpeed = 540 + this.level * 30
      const isEmberRelay = this.upgradeId === 'upg_a3_06'
      const emberBurn = isEmberRelay
        ? {
            burnRadius: 24 + this.level * 5,
            burnDuration: 1.6 + this.level * 0.2,
            burnDamage: Math.max(3, Math.round(this.damage * 0.18))
          }
        : {}
      if (this.level >= 4) {
        // Level 4-5: Twin-Rail barrels (Lv 5 fires overcharged 3-pierce gold lasers)
        const perp = { x: -dir.y, y: dir.x }
        const pierces = isLv5 ? 3 : 1
        const pType = isLv5 ? 'Laser' : 'Basic'
        const size = isLv5 ? 12 : 10
        return {
          projectile: {
            x: this.x + dir.x * muzzleDist + perp.x * 5,
            y: this.y + dir.y * muzzleDist + perp.y * 5,
            direction: dir,
            speed: turretSpeed,
            damage: this.damage,
            color: isEmberRelay ? '#FB923C' : '#FACC15',
            type: isEmberRelay ? 'Fireball' : pType,
            maxPierces: pierces,
            width: size,
            height: size,
            ...emberBurn
          },
          extraProjectiles: [
            {
              x: this.x + dir.x * muzzleDist - perp.x * 5,
              y: this.y + dir.y * muzzleDist - perp.y * 5,
              direction: dir,
              speed: turretSpeed,
              damage: this.damage,
              color: isEmberRelay ? '#FB923C' : '#FACC15',
              type: isEmberRelay ? 'Fireball' : pType,
              maxPierces: pierces,
              width: size,
              height: size,
              ...emberBurn
            }
          ]
        }
      }

      return {
        projectile: {
          x: this.x + dir.x * muzzleDist,
          y: this.y + dir.y * muzzleDist,
          direction: dir,
          speed: turretSpeed,
          damage: this.damage,
          color: isEmberRelay ? '#FB923C' : '#FACC15',
          type: isEmberRelay ? 'Fireball' : 'Basic',
          maxPierces: this.level >= 3 ? 1 : 0,
          width: 8 + this.level,
          height: 8 + this.level,
          ...emberBurn
        }
      }
    }

    if (this.kind === 'laser_strider') {
      // Fires aimed non-orbiting laser beams similar in visual power to Orbital Laser
      const beamLength = 295 + this.level * 35
      const beamDuration = 0.52 + this.level * 0.05
      const beamColor = isLv5 ? '#FFD700' : '#34D399'

      if (isLv5) {
        return {
          beams: [-0.16, 0, 0.16].map((offsetAngle) => ({
            angle: this.aimAngle + offsetAngle,
            length: beamLength,
            duration: beamDuration,
            damage: this.damage,
            color: beamColor,
            angularSpeed: 0
          }))
        }
      }

      return {
        beams: [
          {
            angle: this.aimAngle,
            length: beamLength,
            duration: beamDuration,
            damage: this.damage,
            color: beamColor,
            angularSpeed: 0
          }
        ]
      }
    }

    if (this.kind === 'grim_reaper') {
      this.scytheSwingTimer = 0.28
      const scytheSpeed = 480 + this.level * 30
      const scytheColor = isLv5 || this.isPairedHero ? '#FFD700' : '#FF2E63'
      const scytheSize = 28 + this.level * 3.5
      const scytheLifetime = Number((0.72 + Math.min(0.18, Math.max(0, this.level - 1) * 0.04)).toFixed(2))
      const pierces = 3 + this.level
      const count = this.scytheCount
      const span = count > 1 ? Math.min(1.15, (count - 1) * 0.22) : 0
      const projectiles = []
      for (let s = 0; s < count; s++) {
        const off = count === 1 ? 0 : -span / 2 + (s / (count - 1)) * span
        const a = this.aimAngle + off
        const d = { x: Math.cos(a), y: Math.sin(a) }
        projectiles.push({
          x: this.x + d.x * 24,
          y: this.y + d.y * 24,
          direction: d,
          speed: scytheSpeed,
          damage: this.damage,
          color: scytheColor,
          type: 'Scythe' as ProjectileType,
          maxPierces: pierces,
          width: scytheSize,
          height: scytheSize,
          maxLifetime: scytheLifetime
        })
      }

      // Life-steal soul siphon on nearby enemies around the Grim Reaper
      const siphonRange = 280 + this.level * 28
      const siphonCandidates = enemies
        .filter((e) => e.isAlive && !e.isSpawning && !e.isUntargetableSeal)
        .map((e) => ({
          enemy: e,
          ec: e.getCenter(),
          dist: Math.hypot(e.getCenter().x - this.x, e.getCenter().y - this.y)
        }))
        .filter((item) => item.dist <= siphonRange)
        .sort((a, b) => a.dist - b.dist)
        .slice(0, this.siphonTargetCount)

      const siphonDamage = Math.max(12, Math.round(this.damage * (0.6 + this.level * 0.08)))
      const siphonTargets = siphonCandidates.map((item) => ({
        x: item.ec.x,
        y: item.ec.y,
        damage: siphonDamage,
        enemy: item.enemy
      }))

      return {
        projectile: projectiles[0],
        extraProjectiles: projectiles.slice(1),
        siphon:
          siphonTargets.length > 0
            ? {
                targets: siphonTargets,
                healAmount: siphonTargets.length * this.healPerTarget,
                color: this.isPairedHero ? '#FF2E63' : '#FB7185'
              }
            : undefined
      }
    }

    // Temporal Echo fires piercing phase crescent blades + emits close-range temporal shockwave
    const echoSpeed = 420 + this.level * 28
    const echoRadius = 65 + this.level * 20
    return {
      projectile: {
        x: this.x + dir.x * 12,
        y: this.y + dir.y * 12,
        direction: dir,
        speed: echoSpeed,
        damage: this.damage,
        color: isLv5 ? '#F0ABFC' : '#C084FC',
        type: 'ChronoBlade',
        maxPierces: this.level,
        width: 11 + this.level * 1.4,
        height: 11 + this.level * 1.4
      },
      pulse: {
        x: this.x,
        y: this.y,
        radius: echoRadius,
        damage: Math.max(4, Math.round(this.damage * (0.55 + this.level * 0.1))),
        color: isLv5 ? 'rgba(232, 121, 249, 0.55)' : 'rgba(192, 132, 252, 0.42)'
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D, camera: Camera, player: Player): void {
    const sp = camera.worldToScreen(this.x, this.y)
    const playerScreen = camera.worldToScreen(player.getCenter().x, player.getCenter().y)

    this.drawRoleIndicator(ctx, sp, playerScreen)

    if (this.kind === 'companion_robot') {
      this.drawCompanionRobot(ctx, sp, playerScreen)
    } else if (this.kind === 'starheart_wisp') {
      this.drawStarheartWisp(ctx, sp, playerScreen, camera)
    } else if (this.kind === 'sentinel_turret') {
      this.drawSentinelTurret(ctx, sp)
    } else if (this.kind === 'laser_strider') {
      this.drawLaserStrider(ctx, sp)
    } else if (this.kind === 'grim_reaper') {
      this.drawGrimReaper(ctx, sp, playerScreen, camera)
    } else if (this.kind === 'chrono_sentinel') {
      this.drawChronoSentinel(ctx, sp, playerScreen)
    } else if (this.kind === 'aegis_drone') {
      this.drawAegisDrone(ctx, sp, playerScreen)
    } else if (this.kind === 'void_serpent') {
      this.drawVoidSerpent(ctx, sp, playerScreen)
    } else if (this.kind === 'celestial_leviathan') {
      this.drawCelestialLeviathan(ctx, sp, playerScreen)
    } else if (this.kind === 'cinder_hound') {
      this.drawCinderHound(ctx, sp, playerScreen)
    } else if (this.kind === 'forge_juggernaut') {
      this.drawForgeJuggernaut(ctx, sp, playerScreen)
    } else if (this.kind === 'astral_seraph') {
      this.drawAstralSeraph(ctx, sp, playerScreen)
    } else {
      this.drawTemporalEcho(ctx, sp, playerScreen, camera)
    }
  }

  /** Subtle ground role ring & tether so players can instantly read rammers vs close-guard shooters. */
  private drawRoleIndicator(
    ctx: CanvasRenderingContext2D,
    sp: Vector2,
    playerScreen: Vector2
  ): void {
    const isRammer = this.combatStyle === 'ram'
    const isCharging = isRammer && this.ramState === 'charging'
    const isAlpha = this.packAlphaTimer > 0
    ctx.save()

    if (isRammer) {
      // Roaming rammer: warm amber/crimson hunting ring on the ground
      const pulse = 1 + Math.sin(this.animTime * (isCharging ? 18 : 5)) * (isCharging ? 0.14 : 0.06)
      ctx.strokeStyle = isCharging ? 'rgba(251, 146, 60, 0.85)' : 'rgba(251, 146, 60, 0.34)'
      ctx.lineWidth = isCharging ? 2.2 : 1.4
      ctx.setLineDash(isCharging ? [] : [5, 4])
      ctx.beginPath()
      ctx.ellipse(sp.x, sp.y + 12, 18 * pulse, 9.5 * pulse, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([])

      // Subtle hunting chevron pointing toward aim direction
      const ang = this.aimAngle
      const tipX = sp.x + Math.cos(ang) * (isCharging ? 28 : 22)
      const tipY = sp.y + Math.sin(ang) * (isCharging ? 28 : 22)
      ctx.strokeStyle = isCharging ? '#FEF08A' : 'rgba(251, 146, 60, 0.55)'
      ctx.lineWidth = isCharging ? 2.2 : 1.4
      ctx.beginPath()
      ctx.moveTo(tipX - Math.cos(ang - 0.6) * 7, tipY - Math.sin(ang - 0.6) * 7)
      ctx.lineTo(tipX, tipY)
      ctx.lineTo(tipX - Math.cos(ang + 0.6) * 7, tipY - Math.sin(ang + 0.6) * 7)
      ctx.stroke()
    } else {
      // Close-guard shooter: crisp cyan/emerald guardian ring + soft curved link to the player
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.24)'
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.ellipse(sp.x, sp.y + 12, 14, 7.5, 0, 0, Math.PI * 2)
      ctx.stroke()

      const dist = Math.hypot(sp.x - playerScreen.x, sp.y - playerScreen.y)
      if (dist > 18 && dist < 240) {
        ctx.strokeStyle = isAlpha ? 'rgba(253, 224, 71, 0.36)' : 'rgba(52, 211, 153, 0.14)'
        ctx.lineWidth = isAlpha ? 1.8 : 1.0
        ctx.setLineDash([3, 5])
        ctx.beginPath()
        ctx.moveTo(playerScreen.x, playerScreen.y)
        ctx.lineTo(sp.x, sp.y)
        ctx.stroke()
        ctx.setLineDash([])
      }
    }

    if (isAlpha) {
      const alphaPulse = 22 + Math.sin(this.animTime * 14) * 3
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)'
      ctx.lineWidth = 2.0
      ctx.beginPath()
      ctx.arc(sp.x, sp.y, alphaPulse, 0, Math.PI * 2)
      ctx.stroke()
    }

    ctx.restore()
  }

  private drawCompanionRobot(
    ctx: CanvasRenderingContext2D,
    sp: Vector2,
    playerScreen: Vector2
  ): void {
    const isLv5 = this.level >= 5
    const accent = isLv5 ? '#FFD700' : '#00F0FF'
    ctx.save()

    // Subtle energy link tether to operator
    ctx.strokeStyle = isLv5 ? 'rgba(255, 215, 0, 0.25)' : 'rgba(0, 240, 255, 0.16)'
    ctx.lineWidth = 1.2
    ctx.setLineDash([4, 4])
    ctx.beginPath()
    ctx.moveTo(playerScreen.x, playerScreen.y)
    ctx.lineTo(sp.x, sp.y)
    ctx.stroke()
    ctx.setLineDash([])

    // Ground hover shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)'
    ctx.beginPath()
    ctx.ellipse(sp.x, sp.y + 15, 10, 4.5, 0, 0, Math.PI * 2)
    ctx.fill()

    // Hover glow
    ctx.fillStyle = isLv5 ? 'rgba(255, 215, 0, 0.2)' : 'rgba(0, 240, 255, 0.14)'
    ctx.beginPath()
    ctx.arc(sp.x, sp.y, isLv5 ? 20 : 17, 0, Math.PI * 2)
    ctx.fill()

    // Rotating orbital stabilization ring
    ctx.save()
    ctx.translate(sp.x, sp.y)
    ctx.rotate(this.animTime * (isLv5 ? 3.6 : 2.4))
    ctx.strokeStyle = isLv5 ? 'rgba(255, 215, 0, 0.75)' : 'rgba(0, 240, 255, 0.55)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(0, 0, 14, 0, Math.PI * 0.65)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(0, 0, 14, Math.PI, Math.PI * 1.65)
    ctx.stroke()
    ctx.restore()

    // Rotated drone chassis & muzzle
    ctx.translate(sp.x, sp.y)
    ctx.rotate(this.aimAngle)

    // Side thruster pods
    ctx.fillStyle = '#1E293B'
    ctx.strokeStyle = '#64748B'
    ctx.lineWidth = 1
    ctx.fillRect(-10, -11, 8, 4)
    ctx.fillRect(-10, 7, 8, 4)

    // Thruster ion exhaust
    const flameLen = 4 + Math.sin(this.animTime * 22) * 2
    ctx.fillStyle = accent
    ctx.beginPath()
    ctx.moveTo(-10, -9)
    ctx.lineTo(-10 - flameLen, -9)
    ctx.lineTo(-10, -7)
    ctx.closePath()
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(-10, 9)
    ctx.lineTo(-10 - flameLen, 9)
    ctx.lineTo(-10, 7)
    ctx.closePath()
    ctx.fill()

    // Turret barrel(s)
    ctx.fillStyle = '#94A3B8'
    if (isLv5) {
      ctx.fillRect(6, -4.5, 12, 3)
      ctx.fillRect(6, 1.5, 12, 3)
      ctx.fillStyle = '#FFD700'
      ctx.fillRect(16, -4, 3, 2)
      ctx.fillRect(16, 2, 3, 2)
    } else {
      ctx.fillRect(6, -2.5, 11, 5)
      ctx.fillStyle = '#00F0FF'
      ctx.fillRect(15, -1.5, 3, 3)
    }

    // Main hexagonal drone body
    ctx.fillStyle = '#0F172A'
    ctx.strokeStyle = accent
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(10, 0)
    ctx.lineTo(4, -9)
    ctx.lineTo(-8, -7)
    ctx.lineTo(-11, 0)
    ctx.lineTo(-8, 7)
    ctx.lineTo(4, 9)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // Glowing optic core
    ctx.fillStyle = accent
    ctx.beginPath()
    ctx.arc(2, 0, 3.6, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.arc(3, -0.5, 1.4, 0, Math.PI * 2)
    ctx.fill()

    ctx.restore()
  }

  private drawStarheartWisp(
    ctx: CanvasRenderingContext2D,
    sp: Vector2,
    playerScreen: Vector2,
    camera: Camera
  ): void {
    const isLv5 = this.level >= 5
    const core = isLv5 ? '#FDE68A' : '#EDE9FE'
    const edge = isLv5 ? '#FACC15' : '#A78BFA'
    ctx.save()

    ctx.strokeStyle = isLv5 ? 'rgba(253, 230, 138, 0.34)' : 'rgba(196, 181, 253, 0.28)'
    ctx.lineWidth = 1.25
    ctx.setLineDash([3, 6])
    ctx.beginPath()
    ctx.moveTo(playerScreen.x, playerScreen.y)
    ctx.lineTo(sp.x, sp.y)
    ctx.stroke()
    ctx.setLineDash([])

    for (const ghost of this.afterimages) {
      const ghostScreen = camera.worldToScreen(ghost.x, ghost.y)
      ctx.globalAlpha = Math.max(0, ghost.alpha * 0.7)
      ctx.fillStyle = edge
      ctx.beginPath()
      ctx.arc(ghostScreen.x, ghostScreen.y, 4 + ghost.alpha * 5, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1

    const pulse = 1 + Math.sin(this.animTime * 6) * 0.08
    ctx.fillStyle = isLv5 ? 'rgba(250, 204, 21, 0.18)' : 'rgba(167, 139, 250, 0.2)'
    ctx.beginPath()
    ctx.arc(sp.x, sp.y, 19 * pulse, 0, Math.PI * 2)
    ctx.fill()

    ctx.save()
    ctx.translate(sp.x, sp.y)
    ctx.rotate(this.animTime * (isLv5 ? 2.6 : 1.8))
    ctx.strokeStyle = edge
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.ellipse(0, 0, 17, 7, 0.25, 0.1, Math.PI * 1.82)
    ctx.stroke()
    ctx.rotate(-this.animTime * (isLv5 ? 4.2 : 3.1))

    ctx.shadowColor = edge
    ctx.shadowBlur = 16
    ctx.fillStyle = '#312E81'
    ctx.strokeStyle = core
    ctx.lineWidth = 1.7
    ctx.beginPath()
    for (let point = 0; point < 8; point++) {
      const angle = -Math.PI / 2 + (point / 8) * Math.PI * 2
      const radius = point % 2 === 0 ? 12 : 5.5
      const x = Math.cos(angle) * radius
      const y = Math.sin(angle) * radius
      if (point === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.shadowBlur = 0
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.arc(0, 0, isLv5 ? 4.6 : 3.4, 0, Math.PI * 2)
    ctx.fill()

    for (let shard = 0; shard < 4; shard++) {
      const angle = this.animTime * 2.4 + shard * Math.PI / 2
      const x = Math.cos(angle) * 21
      const y = Math.sin(angle) * 12
      ctx.fillStyle = shard % 2 === 0 ? edge : core
      ctx.beginPath()
      ctx.moveTo(x, y - 2.5)
      ctx.lineTo(x + 2.5, y)
      ctx.lineTo(x, y + 2.5)
      ctx.lineTo(x - 2.5, y)
      ctx.closePath()
      ctx.fill()
    }
    ctx.restore()
    ctx.restore()
  }

  private drawSentinelTurret(ctx: CanvasRenderingContext2D, sp: Vector2): void {
    const isLv5 = this.level >= 5
    const accent = isLv5 ? '#FACC15' : '#00F0FF'
    ctx.save()

    // Base shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)'
    ctx.beginPath()
    ctx.ellipse(sp.x, sp.y + 12, 16, 7, 0, 0, Math.PI * 2)
    ctx.fill()

    // Overdrive radar ring
    if (isLv5) {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.arc(sp.x, sp.y, 19 + Math.sin(this.animTime * 6) * 2, 0, Math.PI * 2)
      ctx.stroke()
    }

    // Tripod stabilizer legs
    ctx.strokeStyle = '#64748B'
    ctx.lineWidth = 3
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + Math.PI / 6
      ctx.beginPath()
      ctx.moveTo(sp.x, sp.y)
      ctx.lineTo(sp.x + Math.cos(a) * 15, sp.y + Math.sin(a) * 15)
      ctx.stroke()
    }

    // Armored octagonal base plate
    ctx.fillStyle = '#1E293B'
    ctx.strokeStyle = accent
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.arc(sp.x, sp.y, 11, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()

    // Rotating turret head & twin barrels
    ctx.translate(sp.x, sp.y)
    ctx.rotate(this.aimAngle)

    ctx.fillStyle = '#CBD5E1'
    ctx.fillRect(6, -5.5, 13, 3.5)
    ctx.fillRect(6, 2, 13, 3.5)
    ctx.fillStyle = accent
    ctx.fillRect(17, -5, 3, 2.5)
    ctx.fillRect(17, 2.5, 3, 2.5)

    // Gun housing
    ctx.fillStyle = '#0F172A'
    ctx.strokeStyle = isLv5 ? '#FACC15' : '#94A3B8'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.roundRect(-8, -8, 16, 16, 4)
    ctx.fill()
    ctx.stroke()

    // Targeting optic lens
    ctx.fillStyle = accent
    ctx.beginPath()
    ctx.arc(2, 0, 3.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.arc(3, 0, 1.3, 0, Math.PI * 2)
    ctx.fill()

    ctx.restore()
  }

  private drawTemporalEcho(
    ctx: CanvasRenderingContext2D,
    sp: Vector2,
    playerScreen: Vector2,
    camera: Camera
  ): void {
    const isLv5 = this.level >= 5
    ctx.save()

    // Trailing holographic ghosts
    for (const ghost of this.afterimages) {
      const gp = camera.worldToScreen(ghost.x, ghost.y)
      ctx.globalAlpha = Math.max(0.05, ghost.alpha * 0.5)
      ctx.fillStyle = isLv5 ? '#F0ABFC' : '#A855F7'
      ctx.beginPath()
      ctx.arc(gp.x, gp.y, isLv5 ? 15 : 12, 0, Math.PI * 2)
      ctx.fill()
    }

    ctx.globalAlpha = 0.9

    // Chronal tether
    ctx.strokeStyle = isLv5 ? 'rgba(240, 171, 252, 0.38)' : 'rgba(168, 85, 247, 0.25)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(playerScreen.x, playerScreen.y)
    ctx.lineTo(sp.x, sp.y)
    ctx.stroke()

    // Distortion aura
    const pulseR = Math.max(4, (isLv5 ? 23 : 18) + Math.sin(this.animTime * 6) * 2.5)
    ctx.fillStyle = isLv5 ? 'rgba(240, 171, 252, 0.24)' : 'rgba(168, 85, 247, 0.16)'
    ctx.beginPath()
    ctx.arc(sp.x, sp.y, pulseR, 0, Math.PI * 2)
    ctx.fill()

    // Counter-rotating temporal rings
    ctx.save()
    ctx.translate(sp.x, sp.y)
    ctx.rotate(-this.animTime * (isLv5 ? 4.4 : 3))
    ctx.strokeStyle = isLv5 ? 'rgba(255, 215, 0, 0.85)' : 'rgba(0, 240, 255, 0.65)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(0, 0, isLv5 ? 18 : 15, 0, Math.PI * 1.1)
    ctx.stroke()
    ctx.restore()

    // Phase shadow silhouette rotated toward target
    ctx.translate(sp.x, sp.y)
    ctx.rotate(this.aimAngle)

    ctx.fillStyle = isLv5 ? 'rgba(168, 85, 247, 0.85)' : 'rgba(126, 34, 206, 0.72)'
    ctx.strokeStyle = isLv5 ? '#FFD700' : '#E879F9'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(14, 0)
    ctx.lineTo(-4, -10)
    ctx.lineTo(-12, -5)
    ctx.lineTo(-8, 0)
    ctx.lineTo(-12, 5)
    ctx.lineTo(-4, 10)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // Chrono visor / core
    ctx.fillStyle = isLv5 ? '#FFD700' : '#00F0FF'
    ctx.beginPath()
    ctx.arc(3, 0, 4, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.arc(4, 0, 1.6, 0, Math.PI * 2)
    ctx.fill()

    ctx.restore()
  }

  private drawLaserStrider(ctx: CanvasRenderingContext2D, sp: Vector2): void {
    const isLv5 = this.level >= 5
    const accent = isLv5 ? '#FFD700' : '#34D399'
    const bob = Math.abs(Math.sin(this.animTime * 11)) * 2.5
    const leftLegSwing = Math.sin(this.animTime * 11) * 5.5
    const rightLegSwing = -leftLegSwing

    ctx.save()

    // Ground foot shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)'
    ctx.beginPath()
    ctx.ellipse(sp.x, sp.y + 15, 13, 5.5, 0, 0, Math.PI * 2)
    ctx.fill()

    // Subtle energy aura beneath chassis
    ctx.fillStyle = isLv5 ? 'rgba(255, 215, 0, 0.18)' : 'rgba(52, 211, 153, 0.16)'
    ctx.beginPath()
    ctx.arc(sp.x, sp.y - bob, isLv5 ? 21 : 17, 0, Math.PI * 2)
    ctx.fill()

    // Articulated walking bipedal legs
    ctx.strokeStyle = '#94A3B8'
    ctx.lineWidth = 3.2
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(sp.x - 5, sp.y + 3 - bob)
    ctx.lineTo(sp.x - 6 + leftLegSwing * 0.5, sp.y + 9 - bob * 0.4)
    ctx.lineTo(sp.x - 6 + leftLegSwing, sp.y + 14)
    ctx.stroke()

    ctx.beginPath()
    ctx.moveTo(sp.x + 5, sp.y + 3 - bob)
    ctx.lineTo(sp.x + 6 + rightLegSwing * 0.5, sp.y + 9 - bob * 0.4)
    ctx.lineTo(sp.x + 6 + rightLegSwing, sp.y + 14)
    ctx.stroke()

    // Upper rotating chassis & laser rifle
    ctx.translate(sp.x, sp.y - 2 - bob)
    ctx.rotate(this.aimAngle)

    // Twin / single Citadel laser rail cannon
    ctx.fillStyle = '#334155'
    ctx.fillRect(6, -3.5, 14, 7)
    ctx.fillStyle = accent
    ctx.fillRect(8, -1.6, 14, 3.2)
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(18, -1.2, 4, 2.4)

    // Armored strider torso & shoulder pauldrons
    ctx.fillStyle = '#0F172A'
    ctx.strokeStyle = accent
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.roundRect(-10, -9.5, 20, 19, 5)
    ctx.fill()
    ctx.stroke()

    // Glowing optic visor slit
    ctx.fillStyle = accent
    ctx.fillRect(1, -5, 5.5, 10)
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(3, -3.2, 2.2, 6.4)

    ctx.restore()
  }

  private drawGrimReaper(
    ctx: CanvasRenderingContext2D,
    sp: Vector2,
    playerScreen: Vector2,
    camera: Camera
  ): void {
    const isLv5 = this.level >= 5
    const accent = isLv5 || this.isPairedHero ? '#FFD700' : '#FF2E63'
    const scale = 1.6 + (this.level - 1) * 0.08
    const floatY = Math.sin(this.animTime * 4.5) * 5.5
    const rx = sp.x
    const ry = sp.y + floatY

    ctx.save()

    // Spectral crimson/violet afterimage wisps
    for (const ghost of this.afterimages) {
      const gp = camera.worldToScreen(ghost.x, ghost.y)
      ctx.globalAlpha = Math.max(0.05, ghost.alpha * 0.42)
      ctx.fillStyle = '#9F1239'
      ctx.beginPath()
      ctx.arc(gp.x, gp.y, 14 * scale, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1

    // Crimson soul link tether to player
    ctx.strokeStyle = this.isPairedHero ? 'rgba(255, 215, 0, 0.36)' : 'rgba(255, 46, 99, 0.3)'
    ctx.lineWidth = 2
    ctx.setLineDash([5, 5])
    ctx.beginPath()
    ctx.moveTo(playerScreen.x, playerScreen.y)
    ctx.lineTo(rx, ry)
    ctx.stroke()
    ctx.setLineDash([])

    // Ground dark vortex shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.52)'
    ctx.beginPath()
    ctx.ellipse(sp.x, sp.y + 20 * scale, 14 * scale, 5.5 * scale, 0, 0, Math.PI * 2)
    ctx.fill()

    // Scale Towering Grim Reaper around its spectral center
    ctx.translate(rx, ry)
    ctx.scale(scale, scale)

    // Crimson/gold dread aura ring behind shroud
    ctx.strokeStyle = isLv5 || this.isPairedHero ? 'rgba(255, 215, 0, 0.35)' : 'rgba(255, 46, 99, 0.3)'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.arc(0, 0, 22 + Math.sin(this.animTime * 5) * 1.5, 0, Math.PI * 2)
    ctx.stroke()

    // Orbiting soul wisps around the Grim Reaper
    for (let w = 0; w < 4; w++) {
      const wa = this.animTime * 3.1 + (w / 4) * Math.PI * 2
      const wx = Math.cos(wa) * 22
      const wy = Math.sin(wa) * 15
      ctx.fillStyle = w % 2 === 0 ? accent : '#FB7185'
      ctx.beginPath()
      ctx.arc(wx, wy, 2.8, 0, Math.PI * 2)
      ctx.fill()
    }

    // Reaper Death Scythe held beside cloak
    const scytheSwing = this.scytheSwingTimer > 0 ? Math.sin((1 - this.scytheSwingTimer / 0.28) * Math.PI) * 1.15 : 0
    ctx.save()
    ctx.rotate(this.aimAngle * 0.25 + scytheSwing)
    ctx.strokeStyle = '#CBD5E1'
    ctx.lineWidth = 2.8
    ctx.beginPath()
    ctx.moveTo(-16, 16)
    ctx.lineTo(15, -17)
    ctx.stroke()
    ctx.fillStyle = accent
    ctx.strokeStyle = '#FFFFFF'
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.moveTo(13, -16)
    ctx.quadraticCurveTo(29, -7, 18, 11)
    ctx.quadraticCurveTo(18, -4, 8, -11)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.restore()

    // Tattered obsidian Grim Reaper shroud & hood
    ctx.fillStyle = '#09090B'
    ctx.strokeStyle = accent
    ctx.lineWidth = 1.9
    ctx.beginPath()
    ctx.moveTo(0, -19)
    ctx.quadraticCurveTo(15, -6, 13, 14)
    ctx.lineTo(5.5, 9.5)
    ctx.lineTo(0, 17)
    ctx.lineTo(-5.5, 9.5)
    ctx.lineTo(-13, 14)
    ctx.quadraticCurveTo(-15, -6, 0, -19)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // Dark hollow hood face + glowing eyes
    ctx.fillStyle = '#18181B'
    ctx.beginPath()
    ctx.arc(0, -5, 7.2, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = accent
    ctx.beginPath()
    ctx.arc(-2.7, -5, 2, 0, Math.PI * 2)
    ctx.arc(2.7, -5, 2, 0, Math.PI * 2)
    ctx.fill()

    // Glowing crimson soul heart crystal on robe
    ctx.fillStyle = '#FF2E63'
    ctx.beginPath()
    ctx.moveTo(0, 1)
    ctx.lineTo(3.5, 5.5)
    ctx.lineTo(0, 10)
    ctx.lineTo(-3.5, 5.5)
    ctx.closePath()
    ctx.fill()

    ctx.restore()
  }

  private drawChronoSentinel(
    ctx: CanvasRenderingContext2D,
    sp: Vector2,
    playerScreen: Vector2
  ): void {
    const isLv5 = this.level >= 5
    const accent = isLv5 ? '#FDE047' : '#67E8F9'
    const secondary = '#A855F7'
    ctx.save()

    ctx.strokeStyle = isLv5 ? 'rgba(253, 224, 71, 0.28)' : 'rgba(103, 232, 249, 0.22)'
    ctx.lineWidth = 1.4
    ctx.setLineDash([4, 4])
    ctx.beginPath()
    ctx.moveTo(playerScreen.x, playerScreen.y)
    ctx.lineTo(sp.x, sp.y)
    ctx.stroke()
    ctx.setLineDash([])

    ctx.translate(sp.x, sp.y)

    // Outer astrolabe halo
    ctx.save()
    ctx.rotate(this.animTime * 2.2)
    ctx.strokeStyle = secondary
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.arc(0, 0, isLv5 ? 19 : 16, 0, Math.PI * 1.4)
    ctx.stroke()
    ctx.restore()

    // Aimed celestial prism chassis
    ctx.rotate(this.aimAngle)
    ctx.fillStyle = '#0F172A'
    ctx.strokeStyle = accent
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.moveTo(15, 0)
    ctx.lineTo(0, -10)
    ctx.lineTo(-12, 0)
    ctx.lineTo(0, 10)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = accent
    ctx.beginPath()
    ctx.arc(2, 0, 4.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.arc(3, 0, 1.8, 0, Math.PI * 2)
    ctx.fill()

    ctx.restore()
  }

  private drawAegisDrone(
    ctx: CanvasRenderingContext2D,
    sp: Vector2,
    playerScreen: Vector2
  ): void {
    const isLv5 = this.level >= 5
    const accent = isLv5 ? '#E0F2FE' : '#7DD3FC'
    ctx.save()

    ctx.strokeStyle = 'rgba(125, 211, 252, 0.2)'
    ctx.lineWidth = 1.2
    ctx.setLineDash([3, 4])
    ctx.beginPath()
    ctx.moveTo(playerScreen.x, playerScreen.y)
    ctx.lineTo(sp.x, sp.y)
    ctx.stroke()
    ctx.setLineDash([])

    ctx.translate(sp.x, sp.y)
    ctx.rotate(this.aimAngle)

    // Angular drone chassis
    ctx.fillStyle = '#0B1220'
    ctx.strokeStyle = accent
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.moveTo(13, 0)
    ctx.lineTo(-2, -9)
    ctx.lineTo(-11, -4)
    ctx.lineTo(-11, 4)
    ctx.lineTo(-2, 9)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // Rotating shield ring
    ctx.save()
    ctx.rotate(this.animTime * 3)
    ctx.strokeStyle = isLv5 ? 'rgba(224, 242, 254, 0.5)' : 'rgba(125, 211, 252, 0.34)'
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.arc(0, 0, isLv5 ? 15 : 12, 0, Math.PI * 1.25)
    ctx.stroke()
    ctx.restore()

    ctx.fillStyle = accent
    ctx.beginPath()
    ctx.arc(3, 0, 3.6, 0, Math.PI * 2)
    ctx.fill()

    ctx.restore()
  }

  private drawVoidSerpent(
    ctx: CanvasRenderingContext2D,
    sp: Vector2,
    playerScreen: Vector2
  ): void {
    const isLv5 = this.level >= 5
    const accent = isLv5 ? '#E879F9' : '#A855F7'
    ctx.save()

    // Serpentine afterimages
    for (const afterimage of this.afterimages) {
      ctx.fillStyle = `rgba(168, 85, 247, ${Math.max(0, afterimage.alpha) * 0.4})`
      ctx.beginPath()
      ctx.arc(
        sp.x + (afterimage.x - this.x),
        sp.y + (afterimage.y - this.y),
        6 * Math.max(0.2, afterimage.alpha),
        0,
        Math.PI * 2
      )
      ctx.fill()
    }

    ctx.strokeStyle = 'rgba(168, 85, 247, 0.24)'
    ctx.lineWidth = 1.2
    ctx.setLineDash([3, 4])
    ctx.beginPath()
    ctx.moveTo(playerScreen.x, playerScreen.y)
    ctx.lineTo(sp.x, sp.y)
    ctx.stroke()
    ctx.setLineDash([])

    ctx.translate(sp.x, sp.y)
    ctx.rotate(this.aimAngle)

    // Segmented serpent body
    ctx.strokeStyle = accent
    ctx.lineWidth = 4
    ctx.lineCap = 'round'
    ctx.beginPath()
    for (let segment = 3; segment >= 0; segment--) {
      const segX = -segment * 8
      const segY = Math.sin(this.animTime * 7 + segment * 1.1) * 4
      if (segment === 3) ctx.moveTo(segX, segY)
      else ctx.lineTo(segX, segY)
    }
    ctx.stroke()

    // Fanged head
    ctx.fillStyle = '#0B1220'
    ctx.strokeStyle = accent
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(12, 0)
    ctx.lineTo(0, -7)
    ctx.lineTo(-6, 0)
    ctx.lineTo(0, 7)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = isLv5 ? '#E879F9' : '#C084FC'
    ctx.beginPath()
    ctx.arc(4, 0, 3.4, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.arc(5, 0, 1.4, 0, Math.PI * 2)
    ctx.fill()

    ctx.restore()
  }

  private drawCelestialLeviathan(
    ctx: CanvasRenderingContext2D,
    sp: Vector2,
    playerScreen: Vector2
  ): void {
    const isLv5 = this.level >= 5
    const accent = isLv5 ? '#FDE047' : '#67E8F9'
    const secondary = '#A78BFA'

    // Star-dust trail afterimages
    for (const afterimage of this.afterimages) {
      ctx.fillStyle = `rgba(103, 232, 249, ${Math.max(0, afterimage.alpha) * 0.35})`
      ctx.beginPath()
      ctx.arc(
        sp.x + (afterimage.x - this.x),
        sp.y + (afterimage.y - this.y),
        9 * Math.max(0.2, afterimage.alpha),
        0,
        Math.PI * 2
      )
      ctx.fill()
    }

    ctx.strokeStyle = 'rgba(103, 232, 249, 0.22)'
    ctx.lineWidth = 1.4
    ctx.setLineDash([4, 5])
    ctx.beginPath()
    ctx.moveTo(playerScreen.x, playerScreen.y)
    ctx.lineTo(sp.x, sp.y)
    ctx.stroke()
    ctx.setLineDash([])

    ctx.save()
    ctx.translate(sp.x, sp.y)
    ctx.rotate(this.aimAngle)

    // Long segmented leviathan body
    ctx.strokeStyle = secondary
    ctx.lineWidth = 7
    ctx.lineCap = 'round'
    ctx.beginPath()
    for (let segment = 5; segment >= 0; segment--) {
      const segX = -segment * 12
      const segY = Math.sin(this.animTime * 5 + segment * 0.9) * 6
      if (segment === 5) ctx.moveTo(segX, segY)
      else ctx.lineTo(segX, segY)
    }
    ctx.stroke()

    ctx.strokeStyle = accent
    ctx.lineWidth = 3
    ctx.beginPath()
    for (let segment = 5; segment >= 0; segment--) {
      const segX = -segment * 12
      const segY = Math.sin(this.animTime * 5 + segment * 0.9) * 6
      if (segment === 5) ctx.moveTo(segX, segY)
      else ctx.lineTo(segX, segY)
    }
    ctx.stroke()

    // Crowned head with star core
    ctx.fillStyle = '#0B1220'
    ctx.strokeStyle = accent
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(18, 0)
    ctx.lineTo(4, -11)
    ctx.lineTo(-6, -5)
    ctx.lineTo(-6, 5)
    ctx.lineTo(4, 11)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // Crown spires
    ctx.strokeStyle = accent
    ctx.lineWidth = 1.6
    for (const spireY of [-9, 0, 9]) {
      ctx.beginPath()
      ctx.moveTo(2, spireY)
      ctx.lineTo(10, spireY * 1.5)
      ctx.stroke()
    }

    ctx.fillStyle = accent
    ctx.beginPath()
    ctx.arc(6, 0, 4.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.arc(7, 0, 2, 0, Math.PI * 2)
    ctx.fill()

    // Orbiting star motes
    for (let mote = 0; mote < 3; mote++) {
      const moteAngle = this.animTime * 2.6 + (mote / 3) * Math.PI * 2
      const moteX = Math.cos(moteAngle) * 20
      const moteY = Math.sin(moteAngle) * 20 * 0.6
      ctx.fillStyle = mote % 2 === 0 ? accent : secondary
      ctx.beginPath()
      ctx.arc(moteX, moteY, 2.2, 0, Math.PI * 2)
      ctx.fill()
    }

    ctx.restore()
  }

  private drawCinderHound(
    ctx: CanvasRenderingContext2D,
    sp: Vector2,
    playerScreen: Vector2
  ): void {
    const isLv5 = this.level >= 5
    const accent = isLv5 ? '#FDE047' : '#FB923C'
    const runSwing = Math.sin(this.animTime * (this.ramState === 'charging' ? 24 : 12)) * 6
    ctx.save()

    for (const afterimage of this.afterimages) {
      ctx.fillStyle = `rgba(251, 146, 60, ${Math.max(0, afterimage.alpha) * 0.38})`
      ctx.beginPath()
      ctx.arc(
        sp.x + (afterimage.x - this.x),
        sp.y + (afterimage.y - this.y),
        7 * Math.max(0.2, afterimage.alpha),
        0,
        Math.PI * 2
      )
      ctx.fill()
    }

    ctx.strokeStyle = 'rgba(251, 146, 60, 0.2)'
    ctx.lineWidth = 1.2
    ctx.setLineDash([3, 5])
    ctx.beginPath()
    ctx.moveTo(playerScreen.x, playerScreen.y)
    ctx.lineTo(sp.x, sp.y)
    ctx.stroke()
    ctx.setLineDash([])

    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)'
    ctx.beginPath()
    ctx.ellipse(sp.x, sp.y + 12, 13, 5, 0, 0, Math.PI * 2)
    ctx.fill()

    ctx.translate(sp.x, sp.y)
    ctx.rotate(this.aimAngle)

    // Fiery tail whip
    ctx.strokeStyle = accent
    ctx.lineWidth = 3.2
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(-10, 0)
    ctx.quadraticCurveTo(-18, Math.sin(this.animTime * 14) * 6, -24, Math.sin(this.animTime * 14) * 3)
    ctx.stroke()

    // Animated running legs
    ctx.strokeStyle = '#78350F'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(-5, -6)
    ctx.lineTo(-5 + runSwing, -11)
    ctx.moveTo(-5, 6)
    ctx.lineTo(-5 - runSwing, 11)
    ctx.moveTo(5, -6)
    ctx.lineTo(5 - runSwing, -11)
    ctx.moveTo(5, 6)
    ctx.lineTo(5 + runSwing, 11)
    ctx.stroke()

    // Hound torso
    ctx.fillStyle = '#1C1917'
    ctx.strokeStyle = accent
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.ellipse(0, 0, 12, 7.5, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()

    // Snarling glowing jaw/head
    ctx.beginPath()
    ctx.moveTo(15, 0)
    ctx.lineTo(8, -6.5)
    ctx.lineTo(4, 0)
    ctx.lineTo(8, 6.5)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = isLv5 ? '#FFFFFF' : '#FDE047'
    ctx.beginPath()
    ctx.arc(10, -2.5, 1.5, 0, Math.PI * 2)
    ctx.arc(10, 2.5, 1.5, 0, Math.PI * 2)
    ctx.fill()

    ctx.restore()
  }

  private drawForgeJuggernaut(
    ctx: CanvasRenderingContext2D,
    sp: Vector2,
    playerScreen: Vector2
  ): void {
    const isLv5 = this.level >= 5
    const accent = isLv5 ? '#FDE047' : '#F97316'
    const stomp = Math.sin(this.animTime * (this.ramState === 'charging' ? 16 : 8)) * 4
    ctx.save()

    for (const afterimage of this.afterimages) {
      ctx.fillStyle = `rgba(249, 115, 22, ${Math.max(0, afterimage.alpha) * 0.32})`
      ctx.beginPath()
      ctx.arc(
        sp.x + (afterimage.x - this.x),
        sp.y + (afterimage.y - this.y),
        14 * Math.max(0.25, afterimage.alpha),
        0,
        Math.PI * 2
      )
      ctx.fill()
    }

    ctx.strokeStyle = 'rgba(249, 115, 22, 0.22)'
    ctx.lineWidth = 1.6
    ctx.setLineDash([4, 5])
    ctx.beginPath()
    ctx.moveTo(playerScreen.x, playerScreen.y)
    ctx.lineTo(sp.x, sp.y)
    ctx.stroke()
    ctx.setLineDash([])

    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)'
    ctx.beginPath()
    ctx.ellipse(sp.x, sp.y + 18, 20, 8, 0, 0, Math.PI * 2)
    ctx.fill()

    ctx.translate(sp.x, sp.y)
    ctx.rotate(this.aimAngle)

    // Heavy ramming fists
    ctx.fillStyle = '#44403C'
    ctx.strokeStyle = accent
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.roundRect(4 + stomp, -18, 12, 9, 3)
    ctx.roundRect(4 - stomp, 9, 12, 9, 3)
    ctx.fill()
    ctx.stroke()

    // Armored furnace torso
    ctx.fillStyle = '#1C1917'
    ctx.strokeStyle = accent
    ctx.lineWidth = 2.4
    ctx.beginPath()
    ctx.roundRect(-14, -14, 24, 28, 6)
    ctx.fill()
    ctx.stroke()

    // Glowing molten furnace core
    ctx.fillStyle = accent
    ctx.beginPath()
    ctx.arc(0, 0, isLv5 ? 7 : 5.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.arc(1, 0, 2.5, 0, Math.PI * 2)
    ctx.fill()

    ctx.restore()
  }

  private drawAstralSeraph(
    ctx: CanvasRenderingContext2D,
    sp: Vector2,
    playerScreen: Vector2
  ): void {
    const isLv5 = this.level >= 5
    const primary = isLv5 ? '#FDE047' : '#34D399'
    const secondary = '#67E8F9'
    const wingFlap = Math.sin(this.animTime * 6.5) * 4
    ctx.save()

    ctx.strokeStyle = isLv5 ? 'rgba(253, 224, 71, 0.3)' : 'rgba(52, 211, 153, 0.24)'
    ctx.lineWidth = 1.4
    ctx.setLineDash([3, 5])
    ctx.beginPath()
    ctx.moveTo(playerScreen.x, playerScreen.y)
    ctx.lineTo(sp.x, sp.y)
    ctx.stroke()
    ctx.setLineDash([])

    ctx.translate(sp.x, sp.y + Math.sin(this.animTime * 3.8) * 4)

    // Radiant wings
    ctx.fillStyle = 'rgba(103, 232, 249, 0.35)'
    ctx.strokeStyle = primary
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(-18, -14 + wingFlap)
    ctx.lineTo(-14, 2)
    ctx.closePath()
    ctx.moveTo(0, 0)
    ctx.lineTo(18, -14 + wingFlap)
    ctx.lineTo(14, 2)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // Rotating halo
    ctx.save()
    ctx.rotate(this.animTime * 2.5)
    ctx.strokeStyle = secondary
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(0, 0, isLv5 ? 19 : 16, 0, Math.PI * 1.4)
    ctx.stroke()
    ctx.restore()

    // Aimed prism core
    ctx.rotate(this.aimAngle)
    ctx.fillStyle = '#0B1220'
    ctx.strokeStyle = primary
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(14, 0)
    ctx.lineTo(0, -8)
    ctx.lineTo(-10, 0)
    ctx.lineTo(0, 8)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = primary
    ctx.beginPath()
    ctx.arc(2, 0, 4, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.arc(3, 0, 1.8, 0, Math.PI * 2)
    ctx.fill()

    ctx.restore()
  }
}
