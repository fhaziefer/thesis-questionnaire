import { requireAdminSession } from '@/lib/admin-server'
import prisma from '@/lib/prisma'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { PlusCircle, FileText, Calendar } from 'lucide-react'

export default async function AdminPage() {
    const session = await requireAdminSession()

    const surveys = await prisma.survey.findMany({
        where: { ownerId: session.userId },
        orderBy: { updatedAt: 'desc' },
        include: {
            _count: {
                select: { responses: true }
            }
        }
    })

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold tracking-tight">My Surveys</h1>
                <Button asChild>
                    <Link href="/admin/surveys/new">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Create Survey
                    </Link>
                </Button>
            </div>

            {surveys.length === 0 ? (
                <div className="flex min-h-[400px] flex-col items-center justify-center rounded-lg border border-dashed p-8 text-center animate-in fade-in-50">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-secondary">
                        <FileText className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <h3 className="mt-4 text-lg font-semibold">No surveys yet</h3>
                    <p className="mb-4 mt-2 text-sm text-muted-foreground">
                        You haven't created any surveys. Get started by creating your first one.
                    </p>
                    <Button asChild>
                        <Link href="/admin/surveys/new">Create Survey</Link>
                    </Button>
                </div>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {surveys.map((survey) => (
                        <Link key={survey.id} href={`/admin/surveys/${survey.slug}`} className="block h-full">
                            <Card className="hover:bg-muted/50 transition-colors cursor-pointer h-full">
                                <CardHeader>
                                    <div className="space-y-1">
                                        <CardTitle className="text-xl truncate" title={survey.title}>{survey.title}</CardTitle>
                                        <CardDescription className="truncate">{survey.slug}</CardDescription>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <div className="flex items-center text-sm text-muted-foreground mb-2">
                                        <Calendar className="mr-2 h-4 w-4" />
                                        Updated {new Date(survey.updatedAt).toLocaleDateString()}
                                    </div>
                                    <div className="text-sm font-medium">
                                        {survey._count.responses} responses
                                    </div>
                                </CardContent>
                            </Card>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    )
}
