import {
  AVATAR_CUTSCENE_CRAWL_START_SECONDS,
  AVATAR_CUTSCENE_SCREAM_SECONDS,
  getAvatarCrawlProgress,
  getAvatarRiftCenteringProgress
} from '../../config/arenas'
import { drawAvatarOfEmptiness } from './NamelessDeity'

/** A fixed-orientation rift, grasping arms, unfolding body, then the completed scream. */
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
    // Clip the body into the opening while the hands brace against its edges.
    const bodyY = r * (1.35 * (1 - crawl))
    ctx.save()
    ctx.beginPath()
    ctx.rect(-r * 3, -r * 3, r * 6, r * (3.05 + crawl * 2.5))
    ctx.clip()
    ctx.translate(0, bodyY)
    ctx.scale(0.45 + crawl * 0.55, 0.62 + crawl * 0.38)
    drawAvatarOfEmptiness(ctx, 0, 0, size, elapsed, 2, false)
    ctx.restore()

    if (crawl < 0.98) {
      const grip = Math.sin(Math.min(1, crawl * 3) * Math.PI / 2)
      for (const side of [-1, 1]) {
        const handX = side * r * (0.6 + grip * 0.7)
        const handY = r * (0.3 - grip * 0.55) + Math.sin(elapsed * 2 + side) * 4
        ctx.lineCap = 'round'
        ctx.strokeStyle = '#140811'
        ctx.lineWidth = r * 0.16
        ctx.beginPath()
        ctx.moveTo(side * r * 0.2, bodyY)
        ctx.quadraticCurveTo(side * r * 0.9, handY + r * 0.7, handX, handY)
        ctx.stroke()
        ctx.strokeStyle = '#A32249'
        ctx.lineWidth = 2
        ctx.stroke()
        for (let finger = 0; finger < 4; finger++) {
          ctx.strokeStyle = finger % 2 ? '#C0B9BF' : '#6D5268'
          ctx.lineWidth = 3.5
          ctx.beginPath()
          ctx.moveTo(handX, handY + finger * 5)
          ctx.quadraticCurveTo(
            handX + side * r * 0.22, handY - r * 0.14 + finger * 5,
            handX + side * r * 0.16, handY + r * 0.1 + finger * 5
          )
          ctx.stroke()
        }
      }
      // The lower rim hides the body still inside the rift.
      ctx.strokeStyle = '#EE174C'
      ctx.lineWidth = 7
      ctx.beginPath()
      ctx.ellipse(0, 0, portalWidth, portalHeight, 0, 0, Math.PI)
      ctx.stroke()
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
