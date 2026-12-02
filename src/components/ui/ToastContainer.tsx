/**
 * Toast Container
 * Phase 8: Features & Polish - Toast Notification System
 */

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react'
import Toast, { ToastType, ToastProps } from './Toast'
export type { ToastType, ToastProps }
export { Toast }

interface ToastContextType {
  addToast: (message: string, options?: Partial<Omit<ToastProps, 'id' | 'onDismiss'>>) => string
  dismissToast: (id: string) => void
  clearToasts: () => void
}

export interface ToastProviderProps {
  children: ReactNode
  maxToasts?: number
  defaultDuration?: number
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left'
}

const ToastContext = createContext<ToastContextType | undefined>(undefined)

let toastId = 0

type ToastPosition = 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left'

const POSITION_CONTAINER_CLASSES: Record<ToastPosition, string> = {
  'top-right': 'top-4 right-4 items-end',
  'top-left': 'top-4 left-4 items-start',
  'bottom-right': 'bottom-20 right-4 items-end',
  'bottom-left': 'bottom-20 left-4 items-start'
}

export const ToastProvider: React.FC<ToastProviderProps> = ({
  children,
  maxToasts = 4,
  defaultDuration = 3500,
  position = 'bottom-right'
}) => {
  const [toasts, setToasts] = useState<Array<ToastProps & { id: string }>>([])

  const generateId = useCallback(() => {
    return `toast-${++toastId}`
  }, [])

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id))
  }, [])

  const addToast = useCallback((message: string, options: Partial<Omit<ToastProps, 'id' | 'onDismiss'>> = {}) => {
    const id = generateId()

    const newToast: ToastProps & { id: string } = {
      type: 'info',
      duration: defaultDuration,
      position,
      ...options,
      id,
      message,
      onDismiss: dismissToast
    }

    setToasts((prev) => {
      if (prev.length >= maxToasts) {
        const newToasts = [...prev]
        newToasts.shift()
        return [...newToasts, newToast]
      }
      return [...prev, newToast]
    })

    return id
  }, [generateId, defaultDuration, maxToasts, position, dismissToast])

  const clearToasts = useCallback(() => {
    setToasts([])
  }, [])

  const value: ToastContextType = {
    addToast,
    dismissToast,
    clearToasts
  }

  const groupedToasts = (['top-right', 'top-left', 'bottom-right', 'bottom-left'] as ToastPosition[])
    .map((pos) => ({
      pos,
      items: toasts.filter((t) => (t.position || position) === pos)
    }))
    .filter((group) => group.items.length > 0)

  return (
    <ToastContext.Provider value={value}>
      {children}
      {groupedToasts.map(({ pos, items }) => (
        <div
          key={pos}
          className={`fixed ${POSITION_CONTAINER_CLASSES[pos]} z-50 flex flex-col gap-2 pointer-events-none max-w-[calc(100vw-2rem)]`}
        >
          {items.map((toast) => (
            <Toast
              key={toast.id}
              id={toast.id}
              type={toast.type}
              message={toast.message}
              title={toast.title}
              duration={toast.duration}
              onDismiss={toast.onDismiss}
              position={pos}
            />
          ))}
        </div>
      ))}
    </ToastContext.Provider>
  )
}

// Custom hook for using toasts
export const useToast = () => {
  const context = useContext(ToastContext)

  if (!context) {
    throw new Error('useToast must be used within a ToastProvider')
  }

  const { addToast, dismissToast, clearToasts } = context

  // Convenience methods for different toast types
  const success = useCallback((message: string, options?: Omit<ToastProps, 'id' | 'onDismiss' | 'type' | 'message'>) => {
    return addToast(message, { type: 'success', ...options })
  }, [addToast])

  const error = useCallback((message: string, options?: Omit<ToastProps, 'id' | 'onDismiss' | 'type' | 'message'>) => {
    return addToast(message, { type: 'error', duration: 4800, ...options })
  }, [addToast])
  
  const warning = useCallback((message: string, options?: Omit<ToastProps, 'id' | 'onDismiss' | 'type' | 'message'>) => {
    return addToast(message, { type: 'warning', ...options })
  }, [addToast])
  
  const info = useCallback((message: string, options?: Omit<ToastProps, 'id' | 'onDismiss' | 'type' | 'message'>) => {
    return addToast(message, { type: 'info', ...options })
  }, [addToast])
  
  return {
    addToast,
    success,
    error,
    warning,
    info,
    dismissToast,
    clearToasts
  }
}

export default ToastProvider
