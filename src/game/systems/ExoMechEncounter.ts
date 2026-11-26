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
  private solo: ExoMechGroup = 'ares'
  private announcement: string | null = EXO_PHASE_LABELS[0]
  readonly bounds: BossArenaBounds

  constructor(player: Player, bounds: BossArenaBounds, hpMultiplier = 1, damageMultiplier = 1) {
    this.bounds = { ...bounds }
    const positions = {
      ares: [0.5, 0.24], artemis: [0.2, 0.42],
      apollo: [0.8, 0.42], thanatos: [0.7, 0.73]
    } as const
    this.enemies = (Object.keys(EXO_MECH_SPECS) as ExoMechRole[]).map((role) => {
      const spec = EXO_MECH_SPECS[role]
      const enemy = new Enemy({
        enemyData: getExoMechTemplate(role), target: player, isBoss: true,
        x: bounds.left + bounds.width * positions[role][0] - spec.size / 2,
        y: bounds.top + bounds.height * positions[role][1] - spec.size / 2,
        arenaBounds: bounds
      })
      enemy.maxHealth = Math.round(spec.hp * hpMultiplier)
      enemy.health = enemy.maxHealth
      enemy.damage = Math.max(1, Math.round(34 * damageMultiplier))
      return enemy
    })
    this.configurePhase()
  }

  get completed(): boolean { return this.phase === 8 }
  get label(): string { return EXO_PHASE_LABELS[this.phase - 1] }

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

  update(): void {
    if (this.completed) return
    const twinsPoweredUp = this.ratio('twins') <= 0.625
    for (const enemy of this.members('twins')) enemy.exoMech!.phaseTwo = twinsPoweredUp
    const living = GROUPS.filter((group) => this.alive(group))
    let next = this.phase
    if (living.length === 0) next = 8
    else if (this.phase === 1 && this.ratio('ares') <= 0.70001) next = 2
    else if (this.phase === 2 && ['twins', 'thanatos'].some((group) => this.ratio(group as ExoMechGroup) <= 0.70001)) next = 3
    else if (this.phase === 3 && living.some((group) => this.ratio(group) <= 0.40001)) {
      this.solo = this.weakest(living)
      next = 4
    } else if (this.phase === 4 && !this.alive(this.solo)) next = 5
    else if (this.phase === 5 && living.some((group) => this.ratio(group) <= 0.40001)) {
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
    for (const enemy of this.enemies) {
      const s = enemy.exoMech!
      // Defeated units keep their final burst visible while surviving groups deploy.
      if (!enemy.isAlive) {
        s.withdrawn = true
        continue
      }
      const group = EXO_MECH_SPECS[s.role].group
      const active = enemy.isAlive && (
        this.phase === 1 ? group === 'ares' :
        this.phase === 2 ? group !== 'ares' :
        this.phase === 3 || this.phase === 5 ? true :
        this.phase === 4 || this.phase === 6 || this.phase === 7 ? group === this.solo : false
      )
      const wasWithdrawn = s.withdrawn
      s.withdrawn = !active
      s.berserk = [4, 6, 7].includes(this.phase) && active
      s.combined = [2, 3, 5].includes(this.phase)
      s.healthGate = s.berserk ? 0 : this.phase <= 2 ? 0.7 : 0.4
      enemy.bossPhase = this.phase
      enemy.isEnraged = s.berserk
      enemy.telegraphs = []
      enemy.projectiles = []
      enemy.aoeProjectiles = []
      s.dash = null
      enemy.freezeTimer = 0
      if (!active) {
        enemy.isSpawning = true // All targeting and damage entry points already honor spawn protection.
        enemy.spawnTime = 0
        enemy.spawnDelay = Number.POSITIVE_INFINITY
      } else if (wasWithdrawn) {
        s.particles = []
        s.spawnSparkTimer = 0
        enemy.isSpawning = true
        enemy.spawnTime = 0
        enemy.spawnDelay = this.phase === 1 ? 2.4 : 1.25
        s.attackTimer = 0.8 + this.enemies.indexOf(enemy) * 0.5
      } else {
        s.attackTimer = Math.max(0.8, s.attackTimer)
      }
    }
  }
}
