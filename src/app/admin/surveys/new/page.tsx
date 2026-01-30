'use client'

import { createSurveyFromTemplate } from '@/app/actions/admin'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { INSTRUMENT_CONFIG } from '@/lib/instrument_config'

export default function CreateSurveyPage() {
    const [isLoading, setIsLoading] = useState(false)

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setIsLoading(true)
        const formData = new FormData(event.currentTarget)

        try {
            const res = await createSurveyFromTemplate(null, formData)
            if (res && res.error) {
                toast.error(res.error)
                setIsLoading(false)
            }
            // If successful, the action redirects, so no need to handle success state explicitly here
            // unless redirect fails.
        } catch (e) {
            toast.error('Something went wrong')
            setIsLoading(false)
        }
    }

    return (
        <div className="max-w-2xl mx-auto space-y-8">
            <div className="flex items-center space-x-2">
                <Button variant="ghost" size="icon" asChild>
                    <Link href="/admin">
                        <ArrowLeft className="h-4 w-4" />
                    </Link>
                </Button>
                <h1 className="text-2xl font-bold">Create New Survey</h1>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Survey Setup</CardTitle>
                    <CardDescription>
                        Create a new survey instance based on the standard template ({INSTRUMENT_CONFIG.items.length} items).
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="title">Survey Title</Label>
                            <Input
                                id="title"
                                name="title"
                                defaultValue={INSTRUMENT_CONFIG.title}
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="slug">URL Slug (Optional)</Label>
                            <Input
                                id="slug"
                                name="slug"
                                placeholder="e.g. spring-2024-survey"
                            />
                            <p className="text-xs text-muted-foreground">
                                Leave blank to auto-generate. Used in public links: /s/[slug]
                            </p>
                        </div>

                        <div className="pt-4 flex justify-end">
                            <Button type="submit" disabled={isLoading}>
                                {isLoading ? 'Creating...' : 'Create Survey'}
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    )
}
