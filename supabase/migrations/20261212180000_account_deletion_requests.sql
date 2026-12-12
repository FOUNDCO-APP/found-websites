-- Owner-requested account deletion (App Store guideline 5.1.1(v)).
-- Deleting takes the business offline right away (retired_at), keeps
-- everything for 30 days so signing back in can undo it, then a daily
-- cron erases photos, leads, contacts, estimates and the site.
-- Payment records (billing_*) are kept for taxes; the company row is
-- then reduced to an anonymous stub so those records still point at it.

alter table public.companies
  add column if not exists deletion_requested_at timestamptz,
  add column if not exists deletion_purge_after timestamptz,
  add column if not exists deletion_requested_by uuid,
  add column if not exists deletion_purged_at timestamptz;

create index if not exists companies_deletion_purge_due_idx
  on public.companies (deletion_purge_after)
  where deletion_requested_at is not null and deletion_purged_at is null;
