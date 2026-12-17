import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '../../ui/Button'
import { useAudio } from '../../../context/AudioContext'
import {
  type CrateDropEntry,
  type GearRarity,
  RARITY_META,
  type SupplyCrateTier
} from '../../../services/shop'

export interface CrateOpeningPayload {
  key: number
  crate: SupplyCrateTier
  drops: CrateDropEntry[]
  highestRarity: GearRarity
  hasCelestial?: boolean
  hasMythic: boolean
  hasLegendary: boolean
}

interface CrateOpeningOverlayProps {
  payload: CrateOpeningPayload | null
  balance: number
  onClose: () => void
  onOpenMore: (crateId: string, count: number) => void
  onNavigateArmory: (tab: 'inventory' | 'forge') => void
}

type CratePhase = 'charging' | 'cracking' | 'burst' | 'reveal'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  alpha: number
  decay: number
  color: string
  isStar?: boolean
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerR: number,
  innerR: number,
  rot: number
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rot)
  ctx.beginPath()
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR
    const angle = (i * Math.PI) / 4
    const px = Math.cos(angle) * r
    const py = Math.sin(angle) * r
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function computeWeaponDps(damage: number, cooldownSeconds: number): string {
  if (cooldownSeconds <= 0) return `${damage}/tick`
  return `${(damage / cooldownSeconds).toFixed(1)} DPS`
}

