'use client'

import { LikertScale } from './LikertScale'
import { cn } from '@/lib/utils'

interface QuestionItemProps {
    itemId: string
    itemCode: string
    prompt: string
    value?: number
    onChange: (val: number) => void
    isError?: boolean
    className?: string
    options?: { value: number; label: string }[]
}

export function QuestionItem({ itemId, itemCode, prompt, value, onChange, isError, className, options }: QuestionItemProps) {
    const errorId = `${itemId}-error`

    return (
        <fieldset
            className={cn("p-4 md:p-5 rounded-xl border bg-card text-card-foreground shadow-sm animate-in fade-in slide-in-from-bottom-2 duration-300 motion-reduce:animate-none",
                isError && "border-destructive/50 bg-destructive/5",
                className
            )}
            aria-describedby={isError ? errorId : undefined}
        >
            <legend className="sr-only">
                {itemCode} {prompt}
            </legend>

            <div className="flex items-start gap-3 md:gap-4 mb-3 md:mb-4 max-w-prose" aria-hidden="true">
                <span className="text-xs md:text-sm font-mono text-muted-foreground mt-1 shrink-0 select-none">
                    {itemCode}
                </span>
                <h3 className="text-base md:text-lg font-medium leading-normal">
                    {prompt}
                </h3>
            </div>

            <LikertScale
                value={value}
                onChange={onChange}
                options={options}
                itemId={itemCode} // Use itemCode for reliable, readable unique IDs
                aria-describedby={isError ? errorId : undefined}
            />

            {isError && (
                <p
                    id={errorId}
                    className="text-sm text-destructive mt-3 font-medium animate-pulse"
                >
                    Please select an option.
                </p>
            )}
        </fieldset>
    )
}
