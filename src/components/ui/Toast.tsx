/**
 * Toast Component
 * Phase 8: Features & Polish - Floating Toast Alerts
 */

import React, { useEffect, useState, useCallback, useRef } from 'react'

export type ToastType = 'success' | 'error' | 'warning' | 'info'

export interface ToastProps {
  id: string
  type: ToastType
  message: string
  title?: string
  duration?: number
  onDismiss: (id: string) => void
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left'
}

const Toast: React.FC<ToastProps> = ({
  id,
  type,
  message,
  title,
  duration = 3500,
  onDismiss,
  position = 'bottom-right'
}) => {
  const [isVisible, setIsVisible] = useState(false)
  const [isExiting, setIsExiting] = useState(false)
  const isExitingRef = useRef(false)
  const onDismissRef = useRef(onDismiss)
  onDismissRef.current = onDismiss

  const handleDismiss = useCallback(() => {
    if (isExitingRef.current) return
    isExitingRef.current = true
    setIsExiting(true)
    setTimeout(() => {
      onDismissRef.current(id)
    }, 260)
  }, [id])

  useEffect(() => {
    setIsVisible(true)
    const timer = setTimeout(() => {
      handleDismiss()
    }, duration)
    return () => clearTimeout(timer)
  }, [duration, handleDismiss])

  const getFrameClass = () => {
    switch (type) {
      case 'success':
        return 'toast-frame-success'
      case 'error':
        return 'toast-frame-error'
      case 'warning':
        return 'toast-frame-warning'
      case 'info':
      default:
        return 'toast-frame-info'
    }
  }

  const getIcon = () => {
    switch (type) {
      case 'success':
        return (
          <svg className="w-4 h-4 text-emerald-300/80 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
        )
      case 'error':
        return (
          <svg className="w-4 h-4 text-rose-300/85 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
        )
      case 'warning':
        return (
          <svg className="w-4 h-4 text-amber-300/80 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
        )
      case 'info':
      default:
        return (
          <svg className="w-4 h-4 text-cyan-300/80 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
          </svg>
        )
    }
  }

  const isLeftSide = position === 'top-left' || position === 'bottom-left'
  const animClass = isExiting
    ? isLeftSide
      ? 'animate-toast-out-left'
      : 'animate-toast-out-right'
    : isVisible
      ? isLeftSide
        ? 'animate-toast-in-left'
        : 'animate-toast-in-right'
      : 'opacity-0'

  return (
    <div
      className={`pointer-events-auto min-w-[230px] max-w-[360px] rounded-xl ${getFrameClass()} ${animClass}`}
      role="alert"
      aria-live="polite"
      aria-atomic="true"
    >
      <div className={`rounded-[11px] bg-[#0B0F19]/88 backdrop-blur-md px-3.5 py-2.5 flex ${title ? 'items-start' : 'items-center'} gap-2.5`}>
        <div className={`flex-shrink-0 ${title ? 'mt-0.5' : ''}`}>
          {getIcon()}
        </div>
        <div className="flex-1 min-w-0">
          {title && (
            <div className="text-xs font-semibold text-white/95 mb-0.5 truncate">{title}</div>
          )}
          <div className="text-[13px] leading-snug text-slate-200/95 break-words">{message}</div>
        </div>
        <button
          onClick={handleDismiss}
          className="flex-shrink-0 p-1 rounded text-slate-400/70 hover:text-slate-100 hover:bg-white/5 transition-colors cursor-pointer"
          aria-label="Dismiss toast"
        >
          <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
        </button>
      </div>
    </div>
  )
}

export default Toast
