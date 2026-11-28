import type { EnemyProjectile } from './Enemy'

/** Visual bounds match the projectile's collision radius, with a faint trail outside it. */
export function drawAvatarProjectile(
  ctx: CanvasRenderingContext2D,
  projectile: EnemyProjectile,
  x: number,
  y: number
): void {
  const radius = Math.max(3, projectile.width / 2)
  const angle = Math.atan2(projectile.direction.y, projectile.direction.x)
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.fillStyle = projectile.color
  ctx.strokeStyle = '#F8FAFC'
  ctx.lineWidth = 1
  ctx.shadowColor = projectile.color
  ctx.shadowBlur = projectile.avatarVisual === 'planet' ? 14 : 8
  ctx.globalAlpha *= 0.28
  ctx.beginPath()
  ctx.moveTo(-radius * 4.5, 0)
  ctx.quadraticCurveTo(-radius, -radius, radius * 0.4, 0)
  ctx.quadraticCurveTo(-radius, radius, -radius * 4.5, 0)
  ctx.fill()
  ctx.globalAlpha /= 0.28
  if (projectile.avatarVisual === 'star') {
    ctx.rotate(projectile.lifetime * 0.65)
    ctx.beginPath()
    for (let tip = 0; tip < 16; tip++) {
      const theta = tip * Math.PI / 8
      const length = radius * (tip % 2 ? 0.24 : tip % 4 ? 0.64 : 1)
      if (tip === 0) ctx.moveTo(Math.cos(theta) * length, Math.sin(theta) * length)
      else ctx.lineTo(Math.cos(theta) * length, Math.sin(theta) * length)
    }
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  } else if (projectile.avatarVisual === 'ice') {
    ctx.beginPath()
    ctx.moveTo(radius, 0)
    ctx.lineTo(-radius * 0.55, -radius * 0.5)
    ctx.lineTo(-radius, 0)
    ctx.lineTo(-radius * 0.55, radius * 0.5)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  } else if (projectile.avatarVisual === 'planet') {
    const surface = ctx.createRadialGradient(-radius * 0.3, -radius * 0.3, 0, 0, 0, radius)
    surface.addColorStop(0, '#FDE68A')
    surface.addColorStop(0.28, projectile.color)
    surface.addColorStop(1, '#292524')
    ctx.fillStyle = surface
    ctx.beginPath()
    ctx.arc(0, 0, radius, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#FFEDD5'
    ctx.lineWidth = Math.max(1, radius * 0.035)
    for (let crack = 0; crack < 5; crack++) {
      ctx.save()
      ctx.rotate(crack * Math.PI * 0.4)
      ctx.beginPath()
      ctx.moveTo(radius * 0.12, 0)
      ctx.lineTo(radius * 0.48, radius * 0.12)
      ctx.lineTo(radius * 0.62, -radius * 0.12)
      ctx.lineTo(radius * 0.95, 0)
      ctx.stroke()
      ctx.restore()
    }
  } else if (projectile.avatarVisual === 'hand') {
    // Four long fingers point along the flight path rather than reading as orbs.
    ctx.fillStyle = '#EDE9FE'
    ctx.beginPath()
    ctx.ellipse(-radius * 0.15, 0, radius * 0.6, radius * 0.52, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = projectile.color
    ctx.lineWidth = Math.max(2, radius * 0.19)
    for (let finger = 0; finger < 4; finger++) {
      const offset = (finger - 1.5) * radius * 0.25
      ctx.beginPath()
      ctx.moveTo(-radius * 0.1, offset)
      ctx.quadraticCurveTo(radius * 0.7, offset * 1.2, radius * (0.85 - Math.abs(finger - 1.5) * 0.15), offset * 0.55)
      ctx.stroke()
    }
  } else if (projectile.avatarVisual === 'shadow') {
    ctx.shadowColor = '#E11D48'
    ctx.shadowBlur = 15
    ctx.fillStyle = '#030106'
    ctx.strokeStyle = '#F43F5E'
    ctx.lineWidth = Math.max(1.5, radius * 0.22)
    ctx.beginPath()
    for (let point = 0; point < 10; point++) {
      const theta = point * Math.PI * 2 / 10
      const reach = radius * (point % 2 === 0 ? 1.25 : 0.58)
      const px = Math.cos(theta) * reach
      const py = Math.sin(theta) * reach
      if (point === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#E11D48'
    ctx.beginPath()
    ctx.ellipse(radius * 0.08, 0, radius * 0.32, radius * 0.18, 0, 0, Math.PI * 2)
    ctx.fill()
  } else {
    ctx.beginPath()
    ctx.ellipse(0, 0, radius, radius * (projectile.avatarVisual === 'blood' ? 0.82 : 0.42), 0, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.shadowBlur = 0
  ctx.fillStyle = '#FFFFFF'
  ctx.beginPath()
  ctx.arc(0, 0, Math.max(1, radius * 0.17), 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}
