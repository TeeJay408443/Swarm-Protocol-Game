/**
 * CloudSyncBridge
 * Keeps the signed-in Clerk Operative account synchronized across devices
 * and listens for live Dev Panel remote commands in real time.
 */

import { useEffect, useRef } from 'react'
import { useAuth } from '@clerk/react'
import { useSupabase } from '../../hooks/useSupabase'
import { useToast } from './ToastContainer'
import {
  isCloudHydrating,
  subscribeIncomingDevActions,
  syncMyOperativeToCloud
} from '../../services/cloudSync'
import { subscribeShopState } from '../../services/shop'
import { subscribeHeroUnlocks } from '../../services/heroUnlocks'
import { subscribeHeroUpgrades } from '../../services/heroUpgrades'
import { subscribeHeroMastery } from '../../services/heroMastery'
import {
  subscribeOperativeProfile,
  subscribePlayerTelemetry
} from '../../services/scores'

const FOCUS_REHYDRATE_INTERVAL_MS = 15000
const ERROR_TOAST_COOLDOWN_MS = 20000

export function CloudSyncBridge() {
  const { isLoaded, isSignedIn } = useAuth()
  const { firebaseUser } = useSupabase()
  const toast = useToast()
  const toastRef = useRef(toast)
  toastRef.current = toast

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !firebaseUser || !firebaseUser.emailVerified) return

    let active = true
    let syncTimer: ReturnType<typeof setTimeout> | null = null
    let initialSyncDone = false
    let lastSyncAt = 0
    let lastErrorToastAt = 0

    const reportSyncError = (error: unknown) => {
      if (!active) return
      const now = Date.now()
      if (now - lastErrorToastAt < ERROR_TOAST_COOLDOWN_MS) return
      lastErrorToastAt = now
      const detail = error instanceof Error ? error.message : 'Unable to reach cloud save.'
      console.warn('Cloud sync error:', error)
      toastRef.current.error(`Cloud save failed: ${detail}`)
    }

    const runSync = (hydrateFirst: boolean) => {
      return syncMyOperativeToCloud(firebaseUser, hydrateFirst)
        .then(() => {
          if (active) lastSyncAt = Date.now()
        })
        .catch(reportSyncError)
    }

    void runSync(true).finally(() => {
      if (active) initialSyncDone = true
    })

    const scheduleSync = () => {
      if (!active || !initialSyncDone || isCloudHydrating()) return
      if (syncTimer) clearTimeout(syncTimer)
      syncTimer = setTimeout(() => {
        syncTimer = null
        if (active) {
          void runSync(false)
        }
      }, 750)
    }

    const flushPendingSync = () => {
      if (!active || !initialSyncDone || !syncTimer) return
      clearTimeout(syncTimer)
      syncTimer = null
      void runSync(false)
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushPendingSync()
      } else if (
        document.visibilityState === 'visible' &&
        initialSyncDone &&
        !syncTimer &&
        Date.now() - lastSyncAt > FOCUS_REHYDRATE_INTERVAL_MS
      ) {
        void runSync(true)
      }
    }

    const handleFocus = () => {
      if (
        active &&
        initialSyncDone &&
        !syncTimer &&
        Date.now() - lastSyncAt > FOCUS_REHYDRATE_INTERVAL_MS
      ) {
        void runSync(true)
      }
    }

    const unsubShop = subscribeShopState(scheduleSync)
    const unsubUnlocks = subscribeHeroUnlocks(scheduleSync)
    const unsubUpgrades = subscribeHeroUpgrades(scheduleSync)
    const unsubMastery = subscribeHeroMastery(scheduleSync)
    const unsubTelemetry = subscribePlayerTelemetry(scheduleSync)
    const unsubProfile = subscribeOperativeProfile(scheduleSync)
    const unsubActions = subscribeIncomingDevActions(firebaseUser, (kind, message) => {
      if (kind === 'success') toastRef.current.success(message)
      else if (kind === 'warning') toastRef.current.warning(message)
      else toastRef.current.info(message)
    })

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange)
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('pagehide', flushPendingSync)
      window.addEventListener('focus', handleFocus)
    }

    return () => {
      active = false
      if (syncTimer) clearTimeout(syncTimer)
      unsubShop()
      unsubUnlocks()
      unsubUpgrades()
      unsubMastery()
      unsubTelemetry()
      unsubProfile()
      unsubActions()
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange)
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('pagehide', flushPendingSync)
        window.removeEventListener('focus', handleFocus)
      }
    }
  }, [firebaseUser, isLoaded, isSignedIn])

  return null
}

export default CloudSyncBridge
