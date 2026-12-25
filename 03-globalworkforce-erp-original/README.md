# GlobalWorkforce ERP (Original)

This is the **original** repository (`caditare-profile-done`, kept private for client/history safety) that served as the initial full-stack foundation for **MYAgancyDev ERP** (`../02-myagancydev-erp`).

## What Changed From Original -> `MYAgancyDev ERP`

| Area | Original (`caditare-profile-done`) | Evolved (`MYAgancyDev ERP`) |
| :--- | :--- | :--- |
| React | React `18.3.1` | React `19.2.4` |
| Backend / Realtime | Express 5 + Socket.IO + PostgreSQL (`pg`) | Express 5 + Socket.IO + PostgreSQL (`pg`) |
| Cloud / BaaS | Supabase | Supabase + Firebase |
| AI Integration | Google Gemini (`@google/genai`, `@google/generative-ai`) | Google Gemini + standalone MCP Server (`../05-globalworkforce-erp-mcp`) |
| Testing | Vitest + React Testing Library + Playwright E2E | Vitest + React Testing Library + Playwright E2E |

## Key Features
- Candidate lifecycle tracking (registration -> compliance -> departure)
- AI-powered candidate analysis & job matching (Google Gemini)
- Employer CRM, document versioning, compliance alerts, real-time analytics (Recharts)
- Built-in team chat with Socket.IO, RBAC, and Husky/ESLint/Prettier/GitHub Actions CI

> Full source code is available privately in `noonprofitalt/caditare-profile-done` (available via read-only collaborator invite on request).
