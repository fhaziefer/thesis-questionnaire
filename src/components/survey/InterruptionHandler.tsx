'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'

interface InterruptionHandlerProps {
    isDirty?: boolean // If true, warn before closing tab
}

export function InterruptionHandler({ isDirty = false }: InterruptionHandlerProps) {
    const [isOffline, setIsOffline] = useState(false)

    // 1. Unload Warning (Prevent closing tab if unsaved)
    useEffect(() => {
        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            if (isDirty) {
                e.preventDefault()
                // Chrome requires returnValue to be set
                e.returnValue = ''
                return ''
            }
        }

        window.addEventListener('beforeunload', handleBeforeUnload)
        return () => window.removeEventListener('beforeunload', handleBeforeUnload)
    }, [isDirty])

    // 2. Offline Detection
    useEffect(() => {
        const handleOnline = () => {
            setIsOffline(false)
            toast.success('Back online', {
                description: 'Your connection has been restored.',
                duration: 3000
            })
        }

        const handleOffline = () => {
            setIsOffline(true)
            toast.warning('You are offline', {
                description: 'Please check your internet connection. Do not close this tab until you are back online to ensure your answers are saved.',
                duration: Infinity, // Keep visible until online
                id: 'offline-toast' // Unique ID to dismiss/update
            })
        }

        // Initial check
        if (!navigator.onLine) {
            setIsOffline(true)
        }

        window.addEventListener('online', handleOnline)
        window.addEventListener('offline', handleOffline)

        return () => {
            window.removeEventListener('online', handleOnline)
            window.removeEventListener('offline', handleOffline)
        }
    }, [])

    return null // Logic only component
}
