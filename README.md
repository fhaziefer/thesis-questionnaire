# 🎯 Thesis Questionnaire Platform

> A production-grade, multi-survey research platform built with Next.js, designed for secure, scalable, and efficient data collection for academic research.

[![Next.js](https://img.shields.io/badge/Next.js-16.1-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-6.0-2D3748?style=for-the-badge&logo=prisma)](https://www.prisma.io/)
[![Playwright](https://img.shields.io/badge/Playwright-1.57-green?style=for-the-badge&logo=playwright)](https://playwright.dev/)

---

## ✨ Features

### 🔐 **Secure & Scalable**
- **Token-Based Access Control** - Invite-only system with configurable expiration and usage limits
- **Session Ownership Enforcement** - Prevents unauthorized data manipulation
- **Rate Limiting** - Built-in protection with Upstash Redis
- **Data Quality Monitoring** - Automated flagging of suspicious responses
- **Automated Backups** - Daily backups to AWS S3 with disaster recovery

### 👥 **Multi-Survey Architecture**
- **Survey Isolation** - Complete data separation between different surveys
- **Per-Survey Admin Dashboard** - Dedicated control panel for each survey
- **Cross-Survey Protection** - E2E tests ensure no data leakage between surveys
- **Dynamic Token Routing** - Tokens automatically route to correct survey

### 📊 **Admin Dashboard**
- **Real-Time Statistics** - Live response tracking and completion rates
- **Token Management** - Generate, revoke, and monitor access tokens
- **Invite Link System** - Shareable links with quotas and expiration
- **Data Export** - CSV export of raw responses and calculated scores
- **Quality Reports** - Flagged responses and duplicate detection

### 🎨 **Respondent Experience**
- **Progressive Survey Flow** - Section-by-section navigation with progress tracking
- **Auto-Save** - Debounced save with flush-on-navigate for zero data loss
- **Review Panel** - Comprehensive answer review before submission
- **Resume Capability** - Pause and resume surveys anytime
- **Responsive Design** - Optimized for mobile, tablet, and desktop
- **Accessibility** - Keyboard navigation and screen reader support

### 🧪 **Quality Assurance**
- **31+ E2E Tests** - Comprehensive Playwright test suite
- **CI/CD Pipeline** - GitHub Actions for automated testing
- **Type Safety** - Full TypeScript coverage
- **Data Validation** - Server-side validation for all mutations
- **Audit Logging** - Complete action tracking for compliance

---

## 🚀 Tech Stack

| Category | Technologies |
|----------|-------------|
| **Frontend** | Next.js 16, React 19, TailwindCSS 4, shadcn/ui |
| **Backend** | Next.js API Routes, Server Actions |
| **Database** | PostgreSQL + Prisma ORM |
| **Authentication** | JWT (Jose), bcryptjs |
| **Storage** | AWS S3 (backups) |
| **Rate Limiting** | Upstash Redis |
| **Testing** | Playwright, TypeScript |
| **CI/CD** | GitHub Actions |
| **Deployment** | Vercel (recommended) |

---

## 📦 Installation

### Prerequisites
- Node.js 20+ 
- PostgreSQL database
- Redis instance (Upstash recommended)
- AWS S3 bucket (for backups)

### Quick Start

1. **Clone the repository**
   ```bash
   git clone https://github.com/fhaziefer/thesis-questionnaire.git
   cd thesis-questionnaire
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Configure the following in `.env`:
   ```env
   DATABASE_URL="postgresql://..."
   UPSTASH_REDIS_REST_URL="https://..."
   UPSTASH_REDIS_REST_TOKEN="..."
   JWT_SECRET="your-secret-key"
   ADMIN_PASSWORD_HASH="..."
   AWS_REGION="..."
   AWS_ACCESS_KEY_ID="..."
   AWS_SECRET_ACCESS_KEY="..."
   S3_BUCKET_NAME="..."
   ```

4. **Initialize the database**
   ```bash
   npx prisma migrate deploy
   npx prisma db seed
   ```

5. **Run development server**
   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) 🎉

---

## 🎮 Usage

### For Researchers (Admins)

1. **Login to Admin Panel**
   ```
   /admin/login
   ```

2. **Create a New Survey**
   - Navigate to `/admin`
   - Click "Create New Survey"
   - Configure survey settings

3. **Generate Access Tokens**
   - Go to survey dashboard
   - Generate individual tokens or invite links
   - Set expiration and usage limits

4. **Monitor Responses**
   - View real-time statistics
   - Track completion rates
   - Flag suspicious responses

5. **Export Data**
   - Download raw responses (CSV)
   - Download calculated scores (CSV)
   - Automated daily backups to S3

### For Respondents

1. **Access Survey**
   - Use provided token or invite link
   - System automatically routes to correct survey

2. **Complete Consent**
   - Read and accept consent form
   - Start survey session

3. **Fill Survey**
   - Navigate section by section
   - Answers auto-save
   - View progress indicator

4. **Review & Submit**
   - Review all answers
   - Edit if needed
   - Submit when complete

---

## 🧪 Testing

### Run E2E Tests
```bash
npm run test:e2e
```

### Run Specific Test Suite
```bash
npx playwright test e2e/admin_ownership_isolation.spec.ts
```

### Run Tests in UI Mode
```bash
npx playwright test --ui
```

### Test Categories
- ✅ Authentication & Authorization
- ✅ Survey Flow & Navigation
- ✅ Multi-Survey Isolation
- ✅ Token & Invite Management
- ✅ Admin Operations
- ✅ Data Quality & Security
- ✅ Accessibility (Keyboard)

---

## 📁 Project Structure

```
thesis-questionnaire/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── admin/             # Admin dashboard routes
│   │   ├── s/[slug]/          # Survey routes
│   │   ├── i/[code]/          # Invite link handler
│   │   ├── api/               # API endpoints
│   │   └── actions/           # Server actions
│   ├── components/            # React components
│   │   ├── admin/            # Admin UI components
│   │   ├── survey/           # Survey UI components
│   │   └── ui/               # shadcn/ui components
│   ├── lib/                   # Utilities & services
│   └── hooks/                 # React hooks
├── prisma/
│   ├── schema.prisma         # Database schema
│   ├── migrations/           # Migration history
│   └── seed.ts               # Database seeder
├── e2e/                       # Playwright E2E tests
├── scripts/                   # Utility scripts
├── docs/                      # Documentation
└── .github/workflows/         # CI/CD pipelines
```

---

## 🔒 Security Features

- ✅ **HttpOnly Cookies** - No tokens in URLs
- ✅ **CSRF Protection** - Server action validation
- ✅ **Rate Limiting** - IP-based throttling
- ✅ **SQL Injection Prevention** - Prisma ORM parameterization
- ✅ **XSS Protection** - React auto-escaping
- ✅ **CSV Injection Prevention** - Export sanitization
- ✅ **Session Ownership** - Response-level authorization
- ✅ **Audit Logging** - Complete action tracking

---

## 🛠️ Development Scripts

```bash
# Development
npm run dev              # Start dev server
npm run build            # Production build
npm run start            # Start production server

# Database
npx prisma studio        # Open Prisma Studio
npx prisma migrate dev   # Create new migration
npx prisma db seed       # Seed database

# Testing
npm run test:e2e         # Run E2E tests
npm run lint             # Run ESLint

# Utilities
npm run dump             # Database backup
npm run check:legacy     # Check for legacy code
```

---

## 📊 Database Schema

### Core Models
- **Survey** - Survey configuration and metadata
- **Section** - Survey sections and ordering
- **Item** - Individual questions
- **Response** - Participant responses
- **Answer** - Individual answer values
- **SurveySession** - Session management
- **SurveyToken** - Access token management
- **SurveyInvite** - Invite link system
- **User** - Admin user accounts
- **AuditLog** - Action tracking

---

## 🌐 Deployment

### Deploy to Vercel (Recommended)

1. **Push to GitHub**
   ```bash
   git push origin main
   ```

2. **Import to Vercel**
   - Go to [Vercel](https://vercel.com)
   - Import your repository
   - Configure environment variables

3. **Set up Database**
   - Use [Vercel Postgres](https://vercel.com/storage/postgres) or external PostgreSQL
   - Run migrations via Vercel CLI:
     ```bash
     vercel env pull .env.local
     npx prisma migrate deploy
     ```

4. **Configure Cron Jobs** (Optional)
   - Daily backups: `/api/cron/backup`
   - Session cleanup: `/api/cron/cleanup`

---

## 📖 Documentation

- **[Runbook](docs/runbook.md)** - Operations guide
- **[API Documentation](docs/api.md)** - API reference (coming soon)
- **[Admin Guide](docs/admin-guide.md)** - Admin user manual (coming soon)

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines
- Write TypeScript with strict mode
- Add E2E tests for new features
- Follow existing code style
- Update documentation

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 👨‍💻 Author

**Faishal Haziefer**

- GitHub: [@fhaziefer](https://github.com/fhaziefer)
- Repository: [thesis-questionnaire](https://github.com/fhaziefer/thesis-questionnaire)

---

## 🙏 Acknowledgments

- Built with [Next.js](https://nextjs.org/) by Vercel
- UI components from [shadcn/ui](https://ui.shadcn.com/)
- Testing with [Playwright](https://playwright.dev/)
- Database ORM by [Prisma](https://www.prisma.io/)

---

<div align="center">

**⭐ Star this repo if you find it useful!**

Made with ❤️ for academic research

[Report Bug](https://github.com/fhaziefer/thesis-questionnaire/issues) · [Request Feature](https://github.com/fhaziefer/thesis-questionnaire/issues)

</div>
