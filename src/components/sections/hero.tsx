
'use client'

import { useState } from 'react'
import { Key, ArrowRight, Loader2 } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { useRouter } from 'next/navigation'
import { joinSurvey } from '@/app/actions/survey'
import { toast } from 'sonner'

export function Hero() {
    const router = useRouter()
    const [token, setToken] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [inlineError, setInlineError] = useState<string | null>(null)

    const handleJoin = async (e: React.FormEvent) => {
        e.preventDefault()
        setInlineError(null)

        // Normalize: Trim and Uppercase
        const normalizedToken = token.trim().toUpperCase()

        if (!normalizedToken) return

        setIsLoading(true)

        try {
            // Token-only flow: Server validates, resolves survey, sets cookie, and redirects
            // Note: If successful, redirect() will throw and navigation happens automatically
            await joinSurvey(normalizedToken)
            // If we reach here, there was an error (redirect throws on success)
        } catch (err: any) {
            // Check if it's a Next.js redirect (which is expected on success)
            if (err?.digest?.startsWith('NEXT_REDIRECT')) {
                // This is expected - the redirect is happening
                // Don't set loading to false, let the navigation complete
                return
            }

            // If we get here, it's an actual error
            const errorMessage = err?.message || "Terjadi kesalahan jaringan"
            toast.error(errorMessage)
            setInlineError(errorMessage)
            setIsLoading(false)
        }
    }

    return (
        <section className="flex flex-col items-center w-full max-w-3xl gap-8 text-center animate-fade-in-up">
            <div className="flex flex-col items-center gap-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 text-xs font-semibold tracking-wide uppercase border rounded-full bg-primary/10 border-primary/20 text-primary">
                    <span className="w-2 h-2 rounded-full bg-primary animate-pulse-slow"></span>
                    Penelitian Akademik 2024
                </div>
                <h1 className="text-4xl font-black leading-tight tracking-tight md:text-5xl lg:text-6xl">
                    Research Survey <br />
                    <span className="text-primary">Yusuf Fadlulloh</span>
                </h1>
                <p className="max-w-2xl text-base font-normal leading-relaxed md:text-lg text-muted-foreground">
                    Studi mendalam mengenai tantangan dan peluang bagi Guru Pendidikan Agama Islam di era digital. Partisipasi Anda sangat berharga untuk pengembangan kurikulum masa depan.
                </p>
            </div>

            {/* Token Input Card */}
            <div className="w-full max-w-xl p-2 shadow-xl border rounded-xl bg-card shadow-blue-900/5 dark:shadow-black/20">
                <form onSubmit={handleJoin} className="flex flex-col items-stretch w-full gap-2 sm:flex-row">
                    <div className="relative flex-1 group">
                        <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                            <Key className={`w-5 h-5 transition-colors ${inlineError ? 'text-destructive' : 'text-muted-foreground group-focus-within:text-primary'}`} />
                        </div>
                        <Input
                            type="text"
                            placeholder="Masukkan Token Akses Anda"
                            value={token}
                            autoFocus
                            autoComplete="off"
                            data-1p-ignore
                            onChange={(e) => {
                                setToken(e.target.value)
                                if (inlineError) setInlineError(null)
                            }}
                            disabled={isLoading}
                            data-testid="token-input"
                            className={`block w-full h-12 pl-10 pr-3 text-sm font-medium transition-all border-0 rounded-lg shadow-none bg-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:bg-card uppercase ${inlineError ? 'ring-2 ring-destructive bg-destructive/5 placeholder:text-destructive/50' : 'focus-visible:ring-primary'}`}
                        />
                    </div>
                    <Button
                        type="submit"
                        disabled={!token || isLoading}
                        data-testid="start-survey-button"
                        className="flex items-center justify-center gap-2 h-12 px-6 text-sm font-bold tracking-wide text-white transition-all rounded-lg shadow-lg bg-primary hover:bg-blue-600 shadow-primary/25 hover:shadow-primary/40 w-full sm:w-auto min-w-[140px]"
                    >
                        {isLoading ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span>Memeriksa...</span>
                            </>
                        ) : (
                            <>
                                Mulai Survey
                                <ArrowRight className="w-4 h-4" />
                            </>
                        )}
                    </Button>
                </form>
            </div>

            <div className="flex flex-col gap-1 items-center">
                {inlineError && (
                    <p className="text-sm font-medium text-destructive animate-in fade-in slide-in-from-top-1">
                        {inlineError}
                    </p>
                )}
                <p className="text-xs text-muted-foreground">
                    *Token Akses diperlukan untuk menjamin validitas dan keamanan data responden.
                </p>
            </div>
        </section>
    );
}

