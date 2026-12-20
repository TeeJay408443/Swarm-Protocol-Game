/**
 * Player Entity
 * Phase 7: Build the Game - Player Character
 */

import { Vector2 } from '../utils/vector'
import { Camera } from '../engine/Camera'
import { GAME_CONFIG } from '../../config/gameConstants'
import { HeroesRow } from '../../types/database'
import {
  drawWorldRelicSprite,
  drawWorldWeaponSprite,
  getWeaponVisualBehavior
} from '../weaponVisuals'
import { GAME_ARENA_SIZE } from '../constants'

export interface PlayerOptions {
  x?: number
  y?: number
  width?: number
  height?: number
  speed?: number
  color?: string
  maxHealth?: number
  hero?: HeroesRow
}

export interface PlayerMountedWeapon {
  id: string
  level: number
}

export interface WeaponActionState {
  timer: number
  duration: number
  aimAngle: number
  swingParity: number
}

export interface PlayerEquippedRelic {
  id: string
  accentColor?: string
  rarity?: string
  stars?: number
}

const HERO_STARTER_WEAPON_IDS = new Set([
  'upg_06', // Chain Tesla (Storm Assassin starter weapon)
  'upg_10', // Flamethrower Pulse (Pyrotechnic starter weapon)
  'upg_12', // Arc Slash Katana (Vanguard Blade starter weapon)
  'upg_13'  // Dual Kinetic Pistols (Outpost Ranger starter weapon)
])

/**
 * Only Armory/Shop weapons (wpn_*) and handheld hero weapons render directly on the operative.
 * Level-up upgrades, passives, summons, and utility powers do not clutter the player sprite.
 */
export function isVisiblePlayerWeaponId(weaponId: string): boolean {
  if (!weaponId) return false
  if (weaponId.startsWith('wpn_')) return true
  return HERO_STARTER_WEAPON_IDS.has(weaponId)
}

export class Player {
  /** Position */
  x: number
  y: number
  
  /** Dimensions */
  width: number
  height: number
  
  /** Movement */
  speed: number
  velocity: Vector2 = { x: 0, y: 0 }
  
  /** Visual */
  color: string
  
  /** Health */
  health: number
  maxHealth: number
  healingMultiplier: number = 1
  
  /** Hero data */
  hero: HeroesRow | null
  
  /** State */
  isAlive: boolean = true
  isInvulnerable: boolean = false
  invulnerabilityTimer: number = 0
  invulnerabilityDuration: number = 1 // seconds
  
  /** Combat */
  attackCooldown: number = 0
  attackCooldownMax: number = 0.5 // seconds
  
  /** Targeting & animation */
  targetPosition: Vector2 | null = null
  facingAngle: number = 0
  animTime: number = 0
  isMoving: boolean = false

  /** Mounted visible weapons & live swing/recoil states */
  private mountedWeapons: PlayerMountedWeapon[] = []
  private weaponActionStates: Map<string, WeaponActionState> = new Map()

  /** Equipped Tactical Relic hovering beside the player */
  private equippedRelic: PlayerEquippedRelic | null = null
  private relicWorldPos: Vector2 | null = null
  private relicPulseTimer: number = 0
  private relicPulseDuration: number = 0.55

  constructor(options: PlayerOptions = {}) {
    this.x = options.x || 0
    this.y = options.y || 0
    this.width = options.width || 40
    this.height = options.height || 40
    this.speed = options.speed || GAME_CONFIG.BASE_PLAYER_SPEED // 220 pixels per second
    this.color = options.color || '#00F0FF' // Cyan
    this.maxHealth = options.maxHealth || 100
    this.health = this.maxHealth
    this.hero = options.hero || null
    
    // If hero is provided, use its stats (speed multiplier * BASE_PLAYER_SPEED = 220 px/s)
    if (this.hero) {
      this.maxHealth = this.hero.hp
      this.health = this.maxHealth
      this.speed = this.hero.speed * GAME_CONFIG.BASE_PLAYER_SPEED
      if (isVisiblePlayerWeaponId(this.hero.starting_upgrade_id)) {
        this.mountedWeapons = [{ id: this.hero.starting_upgrade_id, level: 1 }]
      }
    }
  }

