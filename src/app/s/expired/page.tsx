import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import Link from 'next/link'
import { AlertCircle } from 'lucide-react'

export default function SessionExpiredPage() {
    return (
        <div className="flex-1 flex flex-col items-center justify-center p-4">
            <Card className="w-full max-w-md shadow-lg border-orange-200 dark:border-orange-900 bg-card">
                <CardHeader className="text-center pb-6">
                    <div className="mx-auto w-16 h-16 bg-orange-100 dark:bg-orange-900/20 rounded-full flex items-center justify-center mb-4 ring-1 ring-orange-200 dark:ring-orange-900/40">
                        <AlertCircle className="w-8 h-8 text-orange-600 dark:text-orange-400" />
                    </div>
                    <CardTitle className="text-2xl font-bold text-foreground">Sesi Berakhir</CardTitle>
                </CardHeader>
                <CardContent className="text-center space-y-4 pt-4">
                    <p className="text-muted-foreground">
                        Demi keamanan, sesi survei Anda telah berakhir karena tidak ada aktivitas.
                    </p>
                    <p className="text-sm text-muted-foreground">
                        Jangan khawatir &mdash; jawaban yang tersimpan sebelumnya aman. Silakan kembali ke halaman utama dan masukkan token Anda untuk melanjutkan.
                    </p>
                </CardContent>
                <CardFooter className="flex justify-center pt-4">
                    <Button asChild size="lg" className="w-full sm:w-auto min-w-[200px]">
                        <Link href="/">
                            Kembali ke Beranda
                        </Link>
                    </Button>
                </CardFooter>
            </Card>
        </div>
    )
}
