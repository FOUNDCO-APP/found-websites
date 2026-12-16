-- Estimate story: what the job is, measurements, a photos switch, and a customer-facing description per work line.
alter table public.estimates add column if not exists scope text, add column if not exists measurements text, add column if not exists show_photos boolean not null default true;
alter table public.estimate_line_items add column if not exists detail text;
