import {
  AVATAR_CUTSCENE_CRAWL_START_SECONDS,
  AVATAR_CUTSCENE_SCREAM_SECONDS,
  getAvatarCrawlProgress,
  getAvatarRiftCenteringProgress
} from '../../config/arenas'
import {
  drawAvatarArm,
  drawAvatarHead,
  drawAvatarLowerLimb,
  drawAvatarOfEmptiness,
  drawAvatarTorso,
  drawAvatarWing
} from './NamelessDeity'

export interface AvatarEmergenceStage {
  firstArm: number
  secondArm: number
  wings: [number, number]
  lowerLimbs: number[]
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
    wings: [
      easeProgress(2.9, 3.8, emergenceTime),
      easeProgress(3.35, 4.25, emergenceTime)
    ],
    lowerLimbs: Array.from({ length: 6 }, (_, limb) => {
      const start = 2.55 + limb * 0.13
      return easeProgress(start, start + 0.82, emergenceTime)
    }),
    headDrop: easeProgress(4.45, 5.35, emergenceTime),
    faceFormation: easeProgress(5.3, 6.12, emergenceTime),
    fullForm: easeProgress(6.2, 6.95, emergenceTime)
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
  const offsetX = -side * radius * 1.35 * (1 - progress)
  drawAvatarArm(ctx, offsetX, bodyY, radius * 2, side, false, progress)

  const burst = Math.max(0, 1 - progress / 0.25)
  if (burst <= 0) return
  const handX = offsetX + side * radius * 1.7
  const handY = bodyY + radius * 0.25
  ctx.save()
  ctx.globalAlpha = burst * 0.8
  ctx.strokeStyle = side < 0 ? '#FDA4AF' : '#CFFAFE'
  ctx.lineWidth = Math.max(2, radius * 0.018)
  for (let ray = 0; ray < 7; ray++) {
    const angle = (ray / 7) * Math.PI * 2
    ctx.beginPath()
    ctx.moveTo(handX + Math.cos(angle) * radius * 0.2, handY + Math.sin(angle) * radius * 0.14)
    ctx.lineTo(handX + Math.cos(angle) * radius * (0.38 + burst * 0.2),
      handY + Math.sin(angle) * radius * (0.3 + burst * 0.16))
    ctx.stroke()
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
  const headOffsetY = (centerY - radius * 1.5) * (1 - dropProgress)
  drawAvatarHead(ctx, 0, headOffsetY, radius * 2, elapsed, false, faceProgress)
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
    // Reveal each actual sprite component independently, keeping the same
    // silhouette and detailing used by the Avatar during the fight.
    for (const side of [-1, 1] as const) {
      const index = side < 0 ? 0 : 1
      const extension = stage.wings[index]
      const offsetX = -side * r * 1.55 * (1 - extension)
      drawAvatarWing(ctx, offsetX, bodyY, size, side, false, extension)
    }
    drawEmergingArm(ctx, r, bodyY, -1, stage.firstArm)
    drawEmergingArm(ctx, r, bodyY, 1, stage.secondArm)
    drawAvatarTorso(ctx, 0, bodyY, size, false)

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

    drawFallingHead(ctx, r, bodyY, elapsed, stage.headDrop, stage.faceFormation)
    for (let limb = 0; limb < stage.lowerLimbs.length; limb++) {
      drawAvatarLowerLimb(ctx, 0, bodyY, size, limb, false, stage.lowerLimbs[limb])
    }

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
