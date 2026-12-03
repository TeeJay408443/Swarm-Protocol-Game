import { useEffect, useRef } from 'react'
import { useAuth } from '@clerk/react'
import { signInWithCustomToken, signOut as firebaseSignOut } from 'firebase/auth'
import { auth as firebaseAuth } from '../../services/firebase'
import { prepareForFirebaseCloudSession } from '../../services/auth'
import { useToast } from '../ui/ToastContainer'

interface FirebaseTokenResponse {
  firebaseCustomToken?: string
  error?: string
}

export function FirebaseIdentityBridge() {
  const { isLoaded, isSignedIn, userId } = useAuth()
  const toast = useToast()
  const toastRef = useRef(toast)
  const requestVersion = useRef(0)
  toastRef.current = toast

  useEffect(() => {
    if (!isLoaded) return

    const version = ++requestVersion.current
    let active = true

    const synchronizeFirebaseIdentity = async () => {
      await firebaseAuth.authStateReady()
      if (!active || version !== requestVersion.current) return

      if (!isSignedIn || !userId) {
        if (firebaseAuth.currentUser) await firebaseSignOut(firebaseAuth)
        return
      }

      const response = await fetch('/api/auth/firebase-token', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: '{}'
      })
      const result = (await response.json()) as FirebaseTokenResponse
      if (!response.ok || !result.firebaseCustomToken) {
        throw new Error(result.error || 'Could not connect this account to cloud saves.')
      }

      if (!active || version !== requestVersion.current) return
      prepareForFirebaseCloudSession()
      await signInWithCustomToken(firebaseAuth, result.firebaseCustomToken)
    }

    void synchronizeFirebaseIdentity().catch((error: unknown) => {
      if (!active || version !== requestVersion.current) return
      const message = error instanceof Error ? error.message : 'Cloud account connection failed.'
      console.error('Clerk-to-Firebase sync failed:', message)
      toastRef.current.error(message)
    })

    return () => {
      active = false
    }
  }, [isLoaded, isSignedIn, userId])

  return null
}
