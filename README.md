# YouTube AI-Genie

Paste a YouTube link → summary, notes, LinkedIn/blog post, and a chat with the video.
Free: 3 new videos/day (videos ≤ 60 min). Pro: ₹299/month via Razorpay.

Stack: Next.js 15 (App Router, UI) · TypeScript · Tailwind · **Python FastAPI API (`backend/`)** · Supabase (auth + Postgres + RLS) · Groq `llama-3.3-70b-versatile` · Supadata transcripts · Razorpay Subscriptions · Vercel.

## Structure
```
backend/                 Python FastAPI API  (deploy as its own service)
  app/main.py            app factory, error handlers
  app/routers/           videos, chat, billing (Razorpay), health
  app/services/          llm (Groq), transcript (Supadata), youtube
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
1. **Supabase**: create a project → SQL editor → run `backend/supabase/migrations/0001_init.sql`.
   - Auth → Providers: enable **Google** (Google Cloud OAuth client; redirect URI = the Supabase callback URL shown there). Email magic link is on by default.
   - Auth → URL configuration: Site URL = your domain; add `https://<domain>/auth/callback` and `http://localhost:3000/auth/callback` to Redirect URLs.
   - Copy URL, anon key, service-role key into env.
2. **Transcripts**: create a Supadata account → `TRANSCRIPT_API_KEY`.
3. **Groq**: `GROQ_API_KEY`.
4. **Razorpay (test mode first)**: create a monthly ₹299 Plan → `RAZORPAY_PLAN_ID`; copy `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET`.
   Webhook: URL `https://<domain>/api/razorpay/webhook`, secret = `RAZORPAY_WEBHOOK_SECRET`, events:
   `subscription.activated`, `subscription.charged`, `subscription.cancelled`, `subscription.completed`, `subscription.halted`.
5. **Vercel**: see "Deploy" above; use the Pro plan once payments are live and connect your domain.
6. Test on a phone: sign in → process a video → hit the 3/day limit → pay (test card) → plan becomes Pro.

## Security notes
- `SUPABASE_SERVICE_ROLE_KEY`, `GROQ_API_KEY`, `RAZORPAY_KEY_SECRET`, webhook secret are server-only (used only by the Python API in `backend/` and the frontend `server-only` admin client).
- All writes to `videos`, `outputs`, `usage`, `chats` and `profiles.plan` happen server-side; RLS lets users only read their own rows.
- Limits (3/day free, 60 min max) are enforced in the Python `/api/process` endpoint (`backend/app/routers/videos.py`), not in the UI.
