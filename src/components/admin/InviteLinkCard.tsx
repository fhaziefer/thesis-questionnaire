'use client'

import { useState, useTransition } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Copy, X, RotateCw, Plus, Eye, EyeOff } from 'lucide-react'
import { toast } from 'sonner'
import {
    createInviteLinkForSurvey,
    disableInviteLink,
    rotateInviteToken
} from '@/app/actions/admin'

interface InviteLinkCardProps {
    surveySlug: string
    activeInvite?: {
        id: string
        code: string
        label: string | null
        createdAt: Date
        token: {
            usedCount: number
            maxUses: number
        }
    } | null
}

export function InviteLinkCard({ surveySlug, activeInvite }: InviteLinkCardProps) {
    const [isPending, startTransition] = useTransition()
    const [showCreateForm, setShowCreateForm] = useState(false)
    const [maxUses, setMaxUses] = useState(50)
    const [label, setLabel] = useState('')
    const [rotateMaxUses, setRotateMaxUses] = useState(50)
    const [showRotateForm, setShowRotateForm] = useState(false)
    const [showInviteCode, setShowInviteCode] = useState(false)

    const inviteUrl = activeInvite
        ? `${typeof window !== 'undefined' ? window.location.origin : ''}/i/${activeInvite.code}`
        : ''

    const handleCopyLink = () => {
        navigator.clipboard.writeText(inviteUrl)
        toast.success('Invite link copied to clipboard!')
    }

    const handleCopyCode = () => {
        if (activeInvite) {
            navigator.clipboard.writeText(activeInvite.code)
            toast.success('Invite code copied!')
        }
    }

    const handleCreate = () => {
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
                setShowCreateForm(false)
                setLabel('')
                setMaxUses(50)
            }
        })
    }

    const handleDisable = () => {
        if (!activeInvite) return

        if (!confirm('Are you sure you want to disable this invite link? New entries will be rejected, but active drafts can still be submitted.')) {
            return
        }

        startTransition(async () => {
            const result = await disableInviteLink(activeInvite.id, surveySlug)

            if (result.error) {
                toast.error(result.error)
            } else {
                toast.success('Invite link disabled successfully!')
            }
        })
    }

    const handleRotate = () => {
        if (!activeInvite) return

        startTransition(async () => {
            const result = await rotateInviteToken(
                activeInvite.id,
                surveySlug,
                rotateMaxUses
            )

            if (result.error) {
                toast.error(result.error)
            } else {
                toast.success('Token rotated successfully! New entries will use the new token.')
                setShowRotateForm(false)
                setRotateMaxUses(50)
            }
        })
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Invite Link</CardTitle>
                <CardDescription>
                    Share a single link for multiple respondents without exposing tokens
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {!activeInvite ? (
                    // No active invite - show create form
                    showCreateForm ? (
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="label">Label (Optional)</Label>
                                <Input
                                    id="label"
                                    placeholder="e.g., Batch A, January Survey"
                                    value={label}
                                    onChange={(e) => setLabel(e.target.value)}
                                    disabled={isPending}
                                />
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

                            <div className="flex gap-2">
                                <Button
                                    onClick={handleCreate}
                                    disabled={isPending}
                                    className="flex-1"
                                >
                                    {isPending ? 'Creating...' : 'Create Invite Link'}
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={() => setShowCreateForm(false)}
                                    disabled={isPending}
                                >
                                    Cancel
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <div className="text-center py-8">
                            <p className="text-sm text-muted-foreground mb-4">
                                No active invite link. Create one to allow respondents to enter via a single shared link.
                            </p>
                            <Button onClick={() => setShowCreateForm(true)}>
                                <Plus className="w-4 h-4 mr-2" />
                                Create Invite Link
                            </Button>
                        </div>
                    )
                ) : (
                    // Active invite exists - show details and actions
                    <div className="space-y-4">
                        {/* Invite URL */}
                        <div className="space-y-2">
                            <Label>Invite URL</Label>
                            <div className="flex gap-2">
                                <Input
                                    value={inviteUrl}
                                    readOnly
                                    className="font-mono text-sm"
                                />
                                <Button
                                    variant="outline"
                                    size="icon"
                                    onClick={handleCopyLink}
                                    title="Copy link"
                                >
                                    <Copy className="w-4 h-4" />
                                </Button>
                            </div>
                        </div>

                        {/* Invite Code (Hidden by default for security) */}
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Label>Invite Code</Label>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setShowInviteCode(!showInviteCode)}
                                >
                                    {showInviteCode ? (
                                        <>
                                            <EyeOff className="w-4 h-4 mr-1" />
                                            Hide
                                        </>
                                    ) : (
                                        <>
                                            <Eye className="w-4 h-4 mr-1" />
                                            Show
                                        </>
                                    )}
                                </Button>
                            </div>
                            {showInviteCode && (
                                <div className="flex gap-2">
                                    <Input
                                        value={activeInvite.code}
                                        readOnly
                                        className="font-mono text-sm"
                                    />
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        onClick={handleCopyCode}
                                        title="Copy code"
                                    >
                                        <Copy className="w-4 h-4" />
                                    </Button>
                                </div>
                            )}
                        </div>

                        {/* Stats */}
                        <div className="grid grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
                            <div>
                                <p className="text-sm text-muted-foreground">Uses</p>
                                <p className="text-2xl font-bold">
                                    {activeInvite.token.usedCount} / {activeInvite.token.maxUses}
                                </p>
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">Created</p>
                                <p className="text-sm font-medium">
                                    {new Date(activeInvite.createdAt).toLocaleDateString()}
                                </p>
                            </div>
                        </div>

                        {activeInvite.label && (
                            <div>
                                <Label>Label</Label>
                                <p className="text-sm mt-1">{activeInvite.label}</p>
                            </div>
                        )}

                        {/* Rotate Form */}
                        {showRotateForm ? (
                            <div className="space-y-4 p-4 border rounded-lg">
                                <div className="space-y-2">
                                    <Label htmlFor="rotateMaxUses">New Max Uses</Label>
                                    <Input
                                        id="rotateMaxUses"
                                        type="number"
                                        min="1"
                                        max="1000"
                                        value={rotateMaxUses}
                                        onChange={(e) => setRotateMaxUses(parseInt(e.target.value) || 50)}
                                        disabled={isPending}
                                    />
                                    <p className="text-xs text-muted-foreground">
                                        Fresh quota for new entries. Active drafts will keep using their original token.
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    <Button
                                        onClick={handleRotate}
                                        disabled={isPending}
                                        className="flex-1"
                                    >
                                        {isPending ? 'Rotating...' : 'Confirm Rotate'}
                                    </Button>
                                    <Button
                                        variant="outline"
                                        onClick={() => setShowRotateForm(false)}
                                        disabled={isPending}
                                    >
                                        Cancel
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            // Actions
                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    onClick={() => setShowRotateForm(true)}
                                    disabled={isPending}
                                    className="flex-1"
                                >
                                    <RotateCw className="w-4 h-4 mr-2" />
                                    Rotate Token
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={handleDisable}
                                    disabled={isPending}
                                    className="flex-1 text-destructive hover:bg-destructive/10"
                                >
                                    <X className="w-4 h-4 mr-2" />
                                    Disable
                                </Button>
                            </div>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    )
}
