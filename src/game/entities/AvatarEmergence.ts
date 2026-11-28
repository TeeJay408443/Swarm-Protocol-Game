import {
  AVATAR_CUTSCENE_CRAWL_START_SECONDS,
  AVATAR_CUTSCENE_SCREAM_SECONDS,
  getAvatarCrawlProgress,
  getAvatarRiftCenteringProgress
} from '../../config/arenas'
import { drawAvatarOfEmptiness } from './NamelessDeity'

export interface AvatarEmergenceStage {
  firstArm: number
  secondArm: number
  headDrop: number
  faceFormation: number
  fullForm: number
}

function easeProgress(start: number, end: number, value: number): number {
  const progress = Math.max(0, Math.min(1, (value - start) / (end - start)))
  return progress * progress * (3 - 2 * progress)
}

/** Each limb, then the head and face, finishes before the scream begins. */
export function getAvatarEmergenceStage(elapsed: number): AvatarEmergenceStage {
  const emergenceTime = Math.max(0, elapsed - AVATAR_CUTSCENE_CRAWL_START_SECONDS)
  return {
    firstArm: easeProgress(0.12, 1.42, emergenceTime),
    secondArm: easeProgress(1.55, 2.85, emergenceTime),
    headDrop: easeProgress(3.05, 4.25, emergenceTime),
    faceFormation: easeProgress(4.35, 6.05, emergenceTime),
    fullForm: easeProgress(6.15, 6.95, emergenceTime)
  }
}

