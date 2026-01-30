// DEPRECATED: /s/[slug] is NOT an entry point.
// Canonical entry: Home (/) → user inputs token manually.
// This route exists only to redirect legacy links.

import { redirect } from 'next/navigation'

export default function SurveySlugPage() {
    redirect('/')
}
