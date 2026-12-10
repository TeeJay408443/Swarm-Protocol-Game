/**
 * Audio Context
 * Phase 8: Features & Polish - Audio Preferences System
 */

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  type MutableRefObject,
  type ReactNode
} from 'react'
import {
  AudioService,
  AudioSettings,
  getAudioService,
  initializeAudio,
  type BossEncounterSoundType,
  type ExoMechSoundType,
  type MusicTrackName
} from '../services/AudioService'

export interface AudioContextType {
  audioService: AudioService | null
  settings: AudioSettings
  isReady: boolean
  currentMusicTrack: MusicTrackName | null
  isMusicPaused: boolean
  youtubePlaybackStarted: boolean
  youtubeCurrentTimeRef: MutableRefObject<number | null>
  updateSettings: (settings: Partial<AudioSettings>) => void
  setMasterVolume: (volume: number) => void
  setMusicVolume: (volume: number) => void
  setSfxVolume: (volume: number) => void
  toggleMute: () => void
  playSound: (soundType: string) => void
  playBossEncounterSound: (soundType: BossEncounterSoundType) => void
  playExoMechSound: (soundType: ExoMechSoundType) => void
  stopExoMechSound: (soundType: ExoMechSoundType) => void
  playMusic: (name: MusicTrackName) => void
  stopMusic: () => void
  pauseMusic: () => void
  resumeMusic: () => void
  setExternalYouTubeActive: (active: boolean) => void
  reportYouTubePlayback: (playing: boolean, currentTimeSeconds: number | null) => void
  stopAll: () => void
  resetSettings: () => void
}

const AudioContext = createContext<AudioContextType | undefined>(undefined)

export interface AudioProviderProps {
  children: ReactNode
  config?: {
    soundPath?: string
    musicPath?: string
    autoInit?: boolean
  }
}

