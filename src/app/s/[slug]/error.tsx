'use client'

import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { AlertTriangle } from 'lucide-react'

export default function Error({
    error,
    reset,
}: {
    error: Error & { digest?: string }
    reset: () => void
}) {
    useEffect(() => {
        // Log the error to an error reporting service
        console.error('Survey Error:', error)
    }, [error])

    // Check if it's a known "Session expired" error to guide them better
    const isSessionError = error.message.toLowerCase().includes('session') || error.message.toLowerCase().includes('expired')

    if (isSessionError) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] p-4">
                <Card className="w-full max-w-md border-orange-200 dark:border-orange-900">
                    <CardHeader className="text-center">
                        <CardTitle>Masalah Sesi</CardTitle>
                    </CardHeader>
                    <CardContent className="text-center">
                        <p className="text-muted-foreground">
                            Sesi Anda telah berakhir atau tidak valid. Silakan kembali ke halaman awal untuk melanjutkan.
                        </p>
                    </CardContent>
                    <CardFooter className="flex justify-center gap-4">
                        <Button onClick={() => window.location.href = '/'}>
                            Kembali ke Awal
                        </Button>
                    </CardFooter>
                </Card>
            </div>
        )
    }

    return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] p-4">
            <Card className="w-full max-w-md border-destructive/50">
                <CardHeader className="text-center pb-2">
                    <div className="mx-auto w-12 h-12 bg-destructive/10 rounded-full flex items-center justify-center mb-4">
                        <AlertTriangle className="w-6 h-6 text-destructive" />
                    </div>
                    <CardTitle>Terjadi Kesalahan</CardTitle>
                </CardHeader>
                <CardContent className="text-center space-y-2">
                    <p className="text-muted-foreground">
                        Kami mengalami kesalahan saat memuat survei.
                    </p>
                    <p className="text-xs text-muted-foreground font-mono bg-muted p-2 rounded">
                        {error.message || 'Unknown Error'}
                    </p>
                </CardContent>
                <CardFooter className="flex justify-center gap-4">
                    <Button variant="outline" onClick={() => window.location.href = '/'}>
                        Ke Beranda
                    </Button>
                    <Button onClick={() => reset()}>
                        Coba Lagi
                    </Button>
                </CardFooter>
            </Card>
        </div>
    )
}
