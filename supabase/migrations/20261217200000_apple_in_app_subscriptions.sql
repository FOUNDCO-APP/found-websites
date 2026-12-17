-- Apple in-app subscriptions (Dec 17, 2026).
-- A business is paid either by card (Stripe) or by Apple, never both.
-- billing_provider is null for card/comp businesses and 'apple' for a plan
-- bought inside the FoundCo iPhone app.
alter table public.companies
  add column if not exists billing_provider text,
  add column if not exists apple_original_transaction_id text,
  add column if not exists apple_product_id text,
  add column if not exists apple_expires_at timestamptz,
  add column if not exists apple_auto_renew boolean,
  add column if not exists apple_environment text;

create unique index if not exists companies_apple_original_transaction_id_key
  on public.companies (apple_original_transaction_id)
  where apple_original_transaction_id is not null;
