'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import * as RadioGroupPrimitive from '@radix-ui/react-radio-group'
import { RadioGroup } from '@/components/ui/radio-group'

interface Option {
    value: number
    label: string
}

interface LikertScaleProps {
    value?: number
    onChange: (value: number) => void
    disabled?: boolean
    className?: string
    options?: readonly Option[] // Pass dynamic options
    itemId: string // Unique ID for scoping
    "aria-describedby"?: string
}

export function LikertScale({ value, onChange, disabled, className, options, itemId, "aria-describedby": ariaDescribedBy }: LikertScaleProps) {
    if (process.env.NODE_ENV === 'development') {
        // console.log(`[LikertScale] Rendering group for: ${itemId}`)
    }
    // Default fallback if no options provided (should generally be provided)
    const displayOptions = options || [
        { value: 1, label: 'Sangat Tidak Setuju' },
        { value: 2, label: 'Tidak Setuju' },
        { value: 3, label: 'Netral' },
        { value: 4, label: 'Setuju' },
        { value: 5, label: 'Sangat Setuju' },
    ]

    return (
        <div className={cn('w-full', className)}>
            <RadioGroup
                value={value?.toString()}
                name={itemId}
                onValueChange={(val) => onChange(parseInt(val, 10))}
                disabled={disabled}
                className="flex flex-col md:flex-row justify-between gap-3 md:gap-3"
                aria-describedby={ariaDescribedBy}
            >
                {displayOptions.map((option) => {
                    const uniqueId = `${itemId}-opt-${option.value}`
                    return (
                        <RadioGroupPrimitive.Item
                            key={option.value}
                            value={option.value.toString()}
                            id={uniqueId}
                            aria-label={option.value.toString()}
                            className={cn(
                                "relative flex items-center justify-start md:justify-center p-3 md:p-3 rounded-lg border transition-all cursor-pointer min-h-[48px] md:min-h-0 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2", // min-h-[48px] for touch targets
                                "flex-1", // Distribute width evenly
                                "data-[state=checked]:border-primary data-[state=checked]:bg-primary/5 data-[state=checked]:ring-1 data-[state=checked]:ring-primary data-[state=checked]:shadow-sm",
                                "data-[state=unchecked]:border-input data-[state=unchecked]:hover:bg-muted/50 data-[state=unchecked]:hover:border-primary/50",
                                disabled && "cursor-not-allowed opacity-50"
                            )}
                        >
                            <div className="flex items-center gap-3 md:flex-col md:gap-3 pointer-events-none w-full md:w-auto">
                                <div
                                    className={cn(
                                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm font-medium transition-colors",
                                        value === option.value
                                            ? "border-primary bg-primary text-primary-foreground"
                                            : "border-muted-foreground/30 text-muted-foreground bg-background"
                                    )}
                                >
                                    {option.value}
                                </div>
                                <span className={cn(
                                    "font-normal text-sm md:text-xs text-muted-foreground md:text-center transition-colors line-clamp-2 md:w-full",
                                    value === option.value && "text-foreground font-medium"
                                )}>
                                    {option.label}
                                </span>
                            </div>
                        </RadioGroupPrimitive.Item>
                    )
                })}
            </RadioGroup>
        </div>
    )
}
