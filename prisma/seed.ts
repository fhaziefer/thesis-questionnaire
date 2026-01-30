import { PrismaClient } from '@prisma/client'
import { INSTRUMENT_CONFIG, CURRENT_INSTRUMENT_HASH } from '../src/lib/instrument_config'
import { hashPassword } from '../src/lib/password'

const prisma = new PrismaClient()

async function main() {
  // ========================================
  // 1. Create or Update Default Admin User
  // ========================================
  const adminEmail = process.env.ADMIN_EMAIL
  const adminPassword = process.env.ADMIN_PASSWORD

  if (!adminEmail || !adminPassword) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env for seeding')
  }

  console.log(`Seeding admin user: ${adminEmail}...`)

  // Upsert admin user (idempotent: won't duplicate on repeated runs)
  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      // On subsequent runs, we don't update password to avoid changing it
      // If you want to force password update, set it here
    },
    create: {
      email: adminEmail,
      passwordHash: await hashPassword(adminPassword),
      role: 'ADMIN',
    },
  })

  console.log(`✓ Admin user ready: ${adminUser.email} (${adminUser.role})`)

  // ========================================
  // 2. Create or Update Survey from Config
  // ========================================

  const config = INSTRUMENT_CONFIG
  console.log(`Seeding survey: ${config.title} (${config.id})...`)
  console.log(`Instrument Hash: ${CURRENT_INSTRUMENT_HASH}`)

  // 3a. Check for existing responses to warn about hash drift
  const currentSurvey = await prisma.survey.findUnique({
    where: { slug: config.id },
    include: { _count: { select: { responses: true } } }
  })

  if (currentSurvey && currentSurvey.configHash && currentSurvey.configHash !== CURRENT_INSTRUMENT_HASH) {
    if (currentSurvey._count.responses > 0) {
      console.warn(`\n⚠️  WARNING: Instrument config has changed but responses exist!`)
      console.warn(`   Old Hash: ${currentSurvey.configHash}`)
      console.warn(`   New Hash: ${CURRENT_INSTRUMENT_HASH}`)
      console.warn(`   Responses: ${currentSurvey._count.responses}`)
      console.warn(`   This may affect data consistency. If intended, please bump the version in instrument_config.ts manually.\n`)
      // For SURV-P4-006 compliance, we could throw error here, but for dev seed we allow it with warning.
    }
  }

  // 2b. Create or Update Survey (with ownership)
  const survey = await prisma.survey.upsert({
    where: { slug: config.id },
    update: {
      title: config.title,
      language: config.language,
      totalItems: config.items.length,
      configHash: CURRENT_INSTRUMENT_HASH, // Always sync the latest hash
      ownerId: adminUser.id, // Ensure ownership is set
    },
    create: {
      slug: config.id,
      title: config.title,
      language: config.language,
      totalItems: config.items.length,
      configHash: CURRENT_INSTRUMENT_HASH,
      ownerId: adminUser.id, // Assign ownership to admin
    },
  })

  console.log(`✓ Survey: ${survey.title} (owned by ${adminUser.email})`)

  // ========================================
  // 3. Sync Sections and Items from Config
  // ========================================
  const { syncSurveyFromInstrumentConfig } = await import('../src/lib/survey-sync')

  const syncResult = await syncSurveyFromInstrumentConfig({
    prisma,
    surveyId: survey.id,
    instrumentConfig: config
  })

  console.log(`✓ Survey synced: ${syncResult.sections} sections, ${syncResult.items} items`)

  // ========================================
  // 4. Create Default Test Token
  // ========================================
  const token = 'TEST-TOKEN-123'
  await prisma.surveyToken.upsert({
    where: { token },
    update: {
      surveyId: survey.id, // ensure it points to the new survey if it existed
    },
    create: {
      token,
      surveyId: survey.id,
      label: 'Developer Test Token',
      maxUses: 100
    }
  })
  console.log(`Test token created: ${token} for survey ${survey.slug}`)
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
