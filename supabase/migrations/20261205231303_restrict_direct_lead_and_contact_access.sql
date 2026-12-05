set local lock_timeout = '5s';

drop policy if exists "Public can submit leads" on public.leads;
revoke insert on table public.leads from public, anon, authenticated;

alter policy "service role full access" on public.contacts to service_role;
revoke all privileges on table public.contacts from public, anon, authenticated;