export const AudioProvider: React.FC<AudioProviderProps> = ({
  children,
  config = {}
}) => {
  const { soundPath, musicPath, autoInit = true } = config
  const [audioService, setAudioService] = useState<AudioService | null>(null)
  const [isReady, setIsReady] = useState(false)
  const [currentMusicTrack, setCurrentMusicTrack] = useState<MusicTrackName | null>(null)
  const [isMusicPaused, setIsMusicPaused] = useState(false)
  const [youtubePlaybackStarted, setYoutubePlaybackStarted] = useState(false)
  const youtubePlaybackStartedRef = useRef(false)
  const youtubeCurrentTimeRef = useRef<number | null>(null)
  const [settings, setSettings] = useState<AudioSettings>({
    masterVolume: 70,
    musicVolume: 50,
    sfxVolume: 80,
    isMuted: false
  })

  // Initialize audio service
  useEffect(() => {
    const init = async () => {
      try {
        const service = getAudioService({
          soundPath,
          musicPath
        })
        
        if (autoInit) {
          await service.initialize()
        }
        
        setAudioService(service)
        setSettings(service.getSettings())
        setIsReady(autoInit)
      } catch (error) {
        console.error('Failed to initialize audio service:', error)
      }
    }
    
    init()
    
    return () => {
      if (audioService) {
        audioService.destroy()
      }
    }
  }, [soundPath, musicPath, autoInit])

  // Unlock browser Web Audio context on first gesture & play crisp UI click SFX on interactive controls
  useEffect(() => {
    if (!audioService || !isReady || typeof document === 'undefined') return

    const handleGestureUnlock = () => {
      audioService.unlock()
    }

    const handleDocumentClick = (e: MouseEvent) => {
      const target = e.target as Element | null
      if (!target) return
      const interactive = target.closest(
        'button, [role="button"], a[href], input[type="checkbox"], input[type="radio"], select'
      )
      if (!interactive) return
      if (interactive.hasAttribute('disabled') || interactive.getAttribute('aria-disabled') === 'true') {
        return
      }
      if (target.closest('[data-sound="none"], [data-sound-custom="true"], canvas')) {
        return
      }
      audioService.playSound('click')
    }

    document.addEventListener('pointerdown', handleGestureUnlock, { passive: true })
    document.addEventListener('keydown', handleGestureUnlock, { passive: true })
    document.addEventListener('click', handleDocumentClick, { capture: true })

    return () => {
      document.removeEventListener('pointerdown', handleGestureUnlock)
      document.removeEventListener('keydown', handleGestureUnlock)
      document.removeEventListener('click', handleDocumentClick, { capture: true })
    }
  }, [audioService, isReady])

  // Update settings and sync with service
  const updateSettings = useCallback((newSettings: Partial<AudioSettings>) => {
    if (audioService) {
      audioService.updateSettings(newSettings)
      setSettings(prev => ({ ...prev, ...newSettings }))
    }
  }, [audioService])

  // Convenience methods
  const setMasterVolume = useCallback((volume: number) => {
    updateSettings({ masterVolume: volume })
  }, [updateSettings])

  const setMusicVolume = useCallback((volume: number) => {
    updateSettings({ musicVolume: volume })
  }, [updateSettings])

  const setSfxVolume = useCallback((volume: number) => {
    updateSettings({ sfxVolume: volume })
  }, [updateSettings])

  const toggleMute = useCallback(() => {
    updateSettings({ isMuted: !settings.isMuted })
  }, [updateSettings, settings.isMuted])

  const playSound = useCallback((soundType: string) => {
    if (audioService && isReady) {
      audioService.playSound(soundType as any)
    }
  }, [audioService, isReady])

  const playBossEncounterSound = useCallback((soundType: BossEncounterSoundType) => {
    if (audioService && isReady) audioService.playBossEncounterSound(soundType)
  }, [audioService, isReady])

  const playExoMechSound = useCallback((soundType: ExoMechSoundType) => {
    if (audioService && isReady) audioService.playExoMechSound(soundType)
  }, [audioService, isReady])

  const stopExoMechSound = useCallback((soundType: ExoMechSoundType) => {
    audioService?.stopExoMechSound(soundType)
  }, [audioService])

  const playMusic = useCallback((name: MusicTrackName) => {
    setCurrentMusicTrack(name)
    setIsMusicPaused(false)
    youtubePlaybackStartedRef.current = false
    setYoutubePlaybackStarted(false)
    youtubeCurrentTimeRef.current = null
    if (audioService && isReady) {
      audioService.playMusic(name)
    }
  }, [audioService, isReady])

  const stopMusic = useCallback(() => {
    setCurrentMusicTrack(null)
    setIsMusicPaused(false)
    youtubePlaybackStartedRef.current = false
    setYoutubePlaybackStarted(false)
    youtubeCurrentTimeRef.current = null
    if (audioService) {
      audioService.stopMusic()
    }
  }, [audioService])

  const pauseMusic = useCallback(() => {
    setIsMusicPaused(true)
    if (audioService) {
      audioService.pauseMusic()
    }
  }, [audioService])

  const resumeMusic = useCallback(() => {
    setIsMusicPaused(false)
    if (audioService) {
      audioService.resumeMusic()
    }
  }, [audioService])

  const setExternalYouTubeActive = useCallback((active: boolean) => {
    if (audioService) {
      audioService.setExternalYouTubeActive(active)
    }
  }, [audioService])

  const reportYouTubePlayback = useCallback(
    (playing: boolean, currentTimeSeconds: number | null) => {
      if (playing && !youtubePlaybackStartedRef.current) {
        youtubePlaybackStartedRef.current = true
        setYoutubePlaybackStarted(true)
      }
      if (currentTimeSeconds !== null && Number.isFinite(currentTimeSeconds)) {
        youtubeCurrentTimeRef.current = currentTimeSeconds
      } else if (!playing && currentTimeSeconds === null) {
        youtubePlaybackStartedRef.current = false
        setYoutubePlaybackStarted(false)
        youtubeCurrentTimeRef.current = null
      }
    },
    []
  )

  const stopAll = useCallback(() => {
    setCurrentMusicTrack(null)
    setIsMusicPaused(false)
    youtubePlaybackStartedRef.current = false
    setYoutubePlaybackStarted(false)
    youtubeCurrentTimeRef.current = null
    if (audioService) {
      audioService.stopAll()
    }
  }, [audioService])

  const resetSettings = useCallback(() => {
    if (audioService) {
      audioService.resetSettings()
      setSettings(audioService.getSettings())
    }
  }, [audioService])

  const value: AudioContextType = {
    audioService,
    settings,
    isReady,
    currentMusicTrack,
    isMusicPaused,
    youtubePlaybackStarted,
    youtubeCurrentTimeRef,
    updateSettings,
    setMasterVolume,
    setMusicVolume,
    setSfxVolume,
    toggleMute,
    playSound,
    playBossEncounterSound,
    playExoMechSound,
    stopExoMechSound,
    playMusic,
    stopMusic,
    pauseMusic,
    resumeMusic,
    setExternalYouTubeActive,
    reportYouTubePlayback,
    stopAll,
    resetSettings
  }

  return (
    <AudioContext.Provider value={value}>
      {children}
    </AudioContext.Provider>
  )
}

/**
 * Hook to use audio context
 */
export const useAudio = (): AudioContextType => {
  const context = useContext(AudioContext)
  
  if (!context) {
    throw new Error('useAudio must be used within an AudioProvider')
  }
  
  return context
}

/**
 * Hook to use audio with auto-initialization
 */
export const useAudioWithInit = (): AudioContextType => {
  const context = useAudio()
  const [isInitialized, setIsInitialized] = useState(false)

  useEffect(() => {
    const service = context.audioService
    if (service && !context.isReady) {
      const init = async () => {
        await service.initialize()
        service.updateSettings(context.settings)
      }
      init()
      setIsInitialized(true)
    }
  }, [context.audioService, context.isReady, context.settings])

  return context
}

export default AudioContext