function drawEmergingArm(
  ctx: CanvasRenderingContext2D,
  radius: number,
  bodyY: number,
  side: -1 | 1,
  progress: number
): void {
  if (progress <= 0) return

  const startX = side * radius * 0.12
  const startY = bodyY - radius * 0.12
  const handX = side * radius * (0.34 + progress * 1.08)
  const handY = bodyY + radius * (0.26 - progress * 0.12)
  const accent = side < 0 ? '#E11D48' : '#67E8F9'
  const highlight = side < 0 ? '#FDA4AF' : '#CFFAFE'

  ctx.save()
  ctx.globalAlpha = Math.min(1, progress * 1.7)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.shadowColor = accent
  ctx.shadowBlur = 18 + progress * 26
  const armGradient = ctx.createLinearGradient(startX, startY, handX, handY)
  armGradient.addColorStop(0, '#030207')
  armGradient.addColorStop(0.62, side < 0 ? '#300817' : '#071A25')
  armGradient.addColorStop(1, accent)
  ctx.strokeStyle = armGradient
  ctx.lineWidth = radius * 0.19
  ctx.beginPath()
  ctx.moveTo(startX, startY)
  ctx.bezierCurveTo(
    side * radius * (0.7 + progress * 0.22),
    startY - radius * 0.12,
    side * radius * (0.92 + progress * 0.3),
    handY - radius * 0.08,
    handX,
    handY
  )
  ctx.stroke()
  ctx.shadowBlur = 0
  ctx.strokeStyle = highlight
  ctx.globalAlpha *= 0.7
  ctx.lineWidth = Math.max(2, radius * 0.025)
  ctx.beginPath()
  ctx.moveTo(startX, startY)
  ctx.quadraticCurveTo(side * radius * progress, handY - radius * 0.22, handX, handY)
  ctx.stroke()

  ctx.globalAlpha = Math.min(1, progress * 1.7)
  ctx.fillStyle = '#05030A'
  ctx.strokeStyle = accent
  ctx.lineWidth = Math.max(2, radius * 0.024)
  ctx.beginPath()
  ctx.ellipse(handX, handY, radius * 0.17, radius * 0.12, side * 0.12, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  for (let claw = 0; claw < 4; claw++) {
    const spread = (claw - 1.5) * radius * 0.075
    ctx.strokeStyle = claw % 2 ? '#15050D' : highlight
    ctx.lineWidth = radius * (claw % 2 ? 0.035 : 0.018)
    ctx.beginPath()
    ctx.moveTo(handX + side * radius * 0.08, handY + spread)
    ctx.quadraticCurveTo(
      handX + side * radius * 0.24,
      handY + spread + radius * 0.06,
      handX + side * radius * (0.29 + (claw % 2) * 0.04),
      handY + spread + radius * 0.16
    )
    ctx.stroke()
  }

  const burst = Math.max(0, 1 - progress / 0.28)
  if (burst > 0) {
    ctx.globalAlpha = burst * 0.85
    ctx.strokeStyle = highlight
    ctx.lineWidth = Math.max(2, radius * 0.018)
    for (let ray = 0; ray < 7; ray++) {
      const angle = (ray / 7) * Math.PI * 2
      ctx.beginPath()
      ctx.moveTo(handX + Math.cos(angle) * radius * 0.2, handY + Math.sin(angle) * radius * 0.14)
      ctx.lineTo(handX + Math.cos(angle) * radius * (0.38 + burst * 0.2),
        handY + Math.sin(angle) * radius * (0.3 + burst * 0.16))
      ctx.stroke()
    }
  }
  ctx.restore()
}

function drawFallingHead(
  ctx: CanvasRenderingContext2D,
  radius: number,
  centerY: number,
  elapsed: number,
  dropProgress: number,
  faceProgress: number
): void {
  if (dropProgress <= 0) return
  const landingY = centerY - radius * 0.52
  const startY = centerY - radius * 2
  const headY = startY + (landingY - startY) * dropProgress
  const crownProgress = Math.min(1, dropProgress * 1.6)

  ctx.save()
  ctx.globalAlpha = Math.min(1, dropProgress * 1.8)
  ctx.shadowColor = '#E11D48'
  ctx.shadowBlur = 22 + crownProgress * 24
  ctx.fillStyle = '#030207'
  ctx.strokeStyle = '#7F1D1D'
  ctx.lineWidth = Math.max(3, radius * 0.035)
  ctx.beginPath()
  ctx.ellipse(0, headY, radius * 0.47, radius * 0.53, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  // The crown's jagged points flare as the head drops into place.
  ctx.fillStyle = '#16030B'
  ctx.strokeStyle = '#E11D48'
  ctx.lineWidth = Math.max(2, radius * 0.018)
  for (let spike = 0; spike < 13; spike++) {
    const angle = Math.PI + (spike / 12) * Math.PI
    const inner = radius * 0.31
    const outer = radius * (0.58 + (spike % 3) * 0.08) * crownProgress
    ctx.beginPath()
    ctx.moveTo(Math.cos(angle - 0.1) * inner, headY + Math.sin(angle - 0.1) * inner)
    ctx.lineTo(Math.cos(angle) * outer, headY + Math.sin(angle) * outer)
    ctx.lineTo(Math.cos(angle + 0.1) * inner, headY + Math.sin(angle + 0.1) * inner)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }

  const faceAlpha = Math.max(0, Math.min(1, faceProgress))
  if (faceAlpha > 0) {
    const faceY = headY + radius * 0.1
    ctx.globalAlpha = faceAlpha
    const mask = ctx.createLinearGradient(0, faceY - radius * 0.25, 0, faceY + radius * 0.3)
    mask.addColorStop(0, '#F8FAFC')
    mask.addColorStop(0.55, '#CBD5E1')
    mask.addColorStop(1, '#64748B')
    ctx.fillStyle = mask
    ctx.strokeStyle = '#E2E8F0'
    ctx.lineWidth = Math.max(2, radius * 0.02)
    ctx.beginPath()
    ctx.moveTo(0, faceY - radius * 0.29)
    ctx.quadraticCurveTo(radius * 0.31, faceY - radius * 0.28, radius * 0.29, faceY + radius * 0.03)
    ctx.lineTo(radius * 0.16, faceY + radius * 0.29)
    ctx.lineTo(0, faceY + radius * 0.36)
    ctx.lineTo(-radius * 0.16, faceY + radius * 0.29)
    ctx.lineTo(-radius * 0.29, faceY + radius * 0.03)
    ctx.quadraticCurveTo(-radius * 0.31, faceY - radius * 0.28, 0, faceY - radius * 0.29)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = '#08030A'
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.ellipse(side * radius * 0.13, faceY - radius * 0.04,
        radius * 0.07, radius * 0.1, side * 0.18, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.beginPath()
    ctx.moveTo(-radius * 0.045, faceY + radius * 0.13)
    ctx.lineTo(radius * 0.045, faceY + radius * 0.13)
    ctx.lineTo(0, faceY + radius * 0.22)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = '#220511'
    ctx.lineWidth = Math.max(2, radius * 0.028)
    ctx.beginPath()
    ctx.moveTo(-radius * 0.12, faceY + radius * 0.25)
    ctx.lineTo(0, faceY + radius * 0.29)
    ctx.lineTo(radius * 0.12, faceY + radius * 0.25)
    ctx.stroke()
  }

  const eyePulse = 0.7 + Math.sin(elapsed * 11) * 0.3
  ctx.globalAlpha = Math.min(1, dropProgress * 1.8)
  ctx.shadowColor = '#FF1744'
  ctx.shadowBlur = 14 + eyePulse * 18
  ctx.fillStyle = '#FF1744'
  ctx.beginPath()
  ctx.ellipse(0, headY - radius * 0.18, radius * 0.12, radius * 0.045, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

/** A fixed-orientation rift, sequential limbs, falling head, formed face, then scream. */
export function drawAvatarEmergence(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  elapsed: number
): void {
  const r = size / 2
  const crawl = getAvatarCrawlProgress(elapsed)
  const centered = getAvatarRiftCenteringProgress(elapsed)
  const emerging = elapsed >= AVATAR_CUTSCENE_CRAWL_START_SECONDS
  const screamTime = elapsed - AVATAR_CUTSCENE_SCREAM_SECONDS
  const pulse = 0.8 + Math.sin(elapsed * 6) * 0.07
  const portalWidth = r * (0.7 + centered * 0.48)
  const portalHeight = r * (1.12 - crawl * 0.35)

  ctx.save()
  ctx.translate(x, y)
  const glow = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 2.4)
  glow.addColorStop(0, 'rgba(239,11,54,0.6)')
  glow.addColorStop(0.5, 'rgba(112,0,35,0.3)')
  glow.addColorStop(1, 'rgba(6,0,15,0)')
  ctx.fillStyle = glow
  ctx.fillRect(-r * 2.4, -r * 2.4, r * 4.8, r * 4.8)
  ctx.fillStyle = '#030207'
  ctx.beginPath()
  ctx.ellipse(0, 0, portalWidth, portalHeight, 0, 0, Math.PI * 2)
  ctx.fill()
  for (let ring = 0; ring < 4; ring++) {
    ctx.globalAlpha = pulse * (0.9 - ring * 0.15)
    ctx.strokeStyle = ring % 2 ? '#7F062B' : '#EF174C'
    ctx.lineWidth = 4 - ring * 0.6
    ctx.beginPath()
    ctx.ellipse(0, 0, portalWidth + ring * 6, portalHeight + ring * 8, 0, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.globalAlpha = 1

  if (!emerging) {
    drawAvatarOfEmptiness(ctx, 0, 0, size * (0.54 + centered * 0.12), elapsed, 1, false)
  } else {
    const stage = getAvatarEmergenceStage(elapsed)
    const bodyY = r * (1.35 * (1 - crawl))
    // A headless torso pushes up first; the arms then tear out on alternating beats.
    const torso = ctx.createLinearGradient(0, bodyY - r * 0.65, 0, bodyY + r * 1.34)
    torso.addColorStop(0, '#170812')
    torso.addColorStop(0.48, '#05040B')
    torso.addColorStop(1, '#020207')
    ctx.fillStyle = torso
    ctx.strokeStyle = '#64112F'
    ctx.lineWidth = Math.max(3, r * 0.04)
    ctx.beginPath()
    ctx.moveTo(0, bodyY - r * 0.7)
    ctx.quadraticCurveTo(r * 0.48, bodyY - r * 0.4, r * 0.42, bodyY + r * 0.22)
    ctx.lineTo(r * 0.25, bodyY + r * 1.1)
    ctx.lineTo(0, bodyY + r * 1.38)
    ctx.lineTo(-r * 0.25, bodyY + r * 1.1)
    ctx.lineTo(-r * 0.42, bodyY + r * 0.22)
    ctx.quadraticCurveTo(-r * 0.48, bodyY - r * 0.4, 0, bodyY - r * 0.7)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    for (const side of [-1, 1]) {
      ctx.strokeStyle = side < 0 ? '#9F1239' : '#0E7490'
      ctx.globalAlpha = 0.74
      ctx.lineWidth = Math.max(3, r * 0.035)
      ctx.beginPath()
      ctx.moveTo(side * r * 0.14, bodyY - r * 0.42)
      ctx.bezierCurveTo(side * r * 0.34, bodyY + r * 0.04,
        side * r * 0.08, bodyY + r * 0.42, side * r * 0.24, bodyY + r * 0.92)
      ctx.stroke()
    }
    ctx.globalAlpha = 1

    if (crawl < 0.98) {
      ctx.strokeStyle = '#EE174C'
      ctx.shadowColor = '#F43F5E'
      ctx.shadowBlur = 18
      ctx.lineWidth = 7
      ctx.beginPath()
      ctx.ellipse(0, 0, portalWidth, portalHeight, 0, 0, Math.PI)
      ctx.stroke()
      ctx.shadowBlur = 0
    }

    drawEmergingArm(ctx, r, bodyY, -1, stage.firstArm)
    drawEmergingArm(ctx, r, bodyY, 1, stage.secondArm)
    drawFallingHead(ctx, r, bodyY, elapsed, stage.headDrop, stage.faceFormation)

    if (stage.fullForm > 0) {
      ctx.save()
      ctx.globalAlpha = stage.fullForm
      drawAvatarOfEmptiness(ctx, 0, bodyY, size, elapsed, 2, false)
      ctx.restore()
    }
  }

  if (screamTime >= 0 && screamTime < 1.8) {
    for (let wave = 0; wave < 3; wave++) {
      const age = screamTime - wave * 0.18
      if (age < 0 || age > 1.2) continue
      ctx.globalAlpha = (1 - age / 1.2) * 0.7
      ctx.strokeStyle = wave % 2 ? '#F8FAFC' : '#FB4069'
      ctx.lineWidth = 5 * (1 - age / 1.3)
      ctx.beginPath()
      ctx.ellipse(0, -r * 0.18, r * (0.15 + age * 2.4), r * (0.1 + age * 1.8), 0, 0, Math.PI * 2)
      ctx.stroke()
    }
  }
  ctx.restore()
}
