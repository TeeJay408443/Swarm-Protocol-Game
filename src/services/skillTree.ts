import { useEffect, useState } from 'react'
import {
  areSkillPrerequisitesMet,
  computeSkillTreeBonuses,
  computeSpentSkillTreeResources,
  getHighestInvestedRing,
  getMissingSkillPrerequisites,
  getNextSkillRankCost,
  getSkillTreeNodeById,
  resolveSkillTreeNode,
  type SkillTreeBonuses
} from '../config/skillTree'
import { PLAYABLE_BOSS_DROP_SETS } from '../config/bossCrafting'
import {
  creditBossMaterials,
  getShopAccountState,
  refundShopCoins,
  spendBossMaterials,
  spendShopCoins
} from './shop'

const SKILL_TREE_STORAGE_PREFIX = 'swarm_protocol_skill_tree_v1:'

export interface SkillTreeState {
  userId: string
  ranks: Record<string, number>
  updatedAt: string
}

export interface SkillUpgradeActionResult {
  success: boolean
  state: SkillTreeState
  bonuses: SkillTreeBonuses
  newRank?: number
  error?: string
}

export interface SkillResetActionResult {
  success: boolean
  state: SkillTreeState
  bonuses: SkillTreeBonuses
  refundedCoins: number
  refundedMaterials: Record<string, number>
  error?: string
}

const memoryFallback = new Map<string, SkillTreeState>()
const listeners = new Set<() => void>()

function effectiveUserKey(userId?: string | null): string {
  return userId || 'guest_user'
}

function createEmptyState(userId: string): SkillTreeState {
  return {
    userId,
    ranks: {},
    updatedAt: new Date().toISOString()
  }
}

function normalizeState(raw: unknown, userId: string): SkillTreeState {
  if (!raw || typeof raw !== 'object') {
    return createEmptyState(userId)
  }
  const obj = raw as Partial<SkillTreeState>
  const ranks: Record<string, number> = {}
  if (obj.ranks && typeof obj.ranks === 'object') {
    for (const [nodeId, rawValue] of Object.entries(obj.ranks)) {
      const node = resolveSkillTreeNode(nodeId)
      if (!node) continue
      const value = Math.floor(Number(rawValue) || 0)
      if (value > 0) {
        ranks[node.id] = Math.min(node.maxRank, value)
      }
    }
  }
  return {
    userId,
    ranks,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString()
  }
}

function readState(userId?: string | null): SkillTreeState {
  const key = effectiveUserKey(userId)
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(`${SKILL_TREE_STORAGE_PREFIX}${key}`)
      if (raw) {
        const parsed = normalizeState(JSON.parse(raw), key)
        memoryFallback.set(key, parsed)
        return parsed
      }
    }
  } catch {
    // Fallback to memory store in non-browser/test environments
  }
  return memoryFallback.get(key) || createEmptyState(key)
}

function writeState(state: SkillTreeState): void {
  const key = effectiveUserKey(state.userId)
  const normalized = normalizeState(state, key)
  memoryFallback.set(key, normalized)
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(`${SKILL_TREE_STORAGE_PREFIX}${key}`, JSON.stringify(normalized))
    }
  } catch {
    // Ignore storage quota errors
  }
  for (const listener of listeners) {
    listener()
  }
}

export function getSkillTreeState(userId?: string | null): SkillTreeState {
  return readState(userId)
}

export function getSkillTreeBonuses(userId?: string | null): SkillTreeBonuses {
  return computeSkillTreeBonuses(readState(userId).ranks)
}

export function getSkillNodeRank(userId: string | null | undefined, nodeId: string): number {
  return readState(userId).ranks[nodeId] || 0
}

function getBossMaterialName(materialId: string): string {
  return (
    PLAYABLE_BOSS_DROP_SETS.flatMap((boss) => boss.materials).find((m) => m.id === materialId)
      ?.name || materialId
  )
}

