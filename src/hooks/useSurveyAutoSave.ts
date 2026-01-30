import { useState, useRef, useCallback } from 'react'
import { saveAnswer } from '@/app/actions/survey'
import { toast } from 'sonner'

export type SaveStatus = 'pending' | 'saving' | 'saved' | 'error'

interface UseSurveyAutoSaveProps {
    onSaveError?: (itemId: string, error: string) => void
}

interface PendingItem {
    value: number
    attempts: number
    timestamp: number
}

// Config
const DEBOUNCE_MS = 600
const MAX_RETRIES = 2

export function useSurveyAutoSave({ onSaveError }: UseSurveyAutoSaveProps) {
    const [status, setStatus] = useState<Record<string, SaveStatus>>({})

    // Queue of changes waiting to be sent [itemId -> data]
    const pendingQueue = useRef<Map<string, PendingItem>>(new Map())

    // Tracking promises of currently executing saves to support flush()
    const inFlightSaves = useRef<Set<Promise<void>>>(new Set())

    // Timer ref
    const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

    // Helper to update status safely
    const updateStatus = useCallback((itemId: string, newStatus: SaveStatus) => {
        setStatus(prev => ({ ...prev, [itemId]: newStatus }))
    }, [])

    // Batch processor
    const processQueue = useCallback(async () => {
        if (pendingQueue.current.size === 0) return

        // Take snapshot of current queue to process
        const batch = new Map(pendingQueue.current)
        pendingQueue.current.clear()

        // Create promises for each item
        const batchPromises = Array.from(batch.entries()).map(async ([itemId, item]) => {
            updateStatus(itemId, 'saving')

            try {
                const result = await saveAnswer(itemId, item.value)

                // Check for success first (type narrowing)
                if ('success' in result && result.success) {
                    updateStatus(itemId, 'saved')
                } else if ('errorCode' in result) {
                    // Check for session expiry - fail-fast!
                    if (result.errorCode === 'SESSION_EXPIRED') {
                        console.error(`Session expired for ${itemId}`)
                        updateStatus(itemId, 'error')
                        // Clear entire queue - user is logged out!
                        pendingQueue.current.clear()
                        if (onSaveError) {
                            // Pass error CODE for deterministic handling
                            onSaveError(itemId, result.errorCode)
                        }
                        return  // Don't retry!
                    }
                    // Other errors: throw to trigger retry logic
                    throw new Error(result.error)
                }
            } catch (error) {
                // Retry logic for non-session errors
                if (item.attempts < MAX_RETRIES) {
                    console.warn(`Save failed for ${itemId}, retrying (${item.attempts + 1}/${MAX_RETRIES})...`)
                    const nextAttempt = { ...item, attempts: item.attempts + 1 }
                    pendingQueue.current.set(itemId, nextAttempt)
                    triggerDebounce()
                } else {
                    console.error(`Save failed permanently for ${itemId}`, error)
                    updateStatus(itemId, 'error')
                    if (onSaveError) {
                        // Pass actual error message, not generic collapse
                        onSaveError(itemId, (error as Error).message || "Failed to save after retries")
                    } else {
                        toast.error("Could not save answer. Please check your connection.")
                    }
                }
            }
        })

        const batchPromise = Promise.all(batchPromises).then(() => { })
        inFlightSaves.current.add(batchPromise)

        try {
            await batchPromise
        } finally {
            inFlightSaves.current.delete(batchPromise)
        }

    }, [updateStatus, onSaveError])

    // Debounce trigger
    const triggerDebounce = useCallback(() => {
        if (debounceTimer.current) {
            clearTimeout(debounceTimer.current)
        }
        debounceTimer.current = setTimeout(() => {
            processQueue()
        }, DEBOUNCE_MS)
    }, [processQueue])

    // Public API: trigger a save
    const save = useCallback((itemId: string, value: number) => {
        updateStatus(itemId, 'pending')

        pendingQueue.current.set(itemId, {
            value,
            attempts: 0,
            timestamp: Date.now()
        })

        triggerDebounce()
    }, [updateStatus, triggerDebounce])

    // Public API: flush all pending
    const flush = useCallback(async () => {
        if (debounceTimer.current) {
            clearTimeout(debounceTimer.current)
            debounceTimer.current = null
        }

        const currentProcessor = processQueue()
        await currentProcessor
        await Promise.all(Array.from(inFlightSaves.current))

        if (pendingQueue.current.size > 0) {
            await processQueue()
            await Promise.all(Array.from(inFlightSaves.current))
        }

        return
    }, [processQueue])

    return {
        save,
        flush,
        status
    }
}

