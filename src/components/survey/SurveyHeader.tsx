'use client'

import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"

interface SurveyHeaderProps {
    title: string
    sectionTitle?: string
    progress: number // 0-100
    sectionIndex: number
    totalSections: number
}

export function SurveyHeader({ title, sectionTitle, progress, sectionIndex, totalSections }: SurveyHeaderProps) {
    return (
        <div className="sticky top-0 z-50 bg-background/95 supports-[backdrop-filter]:bg-background/60 supports-[backdrop-filter]:backdrop-blur-md motion-reduce:backdrop-filter-none motion-reduce:bg-background border-b -mx-4 px-4 py-3 mb-6">
            <div className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-4">
                    <h1 className="font-semibold text-lg tracking-tight line-clamp-2 flex-1 min-w-0">
                        {title}
                    </h1>
                    <Badge variant="outline" className="shrink-0 mt-0.5">
                        {sectionIndex} / {totalSections}
                    </Badge>
                </div>

                {sectionTitle && (
                    <div className="text-sm text-muted-foreground font-medium">
                        {sectionTitle}
                    </div>
                )}

                <Progress value={progress} className="h-1.5" />
            </div>
        </div>
    )
}
