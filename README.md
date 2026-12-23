# Web Soft BD Task Report

Daily task report system for the Web Soft BD developer team. Mobile-first, installable on Android (PWA), frontend-only Next.js (static export) with Supabase for data.

## Features
- One shared login: `task@wsb.net` / `wsb2211` (set in `lib/auth.ts`)
- Pick developer, date and status: Office, Work From Home, Visit, Late Office, Half Day, Leave
- Task list, reason (Leave / WFH / Late Office / Half Day), and a "worked late / late-night meeting" note
- One report per developer per day; submitting again updates it
- Records page by month and developer, with edit and delete
- **Download Excel**: Summary, All Entries (name-wise) and one sheet per developer. For the running month it stops at today (e.g. downloaded on 20 Dec gives 1-20 Dec).
- Add / deactivate developers from the app

## Run locally
```bash
npm install
npm run dev
```

## Deploy
- **Vercel**: import the repo, framework Next.js, no settings needed.
- **Netlify**: import the repo; `netlify.toml` already sets build `npm run build`, publish `out`.

Supabase URL and publishable key are in `lib/supabase.ts`; you can override them with the env vars `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_KEY`.

## Database (Supabase project "wsb-task-planner")
- `wsb_developers` (id, name, active)
- `wsb_task_reports` (developer_name, report_date, status, tasks, reason, late_work, late_work_note), unique on developer + date

Made by Mushfiq Us Saleheen.
