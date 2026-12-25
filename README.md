# youtube-bot

Paste a YouTube link → summary, notes, LinkedIn/blog post, an AI-generated image post, and a chat with the video.
Free: 2 videos once per user (≤ 15 min). Pro: ₹299/month via Razorpay, 40 credits (1 credit = 15 min, videos ≤ 60 min).

Stack: Next.js 15 (App Router, UI) · TypeScript · Tailwind · **Python FastAPI API (`backend/`)** · Supabase (auth + Postgres + RLS) · Google Gemini · Supadata transcripts · Razorpay Subscriptions · Vercel.

## Structure
```
backend/                 Python FastAPI API  (deploy as its own service)
  app/main.py            app factory, error handlers
  app/routers/           videos, chat, billing (Razorpay), health
  app/services/          llm (Gemini), transcript (Supadata), youtube
  app/core/              config, db (Supabase), security (auth), errors
  index.py               deployment entrypoint (exposes `app`)
  supabase/migrations/   database schema
  tests/                 pytest
frontend/                Next.js UI  (deploy as its own service)
docs/                    design docs
```
The frontend proxies `/api/*` to the backend (`BACKEND_URL`), so the browser is same-origin and the Razorpay webhook lives on your own domain.

## Local setup
```bash
# backend (terminal 1)
cd backend && cp .env.example .env            # fill in values
python -m venv .venv && .venv/Scripts/activate  # macOS/Linux: source .venv/bin/activate
pip install -r requirements-dev.txt
uvicorn app.main:app --reload --port 8000
pytest                                         # run tests

# frontend (terminal 2)
cd frontend && cp .env.example .env.local      # fill in values
npm install && npm run dev                     # http://localhost:3000
```
The browser sends the Supabase access token as `Authorization: Bearer …` (`frontend/lib/api-client.ts`); the API verifies it with Supabase.

## Deploy (two Vercel projects, same repo)
1. **Backend**: new Vercel project → Root Directory `backend` (FastAPI is auto-detected from `index.py`) → add the variables from `backend/.env.example`. Note its URL. (`backend/Dockerfile` is included if you prefer Railway/Render/Fly.)
2. **Frontend**: new Vercel project → Root Directory `frontend` → add the variables from `frontend/.env.example`, with `BACKEND_URL` = the backend URL from step 1 and `NEXT_PUBLIC_SITE_URL` = your domain.
3. Check `https://<your-domain>/api/health` returns `{"ok":true}`.

## Launch checklist (step 2 + 7 + 8)
1. **Supabase**: create a project → SQL editor → run the files in `backend/supabase/migrations/` in order (`0001` … `0008`). `0008_library_page.sql` must run before the frontend that uses it is deployed, or the dashboard and library show an error. `0004_payments.sql` and `0005_blog_output.sql` (Blog output type) and `0006_image_output.sql` (Image post type + public `post-images` storage bucket) must run before the backend that uses them is deployed.
   - Auth → Providers: enable **Google** (Google Cloud OAuth client; redirect URI = the Supabase callback URL shown there). Email magic link is on by default.
   - Auth → URL configuration: Site URL = your domain; add `https://<domain>/auth/callback` and `http://localhost:3000/auth/callback` to Redirect URLs.
   - Backend env: URL + service-role key. Frontend env: URL + anon key.
2. **Transcripts**: create a Supadata account → `TRANSCRIPT_API_KEY`.
3. **Gemini** (Google AI Studio): `GEMINI_API_KEY`.
4. **Razorpay (test mode first)**: create a monthly ₹299 Plan → `RAZORPAY_PLAN_ID`; copy `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET`.
   Webhook: URL `https://<domain>/api/razorpay/webhook`, secret = `RAZORPAY_WEBHOOK_SECRET`, events:
   `subscription.authenticated`, `subscription.activated`, `subscription.charged`, `subscription.pending`,
   `subscription.halted`, `subscription.cancelled`, `subscription.completed`, `subscription.expired`.
   The API refuses checkout unless the plan is exactly ₹299 / monthly / INR (`PRO_PRICE_INR` in `backend/app/core/config.py`).
5. **Vercel**: see "Deploy" above; use the Pro plan once payments are live and connect your domain.
6. **Turn paid plans on** only when you're ready to charge: set `PAYMENTS_ENABLED=true` on the backend **and** `NEXT_PUBLIC_PAYMENTS_ENABLED=true` on the frontend, then redeploy both. With either off, nobody can start a checkout; existing subscribers can still cancel.
7. Test on a phone: sign in → process 2 videos → get blocked on the third → pay (test card) → 40 credits → cancel.

## Speed
- **Region:** both projects run their functions in Seoul (`icn1` in each `vercel.json`), next to the Supabase database. If you move the database, change these too.
- **Redis (optional):** create an Upstash Redis database and set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` on the backend. The API then caches video details, transcripts and generated outputs. Without them, or if Redis is down, it reads the database.
- **Compression:** Vercel already sends Brotli for the site. If you host the API elsewhere, enable compression at your proxy.

## Global billing (Stripe, outside India)
India pays ₹299 through Razorpay; everyone else pays **US$5/month through Stripe**, chosen by the visitor's country (Vercel's `x-vercel-ip-country`). Until you switch Stripe on, everyone keeps the ₹ flow.
1. Run `backend/supabase/migrations/0007_stripe.sql` (Stripe columns + `grant_credits_stripe`) before deploying the backend.
2. Stripe dashboard: create a Product with a **monthly US$5.00** recurring Price → `STRIPE_PRICE_ID`; API secret key → `STRIPE_SECRET_KEY` (use test mode first).
3. Webhook endpoint `https://<domain>/api/stripe/webhook`, events `checkout.session.completed`, `invoice.paid`, `customer.subscription.updated`, `customer.subscription.deleted` → signing secret = `STRIPE_WEBHOOK_SECRET`.
4. Backend env: `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`, `STRIPE_WEBHOOK_SECRET`, `SITE_URL` (your public domain). Frontend env: `NEXT_PUBLIC_STRIPE_ENABLED=true`. Redeploy both. `PAYMENTS_ENABLED` must also be on.
5. Test with Stripe test card 4242 4242 4242 4242: pay → 40 credits → cancel. The API refuses checkout unless the price is exactly US$5 / monthly (`PRO_PRICE_USD`).

## Payments (how it works)
- `POST /api/razorpay/subscribe` starts (or reuses) the user's Razorpay subscription; only the public key id reaches the browser.
- After checkout, `POST /api/razorpay/verify` checks Razorpay's signature, the subscription owner and the captured ₹299 payment, then grants Pro + 40 credits at once.
- The signed webhook handles renewals, failed renewals (`pending`/`halted`) and the end of a subscription. Every grant is keyed by the Razorpay payment id, and every webhook delivery by its event id, so retries never grant twice.
- `POST /api/razorpay/cancel` cancels at the end of the paid month; the UI shows the end date.
- `backend/tests/test_pricing_parity.py` fails if the prices or credits shown in `frontend/lib` drift from the API's.

## Security notes
- `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `RAZORPAY_KEY_SECRET`, webhook secret are used only by the Python API in `backend/`.
- All writes to `videos`, `outputs`, `usage`, `chats` and `profiles` (plan, credits) happen server-side; RLS lets users only read their own rows.
- Credit and length limits are enforced in the Python `/api/process` endpoint (`backend/app/routers/videos.py`), not in the UI.
