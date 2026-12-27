# RegTrust Founders Wall — what changed & how to deploy

**v3 (27 Dec 2026): professional responsive polish.** Laptop/desktop
uses the wide page column — founder cards in a grid (2 per row from
480px, 3 on `lg`, 4 on `xl`), equal-height cards with initials
avatar, full name and Founder label, subtle border/shadow and hover
lift. Phone is a clean single column (no horizontal scroll, long
names wrap safely, flying chip capped at 90vw and truncates). The
name-flight animation is kept but refined: smoother easing, subtle
trails/speed lines/glow/sparkles, professional success card. No
numbers, one consent checkbox, API/data unchanged; no SQL to run.

**v2 (27 Dec 2026, Prince's call): crazy animation, no checkbox, no numbers.**
Every genuine registrant's **full name** flies from the form down a fast
lane and lands in the **Founders Wall** below, in registration order —
whoever registers first stays on top, new names land below. No cap:
however many people register, all their names are on the wall.

## How it works (decisions)

- **ONE checkbox only** — the research consent checkbox. Its text now
  clearly includes, in bold: *"I also agree that my full name will be
  shown publicly on the RegTrust Founders Wall below."* (plus: email
  never shown publicly). There is no separate wall opt-in checkbox.
- **Full name, no numbers.** No Founding-30 limit, no progress bar, no
  spots left, no Hero numbers, no medals/ranks anywhere in the UI.
  The first founder gets a 👑 "First Founder" tag; everyone gets a
  "Founder" tag, initials avatar, and their full name.
- **Killer animation (CSS/React only, no new deps).** On Register:
  "You're in, <Full Name>! 🎉" success screen → a glowing name chip
  pops out of the form with light trails → the page smooth-scrolls
  down to the Founders Wall while fast-lane speed lines streak →
  the chip races down and lands into its slot at the end of the list
  → the entry glows/pulses with a sparkle burst, then settles.
  `prefers-reduced-motion` skips the flight (scroll + highlight only).
  If the wall fetch fails, the thank-you screen still shows and the
  name is added optimistically, then reconciled with the server list.
- **Who appears.** Server-side: genuine public registrations get
  `show_on_wall = true` automatically. Lab/bot/duplicate task rows
  (`studyTask` other than genuine) are forced `false` and can never
  appear. Old/pilot rows already in the DB stay `false` (column
  default), so their names never appear.
- **Order.** Server-side registration order (`registered_at` ascending,
  set by the API route — never client time; `id` tie-break).
- **Privacy.** Public API (`GET /api/heroes`) returns full names in
  order + an `available` flag only. Emails are never selected.
- **Data collection untouched.** Same fields, consent required, default
  `genuine` task / `GENUINE_USER` label, admin and Excel export.
  `show_on_wall` is an extra column only; export columns unchanged.

## Files changed (v2 on top of v1)

- `components/HeroesWall.tsx` — Founders Wall UI + flying-chip
  animation, landing glow, sparkles, reduced-motion path
- `components/RegistrationForm.tsx` — wall checkbox REMOVED; consent
  text covers full-name wall display; "You're in!" success screen;
  dispatches the flying-name event with launch coordinates; share
  button (Web Share API, WhatsApp fallback, no numbers in text)
- `app/globals.css` — chip/trails/fast-lane/landing/sparkle keyframes
- `lib/heroes.ts` — full names in order; no limit/rank/first-name logic
- `app/api/heroes/route.ts` — returns `{ founders: [{ name }], available }`
- `app/api/register/route.ts` — genuine public rows auto-on-wall,
  lab/bot/duplicate forced off; no rank in response
- `lib/validation.ts` — `showOnWall` input removed
- `lib/storage.ts`, `app/page.tsx`, `supabase/schema.sql` — comments
- `supabase/heroes_wall.sql` — comments/view updated to full name
  (reference only; see below)
- `README_HEROES_WALL.md` — this file

No new environment variables. Existing ones stay:
`NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`,
`ADMIN_ACCESS_TOKEN` (names only — values live in Vercel/Supabase).

## Prince: deploy steps

1. **No SQL to run.** The `show_on_wall` column already exists (you ran
   `supabase/heroes_wall.sql` for v1). v2 needs **no new migration** —
   the app reads `full_name` directly server-side.
2. **Deploy the code** (push to `Aicodebyprince/research_portal`, let
   Vercel deploy). No env var changes.
3. **Test:** open the portal → Founders Wall shows "Be the first name
   on this wall" → register → "You're in!" → your name flies down and
   lands in the wall with glow + sparkles. (Test registration is a real
   row; deleting it in /admin removes it from the wall.)
4. **Then invite people** with the simple message.

## Privacy notes

- Public: full name only, covered by the consent checkbox text.
- Never public: email, device/behaviour signals, IP hash.
- To remove someone from the wall: in Supabase SQL Editor run
  `update public.registrations set show_on_wall = false where email = '...';`
