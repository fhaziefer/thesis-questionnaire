'use client'

import { revokeTokens } from '@/app/actions/admin'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useState } from 'react'
import { toast } from 'sonner'

export function RevokeTokenForm({ surveySlug }: { surveySlug: string }) {
    const [isLoading, setIsLoading] = useState(false)

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (!confirm('Are you sure? This will EXPIRE (disable) all tokens starting with this prefix.')) return

        setIsLoading(true)
        const formData = new FormData(event.currentTarget)

        try {
            const res = await revokeTokens(null, formData)
            if (res?.error) {
                toast.error(res.error)
            } else if (res?.success) {
                toast.success(`Expired ${res.count} tokens`)
                    ; (event.target as HTMLFormElement).reset()
            }
        } catch (e) {
            toast.error('Failed to expire tokens')
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <input type="hidden" name="surveySlug" value={surveySlug} />
            <div className="space-y-2">
                <Label htmlFor="revoke-prefix">Prefix to Token Search</Label>
                <Input id="revoke-prefix" name="prefix" placeholder="TEST" required minLength={3} />
                <p className="text-xs text-muted-foreground">Will expire all tokens starting with this string.</p>
            </div>
            <Button type="submit" variant="destructive" disabled={isLoading} className="w-full">
                {isLoading ? 'Expiring...' : 'Expire Batch'}
            </Button>
        </form>
    )
}
