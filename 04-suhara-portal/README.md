# Suhara Candidate Portal & Admin CRM

Full-stack candidate application portal & recruiter CRM built with **React 19, TypeScript 5.9, Vite 7, Tailwind CSS v4, Supabase**, and a **Cloudflare Worker R2 storage microservice** (`./worker/index.ts`).

## Highlights
- **Frontend:** React 19, React Router 7, Tailwind CSS v4, `@tanstack/react-virtual` (large candidate tables), Chart.js analytics, Framer Motion (`motion`), `jsPDF` + `jspdf-autotable` dossier export.
- **Edge Storage Worker (`./worker/index.ts`):** Custom Cloudflare Worker streaming multipart CV/passport uploads directly into **Cloudflare R2** (10 GB free, \$0 egress) with CORS handling, sanitized keys, `Content-Type` inference, and delete/health endpoints.
- **Zero-Downtime Storage Fallback:** Automatic fallback from R2 -> Firebase Storage -> Supabase Storage.

> Frontend source is stored privately in `noonprofitalt/suhara-portal` (available via read-only collaborator invite on request). The Cloudflare Worker and `package.json` are included here for review.
