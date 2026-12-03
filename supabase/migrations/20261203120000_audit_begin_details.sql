-- "Before we begin" page: first name, the optional updates tick-box and the consent tick-box.
-- Apply before deploying the application that sends them; it is additive and safe to re-run.
-- marketing_opt_in stays null for audits started before this page ("not recorded").
alter table public.anonymous_sessions
  add column if not exists first_name text check (first_name is null or char_length(first_name) between 1 and 100),
  add column if not exists marketing_opt_in boolean,
  add column if not exists consented_at timestamptz;
