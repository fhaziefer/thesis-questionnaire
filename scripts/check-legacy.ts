
import fs from 'fs';
import path from 'path';

// Config
const SRC_DIR = path.join(process.cwd(), 'src');
const SURVEY_COMPONENTS_DIR = path.join(SRC_DIR, 'components/survey');

let hasError = false;

function fail(msg: string) {
    console.error(msg);
    hasError = true;
}

function scanDir(dir: string, callback: (file: string, content: string) => void) {
    if (!fs.existsSync(dir)) return;
    const items = fs.readdirSync(dir);
    for (const item of items) {
        const fullPath = path.join(dir, item);
        const stat = fs.statSync(fullPath);
        if (stat.isDirectory()) {
            scanDir(fullPath, callback);
        } else if (stat.isFile() && /\.(tsx|ts|js|jsx)$/.test(item)) {
            const content = fs.readFileSync(fullPath, 'utf-8');
            callback(fullPath, content);
        }
    }
}

console.log('🔍 Checking for legacy routing patterns...');

// 1. Check strict ?r= usage in entire src
scanDir(SRC_DIR, (file, content) => {
    // Check for ?r=
    if (content.includes('?r=')) {
        fail(`[FAIL] Found '?r=' in ${path.relative(process.cwd(), file)}`);
    }

    // Check for searchParams.get('r') or "r"
    if (/searchParams\.get\(['"]r['"]\)/.test(content)) {
        fail(`[FAIL] Found 'searchParams.get("r")' in ${path.relative(process.cwd(), file)}`);
    }
});

// 2. Check for responseId in Survey UI Layer
scanDir(SURVEY_COMPONENTS_DIR, (file, content) => {
    // We strictly forbid 'responseId' in these client components to ensure they depend on session context (or passed data that isn't raw ID)
    // This catches "interface Props { responseId: string }" and passing it around.
    // NOTE: This includes comments! Cleanup your comments.
    if (content.includes('responseId')) {
        fail(`[FAIL] Found 'responseId' in UI layer ${path.relative(process.cwd(), file)}. UI should be session-context aware.`);
    }
});

if (hasError) {
    console.error('\n❌ Regression Detected: Legacy patterns found.');
    process.exit(1);
} else {
    console.log('\n✅ No legacy patterns found.');
}
