# RegTrust Founders Wall — what changed & how to deploy

**v11 (27 Dec 2026): underline-half bug fixed.** A longer full name
(Vibhawari …) showed the underline only halfway, while short Sunita
was fine. Root cause: the SVG underline used
`vector-effect="non-scaling-stroke"` with `strokeDasharray=100`, so
the dash was measured in screen pixels — names wider than ~100px drew
only the first ~100px, then the dash gap. Fix: underline is now a
plain CSS bar (`left-0 right-0 w-full`, gold gradient, rounded) under
the fit-content name wrapper, so it always spans 100% of the full
name at any length; the pen reveals it with `scaleX` (origin left),
tip synced as before. Everything else unchanged.

**v10 (27 Dec 2026, Prince's idea): simple underline, drawn by the
pen.** Prince asked how anyone will know the surname belongs to the
name with the gap between them, and suggested a simple underline
drawn after the full name is written, with the pen drawing the line
too. Implemented: every settled founder name now has a simple
permanent underline (thin gold/amber ink, slight hand-drawn curve,
exactly the full-name width — one underline = one person; existing
names like Sunita get it on load). Animation sequence: pen writes
the full name letter-by-letter (unchanged sharp sync, underline
undrawn) -> pen arcs back underneath to the start (~380ms) -> pen
draws the underline left-to-right in one smooth stroke (~450-600ms
by name length, tip exactly on the line, reveal synced to tip) ->
pen lifts away, celebrate glow/particles; underline stays forever,
settling from bright gold to softer gold for the newest name. Gold
separator dot between people kept (grouping doubly clear; gap between
people stays larger than the name-surname gap). Row gap increased so
underlines clear the next row. Unchanged: nowrap/no-wrap fix,
auto-scale, no circle/pill, flowing rows, compact zoom, one consent
checkbox exact text, no autocomplete, API/data/logic,
reduced-motion (name + underline appear with highlight) and failure
fallbacks.

**v9 (27 Dec 2026, Prince's real-test feedback): no wrap, no circle,
ink-on-paper names.** Prince tested with "Sunita": "Sunit" wrote
perfectly, then the last "a" dropped to the next line and clubbed.
Root cause: break-words/overflow-wrap:anywhere let the flex row
squeeze the slot below the name's width. Fix: names NEVER wrap
mid-name — nowrap everywhere, flex-none fit-content slots, per-char
spans inline (not inline-block), and handwriting size auto-scales by
name length + viewport width (clamp with a vw cap), so "Sunita" on a
320px zoomed phone and a 30-character name both fit on one line; the
slot reserves the exact measured width before writing. Circle/pill
removed everywhere (writing slot, settled names, skeleton, empty
state): names are now written directly on the wall like ink on paper —
flowing rows of Caveat handwriting in ink navy, generous row gaps, a
subtle gold separator dot between names, no boxes. Settled names keep
the same handwriting font/size they were written in (zero jump/club on
settle); the newest name gets a gold ink underline flourish + soft
glow that fades back to plain ink. Pen writing stays sharp
letter-by-letter with exact tip sync. Unchanged: compact zoom layout,
one consent checkbox exact text, no autocomplete, API/data/logic,
reduced-motion/failure fallbacks.

**v8 (27 Dec 2026, Prince's call): writing sharper + perfect.**
Real handwriting font on every device: Caveat 600/700 via
next/font/google (self-hosted at build, CSS var --font-handwriting),
replacing system cursive fallbacks. Letter-by-letter writing: each
character is measured in place and sharpens into view (blur -> crisp,
tiny rise) exactly as the pen tip passes it, with natural rhythm
(capitals/wide letters slower, spaces a lifted micro-pause, line
breaks arced over). Premium detailed fountain pen SVG (sharp gold
nib, slit + breather hole, navy lacquer barrel, clip, gold bands,
ink bead at tip), rotation eased to stroke direction, entrance and
lift-off flourish. Ink underline is now a curved gold->blue SVG
flourish stroke drawn in sync over a faint paper ruling line. Name
stays in sharp handwriting through the celebrate moment, then settles
to the clean wall font; slot reserves handwriting metrics so no jump.
No new npm dependency. Unchanged: flowing name rows, simple names,
no star/"first name" wording, compact zoom layout, one consent
checkbox exact text, no autocomplete, API/data/logic untouched,
reduced-motion/failure fallbacks.

**v7 (27 Dec 2026, Prince's call): pen writes the name + zoom-proof
phone + names in rows.** (1) Compact small-viewport layout for phones
with big display zoom/font scaling (320–420px effective width): clamp()
headlines, tighter hero/pills/form/wall/section spacing, smaller
eyebrow/inputs/button via a max-width:420px media query, text-size-adjust
guard — name + email + consent + Register fit with minimal scroll,
nothing clipped; normal phone/laptop look unchanged. (2) Wall is now
ROWS of names (flex-wrap, natural widths, centred, registration order
left-to-right) like a handwritten list — many per row on laptop,
wrapping rows on phone; no grid cards, no one-per-row list. (3) Empty
state: star logo removed, "Be the first name" removed — now "Your name
belongs here". (4) Animation: glide replaced by a premium navy/gold
fountain pen that comes in after Register, page scrolls to the wall,
and the pen WRITES the name into its place (handwriting reveal +
ink underline synced to pen tip, gentle stroke bob, ~1.5–2.3s by name
length), lifts away, soft gold glow/shine settles it. Copy updated
(glide → pen writes). Unchanged: one consent checkbox exact text,
simple names only, no initials/labels/crown/numbers, no autocomplete,
API/data/SQL/logic untouched. Reduced-motion: scroll + highlight only.

**v6 (27 Dec 2026, Prince's call): 10/10 professional & clean whole-page
polish.** Visual only — no logic/API/data/SQL change, exact consent text,
one checkbox, simple names only, v5 no-flip glide kept. Design system
tightened (spacing/type/radius/shadows, warm wash background, focus-visible
rings, reduced-motion), hero trust pills, premium form (48px inputs, 16px
phone text, autocomplete, aria errors, spinner button, consent row states),
wall skeleton loading + premium empty state with register anchor, pill-shaped
equal-height name slots, refined steps/signals/commitments/researcher/footer,
discreet researcher access, metadata/viewport polish.

**v5 (27 Dec 2026, Prince's call): professional, smooth, premium — no flip.**
The roller coaster is gone. After Register and the brief
"You're in, <Name>!", one thin elegant line (blue→gold gradient, soft
glow) draws itself from the form to the person's waiting slot in a
gentle S-curve, and the simple name — clean white pill, navy text,
soft shadow, subtle gold ring — **glides** along it, upright and
readable the whole way (at most a ~6° whisper of tilt, easing to 0;
never loops, never flips, no wheels). Motion is buttery
`easeInOutCubic` over ~2s with a smoothly lerped camera follow.
Landing is a smooth stop exactly in the slot: slot settles 1.04→1,
soft gold glow pulse, ONE expanding ring, a gentle shine sweep and a
few subtle gold particles/sparkles — no confetti blast. Copy now says
"watch your name glide into its place". Everything else unchanged:
simple full name only (no initials, no labels, no crown), one consent
checkbox with exact text, no numbers/counts/cap, phone 1 column,
laptop many names per row, API/data unchanged, no SQL to run.
`prefers-reduced-motion`: scroll + highlight only.

**v4 (27 Dec 2026, superseded by v5): simple name only + roller coaster.**
Wall entries are now JUST the person's full name, centred in a clean
pill — no initials avatar (no "PS"), no "Founder" label, no
"First Founder", no crown. Everyone looks the same; order still puts
the first registrant first. Phone: clean 1-column list. Laptop: grid,
many names in one row (2 from 480px, 3 on `lg`, 4 on `xl`).

The animation is a **roller coaster**: after Register and the brief
"You're in, <Name>!", a glowing track line draws itself from the form
down to the person's waiting (dashed) slot — lift hill, big S-curves,
a full loop-the-loop, final swing — and the simple name pill rides the
track like a coaster car: tilts with the slope (full 360° through the
loop), slow on climbs, fast on drops, braking into the slot while the
page scrolls following the ride. Landing is the crazy moment: the name
stops exactly in its slot, track fades, confetti + sparkle explosion,
expanding glow rings, slot bounce-pop and a gold shine sweep, then it
settles clean. Total ride ~2.5s. JS `requestAnimationFrame` +
SVG `getPointAtLength`, document-coordinate overlay via portal, no new
deps. `prefers-reduced-motion`: scroll + highlight + celebration only.
One consent checkbox, exact consent text, no numbers/counts/cap,
API/data unchanged, no SQL to run.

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
- **Simple full name only, no numbers.** No Founding-30 limit, no
  progress bar, no spots left, no Hero numbers, no medals/ranks, no
  initials, no labels anywhere in the UI (v4).
- **Smooth glide animation (v5, JS/CSS only, no new deps).** See the
  v5 note at the top. If the wall fetch fails, the thank-you screen
  still shows and the name is added optimistically, then reconciled
  with the server list.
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
   on this wall" → register → "You're in!" → your name glides smoothly
   along the line and settles into the wall. (Test registration is a real
   row; deleting it in /admin removes it from the wall.)
4. **Then invite people** with the simple message.

## Privacy notes

- Public: full name only, covered by the consent checkbox text.
- Never public: email, device/behaviour signals, IP hash.
- To remove someone from the wall: in Supabase SQL Editor run
  `update public.registrations set show_on_wall = false where email = '...';`
