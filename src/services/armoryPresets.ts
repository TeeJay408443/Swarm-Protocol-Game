import { useEffect, useState } from 'react'
import { ALL_HEROES } from '../config/unlockableHeroes'
import { isHeroUnlocked } from './heroUnlocks'
import { getLocalPlayerTelemetry } from './scores'
import {
  clampGearStars,
  equipShopRelic,
  equipShopWeapon,
  getHighestOwnedStar,
  getShopAccountState,
  getShopAccessoryById,
  getShopRelicById,
  getShopWeaponById,
  getStackCount,
  MAX_EQUIPPED_ACCESSORIES,
  toggleEquipAccessory
} from './shop'

export const ARMORY_PRESET_SLOT_COUNT = 3

const DEFAULT_PRESET_NAMES = [
  'Preset 1 · Boss Killer',
  'Preset 2 · Endless Farm',
  'Preset 3 · Speedrun'
] as const

export interface ArmoryPreset {
  slotIndex: 0 | 1 | 2
  id: string
  name: string
  heroId: string | null
  equippedWeaponId: string | null
  equippedWeaponStars: number
  equippedAccessoryIds: string[]
  equippedAccessoryStars: Record<string, number>
  equippedRelicId: string | null
  equippedRelicStars: number
  loadoutUpgradeId: string | null
  updatedAt: string | null
}

export interface SaveArmoryPresetInput {
  name?: string
  heroId?: string | null
  equippedWeaponId?: string | null
  equippedWeaponStars?: number
  equippedAccessoryIds?: string[]
  equippedAccessoryStars?: Record<string, number>
  equippedRelicId?: string | null
  equippedRelicStars?: number
  loadoutUpgradeId?: string | null
}

export interface ApplyArmoryPresetResult {
  success: boolean
  preset: ArmoryPreset
  appliedHeroId: string | null
  appliedLoadoutUpgradeId: string | null
  skippedItems: string[]
  error?: string
}

const ARMORY_PRESETS_STORAGE_KEY = 'swarm_protocol_armory_presets_v1'
const memoryPresetsStorage = new Map<string, string>()
const presetListeners = new Set<() => void>()

function getStorageKey(userId?: string | null): string {
  const effective = !userId || userId === 'guest_user' ? 'guest_user' : userId
  return effective === 'guest_user'
    ? ARMORY_PRESETS_STORAGE_KEY
    : `${ARMORY_PRESETS_STORAGE_KEY}_${effective}`
}

function createEmptyPreset(slotIndex: 0 | 1 | 2): ArmoryPreset {
  return {
    slotIndex,
    id: `preset_${slotIndex + 1}`,
    name: DEFAULT_PRESET_NAMES[slotIndex],
    heroId: null,
    equippedWeaponId: null,
    equippedWeaponStars: 0,
    equippedAccessoryIds: [],
    equippedAccessoryStars: {},
    equippedRelicId: null,
    equippedRelicStars: 0,
    loadoutUpgradeId: null,
    updatedAt: null
  }
}

