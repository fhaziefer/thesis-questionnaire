'use client'

import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { submitResponse } from '@/app/actions/survey'
import { toast } from 'sonner'

interface SectionStatus {
    id: string
    title: string
    order: number
    totalItems: number
    answeredCount: number
    isComplete: boolean
    firstMissingItemId: string | null
}

interface ReviewPanelProps {
    surveySlug: string
    sections: SectionStatus[]
}

export function ReviewPanel({ surveySlug, sections }: ReviewPanelProps) {
    const router = useRouter()
    const [isSubmitting, setIsSubmitting] = useState(false)

    // Calculate overall status
    const allComplete = sections.every(s => s.isComplete)

    const handleJumpToMissing = () => {
        // Find first incomplete section
        const firstIncomplete = sections.find(s => !s.isComplete)
        if (!firstIncomplete) return

        // Jump to missing item
        if (firstIncomplete.firstMissingItemId) {
            router.push(`/s/${surveySlug}/${firstIncomplete.order}#item-${firstIncomplete.firstMissingItemId}`)
        } else {
            // Fallback if no specific item identified but section is incomplete
            router.push(`/s/${surveySlug}/${firstIncomplete.order}`)
        }
    }

    const handleSubmit = async () => {
        if (!allComplete) {
            toast.error("Mohon jawab semua pertanyaan sebelum mengirim.")
            handleJumpToMissing() // Auto-jump for better UX
            return
        }

        setIsSubmitting(true)
        try {
            const res = await submitResponse()
            if (res && 'error' in res) {
                // Check for session expiry
                if ('errorCode' in res && res.errorCode === 'SESSION_EXPIRED') {
                    router.push('/s/expired')
                    return
                }

                toast.error(res.error)
                setIsSubmitting(false)
            } else {
                toast.success("Survei berhasil dikirim!")
                router.push(`/s/${surveySlug}/done`)
            }
        } catch (error) {
            console.error("Submission error:", error)
            toast.error("Gagal mengirim. Mohon periksa koneksi internet Anda.")
            setIsSubmitting(false)
        }
    }
    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 relative pb-32">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                    <h2 className="text-2xl font-bold">Tinjau Jawaban Anda</h2>
                    <p className="text-muted-foreground">
                        Mohon periksa bahwa Anda telah menyelesaikan semua bagian di bawah ini.
                    </p>
                </div>

                {!allComplete && (
                    <Button
                        onClick={handleJumpToMissing}
                        variant="destructive"
                        size="sm"
                        className="w-full md:w-auto shadow-md animate-pulse"
                    >
                        Ke Pertanyaan Pertama yang Belum Dijawab
                    </Button>
                )}
            </div>

            <div className="grid gap-4">
                {sections.map((section) => {
                    // Determine link href
                    const href = (section.isComplete || !section.firstMissingItemId)
                        ? `/s/${surveySlug}/${section.order}`
                        : `/s/${surveySlug}/${section.order}#item-${section.firstMissingItemId}`

                    return (
                        <Card key={section.id} className={section.isComplete ? "border-muted" : "border-destructive/50"}>
                            <CardHeader className="flex flex-row items-center justify-between p-4 md:p-6">
                                <div className="space-y-1">
                                    <CardTitle className="text-base md:text-lg">{section.title}</CardTitle>
                                    <p className="text-sm text-muted-foreground">
                                        {section.answeredCount} dari {section.totalItems} pertanyaan telah dijawab
                                    </p>
                                </div>
                                <div className="flex items-center gap-4">
                                    {section.isComplete ? (
                                        <CheckCircle2 className="text-green-500 h-6 w-6" />
                                    ) : (
                                        <AlertCircle className="text-destructive h-6 w-6" />
                                    )}
                                    <Button variant={section.isComplete ? "outline" : "default"} asChild size="sm">
                                        <Link href={href}>
                                            {section.isComplete ? 'Ubah' : 'Lengkapi'}
                                        </Link>
                                    </Button>
                                </div>
                            </CardHeader>
                        </Card>
                    )
                })}
            </div>

            {/* Bottom Navigation Bar */}
            <div className="fixed bottom-0 left-0 right-0 p-4 border-t bg-background/95 supports-[backdrop-filter]:bg-background/60 supports-[backdrop-filter]:backdrop-blur-md z-40 pb-[calc(1rem+env(safe-area-inset-bottom))]">
                <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
                    <Button
                        variant="outline"
                        onClick={() => router.back()}
                        className="min-w-[100px]"
                    >
                        Kembali
                    </Button>

                    <Button
                        className="min-w-[140px]"
                        size="lg"
                        disabled={!allComplete || isSubmitting}
                        onClick={handleSubmit}
                    >
                        {isSubmitting ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Mengirim...
                            </>
                        ) : 'Kirim Survei'}
                    </Button>
                </div>
            </div>
        </div>
    )
}
