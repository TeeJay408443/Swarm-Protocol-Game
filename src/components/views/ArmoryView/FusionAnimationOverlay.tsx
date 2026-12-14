import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '../../ui/Button'
import { ItemSpriteIcon } from '../../ui/ItemSpriteIcon'
import { useAudio } from '../../../context/AudioContext'
import {
  type BatchFusionEvent,
  type BatchFusionStepSummary,
  formatAccessoryStatSummary,
  getStarScaledWeaponStats,
  MAX_GEAR_STARS,
  RARITY_META,
  type ShopCatalogItem
} from '../../../services/shop'

export interface FusionRepeatAction {
  label: string
  itemId: string
  stars: number
}

export interface SingleFusionAnimationPayload {
  mode?: 'single'
  key: number
  item: ShopCatalogItem
  fromStars: number
  toStars: number
  nextRepeatAction: FusionRepeatAction | null
}

export interface BatchFusionAnimationPayload {
  mode: 'batch'
  key: number
  totalFusions: number
  itemsUpgraded: BatchFusionStepSummary[]
  fusionSteps: BatchFusionEvent[]
}

export type FusionAnimationPayload =
  | SingleFusionAnimationPayload
  | BatchFusionAnimationPayload

interface FusionAnimationOverlayProps {
  payload: FusionAnimationPayload | null
  onClose: () => void
  onFuseAnother: (itemId: string, stars: number) => void
}

type FusionPhase = 'charge' | 'converge' | 'reveal'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  alpha: number
  decay: number
  color: string
  isStar?: boolean
}

const DARK_CARD_STYLE = {
  backgroundColor: '#07090F',
  backgroundImage: 'linear-gradient(180deg, rgba(255,255,255,0.03) 0%, rgba(0,0,0,0.28) 100%)',
  borderColor: '#000000',
  boxShadow:
    'inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 0 0 1.5px rgba(148, 163, 184, 0.48), 0 8px 20px rgba(0, 0, 0, 0.7)'
}

function getSpriteBoxStyle(rarityColor: string) {
  return {
    backgroundColor: '#0D1320',
    backgroundImage: `radial-gradient(circle at 50% 45%, ${rarityColor}70 0%, ${rarityColor}3A 60%, ${rarityColor}18 100%)`,
    borderColor: '#000000',
    boxShadow: `inset 0 0 0 1px ${rarityColor}44`
  }
}