  /**
   * Sync the visible weapons carried by the player (Shop equipped weapons + handheld starter weapon only).
   */
  setActiveWeapons(weapons: ReadonlyArray<{ id: string; level?: number }>): void {
    const next: PlayerMountedWeapon[] = []
    const seen = new Set<string>()
    for (const w of weapons) {
      if (!w?.id || seen.has(w.id) || !isVisiblePlayerWeaponId(w.id)) continue
      seen.add(w.id)
      next.push({ id: w.id, level: w.level ?? 1 })
    }
    this.mountedWeapons = next
  }

  getActiveWeapons(): ReadonlyArray<PlayerMountedWeapon> {
    return this.mountedWeapons
  }

  /**
   * Trigger a visible swing, thrust, recoil, or cast animation for a weapon ID.
   */
  triggerWeaponAction(weaponId: string, aimAngle?: number): void {
    if (!isVisiblePlayerWeaponId(weaponId)) return
    const behavior = getWeaponVisualBehavior(weaponId)
    const prev = this.weaponActionStates.get(weaponId)
    const nextParity = prev ? -prev.swingParity : 1
    this.weaponActionStates.set(weaponId, {
      timer: behavior.duration,
      duration: behavior.duration,
      aimAngle: aimAngle ?? this.facingAngle,
      swingParity: nextParity
    })
  }

  getWeaponActionState(weaponId: string): WeaponActionState | undefined {
    return this.weaponActionStates.get(weaponId)
  }

  private getTargetRelicWorldPosition(): Vector2 {
    const c = this.getCenter()
    const r = Math.max(12, this.width / 2)
    // Hover cleanly beside the operative's left flank/shoulder with subtle trailing offset
    const offsetX = -(r + 20) - Math.cos(this.facingAngle) * 6
    const offsetY = -14 - Math.sin(this.facingAngle) * 6
    return {
      x: c.x + offsetX,
      y: c.y + offsetY
    }
  }

  /**
   * Equip or clear the visible Tactical Relic that floats beside the player.
   */
  setEquippedRelic(relic: PlayerEquippedRelic | null): void {
    this.equippedRelic = relic ? { ...relic } : null
    if (relic) {
      if (!this.relicWorldPos) {
        this.relicWorldPos = this.getTargetRelicWorldPosition()
      }
    } else {
      this.relicWorldPos = null
      this.relicPulseTimer = 0
    }
  }

  getEquippedRelic(): PlayerEquippedRelic | null {
    return this.equippedRelic
  }

  getRelicWorldPosition(): Vector2 | null {
    if (!this.equippedRelic) return null
    return this.relicWorldPos ? { ...this.relicWorldPos } : this.getTargetRelicWorldPosition()
  }

  /**
   * Trigger a visual pulse burst on the floating relic when its cooldown activates.
   */
  triggerRelicPulse(duration = 0.55): void {
    if (!this.equippedRelic) return
    this.relicPulseDuration = Math.max(0.15, duration)
    this.relicPulseTimer = this.relicPulseDuration
  }

  /**
   * Update player state
   */
  update(movement: Vector2, deltaTime: number): void {
    if (!this.isAlive) return

    this.animTime += deltaTime
    const moveMag = Math.hypot(movement.x, movement.y)
    this.isMoving = moveMag > 0.05

    if (this.isMoving) {
      this.facingAngle = Math.atan2(movement.y, movement.x)
    } else if (this.targetPosition) {
      const c = this.getCenter()
      this.facingAngle = Math.atan2(this.targetPosition.y - c.y, this.targetPosition.x - c.x)
    }
    
    // Apply movement
    this.velocity = Vector2.multiply(movement, this.speed)
    this.x = Math.max(0, Math.min(GAME_ARENA_SIZE - this.width, this.x + this.velocity.x * deltaTime))
    this.y = Math.max(0, Math.min(GAME_ARENA_SIZE - this.height, this.y + this.velocity.y * deltaTime))
    
    // Update cooldowns
    if (this.attackCooldown > 0) {
      this.attackCooldown -= deltaTime
    }

    // Advance live weapon swing/recoil timers
    for (const [id, state] of this.weaponActionStates.entries()) {
      if (state.timer > 0) {
        const remaining = Math.max(0, state.timer - deltaTime)
        this.weaponActionStates.set(id, { ...state, timer: remaining })
      }
    }

    // Smoothly float equipped Tactical Relic beside the player
    if (this.equippedRelic) {
      const targetPos = this.getTargetRelicWorldPosition()
      if (!this.relicWorldPos) {
        this.relicWorldPos = targetPos
      } else {
        const followBlend = 1 - Math.exp(-9 * Math.max(0, deltaTime))
        this.relicWorldPos.x += (targetPos.x - this.relicWorldPos.x) * followBlend
        this.relicWorldPos.y += (targetPos.y - this.relicWorldPos.y) * followBlend
      }
      if (this.relicPulseTimer > 0) {
        this.relicPulseTimer = Math.max(0, this.relicPulseTimer - deltaTime)
      }
    }
    
    // Update invulnerability
    if (this.isInvulnerable) {
      this.invulnerabilityTimer -= deltaTime
      if (this.invulnerabilityTimer <= 0) {
        this.isInvulnerable = false
      }
    }
  }

