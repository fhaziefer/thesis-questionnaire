# Production Runbook

This document serves as the single source of truth for deploying, managing, and recovering the Thesis Questionnaire system (Survey App).

**System Criticality**: P3 (Research Operations). Data integrity is paramount.

---

## 1. Environment Setup

### Required Environment Variables

These variables must be set in Vercel (Production/Preview) and `.env` (Local).

| Variable | Description | Where Used | Example / Note |
| :--- | :--- | :--- | :--- |
| `DATABASE_URL` | PostgreSQL Connection Pooling URL | Runtime | `postgres://user:pass@host:6543/db?pgbouncer=true` |
| `DIRECT_URL` | Direct PostgreSQL URL (for migrations) | Migrations | `postgres://user:pass@host:5432/db` |
| `ADMIN_EMAIL` | Bootstrap admin email | **Seed only** | `admin@example.com` |
| `ADMIN_PASSWORD` | Bootstrap admin password | **Seed only** | `changeme123` (use strong password) |
| `ADMIN_SESSION_SECRET` | JWT secret for admin sessions | Runtime | Min 32 chars, high entropy |
| `EXPORT_SECRET` | Bearer auth for export endpoints | Runtime | Min 32 chars, high entropy |
| `UPSTASH_REDIS_REST_URL` | Redis URL for rate limiting | Runtime | From Upstash dashboard |
| `UPSTASH_REDIS_REST_TOKEN` | Redis auth token | Runtime | From Upstash dashboard |
| `CRON_SECRET` | (Optional) Vercel Cron protection | Cron jobs | Random string |
| `S3_*` | S3 backup configuration | Backup cron | See `.env.example` |

> [!IMPORTANT]
> **Bootstrap vs Runtime**: `ADMIN_EMAIL` and `ADMIN_PASSWORD` are ONLY used by `prisma db seed` to create the first admin user. At runtime, authentication validates against the `User` table in the database, not these env vars.

### Fresh Install Bootstrap

For a completely new installation (local dev or new environment):

**Prerequisites**: Node.js 18+, PostgreSQL database accessible

**Steps**:
1. Clone repository: `git clone <repo-url> && cd thesis-questionnaire`
2. Install dependencies: `npm install`
3. Copy environment template: `cp .env.example .env`  
4. **Edit `.env`**: Fill in at minimum:
   - `DATABASE_URL` (pooling connection)
   - `DIRECT_URL` (direct connection for migrations)
   - `ADMIN_EMAIL` (email for first admin user)
   - `ADMIN_PASSWORD` (password for first admin user)
   - `ADMIN_SESSION_SECRET` (random 32+ char string)
   - `EXPORT_SECRET` (random 32+ char string)
   - `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (for rate limiting)
5. Run migrations: `npx prisma migrate deploy`
6. Seed database: `npx prisma db seed`  
   - Expected output: "Admin user ready", "Survey synced: 5 sections, 95 items"
7. Start dev server: `npm run dev`
8. Navigate to: `http://localhost:3000/admin/login`
9. Login with `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`
10. **Verify**: You should see dashboard with at least 1 survey (totalItems: 95)

**Failure Mode**: If seed fails with "ADMIN_EMAIL and ADMIN_PASSWORD must be set", verify `.env` exists and contains these variables.

### Database (Supabase)
-   **Region**: ensure close proximity to target audience (e.g., `ap-southeast-1` Singapore for Indonesia).
-   **Backup**: Enable Point-in-Time Recovery (PITR) in Supabase dashboard.

---

## 2. Deployment SOP

The application is deployed on **Vercel**.

### Initial Deployment
1.  **Push Code**: `git push origin main`
2.  **Configure Env**: Set all variables in Vercel Settings.
3.  **Run Migrations**:
    Vercel build command does NOT run migrations automatically to prevent downtime issues. Run manually from local machine pointing to prod DB, or use a post-deploy hook.
    **Recommended**: Run from local CLI against production env.
    ```bash
    # Update .env to use production URLs temporarily OR pass inline
    DATABASE_URL="<prod_pooling>" DIRECT_URL="<prod_direct>" npx prisma migrate deploy
    ```

### Updates (CI/CD)
1.  Merge PR to `main`.
2.  Vercel automatically builds and deploys.
3.  **If schema changed**: Verify migration status.

---

## 3. Operational Tasks

All administrative tasks are performed via CLI scripts. Ensure you have the production DB credentials available.

### A. Token Management

**1. Generate Tokens**
Use for distributing access to schools/participants.
```bash
# Usage: <slug> <count> <label-prefix> [max-uses] [valid-days]
npx tsx scripts/tokens_generate.ts tesis-jdr-ie-teachers-v1 50 SCHOOL-A 1 7
```
**Output**: `token` string and full URL. Save the CSV output!

**2. Check Status**
View progress of a batch.
```bash
npx tsx scripts/tokens_stats.ts tesis-jdr-ie-teachers-v1
```
*Look for "Total Capacity Remaining" to track consumption.*

**3. Revoke Tokens**
If a batch leaks or is invalid.
```bash
# By Label (Bulk)
npx tsx scripts/tokens_revoke.ts --label SCHOOL-A

# By Token List (File)
npx tsx scripts/tokens_revoke.ts leaks.csv
```

### B. Data Export

Data retrieval is secure and API-based. Use `curl` or a secure client.

**1. Raw Response Data**
Includes individual answer values (1-5), timing, and metadata.
```bash
curl -X GET "https://<APP_URL>/api/export?surveySlug=tesis-jdr-ie-teachers-v1&includeDrafts=false" \
     -H "Authorization: Bearer <EXPORT_SECRET>" \
     -o raw_export.csv
```

**2. Computed Scores (Analysis Ready)**
Includes aggregated Means per Construct/Subscale and TWB Total.
```bash
curl -X GET "https://<APP_URL>/api/export-scores?surveySlug=tesis-jdr-ie-teachers-v1&includeDrafts=false" \
     -H "Authorization: Bearer <EXPORT_SECRET>" \
     -o analysis_scores.csv
```

---

## 4. Database Operations

### Schema Updates
**NEVER use `db push` in production.** It can lose data.
Always use:
```bash
npx prisma migrate deploy
```

### Emergency Reset
**WARNING**: Destroys all data. Only do this if the DB is corrupted during initial setup.
```bash
npx prisma migrate reset
```

### Seeding (Reference Data)
To re-populate surveys/items after a reset.
```bash
npx prisma db seed
```

---

## 5. Recovery & Troubleshooting

### Scenario: Bad Deployment
1.  Go to Vercel Dashboard > Deployments.
2.  Find the last "Green" deployment.
3.  Click "Redeploy" or "Rollback".

### Scenario: "Export Secret" Leaked
1.  Generate a new random string (32+ chars).
2.  Update `EXPORT_SECRET` in Vercel Environment Variables.
3.  Redeploy (to propagate env var).
4.  Notify all valid data consumers to update their scripts.

### Scenario: Database Data Loss
1.  Go to Supabase Dashboard > Database > Backups.
2.  Select the latest PITR checkpoint before the incident.
3.  Restore to a **new** project (recommended) or overwrite (extreme caution).
4.  Update Vercel `DATABASE_URL` to point to the restored DB.

---

## 6. Security Checklist
- [ ] `EXPORT_SECRET` is strong and rotated if suspected leak.
- [ ] Database is not publicly accessible (0.0.0.0/0) unless protected by strong password.
- [ ] Production tokens use Base62 (high entropy).
