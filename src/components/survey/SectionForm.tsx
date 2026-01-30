'use client'

import { Loader2, AlertCircle, WifiOff, CheckCircle2 } from 'lucide-react'
import React, { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { QuestionItem } from './QuestionItem'
import { Button } from '@/components/ui/button'
import { updateProgress } from '@/app/actions/survey'
import { toast } from 'sonner'
import { InterruptionHandler } from './InterruptionHandler'
import { INSTRUMENT_CONFIG } from '@/lib/instrument_config'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'

import { useSurveyAutoSave } from '@/hooks/useSurveyAutoSave'

interface ItemData {
    id: string
    itemCode: string
    prompt: string
    globalOrder: number
    scaleId?: string
}

interface SectionFormProps {
    surveySlug: string
    sectionId: string
    currentSectionOrder: number
    nextSectionOrder?: string
    isLastSection: boolean
    items: ItemData[]
    initialAnswers: Record<string, number>
}

export function SectionForm({
    surveySlug,
    sectionId,
    currentSectionOrder,
    nextSectionOrder,
    isLastSection,
    items,
    initialAnswers
}: SectionFormProps) {
    const router = useRouter()
    const [answers, setAnswers] = useState<Record<string, number>>(initialAnswers)
    const [errors, setErrors] = useState<Record<string, boolean>>({})
    const [isNavigating, setIsNavigating] = useState(false)
    const isOnline = useOnlineStatus()

    // Autosave Hook
    const { save, flush, status: saveStatus } = useSurveyAutoSave({
        onSaveError: (itemId, errorCodeOrMsg) => {
            // Check for error CODE first (deterministic)
            if (errorCodeOrMsg === 'SESSION_EXPIRED') {
                router.push('/s/expired')
                return
            }
            toast.error(`Question ${items.find(i => i.id === itemId)?.itemCode}: ${errorCodeOrMsg}`)
        }
    })

    // Handle value change
    const handleChange = (itemId: string, value: number) => {
        setAnswers(prev => ({ ...prev, [itemId]: value }))

        // Clear error if exists
        if (errors[itemId]) {
            setErrors(prev => {
                const newErrors = { ...prev }
                delete newErrors[itemId]
                return newErrors
            })
        }

        // Trigger autosave
        save(itemId, value)
    }

    const handleNext = async () => {
        if (!isOnline) {
            toast.error("Anda sedang offline. Mohon periksa koneksi internet.")
            return
        }

        // Validate all answered locally first
        const newErrors: Record<string, boolean> = {}
        let hasError = false

        items.forEach(item => {
            if (!answers[item.id]) {
                newErrors[item.id] = true
                hasError = true
            }
        })

        if (hasError) {
            setErrors(newErrors)
            toast.error("Mohon jawab semua pertanyaan sebelum melanjutkan.")
            // Scroll to first error
            const firstErrorId = items.find(i => newErrors[i.id])?.id
            if (firstErrorId) {
                document.getElementById(`item-${firstErrorId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
            }
            return
        }

        setIsNavigating(true)

        // flush pending saves
        try {
            await flush()
        } catch (e) {
            console.error("Flush failed", e)
            setIsNavigating(false)
            toast.error("Gagal menyimpan jawaban. Mohon periksa koneksi.")
            return
        }

        // Calculate progress to save
        const targetOrder = nextSectionOrder
            ? parseInt(nextSectionOrder, 10)
            : currentSectionOrder + 1

        // Optimistically update progress
        try {
            await updateProgress(targetOrder)
        } catch (e) {
            console.error("Failed to update progress", e)
        }

        if (isLastSection) {
            router.push(`/s/${surveySlug}/review`)
        } else if (nextSectionOrder) {
            // Use order for routing
            router.push(`/s/${surveySlug}/${nextSectionOrder}`)
        }
    }

    // Check for pending saves
    const hasPendingSaves = Object.values(saveStatus).some(s => s === 'pending' || s === 'saving')
    const hasErrors = Object.values(saveStatus).some(s => s === 'error')

    // Determine Global Status Message
    let statusMessage: React.ReactNode = null

    const [showSaved, setShowSaved] = useState(false)

    const wasSavingRef = React.useRef(false)
    useEffect(() => {
        const isSaving = Object.values(saveStatus).some(s => s === 'saving')
        if (isSaving) {
            wasSavingRef.current = true
        } else if (wasSavingRef.current && !hasErrors) {
            wasSavingRef.current = false
            setShowSaved(true)
            const timer = setTimeout(() => setShowSaved(false), 2000)
            return () => clearTimeout(timer)
        }
    }, [saveStatus, hasErrors])

    if (!isOnline) {
        statusMessage = (
            <div className="flex items-center justify-center gap-2 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200 py-1.5 px-4 text-xs md:text-sm font-medium w-full text-center shadow-md backdrop-blur-sm">
                <WifiOff className="h-3 w-3 md:h-4 md:w-4" />
                <span>Anda sedang offline. Jawaban akan disimpan otomatis saat online.</span>
            </div>
        )
    } else if (hasPendingSaves) {
        statusMessage = (
            <div className="flex items-center justify-center gap-2 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200 py-1.5 px-4 text-xs md:text-sm font-medium w-full text-center shadow-md backdrop-blur-sm">
                <Loader2 className="h-3 w-3 md:h-4 md:w-4 animate-spin" />
                <span>Menyimpan jawaban...</span>
            </div>
        )
    } else if (hasErrors) {
        statusMessage = (
            <div className="flex items-center justify-center gap-2 bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-200 py-1.5 px-4 text-xs md:text-sm font-medium w-full text-center shadow-md backdrop-blur-sm">
                <AlertCircle className="h-3 w-3 md:h-4 md:w-4" />
                <span>Gagal menyimpan. Mencoba ulang...</span>
            </div>
        )
    } else if (showSaved) {
        statusMessage = (
            <div className="flex items-center justify-center gap-2 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200 py-1.5 px-4 text-xs md:text-sm font-medium w-full text-center shadow-md backdrop-blur-sm animate-out fade-out slide-out-to-bottom duration-500 fill-mode-forwards delay-1500">
                <CheckCircle2 className="h-3 w-3 md:h-4 md:w-4" />
                <span>Jawaban tersimpan.</span>
            </div>
        )
    }

    return (
        <div className="space-y-8 animate-in fade-in duration-500 relative pb-32">
            {/* Fixed Status Bar */}
            {statusMessage && (
                <div className="fixed bottom-0 left-0 right-0 z-50 animate-in slide-in-from-bottom duration-300">
                    {statusMessage}
                </div>
            )}

            <InterruptionHandler isDirty={hasPendingSaves} />

            <div className="space-y-4 md:space-y-4">
                {items.map((item) => {
                    // Resolve options based on scaleId
                    const scaleDef = item.scaleId ? INSTRUMENT_CONFIG.scales[item.scaleId as keyof typeof INSTRUMENT_CONFIG.scales] : undefined
                    const options = scaleDef ? [...scaleDef.options] : undefined
                    const itemStatus = saveStatus[item.id]

                    return (
                        <div key={item.id} id={`item-${item.id}`}>
                            <QuestionItem
                                itemId={item.id}
                                itemCode={item.itemCode}
                                prompt={item.prompt}
                                value={answers[item.id]}
                                onChange={(val) => handleChange(item.id, val)}
                                isError={errors[item.id]}
                                options={options}
                            />
                            <div className="h-4 flex justify-end px-2 items-center">
                                {itemStatus === 'saving' && (
                                    <span className="text-xs text-muted-foreground flex items-center gap-1 animate-pulse">
                                        <Loader2 className="h-3 w-3 animate-spin" /> Menyimpan...
                                    </span>
                                )}
                                {itemStatus === 'error' && (
                                    <span className="text-xs text-destructive font-medium flex items-center gap-1">
                                        Gagal
                                    </span>
                                )}
                            </div>
                        </div>
                    )
                })}
            </div>

            {/* Bottom Navigation Bar */}
            <div className="fixed bottom-0 left-0 right-0 p-4 border-t bg-background/95 supports-[backdrop-filter]:bg-background/60 supports-[backdrop-filter]:backdrop-blur-md z-40 pb-[calc(1rem+env(safe-area-inset-bottom))]">
                <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
                    {/* Back Button */}
                    {currentSectionOrder > 1 ? (
                        <Button
                            variant="outline"
                            onClick={() => router.push(`/s/${surveySlug}/${currentSectionOrder - 1}`)}
                            disabled={isNavigating}
                            className="min-w-[100px]"
                        >
                            Kembali
                        </Button>
                    ) : (
                        <div /> /* Spacer */
                    )}

                    {/* Next Button */}
                    <Button
                        size="lg"
                        onClick={handleNext}
                        disabled={isNavigating || hasPendingSaves || hasErrors || !isOnline}
                        className="min-w-[140px]"
                    >
                        {isNavigating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {!isOnline ? (
                            <>
                                <WifiOff className="mr-2 h-4 w-4" /> Menunggu...
                            </>
                        ) : hasPendingSaves && !isNavigating ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Menyimpan...
                            </>
                        ) : (
                            isLastSection ? 'Tinjau Jawaban' : 'Selanjutnya'
                        )}
                    </Button>
                </div>
            </div>
        </div>
    )
}
