-- Still picture for each video, shown in photo grids instead of playing the video.
alter table public.company_photos add column if not exists poster_url text;
alter table public.company_photos add column if not exists poster_path text;
