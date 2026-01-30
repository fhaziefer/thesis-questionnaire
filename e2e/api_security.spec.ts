
import { test, expect } from '@playwright/test';

test.describe('API Export Security', () => {

    test('should reject requests without authorization header', async ({ request }) => {
        const response = await request.get('/api/export');
        expect(response.status()).toBe(401);
    });

    test('should reject requests with invalid authorization header', async ({ request }) => {
        const response = await request.get('/api/export', {
            headers: {
                'Authorization': 'Bearer INVALID_SECRET'
            }
        });
        expect(response.status()).toBe(401);
    });

    test('should reject requests missing surveySlug', async ({ request }) => {
        // We assume we have the valid secret in env, but Playwright doesn't automatically load .env
        // We usually rely on process.env provided by the test runner (which loads .env)
        // If EXPORT_SECRET is not available, we might skip or fail.
        // Let's print to debug if it fails.
        const secret = process.env.EXPORT_SECRET || 'change_me_to_a_secure_random_string';
        if (!secret) {
            console.warn('Skipping test: EXPORT_SECRET not set in environment');
            return;
        }

        const response = await request.get('/api/export', {
            headers: {
                'Authorization': `Bearer ${secret}`
            }
        });
        expect(response.status()).toBe(400);
        expect(await response.text()).toContain('Missing required query parameter');
    });

    test('should return 200 and valid CSV for authorized request', async ({ request }) => {
        const secret = process.env.EXPORT_SECRET || 'change_me_to_a_secure_random_string';
        if (!secret) return;

        const slug = 'tesis-jdr-ie-teachers-v1'; // Standard e2e slug

        const response = await request.get(`/api/export?surveySlug=${slug}`, {
            headers: {
                'Authorization': `Bearer ${secret}`
            }
        });

        expect(response.status()).toBe(200);
        const headers = response.headers();
        expect(headers['content-type']).toContain('text/csv');
        expect(headers['cache-control']).toBe('no-store, must-revalidate');

        const body = await response.text();
        // Check for CSV header row
        expect(body).toContain('responseId,status,tokenLabel');
    });

    test('should return 200 and valid Scores CSV for authorized request', async ({ request }) => {
        const secret = process.env.EXPORT_SECRET || 'change_me_to_a_secure_random_string';
        if (!secret) return;

        const slug = 'tesis-jdr-ie-teachers-v1';

        const response = await request.get(`/api/export-scores?surveySlug=${slug}`, {
            headers: {
                'Authorization': `Bearer ${secret}`
            }
        });

        expect(response.status()).toBe(200);
        const body = await response.text();
        // Check for CSV header row logic
        expect(body).toContain('TWB_total');
    });

});
