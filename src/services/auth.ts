/**
 * Authentication Service
 * Supabase Auth Implementation
 * Phase 5: Foundation - Database schema & Auth setup
 * 
 * This service provides authentication functionality using Supabase Auth.
 * DO NOT use Firebase - this project uses Supabase exclusively.
 */

import { supabase, type SupabaseClient, type Session, type User } from './supabase'
import type { AuthError, AuthResponse, SignUpCredentials, SignInCredentials } from '@supabase/supabase-js'

// ============================================================================
// Type Definitions
// ============================================================================

export interface AuthUser {
  id: string
  email: string
  username?: string
  avatar_url?: string
  created_at: string
}

export interface AuthSession {
  user: AuthUser
  access_token: string
  expires_at: number
}

export interface SignUpParams {
  email: string
  password: string
  username?: string
}

export interface SignInParams {
  email: string
  password: string
}

export interface SignInWithOAuthParams {
  provider: 'github' | 'google' | 'discord' | 'apple'
}

// ============================================================================
// Session Management
// ============================================================================

/**
 * Get the current authentication session
 */
export async function getSession(): Promise<Session | null> {
  const { data: { session }, error } = await supabase.auth.getSession()
  
  if (error) {
    console.error('Error getting session:', error)
    return null
  }
  
  return session
}

/**
 * Get the current user
 */
export async function getCurrentUser(): Promise<User | null> {
  const { data: { user }, error } = await supabase.auth.getUser()
  
  if (error) {
    console.error('Error getting user:', error)
    return null
  }
  
  return user
}

/**
 * Check if user is authenticated
 */
export async function isAuthenticated(): Promise<boolean> {
  const session = await getSession()
  return session !== null
}

/**
 * Subscribe to auth state changes
 */
export function onAuthStateChange(
  callback: (event: 'SIGNED_IN' | 'SIGNED_OUT' | 'TOKEN_REFRESHED' | 'USER_UPDATED', session: Session | null) => void
): { unsubscribe: () => void } {
  const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
    callback(event, session)
  })
  
  return {
    unsubscribe: () => {
      subscription?.unsubscribe()
    }
  }
}

// ============================================================================
// Authentication Methods
// ============================================================================

/**
 * Sign up a new user with email and password
 */
export async function signUp(credentials: SignUpParams): Promise<AuthResponse> {
  const { email, password, username } = credentials
  
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        username: username || email.split('@')[0],
        avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${email}`
      }
    }
  })
  
  if (error) {
    console.error('Sign up error:', error)
    return { data: null, error }
  }
  
  return { data, error: null }
}

/**
 * Sign in with email and password
 */
export async function signIn(credentials: SignInParams): Promise<AuthResponse> {
  const { email, password } = credentials
  
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  })
  
  if (error) {
    console.error('Sign in error:', error)
    return { data: null, error }
  }
  
  return { data, error: null }
}

/**
 * Sign in with OAuth provider
 */
export async function signInWithOAuth(provider: SignInWithOAuthParams['provider']): Promise<void> {
  const { error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: window.location.origin
    }
  })
  
  if (error) {
    console.error('OAuth sign in error:', error)
    throw error
  }
}

/**
 * Sign out the current user
 */
export async function signOut(): Promise<{ error: AuthError | null }> {
  const { error } = await supabase.auth.signOut()
  
  if (error) {
    console.error('Sign out error:', error)
    return { error }
  }
  
  return { error: null }
}

// ============================================================================
// Password Management
// ============================================================================

/**
 * Reset password for an email
 */
export async function resetPasswordForEmail(email: string): Promise<{ error: AuthError | null }> {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/reset-password`
  })
  
  if (error) {
    console.error('Password reset error:', error)
    return { error }
  }
  
  return { error: null }
}

/**
 * Update password for authenticated user
 */
export async function updatePassword(newPassword: string): Promise<{ error: AuthError | null }> {
  const { error } = await supabase.auth.updateUser({
    password: newPassword
  })
  
  if (error) {
    console.error('Password update error:', error)
    return { error }
  }
  
  return { error: null }
}

// ============================================================================
// User Profile Management
// ============================================================================

/**
 * Update user profile (metadata)
 */
export async function updateUserProfile(updates: {
  username?: string
  avatar_url?: string
}): Promise<{ user: User | null; error: AuthError | null }> {
  const { data: { user }, error } = await supabase.auth.updateUser({
    data: updates
  })
  
  if (error) {
    console.error('Profile update error:', error)
    return { user: null, error }
  }
  
  return { user, error: null }
}

// ============================================================================
// Token Management
// ============================================================================

/**
 * Refresh the current session
 */
export async function refreshSession(): Promise<Session | null> {
  const { data: { session }, error } = await supabase.auth.refreshSession()
  
  if (error) {
    console.error('Session refresh error:', error)
    return null
  }
  
  return session
}

/**
 * Get access token for authenticated requests
 */
export async function getAccessToken(): Promise<string | null> {
  const session = await getSession()
  return session?.access_token || null
}

// ============================================================================
// Re-exports
// ============================================================================

export { supabase, type SupabaseClient, type Session, type User } from './supabase'
export type { AuthError, AuthResponse, SignUpCredentials, SignInCredentials } from '@supabase/supabase-js'
