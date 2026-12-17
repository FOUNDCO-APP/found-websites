alter table public.companies add column if not exists free_trial_days integer, add column if not exists free_trial_reminder_sent_at timestamptz;
