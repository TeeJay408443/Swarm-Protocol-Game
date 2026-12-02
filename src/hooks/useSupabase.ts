/**
 * useSupabase Hook - Authentication State Management
 * Phase 6: Core Build - Auth Integration
 * 
 * This hook provides access to the Supabase client and manages authentication state.
 */

import { useState, useEffect } from 'react'
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth'
import { supabase } from '../services/supabase'
import { auth as firebaseAuth, isBrowserEnvironment } from '../services/firebase'
import { getLocalAuthState, subscribeLocalAuth } from '../services/auth'
import type { Session, User } from '@supabase/supabase-js'

interface UseSupabaseReturn {
  supabase: typeof supabase
  session: Session | null
  user: User | null
  firebaseUser: FirebaseUser | null
  loading: boolean
  error: Error | null
}

export const useSupabase = (): UseSupabaseReturn => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(() =>
    isBrowserEnvironment ? firebaseAuth.currentUser : null
  )
  const [session, setSession] = useState<Session | null>(() =>
    supabase ? null : getLocalAuthState().session
  )
  const [user, setUser] = useState<User | null>(() =>
    supabase ? null : getLocalAuthState().user
  )
  const [loading, setLoading] = useState(Boolean(supabase || isBrowserEnvironment))
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    const client = supabase
    if (!client) {
      const syncState = () => {
        const current = getLocalAuthState()
        setSession(current.session)
        setUser(current.user)
      }
      syncState()

      const unsubLocal = subscribeLocalAuth((nextUser, nextSession) => {
        setUser(nextUser)
        setSession(nextSession)
      })

      let unsubFirebase = () => {}
      if (isBrowserEnvironment) {
        unsubFirebase = onAuthStateChanged(
          firebaseAuth,
          (fbUser) => {
            setFirebaseUser(fbUser)
            syncState()
            setLoading(false)
          },
          (fbError) => {
            setError(fbError)
            setLoading(false)
          }
        )
      } else {
        setLoading(false)
      }

      return () => {
        unsubLocal()
        unsubFirebase()
      }
    }

    const initialize = async () => {
      try {
        const { data: { session }, error: sessionError } = await client.auth.getSession()

        if (sessionError) {
          setError(sessionError)
          setLoading(false)
          return
        }

        setSession(session)
        setUser(session?.user ?? null)
        setLoading(false)
      } catch (err) {
        setError(err as Error)
        setLoading(false)
      }
    }

    initialize()

    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      setUser(session?.user ?? null)
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  return {
    supabase,
    session,
    user,
    firebaseUser,
    loading,
    error
  }
}

export default useSupabase
