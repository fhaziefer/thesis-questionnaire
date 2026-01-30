'use client'

import { loginAdmin } from '@/app/actions/admin'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useState } from 'react'

export default function AdminLoginPage() {
    const [error, setError] = useState('')

    async function handleSubmit(formData: FormData) {
        const email = formData.get('email') as string
        const password = formData.get('password') as string
        const res = await loginAdmin(email, password)
        if (res?.error) {
            setError(res.error)
        } else {
            // Middleware or action handles redirect, but we can also force navigation here if needed
            window.location.href = '/admin'
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground p-4">
            <div className="w-full max-w-md animate-in fade-in zoom-in-95 duration-700">
                <div className="bg-card/60 backdrop-blur-xl border border-primary/10 rounded-xl shadow-2xl p-8 space-y-6">
                    <div className="text-center space-y-2">
                        <div className="mx-auto w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mb-4">
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary"><rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                        </div>
                        <h1 className="text-2xl font-bold tracking-tight">Admin Portal</h1>
                        <p className="text-sm text-muted-foreground">Restricted access for research coordination.</p>
                    </div>

                    <form action={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="email">Email</Label>
                            <Input
                                id="email"
                                name="email"
                                type="email"
                                required
                                className="h-11 bg-background/50 border-primary/20 focus-visible:ring-primary/30"
                                placeholder="admin@example.com"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="password">Password</Label>
                            <Input
                                id="password"
                                name="password"
                                type="password"
                                required
                                className="h-11 bg-background/50 border-primary/20 focus-visible:ring-primary/30"
                                placeholder="••••••••"
                            />
                        </div>
                        {error && (
                            <div className="p-3 rounded-md bg-destructive/10 text-destructive text-sm text-center font-medium animate-in slide-in-from-top-1">
                                {error}
                            </div>
                        )}
                        <Button type="submit" className="w-full h-11 shadow-lg shadow-primary/10" size="lg">
                            Login
                        </Button>
                    </form>
                </div>
            </div>
        </div>
    )
}