function normalizePresets(raw?: ArmoryPreset[] | null): ArmoryPreset[] {
  const list = Array.isArray(raw) ? raw : []
  return ([0, 1, 2] as const).map((slotIndex) => {
    const found = list.find((item) => item?.slotIndex === slotIndex || item?.id === `preset_${slotIndex + 1}`)
    if (!found) return createEmptyPreset(slotIndex)
    const accIds = Array.isArray(found.equippedAccessoryIds)
      ? Array.from(new Set(found.equippedAccessoryIds.filter(Boolean))).slice(0, MAX_EQUIPPED_ACCESSORIES)
      : []
    const accStars: Record<string, number> = {}
    for (const id of accIds) {
      accStars[id] = clampGearStars(found.equippedAccessoryStars?.[id] ?? 0)
    }
    const cleanName = typeof found.name === 'string' && found.name.trim().length > 0
      ? found.name.trim().slice(0, 32)
      : DEFAULT_PRESET_NAMES[slotIndex]
    return {
      slotIndex,
      id: `preset_${slotIndex + 1}`,
      name: cleanName,
      heroId: typeof found.heroId === 'string' && found.heroId ? found.heroId : null,
      equippedWeaponId:
        typeof found.equippedWeaponId === 'string' && found.equippedWeaponId
          ? found.equippedWeaponId
          : null,
      equippedWeaponStars: clampGearStars(found.equippedWeaponStars ?? 0),
      equippedAccessoryIds: accIds,
      equippedAccessoryStars: accStars,
      equippedRelicId:
        typeof found.equippedRelicId === 'string' && found.equippedRelicId
          ? found.equippedRelicId
          : null,
      equippedRelicStars: clampGearStars(found.equippedRelicStars ?? 0),
      loadoutUpgradeId:
        typeof found.loadoutUpgradeId === 'string' && found.loadoutUpgradeId
          ? found.loadoutUpgradeId
          : null,
      updatedAt: typeof found.updatedAt === 'string' ? found.updatedAt : null
    }
  })
}

function readPresets(userId?: string | null): ArmoryPreset[] {
  const effectiveUserId = userId || 'guest_user'
  const key = getStorageKey(effectiveUserId)
  try {
    const raw =
      typeof localStorage !== 'undefined'
        ? localStorage.getItem(key)
        : memoryPresetsStorage.get(key)
    if (raw) {
      memoryPresetsStorage.set(key, raw)
      return normalizePresets(JSON.parse(raw) as ArmoryPreset[])
    }
  } catch {
    // Ignore storage issues
  }
  return normalizePresets(null)
}

function writePresets(userId: string | null | undefined, presets: ArmoryPreset[]): void {
  const effectiveUserId = userId || 'guest_user'
  const key = getStorageKey(effectiveUserId)
  const serialized = JSON.stringify(presets)
  memoryPresetsStorage.set(key, serialized)
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, serialized)
    }
  } catch {
    // Ignore quota issues
  }
  presetListeners.forEach((listener) => {
    try {
      listener()
    } catch {
      // Ignore subscriber errors
    }
  })
}

export function isPresetPopulated(preset: ArmoryPreset): boolean {
  return Boolean(
    preset.updatedAt ||
      preset.heroId ||
      preset.equippedWeaponId ||
      preset.equippedAccessoryIds.length > 0 ||
      preset.equippedRelicId ||
      preset.loadoutUpgradeId
  )
}

export function getArmoryPresets(userId?: string | null): ArmoryPreset[] {
  return readPresets(userId)
}

export function saveArmoryPreset(
  userId: string | null | undefined,
  slotIndex: 0 | 1 | 2,
  input?: SaveArmoryPresetInput
): ArmoryPreset {
  const effectiveUserId = userId || 'guest_user'
  const shopState = getShopAccountState(effectiveUserId)
  const existingList = readPresets(effectiveUserId)
  const existing = existingList[slotIndex]

  const accIds = (
    input?.equippedAccessoryIds ?? shopState.equippedAccessoryIds
  ).slice(0, MAX_EQUIPPED_ACCESSORIES)
  const rawAccStars = input?.equippedAccessoryStars ?? shopState.equippedAccessoryStars ?? {}
  const accStars: Record<string, number> = {}
  for (const id of accIds) {
    accStars[id] = clampGearStars(rawAccStars[id] ?? 0)
  }

  const nextPreset: ArmoryPreset = {
    slotIndex,
    id: `preset_${slotIndex + 1}`,
    name:
      input?.name && input.name.trim().length > 0
        ? input.name.trim().slice(0, 32)
        : existing.name,
    heroId: input?.heroId !== undefined ? input.heroId : existing.heroId,
    equippedWeaponId:
      input?.equippedWeaponId !== undefined
        ? input.equippedWeaponId
        : shopState.equippedWeaponId,
    equippedWeaponStars: clampGearStars(
      input?.equippedWeaponStars !== undefined
        ? input.equippedWeaponStars
        : shopState.equippedWeaponStars
    ),
    equippedAccessoryIds: accIds,
    equippedAccessoryStars: accStars,
    equippedRelicId:
      input?.equippedRelicId !== undefined
        ? input.equippedRelicId
        : shopState.equippedRelicId,
    equippedRelicStars: clampGearStars(
      input?.equippedRelicStars !== undefined
        ? input.equippedRelicStars
        : shopState.equippedRelicStars
    ),
    loadoutUpgradeId:
      input?.loadoutUpgradeId !== undefined
        ? input.loadoutUpgradeId
        : existing.loadoutUpgradeId,
    updatedAt: new Date().toISOString()
  }

  const nextList = existingList.map((entry) =>
    entry.slotIndex === slotIndex ? nextPreset : entry
  )
  writePresets(effectiveUserId, nextList)
  return nextPreset
}

