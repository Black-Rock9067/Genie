# YouTube AI-Genie

Paste a YouTube link → summary, notes, LinkedIn/blog post, and a chat with the video.
Free: 3 new videos/day (videos ≤ 60 min). Pro (50/day fair use): ₹299/month via Razorpay.

Stack: **Next.js 15** frontend (UI + Supabase login) · **Python / FastAPI** backend in `backend/` (all `/api/*`) · Supabase (auth + Postgres + RLS) · Groq `llama-3.3-70b-versatile` · Supadata transcripts · Razorpay Subscriptions.

```
frontend (Next.js, Vercel)  --/api/* proxied-->  backend (FastAPI, Docker)  -->  Supabase / Groq / Supadata / Razorpay
backend/app: core (config, auth, errors) · db (PostgREST client) · services (transcript, llm, plans, billing) · api/routes · schemas
```

## Local setup
```bash
# 1. Python API (http://127.0.0.1:8000)
cd backend && python -m venv .venv && .venv/Scripts/pip install -r requirements-dev.txt   # Linux/mac: .venv/bin/pip
cp .env.example .env            # fill in the secrets
.venv/Scripts/python -m pytest  # 26 tests
.venv/Scripts/uvicorn app.main:app --reload

# 2. Frontend (http://localhost:3000)
cd .. && cp .env.example .env.local && npm install && npm run dev
```

## Launch checklist (step 2 + 7 + 8)
1. **Supabase**: create a project → SQL editor → run `supabase/migrations/0001_init.sql`.
   - Auth → Providers: enable **Google** (Google Cloud OAuth client; redirect URI = the Supabase callback URL shown there). Email magic link is on by default.
   - Auth → URL configuration: Site URL = your domain; add `https://<domain>/auth/callback` and `http://localhost:3000/auth/callback` to Redirect URLs.
   - Copy URL, anon key, service-role key into env.
2. **Transcripts**: create a Supadata account → `TRANSCRIPT_API_KEY`.
3. **Groq**: `GROQ_API_KEY`.
4. **Razorpay (test mode first)**: create a monthly ₹299 Plan → `RAZORPAY_PLAN_ID`; copy `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET`.
   Webhook: URL `https://<domain>/api/razorpay/webhook` (proxied to the backend; or point it straight at `<backend url>/api/razorpay/webhook`), secret = `RAZORPAY_WEBHOOK_SECRET`, events:
   `subscription.activated`, `subscription.charged`, `subscription.cancelled`, `subscription.completed`, `subscription.halted`.
5. **Backend**: deploy `backend/` (Dockerfile included) to Railway / Render / Fly. Set the variables from `backend/.env.example` (`APP_ENV=production`). Note its public URL.
6. **Vercel (frontend)**: import the repo, set the variables from `.env.example` incl. `BACKEND_URL=<backend url>`, connect your domain, set `NEXT_PUBLIC_SITE_URL`.
7. Test on a phone: sign in → process a video → hit the 3/day limit → pay (test card) → plan becomes Pro.

## Security notes
- `SUPABASE_SERVICE_ROLE_KEY`, `GROQ_API_KEY`, `RAZORPAY_KEY_SECRET`, webhook secret exist only in the Python backend; the frontend has no secrets besides the public Supabase anon key.
- The backend verifies every request's Supabase access token with Supabase Auth.
- All writes to `videos`, `outputs`, `usage`, `chats` and `profiles.plan` happen server-side; RLS lets users only read their own rows.
- Limits (3/day free, 60 min max) are enforced in `/api/process`, not in the UI.
