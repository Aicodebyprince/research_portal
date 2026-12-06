# Registration Behavior Data Collection Portal (RegTrust)

Next.js 14 + TypeScript + TailwindCSS portal that collects **real registration
behavior data** for MSc research, stored in **Supabase Postgres**, hosted on
**Vercel**. It only collects data — it makes no fraud decisions.

## Quick start

```bash
npm install
npm run dev          # http://localhost:3000  (superadmin at /admin)
```

Full setup + deploy instructions: see **[DEPLOY.md](./DEPLOY.md)**.

## Stack

- Next.js 14 (App Router) + TypeScript + TailwindCSS
- **Supabase Postgres** (`public.registrations`, RLS locked, server-only access)
- SheetJS (`xlsx`) for the Excel export
- Zod validation, Recharts admin charts

## Environment variables (3)

| Name | Where to get it |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API (secret) |
| `ADMIN_ACCESS_TOKEN` | `openssl rand -hex 32` — protects `/admin` |

## Database

Run `supabase/schema.sql` once in Supabase → SQL Editor. One row per
registration: behavioural (typing WPM, dwell/flight, mouse, timing), device
(browser/OS/fingerprints), network (IP **hashed only**, country/city),
`email_domain`, `is_disposable_email`, optional `study_task`, and the
researcher-set `label` (GENUINE/BOT/DUPLICATE/SUSPICIOUS).

## Superadmin (`/admin`)

Token-gated. Shows total/today/labelled counts, label breakdown, browser/OS/
country/domain charts, recent registrations with in-line labelling, and the
**Excel (.xlsx) download** (Registrations + Summary sheets).

## Privacy

No passwords. Raw IP addresses are never stored (SHA-256 hash only).
Consent checkbox is enforced client- and server-side. PII (name/email) is
in the export for traceability — anonymise before sharing the dataset.
