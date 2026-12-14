-- Owner chose to show the business name instead of a logo.
-- Hides "Add your logo" in Edit My Site. Additive, defaults to false.
alter table public.website_config
  add column if not exists logo_name_only boolean not null default false;
