export function escapeCsv(value: any): string {
    if (value === null || value === undefined) {
        return ''
    }

    let stringValue = String(value)

    // Formula Injection Prevention
    // If the value starts with =, +, -, or @, prepend a single quote
    // Also check for leading whitespace followed by these characters
    if (/^[\s]*[=+\-@]/.test(stringValue)) {
        stringValue = `'${stringValue}`
    }

    // Standard CSV Escaping
    // If contains quote, comma, or newline, wrap in quotes and escape internal quotes
    if (/[",\n]/.test(stringValue)) {
        return `"${stringValue.replace(/"/g, '""')}"`
    }

    return stringValue
}
