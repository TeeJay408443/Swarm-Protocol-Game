import type { Camera } from '../engine/Camera'
import type { BossTelegraphAttack, Enemy } from './Enemy'
import { EXO_MECH_SPECS } from '../../config/exoMechs'

/** Render the exact line geometry used by combat, with cosmetic energy details. */
function drawBeam(
  ctx: CanvasRenderingContext2D, camera: Camera,
  x1: number, y1: number, x2: number, y2: number,
  width: number, color: string, firing: boolean, progress: number, clock: number
): void {
  const start = camera.worldToScreen(x1, y1)
  const end = camera.worldToScreen(x2, y2)
  const dx = end.x - start.x
  const dy = end.y - start.y
  const length = Math.max(1, Math.hypot(dx, dy))
  const nx = -dy / length
  const ny = dx / length
  ctx.save()
  ctx.lineCap = 'round'
  ctx.strokeStyle = color
  ctx.globalAlpha = firing ? 0.12 : 0.1 + progress * 0.06
  ctx.lineWidth = width * camera.zoom * (firing ? 2.2 : 1)
  ctx.beginPath()
  ctx.moveTo(start.x, start.y)
  ctx.lineTo(end.x, end.y)
  ctx.stroke()
  ctx.globalAlpha = firing ? 0.85 : 0.7
  ctx.lineWidth = firing ? width * camera.zoom : 1.6 * camera.zoom
  ctx.setLineDash(firing ? [] : [10 * camera.zoom, 7 * camera.zoom])
  ctx.beginPath()
  ctx.moveTo(start.x, start.y)
  ctx.lineTo(end.x, end.y)
  ctx.stroke()
  ctx.setLineDash([])
  if (firing) {
    ctx.strokeStyle = '#FFFFFF'
    ctx.lineWidth = Math.max(1, width * camera.zoom * 0.28)
    ctx.beginPath()
    ctx.moveTo(start.x, start.y)
    ctx.lineTo(end.x, end.y)
    ctx.stroke()
    // Moving energy packets remain inside the damaging beam width.
    for (let i = 0; i < 7; i++) {
      const t = (i / 7 + clock * 0.95) % 1
      const x = start.x + dx * t
      const y = start.y + dy * t
      const offset = Math.sin(clock * 20 + i * 2) * width * camera.zoom * 0.25
      ctx.lineWidth = 1.4 * camera.zoom
      ctx.beginPath()
      ctx.moveTo(x - nx * offset, y - ny * offset)
      ctx.lineTo(x + dx / length * 18 * camera.zoom + nx * offset, y + dy / length * 18 * camera.zoom + ny * offset)
      ctx.stroke()
    }
  } else {
    // Arrowheads reinforce the launch direction without obscuring the arena.
    ctx.globalAlpha = 0.45 + progress * 0.45
    for (const ratio of [0.1, 0.3, 0.5]) {
      const x = start.x + dx * ratio
      const y = start.y + dy * ratio
      const step = 6 * camera.zoom
      ctx.beginPath()
      ctx.moveTo(x - dx / length * step + nx * step, y - dy / length * step + ny * step)
      ctx.lineTo(x, y)
      ctx.lineTo(x - dx / length * step - nx * step, y - dy / length * step - ny * step)
      ctx.stroke()
    }
  }
  ctx.fillStyle = firing ? '#FFFFFF' : color
  ctx.globalAlpha = 0.85
  ctx.beginPath()
  ctx.arc(start.x, start.y, Math.max(2, (firing ? width * 0.7 : 3 + progress * 3) * camera.zoom), 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function drawStrike(ctx: CanvasRenderingContext2D, camera: Camera, blast: NonNullable<BossTelegraphAttack['trackingBlasts']>[number], color: string): void {
  const p = camera.worldToScreen(blast.x, blast.y)
  const r = blast.radius * camera.zoom
  const charge = Math.min(1, blast.elapsed / Math.max(0.01, blast.windup))
  const firedAge = blast.elapsed - blast.windup
  if (firedAge >= blast.active) return
  ctx.save()
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.globalAlpha = blast.hasDetonated ? 0.38 * (1 - Math.max(0, firedAge) / blast.active) : 0.08
  ctx.beginPath()
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 0.85
  ctx.lineWidth = (blast.hasDetonated ? 4 : 1.5) * camera.zoom
  ctx.setLineDash(blast.hasDetonated ? [] : [8, 6])
  ctx.beginPath()
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.beginPath()
  ctx.arc(p.x, p.y, Math.max(2, r * (blast.hasDetonated ? 0.6 : 1 - charge * 0.9)), 0, Math.PI * 2)
  ctx.stroke()
  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI / 2
    ctx.beginPath()
    ctx.moveTo(p.x + Math.cos(angle) * r * 0.7, p.y + Math.sin(angle) * r * 0.7)
    ctx.lineTo(p.x + Math.cos(angle) * r * 1.12, p.y + Math.sin(angle) * r * 1.12)
    ctx.stroke()
  }
  if (blast.hasDetonated) {
    ctx.fillStyle = '#FFFFFF'
    ctx.globalAlpha = Math.max(0, 1 - firedAge / blast.active)
    ctx.beginPath()
    ctx.arc(p.x, p.y, r * 0.28, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function drawImpact(ctx: CanvasRenderingContext2D, camera: Camera, t: BossTelegraphAttack, color: string): void {
  const progress = Math.min(1, t.chargeTimer / Math.max(0.01, t.chargeDuration))
  const firing = t.hasTriggered
  for (const target of t.subTargets ?? [{ x: t.x, y: t.y, radius: t.radius }]) {
    const point = camera.worldToScreen(target.x, target.y)
    const r = Math.max(1, target.radius * camera.zoom)
    ctx.save()
    ctx.strokeStyle = firing ? '#FFF7ED' : color
    ctx.fillStyle = color
    ctx.globalAlpha = firing ? Math.max(0.1, 0.55 - t.activeTimer * 1.8) : 0.1 + progress * 0.1
    ctx.beginPath()
    ctx.arc(point.x, point.y, firing ? r * (1 + t.activeTimer * 0.4) : r, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = firing ? Math.max(0.12, 1 - t.activeTimer * 2.8) : 0.58 + progress * 0.35
    ctx.lineWidth = firing ? Math.max(2, 7 * camera.zoom) : Math.max(1.2, 2 * camera.zoom)
    ctx.setLineDash(firing ? [] : [9 * camera.zoom, 7 * camera.zoom])
    ctx.beginPath()
    ctx.arc(point.x, point.y, r * (firing ? 0.6 : 0.78 + progress * 0.22), 0, Math.PI * 2)
    ctx.stroke()
    ctx.setLineDash([])
    if (!firing) {
      for (let i = 0; i < 4; i++) {
        const angle = i * Math.PI / 2
        ctx.beginPath()
        ctx.moveTo(point.x + Math.cos(angle) * r * 0.66, point.y + Math.sin(angle) * r * 0.66)
        ctx.lineTo(point.x + Math.cos(angle) * r * 1.1, point.y + Math.sin(angle) * r * 1.1)
        ctx.stroke()
      }
      ctx.fillStyle = '#FFFFFF'
      ctx.beginPath()
      ctx.arc(point.x, point.y, Math.max(2, 4 * camera.zoom), 0, Math.PI * 2)
      ctx.fill()
    } else {
      ctx.fillStyle = '#FFFFFF'
      ctx.beginPath()
      ctx.arc(point.x, point.y, Math.max(1, r * 0.16), 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }
}

export function drawExoMechTelegraphs(ctx: CanvasRenderingContext2D, camera: Camera, enemy: Enemy): void {
  const s = enemy.exoMech
  if (!s || s.withdrawn || !enemy.isAlive) return
  const color = EXO_MECH_SPECS[s.role].color
  for (const t of enemy.telegraphs) {
    const charge = Math.min(1, t.chargeTimer / Math.max(0.01, t.chargeDuration))
    if (t.kind === 'tracking_strikes') {
      for (const blast of t.trackingBlasts ?? []) drawStrike(ctx, camera, blast, color)
    } else if (t.kind === 'bombardment_ring' || t.kind === 'void_meteor_salvo') {
      drawImpact(ctx, camera, t, t.accentPrimary ?? color)
    } else if (t.kind === 'rotating_cross_lasers') {
      const count = t.beamCount ?? 4
      for (let i = 0; i < count; i++) {
        const angle = (t.angle ?? 0) + i / count * Math.PI * 2
        for (const [start, end] of t.beamSegments ?? [[48, t.length ?? 1500]]) {
          drawBeam(
            ctx, camera,
            t.x + Math.cos(angle) * start, t.y + Math.sin(angle) * start,
            t.x + Math.cos(angle) * end, t.y + Math.sin(angle) * end,
            t.radius * 2, color, t.hasTriggered, charge, s.time
          )
        }
      }
    } else if (t.kind === 'bullet_hell') {
      const length = Math.min(440, Math.hypot(enemy.arenaBounds!.width, enemy.arenaBounds!.height) * 0.55)
      for (let i = t.pulseCount ?? 0; i < (t.projectileLanes?.length ?? 0); i++) {
        const lane = t.projectileLanes![i]
        drawBeam(
          ctx, camera, lane.x, lane.y,
          lane.x + lane.directionX * length, lane.y + lane.directionY * length,
          8, color, false, charge, s.time
        )
      }
    } else {
      for (const line of t.gridLines ?? []) {
        drawBeam(ctx, camera, line.x1, line.y1, line.x2, line.y2, line.width, line.color ?? color, t.hasTriggered, charge, s.time)
      }
    }
  }
}
