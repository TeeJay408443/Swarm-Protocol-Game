import type { Camera } from '../engine/Camera'
import type { Enemy } from './Enemy'
import type { ExoMechState } from './ExoMech'
import { EXO_MECH_SPECS } from '../../config/exoMechs'

type ExoEnemy = Enemy & { exoMech?: ExoMechState }

function polygon(
  ctx: CanvasRenderingContext2D,
  points: Array<[number, number]>,
  fill: string,
  stroke: string,
  lineWidth = 2,
): void {
  ctx.beginPath()
  points.forEach(([x, y], index) => index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y))
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
  ctx.strokeStyle = stroke
  ctx.lineWidth = lineWidth
  ctx.stroke()
}

function drawAres(ctx: CanvasRenderingContext2D, size: number, time: number, berserk: boolean): void {
  const r = size * 0.5
  const pulse = 0.5 + Math.sin(time * 7) * 0.12
  ctx.save()
  ctx.rotate(Math.sin(time * 0.7) * 0.025)

  // Broad shoulder pylons and four distinct cannon housings.
  for (let side = -1; side <= 1; side += 2) {
    for (let row = 0; row < 2; row++) {
      const x = side * r * 0.74
      const y = (row === 0 ? -1 : 1) * r * 0.43
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(side * -0.08)
      polygon(ctx, [[-r * 0.17, -r * 0.31], [r * 0.15, -r * 0.27], [r * 0.2, r * 0.23], [0, r * 0.32], [-r * 0.2, r * 0.18]], '#34202b', '#ff83b4', 2)
      ctx.fillStyle = '#120f19'
      ctx.fillRect(-r * 0.075, -r * 0.36, r * 0.15, r * 0.25)
      ctx.fillStyle = '#ffc6db'
      ctx.fillRect(-r * 0.034, -r * 0.34, r * 0.068, r * 0.17)
      ctx.restore()
    }
  }

  // Heavy armored central chassis.
  polygon(ctx, [[-r * 0.66, -r * 0.53], [-r * 0.4, -r * 0.9], [r * 0.4, -r * 0.9], [r * 0.66, -r * 0.53], [r * 0.57, r * 0.53], [r * 0.31, r * 0.86], [-r * 0.31, r * 0.86], [-r * 0.57, r * 0.53]], '#211b27', '#f472b6', 3)
  polygon(ctx, [[-r * 0.37, -r * 0.46], [0, -r * 0.69], [r * 0.37, -r * 0.46], [r * 0.3, r * 0.36], [0, r * 0.59], [-r * 0.3, r * 0.36]], '#44303d', '#ffb5d1', 1.8)
  ctx.fillStyle = berserk ? '#ff4f98' : `rgba(244,114,182,${0.7 + pulse})`
  ctx.beginPath()
  ctx.moveTo(0, -r * 0.37)
  ctx.lineTo(r * 0.2, 0)
  ctx.lineTo(0, r * 0.36)
  ctx.lineTo(-r * 0.2, 0)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = '#ffe0ec'
  ctx.lineWidth = 1.4
  ctx.stroke()
  // Rivets, vents, and unmistakable forward-facing command eye.
  ctx.fillStyle = '#f9a8d4'
  for (const x of [-0.47, 0.47]) for (const y of [-0.42, 0.42]) {
    ctx.beginPath()
    ctx.arc(r * x, r * y, Math.max(1.4, r * 0.035), 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = '#100e16'
  ctx.fillRect(-r * 0.18, -r * 0.79, r * 0.36, r * 0.14)
  ctx.fillStyle = '#fff0f6'
  ctx.fillRect(-r * 0.12, -r * 0.765, r * 0.24, r * 0.055)
  ctx.restore()
}

function drawInterceptor(ctx: CanvasRenderingContext2D, size: number, time: number, color: string, green: boolean): void {
  const r = size * 0.5
  const bob = Math.sin(time * 9 + (green ? 1.8 : 0)) * r * 0.035
  ctx.save()
  ctx.translate(0, bob)
  // Swept delta wings and split tail fins frame a compact flying eye.
  polygon(ctx, [[0, -r * 1.02], [r * 0.26, -r * 0.15], [r * 0.97, r * 0.5], [r * 0.73, r * 0.66], [r * 0.17, r * 0.36], [0, r * 0.72], [-r * 0.17, r * 0.36], [-r * 0.73, r * 0.66], [-r * 0.97, r * 0.5], [-r * 0.26, -r * 0.15]], '#17252a', color, 2)
  ctx.strokeStyle = green ? '#bbf7d0' : '#ffcf9f'
  ctx.lineWidth = Math.max(1, r * 0.045)
  ctx.beginPath()
  ctx.moveTo(-r * 0.62, r * 0.48)
  ctx.lineTo(-r * 0.14, r * 0.2)
  ctx.lineTo(0, -r * 0.68)
  ctx.lineTo(r * 0.14, r * 0.2)
  ctx.lineTo(r * 0.62, r * 0.48)
  ctx.stroke()
  // Optical orb set into a narrow armored brow.
  ctx.fillStyle = '#081116'
  ctx.beginPath()
  ctx.ellipse(0, -r * 0.08, r * 0.35, r * 0.43, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = color
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.ellipse(0, -r * 0.1, r * 0.12, r * 0.22, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = green ? '#dcfce7' : '#fff7ed'
  ctx.beginPath()
  ctx.arc(-r * 0.035, -r * 0.15, Math.max(1.2, r * 0.045), 0, Math.PI * 2)
  ctx.fill()
  // Twin ion exhausts.
  const flame = r * (0.18 + (0.5 + Math.sin(time * 16)) * 0.09)
  for (const x of [-r * 0.22, r * 0.22]) {
    polygon(ctx, [[x - r * 0.07, r * 0.56], [x + r * 0.07, r * 0.56], [x, r * 0.56 + flame]], green ? '#86efac' : '#fdba74', color, 1)
  }
  ctx.restore()
}

function drawThanatos(ctx: CanvasRenderingContext2D, camera: Camera, enemy: Enemy, state: ExoMechState, color: string): void {
  const segments = state.segments
  // Draw tail-to-head, so each successive armored plate overlaps naturally.
  for (let i = segments.length - 1; i >= 0; i--) {
    const segment = segments[i]
    const p = camera.worldToScreen(segment.x, segment.y)
    const taper = 1 - (i / Math.max(1, segments.length)) * 0.46
    const r = Math.max(7, enemy.width * camera.zoom * 0.27 * taper)
    const open = state.ventOpen
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(segment.angle)
    polygon(ctx, [[r * 1.05, 0], [r * 0.44, -r * 0.84], [-r * 0.62, -r * 0.77], [-r, 0], [-r * 0.62, r * 0.77], [r * 0.44, r * 0.84]], i % 2 ? '#12353c' : '#172a32', color, Math.max(1.5, r * 0.085))
    // Overlapping transverse armor seams establish a true segmented silhouette.
    ctx.strokeStyle = '#8be8ee'
    ctx.globalAlpha = 0.5
    ctx.lineWidth = Math.max(1, r * 0.045)
    ctx.beginPath()
    ctx.moveTo(-r * 0.48, -r * 0.57)
    ctx.lineTo(-r * 0.48, r * 0.57)
    ctx.stroke()
    ctx.globalAlpha = 1
    ctx.fillStyle = open ? '#a5f3fc' : '#167584'
    ctx.beginPath()
    ctx.ellipse(r * 0.04, 0, r * (open ? 0.4 : 0.22), r * (open ? 0.17 : 0.11), 0, 0, Math.PI * 2)
    ctx.fill()
    if (open) {
      ctx.fillStyle = '#04252c'
      ctx.fillRect(-r * 0.28, -r * 0.12, r * 0.64, r * 0.24)
      ctx.fillStyle = '#c7fbff'
      ctx.fillRect(-r * 0.17, -r * 0.055, r * 0.42, r * 0.11)
    }
    ctx.restore()
  }
  const head = camera.worldToScreen(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2)
  const r = Math.max(12, enemy.width * camera.zoom * 0.4)
  ctx.save()
  ctx.translate(head.x, head.y)
  ctx.rotate(segments[0]?.angle ?? 0)
  polygon(ctx, [[r, 0], [r * 0.2, -r * 0.9], [-r * 0.72, -r * 0.62], [-r * 0.84, 0], [-r * 0.72, r * 0.62], [r * 0.2, r * 0.9]], '#1a3038', color, 3)
  ctx.fillStyle = '#cffafe'
  ctx.beginPath()
  ctx.ellipse(r * 0.22, 0, r * 0.18, r * 0.31, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

export function drawExoMech(ctx: CanvasRenderingContext2D, camera: Camera, enemy: Enemy): void {
  const exo = enemy as ExoEnemy
  const state = exo.exoMech
  if (!state || state.withdrawn) return

  const spec = EXO_MECH_SPECS[state.role]
  const color = spec.color
  const center = camera.worldToScreen(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2)
  const scale = camera.zoom
  const size = Math.max(1, enemy.width * scale)
  const healthRatio = Math.max(0, Math.min(1, enemy.health / Math.max(1, enemy.maxHealth)))

  ctx.save()
  if (enemy.isSpawning) {
    const progress = Math.max(0, Math.min(1, enemy.spawnTime / Math.max(0.001, enemy.spawnDelay)))
    const radius = size * (0.65 + progress * 0.58)
    ctx.globalAlpha = 0.28 + progress * 0.72
    ctx.strokeStyle = color
    ctx.lineWidth = Math.max(2, 3 * scale)
    ctx.setLineDash([10 * scale, 7 * scale])
    ctx.beginPath()
    ctx.arc(center.x, center.y, radius, -Math.PI / 2 + state.time * 0.35, Math.PI * 1.5 + state.time * 0.35)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.globalAlpha = 0.12 + (1 - progress) * 0.2
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(center.x, center.y, size * 0.72, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = enemy.isSpawning ? 0.4 + 0.6 * Math.min(1, enemy.spawnTime / Math.max(0.001, enemy.spawnDelay)) : 1

  if (state.role === 'thanatos') {
    drawThanatos(ctx, camera, enemy, state, color)
  } else {
    ctx.save()
    ctx.translate(center.x, center.y)
    if (state.role === 'ares') drawAres(ctx, size, state.time, state.berserk)
    else drawInterceptor(ctx, size, state.time, color, state.role === 'apollo')
    ctx.restore()
  }

  // Existing enemy projectiles are projected independently and never modify simulation state.
  for (const projectile of enemy.projectiles) {
    const point = camera.worldToScreen(projectile.x, projectile.y)
    const angle = Math.atan2(projectile.direction.y, projectile.direction.x)
    ctx.save()
    ctx.translate(point.x, point.y)
    ctx.rotate(angle)
    ctx.fillStyle = projectile.color || color
    ctx.strokeStyle = '#fff4d6'
    ctx.lineWidth = Math.max(1, scale)
    ctx.beginPath()
    ctx.ellipse(0, 0, Math.max(3, projectile.width * scale * 0.65), Math.max(2.5, projectile.height * scale * 0.7), 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }

  // Compact, high-contrast boss readout stays outside the silhouette.
  const barWidth = Math.max(68, size * (state.role === 'ares' || state.role === 'thanatos' ? 1.35 : 1.55))
  const barY = center.y - (state.role === 'thanatos' ? size * 0.88 : size * 0.68) - 18 * scale
  ctx.globalAlpha = 1
  ctx.fillStyle = 'rgba(5, 10, 16, 0.88)'
  ctx.fillRect(center.x - barWidth / 2, barY, barWidth, 17 * scale)
  ctx.fillStyle = '#26313a'
  ctx.fillRect(center.x - barWidth / 2 + 2 * scale, barY + 2 * scale, (barWidth - 4 * scale), 5 * scale)
  ctx.fillStyle = state.berserk ? '#ff557c' : color
  ctx.fillRect(center.x - barWidth / 2 + 2 * scale, barY + 2 * scale, (barWidth - 4 * scale) * healthRatio, 5 * scale)
  ctx.font = `700 ${Math.max(9, 11 * scale)}px "Rajdhani", "Arial Narrow", sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'bottom'
  ctx.fillStyle = '#f4f7f8'
  ctx.fillText(`${spec.name.toUpperCase()}${state.berserk ? ' // BERSERK' : ''}`, center.x, barY - 2 * scale)
  ctx.textBaseline = 'top'
  ctx.font = `600 ${Math.max(8, 9 * scale)}px monospace`
  ctx.fillStyle = '#c5d2d8'
  ctx.fillText(`${Math.ceil(enemy.health).toLocaleString()} / ${Math.ceil(enemy.maxHealth).toLocaleString()}`, center.x, barY + 8 * scale)
  ctx.restore()
}
