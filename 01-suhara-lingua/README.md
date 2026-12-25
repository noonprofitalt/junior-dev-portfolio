# Suhara Lingua · Official Assessment Portal (L.L. 2185)

> Official English Language Proficiency & CEFR Workplace Readiness Testing Platform for **Suhara Foreign Employment Agency** (Govt. License: L.L. 2185, Kurunegala Head Office, Sri Lanka).

---

## 🌟 Overview

**Suhara Lingua** is an assessment and verification platform designed for international candidate recruitment and European employer deployment (Romania, Poland, UK, Cyprus, Malta, Middle East). It provides automated proctoring, deterministic CEFR grading (A1–C2), spoken voice screening, and verifiable digital certificates.

---

## 🚀 Key Modules & Architecture

1. **Multi-Branch Staff & Executive Admin Dashboard (`/`)**
   - **Role-Based Access Control:** Executive Admin and Staff Officers with distinct permissions.
   - **Real-Time Live Sync:** Polling synchronization with Neon Serverless PostgreSQL.
   - **Bulk CSV Import:** Generate hundreds of candidate URLs with one-click WhatsApp dispatch links (`wa.me`).
   - **Candidate Lifecycle:** Track candidates through `PENDING`, `IN_PROGRESS`, `COMPLETED`, `SHORTLISTED`, `RETEST`, and `REJECTED`.
   - **Staff Notes:** Attach internal evaluation notes to any candidate dossier.
   - **Command Palette (`Ctrl+K` / `Cmd+K`):** Fast keyboard-driven search and navigation.

2. **Candidate Assessment Portal (`/t/[token]`)**
   - **Distraction-Free Interface:** Tally/Notion-inspired single-column UI.
   - **Anti-Cheat Shield:** Disables copy/paste, text selection, right-click context menu, and logs window/tab switches.
   - **Continuous Auto-Save:** Automatically recovers progress and countdown timer from `localStorage` in case of disconnection.
   - **Audio Listening Comprehension:** In-browser synthesized audio dialogue player with 3-play limiter.
   - **Section 5: Spoken Audio Response:** 60-second in-browser microphone voice introduction via `MediaRecorder` API, saved directly to PostgreSQL.

3. **Overseas Employer & Embassy Credential Verification (`/verify/[token]`)**
   - Publicly verifiable candidate credential URL with SHA-256 digital signature.
   - CEFR grade benchmark (A1–C2) and 4-skill breakdown (Grammar, Vocabulary, Reading, Listening).
   - Embedded spoken voice introduction player for overseas hiring managers.
   - Official print-to-PDF formatting for embassy visa submissions.

4. **European Sponsor Dossier Modal**
   - Complete candidate dossier on official Suhara Agency letterhead with QR code verification link.

---

## 🛠 Tech Stack

- **Framework:** Next.js 16 (App Router) + TypeScript
- **Styling:** Tailwind CSS v4 + PostCSS
- **Database:** Neon Serverless PostgreSQL (AWS US-East-2)
- **Deployment Edge:** Cloudflare Pages (`suhara-lingua.pages.dev`)
- **Icons:** Lucide React

---

## ⚙️ Environment Variables

Create `.env.local` with the following keys:

```env
# Neon Serverless PostgreSQL Database Connection
DATABASE_URL="postgresql://neondb_owner:[PASSWORD]@[HOST]/neondb?sslmode=require"
NEON_API_KEY="[NEON_API_KEY]"
NEON_PROJECT_ID="[NEON_PROJECT_ID]"

# Application URL
NEXT_PUBLIC_APP_URL="https://suhara-lingua.pages.dev"
```

---

## 📦 Getting Started Locally

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm run start -- -p 3000
```

---

## 🌐 Cloudflare Pages Deployment

- **Subdomain:** `https://suhara-lingua.pages.dev`
- **Build preset:** Next.js
- **Compatibility flag:** `nodejs_compat`
