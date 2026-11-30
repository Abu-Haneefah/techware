'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

export type AdminToastMessage = { id: number; kind: 'success' | 'error'; message: string }

export function useAdminToast() {
  const [toast, setToast] = useState<AdminToastMessage | null>(null)
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null)

  const dismissToast = useCallback(() => {
    if (timeout.current) clearTimeout(timeout.current)
    timeout.current = null
    setToast(null)
  }, [])

  const showToast = useCallback((kind: AdminToastMessage['kind'], message: string) => {
    if (timeout.current) clearTimeout(timeout.current)
    const id = Date.now() + Math.random()
    setToast({ id, kind, message })
    timeout.current = setTimeout(() => setToast(current => current?.id === id ? null : current), 4200)
  }, [])

  useEffect(() => () => {
    if (timeout.current) clearTimeout(timeout.current)
  }, [])

  return { toast, showToast, dismissToast }
}
