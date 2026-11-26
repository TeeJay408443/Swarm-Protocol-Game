import type { Camera } from '../engine/Camera'
import type { Enemy } from './Enemy'
import type { ExoMechParticle, ExoMechState } from './ExoMech'
import { EXO_MECH_SPECS } from '../../config/exoMechs'

type ExoEnemy = Enemy & { exoMech?: ExoMechState }
type Point = [number, number]

const INK = '#111923'
const ARMOR = '#26333d'
const ARMOR_LIT = '#41515c'
const STEEL = '#77848b'
const WHITE_HOT = '#fff5db'

function finite(value: number, fallback = 0): number {
  return Number.isFinite(value) ? value : fallback
}

function polygon(
  ctx: CanvasRenderingContext2D,
  points: Point[],
  fill: string,
  stroke: string,
  lineWidth = 2,
): void {
  if (!points.length) return
  ctx.beginPath()
  points.forEach(([x, y], index) => index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y))
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
  ctx.strokeStyle = stroke
  ctx.lineWidth = lineWidth
  ctx.stroke()
}

function plate(ctx: CanvasRenderingContext2D, points: Point[], color: string, light: string, width: number): void {
  polygon(ctx, points, color, INK, width)
  ctx.strokeStyle = light
  ctx.lineWidth = Math.max(0.8, width * 0.42)
  ctx.beginPath()
  points.slice(0, Math.max(2, points.length - 1)).forEach(([x, y], index) => {
    if (index === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  })
  ctx.stroke()
}

function drawRivet(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string): void {
  ctx.fillStyle = INK
  ctx.beginPath()
  ctx.arc(x, y, Math.max(0.8, radius), 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x - radius * 0.15, y - radius * 0.15, Math.max(0.55, radius * 0.42), 0, Math.PI * 2)
  ctx.fill()
}

function drawAres(
  ctx: CanvasRenderingContext2D,
  size: number,
  time: number,
  berserk: boolean,
  color: string,
  enraged = false,
  overloadActive = false,
  laserCharging = false,
  targetOffset?: { x: number; y: number },
  laserAngle?: number
): void {
  const r = size * 0.5
  const pulse = 0.5 + Math.sin(time * 8) * 0.5
  ctx.save()
  ctx.rotate(Math.sin(time * 0.62) * 0.025)
  if (enraged) {
    ctx.save()
    ctx.globalAlpha = 0.38 + pulse * 0.2
    ctx.shadowColor = '#ff273f'
    ctx.shadowBlur = r * 0.72
    ctx.strokeStyle = '#ff3b4f'
    ctx.lineWidth = Math.max(2, r * 0.06)
    ctx.beginPath()
    ctx.arc(0, 0, r * (0.88 + pulse * 0.06), time * 1.8, time * 1.8 + Math.PI * 1.8)
    ctx.stroke()
    ctx.restore()
  }

  // A broad, low-slung command hull with separated shoulder and hip armor.
  plate(ctx, [
    [-r * 0.8, -r * 0.48], [-r * 0.58, -r * 0.82], [-r * 0.22, -r * 0.9],
    [0, -r * 0.79], [r * 0.22, -r * 0.9], [r * 0.58, -r * 0.82],
    [r * 0.8, -r * 0.48], [r * 0.71, r * 0.46], [r * 0.43, r * 0.8],
    [0, r * 0.91], [-r * 0.43, r * 0.8], [-r * 0.71, r * 0.46],
  ], '#202a34', color, Math.max(2, r * 0.065))

  if (overloadActive) {
    ctx.save()
    ctx.strokeStyle = 'rgba(251, 113, 133, 0.68)'
    ctx.lineWidth = Math.max(1, r * 0.035)
    ctx.setLineDash([r * 0.08, r * 0.06])
    for (const side of [-1, 1]) {
      for (const row of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(side * r * 0.34, row * r * 0.28)
        ctx.lineTo(side * r * 0.88, row * r * 0.78)
        ctx.stroke()
      }
    }
    ctx.setLineDash([])
    ctx.restore()
  }

  // Four independent articulated mounts; their recoil arms are deliberately visible.
  for (let side = -1; side <= 1; side += 2) {
    for (let row = 0; row < 2; row++) {
      const shoulderY = row === 0 ? -r * 0.34 : r * 0.34
      const pivotY = shoulderY + (row === 0 ? -r * 0.08 : r * 0.08)
      const mountX = side * r * (overloadActive ? 0.91 : 0.57)
      const mountY = shoulderY * (overloadActive ? 2.15 : 1)
      const weaponColor = row === 0
        ? side < 0 ? '#F87171' : '#FACC15'
        : side < 0 ? '#38BDF8' : '#FB923C'
      const recoil = Math.sin(time * 12 + row * 1.7 + (side > 0 ? 0.5 : 0)) * r * 0.018
      ctx.save()
      ctx.translate(mountX, mountY)
      const isLaserMount = side < 0 && row === 0
      const idleAim = targetOffset
        ? Math.atan2(targetOffset.y - mountY, targetOffset.x - mountX) + Math.PI / 2
        : side * -0.075 + Math.sin(time * 1.4 + row) * 0.025
      const aimRotation = overloadActive
        ? Math.atan2(mountY, mountX) + Math.PI / 2 + Math.sin(time * 3 + row + side) * 0.04
        : isLaserMount && laserAngle !== undefined
          ? laserAngle + Math.PI / 2
          : idleAim
      ctx.rotate(aimRotation + (isLaserMount && laserCharging ? Math.sin(time * 15) * 0.28 : 0))
      // Servo elbow and armored arm.
      ctx.strokeStyle = '#101820'
      ctx.lineWidth = r * 0.16
      ctx.beginPath()
      ctx.moveTo(-side * r * 0.08, -pivotY * 0.04)
      ctx.lineTo(side * r * 0.22, pivotY * 0.14)
      ctx.stroke()
      ctx.strokeStyle = '#596874'
      ctx.lineWidth = r * 0.075
      ctx.stroke()
      drawRivet(ctx, side * r * 0.15, pivotY * 0.14, r * 0.065, '#d3a7bd')
      plate(ctx, [
        [-r * 0.17, -r * 0.23], [r * 0.13, -r * 0.28],
        [r * 0.25, -r * 0.12], [r * 0.23, r * 0.26],
        [0, r * 0.31], [-r * 0.22, r * 0.18],
      ], row === 0 ? '#39434b' : '#303b45', '#697780', r * 0.045)
      // Recessed barrel cluster, front-facing along the hull's forward axis.
      ctx.fillStyle = '#0c131a'
      ctx.fillRect(-r * 0.105, -r * 0.32 + recoil, r * 0.21, r * 0.31)
      ctx.fillStyle = '#73838b'
      ctx.fillRect(-r * 0.115, -r * 0.37 + recoil, r * 0.23, r * 0.09)
       ctx.fillStyle = enraged ? '#ff273f' : berserk ? '#ff6e9d' : weaponColor
      ctx.fillRect(-r * 0.06, -r * 0.34 + recoil, r * 0.12, r * 0.18)
      ctx.fillStyle = WHITE_HOT
      ctx.fillRect(-r * 0.027, -r * 0.335 + recoil, r * 0.054, r * 0.11)
      ctx.restore()
    }
  }

  // Track skirts, layered brow and heat-sink vents give the chassis weight.
  for (const side of [-1, 1]) {
    plate(ctx, [
      [side * r * 0.52, -r * 0.15], [side * r * 0.69, -r * 0.08],
      [side * r * 0.65, r * 0.37], [side * r * 0.48, r * 0.48],
    ], '#161f28', '#65727a', r * 0.04)
    for (let vent = 0; vent < 3; vent++) {
      ctx.fillStyle = vent === 0 ? '#d5b3c2' : '#111820'
      ctx.fillRect(side * r * 0.51, r * (0.03 + vent * 0.09), r * 0.1, r * 0.035)
    }
    drawRivet(ctx, side * r * 0.38, -r * 0.48, r * 0.035, '#e6c0d1')
  }
  plate(ctx, [
    [-r * 0.39, -r * 0.48], [-r * 0.23, -r * 0.65], [0, -r * 0.7],
    [r * 0.23, -r * 0.65], [r * 0.39, -r * 0.48], [r * 0.3, r * 0.34],
    [0, r * 0.57], [-r * 0.3, r * 0.34],
  ], '#4a414a', '#b1a0a5', r * 0.035)

  // A layered, caged reactor; the inner light pulses rather than washing the sprite.
  ctx.strokeStyle = '#11161e'
  ctx.lineWidth = r * 0.105
  ctx.beginPath()
  ctx.arc(0, r * 0.04, r * 0.24, 0, Math.PI * 2)
  ctx.stroke()
  ctx.strokeStyle = color
  ctx.lineWidth = r * 0.043
  ctx.beginPath()
  ctx.arc(0, r * 0.04, r * 0.24, time * 0.42, time * 0.42 + Math.PI * 1.55)
  ctx.stroke()
  ctx.fillStyle = enraged ? '#ff283f' : berserk ? '#ff4f8b' : color
  ctx.beginPath()
  ctx.arc(0, r * 0.04, r * (0.125 + pulse * 0.025), 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = WHITE_HOT
  ctx.beginPath()
  ctx.arc(-r * 0.025, r * 0.015, r * 0.065, 0, Math.PI * 2)
  ctx.fill()

  // Command optic and three armored brow ridges.
  plate(ctx, [[-r * 0.25, -r * 0.67], [-r * 0.16, -r * 0.79], [r * 0.16, -r * 0.79],
    [r * 0.25, -r * 0.67], [r * 0.17, -r * 0.56], [-r * 0.17, -r * 0.56]], '#111922', '#7a8890', r * 0.035)
  ctx.fillStyle = color
  ctx.fillRect(-r * 0.12, -r * 0.72, r * 0.24, r * 0.075)
  ctx.fillStyle = WHITE_HOT
  ctx.fillRect(-r * 0.07, -r * 0.71, r * 0.14, r * 0.027)
  ctx.restore()
}

function drawIris(ctx: CanvasRenderingContext2D, r: number, time: number, color: string, phase: number): void {
  const iris = 0.5 + 0.5 * Math.sin(time * 5.5 + phase)
  ctx.fillStyle = '#101820'
  ctx.beginPath()
  ctx.ellipse(0, 0, r * 0.33, r * 0.39, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#9aa9ad'
  ctx.lineWidth = Math.max(1, r * 0.055)
  ctx.stroke()
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.ellipse(0, 0, r * (0.13 + iris * 0.035), r * (0.21 + iris * 0.04), 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#ffe8c7'
  ctx.lineWidth = Math.max(1, r * 0.028)
  ctx.beginPath()
  ctx.arc(0, 0, r * (0.24 + iris * 0.035), time * 1.5, time * 1.5 + Math.PI * 1.35)
  ctx.stroke()
  ctx.fillStyle = WHITE_HOT
  ctx.beginPath()
  ctx.arc(-r * 0.045, -r * 0.08, Math.max(1, r * 0.055), 0, Math.PI * 2)
  ctx.fill()
}

function drawInterceptor(
  ctx: CanvasRenderingContext2D,
  size: number,
  time: number,
  color: string,
  role: 'artemis' | 'apollo',
  phaseTwo = false,
): void {
  const r = size * 0.5
  const artemis = role === 'artemis'
  const bob = Math.sin(time * 8 + (artemis ? 0 : 1.8)) * r * 0.035
  const fin = Math.sin(time * 3.1 + (artemis ? 0 : 1)) * r * 0.045
  const flame = r * (0.17 + (0.5 + Math.sin(time * 17 + (artemis ? 0 : 0.8)) * 0.5) * 0.11)
  ctx.save()
  ctx.translate(0, bob)

  if (phaseTwo) {
    // Their lens housings eject, revealing a brighter exposed exo-core.
    ctx.save()
    ctx.rotate(time * (artemis ? 0.45 : -0.45))
    ctx.strokeStyle = color
    ctx.globalAlpha *= 0.72
    ctx.lineWidth = Math.max(1, r * 0.06)
    ctx.beginPath()
    ctx.arc(0, -r * 0.08, r * 0.66, 0.18, Math.PI * 1.82)
    ctx.stroke()
    for (const side of [-1, 1]) {
      plate(ctx, [[side * r * 0.31, -r * 0.12], [side * r * 0.75, -r * 0.56],
        [side * r * 0.82, -r * 0.42], [side * r * 0.48, r * 0.03]], '#1a252b', color, r * 0.035)
    }
    ctx.restore()
  }

  if (artemis) {
    // Knife-like hunter: offset blade wings, swept fins and a narrow forward lance.
    plate(ctx, [
      [0, -r * 1.02], [r * 0.2, -r * 0.47], [r * 0.93, r * 0.42],
      [r * 0.66, r * 0.47], [r * 0.23, r * 0.19], [r * 0.32, r * 0.72],
      [0, r * 0.54], [-r * 0.32, r * 0.72], [-r * 0.23, r * 0.19],
      [-r * 0.66, r * 0.47], [-r * 0.93, r * 0.42], [-r * 0.2, -r * 0.47],
    ], '#302a2a', '#9c7160', r * 0.055)
    for (const side of [-1, 1]) {
      plate(ctx, [[side * r * 0.48, r * 0.18], [side * (r * 0.97 + fin), r * 0.58],
        [side * r * 0.76, r * 0.52], [side * r * 0.4, r * 0.37]], '#493531', color, r * 0.035)
      ctx.strokeStyle = '#ffcf9f'
      ctx.lineWidth = Math.max(1, r * 0.035)
      ctx.beginPath()
      ctx.moveTo(side * r * 0.2, -r * 0.35)
      ctx.lineTo(side * r * 0.73, r * 0.35)
      ctx.stroke()
    }
  } else {
    // Apollo's broader radiant profile: split winglets, forked tail and dorsal collector.
    plate(ctx, [
      [0, -r * 0.94], [r * 0.22, -r * 0.47], [r * 0.43, -r * 0.24],
      [r * 0.89, -r * 0.36], [r * 0.72, -r * 0.04], [r * 0.95, r * 0.31],
      [r * 0.57, r * 0.44], [r * 0.27, r * 0.28], [r * 0.38, r * 0.73],
      [0, r * 0.51], [-r * 0.38, r * 0.73], [-r * 0.27, r * 0.28],
      [-r * 0.57, r * 0.44], [-r * 0.95, r * 0.31], [-r * 0.72, -r * 0.04],
      [-r * 0.89, -r * 0.36], [-r * 0.43, -r * 0.24], [-r * 0.22, -r * 0.47],
    ], '#243832', '#7ba88a', r * 0.052)
    for (const side of [-1, 1]) {
      plate(ctx, [[side * r * 0.34, r * 0.34], [side * (r * 0.62 + fin), r * 0.8],
        [side * r * 0.17, r * 0.57]], '#273c35', color, r * 0.035)
      ctx.strokeStyle = '#c2f5c9'
      ctx.lineWidth = Math.max(1, r * 0.03)
      ctx.beginPath()
      ctx.moveTo(side * r * 0.55, r * 0.2)
      ctx.lineTo(side * r * 0.24, -r * 0.28)
      ctx.stroke()
    }
  }

  // Twin turbine bells with animated white-hot exhausts.
  for (const x of [-r * 0.22, r * 0.22]) {
    plate(ctx, [[x - r * 0.11, r * 0.42], [x + r * 0.11, r * 0.42],
      [x + r * 0.13, r * 0.61], [x, r * 0.68], [x - r * 0.13, r * 0.61]], '#111a20', '#758780', r * 0.025)
    polygon(ctx, [[x - r * 0.085, r * 0.6], [x + r * 0.085, r * 0.6],
      [x + r * 0.055, r * 0.6 + flame], [x, r * 0.6 + flame * 1.28],
      [x - r * 0.055, r * 0.6 + flame]], artemis ? '#f98540' : '#4ade80', color, 1)
    ctx.fillStyle = WHITE_HOT
    ctx.fillRect(x - r * 0.025, r * 0.62, r * 0.05, flame * 0.5)
  }

  // Raised optical turret and rotating iris. Each twin has its own crown silhouette.
  if (!artemis) {
    ctx.strokeStyle = '#9ed3a9'
    ctx.lineWidth = r * 0.055
    ctx.beginPath()
    ctx.arc(0, -r * 0.13, r * 0.46, Math.PI * 1.12, Math.PI * 1.88)
    ctx.stroke()
    for (const side of [-1, 1]) {
      drawRivet(ctx, side * r * 0.46, -r * 0.1, r * 0.045, '#c1e6bd')
    }
  } else {
    plate(ctx, [[-r * 0.38, -r * 0.25], [-r * 0.22, -r * 0.49], [0, -r * 0.62],
      [r * 0.22, -r * 0.49], [r * 0.38, -r * 0.25], [r * 0.28, r * 0.2],
      [0, r * 0.35], [-r * 0.28, r * 0.2]], '#463630', '#c28a67', r * 0.035)
  }
  ctx.save()
  ctx.translate(0, -r * 0.08)
  drawIris(ctx, r, time, color, artemis ? 0 : 1.3)
  ctx.restore()
  ctx.restore()
}

function drawThanatos(ctx: CanvasRenderingContext2D, camera: Camera, enemy: Enemy, state: ExoMechState, color: string, alpha: number): void {
  const segments = state.segments
  const count = segments.length
  for (let i = count - 1; i >= 0; i--) {
    const segment = segments[i]
    const p = camera.worldToScreen(segment.x, segment.y)
    const taper = 1 - (i / Math.max(1, count)) * 0.45
    const r = Math.max(6, enemy.width * camera.zoom * 0.29 * taper)
    const ventPulse = 0.5 + Math.sin(state.time * 14 - i * 0.67) * 0.5
    const open = segment.open
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.translate(p.x, p.y)
    ctx.rotate(finite(segment.angle))
    plate(ctx, [
      [r * 1.13, 0], [r * 0.57, -r * 0.72], [r * 0.25, -r * 0.91],
      [-r * 0.56, -r * 0.77], [-r, -r * 0.32], [-r * 0.9, 0],
      [-r, r * 0.32], [-r * 0.56, r * 0.77], [r * 0.25, r * 0.91], [r * 0.57, r * 0.72],
    ], open ? '#4a242a' : i % 2 ? '#17343d' : '#202f39',
      open ? '#fb7185' : '#477783', Math.max(1, r * 0.08))
    // Ribbed transverse plate and side spurs make the long machine read as armored segments.
    ctx.strokeStyle = '#77949a'
    ctx.lineWidth = Math.max(1, r * 0.045)
    ctx.beginPath()
    ctx.moveTo(-r * 0.48, -r * 0.65)
    ctx.lineTo(-r * 0.48, r * 0.65)
    ctx.moveTo(r * 0.47, -r * 0.64)
    ctx.lineTo(r * 0.47, r * 0.64)
    ctx.stroke()
    for (const side of [-1, 1]) {
      plate(ctx, [[-r * 0.3, side * r * 0.64], [-r * 0.58, side * r * 0.98],
        [-r * 0.05, side * r * 0.81]], '#132a33', '#4c7983', r * 0.025)
    }
    // Vented core shutters breathe open on the existing vulnerability cycle.
    ctx.fillStyle = '#07191f'
    ctx.fillRect(-r * 0.25, -r * 0.16, r * 0.67, r * 0.32)
    if (open) {
      ctx.fillStyle = '#7f1d1d'
      ctx.fillRect(-r * 0.2, -r * 0.11, r * 0.56, r * 0.22)
      ctx.fillStyle = '#fb7185'
      ctx.globalAlpha = alpha * (0.62 + ventPulse * 0.38)
      ctx.fillRect(-r * 0.13, -r * 0.055, r * 0.43, r * 0.11)
      ctx.fillStyle = WHITE_HOT
      ctx.fillRect(-r * 0.04, -r * 0.025, r * 0.22, r * 0.05)
    } else {
      ctx.fillStyle = '#27717b'
      for (let slot = 0; slot < 3; slot++) ctx.fillRect(-r * 0.17 + slot * r * 0.17, -r * 0.035, r * 0.09, r * 0.07)
    }
    drawRivet(ctx, -r * 0.7, -r * 0.25, r * 0.045, '#8ad7df')
    drawRivet(ctx, -r * 0.7, r * 0.25, r * 0.045, '#8ad7df')
    ctx.restore()
  }

  const head = camera.worldToScreen(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2)
  const r = Math.max(11, enemy.width * camera.zoom * 0.43)
  const headVulnerable = state.gammaVulnerableUntil > state.time
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.translate(head.x, head.y)
  ctx.rotate(finite(segments[0]?.angle ?? 0))
  if (headVulnerable) {
    const glow = 0.55 + Math.sin(state.time * 15) * 0.2
    ctx.save()
    ctx.globalAlpha = alpha * glow
    ctx.shadowColor = '#fb344f'
    ctx.shadowBlur = r * 1.1
    ctx.fillStyle = 'rgba(248, 113, 113, 0.45)'
    ctx.beginPath()
    ctx.arc(0, 0, r * 1.16, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  plate(ctx, [
    [r * 1.14, 0], [r * 0.48, -r * 0.86], [r * 0.08, -r * 0.93],
    [-r * 0.66, -r * 0.65], [-r * 0.87, -r * 0.23], [-r * 0.77, 0],
    [-r * 0.87, r * 0.23], [-r * 0.66, r * 0.65], [r * 0.08, r * 0.93], [r * 0.48, r * 0.86],
  ], headVulnerable ? '#4a242a' : '#1c303a',
    headVulnerable ? '#fb7185' : '#5d8992', Math.max(2, r * 0.07))
  // Long hooked mandibles bracket the eye, without obscuring the readable head.
  for (const side of [-1, 1]) {
    plate(ctx, [[r * 0.45, side * r * 0.34], [r * 1.2, side * r * 0.62],
      [r * 0.98, side * r * 0.12], [r * 0.71, side * r * 0.08]], '#0e2028', color, r * 0.035)
    ctx.strokeStyle = '#9dbfc0'
    ctx.lineWidth = Math.max(1, r * 0.025)
    ctx.beginPath()
    ctx.moveTo(r * 0.55, side * r * 0.3)
    ctx.lineTo(r * 1.09, side * r * 0.51)
    ctx.stroke()
  }
  ctx.fillStyle = '#07191f'
  ctx.beginPath()
  ctx.ellipse(r * 0.16, 0, r * 0.3, r * 0.42, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = headVulnerable ? '#fb7185' : color
  ctx.lineWidth = Math.max(1.5, r * 0.05)
  ctx.stroke()
  ctx.fillStyle = headVulnerable ? '#fb344f' : '#a5f3fc'
  ctx.beginPath()
  ctx.ellipse(r * 0.2, 0, r * 0.13, r * 0.27, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = WHITE_HOT
  ctx.beginPath()
  ctx.arc(r * 0.22, -r * 0.08, Math.max(1, r * 0.045), 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function drawParticles(ctx: CanvasRenderingContext2D, camera: Camera, particles: ExoMechParticle[]): void {
  for (let i = 0; i < particles.length; i++) {
    const particle = particles[i]
    const life = Math.max(0.001, finite(particle.life, 0.001))
    const progress = Math.max(0, Math.min(1, finite(particle.age) / life))
    const fade = (1 - progress) * (0.35 + 0.65 * Math.min(1, progress * 5))
    const p = camera.worldToScreen(finite(particle.x), finite(particle.y))
    const radius = Math.max(0.65, finite(particle.radius, 1) * camera.zoom * (0.75 + (1 - progress) * 0.3))
    ctx.save()
    ctx.globalAlpha *= fade
    ctx.translate(p.x, p.y)
    if (particle.shape === 'shard') {
      const angle = Math.atan2(finite(particle.vy), finite(particle.vx))
      ctx.rotate(angle)
      polygon(ctx, [[-radius * 1.6, -radius * 0.42], [radius * 1.2, 0], [-radius * 0.5, radius * 0.42]],
        particle.color, WHITE_HOT, Math.max(0.5, radius * 0.12))
    } else if (particle.shape === 'orb') {
      ctx.fillStyle = particle.color
      ctx.beginPath()
      ctx.arc(0, 0, radius, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = WHITE_HOT
      ctx.beginPath()
      ctx.arc(-radius * 0.18, -radius * 0.18, Math.max(0.6, radius * 0.35), 0, Math.PI * 2)
      ctx.fill()
    } else {
      ctx.rotate(Math.atan2(finite(particle.vy), finite(particle.vx)))
      ctx.strokeStyle = particle.color
      ctx.lineWidth = Math.max(1, radius * 0.45)
      ctx.beginPath()
      ctx.moveTo(-radius * 1.8, 0)
      ctx.lineTo(radius * 1.1, 0)
      ctx.stroke()
      ctx.strokeStyle = WHITE_HOT
      ctx.lineWidth = Math.max(0.7, radius * 0.2)
      ctx.beginPath()
      ctx.moveTo(-radius * 0.7, 0)
      ctx.lineTo(radius * 0.8, 0)
      ctx.stroke()
    }
    ctx.restore()
  }
}

function drawSpawn(ctx: CanvasRenderingContext2D, center: { x: number; y: number }, size: number, color: string, progress: number, time: number): void {
  const p = Math.max(0, Math.min(1, progress))
  const radius = size * (1.28 - p * 0.23)
  ctx.save()
  ctx.globalAlpha *= 0.32 + (1 - p) * 0.38
  ctx.strokeStyle = color
  ctx.lineWidth = Math.max(1.5, size * 0.022)
  ctx.setLineDash([size * 0.11, size * 0.065])
  ctx.lineDashOffset = -time * size * 0.16
  ctx.beginPath()
  ctx.arc(center.x, center.y, radius, time * 0.32, time * 0.32 + Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])

  // Four short registration brackets and a segmented ground aperture.
  const bracket = size * 0.24
  ctx.lineWidth = Math.max(1.5, size * 0.018)
  ctx.globalAlpha *= 0.7
  for (let i = 0; i < 4; i++) {
    const angle = time * 0.18 + i * Math.PI / 2
    const x = center.x + Math.cos(angle) * radius
    const y = center.y + Math.sin(angle) * radius
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.beginPath()
    ctx.moveTo(-bracket * 0.5, -bracket * 0.22)
    ctx.lineTo(bracket * 0.34, -bracket * 0.22)
    ctx.lineTo(bracket * 0.34, bracket * 0.22)
    ctx.stroke()
    ctx.restore()
  }
  ctx.globalAlpha *= 0.5
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.ellipse(center.x, center.y, size * 0.66, size * 0.24, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha *= 0.85
  ctx.strokeStyle = WHITE_HOT
  ctx.lineWidth = Math.max(1, size * 0.012)
  ctx.beginPath()
  ctx.ellipse(center.x, center.y, size * (0.45 + p * 0.12), size * 0.12, 0, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
}

function drawDeath(
  ctx: CanvasRenderingContext2D,
  camera: Camera,
  enemy: Enemy,
  state: ExoMechState,
  center: { x: number; y: number },
  size: number,
  color: string,
  inheritedAlpha: number,
): void {
  const duration = Math.max(0.001, finite(enemy.deathDuration, 0.5))
  const progress = Math.max(0, Math.min(1, finite(enemy.deathTimer) / duration))
  const implode = Math.max(0, Math.min(1, progress / 0.3))
  const shock = Math.max(0, Math.min(1, (progress - 0.29) / 0.42))
  const debrisFade = Math.max(0, 1 - Math.max(0, progress - 0.5) / 0.5)
  const bodyFade = Math.max(0, 1 - progress * 1.25)

  // Collapse the machine and its segmented tail first; never draw weapons, bars or bullets here.
  if (bodyFade > 0.005) {
    const alpha = inheritedAlpha * bodyFade
    if (state.role === 'thanatos') {
      drawThanatos(ctx, camera, enemy, state, color, alpha)
    } else {
      ctx.save()
      ctx.globalAlpha = alpha
      ctx.translate(center.x, center.y)
      const shrink = 0.22 + (1 - implode) * 0.78
      ctx.scale(shrink, shrink)
       if (state.role === 'ares') drawAres(
         ctx, size, state.time, state.berserk, color,
         state.enraged, state.aresOverloadRunning, false
       )
      else drawInterceptor(ctx, size, state.time, color, state.role, state.phaseTwo)
      ctx.restore()
    }
  }

  // A bounded layered implosion core, then a hard-edged expanding rupture ring.
  ctx.save()
  ctx.globalAlpha = inheritedAlpha * (1 - progress * 0.5)
  if (progress < 0.43) {
    const core = Math.max(1.5, size * (0.24 * (1 - implode) + 0.018))
    ctx.strokeStyle = color
    ctx.lineWidth = Math.max(1.5, size * 0.035 * (1 - implode * 0.45))
    ctx.beginPath()
    ctx.arc(center.x, center.y, Math.max(1, size * (0.62 * (1 - implode) + 0.06)), -Math.PI * 2 * implode, Math.PI * 1.65)
    ctx.stroke()
    ctx.fillStyle = '#11161d'
    ctx.beginPath()
    ctx.arc(center.x, center.y, core, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = WHITE_HOT
    ctx.beginPath()
    ctx.arc(center.x, center.y, Math.max(1, core * (0.24 + 0.68 * implode)), 0, Math.PI * 2)
    ctx.fill()
  }
  if (shock > 0 && shock < 1.2) {
    const radius = size * (0.12 + shock * 1.68)
    ctx.globalAlpha = inheritedAlpha * Math.max(0, 1 - shock) * 0.9
    ctx.strokeStyle = WHITE_HOT
    ctx.lineWidth = Math.max(1.5, size * (0.075 * (1 - shock) + 0.012))
    ctx.beginPath()
    ctx.arc(center.x, center.y, Math.max(1, radius), 0, Math.PI * 2)
    ctx.stroke()
    ctx.strokeStyle = color
    ctx.lineWidth = Math.max(1, size * 0.025)
    ctx.beginPath()
    ctx.arc(center.x, center.y, Math.max(1, radius * 0.83), 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()

  drawParticles(ctx, camera, state.particles)

  // A handful of sharp breakup fragments extend from the core without a large gradient wash.
  if (progress > 0.28 && debrisFade > 0) {
    ctx.save()
    ctx.globalAlpha = inheritedAlpha * debrisFade * 0.85
    for (let i = 0; i < 10; i++) {
      const angle = i * Math.PI * 0.2 + 0.24
      const travel = size * (0.18 + shock * (0.5 + (i % 3) * 0.18))
      const x = center.x + Math.cos(angle) * travel
      const y = center.y + Math.sin(angle) * travel
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(angle + progress * (i % 2 ? 2.4 : -2.4))
      polygon(ctx, [[-size * 0.055, -size * 0.022], [size * 0.08, 0], [-size * 0.035, size * 0.028]],
        i % 2 ? '#87939a' : color, INK, Math.max(0.8, size * 0.008))
      ctx.restore()
    }
    ctx.restore()
  }
}

function drawProjectile(ctx: CanvasRenderingContext2D, camera: Camera, enemy: Enemy, fallbackColor: string, scale: number): void {
  for (const projectile of enemy.projectiles) {
    if (projectile.exoProjectileType === 'tesla_sphere' && !projectile.teslaLaunched) continue
    const point = camera.worldToScreen(finite(projectile.x), finite(projectile.y))
    const dx = finite(projectile.direction?.x, 1)
    const dy = finite(projectile.direction?.y)
    const angle = Math.atan2(dy, dx)
    const length = Math.max(3, finite(projectile.width, 8) * scale)
    const height = Math.max(2.5, finite(projectile.height, 6) * scale)
    const color = projectile.color || fallbackColor
    ctx.save()
    ctx.translate(point.x, point.y)
    if (projectile.explosionRadius && projectile.exoProjectileType === 'gauss_nuke') {
      ctx.strokeStyle = '#86EFAC'
      ctx.globalAlpha *= 0.42
      ctx.lineWidth = Math.max(1.5, 2.2 * scale)
      ctx.beginPath()
      ctx.arc(0, 0, projectile.explosionRadius * camera.zoom, 0, Math.PI * 2)
      ctx.stroke()
      ctx.globalAlpha = 0.13
      ctx.fillStyle = '#86EFAC'
      ctx.beginPath()
      ctx.arc(0, 0, projectile.explosionRadius * camera.zoom, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 1
    }
    if (projectile.exoProjectileType === 'tesla_sphere') {
      const radius = Math.max(3.5, length * 0.68)
      ctx.rotate(finite(projectile.lifetime) * 2.5)
      ctx.strokeStyle = '#BAE6FD'
      ctx.lineWidth = Math.max(1.4, scale * 1.4)
      for (let i = 0; i < 3; i++) {
        ctx.beginPath()
        ctx.ellipse(0, 0, radius, radius * (0.44 + i * 0.1), i * Math.PI / 3, 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.fillStyle = '#38BDF8'
      ctx.beginPath()
      ctx.arc(0, 0, radius * 0.56, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = WHITE_HOT
      ctx.beginPath()
      ctx.arc(-radius * 0.16, -radius * 0.2, radius * 0.22, 0, Math.PI * 2)
      ctx.fill()
    } else {
      ctx.rotate(angle)
      ctx.strokeStyle = projectile.exoProjectileType === 'gauss_nuke' ? '#FB7185' : color
      ctx.globalAlpha *= 0.5
      ctx.lineWidth = height * (projectile.exoProjectileType === 'gauss_nuke' ? 2.6 : 1.8)
      ctx.beginPath()
      ctx.moveTo(-length * 3.1, 0)
      ctx.lineTo(-length * 0.15, 0)
      ctx.stroke()
      ctx.globalAlpha *= 1.55
      if (projectile.exoProjectileType === 'plasma_rocket') {
        polygon(ctx, [
          [length * 0.92, 0], [length * 0.16, -height * 0.58],
          [-length * 0.84, -height * 0.46], [-length * 0.4, 0],
          [-length * 0.84, height * 0.46], [length * 0.16, height * 0.58]
        ], color, WHITE_HOT, Math.max(1, scale))
      } else if (projectile.exoProjectileType === 'plasma_core') {
        polygon(ctx, [[length, 0], [0, -height], [-length * 0.82, 0], [0, height]],
          color, WHITE_HOT, Math.max(1, scale))
      } else {
        ctx.fillStyle = projectile.exoProjectileType === 'gauss_nuke' ? '#FB7185' : color
        ctx.beginPath()
        ctx.ellipse(0, 0, length * (projectile.exoProjectileType === 'gauss_nuke' ? 1.18 : 0.78),
          height * (projectile.exoProjectileType === 'gauss_nuke' ? 1.18 : 0.76), 0, 0, Math.PI * 2)
        ctx.fill()
        if (projectile.exoProjectileType === 'gauss_nuke') {
          ctx.strokeStyle = '#FFF7ED'
          ctx.lineWidth = Math.max(1, scale)
          ctx.beginPath()
          ctx.ellipse(0, 0, length * 0.75, height * 0.5, finite(projectile.lifetime) * 2.6, 0, Math.PI * 2)
          ctx.stroke()
        }
      }
      ctx.fillStyle = WHITE_HOT
      ctx.beginPath()
      ctx.ellipse(length * 0.2, 0, Math.max(1, length * 0.3), Math.max(1, height * 0.3), 0, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }
}

export function drawExoMech(ctx: CanvasRenderingContext2D, camera: Camera, enemy: Enemy): void {
  const exo = enemy as ExoEnemy
  const state = exo.exoMech
  if (!state) return

  const spec = EXO_MECH_SPECS[state.role]
  const color = spec.color
  const center = camera.worldToScreen(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2)
  const scale = Math.max(0.01, finite(camera.zoom, 1))
  const size = Math.max(1, finite(enemy.width * scale, spec.size * scale))
  const inheritedAlpha = finite(ctx.globalAlpha, 1)

  // Death rendering precedes withdrawn filtering: encounter state may withdraw a dead unit.
  if (enemy.isDying) {
    drawDeath(ctx, camera, enemy, state, center, size, color, inheritedAlpha)
    return
  }
  if (state.withdrawn) return

  const healthRatio = Math.max(0, Math.min(1, finite(enemy.health / Math.max(1, enemy.maxHealth))))
  const spawnProgress = enemy.isSpawning
    ? Math.max(0, Math.min(1, finite(enemy.spawnTime / Math.max(0.001, enemy.spawnDelay))))
    : 1

  ctx.save()
  if (enemy.isSpawning) drawSpawn(ctx, center, size, color, spawnProgress, finite(state.time))
  ctx.globalAlpha = inheritedAlpha * (enemy.isSpawning ? 0.28 + 0.72 * spawnProgress : 1)

  if (state.role === 'thanatos') {
    drawThanatos(ctx, camera, enemy, state, color, ctx.globalAlpha)
  } else {
    ctx.save()
    ctx.translate(center.x, center.y)
    if (state.role === 'ares') {
      const laserTelegraph = enemy.telegraphs.find((telegraph) =>
        telegraph.warningLabel === 'ARES // EXOTHERMAL LASER SWEEP'
      )
      const playerCenter = enemy.target?.getCenter()
      drawAres(
        ctx, size, state.time, state.berserk, color,
        state.enraged, state.aresOverloadRunning,
        Boolean(laserTelegraph && !laserTelegraph.hasTriggered),
        playerCenter ? { x: playerCenter.x - center.x, y: playerCenter.y - center.y } : undefined,
        laserTelegraph?.angle
      )
    }
    else drawInterceptor(ctx, size, state.time, color, state.role, state.phaseTwo)
    ctx.restore()
  }

  drawParticles(ctx, camera, state.particles)
  drawProjectile(ctx, camera, enemy, color, scale)

  // Compact industrial readout with a notched health channel.
  const barWidth = Math.max(68, size * (state.role === 'ares' || state.role === 'thanatos' ? 1.4 : 1.58))
  const barHeight = Math.max(13, 15 * scale)
  const barY = center.y - (state.role === 'thanatos' ? size * 1.02 : size * 0.8) - 16 * scale
  ctx.globalAlpha = inheritedAlpha
  ctx.fillStyle = '#121b23'
  ctx.fillRect(center.x - barWidth / 2, barY, barWidth, barHeight)
  ctx.strokeStyle = '#53616a'
  ctx.lineWidth = Math.max(1, scale)
  ctx.strokeRect(center.x - barWidth / 2, barY, barWidth, barHeight)
  ctx.fillStyle = '#29343d'
  ctx.fillRect(center.x - barWidth / 2 + 2 * scale, barY + 2 * scale, Math.max(0, barWidth - 4 * scale), 4 * scale)
  ctx.fillStyle = state.berserk ? '#ff5b83' : color
  ctx.fillRect(center.x - barWidth / 2 + 2 * scale, barY + 2 * scale, Math.max(0, (barWidth - 4 * scale) * healthRatio), 4 * scale)
  ctx.font = `700 ${Math.max(9, 10 * scale)}px "Rajdhani", "Arial Narrow", sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'bottom'
  ctx.fillStyle = '#f2f1e9'
  ctx.fillText(`${spec.name.toUpperCase()}${state.berserk ? ' // LIMITERS OFF' : ''}`, center.x, barY - 2 * scale)
  ctx.textBaseline = 'top'
  ctx.font = `600 ${Math.max(8, 9 * scale)}px monospace`
  ctx.fillStyle = '#b9c4c5'
  ctx.fillText(`${Math.ceil(finite(enemy.health)).toLocaleString()} / ${Math.ceil(finite(enemy.maxHealth)).toLocaleString()}`,
    center.x, barY + 8 * scale)
  ctx.restore()
}

export function drawExoSpawnBanner(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  title: string,
  subtitle: string,
  accent: string,
  age: number,
  duration = 3.1
): void {
  const progress = Math.max(0, Math.min(1, age / duration))
  const fadeIn = Math.min(1, age / 0.22)
  const fadeOut = Math.min(1, Math.max(0, (duration - age) / 0.42))
  const alpha = fadeIn * fadeOut
  if (alpha <= 0) return
  const panelWidth = Math.min(width * 0.9, 980)
  const panelHeight = Math.min(106, Math.max(82, height * 0.15))
  const panelX = (width - panelWidth) / 2
  const panelY = height * 0.205 + (1 - Math.min(1, age / 0.28)) * -22
  const scan = (progress * 1.7) % 1

  ctx.save()
  ctx.globalAlpha = alpha * 0.88
  ctx.fillStyle = 'rgba(4, 9, 19, 0.82)'
  ctx.fillRect(panelX, panelY, panelWidth, panelHeight)
  ctx.strokeStyle = accent
  ctx.lineWidth = 2
  ctx.strokeRect(panelX, panelY, panelWidth, panelHeight)

  ctx.globalAlpha = alpha * 0.9
  ctx.fillStyle = accent
  ctx.fillRect(panelX, panelY, 7, panelHeight)
  ctx.fillRect(panelX + panelWidth - 7, panelY, 7, panelHeight)
  ctx.globalAlpha = alpha * 0.42
  ctx.fillRect(panelX + panelWidth * scan, panelY + 4, Math.max(2, panelWidth * 0.008), panelHeight - 8)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `700 ${Math.max(12, Math.min(17, width * 0.014))}px monospace`
  ctx.fillStyle = '#E3EEF7'
  ctx.globalAlpha = alpha * 0.78
  ctx.fillText('EXO MECH DEPLOYMENT SIGNAL', width / 2, panelY + panelHeight * 0.25)

  ctx.font = `900 ${Math.max(19, Math.min(34, width * 0.029))}px "Rajdhani", "Arial Narrow", sans-serif`
  ctx.fillStyle = '#FFFFFF'
  ctx.globalAlpha = alpha
  ctx.fillText(title, width / 2, panelY + panelHeight * 0.56)

  ctx.font = `600 ${Math.max(10, Math.min(14, width * 0.012))}px monospace`
  ctx.fillStyle = accent
  ctx.globalAlpha = alpha * 0.9
  ctx.fillText(subtitle, width / 2, panelY + panelHeight * 0.82)

  const pulse = 0.5 + Math.sin(age * 15) * 0.5
  for (const side of [-1, 1]) {
    const x = width / 2 + side * (panelWidth * 0.43)
    const y = panelY + panelHeight / 2
    ctx.strokeStyle = accent
    ctx.globalAlpha = alpha * (0.4 + pulse * 0.4)
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(x, y, 10 + pulse * 5, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.arc(x, y, 2.4 + pulse * 1.5, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}