export function CrateOpeningOverlay({
  payload,
  balance,
  onClose,
  onOpenMore,
  onNavigateArmory
}: CrateOpeningOverlayProps) {
  const { playSound } = useAudio()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [phase, setPhase] = useState<CratePhase>('charging')
  const [cycle, setCycle] = useState(0)
  const phaseRef = useRef<CratePhase>('charging')
  const phaseStartRef = useRef<number>(0)
  const burstSpawnedRef = useRef<boolean>(false)
  const particlesRef = useRef<Particle[]>([])

  const startSequence = useCallback(() => {
    if (!payload) return
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    particlesRef.current = []
    burstSpawnedRef.current = false
    phaseStartRef.current = performance.now()

    if (prefersReduced) {
      phaseRef.current = 'reveal'
      setPhase('reveal')
      playSound(payload.hasCelestial || payload.hasMythic ? 'levelup' : 'coin')
      return
    }

    phaseRef.current = 'charging'
    setPhase('charging')
    setCycle((c) => c + 1)
    playSound('wave')
  }, [payload, playSound])

  useEffect(() => {
    if (!payload) return
    startSequence()
  }, [payload, startSequence])

  useEffect(() => {
    if (!payload) return
    if (phaseRef.current === 'reveal') return

    const isExotic = Boolean(payload.hasCelestial || payload.highestRarity === 'celestial')

    if (isExotic) {
      const crackDelay = 520
      const burstDelay = 1420
      const revealDelay = 2720

      const tCrack = window.setTimeout(() => {
        phaseRef.current = 'cracking'
        phaseStartRef.current = performance.now()
        setPhase('cracking')
        playSound('ice_shatter')
      }, crackDelay)

      const tBurst = window.setTimeout(() => {
        phaseRef.current = 'burst'
        phaseStartRef.current = performance.now()
        setPhase('burst')
        playSound('orbital_strike')
        playSound('levelup')
      }, burstDelay)

      const tReveal = window.setTimeout(() => {
        phaseRef.current = 'reveal'
        phaseStartRef.current = performance.now()
        setPhase('reveal')
        playSound('levelup')
      }, revealDelay)

      return () => {
        window.clearTimeout(tCrack)
        window.clearTimeout(tBurst)
        window.clearTimeout(tReveal)
      }
    }

    const burstDelay = 620
    const revealDelay = payload.hasMythic ? 1580 : 1120

    const tBurst = window.setTimeout(() => {
      phaseRef.current = 'burst'
      phaseStartRef.current = performance.now()
      setPhase('burst')
      playSound(payload.hasMythic ? 'levelup' : 'explosion')
    }, burstDelay)

    const tReveal = window.setTimeout(() => {
      phaseRef.current = 'reveal'
      phaseStartRef.current = performance.now()
      setPhase('reveal')
      playSound(payload.hasMythic || payload.hasLegendary ? 'levelup' : 'coin')
    }, revealDelay)

    return () => {
      window.clearTimeout(tBurst)
      window.clearTimeout(tReveal)
    }
  }, [payload, cycle, playSound])

  const skipToReveal = useCallback(() => {
    if (!payload) return
    phaseRef.current = 'reveal'
    phaseStartRef.current = performance.now()
    setPhase('reveal')
    playSound(payload.hasCelestial || payload.hasMythic || payload.hasLegendary ? 'levelup' : 'coin')
  }, [payload, playSound])

  useEffect(() => {
    if (!payload) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (phaseRef.current !== 'reveal') skipToReveal()
        else onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [payload, onClose, skipToReveal])

  useEffect(() => {
    if (!payload) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const isCelestial = Boolean(payload.hasCelestial || payload.highestRarity === 'celestial')
    const isMythic = !isCelestial && payload.hasMythic
    const highestColor = RARITY_META[payload.highestRarity].color
    const crateColor = payload.crate.accentColor

    let rafId = 0
    let lastTime = performance.now()

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000))
      lastTime = now

      const rect = canvas.getBoundingClientRect()
      const w = Math.max(300, Math.floor(rect.width))
      const h = Math.max(190, Math.floor(rect.height))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }

      const cx = w / 2
      const cy = h / 2
      const curPhase = phaseRef.current
      const elapsed = (now - phaseStartRef.current) / 1000

      ctx.clearRect(0, 0, w, h)

      const crateAnchorY = isCelestial ? Math.min(h - 46, cy + 44) : cy

      // Ambient radial aura
      const auraCenterY = isCelestial && curPhase !== 'charging' ? crateAnchorY - 22 : cy
      const auraRadius =
        curPhase === 'burst'
          ? isCelestial
            ? 310
            : isMythic
              ? 260
              : 185
          : curPhase === 'cracking'
            ? 180
            : curPhase === 'reveal'
              ? isCelestial
                ? 240
                : isMythic
                  ? 220
                  : 150
              : 115
      const grad = ctx.createRadialGradient(cx, auraCenterY, 8, cx, auraCenterY, auraRadius)
      if (isCelestial && curPhase !== 'charging') {
        grad.addColorStop(0, 'rgba(103, 232, 249, 0.56)')
        grad.addColorStop(0.45, 'rgba(232, 121, 249, 0.28)')
        grad.addColorStop(0.75, 'rgba(253, 224, 71, 0.16)')
        grad.addColorStop(1, 'rgba(11, 15, 25, 0)')
      } else if (isMythic && curPhase !== 'charging') {
        grad.addColorStop(0, 'rgba(255, 46, 99, 0.45)')
        grad.addColorStop(0.45, 'rgba(255, 215, 0, 0.2)')
        grad.addColorStop(1, 'rgba(11, 15, 25, 0)')
      } else {
        const rgbGlow = curPhase === 'charging' ? crateColor : highestColor
        ctx.save()
        ctx.globalAlpha = 0.26
        ctx.fillStyle = rgbGlow
        ctx.beginPath()
        ctx.arc(cx, cy, auraRadius * 0.65, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
        grad.addColorStop(0, 'rgba(56, 189, 248, 0.2)')
        grad.addColorStop(1, 'rgba(11, 15, 25, 0)')
      }
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, w, h)

      const drawExoticCrackedCrate = (
        x: number,
        y: number,
        shakeX: number,
        shakeY: number,
        tilt: number,
        crackIntensity: number,
        lidOpen: number
      ) => {
        const boxW = 84
        const boxH = 66
        const halfW = boxW / 2
        const lidH = 22
        const topY = -boxH / 2
        const seamY = topY + lidH

        ctx.save()
        ctx.translate(x + shakeX, y + shakeY)
        ctx.rotate(tilt)

        // Internal Exotic glow spilling out of the top as lid opens
        if (lidOpen > 0.01) {
          const coreGlow = ctx.createRadialGradient(0, seamY, 2, 0, seamY - 6, 48)
          coreGlow.addColorStop(0, 'rgba(255, 255, 255, 0.95)')
          coreGlow.addColorStop(0.35, 'rgba(103, 232, 249, 0.85)')
          coreGlow.addColorStop(0.7, 'rgba(232, 121, 249, 0.45)')
          coreGlow.addColorStop(1, 'rgba(103, 232, 249, 0)')
          ctx.save()
          ctx.globalAlpha = Math.min(1, lidOpen * 1.4)
          ctx.fillStyle = coreGlow
          ctx.beginPath()
          ctx.arc(0, seamY - 4, 48, 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()
        }

        // Lower Crate Body
        ctx.fillStyle = '#0F172A'
        ctx.strokeStyle = '#67E8F9'
        ctx.lineWidth = 2.8
        ctx.beginPath()
        ctx.roundRect(-halfW, seamY, boxW, boxH - lidH, [2, 2, 10, 10])
        ctx.fill()
        ctx.stroke()

        // Glowing fissures across lower crate body
        if (crackIntensity > 0) {
          ctx.save()
          ctx.lineCap = 'round'
          ctx.globalAlpha = Math.min(1, crackIntensity)
          ctx.shadowColor = '#67E8F9'
          ctx.shadowBlur = 10 + crackIntensity * 8

          const fractures: Array<[number, number, number, number, string]> = [
            [-4, seamY + 2, -16, seamY + 18, '#67E8F9'],
            [-16, seamY + 18, -28, seamY + 27, '#E879F9'],
            [-16, seamY + 18, -9, seamY + 36, '#FDE047'],
            [6, seamY + 2, 18, seamY + 15, '#E879F9'],
            [18, seamY + 15, 31, seamY + 24, '#67E8F9'],
            [18, seamY + 15, 11, seamY + 38, '#FDE047'],
            [0, seamY + 4, 2, seamY + 32, '#FFFFFF']
          ]
          for (const [x1, y1, x2, y2, col] of fractures) {
            ctx.strokeStyle = col
            ctx.lineWidth = 1.6 + crackIntensity * 1.4
            ctx.beginPath()
            ctx.moveTo(x1, y1)
            ctx.lineTo(x2, y2)
            ctx.stroke()
          }
          ctx.restore()
        }

        // Split Left & Right Lid Flaps (hinge outward from upper corners as crate cracks open)
        for (const side of [-1, 1] as const) {
          ctx.save()
          const hingeX = side * halfW
          const hingeY = seamY
          ctx.translate(hingeX, hingeY)
          ctx.rotate(side * lidOpen * 1.28)
          ctx.translate(side * -Math.min(8, lidOpen * 6), -lidOpen * 5)

          ctx.fillStyle = '#111827'
          ctx.strokeStyle = lidOpen > 0.2 ? '#E879F9' : '#67E8F9'
          ctx.lineWidth = 2.6
          ctx.beginPath()
          if (side === -1) {
            ctx.moveTo(0, 0)
            ctx.lineTo(halfW - 1, 0)
            ctx.lineTo(halfW - 5, -lidH * 0.52)
            ctx.lineTo(halfW, -lidH)
            ctx.lineTo(6, -lidH)
            ctx.quadraticCurveTo(0, -lidH, 0, -lidH + 6)
            ctx.closePath()
          } else {
            ctx.moveTo(0, 0)
            ctx.lineTo(-(halfW - 1), 0)
            ctx.lineTo(-(halfW - 5), -lidH * 0.52)
            ctx.lineTo(-halfW, -lidH)
            ctx.lineTo(-6, -lidH)
            ctx.quadraticCurveTo(0, -lidH, 0, -lidH + 6)
            ctx.closePath()
          }
          ctx.fill()
          ctx.stroke()

          // Glowing crack edge on each lid half
          if (crackIntensity > 0) {
            ctx.strokeStyle = side === -1 ? '#67E8F9' : '#FDE047'
            ctx.lineWidth = 2
            ctx.globalAlpha = Math.min(1, crackIntensity)
            ctx.beginPath()
            ctx.moveTo(side * -(halfW - 3), -2)
            ctx.lineTo(side * -(halfW * 0.55), -lidH * 0.6)
            ctx.stroke()
          }
          ctx.restore()
        }

        ctx.restore()
      }

      const drawExoticTopRay = (originX: number, originY: number, intensity: number, expandProgress: number) => {
        const reach = Math.min(1, expandProgress * 2.4)
        const topY = originY - (originY + 12) * reach
        const flicker = 1 + Math.sin(now * 0.032) * 0.09
        const baseHalf = 14
        const topHalf = (42 + expandProgress * 28) * flicker

        ctx.save()
        ctx.globalCompositeOperation = 'lighter'

        // Wide outer prismatic Exotic aura column (Cyan -> Fuchsia -> Gold edge shimmer)
        const outerGrad = ctx.createLinearGradient(originX - topHalf * 1.45, 0, originX + topHalf * 1.45, 0)
        outerGrad.addColorStop(0, 'rgba(103, 232, 249, 0)')
        outerGrad.addColorStop(0.22, `rgba(232, 121, 249, ${0.34 * intensity})`)
        outerGrad.addColorStop(0.5, `rgba(103, 232, 249, ${0.58 * intensity})`)
        outerGrad.addColorStop(0.78, `rgba(253, 224, 71, ${0.34 * intensity})`)
        outerGrad.addColorStop(1, 'rgba(232, 121, 249, 0)')

        ctx.fillStyle = outerGrad
        ctx.beginPath()
        ctx.moveTo(originX - baseHalf * 1.35, originY)
        ctx.lineTo(originX - topHalf * 1.45, topY)
        ctx.lineTo(originX + topHalf * 1.45, topY)
        ctx.lineTo(originX + baseHalf * 1.35, originY)
        ctx.closePath()
        ctx.fill()

        // Mid prismatic shaft
        const midGrad = ctx.createLinearGradient(originX - topHalf * 0.8, 0, originX + topHalf * 0.8, 0)
        midGrad.addColorStop(0, 'rgba(232, 121, 249, 0)')
        midGrad.addColorStop(0.25, `rgba(103, 232, 249, ${0.75 * intensity})`)
        midGrad.addColorStop(0.5, `rgba(236, 254, 255, ${0.92 * intensity})`)
        midGrad.addColorStop(0.75, `rgba(232, 121, 249, ${0.72 * intensity})`)
        midGrad.addColorStop(1, 'rgba(253, 224, 71, 0)')

        ctx.fillStyle = midGrad
        ctx.beginPath()
        ctx.moveTo(originX - baseHalf * 0.85, originY)
        ctx.lineTo(originX - topHalf * 0.8, topY)
        ctx.lineTo(originX + topHalf * 0.8, topY)
        ctx.lineTo(originX + baseHalf * 0.85, originY)
        ctx.closePath()
        ctx.fill()

        // Blinding white-cyan inner ray core
        const coreWidthBase = 7 * intensity
        const coreWidthTop = 18 * flicker * intensity
        ctx.fillStyle = `rgba(255, 255, 255, ${0.92 * intensity})`
        ctx.beginPath()
        ctx.moveTo(originX - coreWidthBase, originY)
        ctx.lineTo(originX - coreWidthTop, topY)
        ctx.lineTo(originX + coreWidthTop, topY)
        ctx.lineTo(originX + coreWidthBase, originY)
        ctx.closePath()
        ctx.fill()

        // Ascending prism speed streaks inside the vertical ray
        for (let s = 0; s < 7; s++) {
          const cyclePos = ((now * 0.0022 + s * 0.143) % 1)
          const sy = originY - cyclePos * (originY - topY)
          const spreadFactor = 0.25 + cyclePos * 0.75
          const sx = originX + Math.sin(s * 2.1 + now * 0.004) * topHalf * 0.55 * spreadFactor
          const streakLen = 18 + (s % 3) * 12
          ctx.strokeStyle =
            s % 3 === 0 ? '#67E8F9' : s % 3 === 1 ? '#E879F9' : '#FDE047'
          ctx.globalAlpha = intensity * (1 - cyclePos * 0.65)
          ctx.lineWidth = 2.2
          ctx.beginPath()
          ctx.moveTo(sx, sy)
          ctx.lineTo(sx, Math.max(topY, sy - streakLen))
          ctx.stroke()
        }

        // Intense horizontal flare at the crate opening mouth
        const flareW = 90 * intensity * flicker
        const flareGrad = ctx.createRadialGradient(originX, originY, 2, originX, originY, flareW)
        flareGrad.addColorStop(0, `rgba(255, 255, 255, ${0.95 * intensity})`)
        flareGrad.addColorStop(0.35, `rgba(103, 232, 249, ${0.75 * intensity})`)
        flareGrad.addColorStop(0.7, `rgba(232, 121, 249, ${0.35 * intensity})`)
        flareGrad.addColorStop(1, 'rgba(0, 0, 0, 0)')
        ctx.fillStyle = flareGrad
        ctx.beginPath()
        ctx.ellipse(originX, originY, flareW, 20 * intensity, 0, 0, Math.PI * 2)
        ctx.fill()

        ctx.restore()
      }

      if (curPhase === 'charging') {
        if (isCelestial) {
          const shake = Math.sin(now * 0.085) * (2.5 + elapsed * 8)
          const tilt = Math.sin(now * 0.06) * 0.07
          drawExoticCrackedCrate(cx, crateAnchorY, shake, Math.cos(now * 0.09) * 2, tilt, elapsed * 0.9, 0)

          if (Math.random() < 0.85) {
            const ang = Math.random() * Math.PI * 2
            const dist = 85 + Math.random() * 60
            particlesRef.current.push({
              x: cx + Math.cos(ang) * dist,
              y: crateAnchorY + Math.sin(ang) * dist,
              vx: -Math.cos(ang) * 165,
              vy: -Math.sin(ang) * 165,
              size: 2.5 + Math.random() * 2.5,
              alpha: 0.95,
              decay: 1.8,
              color: Math.random() < 0.5 ? '#67E8F9' : Math.random() < 0.5 ? '#E879F9' : '#FDE047',
              isStar: true
            })
          }
        } else {
          const shake = Math.sin(now * 0.08) * (3 + elapsed * 7)
          const tilt = Math.sin(now * 0.06) * 0.09
          const boxW = 76
          const boxH = 68

          ctx.save()
          ctx.translate(cx + shake, cy + Math.cos(now * 0.09) * 2)
          ctx.rotate(tilt)
          ctx.fillStyle = '#111827'
          ctx.strokeStyle = isMythic ? '#FF2E63' : crateColor
          ctx.lineWidth = 3
          ctx.beginPath()
          ctx.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, 10)
          ctx.fill()
          ctx.stroke()

          // Glowing crate core seam
          ctx.strokeStyle = isMythic ? '#FFD700' : '#00F0FF'
          ctx.lineWidth = 2.5
          ctx.beginPath()
          ctx.moveTo(-boxW / 2 + 6, -6)
          ctx.lineTo(boxW / 2 - 6, -6)
          ctx.stroke()

          ctx.fillStyle = isMythic ? '#FF2E63' : crateColor
          ctx.beginPath()
          ctx.arc(0, -6, 8 + Math.sin(now * 0.03) * 2, 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()

          if (Math.random() < 0.75) {
            const ang = Math.random() * Math.PI * 2
            const dist = 80 + Math.random() * 65
            particlesRef.current.push({
              x: cx + Math.cos(ang) * dist,
              y: cy + Math.sin(ang) * dist,
              vx: -Math.cos(ang) * 140,
              vy: -Math.sin(ang) * 140,
              size: 2.5 + Math.random() * 2.5,
              alpha: 0.9,
              decay: 1.7,
              color: crateColor
            })
          }
        }
      } else if (curPhase === 'cracking') {
        // Exotic custom beat: crate fractures violently and cracks open along the top seam
        const crackDur = 0.9
        const p = Math.min(1, elapsed / crackDur)
        const lidOpen = p < 0.45 ? 0.06 * (p / 0.45) : 0.06 + ((p - 0.45) / 0.55) * 0.62
        const shakeAmp = p < 0.55 ? 5 + p * 10 : Math.max(1.5, (1 - p) * 10)
        const shakeX = Math.sin(now * 0.14) * shakeAmp
        const shakeY = Math.cos(now * 0.17) * (shakeAmp * 0.45)
        const tilt = Math.sin(now * 0.09) * 0.08 * (1 - p * 0.4)

        // Pre-burst light slivers escaping through the widening top crack
        if (lidOpen > 0.12) {
          drawExoticTopRay(cx + shakeX * 0.3, crateAnchorY - 12, 0.28 + lidOpen * 0.45, lidOpen * 0.55)
        }

        drawExoticCrackedCrate(
          cx,
          crateAnchorY,
          shakeX,
          shakeY,
          tilt,
          0.45 + p * 0.9,
          lidOpen
        )

        // Sparks leaking upward out of the crack as it splits open
        if (Math.random() < 0.8) {
          particlesRef.current.push({
            x: cx + (Math.random() - 0.5) * 44,
            y: crateAnchorY - 14,
            vx: (Math.random() - 0.5) * 95,
            vy: -90 - Math.random() * 140,
            size: 2.2 + Math.random() * 2.4,
            alpha: 0.95,
            decay: 1.5,
            color: Math.random() < 0.45 ? '#67E8F9' : Math.random() < 0.5 ? '#E879F9' : '#FDE047',
            isStar: true
          })
        }
      } else if (curPhase === 'burst') {
        const isHigh = isCelestial || isMythic
        if (isCelestial) {
          const progress = Math.min(1, elapsed / 1.15)
          const mouthY = crateAnchorY - 14

          // Burst fountain of Exotic prism particles & stars shooting straight out the top
          if (!burstSpawnedRef.current) {
            burstSpawnedRef.current = true
            for (let i = 0; i < 95; i++) {
              const spreadAngle = -Math.PI / 2 + (Math.random() - 0.5) * 1.15
              const spd = 210 + Math.random() * 380
              particlesRef.current.push({
                x: cx + (Math.random() - 0.5) * 32,
                y: mouthY,
                vx: Math.cos(spreadAngle) * spd,
                vy: Math.sin(spreadAngle) * spd,
                size: 2.8 + Math.random() * 4.2,
                alpha: 1,
                decay: 0.72 + Math.random() * 0.4,
                color:
                  i % 4 === 0
                    ? '#67E8F9'
                    : i % 4 === 1
                      ? '#E879F9'
                      : i % 4 === 2
                        ? '#FDE047'
                        : '#FFFFFF',
                isStar: true
              })
            }
          }

          // Continuous upward prism embers streaming out of the top
          if (Math.random() < 0.85) {
            particlesRef.current.push({
              x: cx + (Math.random() - 0.5) * 44,
              y: mouthY,
              vx: (Math.random() - 0.5) * 110,
              vy: -240 - Math.random() * 240,
              size: 2.4 + Math.random() * 3,
              alpha: 0.95,
              decay: 1.15,
              color: Math.random() < 0.45 ? '#67E8F9' : Math.random() < 0.5 ? '#E879F9' : '#FDE047',
              isStar: true
            })
          }

          // Massive Exotic colored ray erupting out the top of the cracked crate
          drawExoticTopRay(cx, mouthY, 1.0, progress)

          // Cracked-open crate remains anchored at the base of the beam
          const recoilY = progress < 0.25 ? (1 - progress / 0.25) * 6 : 0
          drawExoticCrackedCrate(cx, crateAnchorY, 0, recoilY, 0, 1.25, 1.0)

          // Expanding shockwave rings from the crate mouth
          ctx.save()
          ctx.strokeStyle = '#67E8F9'
          ctx.lineWidth = 4
          ctx.globalAlpha = Math.max(0, 1 - progress)
          ctx.beginPath()
          ctx.ellipse(cx, mouthY, Math.max(16, progress * 220), Math.max(8, progress * 75), 0, 0, Math.PI * 2)
          ctx.stroke()
          ctx.strokeStyle = '#E879F9'
          ctx.lineWidth = 2.5
          ctx.beginPath()
          ctx.arc(cx, mouthY, Math.max(12, progress * 250), 0, Math.PI * 2)
          ctx.stroke()
          ctx.restore()
        } else {
          if (!burstSpawnedRef.current) {
            burstSpawnedRef.current = true
            const count = isMythic ? 95 : 45
            for (let i = 0; i < count; i++) {
              const ang = (i / count) * Math.PI * 2 + Math.random() * 0.25
              const spd = (isHigh ? 140 : 95) + Math.random() * (isHigh ? 320 : 190)
              particlesRef.current.push({
                x: cx,
                y: cy,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                size: isHigh ? 3 + Math.random() * 4.5 : 2 + Math.random() * 3.5,
                alpha: 1,
                decay: isHigh ? 0.85 + Math.random() * 0.45 : 1.2 + Math.random() * 0.6,
                color: isMythic
                  ? i % 3 === 0
                    ? '#FF2E63'
                    : i % 3 === 1
                      ? '#FFD700'
                      : '#FFE4E6'
                  : i % 2 === 0
                    ? highestColor
                    : '#FFFFFF',
                isStar: isHigh || i % 3 === 0
              })
            }
          }

          // Expanding shockwave ring
          const progress = Math.min(1, elapsed / (isHigh ? 0.98 : 0.5))
          ctx.save()
          ctx.strokeStyle = isMythic ? '#FF2E63' : highestColor
          ctx.lineWidth = isHigh ? 5 : 3.5
          ctx.globalAlpha = Math.max(0, 1 - progress)
          ctx.beginPath()
          ctx.arc(cx, cy, Math.max(12, progress * (isHigh ? 240 : 170)), 0, Math.PI * 2)
          ctx.stroke()
          ctx.restore()

          // Special Mythic Burst Ring Geometry
          if (isMythic) {
            const slashRadius = 55 + progress * 135
            for (let w = 0; w < 2; w++) {
              const sweep = elapsed * 7.5 + w * Math.PI
              ctx.save()
              ctx.globalAlpha = Math.max(0, 1 - progress * 0.55)
              ctx.fillStyle = w === 0 ? 'rgba(255, 46, 99, 0.82)' : 'rgba(255, 215, 0, 0.72)'
              ctx.beginPath()
              ctx.arc(cx, cy, slashRadius, sweep - 1.4, sweep + 1.4)
              ctx.arc(cx, cy, slashRadius * 0.62, sweep + 1.4, sweep - 1.4, true)
              ctx.closePath()
              ctx.fill()

              ctx.strokeStyle = '#FFE4E6'
              ctx.lineWidth = 3
              ctx.beginPath()
              ctx.arc(cx, cy, slashRadius, sweep - 1.4, sweep + 1.4)
              ctx.stroke()
              ctx.restore()
            }

            ctx.save()
            ctx.strokeStyle = '#FFD700'
            ctx.lineWidth = 2.2
            ctx.globalAlpha = Math.max(0.2, 1 - progress)
            for (let b = 0; b < 6; b++) {
              const ang = (b / 6) * Math.PI * 2 + elapsed * 3
              const r1 = 22
              const r2 = slashRadius * 1.15
              ctx.beginPath()
              ctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1)
              ctx.lineTo(
                cx + Math.cos(ang + 0.18) * ((r1 + r2) * 0.52),
                cy + Math.sin(ang + 0.18) * ((r1 + r2) * 0.52)
              )
              ctx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2)
              ctx.stroke()
            }
            ctx.restore()
          }
        }
      } else {
        // Reveal subtle ambient sparkle / Exotic lingering top ray or Mythic aura
        const isHigh = isCelestial || isMythic
        if (isCelestial) {
          const revealAnchorY = h - 28
          drawExoticTopRay(cx, revealAnchorY - 10, 0.45, 1)
          drawExoticCrackedCrate(cx, revealAnchorY + 6, 0, 0, 0, 0.9, 1.0)
        }
        if (Math.random() < (isHigh ? 0.55 : 0.2)) {
          particlesRef.current.push({
            x: cx + (Math.random() - 0.5) * (isCelestial ? 90 : w * 0.8),
            y: h - 10,
            vx: (Math.random() - 0.5) * 26,
            vy: -45 - Math.random() * 65,
            size: isHigh ? 3 + Math.random() * 2.5 : 2 + Math.random() * 2,
            alpha: 0.85,
            decay: 0.9,
            color: isCelestial
              ? Math.random() < 0.5
                ? '#67E8F9'
                : Math.random() < 0.5
                  ? '#E879F9'
                  : '#FDE047'
              : isMythic
                ? Math.random() < 0.65
                  ? '#FF2E63'
                  : '#FFD700'
                : highestColor,
            isStar: isHigh
          })
        }
      }

      // Render & step all particles
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i]
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.alpha -= p.decay * dt
        if (p.alpha <= 0) {
          particlesRef.current.splice(i, 1)
          continue
        }
        ctx.save()
        ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha))
        ctx.fillStyle = p.color
        if (p.isStar) {
          drawFourPointStar(ctx, p.x, p.y, p.size * 1.5, p.size * 0.55, now * 0.004 + i)
        } else {
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
      }

      rafId = requestAnimationFrame(renderFrame)
    }

    rafId = requestAnimationFrame(renderFrame)
    return () => cancelAnimationFrame(rafId)
  }, [payload, cycle])

  const summary = useMemo(() => {
    if (!payload) return null
    const newCount = payload.drops.filter((d) => d.isNewUnlock).length
    const fusableCount = payload.drops.filter((d) => d.newCount >= 2).length
    return { newCount, fusableCount }
  }, [payload])

  if (!payload) return null

  const { crate, drops, hasCelestial, hasMythic, highestRarity } = payload
  const isCelestialDrop = Boolean(hasCelestial || highestRarity === 'celestial')
  const isBatch = drops.length > 1
  const singleDrop = drops[0]
  const highestMeta = RARITY_META[highestRarity]
  const canOpenOne = balance >= crate.price
  const canOpenTen = balance >= crate.price * 10
  const hasAnyFusable = (summary?.fusableCount ?? 0) > 0

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={() => {
        if (phase === 'reveal') onClose()
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full ${
          isBatch ? 'max-w-4xl' : 'max-w-lg'
        } max-h-[92vh] my-auto flex flex-col overflow-hidden rounded-xl border bg-gray-900 shadow-2xl ${
          isCelestialDrop
            ? 'border-cyan-300 shadow-[0_0_54px_rgba(103,232,249,0.48)]'
            : hasMythic
              ? 'border-rose-500 shadow-[0_0_50px_rgba(255,46,99,0.45)]'
              : payload.hasLegendary
                ? 'border-hazard-gold shadow-[0_0_36px_rgba(255,215,0,0.3)]'
                : 'border-cyan-accent/60'
        }`}
      >
        {/* Pinned Header */}
        <div className="px-5 py-3.5 border-b border-gray-800 flex items-center justify-between gap-4 shrink-0 bg-gray-950/70">
          <div className="min-w-0">
            <p
              className="text-xs font-mono uppercase tracking-wider truncate"
              style={{ color: isCelestialDrop ? '#67E8F9' : hasMythic ? '#FF2E63' : highestMeta.color }}
            >
              {isCelestialDrop
                ? 'EXOTIC SINGULARITY DROP UNLOCKED'
                : hasMythic
                  ? 'MYTHIC CALAMITY DROP UNLOCKED'
                  : `${crate.name} · ${isBatch ? `${drops.length}× Batch` : 'Single Drop'}`}
            </p>
            <h2 className="text-lg font-bold text-white truncate">
              {phase === 'charging'
                ? 'Unlocking Supply Vault...'
                : phase === 'cracking'
                  ? 'Exotic Fracture Spreading...'
                  : phase === 'burst'
                    ? isCelestialDrop
                      ? 'Exotic Core Breached!'
                      : hasMythic
                        ? 'Calamity Resonance Surge!'
                        : 'Crate Breached!'
                    : isBatch
                      ? `Opened ${drops.length}× ${crate.name}`
                      : singleDrop?.item.name || 'Crate Opened'}
            </h2>
          </div>

          <button
            type="button"
            onClick={phase === 'reveal' ? onClose : skipToReveal}
            className="text-xs font-semibold text-gray-300 hover:text-white px-3 py-1.5 rounded bg-gray-800 hover:bg-gray-700 shrink-0"
          >
            {phase === 'reveal' ? 'Close' : 'Skip'}
          </button>
        </div>

        {/* Scrollable Body (Never exceeds viewport height) */}
        <div className="overflow-y-auto flex-1 min-h-0 p-4 sm:p-5 space-y-4">
          {/* Animation Stage */}
          <div
            className={`relative rounded-lg border overflow-hidden ${
              phase === 'reveal' ? 'h-32 sm:h-36' : 'h-56 sm:h-64'
            } transition-all duration-200 ${
              isCelestialDrop
                ? 'border-cyan-300/60 bg-slate-950'
                : hasMythic
                  ? 'border-rose-500/60 bg-slate-950'
                  : 'border-gray-800 bg-slate-950'
            }`}
          >
            <canvas ref={canvasRef} className="w-full h-full block" />
            {phase === 'burst' && isCelestialDrop && (
              <div className="absolute inset-0 flex items-start justify-center pt-5 pointer-events-none">
                <div className="text-center px-4">
                  <p className="text-xs font-mono uppercase tracking-[0.3em] text-fuchsia-300 drop-shadow-[0_0_8px_rgba(232,121,249,0.8)]">
                    Singularity Zenith
                  </p>
                  <p className="text-2xl sm:text-3xl font-black text-cyan-300 drop-shadow-[0_0_18px_rgba(103,232,249,0.95)]">
                    EXOTIC PULL!
                  </p>
                </div>
              </div>
            )}
            {phase === 'burst' && !isCelestialDrop && hasMythic && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="text-center px-4">
                  <p className="text-xs font-mono uppercase tracking-[0.3em] text-hazard-gold">
                    Calamity Anomaly
                  </p>
                  <p className="text-2xl sm:text-3xl font-black text-rose-400 drop-shadow-[0_0_16px_rgba(255,46,99,0.9)]">
                    MYTHIC PULL!
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Reveal Results */}
          {phase === 'reveal' && !isBatch && singleDrop && (
            <div
              className={`rounded-lg border p-4 space-y-3 ${
                singleDrop.rarity === 'celestial'
                  ? 'border-cyan-300 bg-cyan-950/25'
                  : singleDrop.rarity === 'mythic'
                    ? 'border-rose-500 bg-rose-950/25'
                    : 'border-gray-800 bg-gray-950/70'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-mono uppercase">
                <span style={{ color: RARITY_META[singleDrop.rarity].color }} className="font-bold">
                  {RARITY_META[singleDrop.rarity].label} ·{' '}
                  {singleDrop.item.kind === 'weapon'
                    ? 'Weapon'
                    : singleDrop.item.kind === 'relic'
                      ? 'Tactical Relic'
                      : 'Accessory'}
                </span>
                {singleDrop.isDuplicate ? (
                  <span className="text-hazard-gold font-semibold tabular-nums">
                    Stacked · ×{singleDrop.totalOwnedCount} Owned (0★)
                  </span>
                ) : (
                  <span className="text-emerald-400 font-semibold">New Unlock · 0★</span>
                )}
              </div>

              <div>
                <h3 className="text-xl font-bold text-white">{singleDrop.item.name}</h3>
                <p className="text-xs font-mono text-gray-400">☆☆☆☆☆ · 0★ Base Drop</p>
                <p className="text-sm text-gray-300 mt-1.5">{singleDrop.item.function_desc}</p>
                {singleDrop.item.kind === 'weapon' && singleDrop.item.pairedHeroLabel && (
                  <p className="text-xs font-semibold text-rose-400 mt-1.5">
                    Hero Pairing: {singleDrop.item.pairedHeroLabel}
                  </p>
                )}
                {singleDrop.item.kind === 'relic' && (
                  <p className="text-xs font-mono font-semibold text-cyan-300 mt-1.5">
                    {singleDrop.item.effectTag}
                  </p>
                )}
              </div>

              {singleDrop.item.kind === 'weapon' ? (
                <div className="grid grid-cols-3 gap-2 text-center border-t border-b border-gray-800 py-2.5">
                  <div>
                    <p className="text-[11px] uppercase text-gray-400">Damage</p>
                    <p className="text-sm font-bold text-white tabular-nums">
                      {singleDrop.item.damage}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase text-gray-400">Cooldown</p>
                    <p className="text-sm font-bold text-white tabular-nums">
                      {singleDrop.item.cooldown_s}s
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase text-gray-400">Output</p>
                    <p className="text-sm font-bold text-hazard-gold tabular-nums">
                      {computeWeaponDps(singleDrop.item.damage, singleDrop.item.cooldown_s)}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="border-t border-b border-gray-800 py-2.5">
                  <p className="text-[11px] uppercase text-gray-400 mb-0.5">Modifier (0★)</p>
                  <p
                    className={`text-sm font-semibold ${
                      singleDrop.isBadGear ? 'text-red-400' : 'text-cyan-accent'
                    }`}
                  >
                    {singleDrop.item.statSummary}
                  </p>
                </div>
              )}

              <p className="text-xs text-gray-400">
                {singleDrop.newCount >= 2
                  ? `You have ×${singleDrop.newCount} copies at 0★—ready to fuse into 1★ in the Armory!`
                  : 'Collect 2 matching copies at the same star tier to fuse them stronger (up to 5★).'}
              </p>
            </div>
          )}

          {phase === 'reveal' && isBatch && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-300 bg-gray-950/80 border border-gray-800 rounded-lg px-3.5 py-2.5 tabular-nums">
                <span>
                  Best Pull:{' '}
                  <strong style={{ color: highestMeta.color }}>{highestMeta.label}</strong>
                </span>
                <span>
                  New Unlocks:{' '}
                  <strong className="text-emerald-400">{summary?.newCount ?? 0}</strong> · Ready to
                  Fuse: <strong className="text-hazard-gold">{summary?.fusableCount ?? 0}</strong>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                {drops.map((drop, idx) => {
                  const rMeta = RARITY_META[drop.rarity]
                  const isCel = drop.rarity === 'celestial'
                  const isMyth = drop.rarity === 'mythic'
                  const isLeg = drop.rarity === 'legendary'
                  return (
                    <div
                      key={`${drop.item.id}-${idx}`}
                      className={`rounded-lg border p-3 flex flex-col justify-between ${
                        isCel
                          ? 'bg-cyan-950/40 border-cyan-300 shadow-[0_0_22px_rgba(103,232,249,0.4)]'
                          : isMyth
                            ? 'bg-rose-950/40 border-rose-500 shadow-[0_0_20px_rgba(255,46,99,0.35)]'
                            : isLeg
                              ? 'bg-amber-950/25 border-hazard-gold/80'
                              : 'bg-gray-950/70 border-gray-800'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1 text-[10px] font-mono uppercase mb-1">
                          <span style={{ color: rMeta.color }} className="font-bold truncate">
                            {rMeta.label}
                          </span>
                          <span
                            className={
                              drop.isNewUnlock ? 'text-emerald-400 font-semibold' : 'text-gray-400'
                            }
                          >
                            {drop.isNewUnlock ? 'NEW' : `×${drop.totalOwnedCount}`}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-white leading-snug mb-1">
                          {drop.item.name}
                        </p>
                        <p className="text-[11px] text-gray-400 leading-tight">
                          {drop.item.kind === 'weapon'
                            ? `${drop.item.damage} dmg · ${drop.item.cooldown_s}s`
                            : drop.item.statSummary}
                        </p>
                      </div>
                      {drop.newCount >= 2 && (
                        <p className="text-[10px] text-hazard-gold font-semibold mt-2">
                          Fusion Ready!
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* Pinned Footer Actions */}
        <div className="px-5 py-3.5 border-t border-gray-800 bg-gray-950/80 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <p className="text-xs text-gray-400 tabular-nums">
            Wallet: <span className="text-hazard-gold font-semibold">{balance.toLocaleString()} Coins</span>
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {phase === 'reveal' && (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!canOpenOne}
                  onClick={() => onOpenMore(crate.id, 1)}
                >
                  Open 1 ({crate.price.toLocaleString()}c)
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!canOpenTen}
                  onClick={() => onOpenMore(crate.id, 10)}
                >
                  Open ×10 ({(crate.price * 10).toLocaleString()}c)
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => onNavigateArmory(hasAnyFusable ? 'forge' : 'inventory')}
                >
                  {hasAnyFusable ? 'Fuse in Armory' : 'Open Armory'}
                </Button>
              </>
            )}
            <Button variant="ghost" size="sm" onClick={phase === 'reveal' ? onClose : skipToReveal}>
              {phase === 'reveal' ? 'Close' : 'Skip Animation'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default CrateOpeningOverlay
