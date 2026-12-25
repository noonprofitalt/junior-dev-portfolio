# Cloudflare R2 Storage Worker for Suhara Recruitment System

This worker provides **10 GB of free object storage** with **zero egress/bandwidth fees** for heavy candidate files (Curriculum Vitae PDFs/images and Passport bio-page scans).

## 🚀 Quick Deployment Guide

### Step 1: Enable R2 in your Cloudflare Dashboard
1. Log in to your Cloudflare dashboard at [dash.cloudflare.com](https://dash.cloudflare.com).
2. On the left sidebar, click **R2**.
3. If not already enabled, click **Get Started / Enable R2** (R2 is $0/month for up to 10 GB storage and 10 million operations per month).
4. Click **Create Bucket** and name it:
   ```
   suhara-documents
   ```
   (Location: Automatic)

### Step 2: Deploy the Worker
From the project root (`Suhara Form/suhara-form`), run:
```bash
npm run deploy:worker
```
or from the `worker` directory:
```bash
npx wrangler deploy
```

Wrangler will package and deploy the worker to Cloudflare, providing a public URL, for example:
```
https://suhara-r2-storage.<your-subdomain>.workers.dev
```

### Step 3: Connect to your Application
In your `.env.local` file, update:
```env
VITE_R2_WORKER_URL="https://suhara-r2-storage.<your-subdomain>.workers.dev"
```

Then restart your Vite dev server (`npm run dev`) or build for production (`npm run build`).

---

## 🛡️ Built-in Zero-Downtime Fallback
The frontend includes automatic fallback:
- If `VITE_R2_WORKER_URL` is set, all new CVs and Passports upload to Cloudflare R2 (10 GB free, $0 egress).
- If R2 is not configured or temporarily unavailable, it automatically falls back to **Firebase Storage (5 GB free)** or **Supabase Storage (1 GB free)**.
- All older files already stored on Supabase continue to preview, zoom, and download seamlessly.
