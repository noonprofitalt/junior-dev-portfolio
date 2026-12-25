# Task Manager (Cloudflare Pages + Neon PostgreSQL)

A clean, full-stack Task Management application built with **React, TypeScript, Vite, Cloudflare Pages Functions, and Neon PostgreSQL (`@neondatabase/serverless`)**.

## Live Demo

- **Cloudflare Pages URL:** [https://demo-task-manager.pages.dev](https://demo-task-manager.pages.dev) *(live, connected to dedicated Neon PostgreSQL 17 database)*

## Features

- Create tasks with title, optional description, priority (`low` / `medium` / `high`), and optional due date.
- View tasks persisted in **Neon PostgreSQL** (`schema.sql`).
- Inline edit existing tasks (title, description, priority, due date).
- Mark tasks as completed or active.
- Delete tasks with confirmation.
- Filter by status (`All`, `Active`, `Completed`) and search across title and description.
- Optimistic UI updates with automatic rollback on failure, per-task busy guards, `AbortController` request cancellation, and client-side instant filter/search.
- Inline delete confirmation (zero blocking browser dialogs), responsive mobile/desktop layout, and `Cache-Control: no-store` on all API responses.
- Client and server input validation (including leap-year calendar date checks), atomic single-query `PATCH` updates, parameterized SQL (`$1`, `$2`, ...), and **10/10** automated unit & handler tests (`node:test`).

## Project Structure

```text
07-task-manager/
├── schema.sql                # PostgreSQL schema, constraints, trigger, and optional seed rows
├── .env.example              # Environment variable template (DATABASE_URL)
├── wrangler.toml             # Cloudflare Pages config
├── functions/
│   ├── _lib/
│   │   ├── db.js             # Neon serverless client + parameterized task repository
│   │   └── validation.js     # Input validation & safe ID parsing
│   └── api/
│       ├── health.js         # GET /api/health
│       └── tasks/
│           ├── index.js      # GET /api/tasks, POST /api/tasks
│           └── [id].js       # GET, PATCH, DELETE /api/tasks/:id
├── src/
│   ├── main.tsx              # React entry point
│   ├── types.ts              # Shared TypeScript interfaces
│   ├── api.ts                # Typed fetch wrapper for /api/tasks
│   ├── index.css             # Responsive minimal styling
│   └── App.tsx               # Main task management UI
└── test/
    └── api.test.mjs          # Offline unit tests using node:test + mock SQL executor
```

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check and DB configuration status |
| `GET` | `/api/tasks?status=all\|active\|completed&search=` | List tasks with optional filter & search |
| `GET` | `/api/tasks/:id` | Get a single task |
| `POST` | `/api/tasks` | Create a new task |
| `PATCH` | `/api/tasks/:id` | Update fields or toggle `completed` |
| `DELETE` | `/api/tasks/:id` | Delete a task |

## Setup (Neon + Cloudflare Pages)

1. **Create a free Neon database** at [neon.tech](https://neon.tech) and run [`schema.sql`](./schema.sql) in the Neon SQL Editor.
2. **Configure Cloudflare Pages** (`demo-task-manager`):
   - Connect this repository with root directory `07-task-manager`, build command `npm run build`, output directory `dist`.
   - Under **Settings → Environment variables**, add `DATABASE_URL` with your Neon connection string (`postgresql://...?sslmode=require`).
3. **Run tests & build locally:**

```bash
npm install
npm test
npm run build
```

## AI Assistance Transparency

AI assistance (Antigravity / Gemini) was used to help scaffold the React UI, Cloudflare Pages Functions API, PostgreSQL schema, CSS styling, and offline test suite. All code, parameterized SQL queries, validation rules, and tests were reviewed and verified locally.
