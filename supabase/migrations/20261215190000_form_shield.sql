-- Public form protection (Dec 15): one shared count of website form submissions,
-- so limits hold across every Vercel server (the old per-server memory count did not).
-- Stores a one-way hash of the visitor's IP, never the IP itself. Server-only.

create table if not exists public.form_submission_events (
  id bigserial primary key,
  company_id uuid,
  ip_hash text not null,
  kind text not null,
  created_at timestamptz not null default now()
);

create index if not exists form_submission_events_ip_time on public.form_submission_events (ip_hash, created_at desc);
create index if not exists form_submission_events_time on public.form_submission_events (created_at);
create index if not exists form_submission_events_company_time on public.form_submission_events (company_id, created_at desc);

alter table public.form_submission_events enable row level security;
revoke all on public.form_submission_events from anon, authenticated;
revoke all on sequence public.form_submission_events_id_seq from anon, authenticated;

-- Records one submission and returns the counts the server uses to decide.
create or replace function public.form_shield_hit(p_company_id uuid, p_ip_hash text, p_kind text)
returns table (ip_company_hour int, ip_hour int, company_hour int, company_day int)
language plpgsql
security invoker
set search_path = ''
as $$
begin
  insert into public.form_submission_events (company_id, ip_hash, kind) values (p_company_id, p_ip_hash, p_kind);
  -- Keep the table small: anything older than two days is no longer used.
  delete from public.form_submission_events where created_at < now() - interval '2 days';
  return query
  select
    (select count(*)::int from public.form_submission_events e
      where e.ip_hash = p_ip_hash and e.company_id is not distinct from p_company_id and e.created_at > now() - interval '1 hour'),
    (select count(*)::int from public.form_submission_events e
      where e.ip_hash = p_ip_hash and e.created_at > now() - interval '1 hour'),
    (select count(*)::int from public.form_submission_events e
      where e.company_id = p_company_id and e.created_at > now() - interval '1 hour'),
    (select count(*)::int from public.form_submission_events e
      where e.company_id = p_company_id and e.created_at > now() - interval '1 day');
end;
$$;

revoke all on function public.form_shield_hit(uuid, text, text) from public, anon, authenticated;
grant execute on function public.form_shield_hit(uuid, text, text) to service_role;
