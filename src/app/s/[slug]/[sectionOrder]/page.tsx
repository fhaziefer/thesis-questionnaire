import { SectionForm } from '@/components/survey/SectionForm'
import { SurveyHeader } from '@/components/survey/SurveyHeader'
import prisma from '@/lib/prisma'
import { requireSurveySessionForSlug } from '@/lib/survey-session-guard'
import { notFound, redirect } from 'next/navigation'

export default async function SectionPage({
    params,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
}: {
    params: Promise<{ slug: string; sectionOrder: string }>
}) {
    const { slug, sectionOrder } = await params
    // NO r: responseId from searchParams
    const order = parseInt(sectionOrder, 10)

    // Guard: Validate session belongs to this survey
    const session = await requireSurveySessionForSlug(slug)

    // Get ID from session
    const responseId = session.responseId

    if (isNaN(order) || !responseId) {
        redirect('/s/expired')
    }

    // 1. Fetch survey and section
    const survey = await prisma.survey.findUnique({
        where: { slug },
        include: {
            sections: {
                include: { items: true },
                orderBy: { order: 'asc' }
            }
        }
    })

    if (!survey) notFound()

    const section = survey.sections.find(s => s.order === order)
    if (!section) {
        // If order out of bounds, maybe go to review?
        if (order > survey.sections.length) {
            redirect(`/s/${slug}/review`)
        }
        notFound()
    }

    // 2. Fetch response to get existing answers
    const response = await prisma.surveyResponse.findUnique({
        where: { id: responseId },
        include: { items: true }
    })

    if (!response) redirect('/s/expired')

    // Verify Ownership via Session
    if (!session.responseId || session.responseId !== responseId) {
        redirect('/s/expired')
    }

    if (response.status === 'SUBMITTED') redirect(`/s/${slug}/done`)

    // Map answers
    const answersMap: Record<string, number> = {}
    response.items.forEach(ans => {
        answersMap[ans.itemId] = ans.value
    })

    // Calculate progress (simple section-based)
    const progress = ((order - 1) / survey.sections.length) * 100

    // Prepare next section URL segment
    const isLastSection = order === survey.sections.length
    const nextSectionOrder = isLastSection ? undefined : (order + 1).toString()

    return (
        <div className="w-full space-y-8">
            <SurveyHeader
                title={survey.title}
                sectionTitle={section.title}
                progress={progress}
                sectionIndex={order}
                totalSections={survey.sections.length}
            />

            <SectionForm
                surveySlug={slug}
                sectionId={section.id}
                currentSectionOrder={order}
                nextSectionOrder={nextSectionOrder}
                isLastSection={isLastSection}
                items={section.items.map(i => ({
                    id: i.id,
                    itemCode: i.itemCode,
                    prompt: i.prompt,
                    globalOrder: i.globalOrder,
                    scaleId: i.scaleId || undefined
                }))}
                initialAnswers={answersMap}
            />
        </div>
    )
}