function formatDps(damage: number, cooldown: number): string {
  if (cooldown <= 0) return `${damage}/tick`
  return `${(damage / cooldown).toFixed(1)} DPS`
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

function isBatchPayload(
  payload: FusionAnimationPayload
): payload is BatchFusionAnimationPayload {
  return payload.mode === 'batch'
}

export function FusionAnimationOverlay({
  payload,
  onClose,
  onFuseAnother
}: FusionAnimationOverlayProps) {
  const { playSound } = useAudio()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [phase, setPhase] = useState<FusionPhase>('charge')
  const [batchStepIdx, setBatchStepIdx] = useState<number>(0)
  const [runCycle, setRunCycle] = useState<number>(0)
  const phaseRef = useRef<FusionPhase>('charge')
  const batchStepIdxRef = useRef<number>(0)
  const phaseStartRef = useRef<number>(0)
  const burstSpawnedRef = useRef<boolean>(false)
  const particlesRef = useRef<Particle[]>([])

  const startAnimation = useCallback(() => {
    if (!payload) return
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    burstSpawnedRef.current = false
    particlesRef.current = []
    phaseStartRef.current = performance.now()

    if (isBatchPayload(payload)) {
      if (prefersReduced || payload.fusionSteps.length === 0) {
        batchStepIdxRef.current = payload.fusionSteps.length
        setBatchStepIdx(payload.fusionSteps.length)
        phaseRef.current = 'reveal'
        setPhase('reveal')
        playSound('levelup')
        return
      }
      batchStepIdxRef.current = 0
      setBatchStepIdx(0)
      phaseRef.current = 'converge'
      setPhase('converge')
      setRunCycle((c) => c + 1)
      playSound('wave')
      return
    }

    if (prefersReduced) {
      phaseRef.current = 'reveal'
      setPhase('reveal')
      playSound('levelup')
      return
    }

    phaseRef.current = 'charge'
    setPhase('charge')
    setRunCycle((c) => c + 1)
    playSound('wave')
  }, [payload, playSound])

  useEffect(() => {
    if (!payload) return
    startAnimation()
  }, [payload, startAnimation])

  // Drive single-item timed transitions OR fast one-by-one batch steps
  useEffect(() => {
    if (!payload) return

    if (isBatchPayload(payload)) {
      const totalSteps = payload.fusionSteps.length
      if (batchStepIdx >= totalSteps) return

      const convergeMs = totalSteps <= 6 ? 200 : totalSteps <= 14 ? 135 : 95
      const revealMs = totalSteps <= 6 ? 330 : totalSteps <= 14 ? 225 : 155

      if (phase === 'converge') {
        const timer = window.setTimeout(() => {
          burstSpawnedRef.current = false
          phaseStartRef.current = performance.now()
          phaseRef.current = 'reveal'
          setPhase('reveal')
          playSound('levelup')
        }, convergeMs)
        return () => window.clearTimeout(timer)
      }

      if (phase === 'reveal') {
        const timer = window.setTimeout(() => {
          const nextIdx = batchStepIdx + 1
          burstSpawnedRef.current = false
          phaseStartRef.current = performance.now()
          batchStepIdxRef.current = nextIdx
          setBatchStepIdx(nextIdx)
          if (nextIdx >= totalSteps) {
            phaseRef.current = 'reveal'
            setPhase('reveal')
            playSound('levelup')
          } else {
            phaseRef.current = 'converge'
            setPhase('converge')
          }
        }, revealMs)
        return () => window.clearTimeout(timer)
      }

      return
    }

    // Single-item animation timing
    if (phaseRef.current === 'reveal') return

    const tConverge = window.setTimeout(() => {
      phaseRef.current = 'converge'
      phaseStartRef.current = performance.now()
      setPhase('converge')
    }, 520)

    const tReveal = window.setTimeout(() => {
      phaseRef.current = 'reveal'
      phaseStartRef.current = performance.now()
      setPhase('reveal')
      playSound('levelup')
    }, 980)

    return () => {
      window.clearTimeout(tConverge)
      window.clearTimeout(tReveal)
    }
  }, [payload, phase, batchStepIdx, runCycle, playSound])

  const skipToReveal = useCallback(() => {
    if (!payload) return
    burstSpawnedRef.current = false
    phaseStartRef.current = performance.now()
    if (isBatchPayload(payload)) {
      batchStepIdxRef.current = payload.fusionSteps.length
      setBatchStepIdx(payload.fusionSteps.length)
    }
    phaseRef.current = 'reveal'
    setPhase('reveal')
    playSound('levelup')
  }, [payload, playSound])

  useEffect(() => {
    if (!payload) return
    const isFinished = isBatchPayload(payload)
      ? batchStepIdx >= payload.fusionSteps.length
      : phase === 'reveal'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (!isFinished) skipToReveal()
        else onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [payload, phase, batchStepIdx, onClose, skipToReveal])

  // 60 FPS Canvas particle, arc, shockwave, and star-flare renderer
  useEffect(() => {
    if (!payload) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const batchMode = isBatchPayload(payload)
    let rafId = 0
    let lastTime = performance.now()

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000))
      lastTime = now

      const rect = canvas.getBoundingClientRect()
      const w = Math.max(320, Math.floor(rect.width))
      const h = Math.max(260, Math.floor(rect.height))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }

      const cx = w / 2
      const cy = h * 0.44
      const curPhase = phaseRef.current
      const elapsed = (now - phaseStartRef.current) / 1000

      const activeBatchStep =
        batchMode && batchStepIdxRef.current < payload.fusionSteps.length
          ? payload.fusionSteps[batchStepIdxRef.current]
          : null
      const isBatchSummary = batchMode && batchStepIdxRef.current >= payload.fusionSteps.length
      const rarityColor = activeBatchStep
        ? RARITY_META[activeBatchStep.item.rarity].color
        : batchMode
          ? '#FFD700'
          : RARITY_META[payload.item.rarity].color

      ctx.clearRect(0, 0, w, h)

      // Ambient forge core glow
      const glowRadius =
        curPhase === 'reveal'
          ? isBatchSummary
            ? 240
            : 185
          : curPhase === 'converge'
            ? 135
            : 95
      const bgGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, glowRadius)
      if (curPhase === 'reveal') {
        bgGrad.addColorStop(0, 'rgba(255, 215, 0, 0.34)')
        bgGrad.addColorStop(0.45, 'rgba(0, 240, 255, 0.14)')
        bgGrad.addColorStop(1, 'rgba(11, 15, 25, 0)')
      } else {
        bgGrad.addColorStop(0, 'rgba(0, 240, 255, 0.25)')
        bgGrad.addColorStop(0.55, 'rgba(255, 215, 0, 0.1)')
        bgGrad.addColorStop(1, 'rgba(11, 15, 25, 0)')
      }
      ctx.fillStyle = bgGrad
      ctx.fillRect(0, 0, w, h)

      if ((curPhase === 'charge' || curPhase === 'converge') && !isBatchSummary) {
        // Energy beams arcing from Left & Right cards into center core
        const spread =
          curPhase === 'charge'
            ? Math.min(185, w * 0.27)
            : Math.max(24, 185 * (1 - elapsed * 3.8))
        const pulse = 0.55 + Math.sin(now * 0.024) * 0.35

        for (const side of [-1, 1]) {
          const sx = cx + side * spread
          const sy = cy
          ctx.save()
          ctx.strokeStyle = side < 0 ? '#00F0FF' : '#FFD700'
          ctx.globalAlpha = pulse
          ctx.lineWidth = curPhase === 'converge' ? 3.2 : 2.2
          ctx.beginPath()
          ctx.moveTo(sx, sy)
          const midX = (sx + cx) / 2
          const waveY = sy + Math.sin(now * 0.03 + side * 2) * (curPhase === 'charge' ? 20 : 8)
          ctx.quadraticCurveTo(midX, waveY, cx, cy)
          ctx.stroke()
          ctx.restore()

          if (Math.random() < (curPhase === 'converge' ? 0.85 : 0.45)) {
            const angleToCenter = Math.atan2(cy - sy, cx - sx) + (Math.random() - 0.5) * 0.5
            const spd = 190 + Math.random() * 145
            particlesRef.current.push({
              x: sx + (Math.random() - 0.5) * 24,
              y: sy + (Math.random() - 0.5) * 30,
              vx: Math.cos(angleToCenter) * spd,
              vy: Math.sin(angleToCenter) * spd,
              radius: 2 + Math.random() * 2.2,
              alpha: 0.95,
              decay: 2.3,
              color: Math.random() > 0.4 ? '#FFD700' : rarityColor
            })
          }
        }

        const ringR =
          curPhase === 'charge'
            ? 42 + Math.sin(now * 0.02) * 4
            : Math.max(14, 44 - elapsed * 80)
        ctx.save()
        ctx.translate(cx, cy)
        ctx.rotate(now * 0.008)
        ctx.strokeStyle = '#FFD700'
        ctx.lineWidth = 2.5
        ctx.setLineDash([12, 8])
        ctx.beginPath()
        ctx.arc(0, 0, ringR, 0, Math.PI * 2)
        ctx.stroke()

        ctx.rotate(-now * 0.016)
        ctx.strokeStyle = '#00F0FF'
        ctx.lineWidth = 1.8
        ctx.setLineDash([6, 10])
        ctx.beginPath()
        ctx.arc(0, 0, ringR * 0.68, 0, Math.PI * 2)
        ctx.stroke()
        ctx.restore()
      }

      if (curPhase === 'reveal') {
        if (!burstSpawnedRef.current) {
          burstSpawnedRef.current = true
          const burstCount = isBatchSummary ? 64 : batchMode ? 28 : 48
          for (let i = 0; i < burstCount; i++) {
            const angle = (i / burstCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.25
            const spd = (batchMode && !isBatchSummary ? 140 : 120) + Math.random() * 250
            particlesRef.current.push({
              x: cx,
              y: cy,
              vx: Math.cos(angle) * spd,
              vy: Math.sin(angle) * spd,
              radius: 2.2 + Math.random() * 4,
              alpha: 1,
              decay: batchMode && !isBatchSummary ? 1.55 : 0.8 + Math.random() * 0.8,
              color: i % 3 === 0 ? '#FFD700' : i % 3 === 1 ? '#00F0FF' : rarityColor,
              isStar: i % 3 === 0
            })
          }
        }

        if (elapsed < 0.68) {
          const t = elapsed / 0.68
          const shockR = 24 + t * (isBatchSummary ? 275 : 220)
          ctx.save()
          ctx.strokeStyle = '#FFD700'
          ctx.globalAlpha = Math.max(0, (1 - t) * 0.85)
          ctx.lineWidth = 4 * (1 - t) + 1
          ctx.beginPath()
          ctx.arc(cx, cy, shockR, 0, Math.PI * 2)
          ctx.stroke()

          if (elapsed < 0.48) {
            const t2 = elapsed / 0.48
            ctx.strokeStyle = rarityColor
            ctx.globalAlpha = Math.max(0, (1 - t2) * 0.75)
            ctx.lineWidth = 2.5
            ctx.beginPath()
            ctx.arc(cx, cy, 18 + t2 * 165, 0, Math.PI * 2)
            ctx.stroke()
          }
          ctx.restore()
        }

        ctx.save()
        ctx.translate(cx, cy)
        ctx.rotate(now * 0.0005)
        for (let r = 0; r < 10; r++) {
          ctx.rotate((Math.PI * 2) / 10)
          ctx.fillStyle = r % 2 === 0 ? 'rgba(255, 215, 0, 0.07)' : 'rgba(0, 240, 255, 0.05)'
          ctx.beginPath()
          ctx.moveTo(0, 0)
          ctx.lineTo(-16, -240)
          ctx.lineTo(16, -240)
          ctx.closePath()
          ctx.fill()
        }
        ctx.restore()

        if (Math.random() < 0.25) {
          const angle = Math.random() * Math.PI * 2
          const dist = 65 + Math.random() * 85
          particlesRef.current.push({
            x: cx + Math.cos(angle) * dist,
            y: cy + Math.sin(angle) * dist,
            vx: (Math.random() - 0.5) * 14,
            vy: -22 - Math.random() * 24,
            radius: 2 + Math.random() * 2.5,
            alpha: 0.8,
            decay: 0.9,
            color: '#FFD700',
            isStar: true
          })
        }
      }

      const alive: Particle[] = []
      for (const p of particlesRef.current) {
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.vx *= 0.96
        p.vy *= 0.96
        p.alpha -= p.decay * dt
        if (p.alpha <= 0) continue
        alive.push(p)

        ctx.save()
        ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha))
        ctx.fillStyle = p.color
        if (p.isStar) {
          drawFourPointStar(ctx, p.x, p.y, p.radius * 1.9, p.radius * 0.55, now * 0.003)
        } else {
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
      }
      particlesRef.current = alive

      rafId = window.requestAnimationFrame(renderFrame)
    }

    rafId = window.requestAnimationFrame(renderFrame)
    return () => window.cancelAnimationFrame(rafId)
  }, [payload, runCycle])

  const statsComparison = useMemo(() => {
    if (!payload || isBatchPayload(payload)) return null
    const { item, fromStars, toStars } = payload
    if (item.kind === 'weapon') {
      const before = getStarScaledWeaponStats(item, fromStars)
      const after = getStarScaledWeaponStats(item, toStars)
      return {
        kind: 'weapon' as const,
        beforeLine: `${before.damage} dmg · ${before.cooldown_s}s cd · ${formatDps(before.damage, before.cooldown_s)}`,
        afterLine: `${after.damage} dmg · ${after.cooldown_s}s cd · ${formatDps(after.damage, after.cooldown_s)}`
      }
    }
    return {
      kind: 'accessory' as const,
      beforeLine: formatAccessoryStatSummary(item, fromStars),
      afterLine: formatAccessoryStatSummary(item, toStars)
    }
  }, [payload])

  if (!payload) return null

  if (isBatchPayload(payload)) {
    const { totalFusions, itemsUpgraded, fusionSteps } = payload
    const totalSteps = fusionSteps.length
    const isPlayingSequence = batchStepIdx < totalSteps
    const activeStep = isPlayingSequence ? fusionSteps[batchStepIdx] : null
    const peakStars = itemsUpgraded.reduce(
      (max, entry) => Math.max(max, entry.highestStarReached),
      0
    )
    const convergeMs = totalSteps <= 6 ? 200 : totalSteps <= 14 ? 135 : 95
    const progressPercent = isPlayingSequence
      ? Math.min(100, ((batchStepIdx + (phase === 'reveal' ? 1 : 0.45)) / Math.max(1, totalSteps)) * 100)
      : 100

    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
        role="dialog"
        aria-modal="true"
        aria-label={`Batch Fuse All: ${totalFusions} fusions`}
      >
        <div className="relative w-full max-w-4xl bg-gray-900 border border-gray-800 rounded-xl overflow-hidden shadow-2xl">
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          />

          <div className="relative z-10 p-6 sm:p-8 flex flex-col items-center">
            {/* Header + Step Progress */}
            <div className="w-full max-w-2xl text-center mb-5">
              <p className="text-xs font-mono uppercase tracking-widest text-cyan-accent mb-1">
                {isPlayingSequence
                  ? `Fusing One By One · Step ${batchStepIdx + 1} of ${totalSteps}`
                  : 'Fuse All Complete'}
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-white">
                {activeStep
                  ? phase === 'reveal'
                    ? `${activeStep.item.name} → ${activeStep.toStars}★`
                    : `Fusing 2× ${activeStep.item.name}`
                  : `${totalFusions}× Cascade Fusion Complete`}
              </h2>

              <div className="mt-3 w-full h-1.5 rounded-full bg-gray-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-accent via-amber-300 to-hazard-gold transition-all duration-150"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {/* Center Stage */}
            <div className="w-full min-h-[260px] flex items-center justify-center">
              {activeStep ? (
                (() => {
                  const stepRarity = RARITY_META[activeStep.item.rarity]
                  const typeLabel =
                    activeStep.item.kind === 'weapon'
                      ? activeStep.item.category
                      : activeStep.item.slotLabel

                  return phase !== 'reveal' ? (
                    <div
                      key={`batch-conv-${batchStepIdx}-${runCycle}`}
                      className="w-full max-w-xl flex items-center justify-between gap-4 sm:gap-8 px-2"
                    >
                      <div
                        className="w-44 sm:w-52 border-2 border-black rounded-xl p-4 shadow-lg animate-fuse-converge-left"
                        style={{ ...DARK_CARD_STYLE, animationDuration: `${convergeMs}ms` }}
                      >
                        <p
                          className="text-[11px] font-mono font-bold uppercase mb-1"
                          style={{ color: stepRarity.color }}
                        >
                          {stepRarity.label} · Copy 1
                        </p>
                        <p className="text-sm font-bold text-white truncate mb-2">
                          {activeStep.item.name}
                        </p>
                        <div className="flex items-center justify-center gap-1 bg-black border border-gray-800 rounded-md px-2 py-1 text-hazard-gold">
                          {activeStep.fromStars > 0 ? (
                            Array.from({ length: activeStep.fromStars }).map((_, idx) => (
                              <span key={idx} className="text-hazard-gold text-sm leading-none">
                                ★
                              </span>
                            ))
                          ) : (
                            <span className="text-gray-400 text-xs font-mono">0★</span>
                          )}
                        </div>
                      </div>

                      <div className="shrink-0 text-center">
                        <span className="text-lg font-mono font-bold text-hazard-gold">
                          {activeStep.fromStars}★ → {activeStep.toStars}★
                        </span>
                      </div>

                      <div
                        className="w-44 sm:w-52 border-2 border-black rounded-xl p-4 shadow-lg animate-fuse-converge-right"
                        style={{ ...DARK_CARD_STYLE, animationDuration: `${convergeMs}ms` }}
                      >
                        <p
                          className="text-[11px] font-mono font-bold uppercase mb-1"
                          style={{ color: stepRarity.color }}
                        >
                          {stepRarity.label} · Copy 2
                        </p>
                        <p className="text-sm font-bold text-white truncate mb-2">
                          {activeStep.item.name}
                        </p>
                        <div className="flex items-center justify-center gap-1 bg-black border border-gray-800 rounded-md px-2 py-1 text-hazard-gold">
                          {activeStep.fromStars > 0 ? (
                            Array.from({ length: activeStep.fromStars }).map((_, idx) => (
                              <span key={idx} className="text-hazard-gold text-sm leading-none">
                                ★
                              </span>
                            ))
                          ) : (
                            <span className="text-gray-400 text-xs font-mono">0★</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      key={`batch-rev-${batchStepIdx}-${runCycle}`}
                      className="w-full max-w-md border-2 border-black rounded-xl p-5 text-center shadow-2xl animate-fuse-result-reveal"
                      style={{ ...DARK_CARD_STYLE, animationDuration: '180ms' }}
                    >
                      <div
                        className="w-16 h-16 mx-auto rounded-lg border-2 border-black flex items-center justify-center mb-3"
                        style={getSpriteBoxStyle(stepRarity.color)}
                      >
                        <ItemSpriteIcon
                          itemId={activeStep.item.id}
                          size={52}
                          glowColor={stepRarity.color}
                          stars={activeStep.toStars}
                          altLabel={activeStep.item.name}
                        />
                      </div>
                      <p
                        className="text-xs font-mono font-bold uppercase tracking-wider mb-0.5"
                        style={{ color: stepRarity.color }}
                      >
                        {stepRarity.label} · {typeLabel}
                      </p>
                      <h3 className="text-xl font-bold text-white mb-3">{activeStep.item.name}</h3>

                      <div
                        className="inline-flex items-center justify-center gap-2 bg-black border border-gray-800 rounded-lg px-4 py-1.5"
                        aria-label={`${activeStep.toStars} out of ${MAX_GEAR_STARS} stars`}
                      >
                        {Array.from({ length: activeStep.toStars }).map((_, idx) => {
                          const isNewStar = idx === activeStep.fromStars
                          return (
                            <span
                              key={idx}
                              className={`text-2xl leading-none text-hazard-gold ${
                                isNewStar
                                  ? 'animate-fuse-star-slam drop-shadow-[0_0_8px_rgba(255,215,0,0.9)]'
                                  : ''
                              }`}
                            >
                              ★
                            </span>
                          )
                        })}
                      </div>
                    </div>
                  )
                })()
              ) : (
                /* Final Summary Grid Once Sequential Steps Finish Or User Skips */
                <div
                  key={`batch-summary-${runCycle}`}
                  className="w-full border-2 border-black rounded-xl p-4 sm:p-5 shadow-2xl animate-fuse-result-reveal space-y-4"
                  style={DARK_CARD_STYLE}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-800 text-xs sm:text-sm">
                    <span className="font-mono text-cyan-accent font-semibold tabular-nums">
                      Total Fusions: <strong className="text-white">{totalFusions}×</strong>
                    </span>
                    <span className="font-mono text-emerald-300 font-semibold tabular-nums">
                      Upgraded: <strong className="text-white">{itemsUpgraded.length}</strong> Gear{' '}
                      {itemsUpgraded.length === 1 ? 'Item' : 'Items'}
                    </span>
                    <span className="font-mono text-hazard-gold font-semibold tabular-nums">
                      Peak Tier: <strong>{peakStars}★</strong>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[48vh] overflow-y-auto pr-1">
                    {itemsUpgraded.map((entry, idx) => {
                      const rarityMeta = RARITY_META[entry.item.rarity]
                      return (
                        <div
                          key={`batch-done-${entry.item.id}`}
                          className="rounded-lg border-2 border-black p-3 flex items-center gap-3 animate-fuse-fade-up"
                          style={{
                            ...DARK_CARD_STYLE,
                            animationDelay: `${Math.min(idx * 35, 320)}ms`
                          }}
                        >
                          <div
                            className="w-12 h-12 shrink-0 rounded-lg border-2 border-black flex items-center justify-center"
                            style={getSpriteBoxStyle(rarityMeta.color)}
                          >
                            <ItemSpriteIcon
                              itemId={entry.item.id}
                              size={40}
                              glowColor={rarityMeta.color}
                              stars={entry.highestStarReached}
                              altLabel={entry.item.name}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p
                              className="text-[10px] font-mono uppercase font-bold truncate"
                              style={{ color: rarityMeta.color }}
                            >
                              {rarityMeta.label}
                            </p>
                            <p className="text-xs sm:text-sm font-bold text-white truncate">
                              {entry.item.name}
                            </p>
                            <div className="flex items-center justify-between gap-2 mt-1">
                              <div
                                className="inline-flex items-center gap-0.5 text-hazard-gold"
                                aria-label={`${entry.highestStarReached} stars`}
                              >
                                {Array.from({ length: entry.highestStarReached }).map((_, sIdx) => (
                                  <span key={sIdx} className="text-xs leading-none">
                                    ★
                                  </span>
                                ))}
                              </div>
                              <span className="text-[11px] font-mono font-bold text-emerald-300 tabular-nums">
                                +{entry.fusionsPerformed}× fused
                              </span>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Footer Controls */}
            <div className="w-full flex flex-wrap items-center justify-between gap-3 mt-6 pt-4 border-t border-gray-800">
              {isPlayingSequence ? (
                <>
                  <span className="text-xs text-gray-400 tabular-nums">
                    Fusing {activeStep?.item.name} ({activeStep?.fromStars}★ → {activeStep?.toStars}★)...
                  </span>
                  <Button variant="secondary" size="sm" onClick={skipToReveal}>
                    Skip Animation
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="ghost" size="sm" onClick={startAnimation}>
                    Replay Animation
                  </Button>
                  <Button variant="primary" size="sm" onClick={onClose}>
                    Continue
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!statsComparison) return null

  const { item, fromStars, toStars, nextRepeatAction } = payload
  const rarityMeta = RARITY_META[item.rarity]
  const isWeapon = item.kind === 'weapon'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Fusing ${item.name} to ${toStars} stars`}
    >
      <div className="relative w-full max-w-3xl bg-gray-900 border border-gray-800 rounded-xl overflow-hidden shadow-2xl">
        {/* Background Canvas Stage */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 p-6 sm:p-8 flex flex-col items-center">
          {/* Top Title */}
          <div className="text-center mb-6">
            <p className="text-xs font-mono uppercase tracking-widest text-cyan-accent mb-1">
              {phase === 'charge'
                ? 'Channeling Gear Copies'
                : phase === 'converge'
                  ? 'Synthesizing Core'
                  : 'Star Upgrade Complete'}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              {phase === 'reveal'
                ? `${item.name} Reached ${toStars}★`
                : `Fusing 2× ${item.name}`}
            </h2>
          </div>

          {/* Central Animation Stage */}
          <div className="w-full min-h-[250px] flex items-center justify-center">
            {phase !== 'reveal' ? (
              <div className="w-full max-w-xl flex items-center justify-between gap-4 sm:gap-8 px-2">
                {/* Left Copy */}
                <div
                  key={`left-${runCycle}`}
                  className={`w-44 sm:w-52 border-2 border-black rounded-xl p-4 shadow-lg ${
                    phase === 'charge' ? 'animate-fuse-charge' : 'animate-fuse-converge-left'
                  }`}
                  style={DARK_CARD_STYLE}
                >
                  <p
                    className="text-[11px] font-mono font-bold uppercase mb-1"
                    style={{ color: rarityMeta.color }}
                  >
                    {rarityMeta.label} · Copy 1
                  </p>
                  <p className="text-sm font-bold text-white truncate mb-2">{item.name}</p>
                  <div className="flex items-center justify-center gap-1 bg-black border border-gray-800 rounded-md px-2 py-1 text-hazard-gold">
                    {fromStars > 0 ? (
                      Array.from({ length: fromStars }).map((_, idx) => (
                        <span key={idx} className="text-hazard-gold text-sm leading-none">
                          ★
                        </span>
                      ))
                    ) : (
                      <span className="text-gray-400 text-xs font-mono">0★</span>
                    )}
                  </div>
                </div>

                {/* Center Reactor Marker */}
                <div className="shrink-0 text-center">
                  <span className="text-lg font-mono font-bold text-hazard-gold">
                    {fromStars}★ → {toStars}★
                  </span>
                </div>

                {/* Right Copy */}
                <div
                  key={`right-${runCycle}`}
                  className={`w-44 sm:w-52 border-2 border-black rounded-xl p-4 shadow-lg ${
                    phase === 'charge' ? 'animate-fuse-charge' : 'animate-fuse-converge-right'
                  }`}
                  style={DARK_CARD_STYLE}
                >
                  <p
                    className="text-[11px] font-mono font-bold uppercase mb-1"
                    style={{ color: rarityMeta.color }}
                  >
                    {rarityMeta.label} · Copy 2
                  </p>
                  <p className="text-sm font-bold text-white truncate mb-2">{item.name}</p>
                  <div className="flex items-center justify-center gap-1 bg-black border border-gray-800 rounded-md px-2 py-1 text-hazard-gold">
                    {fromStars > 0 ? (
                      Array.from({ length: fromStars }).map((_, idx) => (
                        <span key={idx} className="text-hazard-gold text-sm leading-none">
                          ★
                        </span>
                      ))
                    ) : (
                      <span className="text-gray-400 text-xs font-mono">0★</span>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              /* Forged Result Card + Slamming New Star */
              <div
                key={`result-${runCycle}`}
                className="w-full max-w-md border-2 border-black rounded-xl p-6 text-center shadow-2xl animate-fuse-result-reveal"
                style={DARK_CARD_STYLE}
              >
                <p
                  className="text-xs font-mono font-bold uppercase tracking-wider mb-1"
                  style={{ color: rarityMeta.color }}
                >
                  {rarityMeta.label} · {isWeapon ? item.category : item.slotLabel}
                </p>
                <h3 className="text-2xl font-bold text-white mb-4">{item.name}</h3>

                {/* Earned Star Sockets — New Star Slams Into Index `fromStars` */}
                <div
                  className="inline-flex items-center justify-center gap-2.5 bg-black border border-gray-800 rounded-lg px-4 py-2 mb-5"
                  aria-label={`${toStars} out of ${MAX_GEAR_STARS} stars`}
                >
                  {Array.from({ length: toStars }).map((_, idx) => {
                    const isNewStar = idx === fromStars

                    return (
                      <div key={idx} className="relative flex items-center justify-center w-9 h-9">
                        {isNewStar && (
                          <span
                            className="absolute inset-0 rounded-full border-2 border-hazard-gold animate-fuse-star-halo pointer-events-none"
                            aria-hidden="true"
                          />
                        )}
                        <svg
                          viewBox="0 0 24 24"
                          className={`w-8 h-8 text-hazard-gold ${
                            isNewStar
                              ? 'animate-fuse-star-slam drop-shadow-[0_0_10px_rgba(255,215,0,0.85)]'
                              : ''
                          }`}
                          fill="currentColor"
                          stroke="#78350F"
                          strokeWidth="1.2"
                          aria-hidden="true"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"
                          />
                        </svg>
                      </div>
                    )
                  })}
                </div>

                {/* Before -> After Stat Upgrade */}
                <div className="bg-black/90 border border-black rounded-lg p-3.5 text-xs space-y-1.5 animate-fuse-fade-up">
                  <div className="flex items-center justify-between gap-2 text-gray-300 tabular-nums">
                    <span>Before ({fromStars}★)</span>
                    <span className="text-right">{statsComparison.beforeLine}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-emerald-400 font-semibold tabular-nums">
                    <span>Upgraded ({toStars}★)</span>
                    <span className="text-right">{statsComparison.afterLine}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Controls */}
          <div className="w-full flex flex-wrap items-center justify-between gap-3 mt-6 pt-4 border-t border-gray-800">
            {phase !== 'reveal' ? (
              <>
                <span className="text-xs text-gray-400">Forging {toStars}★ equipment...</span>
                <Button variant="secondary" size="sm" onClick={skipToReveal}>
                  Skip Animation
                </Button>
              </>
            ) : (
              <>
                <Button variant="ghost" size="sm" onClick={startAnimation}>
                  Replay Animation
                </Button>
                <div className="flex flex-wrap items-center gap-2">
                  {nextRepeatAction && (
                    <Button
                      variant="warning"
                      size="sm"
                      onClick={() =>
                        onFuseAnother(nextRepeatAction.itemId, nextRepeatAction.stars)
                      }
                    >
                      {nextRepeatAction.label}
                    </Button>
                  )}
                  <Button variant="primary" size="sm" onClick={onClose}>
                    Continue
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default FusionAnimationOverlay
