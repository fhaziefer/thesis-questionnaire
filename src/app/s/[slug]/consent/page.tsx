import { ConsentForm } from '@/components/survey/ConsentForm'
import { requireSurveySessionForSlug } from '@/lib/survey-session-guard'
import { notFound } from 'next/navigation'

export const dynamic = 'force-dynamic'

export default async function ConsentPage({
    params,
}: {
    params: Promise<{ slug: string }>
}) {
    const { slug } = await params

    // Guard: Validate session belongs to this survey
    const session = await requireSurveySessionForSlug(slug)
    const survey = session.token.survey

    if (!survey) notFound()

    return (
        <div className="w-full">
            <ConsentForm surveySlug={slug} surveyId={survey.id} />
        </div>
    )
}


