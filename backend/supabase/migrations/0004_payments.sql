-- Production payments: subscription state on the profile and a webhook event log. Run after
-- 0003_lessons.sql and BEFORE deploying the backend that reads these columns. Additive only.

alter table public.profiles
  add column if not exists subscription_status text,           -- Razorpay status: created, active, pending, halted, cancelled...
  add column if not exists cancel_at_period_end boolean not null default false,
  add column if not exists current_period_end timestamptz;     -- when the paid month ends / renews

create index if not exists profiles_razorpay_subscription_idx
  on public.profiles (razorpay_subscription_id) where razorpay_subscription_id is not null;

-- One row per Razorpay webhook delivery that was applied, so retries are applied once.
-- Ids only: no card, UPI, email or phone details are stored. No client access.
create table if not exists public.payment_events (
  event_id text primary key,
  event text not null,
  subscription_id text,
  payment_id text,
  received_at timestamptz not null default now()
);
alter table public.payment_events enable row level security;
