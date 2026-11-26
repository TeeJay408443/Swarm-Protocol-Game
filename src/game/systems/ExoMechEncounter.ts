import {
  EXO_MECH_SPECS,
  EXO_PHASE_LABELS,
  getExoMechTemplate,
  type ExoMechGroup,
  type ExoMechRole
} from '../../config/exoMechs'
import { Enemy, type BossArenaBounds } from '../entities/Enemy'
import type { Player } from '../entities/Player'

const GROUPS: ExoMechGroup[] = ['ares', 'twins', 'thanatos']

/** Owns the coordinated roster; individual enemies own their attack/movement timers. */
export class ExoMechEncounter {
  readonly enemies: Enemy[]
  phase = 1
  private solo: ExoMechGroup = 'thanatos'
  private phase5PairActive = false
  private announcement: string | null = EXO_PHASE_LABELS[0]
  readonly bounds: BossArenaBounds

  constructor(
    player: Player,
    bounds: BossArenaBounds,
    hpMultiplier = 1,
    damageMultiplier = 1,
    difficultyId = 'normal'
  ) {
    this.bounds = { ...bounds }
    const positions = {
      ares: [0.5, 0.24], artemis: [0.2, 0.42],
      apollo: [0.8, 0.42], thanatos: [0.7, 0.88]
    } as const
    this.enemies = (Object.keys(EXO_MECH_SPECS) as ExoMechRole[]).map((role) => {
      const spec = EXO_MECH_SPECS[role]
      const enemy = new Enemy({
        enemyData: getExoMechTemplate(role), target: player, isBoss: true,
        x: bounds.left + bounds.width * positions[role][0] - spec.size / 2,
        y: bounds.top + bounds.height * positions[role][1] - spec.size / 2,
        arenaBounds: bounds
      })
      if (enemy.exoMech) enemy.exoMech.difficultyId = difficultyId
      enemy.maxHealth = Math.round(spec.hp * hpMultiplier)
      enemy.health = enemy.maxHealth
      enemy.damage = Math.max(1, Math.round(34 * damageMultiplier))
      return enemy
    })
    const twinMembers = this.enemies.filter((enemy) =>
      EXO_MECH_SPECS[enemy.exoMech!.role].group === 'twins'
    )
    if (twinMembers.length) {
      const pool = {
        health: twinMembers[0].health,
        maxHealth: twinMembers[0].maxHealth,
        members: twinMembers
      }
      for (const twin of twinMembers) twin.sharedHealthPool = pool
    }
    this.configurePhase()
  }

  get completed(): boolean { return this.phase === 8 }
  get label(): string { return EXO_PHASE_LABELS[this.phase - 1] }
  get announcementTitle(): string {
    if (this.phase === 1) return 'XM-05 // THANATOS'
    if (this.phase === 2) return 'XF-09 + XS-01 + XS-03 // ARES, ARTEMIS & APOLLO'
    if (this.phase === 3) return 'EXO MECHS // COORDINATED ASSAULT'
    if ([4, 6, 7].includes(this.phase)) {
      return `${this.solo.toUpperCase()} // LIMITERS RELEASED`
    }
    if (this.phase === 5) {
      return this.phase5PairActive ? 'SURVIVORS // CROSSFIRE' : `${this.solo.toUpperCase()} // SURVIVOR`
    }
    return 'EXO MECHS // SYSTEMS OFFLINE'
  }

  get announcementAccent(): string {
    if (this.phase === 1 || (this.phase >= 4 && this.solo === 'thanatos')) return EXO_MECH_SPECS.thanatos.color
    if (this.phase === 2 || (this.phase >= 4 && this.solo === 'ares')) return EXO_MECH_SPECS.ares.color
    if (this.phase === 3 || (this.phase >= 4 && this.solo === 'twins')) return EXO_MECH_SPECS.artemis.color
    return '#FFFFFF'
  }

  consumeAnnouncement(): string | null {
    const announcement = this.announcement
    this.announcement = null
    return announcement
  }

