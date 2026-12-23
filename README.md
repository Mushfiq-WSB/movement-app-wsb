# Movement Register (Web Soft BD)

Mobile-first web app (installable PWA) that replaces the paper **Movement Register**.
Staff record only the days they are **not** working normally in the office: Work From Home,
Site / Project Visit, Meeting Visit, Holiday Work, Night Duty, etc., with place, purpose, times and remarks.

## Roles
| Role | Can do |
|------|--------|
| **Staff** | Add / edit / delete own entries, see own records, download own monthly Excel / PDF |
| **Auditor** | Everything Staff can, plus see **all** staff entries and download them (Excel / PDF). Cannot edit others. |
| **Admin** | Everything above, plus edit any entry, create accounts, change roles, reset passwords, deactivate accounts, manage movement types |

Accounts are created by the admin with a **temporary email + password**. At first login each person must set
their own name, designation, email and password.

## Stack
- Next.js 15 (static export, frontend only) + Supabase (Auth, Postgres with Row Level Security, one Edge Function)
- Excel export: SheetJS. PDF: browser print ("Save as PDF"), A4 landscape register layout.
- PWA: manifest + service worker + install prompt (Android / desktop Chrome; iPhone shows "Add to Home Screen" hint).

## Supabase project
`Movement-book-Online` (`mgktvmfviadmtmoetcmn`). URL and publishable key are in `lib/supabase.ts`
(or set `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_KEY`).
- `supabase/schema.sql` - tables, triggers and RLS (already applied)
- `supabase/functions/admin-users/index.ts` - account management function (already deployed)

## Run / deploy
```bash
npm install
npm run dev      # local
npm run build    # outputs ./out
```
Vercel: import the GitHub repo, framework **Next.js**, no settings needed.

Made by Mushfiq Us Saleheen.