  /**
   * Set player position
   */
  setPosition(x: number, y: number): void {
    this.x = x
    this.y = y
  }

  /**
   * Get player position
   */
  getPosition(): Vector2 {
    return { x: this.x, y: this.y }
  }

  /**
   * Get center position
   */
  getCenter(): Vector2 {
    return { x: this.x + this.width / 2, y: this.y + this.height / 2 }
  }

  /**
   * Get bounds
   */
  getBounds(): { left: number, right: number, top: number, bottom: number } {
    return {
      left: this.x,
      right: this.x + this.width,
      top: this.y,
      bottom: this.y + this.height
    }
  }

  /**
   * Check collision with another entity
   */
  checkCollision(x: number, y: number, width: number, height: number): boolean {
    const bounds = this.getBounds()
    return (
      bounds.left < x + width &&
      bounds.right > x &&
      bounds.top < y + height &&
      bounds.bottom > y
    )
  }

  /**
   * Take damage
   */
  takeDamage(amount: number): boolean {
    if (!this.isAlive || this.isInvulnerable) return false
    
    this.health -= amount
    if (this.health < 0) this.health = 0
    
    // Make invulnerable briefly
    this.isInvulnerable = true
    this.invulnerabilityTimer = this.invulnerabilityDuration
    
    // Check if dead
    if (this.health <= 0) {
      this.isAlive = false
      return true
    }
    
    return false
  }

  /**
   * Heal
   */
  heal(amount: number): void {
    if (!this.isAlive) return
    
    this.health += Math.max(0, amount) * Math.max(0, this.healingMultiplier)
    if (this.health > this.maxHealth) this.health = this.maxHealth
  }

  /**
   * Resurrect
   */
  resurrect(): void {
    this.isAlive = true
    this.health = this.maxHealth
    this.isInvulnerable = false
    this.invulnerabilityTimer = 0
  }

  /**
   * Attack
   */
  attack(): boolean {
    if (!this.isAlive) return false
    if (this.attackCooldown > 0) return false
    
    this.attackCooldown = this.attackCooldownMax
    return true
  }

  /**
   * Set target position for auto-targeting
   */
  setTarget(x: number, y: number): void {
    this.targetPosition = { x, y }
  }

  /**
   * Clear target
   */
  clearTarget(): void {
    this.targetPosition = null
  }

  /**
   * Get target position
   */
  getTarget(): Vector2 | null {
    return this.targetPosition
  }

