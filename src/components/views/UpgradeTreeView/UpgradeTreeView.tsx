import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../ui/Button'
import { Modal } from '../../ui/Modal'
import { useToast } from '../../ui/ToastContainer'
import { useSupabase } from '../../../hooks/useSupabase'
import { useAudio } from '../../../context/AudioContext'
import { PLAYABLE_BOSS_DROP_SETS } from '../../../config/bossCrafting'
import { ALL_HEROES } from '../../../config/unlockableHeroes'
import { COIN_CONFIG, GAME_CONFIG } from '../../../config/gameConstants'
import { getHeroFireRateBonus } from '../../../config/heroAbilities'
import { useHeroUpgrades } from '../../../services/heroUpgrades'
import { useShopState } from '../../../services/shop'
import { useSkillTree } from '../../../services/skillTree'
import {
  areSkillPrerequisitesMet,
  buildConstellationGraph,
  getMissingSkillPrerequisites,
  getNextSkillRankCost,
  INFINITE_CONSTELLATION_SECTORS,
  resolveSkillTreeNode,
  SKILL_TREE_NODES,
  type ConstellationNodeLayout
} from '../../../config/skillTree'

function getBossMaterialInfo(materialId: string): {
  name: string
  bossName: string
  accentColor: string
} {
  for (const boss of PLAYABLE_BOSS_DROP_SETS) {
    const mat = boss.materials.find((entry) => entry.id === materialId)
    if (mat) {
      return {
        name: mat.name,
        bossName: boss.name,
        accentColor: mat.accentColor
      }
    }
  }
  return {
    name: materialId,
    bossName: 'Boss Drop',
    accentColor: '#F59E0B'
  }
}

/** Build an octagon SVG path centered at (0,0) with given radius */
function getOctagonPoints(radius: number): string {
  const pts: string[] = []
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8
    pts.push(`${(Math.cos(a) * radius).toFixed(2)},${(Math.sin(a) * radius).toFixed(2)}`)
  }
  return pts.join(' ')
}

function getArcWedgePath(
  innerR: number,
  outerR: number,
  startAngle: number,
  endAngle: number
): string {
  const x1 = Math.cos(startAngle) * innerR
  const y1 = Math.sin(startAngle) * innerR
  const x2 = Math.cos(startAngle) * outerR
  const y2 = Math.sin(startAngle) * outerR
  const x3 = Math.cos(endAngle) * outerR
  const y3 = Math.sin(endAngle) * outerR
  const x4 = Math.cos(endAngle) * innerR
  const y4 = Math.sin(endAngle) * innerR
  return [
    `M ${x1.toFixed(2)} ${y1.toFixed(2)}`,
    `L ${x2.toFixed(2)} ${y2.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 0 1 ${x3.toFixed(2)} ${y3.toFixed(2)}`,
    `L ${x4.toFixed(2)} ${y4.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 0 0 ${x1.toFixed(2)} ${y1.toFixed(2)}`,
    'Z'
  ].join(' ')
}