export function upgradeSkillNode(
  userId: string | null | undefined,
  nodeId: string
): SkillUpgradeActionResult {
  const key = effectiveUserKey(userId)
  const current = readState(key)
  const node = getSkillTreeNodeById(nodeId)

  if (!node) {
    return {
      success: false,
      state: current,
      bonuses: computeSkillTreeBonuses(current.ranks),
      error: 'Upgrade node not found.'
    }
  }

  const currentRank = current.ranks[node.id] || 0
  if (currentRank >= node.maxRank) {
    return {
      success: false,
      state: current,
      bonuses: computeSkillTreeBonuses(current.ranks),
      error: `${node.name} is already at maximum rank (${node.maxRank}/${node.maxRank}).`
    }
  }

  if (!areSkillPrerequisitesMet(node, current.ranks)) {
    const missing = getMissingSkillPrerequisites(node, current.ranks)
    const reqText = missing
      .map((item) => `${item.node.name} Lv.${item.requiredRank}`)
      .join(' and ')
    return {
      success: false,
      state: current,
      bonuses: computeSkillTreeBonuses(current.ranks),
      error: `Requires ${reqText} first.`
    }
  }

  const nextCost = getNextSkillRankCost(node, currentRank)
  if (!nextCost) {
    return {
      success: false,
      state: current,
      bonuses: computeSkillTreeBonuses(current.ranks),
      error: `${node.name} cannot be upgraded further.`
    }
  }

  // Pre-check BOTH Battle Coins and Boss Materials atomically before spending either resource
  const shop = getShopAccountState(key)
  if (shop.balance < nextCost.coins) {
    const needed = nextCost.coins - shop.balance
    return {
      success: false,
      state: current,
      bonuses: computeSkillTreeBonuses(current.ranks),
      error: `Need ${needed.toLocaleString()} more Battle Coins for ${node.name}.`
    }
  }

  if (nextCost.material && nextCost.material.quantity > 0) {
    const ownedMat = shop.bossMaterials[nextCost.material.materialId] || 0
    if (ownedMat < nextCost.material.quantity) {
      return {
        success: false,
        state: current,
        bonuses: computeSkillTreeBonuses(current.ranks),
        error: `Need ${nextCost.material.quantity}× ${getBossMaterialName(nextCost.material.materialId)}.`
      }
    }
  }

  const coinSpend = spendShopCoins(key, nextCost.coins)
  if (!coinSpend.success) {
    return {
      success: false,
      state: current,
      bonuses: computeSkillTreeBonuses(current.ranks),
      error: coinSpend.error || 'Insufficient Battle Coins.'
    }
  }

  if (nextCost.material && nextCost.material.quantity > 0) {
    const matSpend = spendBossMaterials(key, [nextCost.material])
    if (!matSpend.success) {
      refundShopCoins(key, nextCost.coins)
      return {
        success: false,
        state: current,
        bonuses: computeSkillTreeBonuses(current.ranks),
        error: matSpend.error || 'Insufficient boss materials.'
      }
    }
  }

  const newRank = currentRank + 1
  const nextState: SkillTreeState = {
    userId: key,
    ranks: {
      ...current.ranks,
      [node.id]: newRank
    },
    updatedAt: new Date().toISOString()
  }
  writeState(nextState)

  return {
    success: true,
    state: nextState,
    bonuses: computeSkillTreeBonuses(nextState.ranks),
    newRank
  }
}

/**
 * Reset all invested Upgrade Tree nodes and return 100% of spent Battle Coins and Boss Materials.
 */
export function resetSkillTree(userId?: string | null): SkillResetActionResult {
  const key = effectiveUserKey(userId)
  const current = readState(key)
  const spent = computeSpentSkillTreeResources(current.ranks)

  if (spent.totalRanks <= 0) {
    return {
      success: false,
      state: current,
      bonuses: computeSkillTreeBonuses(current.ranks),
      refundedCoins: 0,
      refundedMaterials: {},
      error: 'No Upgrade Tree nodes unlocked yet.'
    }
  }

  if (spent.coins > 0) {
    refundShopCoins(key, spent.coins)
  }
  if (Object.keys(spent.materials).length > 0) {
    creditBossMaterials(key, spent.materials)
  }

  const cleared = createEmptyState(key)
  writeState(cleared)

  return {
    success: true,
    state: cleared,
    bonuses: computeSkillTreeBonuses(cleared.ranks),
    refundedCoins: spent.coins,
    refundedMaterials: spent.materials
  }
}

export function subscribeSkillTree(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useSkillTree(userId?: string | null) {
  const key = effectiveUserKey(userId)
  const [state, setState] = useState<SkillTreeState>(() => readState(key))

  useEffect(() => {
    setState(readState(key))
    const unsubscribe = subscribeSkillTree(() => {
      setState(readState(key))
    })
    return unsubscribe
  }, [key])

  const bonuses = computeSkillTreeBonuses(state.ranks)
  const invested = computeSpentSkillTreeResources(state.ranks)
  const highestRing = getHighestInvestedRing(state.ranks)

  return {
    skillTreeState: state,
    ranks: state.ranks,
    bonuses,
    invested,
    highestRing,
    upgradeNode: (nodeId: string) => upgradeSkillNode(key, nodeId),
    resetTree: () => resetSkillTree(key)
  }
}
