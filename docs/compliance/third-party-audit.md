# Third-party services and tracking audit (19 Dec 2026)

Method: searched `frontend/` and `backend/` for analytics/ad/session-replay SDKs, `<script>` injection, cookie and storage use, and outbound hosts; read `package.json` / `requirements.txt`.

## Result
No analytics, advertising, pixel, session-replay or A/B-testing SDK is installed or loaded. Fonts use `next/font` (self-hosted at build, no request to Google Fonts at runtime).

| Service | Where | Data it gets | Loaded when | Disclosed in |
|---|---|---|---|---|
| Supabase | auth, DB, storage (`lib/supabase/*`, backend) | email, profile, library, chats, outputs; sets the essential session cookie | always | Privacy, Cookies |
| Vercel | hosting, `x-vercel-ip-country` header for billing region | IP / request logs; country is read per request, not stored | always | Privacy |
| Google Sign-in | `login-form.tsx` | email, name, picture | only after "Continue with Google" | Privacy, Cookies |
| Google Gemini | `backend/app/services/llm.py` | transcript text, chat messages | on generation | Privacy |
| Supadata | `backend/app/services/transcript.py` | public video link | on processing | Privacy |
| Razorpay | `subscribe-button.tsx` loads `checkout.razorpay.com` | payment details (theirs), email | only after pressing Subscribe | Privacy, Cookies |
| Stripe | redirect to Stripe Checkout | payment details (theirs), email | only after pressing Subscribe | Privacy |
| YouTube thumbnails | `video-thumb.tsx` (`i.ytimg.com`) | visitor IP; no cookies | on library/dashboard/video pages | Privacy, Cookies |
| YouTube player | `video-workspace.tsx` (`youtube-nocookie.com`) | IP, Google cookies | **only after consent** and a click | Privacy, Cookies, banner |

## Browser storage
| Key | Category | Gate |
|---|---|---|
| Supabase `sb-…-auth-token` cookie | essential | none (needed to sign in) |
| `genie.consent` | essential (stores the choice) | none |
| `genie.sidebar` | preferences | consent; deleted on withdrawal |

## Follow-ups for the owner
- Confirm Google's Gemini API data-use terms for your tier (paid vs free tier differ on whether prompts may be used to improve Google products). The privacy policy currently only says what is sent, not Google's retention.
- Account deletion and data export are handled by email (`SUPPORT_EMAIL`). A self-service endpoint (delete Supabase auth user + cancel provider subscription) would be better.
- Set `NEXT_PUBLIC_SUPPORT_EMAIL` and `NEXT_PUBLIC_BUSINESS_NAME` in production; the fallback `support@example.com` is a placeholder and appears in every policy.
- If you add analytics later, add it as a new consent category in `lib/consent.ts` and load it only when that category is true.
