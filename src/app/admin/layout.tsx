import { logoutAdmin } from '@/app/actions/admin'
import { Button } from '@/components/ui/button'

export default function AdminLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <div className="min-h-screen bg-background text-foreground dark">
            <header className="bg-background border-b px-6 py-4 flex justify-between items-center">
                <h1 className="text-xl font-bold font-mono text-foreground">Researcher Console</h1>
                <form action={logoutAdmin}>
                    <Button variant="outline" size="sm">Logout</Button>
                </form>
            </header>
            <main className="p-6 max-w-7xl mx-auto text-foreground">
                {children}
            </main>
        </div>
    )
}
