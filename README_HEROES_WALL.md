# RegTrust Founding Heroes Wall — what changed & how to deploy

Whoever registers first stays on top. The first 30 supporters who opt in
become **Founding Heroes**, listed in registration order (#1 first, forever),
with 🥇🥈🥉 for the top 3 and a progress bar toward 30.

## How it works (decisions)

- **Opt-in only.** The form has a separate, unticked checkbox:
  “🏆 Show my first name on the Heroes Wall”. Registration works exactly
  as before with or without it. Research consent is unchanged.
- **First name only.** The public API returns first name + rank only.
  Emails and full names are never selected for the wall.
- **Old rows never appear.** New DB column `show_on_wall` defaults to
  `false`, so all existing/pilot/bot rows stay off the wall. Only new
  registrants who tick the box appear. Lab/bot/duplicate task rows
  (`studyTask` other than genuine) are forced off the wall server-side.
- **Order / Hero number.** Server-side registration order
  (`registered_at` ascending, set by the API route — never client time;
  `id` tie-break). Hero number = rank among opted-in supporters.
  Progress = opted-in count / 30. If someone does not opt in, they get
  the normal thank-you screen (with share button) and no public number.
- **Data collection untouched.** Same fields, consent, default
  `genuine` task / `GENUINE_USER` label, admin and Excel export.
  `show_on_wall` is an extra column only; export columns unchanged.
- **Graceful before migration.** If the SQL below has not run yet,
  registration still succeeds (insert retries without the new column)
  and the wall simply shows 0 / empty. Run the migration before
  inviting people so opt-ins are recorded from the first hero.

## Files changed

New:
- `components/HeroesWall.tsx` — wall UI (ranked list, medals, progress, empty state)
- `app/api/heroes/route.ts` — public GET, first names + rank only
- `lib/heroes.ts` — server logic (order, rank, first-name extraction)
- `supabase/heroes_wall.sql` — one-time migration (see below)
- `README_HEROES_WALL.md` — this file

Edited:
- `components/RegistrationForm.tsx` — opt-in checkbox; success screen
  shows “You are Hero #N”, Founding Hero badge (≤30), share button
  (Web Share API, WhatsApp fallback)
- `app/page.tsx` — Heroes Wall section below the form
- `app/api/register/route.ts` — accepts `showOnWall`, genuine-only guard,
  returns hero rank
- `lib/validation.ts` — optional `showOnWall` boolean
- `lib/storage.ts` — stores `show_on_wall`, retries without it if the
  migration has not run
- `supabase/schema.sql` — column + index for fresh installs

No new environment variables. Existing ones stay:
`NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`,
`ADMIN_ACCESS_TOKEN` (names only — values live in Vercel/Supabase).

## Prince: deploy steps (in this order)

1. **Supabase migration first.** Supabase Dashboard → SQL Editor →
   New query → paste all of `supabase/heroes_wall.sql` → Run.
   (Idempotent; safe to re-run. Do NOT grant the view/table to anon —
   the SQL explicitly revokes public roles; the app reads server-side.)
2. **Deploy the code.** Push this folder to your GitHub repo
   (`Aicodebyprince/research_portal`) or upload the zip contents, then
   let Vercel deploy as usual. No env var changes needed.
3. **Test (2 minutes):**
   - Open the live portal → wall shows “0 / 30” and “The #1 spot is
     still open” (before anyone opts in).
   - Register yourself WITH the Heroes checkbox ticked → success screen
     says “You are Hero #1 👑” + Founding Hero badge; wall below shows
     🥇 #1 with your first name. (Note: this uses a real registration
     row — label/delete it in /admin afterwards if you do not want it
     in the dataset; deleting the row also removes it from the wall
     and everyone below moves up, so decide before inviting people.)
   - Register a second test WITHOUT the checkbox → normal thank-you,
     no number, wall unchanged.
   - Check /admin + Excel export still work as before.
4. **Then invite people.** First opted-in supporter is #1 forever —
   send the message only after steps 1–3 pass.

## Privacy notes

- Public: first name + rank, only with explicit opt-in.
- Never public: email, full name, device/behaviour signals, IP hash.
- To remove someone from the wall: in Supabase SQL Editor run
  `update public.registrations set show_on_wall = false where email = '...';`
  (ranks below them move up automatically).
