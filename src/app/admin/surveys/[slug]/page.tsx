import { getAdminStats } from '@/app/actions/admin'
import { GenerateTokenForm } from '@/components/admin/GenerateTokenForm'
import { RevokeTokenForm } from '@/components/admin/RevokeTokenForm'
import { ExportButton } from '@/components/admin/ExportButton'
import { InviteCreateForm } from '@/components/admin/InviteCreateForm'
import { InviteLinksList } from '@/components/admin/InviteLinksList'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { notFound } from 'next/navigation'
import prisma from '@/lib/prisma'

interface PageProps {
    params: Promise<{ slug: string }>
}

export default async function SurveyDashboard(props: PageProps) {
    const params = await props.params;
    const { slug } = params;

    // TICKET-21-AUTHZ: Verify admin session and ownership
    const { requireAdminSession } = await import('@/lib/admin-server')
    const session = await requireAdminSession()

    const { requireOwnedSurveyBySlug } = await import('@/lib/survey-ownership')
    const survey = await requireOwnedSurveyBySlug(session, slug)

    // Ticket-15 - Scope stats to this survey
    const stats = await getAdminStats(survey.id)
    const surveySlug = slug

    // Phase 11: Query ALL invites for this survey (not just one active)
    const invites = await prisma.surveyInvite.findMany({
        where: {
            token: { surveyId: survey.id }
        },
        include: {
            token: {
                select: {
                    usedCount: true,
                    maxUses: true
                }
            }
        },
        orderBy: [
            { disabledAt: 'asc' }, // Active first
            { createdAt: 'desc' }  // Newest first
        ]
    })

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">{survey.title}</h1>
                <p className="text-muted-foreground">Manage survey tokens and view statistics.</p>
            </div>

            {/* Stats Row */}
            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Total Tokens</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.totalTokens}</div>
                    </CardContent>
                </Card>
                {/* Active Drafts Card */}
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Active Drafts</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-blue-600">{stats.activeDrafts}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Completed Responses</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-green-600">{stats.submittedResponses}</div>
                    </CardContent>
                </Card>
            </div>

            {/* Phase 11: Invite Links Management - Multiple Invites Support */}
            <div className="grid gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2">
                    <Card>
                        <CardHeader>
                            <CardTitle>Invite Links</CardTitle>
                            <CardDescription>
                                Share links for multiple respondents without exposing tokens
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <InviteLinksList surveySlug={surveySlug} invites={invites} />
                        </CardContent>
                    </Card>
                </div>

                <div>
                    <Card>
                        <CardHeader>
                            <CardTitle>Create Invite Link</CardTitle>
                            <CardDescription>
                                Generate a new shareable link
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <InviteCreateForm surveySlug={surveySlug} />
                        </CardContent>
                    </Card>
                </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
                {/* Operations Column */}
                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Generate Tokens</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <GenerateTokenForm surveySlug={surveySlug} />
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Revoke Tokens</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <RevokeTokenForm surveySlug={surveySlug} />
                        </CardContent>
                    </Card>
                </div>

                {/* Exports Column */}
                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Data Exports</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <p className="text-sm text-muted-foreground">
                                Download detailed CSV reports. Ensure you handle PII responsibly.
                            </p>

                            <div className="flex flex-col gap-3">
                                <ExportButton
                                    href={`/api/export?surveySlug=${surveySlug}`}
                                    label="Download Raw Responses (CSV)"
                                    className="w-full justify-start"
                                />
                                <ExportButton
                                    href={`/api/export-scores?surveySlug=${surveySlug}`}
                                    label="Download Computed Scores (CSV)"
                                    className="w-full justify-start"
                                />
                                <ExportButton
                                    href={`/api/admin/data-quality?surveySlug=${surveySlug}`}
                                    label="Download Quality Report (JSON)"
                                    className="w-full justify-start border-yellow-200 hover:bg-yellow-50 dark:border-yellow-900 dark:hover:bg-yellow-900/10"
                                    variant="outline"
                                />
                                <ExportButton
                                    href={`/api/export?surveySlug=${surveySlug}&includeDrafts=true`}
                                    label="Download Raw (Including Drafts)"
                                    className="w-full justify-start"
                                />
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    )
}
