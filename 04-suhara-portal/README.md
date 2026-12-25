# 🌍 Suhara Portal & Admin ERP (Govt. Licensed L.L. 2185)

Official Candidate Application Portal and Recruiter Management ERP for **Suhara Foreign Employment Agency**.

- **Live Candidate Portal (Public):** [https://suhara-apply.pages.dev/](https://suhara-apply.pages.dev/)
- **Live Admin & Staff ERP (Secured):** [https://suhara-apply.pages.dev/admin](https://suhara-apply.pages.dev/admin)
- **GitHub Repository:** [https://github.com/noonprofitalt/suhara-portal](https://github.com/noonprofitalt/suhara-portal)

---

## 🏛️ System Architecture

### 1. Public Candidate Portal (`/`)
- **Direct Candidate Intake:** Optimized application form supporting dual-language labels (English & Sinhala).
- **Document & Bio-Data Uploads:** Direct upload of CVs and Passport scans into Supabase Storage.
- **Dynamic Campaign Tracking:** Automatically captures `utm_source`, `utm_medium`, and `utm_campaign` (Facebook, TikTok, WhatsApp, Google Ads).
- **WhatsApp Integration:** Instant confirmation links allowing applicants to reach recruitment officers immediately via WhatsApp.

### 2. Recruiter & Staff ERP (`/admin`)
- **Pipeline Management:** Complete status workflows (`New`, `Shortlisted`, `Contacted`, `Interviewed`, `Pending Docs`, `Hired`, `Rejected`).
- **Interactive Bio-Data Viewer:** Side-drawer candidate inspector with inline PDF resume preview and passport verification.
- **Bulk Operations:** Multi-select status updates, bulk WhatsApp messaging with placeholder templating (`{{name}}`, `{{job}}`), and CSV/PDF export.
- **Employer (B2B) Leads & Job Postings:** Centralized tracking for international employer vacancies and client requirements.

---

## ⚙️ Tech Stack & Infrastructure

- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS
- **Backend & Database:** Supabase PostgreSQL + Supabase Storage + Row Level Security (RLS)
- **Hosting & Edge Routing:** Cloudflare Pages + Cloudflare Advanced Edge Worker (`_worker.js`)
- **CI/CD & Source Control:** GitHub (`noonprofitalt/suhara-portal`)

---

## 🛡️ Cloudflare Deployment Architecture & Issue Prevention

### Critical Edge Fixes Implemented:
1. **MIME Type Enforcement (`public/_worker.js`):**
   - Cloudflare Pages static edge caching can default to `application/octet-stream` when direct static assets are served without an Edge Worker.
   - `_worker.js` intercepts all edge requests, guaranteeing `Content-Type: text/html; charset=utf-8` on all page routes and exact MIME types on JS, CSS, JSON, and media assets.
2. **Prevention of 304 Empty Body / Blank Screen:**
   - On page routes (`/`, `/admin`, deep links), `_worker.js` makes an unconditional internal fetch for `/index.html` and guarantees a full HTML string response with `Cache-Control: no-cache, no-store, must-revalidate`.
3. **Cloudflare SHA-256 Hashing Standard:**
   - Cloudflare Pages requires all uploaded files to be keyed by their 32-character SHA-256 hash. Hashing via standard MD5 will break asset resolution at the edge.

---

## 🚀 Development & Build Commands

```bash
# 1. Install dependencies
npm install

# 2. Start local development server
npm run dev

# 3. Build production bundle (outputs to /dist)
npm run build
```

---

## 🔐 Admin Authentication
- **Online ERP:** Navigate to `/admin`
- **Authentication:** Sign in with registered Supabase staff credentials (or development admin bypass).
