'use client'

import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card'
import Link from 'next/link'
import { CheckCircle2 } from 'lucide-react'

export default function DonePage() {
    return (
        <div className="flex-1 flex flex-col items-center justify-center p-4 animate-in zoom-in-95 duration-500 min-h-[60vh]">
            <Card className="w-full max-w-lg text-center border-primary/20 bg-card shadow-xl shadow-primary/5">
                <CardHeader className="flex flex-col items-center pb-6">
                    <div className="rounded-full bg-primary/10 p-4 mb-4 ring-1 ring-primary/20">
                        <CheckCircle2 className="h-12 w-12 text-primary" />
                    </div>
                    <CardTitle className="text-3xl font-bold tracking-tight text-foreground">Terima Kasih!</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-muted-foreground text-lg leading-relaxed">
                        Jawaban Anda telah kami terima dan direkam dengan aman. Partisipasi Anda sangat berharga bagi penelitian ini.
                    </p>
                    <p className="text-sm text-muted-foreground mt-4">
                        Anda dapat menutup halaman ini sekarang.
                    </p>
                </CardContent>
                <CardFooter className="justify-center border-t border-border/50 pt-8 pb-8">
                    <Button variant="outline" asChild size="lg" className="font-semibold shadow-sm hover:bg-muted">
                        <Link href="/">Kembali ke Beranda</Link>
                    </Button>
                </CardFooter>
            </Card>
        </div>
    )
}
