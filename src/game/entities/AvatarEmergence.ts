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

const AVATAR_ARM_RIP_PROGRESS = 0.82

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

/** Return each arm once its claws have punched through the rift edge. */
export function getAvatarArmRipEvents(
  elapsed: number,
  alreadyPlayed: readonly [boolean, boolean]
): Array<0 | 1> {
  const stage = getAvatarEmergenceStage(elapsed)
  const progress = [stage.firstArm, stage.secondArm] as const
  return progress.flatMap((value, index) =>
    value >= AVATAR_ARM_RIP_PROGRESS && !alreadyPlayed[index] ? [index as 0 | 1] : []
  )
}

function drawEmergingArm(
  ctx: CanvasRenderingContext2D,
  radius: number,
  bodyY: number,
  side: -1 | 1,
  progress: number
): void {
  if (progress <= 0) return
  // The arm starts inside the opening, then drops and pulls sideways until
  // its claws clear the lower rim of the rift.
  const offsetX = -side * radius * 0.55 * (1 - progress)
  const armY = bodyY - radius * 0.9 * (1 - progress)
  drawAvatarArm(ctx, offsetX, armY, radius * 2, side, false, progress)

  const burst = Math.max(0, 1 - Math.abs(progress - AVATAR_ARM_RIP_PROGRESS) / 0.18)
  if (burst <= 0) return
  const handX = side * radius * 0.26
  const handY = bodyY - radius * 0.03
  ctx.save()
  ctx.globalAlpha = burst * 0.82
  ctx.strokeStyle = '#FF315A'
  ctx.lineWidth = Math.max(2, radius * 0.022)
  for (let ray = 0; ray < 6; ray++) {
    const angle = -Math.PI * 0.8 + ray * Math.PI * 0.32
    const inner = radius * (0.06 + (ray % 2) * 0.035)
    const outer = radius * (0.2 + (ray % 3) * 0.055)
    ctx.beginPath()
    ctx.moveTo(handX + Math.cos(angle) * inner, handY + Math.sin(angle) * inner)
    ctx.lineTo(handX + Math.cos(angle) * outer, handY + Math.sin(angle) * outer)
    ctx.stroke()
  }
  ctx.fillStyle = '#E11D48'
  for (let drop = 0; drop < 4; drop++) {
    const drift = radius * (0.04 + drop * 0.025)
    ctx.beginPath()
    ctx.ellipse(
      handX + side * drift * (drop % 2 ? 1 : -0.35),
      handY + drift * (0.9 + drop * 0.25),
      radius * (0.018 + (drop % 2) * 0.008),
      radius * (0.035 + (drop % 3) * 0.008),
      side * 0.24,
      0,
      Math.PI * 2
    )
    ctx.fill()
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

    // Keep the portions still inside the opening behind its dark surface.
    // The Avatar's torso is drawn afterward, in front of the portal lip.
    ctx.fillStyle = '#030207'
    ctx.beginPath()
    ctx.ellipse(0, 0, portalWidth, portalHeight, 0, 0, Math.PI * 2)
    ctx.fill()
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
