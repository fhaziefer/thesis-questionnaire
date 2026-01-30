import React from 'react'

interface AppShellProps {
    children: React.ReactNode
}

export function AppShell({ children }: AppShellProps) {
    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col items-center">
            <main className="w-full max-w-3xl px-4 flex-1 flex flex-col">
                {children}
            </main>

        </div>
    )
}