export function UpgradeTreeView() {
  const navigate = useNavigate()
  const toast = useToast()
  const { user } = useSupabase()
  const { playSound } = useAudio()
  const effectiveUserId = user?.id || 'guest_user'

  const { shopState } = useShopState(effectiveUserId)
  const {
    ranks,
    bonuses,
    invested,
    highestRing,
    accountLevel,
    earnedSkillPoints,
    availableSkillPoints,
    nextSkillPointLevel,
    upgradeNode,
    resetTree
  } = useSkillTree(effectiveUserId)
  const { getSignatureLevel } = useHeroUpgrades(effectiveUserId)

  const [selectedHeroId, setSelectedHeroId] = useState<string>(ALL_HEROES[0].id)
  const [selectedNodeId, setSelectedNodeId] = useState<string>('off_power_core')
  const [showNodePopover, setShowNodePopover] = useState<boolean>(false)
  const [focusedSectorIndex, setFocusedSectorIndex] = useState<number | null>(null)
  const [extraHorizonRings, setExtraHorizonRings] = useState<number>(0)
  const [confirmResetOpen, setConfirmResetOpen] = useState(false)

  // Pan & Zoom state for the infinite radial star-chart
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
  const [zoom, setZoom] = useState<number>(0.88)
  const [isDragging, setIsDragging] = useState(false)
  const dragStateRef = useRef<{
    active: boolean
    pointerId: number
    startX: number
    startY: number
    originPanX: number
    originPanY: number
    moved: boolean
  } | null>(null)
  const viewportRef = useRef<HTMLDivElement>(null)

  const visibleMaxRing = useMemo(
    () => Math.max(5, highestRing + 2) + extraHorizonRings,
    [highestRing, extraHorizonRings]
  )

  const constellationNodes = useMemo(
    () => buildConstellationGraph(visibleMaxRing),
    [visibleMaxRing]
  )

  const nodeLayoutMap = useMemo(() => {
    const m = new Map<string, ConstellationNodeLayout>()
    for (const item of constellationNodes) {
      m.set(item.node.id, item)
    }
    return m
  }, [constellationNodes])

  const selectedNode = useMemo(() => resolveSkillTreeNode(selectedNodeId) || null, [selectedNodeId])
  const selectedLayout = nodeLayoutMap.get(selectedNodeId) || null

  // Track which sectors have active investment for subtle illuminated wedges
  const sectorInvestmentCounts = useMemo(() => {
    const counts = new Array(INFINITE_CONSTELLATION_SECTORS.length).fill(0)
    for (const item of constellationNodes) {
      const r = ranks[item.node.id] || 0
      if (r > 0) counts[item.sectorIndex] += r
    }
    return counts
  }, [constellationNodes, ranks])

  const focusSector = useCallback((sectorIdx: number | null) => {
    setFocusedSectorIndex(sectorIdx)
    if (sectorIdx === null) {
      setPan({ x: 0, y: 0 })
      setZoom(0.88)
      return
    }
    const sec = INFINITE_CONSTELLATION_SECTORS[sectorIdx]
    const targetDist = 240
    setPan({
      x: -Math.cos(sec.angleRad) * targetDist * 0.9,
      y: -Math.sin(sec.angleRad) * targetDist * 0.9
    })
    setZoom(0.95)
  }, [])

  const cycleSector = useCallback(
    (delta: -1 | 1) => {
      if (focusedSectorIndex === null) {
        focusSector(delta === 1 ? 0 : INFINITE_CONSTELLATION_SECTORS.length - 1)
        return
      }
      const next =
        (focusedSectorIndex + delta + INFINITE_CONSTELLATION_SECTORS.length) %
        INFINITE_CONSTELLATION_SECTORS.length
      focusSector(next)
    },
    [focusedSectorIndex, focusSector]
  )

  // Support non-passive mouse wheel zoom inside the star-chart container
  useEffect(() => {
    const el = viewportRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const factor = e.deltaY < 0 ? 1.1 : 0.91
      setZoom((prev) => Math.max(0.28, Math.min(1.85, Number((prev * factor).toFixed(3)))))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  const handleSelectNode = useCallback(
    (nodeId: string) => {
      setSelectedNodeId(nodeId)
      setShowNodePopover(true)
      playSound('select')
    },
    [playSound]
  )

  const focusNodeOnChart = useCallback(
    (nodeId: string) => {
      setSelectedNodeId(nodeId)
      setShowNodePopover(true)
      const layout = nodeLayoutMap.get(nodeId)
      if (layout) {
        const targetZoom = Math.max(zoom, 0.9)
        setZoom(targetZoom)
        setPan({
          x: -layout.x * targetZoom,
          y: -layout.y * targetZoom
        })
      }
    },
    [nodeLayoutMap, zoom]
  )

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const targetEl = e.target as Element | null
    if (
      targetEl?.closest(
        'button, select, a, [role="button"], [data-constellation-node], [data-node-popover]'
      )
    ) {
      return
    }
    e.currentTarget.setPointerCapture(e.pointerId)
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originPanX: pan.x,
      originPanY: pan.y,
      moved: false
    }
    setIsDragging(true)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current
    if (!drag || !drag.active) return
    const dx = e.clientX - drag.startX
    const dy = e.clientY - drag.startY
    if (Math.hypot(dx, dy) > 4) {
      drag.moved = true
    }
    setPan({
      x: drag.originPanX + dx,
      y: drag.originPanY + dy
    })
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current
    dragStateRef.current = null
    setIsDragging(false)
    const targetEl = e.target as Element | null
    if (
      drag &&
      !drag.moved &&
      !targetEl?.closest(
        'button, select, a, [role="button"], [data-constellation-node], [data-node-popover]'
      )
    ) {
      setShowNodePopover(false)
    }
  }

  const handleUpgrade = (nodeId: string) => {
    const res = upgradeNode(nodeId)
    const node = resolveSkillTreeNode(nodeId)
    if (!res.success) {
      playSound('error')
      if (res.error) toast.warning(res.error)
      return
    }
    playSound('upgrade')
    toast.success(`${node?.name || 'Node'} upgraded to Rank ${res.newRank}/${node?.maxRank || ''}!`)
  }

  const handleConfirmReset = () => {
    const res = resetTree()
    setConfirmResetOpen(false)
    if (!res.success) {
      playSound('error')
      if (res.error) toast.info(res.error)
      return
    }
    playSound('coin')
    const spLabel = `${res.refundedSkillPoints} Skill Point${res.refundedSkillPoints === 1 ? '' : 's'}`
    toast.success(`Reset complete! Refunded ${spLabel}.`)
  }

  // Compute RPG Operative Attributes & Live Statistics for right-hand telemetry panel
  const previewHero = useMemo(
    () => ALL_HEROES.find((h) => h.id === selectedHeroId) || ALL_HEROES[0],
    [selectedHeroId]
  )
  const heroSigLevel = getSignatureLevel(previewHero.id)
  const heroBaseMoveSpeed = Math.round(
    previewHero.speed * GAME_CONFIG.BASE_PLAYER_SPEED * (1 + bonuses.speedMultiplierBonus)
  )
  const heroTotalHp = previewHero.hp + bonuses.bonusHp
  const heroFireRateBonus = getHeroFireRateBonus(previewHero.id, heroSigLevel)
  const effectiveMagnetPx = Math.round(
    COIN_CONFIG.COIN_MAGNET_RANGE * (1 + bonuses.magnetRangeMultiplierBonus)
  )

  const attributeScores = useMemo(() => {
    const combatBase =
      (ranks.off_power_core || 0) + (ranks.off_boss_breaker || 0) + sectorInvestmentCounts[0]
    const precisionBase = (ranks.off_overclock || 0) + (ranks.off_precision || 0) + sectorInvestmentCounts[1]
    const fortitudeBase =
      (ranks.def_hull_plating || 0) + (ranks.def_reactive_armor || 0) + sectorInvestmentCounts[4]
    const agilityBase = (ranks.def_thrusters || 0) + (ranks.def_magnet_field || 0) + sectorInvestmentCounts[5]
    const telemetryBase =
      (ranks.eco_xp_routing || 0) + (ranks.eco_reroll_protocol || 0) + sectorInvestmentCounts[3]
    const salvageBase =
      (ranks.eco_banish_protocol || 0) + (ranks.eco_bounty_salvage || 0) + sectorInvestmentCounts[2]
    return [
      { label: 'FIREPOWER', value: 10 + combatBase },
      { label: 'PRECISION', value: 10 + precisionBase },
      { label: 'FORTITUDE', value: 10 + fortitudeBase },
      { label: 'AGILITY', value: 10 + agilityBase },
      { label: 'TELEMETRY', value: 10 + telemetryBase },
      { label: 'SALVAGE LUCK', value: 10 + salvageBase }
    ]
  }, [ranks, sectorInvestmentCounts])

  // Selected node upgrade calculation
  const selectedRank = selectedNode ? ranks[selectedNode.id] || 0 : 0
  const selectedMaxed = selectedNode ? selectedRank >= selectedNode.maxRank : false
  const selectedPrereqsMet = selectedNode ? areSkillPrerequisitesMet(selectedNode, ranks) : false
  const selectedMissingPrereqs = selectedNode
    ? getMissingSkillPrerequisites(selectedNode, ranks)
    : []
  const selectedNextCost = selectedNode ? getNextSkillRankCost(selectedNode, selectedRank) : null
  const selectedRequiredSp = selectedNextCost?.skillPoints ?? 1
  const selectedHasSkillPoints = selectedNextCost
    ? availableSkillPoints >= selectedRequiredSp
    : false
  const selectedHasCoins = selectedNextCost ? shopState.balance >= selectedNextCost.coins : false
  const selectedMat = selectedNextCost?.material
  const selectedOwnedMat = selectedMat ? shopState.bossMaterials[selectedMat.materialId] || 0 : 0
  const selectedHasMat = selectedMat ? selectedOwnedMat >= selectedMat.quantity : true
  const selectedMatInfo = selectedMat ? getBossMaterialInfo(selectedMat.materialId) : null
  const selectedCanAfford = Boolean(
    selectedNode &&
      selectedNextCost &&
      selectedPrereqsMet &&
      selectedHasSkillPoints &&
      selectedHasCoins &&
      selectedHasMat
  )
  const selectedSector = selectedLayout
    ? INFINITE_CONSTELLATION_SECTORS[selectedLayout.sectorIndex]
    : null
  const selectedCurrentBonusLabel =
    selectedNode && selectedRank > 0 ? selectedNode.formatBonusAtRank(selectedRank) : 'Not unlocked yet'
  const selectedNextBonusLabel =
    selectedNode && !selectedMaxed ? selectedNode.formatBonusAtRank(selectedRank + 1) : null
  const selectedMaxBonusLabel = selectedNode
    ? selectedNode.formatBonusAtRank(selectedNode.maxRank)
    : null

  const outerRingRadius = 376 + (visibleMaxRing - 4) * 212 + 190

  return (
    <div className="flex-1 flex flex-col bg-[#080B12] text-slate-100 select-none overflow-hidden min-h-[calc(100vh-4rem)]">
      {/* Atmospheric Top Header Bar (matching < TALENT TREE > layout) */}
      <header className="relative z-20 border-b border-white/10 bg-[#0D131D]/95 backdrop-blur-md px-4 sm:px-6 py-2.5">
        <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Left: Back Action & Progression Totals */}
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => navigate('/hq')}
              className="px-3 py-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Back to HQ
            </button>
            <div className="hidden sm:flex items-center gap-3 text-xs font-mono text-slate-300 tabular-nums">
              <span>
                Ranks <strong className="text-amber-300">{invested.totalRanks}</strong> / ∞
              </span>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span>
                Ring <strong className="text-slate-100">{highestRing}</strong>
              </span>
            </div>
          </div>

          {/* Center: < TALENT TREE > Sector Switcher */}
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => cycleSector(-1)}
              aria-label="Focus previous constellation sector"
              className="w-8 h-8 rounded-md border border-white/10 bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-200 hover:text-amber-300 transition-colors cursor-pointer"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => focusSector(null)}
              className="text-center cursor-pointer group"
              title="Center constellation view"
            >
              <h1 className="font-display text-sm sm:text-base font-extrabold tracking-[0.26em] text-slate-100 group-hover:text-amber-200 transition-colors uppercase whitespace-nowrap">
                {focusedSectorIndex !== null
                  ? `UPGRADE TREE · ${INFINITE_CONSTELLATION_SECTORS[focusedSectorIndex].name}`
                  : 'UPGRADE TREE'}
              </h1>
            </button>
            <button
              type="button"
              onClick={() => cycleSector(1)}
              aria-label="Focus next constellation sector"
              className="w-8 h-8 rounded-md border border-white/10 bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-200 hover:text-amber-300 transition-colors cursor-pointer"
            >
              ›
            </button>
          </div>

          {/* Right: Skill Points & Full Refund */}
          <div className="flex items-center gap-3">
            <div className="text-right font-mono tabular-nums">
              <span className="text-xs text-slate-400 mr-2 hidden sm:inline">Skill Points</span>
              <span className="text-sm font-bold text-amber-300">
                {availableSkillPoints} / {earnedSkillPoints} SP
              </span>
              <span className="text-[11px] text-slate-400 ml-2 hidden md:inline">
                Lv.{accountLevel} · Next SP Lv.{nextSkillPointLevel}
              </span>
            </div>
            <button
              type="button"
              disabled={invested.totalRanks === 0}
              onClick={() => setConfirmResetOpen(true)}
              className={`px-3.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                invested.totalRanks > 0
                  ? 'border-amber-400/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 cursor-pointer'
                  : 'border-white/10 bg-white/5 text-slate-500 cursor-not-allowed'
              }`}
            >
              Reset All
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Viewport: Infinite Radial Constellation (Left) + RPG Telemetry Sidebar (Right) */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[minmax(0,1.65fr)_minmax(350px,1fr)] max-w-[1680px] w-full mx-auto overflow-hidden">
        {/* LEFT PANEL: Infinite Pan/Zoom Constellation Canvas */}
        <section
          aria-label="Infinite radial upgrade constellation"
          ref={viewportRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`relative min-h-[520px] lg:min-h-0 bg-[radial-gradient(circle_at_50%_50%,#141D2A_0%,#0B1018_60%,#070A10_100%)] border-b lg:border-b-0 lg:border-r border-white/10 overflow-hidden ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          {/* Top-Left Summary HUD Overlay (replaces Points Unlocked / Points Assigned / Unlock New Point) */}
          <div className="absolute top-4 left-4 z-10 space-y-2 pointer-events-auto">
            <div className="rounded-lg border border-white/12 bg-[#0B0F17]/88 backdrop-blur-md px-3.5 py-2.5 space-y-1 shadow-xl">
              <div className="flex items-center justify-between gap-6 text-xs">
                <span className="text-amber-300/90 font-medium">Available Skill Points:</span>
                <span className="font-mono font-bold text-amber-300 tabular-nums">
                  {availableSkillPoints} / {earnedSkillPoints} SP
                </span>
              </div>
              <div className="flex items-center justify-between gap-6 text-xs">
                <span className="text-slate-300 font-medium">Account Level:</span>
                <span className="font-mono font-semibold text-sky-300 tabular-nums">
                  Lv. {accountLevel} (Next SP: Lv. {nextSkillPointLevel})
                </span>
              </div>
              <div className="flex items-center justify-between gap-6 text-xs">
                <span className="text-amber-300/90 font-medium">Ranks Invested:</span>
                <span className="font-mono font-bold text-white tabular-nums">
                  {invested.totalRanks} / ∞
                </span>
              </div>
              <div className="flex items-center justify-between gap-6 text-xs">
                <span className="text-slate-400">Unlocked Depth:</span>
                <span className="font-mono font-semibold text-white tabular-nums">
                  Ring {highestRing} ({visibleMaxRing} shown)
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setExtraHorizonRings((r) => r + 1)
                setZoom((z) => Math.max(0.32, Number((z * 0.9).toFixed(2))))
              }}
              className="w-full rounded-lg border border-amber-300/35 bg-[#121823]/90 hover:bg-[#192232] px-3 py-1.5 text-xs font-semibold text-amber-200 transition-colors cursor-pointer text-center shadow-lg whitespace-nowrap"
            >
              Reveal Next Ring (Ring {visibleMaxRing + 1})
            </button>
          </div>

          {/* Bottom-Left Controls Hint (hidden when an upgrade card is open so nothing overlaps) */}
          {!showNodePopover && (
            <div className="absolute bottom-4 left-4 z-10 pointer-events-none hidden sm:block">
              <p className="text-[11px] text-slate-400 bg-[#0B0F17]/80 px-2.5 py-1 rounded border border-white/8">
                Drag to pan · Scroll to zoom · Click any upgrade to see what it does · Double-click to upgrade
              </p>
            </div>
          )}

          {/* On-Canvas Clicked Upgrade Explanation Card */}
          {showNodePopover && selectedNode && (
            <div
              data-node-popover="true"
              role="region"
              aria-label={`${selectedNode.name} upgrade details`}
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute bottom-4 left-4 right-4 sm:right-auto sm:w-[410px] max-w-[calc(100%-2rem)] z-20 rounded-xl border bg-[#0E1420]/96 backdrop-blur-md p-4 shadow-2xl space-y-3 pointer-events-auto"
              style={{
                borderColor: selectedSector
                  ? `${selectedSector.accentColor}66`
                  : 'rgba(251, 191, 36, 0.38)'
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-10 h-10 rounded-lg border bg-[#080C14] flex items-center justify-center text-xl shrink-0"
                    style={{
                      borderColor: selectedSector
                        ? `${selectedSector.accentColor}55`
                        : 'rgba(251, 191, 36, 0.35)'
                    }}
                  >
                    {selectedNode.icon}
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-display font-bold text-white text-base leading-tight truncate">
                      {selectedNode.name}
                    </h2>
                    <p className="text-[11px] font-mono text-amber-300/90 tabular-nums mt-0.5">
                      {selectedSector ? `${selectedSector.name} · ` : ''}Ring{' '}
                      {selectedLayout?.ring ?? 1}
                      {selectedLayout?.isKeystone ? ' · Keystone' : ''} · Rank {selectedRank}/
                      {selectedNode.maxRank}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowNodePopover(false)}
                  aria-label="Close upgrade details"
                  className="w-7 h-7 rounded-md border border-white/10 bg-white/5 hover:bg-white/15 flex items-center justify-center text-slate-300 hover:text-white text-sm leading-none cursor-pointer shrink-0"
                >
                  ×
                </button>
              </div>

              <div className="rounded-lg border border-white/10 bg-[#080C14]/85 p-3 space-y-2.5">
                <div>
                  <p className="text-[10px] font-mono font-bold uppercase tracking-[0.16em] text-slate-400">
                    What This Upgrade Does
                  </p>
                  <p className="text-xs sm:text-sm text-slate-100 leading-relaxed mt-1">
                    {selectedNode.perRankDescription}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/8 text-xs">
                  <div className="rounded-md bg-[#0E1522] border border-white/8 px-2.5 py-1.5">
                    <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                      Current Effect
                    </p>
                    <p
                      className={`font-mono font-semibold mt-0.5 tabular-nums ${
                        selectedRank > 0 ? 'text-amber-300' : 'text-slate-400'
                      }`}
                    >
                      {selectedCurrentBonusLabel}
                    </p>
                  </div>
                  <div className="rounded-md bg-[#0E1522] border border-white/8 px-2.5 py-1.5">
                    <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                      {selectedMaxed ? 'Max Potential' : `Next (Rank ${selectedRank + 1})`}
                    </p>
                    <p className="font-mono font-semibold mt-0.5 tabular-nums text-emerald-300">
                      {selectedNextBonusLabel ?? 'Maxed Out'}
                    </p>
                  </div>
                </div>

                {!selectedMaxed && selectedMaxBonusLabel && selectedNode.maxRank > 1 && (
                  <p className="text-[11px] font-mono text-slate-400 tabular-nums">
                    At Max Rank ({selectedNode.maxRank}/{selectedNode.maxRank}):{' '}
                    <span className="text-slate-200">{selectedMaxBonusLabel}</span>
                  </p>
                )}
              </div>

              {!selectedMaxed && !selectedPrereqsMet && selectedMissingPrereqs.length > 0 && (
                <div className="rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs space-y-1.5">
                  <p className="text-rose-200 font-medium">Locked — prerequisite required:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedMissingPrereqs.map((req) => (
                      <button
                        key={req.node.id}
                        type="button"
                        onClick={() => focusNodeOnChart(req.node.id)}
                        className="px-2 py-0.5 rounded border border-rose-300/35 bg-[#120D14] hover:bg-rose-500/20 text-[11px] font-mono text-rose-100 cursor-pointer whitespace-nowrap"
                      >
                        {req.node.name} ({req.currentRank}/{req.requiredRank}) →
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between gap-3 pt-1">
                {!selectedMaxed && selectedNextCost ? (
                  <div className="text-xs font-mono tabular-nums">
                    <span
                      className={
                        selectedHasSkillPoints ? 'text-amber-300 font-bold' : 'text-rose-400 font-bold'
                      }
                    >
                      {selectedNextCost.skillPoints} Skill Point
                      {selectedNextCost.skillPoints === 1 ? '' : 's'}
                    </span>
                    {!selectedHasSkillPoints && (
                      <span className="text-[11px] text-slate-400 block">
                        Earn 1 SP every 5 levels (Next at Lv.{nextSkillPointLevel})
                      </span>
                    )}
                    {selectedNextCost.coins > 0 && (
                      <span
                        className={selectedHasCoins ? 'text-amber-200 block' : 'text-rose-400 block'}
                      >
                        + {selectedNextCost.coins.toLocaleString()} Coins
                      </span>
                    )}
                    {selectedMatInfo && selectedMat && (
                      <span
                        className={selectedHasMat ? 'text-emerald-300 block' : 'text-rose-400 block'}
                      >
                        + {selectedMat.quantity}× {selectedMatInfo.name} ({selectedOwnedMat}/
                        {selectedMat.quantity})
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="text-xs font-mono font-bold text-amber-300 uppercase">
                    Fully Upgraded
                  </span>
                )}

                {!selectedMaxed && (
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={!selectedCanAfford}
                    onClick={() => handleUpgrade(selectedNode.id)}
                    data-sound-custom="true"
                    className="whitespace-nowrap shrink-0"
                  >
                    {selectedPrereqsMet
                      ? selectedCanAfford
                        ? 'Upgrade (+1 Rank)'
                        : 'Need Skill Point'
                      : 'Locked'}
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* Bottom-Right Zoom & Center Toolbar */}
          <div className="absolute bottom-4 right-4 z-10 flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#0B0F17]/90 backdrop-blur-md p-1 shadow-xl">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.28, Number((z - 0.14).toFixed(2))))}
              className="w-8 h-8 rounded hover:bg-white/10 text-sm font-bold text-slate-200 cursor-pointer"
              aria-label="Zoom out constellation"
            >
              -
            </button>
            <button
              type="button"
              onClick={() => focusSector(null)}
              className="px-2.5 h-8 rounded hover:bg-white/10 text-xs font-mono text-slate-200 tabular-nums cursor-pointer whitespace-nowrap"
              title="Reset view to center seal"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.85, Number((z + 0.14).toFixed(2))))}
              className="w-8 h-8 rounded hover:bg-white/10 text-sm font-bold text-slate-200 cursor-pointer"
              aria-label="Zoom in constellation"
            >
              +
            </button>
          </div>

          {/* Interactive Centered Constellation Canvas Layer */}
          <div
            className="absolute inset-0 flex items-center justify-center pointer-events-none"
            style={{
              transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
              transformOrigin: 'center center'
            }}
          >
            <svg
              width={2200}
              height={2200}
              viewBox="-1100 -1100 2200 2200"
              className="overflow-visible pointer-events-auto"
              role="img"
              aria-label="Infinite Radial Talent Constellation"
            >
              <defs>
                <radialGradient id="sealCoreGrad" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#1D2636" />
                  <stop offset="70%" stopColor="#10151F" />
                  <stop offset="100%" stopColor="#080C12" />
                </radialGradient>
                <filter id="goldNodeGlow" x="-45%" y="-45%" width="190%" height="190%">
                  <feGaussianBlur stdDeviation="5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Active Sector Wedges (subtle shaded radial pie slices matching screenshot) */}
              {INFINITE_CONSTELLATION_SECTORS.map((sec, sIdx) => {
                const startA = sec.dividerAngleRad
                const endA = sec.dividerAngleRad + Math.PI / 3
                const hasInvestment = sectorInvestmentCounts[sIdx] > 0 || focusedSectorIndex === sIdx
                return (
                  <g key={`wedge-${sec.id}`} pointerEvents="none">
                    <path
                      d={getArcWedgePath(72, outerRingRadius, startA, endA)}
                      fill={hasInvestment ? sec.glowRgba : 'rgba(15, 23, 38, 0.28)'}
                      opacity={focusedSectorIndex === sIdx ? 1 : hasInvestment ? 0.85 : 0.45}
                    />
                    {/* Radial divider line */}
                    <line
                      x1={Math.cos(startA) * 72}
                      y1={Math.sin(startA) * 72}
                      x2={Math.cos(startA) * outerRingRadius}
                      y2={Math.sin(startA) * outerRingRadius}
                      stroke="rgba(226, 232, 240, 0.14)"
                      strokeWidth={1.4}
                    />
                  </g>
                )
              })}

              {/* Subtle Concentric Celestial Orbit Circles for Rings */}
              {[132, 220, 306].map((r, idx) => (
                <circle
                  key={`core-orbit-${idx}`}
                  cx={0}
                  cy={0}
                  r={r}
                  fill="none"
                  stroke="rgba(148, 163, 184, 0.09)"
                  strokeDasharray="4 8"
                  strokeWidth={1}
                  pointerEvents="none"
                />
              ))}
              {Array.from({ length: Math.max(0, visibleMaxRing - 3) }).map((_, idx) => {
                const ringNum = idx + 4
                const ringR = 376 + (ringNum - 4) * 212 + 138
                return (
                  <g key={`inf-orbit-${ringNum}`} pointerEvents="none">
                    <circle
                      cx={0}
                      cy={0}
                      r={ringR}
                      fill="none"
                      stroke="rgba(212, 163, 89, 0.1)"
                      strokeDasharray="6 10"
                      strokeWidth={1}
                    />
                    <text
                      x={12}
                      y={-ringR - 8}
                      fill="rgba(212, 163, 89, 0.45)"
                      fontSize="11"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      RING {ringNum}
                    </text>
                  </g>
                )
              })}

              {/* Sector Perimeter Labels */}
              {INFINITE_CONSTELLATION_SECTORS.map((sec) => {
                const labelR = 352
                return (
                  <text
                    key={`label-${sec.id}`}
                    x={Math.cos(sec.angleRad) * labelR}
                    y={Math.sin(sec.angleRad) * labelR}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="rgba(226, 232, 240, 0.42)"
                    fontSize="11"
                    fontWeight="700"
                    letterSpacing="2"
                    pointerEvents="none"
                  >
                    {sec.name.toUpperCase()}
                  </text>
                )
              })}

              {/* Constellation Connection Edges */}
              {constellationNodes.map((item) => {
                const childRank = ranks[item.node.id] || 0
                const childUnlocked = areSkillPrerequisitesMet(item.node, ranks)
                return item.connections.map((parentId) => {
                  const isSeal = parentId === '__CORE_SEAL__'
                  const parentCoords = isSeal ? { x: 0, y: 0 } : nodeLayoutMap.get(parentId)
                  if (!parentCoords) return null
                  const parentRank = isSeal ? 1 : ranks[parentId] || 0
                  const lineActive = childRank > 0 && parentRank > 0
                  const lineAvailable = childUnlocked && !lineActive
                  return (
                    <line
                      key={`edge-${parentId}-${item.node.id}`}
                      x1={parentCoords.x}
                      y1={parentCoords.y}
                      x2={item.x}
                      y2={item.y}
                      stroke={
                        lineActive
                          ? '#F59E0B'
                          : lineAvailable
                            ? 'rgba(226, 232, 240, 0.42)'
                            : 'rgba(100, 116, 139, 0.25)'
                      }
                      strokeWidth={lineActive ? 3.2 : lineAvailable ? 2 : 1.5}
                      filter={lineActive ? 'url(#goldNodeGlow)' : undefined}
                      pointerEvents="none"
                    />
                  )
                })
              })}

              {/* Center Medallion Protocol Seal (modeled after screenshot center circle) */}
              <g
                data-constellation-node="__CORE_SEAL__"
                className="cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation()
                  focusSector(null)
                }}
                role="button"
                tabIndex={0}
                aria-label="Center Protocol Medallion"
              >
                <circle
                  cx={0}
                  cy={0}
                  r={70}
                  fill="url(#sealCoreGrad)"
                  stroke="#C99B4E"
                  strokeWidth={2.5}
                />
                <circle
                  cx={0}
                  cy={0}
                  r={60}
                  fill="none"
                  stroke="rgba(201, 155, 78, 0.48)"
                  strokeWidth={1.2}
                />
                <polygon
                  points="0,-48 42,26 -42,26"
                  fill="none"
                  stroke="#C99B4E"
                  strokeWidth={1.8}
                  opacity={0.85}
                />
                <polygon
                  points="0,48 42,-26 -42,-26"
                  fill="none"
                  stroke="rgba(201, 155, 78, 0.4)"
                  strokeWidth={1.2}
                />
                <circle
                  cx={0}
                  cy={0}
                  r={22}
                  fill="#0E131D"
                  stroke="#E5B96B"
                  strokeWidth={1.8}
                />
                <circle cx={0} cy={0} r={7} fill="#F59E0B" />
              </g>

              {/* All Constellation Nodes (Core Rings 1-3 + Endless Outer Rings 4..∞) */}
              {constellationNodes.map((item) => {
                const { node } = item
                const curRank = ranks[node.id] || 0
                const isMaxed = curRank >= node.maxRank
                const prereqsMet = areSkillPrerequisitesMet(node, ranks)
                const isSelected = selectedNodeId === node.id
                const radius = item.isKeystone ? 28 : item.isCore ? 23 : 20

                const nextCost = getNextSkillRankCost(node, curRank)
                const matOwned = nextCost?.material
                  ? shopState.bossMaterials[nextCost.material.materialId] || 0
                  : 0
                const affordableNow = Boolean(
                  nextCost &&
                    prereqsMet &&
                    availableSkillPoints >= nextCost.skillPoints &&
                    shopState.balance >= nextCost.coins &&
                    (!nextCost.material || matOwned >= nextCost.material.quantity)
                )

                const strokeColor = isSelected
                  ? '#FDE68A'
                  : isMaxed
                    ? '#F59E0B'
                    : curRank > 0
                      ? '#E5A93B'
                      : prereqsMet
                        ? '#CBD5E1'
                        : '#475569'

                return (
                  <g
                    key={node.id}
                    data-constellation-node={node.id}
                    data-sound-custom="true"
                    transform={`translate(${item.x}, ${item.y})`}
                    className="cursor-pointer"
                    role="button"
                    tabIndex={0}
                    aria-label={`${node.name} Rank ${curRank} of ${node.maxRank}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      handleSelectNode(node.id)
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation()
                      handleSelectNode(node.id)
                      if (!isMaxed && prereqsMet) {
                        handleUpgrade(node.id)
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        handleSelectNode(node.id)
                      }
                    }}
                  >
                    {/* Generous transparent hit area so clicks near rims/pips always register */}
                    <circle cx={0} cy={0} r={radius + 11} fill="transparent" />

                    {/* Outer Glow Halo for Selected / Invested Nodes */}
                    {(curRank > 0 || isSelected) && (
                      <circle
                        cx={0}
                        cy={0}
                        r={radius + 6}
                        fill="none"
                        stroke={isSelected ? 'rgba(253, 230, 138, 0.5)' : 'rgba(245, 158, 11, 0.32)'}
                        strokeWidth={isSelected ? 2.5 : 1.8}
                      />
                    )}

                    {/* Main Octagonal Medallion (matching screenshot nodes) */}
                    <polygon
                      points={getOctagonPoints(radius)}
                      fill={
                        curRank > 0
                          ? '#231D15'
                          : prereqsMet
                            ? '#161F2D'
                            : '#0E141E'
                      }
                      stroke={strokeColor}
                      strokeWidth={isSelected ? 3 : curRank > 0 ? 2.5 : 1.8}
                      filter={curRank > 0 || isSelected ? 'url(#goldNodeGlow)' : undefined}
                    />

                    {/* Inner Subtle Ring */}
                    <circle
                      cx={0}
                      cy={0}
                      r={radius - 6}
                      fill="none"
                      stroke={curRank > 0 ? 'rgba(245, 158, 11, 0.35)' : 'rgba(148, 163, 184, 0.16)'}
                      strokeWidth={1}
                    />

                    {/* 3 Decorative Socket Pips along lower rim (iconic detail from screenshot) */}
                    {[-0.38, 0, 0.38].map((offsetAngle, pipIdx) => {
                      const a = Math.PI / 2 + offsetAngle
                      const px = Math.cos(a) * (radius + 2.5)
                      const py = Math.sin(a) * (radius + 2.5)
                      const pipLit = curRank > pipIdx
                      return (
                        <circle
                          key={`pip-${pipIdx}`}
                          cx={px}
                          cy={py}
                          r={2.8}
                          fill={pipLit ? '#FDE68A' : '#1E293B'}
                          stroke={pipLit ? '#F59E0B' : strokeColor}
                          strokeWidth={1.1}
                        />
                      )
                    })}

                    {/* Node Icon / Short Glyph */}
                    <text
                      x={0}
                      y={1}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={item.isKeystone ? '17' : '14'}
                      opacity={prereqsMet || curRank > 0 ? 1 : 0.48}
                    >
                      {node.icon}
                    </text>

                    {/* Affordable indicator dot at top-right edge */}
                    {affordableNow && !isMaxed && (
                      <circle
                        cx={radius * 0.72}
                        cy={-radius * 0.72}
                        r={4}
                        fill="#34D399"
                        stroke="#06281E"
                        strokeWidth={1.2}
                      />
                    )}

                    {/* Clean Rank Counter beneath medallion */}
                    <text
                      x={0}
                      y={radius + 14}
                      textAnchor="middle"
                      fill={
                        isMaxed
                          ? '#FDE68A'
                          : curRank > 0
                            ? '#F59E0B'
                            : prereqsMet
                              ? '#CBD5E1'
                              : '#64748B'
                      }
                      fontSize="10"
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {curRank}/{node.maxRank}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>
        </section>

        {/* RIGHT PANEL: RPG Operative Attributes, Statistics & Selected Node Upgrade Inspector */}
        <aside className="bg-[#0B0F17] border-l border-white/10 p-4 sm:p-5 flex flex-col gap-3.5 overflow-y-auto">
          {/* Selected Node Upgrade Action Card */}
          {selectedNode && (
            <div className="rounded-lg border border-amber-400/30 bg-[#121722] p-3.5 space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-10 h-10 rounded-lg border border-amber-300/35 bg-[#0A0E16] flex items-center justify-center text-xl shrink-0">
                    {selectedNode.icon}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="font-display font-bold text-white text-base truncate">
                        {selectedNode.name}
                      </h2>
                    </div>
                    <p className="text-[11px] font-mono text-amber-300/90 tabular-nums">
                      {selectedSector ? `${selectedSector.name} · ` : ''}Ring{' '}
                      {selectedLayout?.ring ?? 1} · Rank {selectedRank} / {selectedNode.maxRank}
                    </p>
                  </div>
                </div>

                {!selectedMaxed ? (
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={!selectedCanAfford}
                    onClick={() => handleUpgrade(selectedNode.id)}
                    data-sound-custom="true"
                    className="whitespace-nowrap shrink-0"
                  >
                    {selectedPrereqsMet ? 'Upgrade' : 'Locked'}
                  </Button>
                ) : (
                  <span className="text-xs font-mono font-bold text-amber-300 uppercase shrink-0 pt-1">
                    Maxed
                  </span>
                )}
              </div>

              <div className="rounded border border-white/8 bg-[#0A0E16]/80 px-2.5 py-2 space-y-1">
                <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-slate-400">
                  What It Does
                </p>
                <p className="text-xs text-slate-200 leading-snug">
                  {selectedNode.perRankDescription}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="font-mono">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                    Current
                  </span>
                  <strong className={selectedRank > 0 ? 'text-amber-300' : 'text-slate-400'}>
                    {selectedRank > 0 ? selectedNode.formatBonusAtRank(selectedRank) : 'Inactive'}
                  </strong>
                </div>
                <div className="font-mono text-right">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                    {selectedMaxed ? 'Status' : `Next (Lv.${selectedRank + 1})`}
                  </span>
                  <strong className="text-emerald-300">
                    {selectedNextBonusLabel ?? 'Max Rank'}
                  </strong>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/8 text-xs">
                {!selectedMaxed && selectedPrereqsMet && selectedNextCost && (
                  <span className="font-mono tabular-nums">
                    <span className={selectedHasSkillPoints ? 'text-amber-300 font-bold' : 'text-rose-400 font-bold'}>
                      {selectedNextCost.skillPoints} Skill Point{selectedNextCost.skillPoints === 1 ? '' : 's'}
                    </span>
                    {selectedNextCost.coins > 0 && (
                      <span className={selectedHasCoins ? 'text-amber-200 ml-2' : 'text-rose-400 ml-2'}>
                        + {selectedNextCost.coins.toLocaleString()} Coins
                      </span>
                    )}
                    {selectedMatInfo && selectedMat && (
                      <span className={selectedHasMat ? 'text-emerald-300 ml-2' : 'text-rose-400 ml-2'}>
                        + {selectedMat.quantity}× {selectedMatInfo.name} ({selectedOwnedMat}/
                        {selectedMat.quantity})
                      </span>
                    )}
                  </span>
                )}
                {!selectedMaxed && !selectedPrereqsMet && (
                  <div className="flex flex-wrap items-center gap-1.5 text-rose-300/90">
                    <span>Requires</span>
                    {selectedMissingPrereqs.map((m) => (
                      <button
                        key={m.node.id}
                        type="button"
                        onClick={() => focusNodeOnChart(m.node.id)}
                        className="underline decoration-rose-400/50 hover:text-white cursor-pointer"
                      >
                        {m.node.name} Lv.{m.requiredRank}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => focusNodeOnChart(selectedNode.id)}
                  className="ml-auto text-[11px] font-mono text-slate-400 hover:text-amber-300 cursor-pointer whitespace-nowrap"
                >
                  Locate on Map
                </button>
              </div>
            </div>
          )}

          {/* PLAYER ATTRIBUTES Panel (direct stylistic homage to screenshot) */}
          <div className="rounded-lg border border-white/12 bg-[#10151F] p-3.5">
            <div className="flex items-center justify-between gap-2 pb-2 mb-2.5 border-b border-white/10">
              <h2 className="font-display text-xs font-extrabold tracking-[0.18em] text-slate-100 uppercase">
                OPERATIVE ATTRIBUTES
              </h2>
              <select
                aria-label="Preview hero attributes"
                value={selectedHeroId}
                onChange={(e) => setSelectedHeroId(e.target.value)}
                className="bg-[#090D14] border border-white/15 rounded px-2 py-0.5 text-[11px] text-amber-200 focus:outline-none focus:border-amber-400"
              >
                {ALL_HEROES.map((hero) => (
                  <option key={hero.id} value={hero.id}>
                    {hero.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-xs">
              {attributeScores.map((attr) => (
                <div key={attr.label} className="flex items-center justify-between gap-2">
                  <span className="text-amber-400/90 font-semibold tracking-wide">
                    {attr.label}
                  </span>
                  <span className="font-mono font-bold text-white tabular-nums">{attr.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* PLAYER STATISTICS Panel */}
          <div className="rounded-lg border border-white/12 bg-[#10151F] p-3.5">
            <h2 className="font-display text-xs font-extrabold tracking-[0.18em] text-slate-100 uppercase pb-2 mb-2.5 border-b border-white/10">
              OPERATIVE STATISTICS
            </h2>
            <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-amber-400/90">Max Health:</span>
                <span className="font-mono font-semibold text-white tabular-nums">
                  {heroTotalHp.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-amber-400/90">Bonus HP:</span>
                <span className="font-mono font-semibold text-emerald-300 tabular-nums">
                  +{bonuses.bonusHp}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-amber-400/90">Move Speed:</span>
                <span className="font-mono font-semibold text-white tabular-nums">
                  {heroBaseMoveSpeed} px/s
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-amber-400/90">Fire Tempo:</span>
                <span className="font-mono font-semibold text-white tabular-nums">
                  {Math.round((heroFireRateBonus + bonuses.fireRateMultiplierBonus) * 100)}%
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-amber-400/90">Magnet Radius:</span>
                <span className="font-mono font-semibold text-white tabular-nums">
                  {effectiveMagnetPx} px
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-amber-400/90">Core Nodes:</span>
                <span className="font-mono font-semibold text-white tabular-nums">
                  {SKILL_TREE_NODES.filter((n) => (ranks[n.id] || 0) > 0).length}/
                  {SKILL_TREE_NODES.length}
                </span>
              </div>
            </div>
          </div>

          {/* Two-Column Bottom Telemetry: COMBAT | SALVAGE & DEFENSE */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="rounded-lg border border-white/12 bg-[#10151F] p-3.5">
              <h3 className="font-display text-xs font-extrabold tracking-[0.18em] text-slate-100 uppercase pb-2 mb-2.5 border-b border-white/10">
                COMBAT
              </h3>
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-amber-400/90">Damage Bonus:</span>
                  <span className="font-mono font-semibold text-white tabular-nums">
                    +{(bonuses.damageMultiplierBonus * 100).toFixed(1).replace('.0', '')}%
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-amber-400/90">Attack Speed:</span>
                  <span className="font-mono font-semibold text-white tabular-nums">
                    +{(bonuses.fireRateMultiplierBonus * 100).toFixed(1).replace('.0', '')}%
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-amber-400/90">Boss Damage:</span>
                  <span className="font-mono font-semibold text-white tabular-nums">
                    +{(bonuses.bossDamageMultiplierBonus * 100).toFixed(1).replace('.0', '')}%
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-amber-400/90">Crit Chance:</span>
                  <span className="font-mono font-semibold text-white tabular-nums">
                    +{(bonuses.critChanceBonus * 100).toFixed(1).replace('.0', '')}%
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-amber-400/90">Crit Damage:</span>
                  <span className="font-mono font-semibold text-white tabular-nums">
                    +{(bonuses.critDamageBonus * 100).toFixed(1).replace('.0', '')}%
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-white/12 bg-[#10151F] p-3.5">
              <h3 className="font-display text-xs font-extrabold tracking-[0.18em] text-slate-100 uppercase pb-2 mb-2.5 border-b border-white/10">
                DEFENSE &amp; SALVAGE
              </h3>
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-amber-400/90">Armor Mitigation:</span>
                  <span className="font-mono font-semibold text-white tabular-nums">
                    {(bonuses.damageReductionBonus * 100).toFixed(1).replace('.0', '')}%
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-amber-400/90">Dash Cooldown:</span>
                  <span className="font-mono font-semibold text-white tabular-nums">
                    -{(bonuses.dashCooldownReduction * 100).toFixed(1).replace('.0', '')}%
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-amber-400/90">XP Gain Bonus:</span>
                  <span className="font-mono font-semibold text-white tabular-nums">
                    +{(bonuses.xpMultiplierBonus * 100).toFixed(1).replace('.0', '')}%
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-amber-400/90">Coin / Drop Luck:</span>
                  <span className="font-mono font-semibold text-white tabular-nums">
                    +{Math.round(bonuses.bonusCoinChance * 100)}% / +
                    {Math.round(bonuses.extraBossDropChance * 100)}%
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-amber-400/90">Draft Reroll/Banish:</span>
                  <span className="font-mono font-semibold text-white tabular-nums">
                    {bonuses.rerollCharges} / {bonuses.banishCharges}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Reset Confirmation Modal */}
      <Modal
        isOpen={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="Reset Upgrade Tree"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-300">
            Reset all <strong className="text-white">{invested.totalRanks}</strong> invested ranks
            and receive a <strong className="text-emerald-300">100% refund</strong> of{' '}
            <strong className="text-amber-300">
              {invested.skillPoints} Skill Point{invested.skillPoints === 1 ? '' : 's'}
            </strong>?
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setConfirmResetOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleConfirmReset}>
              Refund &amp; Reset
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export default UpgradeTreeView
