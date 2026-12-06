-- Credits: 2 free videos once per new user, then a monthly Pro subscription. Run after 0001_init.sql.

alter table public.profiles add column credits integer not null default 2 check (credits >= 0);
update public.profiles set credits = 40 where plan = 'pro';

-- Accounts created before the signup trigger existed get a profile too.
insert into public.profiles (id, email) select id, email from auth.users on conflict (id) do nothing;

-- One row per Razorpay payment, so a repeated webhook never grants twice. No client access.
create table public.credit_grants (
  payment_id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.credit_grants enable row level security;

-- Charges for a video and records it, in one transaction. The row lock stops two requests
-- from spending the same credit. Returns false when the balance is too low.
create or replace function public.spend_credits(p_user_id uuid, p_video_id text, p_cost integer)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  balance integer;
begin
  select credits into balance from profiles where id = p_user_id for update;
  if not found then
    return false;
  end if;
  if exists (select 1 from usage where user_id = p_user_id and video_id = p_video_id) then
    return true; -- already paid for
  end if;
  if balance < p_cost then
    return false;
  end if;
  update profiles set credits = credits - p_cost where id = p_user_id;
  insert into usage (user_id, video_id) values (p_user_id, p_video_id);
  return true;
end;
$$;

-- Applies one successful subscription charge: Pro plan, balance reset (no rollover).
create or replace function public.grant_credits(
  p_payment_id text, p_subscription_id text, p_user_id uuid, p_credits integer
)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  target uuid;
begin
  select id into target from profiles
    where case when p_user_id is null then razorpay_subscription_id = p_subscription_id else id = p_user_id end
    for update;
  if not found then
    return false;
  end if;
  insert into credit_grants (payment_id, user_id) values (p_payment_id, target) on conflict do nothing;
  if not found then
    return false; -- this payment was already applied
  end if;
  update profiles set plan = 'pro', credits = p_credits, razorpay_subscription_id = p_subscription_id
    where id = target;
  return true;
end;
$$;

revoke execute on function public.spend_credits(uuid, text, integer) from public, anon, authenticated;
revoke execute on function public.grant_credits(text, text, uuid, integer) from public, anon, authenticated;
grant execute on function public.spend_credits(uuid, text, integer) to service_role;
grant execute on function public.grant_credits(text, text, uuid, integer) to service_role;

-- The signup trigger function is not meant to be called through the API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
