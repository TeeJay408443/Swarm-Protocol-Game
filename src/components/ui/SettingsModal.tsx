import React, { useCallback, useEffect, useState } from 'react'
import { useAccessibility } from '../../context/AccessibilityContext'
import { useAudio } from '../../context/AudioContext'
import { Button } from './Button'
import { Modal } from './Modal'

const OPEN_SETTINGS_EVENT = 'swarm:open-settings'

export function openGameSettings(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(OPEN_SETTINGS_EVENT))
  }
}

interface SettingsModalProps {
  isOpen: boolean
  onClose: () => void
}

interface SettingSwitchRowProps {
  id: string
  label: string
  description: string
  checked: boolean
  onToggle: () => void
  statusText?: string
}

const SettingSwitchRow: React.FC<SettingSwitchRowProps> = ({
  id,
  label,
  description,
  checked,
  onToggle,
  statusText
}) => {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <label htmlFor={id} className="text-sm font-semibold text-white cursor-pointer">
            {label}
          </label>
          {statusText && (
            <span
              className={`text-[11px] font-mono font-semibold ${
                checked ? 'text-cyan-300' : 'text-slate-400'
              }`}
            >
              {statusText}
            </span>
          )}
        </div>
        <p className="text-xs text-slate-400 mt-0.5 leading-snug">{description}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={onToggle}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
          checked
            ? 'bg-cyan-500 border-cyan-300/60'
            : 'bg-slate-700 border-slate-600'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  )
}

interface VolumeSliderRowProps {
  id: string
  label: string
  value: number
  disabled: boolean
  onChange: (value: number) => void
}

const VolumeSliderRow: React.FC<VolumeSliderRowProps> = ({
  id,
  label,
  value,
  disabled,
  onChange
}) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between text-xs">
      <label htmlFor={id} className="font-medium text-slate-200">
        {label}
      </label>
      <span className="font-mono text-slate-400 tabular-nums">{value}%</span>
    </div>
    <input
      id={id}
      type="range"
      min={0}
      max={100}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-400 disabled:opacity-45 disabled:cursor-not-allowed"
    />
  </div>
)

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const {
    settings: a11y,
    toggleHighContrast,
    toggleLargeText,
    toggleReducedMotion,
    toggleDamageNumbers,
    resetSettings: resetA11ySettings
  } = useAccessibility()

  const {
    settings: audio,
    updateSettings: updateAudioSettings,
    resetSettings: resetAudioSettings,
    playSound
  } = useAudio()

  const handleResetAll = () => {
    resetA11ySettings()
    resetAudioSettings()
    playSound('click')
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Settings"
      size="md"
      overlayClassName="z-[70]"
    >
      <div className="space-y-5">
        {/* Combat & Display */}
        <section className="rounded-xl border border-slate-700/80 bg-slate-900/75 px-4 py-3">
          <h3 className="text-xs font-mono uppercase tracking-wider text-cyan-300 mb-1.5">
            Combat &amp; Display
          </h3>
          <div className="divide-y divide-slate-800">
            <SettingSwitchRow
              id="setting-attack-numbers"
              label="Attack Numbers"
              statusText={a11y.showDamageNumbers ? 'ON' : 'OFF'}
              description="Show floating damage and critical hit numbers during combat"
              checked={a11y.showDamageNumbers}
              onToggle={toggleDamageNumbers}
            />
            <SettingSwitchRow
              id="setting-high-contrast"
              label="High Contrast"
              description="Increase UI contrast for clearer visibility"
              checked={a11y.highContrast}
              onToggle={toggleHighContrast}
            />
            <SettingSwitchRow
              id="setting-large-text"
              label="Large Text"
              description="Scale interface text size up for readability"
              checked={a11y.largeText}
              onToggle={toggleLargeText}
            />
            <SettingSwitchRow
              id="setting-reduced-motion"
              label="Reduced Motion"
              description="Minimize interface transitions and motion effects"
              checked={a11y.reducedMotion}
              onToggle={toggleReducedMotion}
            />
          </div>
        </section>

        {/* Audio */}
        <section className="rounded-xl border border-slate-700/80 bg-slate-900/75 px-4 py-3 space-y-3">
          <h3 className="text-xs font-mono uppercase tracking-wider text-cyan-300">
            Audio
          </h3>

          <SettingSwitchRow
            id="setting-mute-all"
            label="Mute All Audio"
            statusText={audio.isMuted ? 'MUTED' : 'ACTIVE'}
            description="Silence all music and weapon sound effects"
            checked={audio.isMuted}
            onToggle={() => updateAudioSettings({ isMuted: !audio.isMuted })}
          />

          <div className="border-t border-slate-800 pt-3 space-y-3">
            <VolumeSliderRow
              id="setting-master-volume"
              label="Master Volume"
              value={audio.masterVolume}
              disabled={audio.isMuted}
              onChange={(val) => updateAudioSettings({ masterVolume: val })}
            />
            <VolumeSliderRow
              id="setting-music-volume"
              label="Music Volume"
              value={audio.musicVolume}
              disabled={audio.isMuted}
              onChange={(val) => updateAudioSettings({ musicVolume: val })}
            />
            <VolumeSliderRow
              id="setting-sfx-volume"
              label="Sound Effects Volume"
              value={audio.sfxVolume}
              disabled={audio.isMuted}
              onChange={(val) => updateAudioSettings({ sfxVolume: val })}
            />
          </div>

          <div className="border-t border-slate-800 pt-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-slate-400">Test Audio</span>
            <div className="flex flex-wrap gap-1.5">
              <Button onClick={() => playSound('click')} variant="secondary" size="sm">
                Click
              </Button>
              <Button onClick={() => playSound('coin')} variant="warning" size="sm">
                Coin
              </Button>
              <Button onClick={() => playSound('shoot')} variant="primary" size="sm">
                Shoot
              </Button>
            </div>
          </div>
        </section>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-3 pt-1">
          <Button
            onClick={handleResetAll}
            variant="ghost"
            size="sm"
            className="whitespace-nowrap shrink-0"
          >
            Reset Defaults
          </Button>
          <Button
            onClick={onClose}
            variant="primary"
            size="sm"
            className="whitespace-nowrap shrink-0 px-5"
          >
            Done
          </Button>
        </div>
      </div>
    </Modal>
  )
}

