set local lock_timeout = '5s';

alter policy "Public can view active companies" on public.companies
  using (active is true and is_test is false and account_kind is distinct from 'test' and retired_at is null);

alter policy "Public can view published website configs" on public.website_config
  using (
    published is true and exists (
      select 1 from public.companies as company
      where company.id = website_config.company_id
        and company.active is true and company.is_test is false
        and company.account_kind is distinct from 'test' and company.retired_at is null
    )
  );

drop policy if exists anyone_can_book on public.bookings;
revoke insert on table public.bookings from public, anon;

alter policy "service role full access" on public.company_photos to service_role;
alter policy "service role full access" on public.photo_albums to service_role;
revoke all privileges on table public.company_photos, public.photo_albums from public, anon, authenticated;
