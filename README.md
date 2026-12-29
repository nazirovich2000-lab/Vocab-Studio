# SAT Vocab Studio

Flashcards, roadmap, reading passages with quizzes, grammar drills and 60-second sprint games.
Static website (React + Vite). Content lives in `src/data/*.json`; progress is saved in the browser, and
signed-in users sync their streak through Supabase.

## Run locally
```bash
npm install
cp .env.example .env.local   # add your Supabase anon key
npm run dev                  # http://localhost:3000
```

## Deploy (GitHub Pages)
1. Repo **Settings → Pages → Source: GitHub Actions**.
2. Repo **Settings → Secrets and variables → Actions → New repository secret**: name `VITE_SUPABASE_ANON_KEY`, value = anon/public key from Supabase (Project Settings → API).
3. Push to `main`. The workflow builds and publishes the site.

## Google sign-in checklist
- Supabase → Authentication → Providers → Google: enabled, with Client ID and Secret from Google Cloud.
- Google Cloud → OAuth client (Web): Authorized redirect URI `https://hkgtojaobulpahmnzaik.supabase.co/auth/v1/callback`; Authorized JavaScript origins `https://www.vocabstudio.live`.
- Google Cloud → OAuth consent screen: set **Publishing status = In production** (otherwise only listed test users can sign in).
- Supabase → Authentication → URL Configuration: Site URL `https://www.vocabstudio.live`; Redirect URLs: `https://www.vocabstudio.live/**` and `https://vocabstudio.live/**`.
- Test on the live site, not inside the AI Studio preview (Google blocks sign-in inside embedded frames).

## Creator dashboard (owner only)
- Open `https://www.vocabstudio.live/creator` (also `/#/creator`). Sign in with the owner Google account `nazirovich2000@gmail.com`.
- Sections: Overview, Messages (private inbox), Settings. Website Analytics, User Activity, Content Management and Reports are marked "Coming soon" and show no invented data.
- Visitors send feedback with the floating **Send Feedback** button (no account needed). Messages are stored only in Supabase, never emailed.
- Security: the database (Row Level Security in `supabase/schema.sql`) lets visitors INSERT only; only the verified owner email can read, update or delete. The page itself is static, so it shows nothing without the owner session.
- To change the owner, edit `public.is_owner()` in `supabase/schema.sql` and `OWNER_EMAIL` in `src/lib/supabase.ts`.

## Welcome page and sign-up
- New visitors see the welcome page first (`#/welcome`), then **Get Started** opens registration (`#/register`) and **Sign In** opens `#/signin`. Both use the same Google sign-in (Supabase), so there is no second authentication system.
- Signed-in users go straight to the app and never see the welcome or registration pages again. Sessions are re-checked with the auth server on load; revoked sessions are signed out.
- `src/lib/welcomeRoute.ts`: set `ALLOW_GUEST_ACCESS = false` to require an account (hides "Continue without an account").
