-- iPhones that get FoundCo push notifications (new leads, orders, bookings).
-- One row per device token. A device belongs to the signed-in person, so it
-- gets alerts for every business that person owns. Server-only (no browser access).
create table if not exists public.push_devices (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,
  platform text not null default 'ios',
  user_id uuid,
  user_email text,
  apns_environment text,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  disabled_at timestamptz
);
create index if not exists push_devices_user_id_idx on public.push_devices (user_id) where disabled_at is null;
create index if not exists push_devices_user_email_idx on public.push_devices (lower(user_email)) where disabled_at is null;
alter table public.push_devices enable row level security;
revoke all on public.push_devices from anon, authenticated;
