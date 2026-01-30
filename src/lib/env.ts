/**
 * Environment Variable Guards
 * 
 * Fail-closed validation for server-side environment variables.
 * Prevents "Bearer undefined" authentication bypasses and insecure fallbacks.
 */

/**
 * Require a server environment variable to be set and non-empty.
 * 
 * @throws {Error} If the environment variable is missing, empty, or contains a placeholder value
 * @returns The validated environment variable value
 */
export function requireServerEnv(name: string): string {
    const value = process.env[name]

    // Check if variable is missing or empty
    if (!value || value.trim() === '') {
        throw new Error(
            `CONFIGURATION ERROR: Required environment variable "${name}" is not set. ` +
            `Please add it to your .env file. See .env.example for guidance.`
        )
    }

    // Only check for placeholder values in production
    // In development, we allow placeholder values for convenience
    if (process.env.NODE_ENV === 'production') {
        const insecurePlaceholders = [
            'change_me',
            'changeme',
            'placeholder',
            'your_', // Often prefixes like "your_api_key"
            'replace_',
            'todo',
            'fixme',
            'admin' // Specifically for ADMIN_PASSWORD
        ]

        const lowerValue = value.trim().toLowerCase()

        // Exact match check to avoid false positives (e.g. "admin-secure-password" is OK)
        if (insecurePlaceholders.includes(lowerValue)) {
            throw new Error(
                `CONFIGURATION ERROR: Environment variable "${name}" contains placeholder value "${value}". ` +
                `Please set it to a secure value in production.`
            )
        }
    }

    return value
}

/**
 * Get a Bearer token secret for API authentication.
 * 
 * @throws {Error} If the secret is missing, empty, or insecure
 * @returns The Bearer token string in format "Bearer <secret>"
 */
export function getBearerSecret(name: string): string {
    const secret = requireServerEnv(name)
    return `Bearer ${secret}`
}
