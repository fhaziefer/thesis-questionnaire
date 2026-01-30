'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createOrResumeResponse } from '@/app/actions/survey'
import { toast } from 'sonner'

// UI Components
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/utils'

// Icons
import {
    Loader2,
    Timer,
    ShieldCheck,
    HeartHandshake,
    ArrowRight
} from 'lucide-react'
import { ConsentTextContent } from './ConsentTextContent'


interface ConsentFormProps {
    surveySlug: string
    surveyId: string
}

export function ConsentForm({ surveySlug, surveyId }: ConsentFormProps) {
    const router = useRouter()
    const [isLoading, setIsLoading] = useState(false)
    const [hasRead, setHasRead] = useState(false)

    const handleAgree = async () => {
        if (!hasRead) {
            toast.warning("Silakan centang persetujuan terlebih dahulu.")
            return
        }

        setIsLoading(true)
        try {
            const result = await createOrResumeResponse(surveyId)

            if (result.success && result.response) {
                if (result.isResume) {
                    toast.success("Melanjutkan sesi Anda sebelumnya...")
                    const lastSection = result.response.lastSectionOrder || 1
                    router.push(`/s/${surveySlug}/${lastSection}`)
                } else {
                    router.push(`/s/${surveySlug}/1`)
                }
            } else {
                toast.error(result.error || "Gagal memulai sesi")
                setIsLoading(false)
            }
        } catch {
            toast.error("Terjadi kesalahan jaringan")
            setIsLoading(false)
        }
    }

    const handleDecline = () => {
        toast.info("Anda memilih untuk tidak melanjutkan.")
        router.push('/')
    }

    return (
        <div className="flex flex-col items-center justify-center w-full min-h-screen md:h-[calc(100vh-2rem)] animate-in fade-in zoom-in-95 duration-500 py-8 md:py-0">
            <div className="w-full max-w-5xl flex flex-col gap-6 h-full justify-center px-4 md:px-0">

                {/* Main Card Container */}
                <div className="bg-card border border-border rounded-xl shadow-2xl overflow-hidden flex flex-col md:flex-row h-auto md:h-[85vh] min-h-[auto] md:min-h-[600px]">

                    {/* LEFT SIDEBAR: Context & Summary */}
                    <div className="w-full md:w-1/3 bg-muted/30 border-b md:border-b-0 md:border-r border-border p-6 md:p-8 flex flex-col justify-between shrink-0">
                        <div>
                            <div className="mb-8">
                                <h2 className="text-2xl font-bold tracking-tight text-foreground mb-3">
                                    Research Survey (Informed Consent)
                                </h2>
                                <p className="text-sm text-muted-foreground leading-relaxed">
                                    Dokumen ini menjelaskan hak Anda sebagai peserta penelitian, prosedur pengumpulan data, dan langkah perlindungan privasi yang kami terapkan.
                                </p>
                            </div>

                            <div className="space-y-6">
                                <div className="flex gap-4 items-start">
                                    <div className="p-2 rounded-full bg-background border shadow-sm text-primary">
                                        <Timer className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <h4 className="text-sm font-semibold text-foreground">Durasi</h4>
                                        <p className="text-xs text-muted-foreground mt-0.5">~15-20 menit pengerjaan.</p>
                                    </div>
                                </div>
                                <div className="flex gap-4 items-start">
                                    <div className="p-2 rounded-full bg-background border shadow-sm text-primary">
                                        <ShieldCheck className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <h4 className="text-sm font-semibold text-foreground">Keamanan Data</h4>
                                        <p className="text-xs text-muted-foreground mt-0.5">Enkripsi AES-256 & Anonim.</p>
                                    </div>
                                </div>
                                <div className="flex gap-4 items-start">
                                    <div className="p-2 rounded-full bg-background border shadow-sm text-primary">
                                        <HeartHandshake className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <h4 className="text-sm font-semibold text-foreground">Sukarela</h4>
                                        <p className="text-xs text-muted-foreground mt-0.5">Dapat mengundurkan diri kapan saja.</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="hidden md:block mt-8 pt-6 border-t border-border/50">
                            <p className="text-xs text-muted-foreground">
                                Jika ada pertanyaan, silakan hubungi <a className="text-primary hover:underline" href="mailto:M20251003127@siswa.upsi.edu.my">M20251003127@siswa.upsi.edu.my</a>
                            </p>
                        </div>
                    </div>

                    {/* RIGHT CONTENT: Scrollable Document */}
                    <div className="w-full md:w-2/3 flex flex-col h-full overflow-hidden bg-card">

                        {/* Scrollable Text Area (Desktop Only Scroll, Mobile Full Height) */}
                        <div className="flex-1 min-h-0 relative">
                            {/* 
                                Mobile: Remove ScrollArea constraint, allow natural flow.
                                Desktop: Use ScrollArea for fixed layout.
                            */}
                            <div className="block md:hidden pb-6">
                                <div className="p-6 text-sm leading-relaxed text-muted-foreground space-y-8">
                                    {/* Mobile Content (Duplicate of inside ScrollArea for structure, but ideally same component) 
                                        Actually, we can just conditionally render the ScrollArea wrapper.
                                        But Radix ScrollArea renders a div. Let's just control the wrapper height.
                                    */}
                                    <ConsentTextContent />
                                </div>
                            </div>

                            <ScrollArea className="hidden md:block h-full">
                                <div className="p-6 md:p-8 text-sm leading-relaxed text-muted-foreground space-y-8 max-w-2xl mx-auto">
                                    <ConsentTextContent />
                                    <div className="h-4"></div>
                                </div>
                            </ScrollArea>
                        </div>

                        {/* Sticky Footer Actions */}
                        <div className="flex-none p-6 border-t border-border bg-card z-20 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
                            <div className="max-w-2xl mx-auto flex flex-col gap-4">

                                {/* Agreement Checkbox */}
                                <div className={cn(
                                    "flex items-start gap-3 p-4 rounded-xl border-2 transition-all cursor-pointer group shadow-sm",
                                    hasRead
                                        ? "bg-primary/5 border-primary/20 shadow-primary/5"
                                        : "bg-background border-muted hover:border-primary/30 hover:bg-muted/30"
                                )}>
                                    <Checkbox
                                        id="consent-check"
                                        checked={hasRead}
                                        onCheckedChange={(checked) => setHasRead(checked as boolean)}
                                        className="mt-1 data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground border-muted-foreground/30"
                                    />
                                    <label
                                        htmlFor="consent-check"
                                        className="text-sm text-foreground/80 cursor-pointer select-none leading-tight"
                                    >
                                        Saya telah membaca informasi di atas, memahami hak saya sebagai responden, dan dengan ini <span className="font-bold text-foreground">menyetujui</span> untuk berpartisipasi dalam penelitian ini secara sukarela.
                                    </label>
                                </div>

                                {/* Action Buttons */}
                                <div className="flex items-center justify-end gap-3 pt-2">
                                    <Button
                                        variant="ghost"
                                        onClick={handleDecline}
                                        disabled={isLoading}
                                        className="text-muted-foreground hover:text-foreground"
                                    >
                                        Batal
                                    </Button>
                                    <Button
                                        onClick={handleAgree}
                                        disabled={isLoading || !hasRead}
                                        className="pl-6 pr-4 font-bold shadow-lg shadow-primary/20"
                                    >
                                        {isLoading ? (
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        ) : (
                                            <>
                                                Lanjutkan
                                                <ArrowRight className="ml-2 h-4 w-4" />
                                            </>
                                        )}
                                    </Button>
                                </div>
                            </div>
                        </div>

                    </div>
                </div>
            </div>
        </div>
    )
}
