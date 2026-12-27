-- RegTrust — Founders Wall migration
-- ALREADY RUN in production (27 Dec 2026). Prince does NOT need to
-- re-run this for the v2 wall (no checkbox, no numbers, full name):
-- the app reads `full_name` directly server-side with the
-- service_role key, and the `show_on_wall` column already exists.
-- Kept for fresh installs / reference. Safe to re-run (idempotent).
--
-- What it does:
--   1. Adds `show_on_wall` (default false). Every existing row —
--      including old pilot/bot rows — stays false, so no old name can
--      ever appear on the public wall. New genuine public registrations
--      get true from the API route (the single consent checkbox states
--      the full name will be shown publicly on the Founders Wall);
--      lab/bot/duplicate task rows are forced false server-side.
--   2. Adds a partial index so the wall query (on-wall, oldest first)
--      stays fast.
--   3. Creates a public-safe view exposing ONLY full name, in
--      registration order. It is NOT granted to anon/authenticated:
--      the app reads the wall server-side and returns names only.
--      Emails are never exposed. Do not grant this view (or the
--      registrations table) to anon.

alter table public.registrations
  add column if not exists show_on_wall boolean not null default false;

create index if not exists registrations_heroes_wall_idx
  on public.registrations (registered_at asc, id asc)
  where show_on_wall = true;

-- Public-safe shape: full name in registration order (first on top).
-- security_invoker = the view respects the caller's RLS; with RLS on and
-- no policies on registrations, anon/authenticated still get nothing.
create or replace view public.heroes_wall_public
  with (security_invoker = true) as
select
  trim(full_name) as founder_name,
  registered_at
from public.registrations
where show_on_wall = true
order by registered_at asc, id asc;

-- Explicitly keep the public roles out (defence in depth).
revoke all on public.heroes_wall_public from anon, authenticated;
revoke all on public.registrations from anon, authenticated;

-- Verify (optional): should list founders, earliest first.
-- select * from public.heroes_wall_public;
