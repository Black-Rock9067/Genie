# Credits + subscription pricing — design

Revised 2026-12-07.

## Intent
3 free videos per user per day costs real money (transcript API + LLM) and earns nothing. Replace it with 2 free videos, once, for each new user. After that the user subscribes. Pro includes a fixed number of credits per month, so no user can cost more than a known amount.

## Goals
- A new user gets 2 free videos, one time. No daily reset.
- Pro (Rs 299/month) is the only way to get more.
- Sign in, process, read outputs, chat, subscribe and cancel all work end to end.

## Non-goals
Top-up packs (add later if users run out), annual plans, coupons, automated refunds, charging for chat or outputs, team plans, credit rollover, videos over 60 minutes.

## Anti-goals
- Processed output without a credit being deducted.
- Double charging, or double granting on webhook retries.
- Charging when the transcript fetch fails.

## Approaches
- Credit packs only: guaranteed margin, no recurring income.
- Unlimited subscription (current code): easy to sell, but one heavy user can cost more than they pay.
- **Subscription with monthly credits (chosen by owner):** recurring income, capped cost.

## Rules
Numbers other than "2 free, once" and "subscribe after" are proposals. Check them against real Supadata and Groq costs before launch.

| | Free | Pro |
|---|---|---|
| Credits | 2, once at signup | 40, reset on each successful charge |
| Longest video | 15 minutes | 60 minutes |
| Cost per video | 1 credit | `ceil(minutes / 15)`, so 1 to 4 |

- Re-opening an already processed video is free.
- Cancelled, halted, completed or expired subscription: plan becomes free, credits become 0.
- Processed videos stay readable and chattable at 0 credits. The daily chat cap stays as an abuse guard.
- Rules live in `backend/app/core/config.py`; `frontend/lib/limits.ts` mirrors them for display.

## Data (`backend/supabase/migrations/0002_credits.sql`)
- `profiles.credits int not null default 2 check (credits >= 0)`. Existing Pro rows get 40.
- `credit_grants(payment_id text primary key, user_id, created_at)`, RLS on, no client access.
- Service-role-only SQL functions, each one transaction:
  - spend: lock the profile row; if this user already has a `usage` row for the video, charge nothing; else check the balance, deduct, insert `usage`.
  - grant: insert the payment id; only if it is new, set plan = pro and credits = 40.

## Server flow (`/api/process`)
1. Parse the link, look up the cache. Already processed by this user: return it, free.
2. Balance is 0: reject before any paid call.
3. Fetch and cache the transcript. Failure means no charge.
4. Reject if over the plan's length limit. Otherwise compute the cost and call spend.

Errors: `INSUFFICIENT_CREDITS` (402), `UPGRADE_REQUIRED` (free user, video over 15 minutes).

## Payments
- Credits are granted only on `subscription.charged`, keyed by the payment id, from the signature-verified webhook. `subscription.activated` does not grant.
- New `POST /api/razorpay/cancel`: cancel at the end of the billing cycle. The pricing page promises "Cancel anytime" but there is no way to do it today.

## UI and copy
- Dashboard and header show the credit balance.
- Out of credits: free users see "Upgrade to Pro"; Pro users see that credits renew on the next charge.
- Pro users get a "Cancel subscription" button.
- Update pricing cards, landing page, terms and README. Remove "per day" and "unlimited".

## Setup needed (not code)
- The Supabase project in `backend/.env` no longer resolves: create a new one and run both migrations.
- Create `frontend/.env.local`.
- Owner supplies a valid Groq key, Razorpay test key and secret, plan id and webhook secret. The transcript key is untested.

## Verification
- Tests: spend (no double charge, no negative balance), grant (webhook replay), plan length limits, webhook signature.
- Manual: sign in, process 2 videos, get blocked on the third, pay with a test card, see 40 credits, cancel.

## Risks
- A free user can repeatedly submit new long videos: we pay for the transcript and they are not charged. Accepted for launch; watch Supadata usage.
- Extra accounts give extra free videos. Accepted, limited by the 15 minute cap.

## Left to the builder
Exact SQL, component layout, copy.
