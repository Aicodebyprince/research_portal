-- RegTrust — Registration Behavior Portal: Supabase schema
-- Run once in Supabase Dashboard → SQL Editor → New query → Run.
-- Table: one row per registration. All access is server-side only
-- (service_role key in Next.js API routes). No public/anon access.

create table if not exists public.registrations (
  id                    uuid primary key default gen_random_uuid(),
  full_name             text not null,
  email                 text not null,
  email_domain          text,          -- derived server-side (ML feature)
  is_disposable_email   boolean not null default false,
  consent_given         boolean not null default true,
  show_on_wall          boolean not null default false, -- full name on public Founders Wall (genuine public rows; consent checkbox covers it)
  study_task            text,          -- optional: assigned task for lab studies
  label                 text,          -- GENUINE_USER | BOT_USER | DUPLICATE_USER | SUSPICIOUS_USER | null (unlabelled)
  registered_at         timestamptz not null default now(),

  -- behavioural
  typing_speed_wpm      numeric,
  dwell_time            numeric,
  flight_time           numeric,
  hesitation_time       numeric,
  backspace_count       integer not null default 0,
  keypress_count        integer not null default 0,
  paste_events          integer not null default 0,
  typing_duration_ms    numeric not null default 0,
  correction_ratio      numeric not null default 0,
  copy_paste_ratio      numeric not null default 0,
  typing_variance       numeric,
  mouse_move_count      integer not null default 0,
  mouse_distance        numeric not null default 0,
  click_count           integer not null default 0,
  double_click_count    integer not null default 0,
  abnormal_click_rate   numeric not null default 0,
  scroll_count          integer not null default 0,
  scroll_distance       numeric not null default 0,
  mouse_velocity        numeric,
  mouse_acceleration    numeric,
  form_completion_time_ms numeric not null default 0,
  idle_time_ms          numeric not null default 0,
  tab_switch_count      integer not null default 0,
  focus_change_count    integer not null default 0,

  -- device
  browser               text,
  browser_version       text,
  operating_system      text,
  screen_resolution     text,
  timezone              text,
  language              text,
  platform              text,
  hardware_concurrency  integer,
  device_memory         numeric,
  touch_support         boolean not null default false,
  user_agent            text,
  canvas_fingerprint    text,
  webgl_fingerprint     text,
  gpu_family            text,
  webdriver_detected    boolean not null default false,
  headless_browser      boolean not null default false,
  browser_plugins_count integer not null default 0,
  cookies_enabled       boolean not null default false,
  local_storage_enabled boolean not null default false,
  session_storage_enabled boolean not null default false,
  incognito_detected    boolean not null default false,

  -- network (IP stored hashed only — never raw)
  ip_hash               text,
  country               text,
  region                text,
  city                  text
);

create index if not exists registrations_registered_at_idx
  on public.registrations (registered_at desc);
create index if not exists registrations_label_idx
  on public.registrations (label);
create index if not exists registrations_email_domain_idx
  on public.registrations (email_domain);

-- ── Upgrades for existing deployments (run once if upgrading) ──────
alter table public.registrations add column if not exists typing_variance numeric;
alter table public.registrations add column if not exists gpu_family text;
-- Founding Heroes wall: see supabase/heroes_wall.sql for the full migration
-- (opt-in column + index + public-safe view). Existing rows default to
-- false, so old/pilot names never appear on the wall.
alter table public.registrations add column if not exists show_on_wall boolean not null default false;
create index if not exists registrations_heroes_wall_idx
  on public.registrations (registered_at asc, id asc)
  where show_on_wall = true;

-- Lock the table down: only the server (service_role) can read/write.
-- Row Level Security ON with no policies = anon/authenticated get nothing.
alter table public.registrations enable row level security;
