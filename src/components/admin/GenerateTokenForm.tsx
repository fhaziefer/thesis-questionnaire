'use client'

import { generateTokens } from '@/app/actions/admin'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useState } from 'react'
import { toast } from 'sonner'

export function GenerateTokenForm({ surveySlug }: { surveySlug: string }) {
    const [isLoading, setIsLoading] = useState(false)

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setIsLoading(true)
        const formData = new FormData(event.currentTarget)

        try {
            const res = await generateTokens(null, formData)
            if (res?.error) {
                toast.error(res.error)
            } else if (res?.success) {
                toast.success(`Generated ${res.count} tokens successfully`)
                    ; (event.target as HTMLFormElement).reset()
            }
        } catch (e) {
            toast.error('Failed to generate tokens')
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <input type="hidden" name="surveySlug" value={surveySlug} />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="prefix">Prefix</Label>
                    <Input id="prefix" name="prefix" placeholder="ADM" defaultValue="ADM" required />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="count">Count</Label>
                    <Input id="count" name="count" type="number" min="1" max="100" defaultValue="1" required />
                </div>
            </div>
            <div className="space-y-2">
                <Label htmlFor="maxUses">Max Uses</Label>
                <Input id="maxUses" name="maxUses" type="number" min="1" defaultValue="1" required />
            </div>
            <Button type="submit" disabled={isLoading} className="w-full">
                {isLoading ? 'Generating...' : 'Generate Tokens'}
            </Button>
        </form>
    )
}
