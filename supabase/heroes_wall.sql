-- RegTrust — Founding Heroes wall migration
-- Run ONCE in Supabase Dashboard → SQL Editor → New query → Run.
-- Safe to re-run (idempotent). Does not change any existing data,
-- labels, or export columns.
--
-- What it does:
--   1. Adds `show_on_wall` (opt-in, default false). Every existing row —
--      including the old pilot/bot rows — stays false, so no old name
--      can ever appear on the public wall. Only new registrants who tick
--      "Show my first name on the Heroes Wall" get true.
--   2. Adds a partial index so the wall query (opted-in, oldest first)
--      stays fast.
--   3. Creates a public-safe view exposing ONLY first name + rank.
--      It is NOT granted to anon/authenticated: the app reads the wall
--      server-side with the service_role key and returns first names
--      only. Emails/full names are never exposed. Do not grant this
--      view (or the registrations table) to anon.

alter table public.registrations
  add column if not exists show_on_wall boolean not null default false;

create index if not exists registrations_heroes_wall_idx
  on public.registrations (registered_at asc, id asc)
  where show_on_wall = true;

-- Public-safe shape: first name + rank in registration order (#1 = first).
-- security_invoker = the view respects the caller's RLS; with RLS on and
-- no policies on registrations, anon/authenticated still get nothing.
create or replace view public.heroes_wall_public
  with (security_invoker = true) as
select
  row_number() over (order by registered_at asc, id asc) as hero_rank,
  split_part(trim(full_name), ' ', 1) as first_name,
  registered_at
from public.registrations
where show_on_wall = true;

-- Explicitly keep the public roles out (defence in depth).
revoke all on public.heroes_wall_public from anon, authenticated;
revoke all on public.registrations from anon, authenticated;

-- Verify (optional): should list only opted-in supporters, #1 first.
-- select * from public.heroes_wall_public order by hero_rank;