  private members(group: ExoMechGroup): Enemy[] {
    return this.enemies.filter((enemy) => EXO_MECH_SPECS[enemy.exoMech!.role].group === group)
  }

  private ratio(group: ExoMechGroup): number {
    const units = this.members(group)
    return units.reduce((total, enemy) => total + enemy.health, 0) /
      units.reduce((total, enemy) => total + enemy.maxHealth, 0)
  }

  private alive(group: ExoMechGroup): boolean {
    return this.members(group).some((enemy) => enemy.isAlive)
  }

  private weakest(groups: ExoMechGroup[]): ExoMechGroup {
    return groups.reduce((best, group) => this.ratio(group) < this.ratio(best) ? group : best)
  }

  private strongest(groups: ExoMechGroup[]): ExoMechGroup {
    return groups.reduce((best, group) => this.ratio(group) > this.ratio(best) ? group : best)
  }

  update(): void {
    if (this.completed) return
    const twinsPoweredUp = this.ratio('twins') <= 0.6
    for (const enemy of this.members('twins')) {
      const state = enemy.exoMech!
      if (twinsPoweredUp && !state.phaseTwo) {
        state.specialAttackTimer = state.role === 'artemis' ? 6.25 : 6.5
        state.specialAttackIndex = 0
      }
      state.phaseTwo = twinsPoweredUp
    }
    const living = GROUPS.filter((group) => this.alive(group))
    let next = this.phase
    if (living.length === 0) next = 8
    else if (this.phase === 1 && this.ratio('thanatos') <= 0.70001) next = 2
    else if (this.phase === 2 && living.some((group) =>
      (group === 'ares' || group === 'twins') && this.ratio(group) <= 0.70001
    )) next = 3
    else if (this.phase === 3 && living.some((group) => this.ratio(group) <= 0.40001)) {
      this.solo = this.weakest(living)
      next = 4
    } else if (this.phase === 4 && !this.alive(this.solo)) {
      const survivors = GROUPS.filter((group) => this.alive(group))
      this.solo = this.strongest(survivors)
      this.phase5PairActive = survivors.every((group) => this.ratio(group) <= 0.70001)
      next = 5
    } else if (this.phase === 5 && !this.phase5PairActive && this.ratio(this.solo) <= 0.70001) {
      this.phase5PairActive = true
      this.announcement = 'The second surviving mech joins the fight.'
      this.configurePhase()
    } else if (this.phase === 5 && this.phase5PairActive &&
      living.some((group) => this.ratio(group) <= 0.40001)) {
      this.solo = this.weakest(living)
      next = 6
    } else if (this.phase === 6 && !this.alive(this.solo)) {
      this.solo = living[0]
      next = 7
    }
    if (next !== this.phase) {
      this.phase = next
      this.announcement = this.label
      this.configurePhase()
    }
  }

