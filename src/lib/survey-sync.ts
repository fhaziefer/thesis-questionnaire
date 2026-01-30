import { PrismaClient } from '@prisma/client'
import { InstrumentConfig } from './instrument_config'
import { computeInstrumentHash } from './hash'

export interface SyncResult {
    sections: number
    items: number
}

export interface SyncOptions {
    prisma: PrismaClient
    surveyId: string  // Survey.id is String in Prisma schema
    instrumentConfig: InstrumentConfig
}

/**
 * Syncs survey sections and items from instrument configuration.
 * This is the single source of truth for populating survey structure.
 * 
 * Idempotent: Can be run multiple times without creating duplicates.
 * Fail-closed: If survey has responses and config hash differs, throws error.
 * 
 * Used by:
 * - prisma/seed.ts for initial survey creation
 * - admin createSurveyFromTemplate for new survey instances
 */
export async function syncSurveyFromInstrumentConfig({
    prisma,
    surveyId,
    instrumentConfig
}: SyncOptions): Promise<SyncResult> {
    // 1. Compute current config hash
    const currentHash = computeInstrumentHash(instrumentConfig)

    // 2. Load survey with response count
    const survey = await prisma.survey.findUnique({
        where: { id: surveyId },
        include: {
            _count: {
                select: { responses: true }
            }
        }
    })

    if (!survey) {
        throw new Error(`Survey with id ${surveyId} not found`)
    }

    // 3. Guard: Prevent sync if survey has responses and hash differs
    if (survey._count.responses > 0 && survey.configHash && survey.configHash !== currentHash) {
        throw new Error(
            `Cannot sync survey "${survey.slug}": Config hash mismatch and ${survey._count.responses} responses exist. ` +
            `Old hash: ${survey.configHash}, New hash: ${currentHash}. ` +
            `This would affect data consistency. Please create a new survey version instead.`
        )
    }

    // 4. Upsert sections and items
    let sectionCount = 0
    let itemCount = 0
    let sectionOrder = 1

    for (const construct of instrumentConfig.constructs) {
        // Upsert section (idempotent by surveyId + sectionId unique constraint)
        const section = await prisma.surveySection.upsert({
            where: {
                surveyId_sectionId: {
                    surveyId: survey.id,
                    sectionId: construct.id,
                },
            },
            update: {
                title: construct.label,
                order: sectionOrder,
            },
            create: {
                surveyId: survey.id,
                sectionId: construct.id,
                title: construct.label,
                order: sectionOrder,
            },
        })
        sectionCount++

        // Find items for this construct
        const constructItems = instrumentConfig.items.filter(i => i.constructId === construct.id)

        // Upsert items (idempotent by surveyId + itemCode unique constraint)
        for (const item of constructItems) {
            const isReverse = instrumentConfig.scoring.reverseItemsIfTwbHigherIsBetter.includes(item.code as any)

            await prisma.surveyItem.upsert({
                where: {
                    surveyId_itemCode: {
                        surveyId: survey.id,
                        itemCode: item.code
                    }
                },
                update: {
                    sectionId: section.sectionId,
                    globalOrder: item.no,
                    prompt: item.prompt,
                    reverseKey: isReverse,
                    scaleId: item.scaleId,
                    constructId: item.constructId,
                    subscaleId: item.subscaleId
                },
                create: {
                    surveyId: survey.id,
                    sectionId: section.sectionId,
                    itemCode: item.code,
                    globalOrder: item.no,
                    prompt: item.prompt,
                    reverseKey: isReverse,
                    scaleId: item.scaleId,
                    constructId: item.constructId,
                    subscaleId: item.subscaleId
                }
            })
            itemCount++
        }

        sectionOrder++
    }

    // 5. Update survey metadata
    await prisma.survey.update({
        where: { id: survey.id },
        data: {
            totalItems: instrumentConfig.items.length,
            configHash: currentHash
        }
    })

    return {
        sections: sectionCount,
        items: itemCount
    }
}
