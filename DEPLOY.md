# Deploy guide — Supabase + Vercel (live in ~10 minutes)

Data flow once live:

```
Participant (browser)
  → Vercel: Next.js app (form + API routes)
    → Supabase Postgres: registrations table (service_role, server-only)
      → /admin (token-gated): counts, charts, labelling, Excel (.xlsx) download
```

Raw IP addresses are **never stored** — only a SHA-256 hash. The table has
Row Level Security enabled with no policies, so the public anon key cannot
read or write it. Only the server (service_role key) can.

---

## Part 1 — Supabase (database) — free, ~5 minutes

1. Go to https://supabase.com → **Start your project** → sign up (free, no card).
2. **New project** → name it `regtrust-portal` → pick a region close to you →
   set a database password (save it) → Create.
3. Wait ~1 minute for it to provision.
4. Left menu → **SQL Editor** → **New query** → open `supabase/schema.sql`
   in this repo, paste the whole file → **Run**. You should see
   "Success. No rows returned".
5. **Project Settings** (gear icon) → **API** → copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **service_role** key (the long secret one) → `SUPABASE_SERVICE_ROLE_KEY`
     ⚠️ Never use the `anon`/`publishable` key here — that one cannot write
     to this table by design.

## Part 2 — Vercel (hosting) — free, ~5 minutes

From this folder (`registration-behavior-portal/registration-portal`):

```bash
npm install
npm run build        # must pass locally first
```

Then either:

**Option A — Vercel website (recommended):**
1. Push this folder to GitHub (private repo is fine).
2. https://vercel.com → **Add New → Project** → import the repo, set
   **Root Directory** to `registration-behavior-portal/registration-portal`.
3. **Environment Variables** — add exactly these three:
   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | from Part 1 |
   | `SUPABASE_SERVICE_ROLE_KEY` | from Part 1 |
   | `ADMIN_ACCESS_TOKEN` | a long random string (see below) |
4. **Deploy**. Get your live URL, e.g. `https://regtrust-portal.vercel.app`.

**Option B — Vercel CLI:**
```bash
npm i -g vercel
vercel login
vercel
# then add the same 3 env vars in the Vercel dashboard → redeploy
```

Generate the admin token (any shell):
```bash
openssl rand -hex 32
# or in Node:  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Part 3 — Verify (2-minute checklist)

- [ ] Open the live URL → register with your own name/email + tick consent → success screen.
- [ ] Open `/admin` on the live URL → enter `ADMIN_ACCESS_TOKEN` → **Total Registrations: 1** (or more).
- [ ] In the "Recent registrations" table, set your row's label to `GENUINE_USER` → refresh → Labelled count goes up.
- [ ] Click **⬇ Download Excel (.xlsx)** → file opens in Excel, two sheets: `Registrations` + `Summary`.
- [ ] Share the live URL with participants. Every registration appears in `/admin` automatically.

## Part 4 — Local development

```bash
cp .env.example .env   # then fill in the 3 values from Part 1
npm run dev            # http://localhost:3000  (admin at /admin)
```

## Troubleshooting

| Symptom | Fix |
|---|---|
| "Supabase is not configured" in the UI | Env vars missing on Vercel — add all 3, then redeploy |
| Registration returns 500 | Check Vercel → Logs; usually the schema SQL was not run, or the service_role key is the anon key |
| Admin says "Invalid access token" | `ADMIN_ACCESS_TOKEN` on Vercel differs from what you typed |
| Excel download is a JSON error | Same cause as above — check the token + env vars |
| Table `registrations` does not exist | Run `supabase/schema.sql` in the SQL Editor (Part 1, step 4) |

## What data is collected (and what is not)

**Collected:** name, email (+ derived domain + disposable flag), consent,
typing rhythm (WPM, dwell, flight, hesitation,
backspaces, paste), mouse (distance, speed, clicks, scroll), session
timing, device/browser/OS fingerprints, coarse geolocation (country/city).
Every public registration is stored as `study_task = genuine` and
`label = GENUINE_USER` by default — the form has no task dropdown, so the
link can simply be circulated. The researcher re-labels any abusive row in
`/admin`.

**NOT collected/stored:** password (there is none), raw IP address
(hashed only), precise location, any fraud decision — this portal only
collects data for research. The researcher labels rows in `/admin`;
the Excel export is the training-ready dataset.
