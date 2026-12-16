-- Global billing: Stripe subscriptions for customers outside India (Razorpay stays for India).
-- Additive only. Run BEFORE deploying the backend that uses it.

alter table public.profiles
  add column if not exists stripe_customer_id text,
  add column if not exists stripe_subscription_id text;

create index if not exists profiles_stripe_subscription_idx
  on public.profiles (stripe_subscription_id) where stripe_subscription_id is not null;

-- Applies one paid Stripe invoice (idempotent by invoice id): Pro plan, balance reset (no rollover).
create or replace function public.grant_credits_stripe(
  p_payment_id text, p_subscription_id text, p_customer_id text, p_user_id uuid, p_credits integer
)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  target uuid;
begin
  select id into target from profiles
    where case when p_user_id is null then stripe_subscription_id = p_subscription_id else id = p_user_id end
    for update;
  if not found then
    return false;
  end if;
  insert into credit_grants (payment_id, user_id) values (p_payment_id, target) on conflict do nothing;
  if not found then
    return false; -- this invoice was already applied
  end if;
  update profiles
    set plan = 'pro', credits = p_credits, stripe_subscription_id = p_subscription_id,
        stripe_customer_id = coalesce(p_customer_id, stripe_customer_id)
    where id = target;
  return true;
end;
$$;

revoke execute on function public.grant_credits_stripe(text, text, text, uuid, integer) from public, anon, authenticated;
grant execute on function public.grant_credits_stripe(text, text, text, uuid, integer) to service_role;
