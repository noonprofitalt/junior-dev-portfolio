# Junior Software Developer Portfolio — Code Showcase

Welcome! This repository is a **single, curated showcase** containing **sanitized copies** of my key full-stack software engineering projects. My original private repositories remain untouched (and hold the full commit histories, environment configs, and private client/agency data).

> **Note for Reviewers:** All `.env` files, API keys, service accounts, `node_modules`, build artifacts, and private client records have been intentionally excluded or redacted from this showcase.

---

## Projects at a Glance

| Folder | Project | Stack | Highlights |
| :--- | :--- | :--- | :--- |
| [`./01-suhara-lingua`](./01-suhara-lingua) | **Suhara Lingua** — CEFR English Assessment & Verification Portal | Next.js 16, React 19, TypeScript, Tailwind CSS v4, Neon Serverless PostgreSQL, Prisma, Cloudflare Pages | HMAC-SHA256 session auth, RBAC, anti-cheat protections, in-browser voice recording (`MediaRecorder`), public SHA-256 credential verification, RFC-4180 CSV bulk import, unit & stress test suite |
| [`./02-myagancydev-erp`](./02-myagancydev-erp) | **MYAgancyDev ERP** — Recruitment & Workforce Management ERP | React 19, TypeScript, Vite 6, Express 5, Socket.IO, Firebase, Supabase, PostgreSQL, Gemini AI, Tailwind CSS | Full-stack REST API with middleware (`auth`, `rateLimiting`, `securityConstraints`, `validation`), real-time chat, Kanban pipeline, compliance tracking, Vitest + Playwright E2E, GitHub Actions CI/CD |
| [`./03-globalworkforce-erp-original`](./03-globalworkforce-erp-original) | **GlobalWorkforce ERP (Original)** — Initial Full-Stack ERP Architecture | React 18, TypeScript, Vite 6, Express 5, Socket.IO, Supabase, PostgreSQL, Gemini AI | Original foundation of the recruitment ERP before evolving into `MYAgancyDev ERP` (original private repo: `caditare-profile-done`) |
| [`./04-suhara-portal`](./04-suhara-portal) | **Suhara Candidate Portal & CRM** — Application Portal + Admin Dashboard | React 19, TypeScript 5.9, Vite 7, Tailwind CSS v4, Supabase, Cloudflare Workers (R2) | Edge Worker R2 storage API (`worker/index.ts`), virtualized tables (`@tanstack/react-virtual`), Chart.js analytics, PDF dossier generation (`jsPDF`) |
| [`./05-globalworkforce-erp-mcp`](./05-globalworkforce-erp-mcp) | **GlobalWorkforce ERP MCP Server** — AI-Agent Tooling Server | Node.js, `@modelcontextprotocol/sdk`, Firebase Admin SDK (Firestore), Zod v4 | Exposes 4 validated MCP tools (`list_leads`, `update_lead_status`, `list_jobs`, `create_job`) over `stdio` + Firestore/Storage security rules *(also standalone at [`globalworkforce-erp-mcp`](https://github.com/noonprofitalt/globalworkforce-erp-mcp))* |

---

## Programming Languages & Technical Skills

- **Languages:** TypeScript, JavaScript (ES6+ / Node.js), SQL (PostgreSQL), HTML5, CSS3
- **Frontend:** React (18 & 19), Next.js (App Router), Vite, Tailwind CSS, TanStack React Query, TanStack Virtual, Chart.js / Recharts, Socket.IO Client
- **Backend & APIs:** Node.js, Express 5, Next.js API Routes, Cloudflare Workers, REST APIs, Zod / Joi validation, JWT & HMAC-SHA256 auth, Model Context Protocol (MCP)
- **Databases & BaaS:** PostgreSQL (Neon Serverless, `pg`), Prisma, Firebase / Firestore, Supabase
- **Testing & Tooling:** Vitest, React Testing Library, Playwright (E2E), Node built-in test runner (`node --test`), Git & GitHub Actions, ESLint, Prettier, Husky, Cloudflare Pages / Wrangler

---

## Areas I'm Actively Improving

- **Test consistency across all projects:** Strong unit/stress tests in `01-suhara-lingua` and Vitest/Playwright in `02-myagancydev-erp`; adding automated tests for `05-globalworkforce-erp-mcp` and `04-suhara-portal`.
- **Architecture & repo hygiene:** Keeping documentation in sync with dependencies, consolidating config files, and reducing duplicate libraries.
- **Core backend & CS fundamentals:** Deepening SQL query tuning, data structures & algorithms, and exploring additional backend ecosystems alongside TypeScript/Node.js.
