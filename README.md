# Junior Software Developer Portfolio — Code Showcase

[![Portfolio CI](https://github.com/noonprofitalt/junior-dev-portfolio/actions/workflows/ci.yml/badge.svg)](https://github.com/noonprofitalt/junior-dev-portfolio/actions/workflows/ci.yml)
[![MCP Server CI](https://github.com/noonprofitalt/globalworkforce-erp-mcp/actions/workflows/test.yml/badge.svg)](https://github.com/noonprofitalt/globalworkforce-erp-mcp/actions/workflows/test.yml)

Welcome! This repository is a **single, curated showcase** containing **sanitized copies** of my full-stack software engineering projects. My original private repositories remain untouched and hold the full commit histories (`suhara-lingua`: 49+ commits, `MYAgancyDev-ERP`: 92+ commits).

> **Note for Reviewers:** All `.env` files, API keys, service accounts, `node_modules`, build artifacts, and one-off internal scripts have been removed or redacted. Core application code, SQL schemas, API routes, middleware, and automated tests are intact and directly readable here.

---

## Try Live Interactive Demos (No Login Required)

Every demo below runs on an **isolated Cloudflare Pages deployment** with **100% synthetic sample data** and **zero connection to production databases** (original live systems remain auth-protected):

| App | Live Interactive Demo | What You Can Test |
| :--- | :--- | :--- |
| **Suhara Lingua** *(Assessment & Verification)* | **[demo-suhara-lingua.pages.dev](https://demo-suhara-lingua.pages.dev)** | Admin Dashboard, [35-Q Sample Test](https://demo-suhara-lingua.pages.dev/t/demo-dulsco-qb1), and [CEFR Certificate](https://demo-suhara-lingua.pages.dev/verify/demo-completed-1) — real scoring engine |
| **MYAgancyDev ERP** *(Full-Stack ERP)* | **[demo-myagancyerp.pages.dev](https://demo-myagancyerp.pages.dev)** | Auto-login `Demo Admin`: Dashboard KPIs (`$4,050` pipeline, 30 candidates), Kanban, Jobs, Partners, Finance |
| **Suhara Candidate Portal & CRM** | **[demo-suhara-portal.pages.dev](https://demo-suhara-portal.pages.dev)** | Bilingual Application Form ⇄ **Admin CRM** switcher (`localStorage` mock — submit a form and see it live in CRM) |
| **Suhara Agency Website** | **[demo-suhara-website.pages.dev](https://demo-suhara-website.pages.dev)** | Marketing site with Destinations, Services, Contact & simulated backend |

---

## Projects at a Glance

| Folder | Project | Live URL | Stack | Key Highlights |
| :--- | :--- | :--- | :--- | :--- |
| [`./01-suhara-lingua`](./01-suhara-lingua) | **Suhara Lingua** — CEFR English Assessment & Verification Portal | [suhara-lingua.pages.dev](https://suhara-lingua.pages.dev) | Next.js 16, React 19, TypeScript, Tailwind CSS v4, Neon Serverless PostgreSQL, Prisma, Cloudflare Pages | HMAC-SHA256 session auth, RBAC, anti-cheat protections, voice recording (`MediaRecorder`), public SHA-256 credential verification, RFC-4180 CSV import, unit & stress tests |
| [`./02-myagancydev-erp`](./02-myagancydev-erp) | **MYAgancyDev ERP** — Recruitment & Workforce Management ERP | [myagancyerp.pages.dev](https://myagancyerp.pages.dev) | React 19, TypeScript, Vite 6, Express 5, Socket.IO, Firebase, Supabase, PostgreSQL, Gemini AI, Tailwind CSS | REST API + security middleware, real-time chat, Kanban pipeline, compliance tracking, Vitest + Playwright E2E, GitHub Actions CI/CD |
| [`./03-globalworkforce-erp-original`](./03-globalworkforce-erp-original) | **GlobalWorkforce ERP (Original)** — Initial Full-Stack ERP | [suhara-erp.pages.dev](https://suhara-erp.pages.dev) | React 18, TypeScript, Vite 6, Express 5, Socket.IO, Supabase, PostgreSQL, Gemini AI | Original foundation before evolving into `MYAgancyDev ERP` (full SQL schemas & RLS hardening scripts) |
| [`./04-suhara-portal`](./04-suhara-portal) | **Suhara Candidate Portal & CRM** — Portal + Admin Dashboard | [suhara-apply.pages.dev](https://suhara-apply.pages.dev) | React 19, TypeScript 5.9, Vite 7, Tailwind CSS v4, Supabase, Cloudflare Workers (R2) | Edge Worker R2 file storage API, virtualized tables (`@tanstack/react-virtual`), Chart.js analytics, PDF dossier generation (`jsPDF`) |
| [`./05-globalworkforce-erp-mcp`](./05-globalworkforce-erp-mcp) | **GlobalWorkforce ERP MCP Server** — AI-Agent Tooling | [Standalone Repo](https://github.com/noonprofitalt/globalworkforce-erp-mcp) | Node.js, `@modelcontextprotocol/sdk`, Firebase Admin SDK (Firestore), Zod v4 | 4 Zod-validated MCP tools over `stdio`, DI architecture (`tools.js`), `node --test` unit tests (**5/5 passing**), Firestore/Storage rules |
| [`./06-suhara-website`](./06-suhara-website) | **Suhara Foreign Employment Agency Website** — Multilingual Marketing Site | [demo-suhara-website.pages.dev](https://demo-suhara-website.pages.dev) | React 19, TypeScript, Vite 6, i18next (EN/SI/TA), Framer Motion, React Hook Form, Zod | Destinations, services, contact/map integration, and Zod-validated lead-capture flow (simulated backend) |
| [`./07-task-manager`](./07-task-manager) | **Task Manager** — Practical Assessment Full-Stack App | [demo-task-manager.pages.dev](https://demo-task-manager.pages.dev) | React 19, TypeScript, Vite 6, Cloudflare Pages Functions, Neon PostgreSQL (`@neondatabase/serverless`) | Optimistic UI + rollback, atomic single-query `UPDATE`, `no-store` cache headers, inline delete confirm, parameterized SQL (`$1`, `$2`), deep tests (**10/10 passing**) |

> **Live App Privacy Note:** The production links above open cleanly to the public login / bilingual application screens — no private candidate records are exposed publicly. Use the **Live Interactive Demos** section at the top to explore every workflow safely with no login required.

## Live Demo Screenshots (Synthetic Data Only)

| Suhara Lingua — Assessment Dashboard | Suhara Portal — Admin CRM |
| :---: | :---: |
| ![Suhara Lingua Dashboard](./docs/screenshots/01-suhara-lingua-dashboard.png) | ![Suhara Portal Admin CRM](./docs/screenshots/02-suhara-portal-admin-crm.png) |

---

## High-Level Architecture (Across Projects)

```mermaid
flowchart LR
  User["Browser / Candidate / Staff"] --> FE["React 19 / Next.js 16 / Vite"]
  FE --> API["Next.js API Routes / Express 5 REST + Socket.IO"]
  FE --> CFW["Cloudflare Worker (R2 Upload API)"]
  API --> PG["PostgreSQL (Neon Serverless / pg) & Prisma"]
  API --> BAAS["Supabase / Firebase Auth & Firestore"]
  CFW --> R2["Cloudflare R2 Object Storage"]
  Agent["AI Agent / MCP Client"] --> MCP["Node.js MCP Server (Zod)"]
  MCP --> BAAS
```

---

## Reviewer Quick-Guide — Where to Look (2-Minute Tour)

Short on time? Jump straight to the strongest files by engineering area:

### 1. Database Design, SQL & Security Rules
- **PostgreSQL / Prisma Models:** [`01-suhara-lingua/prisma/schema.prisma`](./01-suhara-lingua/prisma/schema.prisma)
- **Relational SQL Schemas:** [`schema.sql`](./03-globalworkforce-erp-original/server/schema.sql) · [`schema-candidates.sql`](./03-globalworkforce-erp-original/server/schema-candidates.sql) · [`schema-finance.sql`](./03-globalworkforce-erp-original/server/schema-finance.sql)
- **Row-Level Security (RLS) Hardening:** [`fix_rls.sql`](./03-globalworkforce-erp-original/server/fix_rls.sql) · [`fix_rls_vulnerabilities.sql`](./03-globalworkforce-erp-original/supabase/fix_rls_vulnerabilities.sql)
- **Database Connection & Query Layers:** [`01-suhara-lingua/src/lib/db.ts`](./01-suhara-lingua/src/lib/db.ts) · [`02-myagancydev-erp/server/database.ts`](./02-myagancydev-erp/server/database.ts)
- **Firebase Rules:** [`firestore.rules`](./05-globalworkforce-erp-mcp/firestore.rules) · [`storage.rules`](./05-globalworkforce-erp-mcp/storage.rules)

### 2. Backend APIs, Auth, Validation & Middleware
- **HMAC-SHA256 Session Auth:** [`01-suhara-lingua/src/lib/auth-server.ts`](./01-suhara-lingua/src/lib/auth-server.ts)
- **Request Validation & Scoring Logic:** [`request-validation.ts`](./01-suhara-lingua/src/lib/request-validation.ts) · [`scoring.ts`](./01-suhara-lingua/src/lib/scoring.ts)
- **Next.js API Routes:** [`api/test/submit/route.ts`](./01-suhara-lingua/src/app/api/test/submit/route.ts) · [`api/candidates/route.ts`](./01-suhara-lingua/src/app/api/candidates/route.ts)
- **Express 5 Server & Middleware:** [`server.ts`](./02-myagancydev-erp/server/server.ts) · [`auth.ts`](./02-myagancydev-erp/server/middleware/auth.ts) · [`rateLimiting.ts`](./02-myagancydev-erp/server/middleware/rateLimiting.ts) · [`validation.ts`](./02-myagancydev-erp/server/middleware/validation.ts) · [`securityConstraints.ts`](./02-myagancydev-erp/server/middleware/securityConstraints.ts)
- **Portal API & Audit Services:** [`api.ts`](./04-suhara-portal/src/services/api.ts) · [`audit.ts`](./04-suhara-portal/src/services/audit.ts)

### 3. Edge Compute & AI Tooling
- **Cloudflare Worker (R2 Multipart Streaming):** [`04-suhara-portal/worker/index.ts`](./04-suhara-portal/worker/index.ts)
- **Model Context Protocol (MCP) Server:** [`05-globalworkforce-erp-mcp/index.js`](./05-globalworkforce-erp-mcp/index.js)

### 4. Automated Testing & Stress Testing
- **Unit Tests:** [`01-suhara-lingua/tests/core.test.ts`](./01-suhara-lingua/tests/core.test.ts)
- **Fuzzing, Concurrency & 2,000-Row CSV Stress Tests:** [`01-suhara-lingua/tests/deep-and-stress.test.ts`](./01-suhara-lingua/tests/deep-and-stress.test.ts)
- **Playwright End-to-End Tests:** [`02-myagancydev-erp/e2e/workflows.spec.ts`](./02-myagancydev-erp/e2e/workflows.spec.ts)
- **MCP Server Unit Tests (`node --test`, 5/5 passing):** [`05-globalworkforce-erp-mcp/test/tools.test.js`](./05-globalworkforce-erp-mcp/test/tools.test.js)
- **R2 Worker & DB Retry Security Tests (`node --test`, 4/4 passing):** [`04-suhara-portal/worker/security.test.mjs`](./04-suhara-portal/worker/security.test.mjs)

### 5. Architecture, OpenAPI & Security Documentation
- **C4 Architecture Model:** [`02-myagancydev-erp/docs/architecture/C4_MODEL.md`](./02-myagancydev-erp/docs/architecture/C4_MODEL.md)
- **OpenAPI Specification:** [`02-myagancydev-erp/docs/api/openapi.yaml`](./02-myagancydev-erp/docs/api/openapi.yaml)
- **Security Design Doc:** [`02-myagancydev-erp/docs/SECURITY.md`](./02-myagancydev-erp/docs/SECURITY.md)
- **Screenshots Folder:** [`docs/screenshots/`](./docs/screenshots/)

---

## Programming Languages & Technical Skills

- **Languages (Proficient):** TypeScript, JavaScript (ES6+ / Node.js), SQL (PostgreSQL), HTML5, CSS3
- **Languages (Familiar / Coursework):** C# (.NET), C++, Java, Python, R, PowerShell, Bash / Linux CLI
- **Frontend:** React (18 & 19), Next.js (App Router), Vite, Tailwind CSS, TanStack React Query, TanStack Virtual, Chart.js / Recharts, Socket.IO Client
- **Backend & APIs:** Node.js, Express 5, Next.js API Routes, Cloudflare Workers, REST APIs, Zod / Joi validation, JWT & HMAC-SHA256 auth, Model Context Protocol (MCP)
- **Databases & BaaS:** PostgreSQL (Neon Serverless, `pg`), Prisma, Firebase / Firestore, Supabase
- **Infrastructure & Networking:** Windows Server & PC Administration (Active Directory, Group Policy, DNS/DHCP, Hyper-V), Linux Admin, CCNA-level Networking
- **Testing & Tooling:** Vitest, React Testing Library, Playwright (E2E), Node built-in test runner (`node --test`), Git & GitHub Actions, ESLint, Prettier, Husky, Cloudflare Pages / Wrangler

---

## Areas I'm Actively Improving

- **Consistent test coverage across all services:** Strong unit/stress tests in `01-suhara-lingua`, Vitest/Playwright in `02-myagancydev-erp`, and mocked unit tests in `05-globalworkforce-erp-mcp`; next up is automated test coverage for `04-suhara-portal`.
- **Architecture & repo hygiene:** Keeping docs aligned with dependencies, consolidating config files, and reducing duplicate libraries.
- **Core backend & CS fundamentals:** Deepening SQL query tuning/indexing, data structures & algorithms, and backend patterns beyond the TypeScript/Node.js ecosystem.