  private configurePhase(): void {
    const intendedGroups: ExoMechGroup[] = this.phase === 1 ? ['thanatos']
      : this.phase === 2 ? ['ares', 'twins']
      : this.phase === 3 ? GROUPS
      : this.phase === 5
        ? this.phase5PairActive ? GROUPS : [this.solo]
        : [this.solo]
    const activeGroups = intendedGroups.filter((group) => this.alive(group))
    const activeGroupCount = activeGroups.length
    for (const enemy of this.enemies) {
      const s = enemy.exoMech!
      // Defeated units keep their final burst visible while surviving groups deploy.
      if (!enemy.isAlive) {
        s.withdrawn = true
        continue
      }
      const group = EXO_MECH_SPECS[s.role].group
      const active = enemy.isAlive && (
        this.phase === 1 ? group === 'thanatos' :
        this.phase === 2 ? group === 'ares' || group === 'twins' :
        this.phase === 3 ? true :
        this.phase === 5 ? (this.phase5PairActive || group === this.solo) :
        this.phase === 4 || this.phase === 6 || this.phase === 7 ? group === this.solo : false
      )
      const wasWithdrawn = s.withdrawn
      const wasLastMechAlive = s.lastMechAlive
      const wasBerserk = s.berserk
      s.withdrawn = !active
      s.berserk = [4, 6, 7].includes(this.phase) && active
      s.combined = activeGroupCount > 1
      s.otherMechActive = activeGroupCount > 1
      s.allThreeActive = activeGroupCount === 3
      s.lastMechAlive = this.phase === 7 && activeGroupCount === 1
      if (s.role === 'ares' && s.lastMechAlive && !wasLastMechAlive) {
        s.aresOverloadCooldown = 7
      }
      if (s.role === 'ares' && s.berserk && !wasBerserk) {
        s.aresOverloadCooldown = s.lastMechAlive ? 7 : 10
        s.aresOverloadRunning = false
      }
      s.twinsActive = activeGroups.includes('twins')
      s.healthGate = s.berserk ? 0
        : this.phase === 1 ? 0.7
        : this.phase === 2 ? 0.7
        : this.phase === 3 || (this.phase === 5 && this.phase5PairActive) ? 0.4
        : 0
      if (this.phase === 5 && !this.phase5PairActive && group === this.solo) {
        s.healthGate = 0.7
      }
      enemy.bossPhase = this.phase
      enemy.isEnraged = s.berserk
      enemy.telegraphs = []
      enemy.projectiles = []
      enemy.aoeProjectiles = []
      s.dash = null
      s.comboChargesRemaining = 0
      s.comboReturnTarget = null
      enemy.freezeTimer = 0
      if (!active) {
        s.entrance = null
        s.entranceRotorPending = false
        if (s.role === 'thanatos') {
          s.ventOpen = false
          s.gammaVulnerableUntil = 0
          s.thanatosSequence = null
          for (const segment of s.segments) {
            segment.open = false
            segment.openAt = 0
            segment.openUntil = 0
            segment.firingUntil = 0
          }
        }
        enemy.isSpawning = true // All targeting and damage entry points already honor spawn protection.
        enemy.spawnTime = 0
        enemy.spawnDelay = Number.POSITIVE_INFINITY
      } else if (wasWithdrawn) {
        s.enraged = false
        s.particles = []
        s.spawnSparkTimer = 0
        enemy.isSpawning = true
        enemy.spawnTime = 0
        if (s.role === 'ares') {
          const firstAppearance = this.phase === 2
          s.aresWeaponTimers = {
            laser: 7.5,
            tesla: firstAppearance ? 1.33 : 0.38,
            plasma: firstAppearance ? 4.33 : 0.4,
            gauss: 12.5
          }
          s.aresOverloadCooldown = this.phase === 7 ? 7 : 10
          s.aresOverloadRunning = false
          s.aresEnragePending = false
        }
        if (s.role === 'artemis' || s.role === 'apollo') {
          s.specialAttackTimer = s.phaseTwo ? 6.5 : (s.role === 'artemis' ? 6.25 : 6.5)
          s.specialAttackIndex = 0
        }
        if (this.phase === 2 && s.role === 'ares') {
          const middleY = this.bounds.top + this.bounds.height / 2
          s.entrance = {
            startY: this.bounds.top - enemy.height * 1.2,
            targetY: middleY - enemy.height / 2,
            duration: 1.8
          }
          s.entranceRotorPending = true
          enemy.x = this.bounds.left + this.bounds.width / 2 - enemy.width / 2
          enemy.y = s.entrance.startY
          enemy.spawnDelay = s.entrance.duration
          s.attackTimer = 0.35
        } else {
          s.entrance = null
          s.entranceRotorPending = false
          enemy.spawnDelay = this.phase === 1 ? 2.4 : 1.25
          s.attackTimer = 0.8 + this.enemies.indexOf(enemy) * 0.5
        }
      } else {
        s.attackTimer = Math.max(0.8, s.attackTimer)
      }
    }
  }
}
