-- Let test/demo businesses' public pages load again (December 12).
-- The December 5 spam containment also hid test businesses from public reads,
-- so demo sites and project share links returned 404. Only these two read
-- rules change. Still locked from December 5: public bookings insert, direct
-- photo/album access, lead/contact access. Test-business form submissions and
-- lead emails stay blocked in app code; test sites stay noindex.
set local lock_timeout = '5s';

alter policy "Public can view active companies" on public.companies
  using (active is true and retired_at is null);

alter policy "Public can view published website configs" on public.website_config
  using (
    published is true and exists (
      select 1 from public.companies as company
      where company.id = website_config.company_id
        and company.active is true and company.retired_at is null
    )
  );
