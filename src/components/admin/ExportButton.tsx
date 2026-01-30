'use client'

import { Button } from '@/components/ui/button'
import { FileDown, Loader2 } from 'lucide-react'
import { useState } from 'react'

interface ExportButtonProps {
    href: string
    label: string
    variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link"
    className?: string
    icon?: React.ReactNode
}

export function ExportButton({ href, label, variant = "outline", className, icon }: ExportButtonProps) {
    const [isLoading, setIsLoading] = useState(false)

    const handleClick = () => {
        setIsLoading(true)
        // Reset loading state after a reasonable timeout (e.g. 3s)
        // since we can't detect when a download starts/finishes easily via simple link click
        setTimeout(() => setIsLoading(false), 3000)
    }

    return (
        <Button
            asChild
            variant={variant}
            className={className}
            onClick={handleClick}
            disabled={isLoading}
        >
            <a href={href} target="_blank" rel="noopener noreferrer">
                {isLoading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : icon ? (
                    icon
                ) : (
                    <FileDown className="mr-2 h-4 w-4" />
                )}
                {isLoading ? 'Preparing...' : label}
            </a>
        </Button>
    )
}
