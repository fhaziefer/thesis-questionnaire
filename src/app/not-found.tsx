
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { FileQuestion } from "lucide-react"

export default function NotFound() {
    return (
        <div className="flex flex-col items-center justify-center min-h-[80vh] px-4 text-center animate-in fade-in duration-500">
            <div className="bg-muted/30 p-6 rounded-full mb-6 ring-1 ring-muted">
                <FileQuestion className="h-16 w-16 text-muted-foreground" />
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl mb-4">
                Halaman Tidak Ditemukan
            </h1>
            <p className="text-lg text-muted-foreground max-w-lg mb-8 leading-relaxed">
                Maaf, halaman yang Anda cari tidak tersedia atau tautan yang Anda gunakan sudah kadaluarsa.
            </p>
            <div className="flex gap-4">
                <Button asChild size="lg" className="font-bold shadow-lg shadow-primary/20">
                    <Link href="/">Kembali ke Beranda</Link>
                </Button>
            </div>
        </div>
    )
}
