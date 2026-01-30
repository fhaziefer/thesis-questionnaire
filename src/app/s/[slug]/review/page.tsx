import { ReviewPanel } from '@/components/survey/ReviewPanel'
import prisma from '@/lib/prisma'
import { requireSurveySessionForSlug } from '@/lib/survey-session-guard'
import { notFound, redirect } from 'next/navigation'

export default async function ReviewPage({
    params,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
}: {
    params: Promise<{ slug: string }>
}) {
    const { slug } = await params
    // NO responseId from URL

    // Guard: Validate session belongs to this survey
    const session = await requireSurveySessionForSlug(slug)

    // Get responseId from session
    const responseId = session.responseId

    if (!responseId) {
        redirect('/s/expired')
    }

    const survey = await prisma.survey.findUnique({
        where: { slug },
        include: {
            sections: {
                include: { items: true },
                orderBy: { order: 'asc' }
            }
        }
    })

    if (!survey) {
        notFound()
    }

    const response = await prisma.surveyResponse.findUnique({
        where: { id: responseId },
        include: { items: true }
    })

    if (!response) {
        redirect('/s/expired')
    }

    // Ownership Check via Session
    if (!session.responseId || session.responseId !== responseId) {
        redirect('/s/expired')
    }

    if (response.status === 'SUBMITTED') {
        redirect(`/s/${slug}/done`)
    }

    // Calculate status per section
    const sectionsStatus = survey.sections.map(section => {
        const itemIds = new Set(section.items.map(i => i.id))
        const answeredItems = response.items.filter(ans => itemIds.has(ans.itemId))
        const answeredIds = new Set(answeredItems.map(a => a.itemId))

        // Find first missing item
        const firstMissingItem = section.items.find(item => !answeredIds.has(item.id))

        return {
            id: section.id,
            title: section.title,
            order: section.order,
            totalItems: section.items.length,
            answeredCount: answeredItems.length,
            isComplete: answeredItems.length >= section.items.length,
            firstMissingItemId: firstMissingItem?.id || null
        }
    })

    return (
        <div className="w-full">
            <h1 className="text-2xl font-bold text-center mb-8">{survey.title}</h1>
            <ReviewPanel
                surveySlug={slug}
                sections={sectionsStatus}
            />
        </div>
    )
}