export const SettingsModalHost: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false)

  const handleOpen = useCallback(() => {
    setIsOpen(true)
  }, [])

  useEffect(() => {
    window.addEventListener(OPEN_SETTINGS_EVENT, handleOpen)
    return () => window.removeEventListener(OPEN_SETTINGS_EVENT, handleOpen)
  }, [handleOpen])

  return <SettingsModal isOpen={isOpen} onClose={() => setIsOpen(false)} />
}

interface SettingsButtonProps {
  className?: string
  showLabelFrom?: 'always' | 'sm' | 'lg'
}

export const SettingsButton: React.FC<SettingsButtonProps> = ({
  className = '',
  showLabelFrom = 'always'
}) => {
  const labelVisibilityClass =
    showLabelFrom === 'lg'
      ? 'hidden lg:inline'
      : showLabelFrom === 'sm'
        ? 'hidden sm:inline'
        : 'inline'

  return (
    <button
      type="button"
      onClick={() => openGameSettings()}
      className={`h-9 px-2.5 lg:px-3 rounded-lg bg-slate-800/90 hover:bg-slate-700/90 border border-slate-600/80 hover:border-cyan-400/70 text-slate-100 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${className}`.trim()}
      aria-label="Settings"
      title="Settings"
    >
      <svg
        className="w-4 h-4 text-cyan-300 shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c0 .66.39 1.26 1 1.51.16.07.33.1.51.1H21a2 2 0 0 1 0 4h-.09c-.66 0-1.26.39-1.51 1z" />
      </svg>
      <span className={labelVisibilityClass}>Settings</span>
    </button>
  )
}

export default SettingsButton
