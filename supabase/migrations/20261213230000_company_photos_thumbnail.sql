-- Small grid previews for photos (videos use poster_url). Applied live 2026-12-13.
alter table public.company_photos
  add column if not exists thumb_url text,
  add column if not exists thumb_path text,
  add column if not exists preview_failed_at timestamptz;
