/**
 * CloudSyncBridge
 * Keeps the signed-in Google Operative account synchronized across devices
 * and listens for live Dev Panel remote commands in real time.
 */

import { useEffect, useRef } from 'react'
import { useSupabase } from '../../hooks/useSupabase'
import { useToast } from './ToastContainer'
import {
  subscribeIncomingDevActions,
  syncMyOperativeToCloud
} from '../../services/cloudSync'
import { subscribeShopState } from '../../services/shop'
import { subscribeHeroUnlocks } from '../../services/heroUnlocks'
import { subscribeHeroUpgrades } from '../../services/heroUpgrades'
import { subscribeHeroMastery } from '../../services/heroMastery'

export function CloudSyncBridge() {
  const { firebaseUser } = useSupabase()
  const toast = useToast()
  const toastRef = useRef(toast)
  toastRef.current = toast

  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified) return

    let active = true
    let syncTimer: ReturnType<typeof setTimeout> | null = null
    let initialSyncDone = false

    syncMyOperativeToCloud(firebaseUser, true)
      .then(() => {
        if (active) initialSyncDone = true
      })
      .catch(() => {
        if (active) initialSyncDone = true
      })

    const scheduleSync = () => {
      if (!active || !initialSyncDone) return
      if (syncTimer) clearTimeout(syncTimer)
      syncTimer = setTimeout(() => {
        if (active) {
          void syncMyOperativeToCloud(firebaseUser, false)
        }
      }, 750)
    }

    const unsubShop = subscribeShopState(scheduleSync)
    const unsubUnlocks = subscribeHeroUnlocks(scheduleSync)
    const unsubUpgrades = subscribeHeroUpgrades(scheduleSync)
    const unsubMastery = subscribeHeroMastery(scheduleSync)
    const unsubActions = subscribeIncomingDevActions(firebaseUser, (kind, message) => {
      if (kind === 'success') toastRef.current.success(message)
      else if (kind === 'warning') toastRef.current.warning(message)
      else toastRef.current.info(message)
    })

    return () => {
      active = false
      if (syncTimer) clearTimeout(syncTimer)
      unsubShop()
      unsubUnlocks()
      unsubUpgrades()
      unsubMastery()
      unsubActions()
    }
  }, [firebaseUser])

  return null
}

export default CloudSyncBridge
