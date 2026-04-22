# Build Task: jwt-security-scanner

Build a complete, production-ready Next.js 15 App Router application.

PROJECT: jwt-security-scanner
HEADLINE: Automated JWT vulnerability scanner for web apps
WHAT: Automated scanner that crawls your web app to find JWT implementation vulnerabilities like weak secrets, algorithm confusion, and improper validation. Runs continuous security checks and integrates with CI/CD pipelines.
WHY: JWT vulnerabilities are among the most common auth flaws but require deep security knowledge to catch. Manual audits are expensive and one-time, while automated tools miss context-specific JWT issues that lead to account takeovers.
WHO PAYS: Engineering leads and security engineers at Series A-C startups with customer-facing apps. Teams that ship fast but lack dedicated security staff, especially those handling sensitive user data or recently failed security audits.
NICHE: security-tools
PRICE: $$14/mo

ARCHITECTURE SPEC:
Next.js SaaS with a Node.js scanning engine that crawls web apps to detect JWT vulnerabilities. Features a dashboard for scan results, CI/CD integration via webhooks/APIs, and automated scheduling with real-time notifications.

PLANNED FILES:
- app/page.tsx
- app/dashboard/page.tsx
- app/dashboard/scans/page.tsx
- app/dashboard/scans/[id]/page.tsx
- app/api/scans/route.ts
- app/api/scans/[id]/route.ts
- app/api/webhooks/lemonsqueezy/route.ts
- app/api/integrations/github/route.ts
- lib/scanner/jwt-analyzer.ts
- lib/scanner/crawler.ts
- lib/scanner/vulnerability-detector.ts
- lib/auth.ts
- lib/database.ts
- lib/lemonsqueezy.ts
- components/scan-results.tsx
- components/vulnerability-card.tsx
- components/pricing-table.tsx

DEPENDENCIES: next, tailwindcss, prisma, @prisma/client, next-auth, @lemonsqueezy/lemonsqueezy.js, puppeteer, jsonwebtoken, crypto, axios, zod, recharts, lucide-react, @radix-ui/react-dialog, @radix-ui/react-select

REQUIREMENTS:
- Next.js 15 with App Router (app/ directory)
- TypeScript
- Tailwind CSS v4
- shadcn/ui components (npx shadcn@latest init, then add needed components)
- Dark theme ONLY — background #0d1117, no light mode
- Stripe Payment Link for payments (hosted checkout — use the URL directly as the Buy button href)
- Landing page that converts: hero, problem, solution, pricing, FAQ
- The actual tool/feature behind a paywall (cookie-based access after purchase)
- Mobile responsive
- SEO meta tags, Open Graph tags
- /api/health endpoint that returns {"status":"ok"}
- NO HEAVY ORMs: Do NOT use Prisma, Drizzle, TypeORM, Sequelize, or Mongoose. If the tool needs persistence, use direct SQL via `pg` (Postgres) or `better-sqlite3` (local), or just filesystem JSON. Reason: these ORMs require schema files and codegen steps that fail on Vercel when misconfigured.
- INTERNAL FILE DISCIPLINE: Every internal import (paths starting with `@/`, `./`, or `../`) MUST refer to a file you actually create in this build. If you write `import { Card } from "@/components/ui/card"`, then `components/ui/card.tsx` MUST exist with a real `export const Card` (or `export default Card`). Before finishing, scan all internal imports and verify every target file exists. Do NOT use shadcn/ui patterns unless you create every component from scratch — easier path: write all UI inline in the page that uses it.
- DEPENDENCY DISCIPLINE: Every package imported in any .ts, .tsx, .js, or .jsx file MUST be
  listed in package.json dependencies (or devDependencies for build-only). Before finishing,
  scan all source files for `import` statements and verify every external package (anything
  not starting with `.` or `@/`) appears in package.json. Common shadcn/ui peers that MUST
  be added if used:
  - lucide-react, clsx, tailwind-merge, class-variance-authority
  - react-hook-form, zod, @hookform/resolvers
  - @radix-ui/* (for any shadcn component)
- After running `npm run build`, if you see "Module not found: Can't resolve 'X'", add 'X'
  to package.json dependencies and re-run npm install + npm run build until it passes.

ENVIRONMENT VARIABLES (create .env.example):
- NEXT_PUBLIC_STRIPE_PAYMENT_LINK  (full URL, e.g. https://buy.stripe.com/test_XXX)
- NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY  (pk_test_... or pk_live_...)
- STRIPE_WEBHOOK_SECRET  (set when webhook is wired)

BUY BUTTON RULE: the Buy button's href MUST be `process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK`
used as-is — do NOT construct URLs from a product ID, do NOT prepend any base URL,
do NOT wrap it in an embed iframe. The link opens Stripe's hosted checkout directly.

After creating all files:
1. Run: npm install
2. Run: npm run build
3. Fix any build errors
4. Verify the build succeeds with exit code 0

Do NOT use placeholder text. Write real, helpful content for the landing page
and the tool itself. The tool should actually work and provide value.
