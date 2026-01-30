import { createHash } from 'crypto'
import { InstrumentConfig } from './instrument_config'

/**
 * Computes a stable hash of the instrument configuration.
 * Only factors in properties that affect data integrity (items, scales, constructs).
 */
export function computeInstrumentHash(config: InstrumentConfig): string {
    const criticalData = {
        version: config.version,
        language: config.language,
        scales: config.scales,
        constructs: config.constructs,
        items: config.items.map(i => ({
            code: i.code,
            constructId: i.constructId,
            subscaleId: i.subscaleId,
            scaleId: i.scaleId,
            // Prompt changes *should* trigger a hash change as they affect validity
            prompt: i.prompt,
            no: i.no
        })),
        scoring: config.scoring
    }

    // JSON.stringify order is not guaranteed for object keys, but usually stable in V8. 
    // For extreme robustness, we could sort keys, but standard JSON is usually fine for this single-app use case.
    const json = JSON.stringify(criticalData)

    // Use SHA-256 and take first 16 chars for a reasonably short but collision-resistant ID
    return createHash('sha256').update(json).digest('hex').substring(0, 16)
}