export function renameArmoryPreset(
  userId: string | null | undefined,
  slotIndex: 0 | 1 | 2,
  name: string
): ArmoryPreset {
  const effectiveUserId = userId || 'guest_user'
  const cleaned = name.trim().slice(0, 32)
  const existingList = readPresets(effectiveUserId)
  const current = existingList[slotIndex]
  const nextPreset: ArmoryPreset = {
    ...current,
    name: cleaned.length > 0 ? cleaned : DEFAULT_PRESET_NAMES[slotIndex]
  }
  const nextList = existingList.map((entry) =>
    entry.slotIndex === slotIndex ? nextPreset : entry
  )
  writePresets(effectiveUserId, nextList)
  return nextPreset
}

export function clearArmoryPreset(
  userId: string | null | undefined,
  slotIndex: 0 | 1 | 2
): ArmoryPreset[] {
  const effectiveUserId = userId || 'guest_user'
  const existingList = readPresets(effectiveUserId)
  const cleared = createEmptyPreset(slotIndex)
  const nextList = existingList.map((entry) =>
    entry.slotIndex === slotIndex ? cleared : entry
  )
  writePresets(effectiveUserId, nextList)
  return nextList
}

export function applyArmoryPreset(
  userId: string | null | undefined,
  slotIndex: 0 | 1 | 2
): ApplyArmoryPresetResult {
  const effectiveUserId = userId || 'guest_user'
  const presets = readPresets(effectiveUserId)
  const preset = presets[slotIndex]

  if (!preset || !isPresetPopulated(preset)) {
    return {
      success: false,
      preset,
      appliedHeroId: null,
      appliedLoadoutUpgradeId: null,
      skippedItems: [],
      error: `${preset?.name || 'Preset'} is empty — save your current gear first.`
    }
  }

  const skippedItems: string[] = []
  let currentShop = getShopAccountState(effectiveUserId)

  // 1. Apply weapon
  if (preset.equippedWeaponId) {
    const wpn = getShopWeaponById(preset.equippedWeaponId)
    const highest = wpn ? getHighestOwnedStar(currentShop, wpn.id) : null
    if (wpn && highest !== null) {
      const desiredStars =
        getStackCount(currentShop, wpn.id, preset.equippedWeaponStars) > 0
          ? preset.equippedWeaponStars
          : highest
      const res = equipShopWeapon(effectiveUserId, wpn.id, desiredStars)
      if (res.success) currentShop = res.state
    } else if (wpn) {
      skippedItems.push(wpn.name)
    }
  } else {
    const res = equipShopWeapon(effectiveUserId, null)
    if (res.success) currentShop = res.state
  }

  // 2. Unequip any accessories not in preset target list
  const desiredAccIds: string[] = []
  for (const accId of preset.equippedAccessoryIds.slice(0, MAX_EQUIPPED_ACCESSORIES)) {
    const acc = getShopAccessoryById(accId)
    const highest = acc ? getHighestOwnedStar(currentShop, acc.id) : null
    if (acc && highest !== null) {
      desiredAccIds.push(acc.id)
    } else if (acc) {
      skippedItems.push(acc.name)
    }
  }

  for (const currentlyEquippedId of [...currentShop.equippedAccessoryIds]) {
    if (!desiredAccIds.includes(currentlyEquippedId)) {
      const res = toggleEquipAccessory(effectiveUserId, currentlyEquippedId)
      if (res.success) currentShop = res.state
    }
  }

  // 3. Equip desired accessories at their saved star tier (or highest owned)
  for (const accId of desiredAccIds) {
    const savedStar = clampGearStars(preset.equippedAccessoryStars?.[accId] ?? 0)
    const highest = getHighestOwnedStar(currentShop, accId)
    if (highest === null) continue
    const targetStar = getStackCount(currentShop, accId, savedStar) > 0 ? savedStar : highest
    const alreadyEquipped = currentShop.equippedAccessoryIds.includes(accId)
    const equippedStar = currentShop.equippedAccessoryStars?.[accId] ?? 0
    if (!alreadyEquipped || equippedStar !== targetStar) {
      const res = toggleEquipAccessory(effectiveUserId, accId, targetStar)
      if (res.success) currentShop = res.state
    }
  }

  // 3b. Apply Relic
  if (preset.equippedRelicId) {
    const relic = getShopRelicById(preset.equippedRelicId)
    const highest = relic ? getHighestOwnedStar(currentShop, relic.id) : null
    if (relic && highest !== null) {
      const desiredStars =
        getStackCount(currentShop, relic.id, preset.equippedRelicStars) > 0
          ? preset.equippedRelicStars
          : highest
      const res = equipShopRelic(effectiveUserId, relic.id, desiredStars)
      if (res.success) currentShop = res.state
    } else if (relic) {
      skippedItems.push(relic.name)
    }
  } else {
    const res = equipShopRelic(effectiveUserId, null)
    if (res.success) currentShop = res.state
  }

  // 4. Resolve Hero (only if still unlocked)
  const telemetry = getLocalPlayerTelemetry(effectiveUserId)
  let appliedHeroId: string | null = null
  if (preset.heroId) {
    const heroExists = ALL_HEROES.some((h) => h.id === preset.heroId)
    if (heroExists && isHeroUnlocked(effectiveUserId, preset.heroId, telemetry)) {
      appliedHeroId = preset.heroId
    } else if (heroExists) {
      const heroName = ALL_HEROES.find((h) => h.id === preset.heroId)?.name || preset.heroId
      skippedItems.push(heroName)
    }
  }

  return {
    success: true,
    preset,
    appliedHeroId,
    appliedLoadoutUpgradeId: preset.loadoutUpgradeId,
    skippedItems
  }
}

export function useArmoryPresets(userId?: string | null) {
  const [presets, setPresets] = useState<ArmoryPreset[]>(() => readPresets(userId))

  useEffect(() => {
    setPresets(readPresets(userId))
    const listener = () => setPresets(readPresets(userId))
    presetListeners.add(listener)
    return () => {
      presetListeners.delete(listener)
    }
  }, [userId])

  return {
    presets,
    savePreset: (slotIndex: 0 | 1 | 2, input?: SaveArmoryPresetInput) =>
      saveArmoryPreset(userId, slotIndex, input),
    renamePreset: (slotIndex: 0 | 1 | 2, name: string) =>
      renameArmoryPreset(userId, slotIndex, name),
    clearPreset: (slotIndex: 0 | 1 | 2) => clearArmoryPreset(userId, slotIndex),
    applyPreset: (slotIndex: 0 | 1 | 2) => applyArmoryPreset(userId, slotIndex)
  }
}