  /**
   * Draw hero-specific operative sprite and all visible active/mounted weapons on canvas
   */
  draw(ctx: CanvasRenderingContext2D, camera: Camera): void {
    const { x: screenX, y: screenY } = camera.worldToScreen(this.x, this.y)
    const cx = screenX + this.width / 2
    const cy = screenY + this.height / 2
    const r = Math.max(12, this.width / 2)
    const heroId = this.hero?.id || 'hero_01'

    const palette: Record<string, { primary: string; secondary: string; accent: string; visor: string }> = {
      hero_01: { primary: '#1E3A8A', secondary: '#3B82F6', accent: '#00F0FF', visor: '#67E8F9' },
      hero_02: { primary: '#065F46', secondary: '#10B981', accent: '#34D399', visor: '#FFD700' },
      hero_03: { primary: '#78350F', secondary: '#D97706', accent: '#FBBF24', visor: '#00F0FF' },
      hero_04: { primary: '#4C1D95', secondary: '#8B5CF6', accent: '#C084FC', visor: '#00F0FF' },
      hero_05: { primary: '#92400E', secondary: '#F59E0B', accent: '#FDE68A', visor: '#FFFFFF' },
      hero_06: { primary: '#7F1D1D', secondary: '#EF4444', accent: '#FB923C', visor: '#FEF08A' },
      hero_07: { primary: '#312E81', secondary: '#7C3AED', accent: '#38BDF8', visor: '#FDE047' },
      hero_08: { primary: '#4C0519', secondary: '#E11D48', accent: '#FDA4AF', visor: '#FDE047' },
      hero_09: { primary: '#0C4A6E', secondary: '#0284C7', accent: '#7DD3FC', visor: '#E0F2FE' },
      hero_10: { primary: '#7C2D12', secondary: '#EA580C', accent: '#FDBA74', visor: '#FEF9C3' },
      hero_11: { primary: '#2E1065', secondary: '#7C3AED', accent: '#C084FC', visor: '#E9D5FF' },
      hero_12: { primary: '#7C2D12', secondary: '#EA580C', accent: '#FDBA74', visor: '#FEF08A' },
      hero_13: { primary: '#0C4A6E', secondary: '#0284C7', accent: '#38BDF8', visor: '#FDE047' },
    }
    const colors = palette[heroId] || palette.hero_01

    ctx.save()

    // Ground drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)'
    ctx.beginPath()
    ctx.ellipse(cx, cy + r * 0.78, r * 0.85, r * 0.35, 0, 0, Math.PI * 2)
    ctx.fill()

    ctx.translate(cx, cy)
    ctx.rotate(this.facingAngle)

    // Thruster flame wake when moving
    if (this.isMoving) {
      const flameLen = 7 + Math.sin(this.animTime * 28) * 3
      ctx.fillStyle = colors.accent
      ctx.globalAlpha = 0.75
      ctx.beginPath()
      ctx.moveTo(-r * 0.7, -5)
      ctx.lineTo(-r * 0.7 - flameLen, 0)
      ctx.lineTo(-r * 0.7, 5)
      ctx.closePath()
      ctx.fill()
      ctx.globalAlpha = 1
    }

    // Back gear / silhouette accents per hero archetype
    if (heroId === 'hero_04' || heroId === 'hero_07' || heroId === 'hero_08') {
      ctx.fillStyle =
        heroId === 'hero_07' ? '#A855F7' : heroId === 'hero_08' ? '#FB7185' : colors.accent
      ctx.beginPath()
      ctx.moveTo(-4, -r * 0.4)
      ctx.lineTo(-r * 1.15, -r * 0.88)
      ctx.lineTo(-r * 0.65, -2)
      ctx.closePath()
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(-4, r * 0.4)
      ctx.lineTo(-r * 1.15, r * 0.88)
      ctx.lineTo(-r * 0.65, 2)
      ctx.closePath()
      ctx.fill()
    } else if (heroId === 'hero_03' || heroId === 'hero_06' || heroId === 'hero_10') {
      ctx.fillStyle =
        heroId === 'hero_10' ? '#F97316' : heroId === 'hero_06' ? '#EA580C' : '#334155'
      ctx.strokeStyle = colors.accent
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.roundRect(-r * 0.95, -9, 7, 7, 2)
      ctx.roundRect(-r * 0.95, 2, 7, 7, 2)
      ctx.fill()
      ctx.stroke()
    } else if (heroId === 'hero_11') {
      // Arcane mana conduits flanking the caster
      ctx.fillStyle = '#7C3AED'
      ctx.strokeStyle = colors.accent
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.roundRect(-r * 0.95, -9, 7, 7, 2)
      ctx.roundRect(-r * 0.95, 2, 7, 7, 2)
      ctx.fill()
      ctx.stroke()
    } else if (heroId === 'hero_12') {
      // Horned pack-caller pauldrons / feral crest
      ctx.fillStyle = '#9A3412'
      ctx.strokeStyle = '#FDBA74'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(-4, -r * 0.55)
      ctx.lineTo(-r * 1.15, -r * 0.95)
      ctx.lineTo(-r * 0.45, -r * 1.08)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(-4, r * 0.55)
      ctx.lineTo(-r * 1.15, r * 0.95)
      ctx.lineTo(-r * 0.45, r * 1.08)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
    } else if (heroId === 'hero_13') {
      // Swept tactical comms fins & rangefinder pods
      ctx.fillStyle = '#0369A1'
      ctx.strokeStyle = '#38BDF8'
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.moveTo(-2, -r * 0.55)
      ctx.lineTo(-r * 1.05, -r * 0.8)
      ctx.lineTo(-r * 0.72, -3)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(-2, r * 0.55)
      ctx.lineTo(-r * 1.05, r * 0.8)
      ctx.lineTo(-r * 0.72, 3)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
    } else if (heroId === 'hero_09') {
      // Crystalline frost stabilizer fins
      ctx.fillStyle = '#38BDF8'
      ctx.strokeStyle = '#E0F2FE'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(-r * 0.55, -r * 0.95)
      ctx.lineTo(-r * 1.08, -r * 0.55)
      ctx.lineTo(-r * 0.65, -4)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(-r * 0.55, r * 0.95)
      ctx.lineTo(-r * 1.08, r * 0.55)
      ctx.lineTo(-r * 0.65, 4)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
    }

    // Armored shoulder pauldrons / torso plate
    ctx.fillStyle = colors.primary
    ctx.strokeStyle = colors.accent
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.roundRect(-r * 0.68, -r * 0.82, r * 1.15, r * 1.64, 8)
    ctx.fill()
    ctx.stroke()

    // Central chest chassis
    ctx.fillStyle = colors.secondary
    ctx.beginPath()
    ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2)
    ctx.fill()

