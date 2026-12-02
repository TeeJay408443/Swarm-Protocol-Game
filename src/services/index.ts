// Database Services
export { supabase, type SupabaseClient, type Session, type User } from './supabase'
export {
  getHeroes,
  getHero,
  getEnemies,
  getEnemy,
  getUpgrades,
  getUpgrade,
  getAchievements,
  getAchievement,
  getAllSeedData,
  searchByName,
  filterByCategory,
  sortEntities
} from './database'
export type { HeroesRow, EnemiesRow, UpgradesRow, AchievementsRow } from '../types/database'

// Authentication Services
export {
  // Session Management
  getSession,
  getCurrentUser,
  isAuthenticated,
  onAuthStateChange,
  // Authentication Methods
  signUp,
  signIn,
  signInWithOAuth,
  signOut,
  // Password Management
  resetPasswordForEmail,
  updatePassword,
  // User Profile Management
  updateUserProfile,
  // Token Management
  refreshSession,
  getAccessToken,
  // Types
  type AuthUser,
  type AuthSession,
  type SignUpParams,
  type SignInParams,
  type SignInWithOAuthParams
} from './auth'
export type { AuthError, AuthResponse } from './auth'

// Loadout Services
export {
  createLoadout,
  getLoadouts,
  getLoadout,
  getExtendedLoadout,
  updateLoadout,
  deleteLoadout,
  isLoadoutOwner,
  getUserLoadoutsWithDetails,
  validateLoadoutInput
} from './loadouts'
export type { ExtendedLoadout, CreateLoadoutInput, UpdateLoadoutInput } from './loadouts'

// Audio Service
export {
  AudioService,
  getAudioService,
  initializeAudio,
  playSound,
  playMusic,
  stopMusic
} from './AudioService'
export type { AudioSettings, SoundType, AudioServiceConfig } from './AudioService'
