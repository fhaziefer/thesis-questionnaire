'use client'

import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { Copy, X, RotateCw, Eye, EyeOff } from 'lucide-react'
import { toast } from 'sonner'
import {
    disableInviteLink,
    rotateInviteToken
} from '@/app/actions/admin'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface InviteLinksListProps {
    surveySlug: string
    invites: Array<{
        id: string
        code: string
        label: string | null
        createdAt: Date
        disabledAt: Date | null
        token: {
            usedCount: number
            maxUses: number
        }
    }>
}

export function InviteLinksList({ surveySlug, invites }: InviteLinksListProps) {
    const [isPending, startTransition] = useTransition()
    const [showCodes, setShowCodes] = useState<Record<string, boolean>>({})
    const [rotatingId, setRotatingId] = useState<string | null>(null)
    const [rotateMaxUses, setRotateMaxUses] = useState(50)

    const buildInviteUrl = (code: string) => {
        if (typeof window === 'undefined') return ''
        return `${window.location.origin}/i/${code}`
    }

    const handleCopyLink = (code: string) => {
        navigator.clipboard.writeText(buildInviteUrl(code))
        toast.success('Invite link copied to clipboard!')
    }

    const handleCopyCode = (code: string) => {
        navigator.clipboard.writeText(code)
        toast.success('Invite code copied!')
    }

    const toggleShowCode = (inviteId: string) => {
        setShowCodes(prev => ({
            ...prev,
            [inviteId]: !prev[inviteId]
        }))
    }

    const handleDisable = (inviteId: string, label: string | null) => {
        const confirmMessage = `Are you sure you want to disable ${label ? `"${label}"` : 'this invite link'}? New entries will be rejected, but active drafts can still be submitted.`

        if (!confirm(confirmMessage)) {
            return
        }

        startTransition(async () => {
            const result = await disableInviteLink(inviteId, surveySlug)

            if (result.error) {
                toast.error(result.error)
            } else {
                toast.success('Invite link disabled successfully!')
            }
        })
    }

    const handleRotate = (inviteId: string) => {
        startTransition(async () => {
            const result = await rotateInviteToken(
                inviteId,
                surveySlug,
                rotateMaxUses
            )

            if (result.error) {
                toast.error(result.error)
            } else {
                toast.success('Token rotated successfully! New entries will use the new token.')
                setRotatingId(null)
                setRotateMaxUses(50)
            }
        })
    }

    if (invites.length === 0) {
        return (
            <div className="text-center py-8 text-muted-foreground">
                <p>No invite links yet. Create one to get started.</p>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Label / Code</TableHead>
                        <TableHead>Usage</TableHead>
                        <TableHead>Created</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {invites.map((invite) => (
                        <TableRow key={invite.id}>
                            <TableCell>
                                <div className="space-y-1">
                                    {invite.label && (
                                        <div className="font-medium">{invite.label}</div>
                                    )}
                                    <div className="flex items-center gap-2">
                                        {showCodes[invite.id] ? (
                                            <>
                                                <code className="text-xs bg-muted px-2 py-1 rounded">
                                                    {invite.code}
                                                </code>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => handleCopyCode(invite.code)}
                                                >
                                                    <Copy className="w-3 h-3" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => toggleShowCode(invite.id)}
                                                >
                                                    <EyeOff className="w-3 h-3" />
                                                </Button>
                                            </>
                                        ) : (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => toggleShowCode(invite.id)}
                                            >
                                                <Eye className="w-3 h-3 mr-1" />
                                                Show Code
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </TableCell>
                            <TableCell>
                                <div className="text-sm">
                                    {invite.token.usedCount} / {invite.token.maxUses}
                                </div>
                            </TableCell>
                            <TableCell>
                                <div className="text-sm text-muted-foreground">
                                    {new Date(invite.createdAt).toLocaleDateString()}
                                </div>
                            </TableCell>
                            <TableCell>
                                {invite.disabledAt ? (
                                    <Badge variant="destructive">Disabled</Badge>
                                ) : (
                                    <Badge variant="default">Active</Badge>
                                )}
                            </TableCell>
                            <TableCell className="text-right">
                                {invite.disabledAt ? (
                                    <span className="text-xs text-muted-foreground">
                                        Disabled {new Date(invite.disabledAt).toLocaleDateString()}
                                    </span>
                                ) : (
                                    <div className="flex justify-end gap-2">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleCopyLink(invite.code)}
                                            disabled={isPending}
                                        >
                                            <Copy className="w-4 h-4 mr-1" />
                                            Copy Link
                                        </Button>

                                        {rotatingId === invite.id ? (
                                            <div className="flex gap-2 items-center">
                                                <Input
                                                    type="number"
                                                    min="1"
                                                    max="1000"
                                                    value={rotateMaxUses}
                                                    onChange={(e) => setRotateMaxUses(parseInt(e.target.value) || 50)}
                                                    className="w-20"
                                                    placeholder="50"
                                                />
                                                <Button
                                                    size="sm"
                                                    onClick={() => handleRotate(invite.id)}
                                                    disabled={isPending}
                                                >
                                                    Confirm
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => setRotatingId(null)}
                                                    disabled={isPending}
                                                >
                                                    Cancel
                                                </Button>
                                            </div>
                                        ) : (
                                            <>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => {
                                                        setRotatingId(invite.id)
                                                        setRotateMaxUses(invite.token.maxUses)
                                                    }}
                                                    disabled={isPending}
                                                >
                                                    <RotateCw className="w-4 h-4 mr-1" />
                                                    Rotate
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => handleDisable(invite.id, invite.label)}
                                                    disabled={isPending}
                                                    className="text-destructive hover:bg-destructive/10"
                                                >
                                                    <X className="w-4 h-4 mr-1" />
                                                    Disable
                                                </Button>
                                            </>
                                        )}
                                    </div>
                                )}
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    )
}
