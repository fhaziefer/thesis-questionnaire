import { AppShell } from '@/components/survey/AppShell'
import React from 'react'

export default function SurveyLayout({ children }: { children: React.ReactNode }) {
    return (
        <AppShell>
            {children}
        </AppShell>
    )
}
