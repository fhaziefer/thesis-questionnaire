'use client'

import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { createInviteLinkForSurvey } from '@/app/actions/admin'
import { Plus } from 'lucide-react'

interface InviteCreateFormProps {
    surveySlug: string
}

export function InviteCreateForm({ surveySlug }: InviteCreateFormProps) {
    const [isPending, startTransition] = useTransition()
    const [maxUses, setMaxUses] = useState(50)
    const [label, setLabel] = useState('')

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()

        startTransition(async () => {
            const result = await createInviteLinkForSurvey(
                surveySlug,
                maxUses,
                label || undefined
            )

            if (result.error) {
                toast.error(result.error)
            } else {
                toast.success('Invite link created successfully!')
                setLabel('')
                setMaxUses(50)
            }
        })
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
                <Label htmlFor="label">Label (Optional)</Label>
                <Input
                    id="label"
                    placeholder="e.g., Batch A - January 2026"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    disabled={isPending}
                />
                <p className="text-xs text-muted-foreground">
                    Descriptive name to identify this invite link
                </p>
            </div>

            <div className="space-y-2">
                <Label htmlFor="maxUses">Max Uses</Label>
                <Input
                    id="maxUses"
                    type="number"
                    min="1"
                    max="1000"
                    value={maxUses}
                    onChange={(e) => setMaxUses(parseInt(e.target.value) || 50)}
                    disabled={isPending}
                />
                <p className="text-xs text-muted-foreground">
                    How many times this invite can be used (1-1000)
                </p>
            </div>

            <Button
                type="submit"
                disabled={isPending}
                className="w-full"
            >
                <Plus className="w-4 h-4 mr-2" />
                {isPending ? 'Creating...' : 'Create Invite Link'}
            </Button>
        </form>
    )
}