    // Paladin & Cryo Sentinel keep protective front crest
    if (heroId === 'hero_05') {
      ctx.strokeStyle = '#FDE047'
      ctx.lineWidth = 5
      ctx.beginPath()
      ctx.arc(3, 0, r * 0.95, -Math.PI * 0.42, Math.PI * 0.42)
      ctx.stroke()
    } else if (heroId === 'hero_09') {
      ctx.strokeStyle = '#7DD3FC'
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.arc(2, 0, r * 0.92, -Math.PI * 0.36, Math.PI * 0.36)
      ctx.stroke()
    } else if (heroId === 'hero_07' && this.mountedWeapons.length === 0) {
      // Fallback twin plasma daggers if no mounted weapons set
      ctx.strokeStyle = '#38BDF8'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(4, -r * 0.52)
      ctx.lineTo(r * 1.25, -r * 0.22)
      ctx.moveTo(4, r * 0.52)
      ctx.lineTo(r * 1.25, r * 0.22)
      ctx.stroke()
    }

    // Tactical helmet dome & glowing visor slit
    ctx.fillStyle = '#0F172A'
    ctx.beginPath()
    ctx.arc(2, 0, r * 0.42, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = colors.visor
    ctx.beginPath()
    ctx.arc(4, 0, r * 0.34, -Math.PI * 0.38, Math.PI * 0.38)
    ctx.lineTo(4, 0)
    ctx.closePath()
    ctx.fill()

    ctx.restore()

    // Draw only visible equipped/handheld weapons around/held by the operative
    const weaponsToDraw =
      this.mountedWeapons.length > 0
        ? this.mountedWeapons
        : this.hero?.starting_upgrade_id && isVisiblePlayerWeaponId(this.hero.starting_upgrade_id)
          ? [{ id: this.hero.starting_upgrade_id, level: 1 }]
          : []

    if (weaponsToDraw.length > 0) {
      const targetAim = this.targetPosition
        ? Math.atan2(
            this.targetPosition.y - (this.y + this.height / 2),
            this.targetPosition.x - (this.x + this.width / 2)
          )
        : this.facingAngle

      // Render secondary unlocked weapons at clean flanking shoulder hardpoints first
      const secondaryWeapons = weaponsToDraw.slice(1)
      secondaryWeapons.forEach((mw, idx) => {
        const action = this.weaponActionStates.get(mw.id)
        const progress =
          action && action.timer > 0 && action.duration > 0
            ? 1 - action.timer / action.duration
            : 0
        const side = idx % 2 === 0 ? -1 : 1
        const ringRank = Math.floor(idx / 2)
        const mountAngle = this.facingAngle + side * (1.28 + ringRank * 0.46)
        const bob = Math.sin(this.animTime * 4 + idx * 1.3) * 2.2
        const mountDist = r + 10 + ringRank * 9
        const mx = cx + Math.cos(mountAngle) * mountDist
        const my = cy + Math.sin(mountAngle) * mountDist + bob
        const weaponAim = progress > 0 && action ? action.aimAngle : targetAim

        ctx.save()
        ctx.translate(mx, my)
        drawWorldWeaponSprite(ctx, {
          weaponId: mw.id,
          aimAngle: weaponAim,
          actionProgress: progress,
          swingParity: action?.swingParity ?? side,
          animTime: this.animTime + idx * 0.7,
          isLv5: mw.level >= 5,
          scale: 0.76
        })
        ctx.restore()
      })

      // Render primary weapon directly in-hand at full scale
      const primary = weaponsToDraw[0]
      const primaryAction = this.weaponActionStates.get(primary.id)
      const primaryProgress =
        primaryAction && primaryAction.timer > 0 && primaryAction.duration > 0
          ? 1 - primaryAction.timer / primaryAction.duration
          : 0
      const primaryAim =
        primaryProgress > 0 && primaryAction ? primaryAction.aimAngle : targetAim

      ctx.save()
      ctx.translate(cx, cy)
      drawWorldWeaponSprite(ctx, {
        weaponId: primary.id,
        aimAngle: primaryAim,
        actionProgress: primaryProgress,
        swingParity: primaryAction?.swingParity ?? 1,
        animTime: this.animTime,
        isLv5: primary.level >= 5,
        scale: 1
      })
      // Dual Kinetic Pistols also renders the mirror off-hand pistol!
      if (primary.id === 'upg_13') {
        drawWorldWeaponSprite(ctx, {
          weaponId: primary.id,
          aimAngle: primaryAim,
          actionProgress: primaryProgress,
          swingParity: -(primaryAction?.swingParity ?? 1),
          animTime: this.animTime + 0.5,
          isLv5: primary.level >= 5,
          scale: 0.92
        })
      }
      ctx.restore()
    }

    // Draw equipped Tactical Relic floating beside the player
    if (this.equippedRelic) {
      const worldRelicPos = this.relicWorldPos || this.getTargetRelicWorldPosition()
      const screenRelic = camera.worldToScreen(worldRelicPos.x, worldRelicPos.y)
      const pulseProgress =
        this.relicPulseTimer > 0 && this.relicPulseDuration > 0
          ? 1 - this.relicPulseTimer / this.relicPulseDuration
          : 0

      ctx.save()
      ctx.translate(screenRelic.x, screenRelic.y)
      drawWorldRelicSprite(ctx, {
        relicId: this.equippedRelic.id,
        animTime: this.animTime,
        accentColor: this.equippedRelic.accentColor,
        rarity: this.equippedRelic.rarity,
        stars: this.equippedRelic.stars,
        pulseProgress
      })
      ctx.restore()
    }

    // Invulnerability phase-shield shimmer ring
    if (this.isInvulnerable) {
      ctx.save()
      ctx.globalAlpha = 0.45 + 0.35 * Math.sin(this.animTime * 18)
      ctx.strokeStyle = '#00F0FF'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.arc(cx, cy, r + 6, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
    }

    // Crisp HP bar with dark frame above operative
    const barW = Math.max(36, this.width)
    const barX = cx - barW / 2
    const barY = screenY - 12
    const healthPercent = Math.max(0, Math.min(1, this.health / this.maxHealth))
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)'
    ctx.fillRect(barX - 1, barY - 1, barW + 2, 6)
    ctx.fillStyle = healthPercent > 0.35 ? '#10B981' : '#FF0055'
    ctx.fillRect(barX, barY, barW * healthPercent, 4)
  }

  /**
   * Get player stats
   */
  getStats(): {
    health: number,
    maxHealth: number,
    healthPercent: number,
    speed: number,
    isAlive: boolean
  } {
    return {
      health: this.health,
      maxHealth: this.maxHealth,
      healthPercent: this.health / this.maxHealth,
      speed: this.speed,
      isAlive: this.isAlive
    }
  }
}

export default Player
