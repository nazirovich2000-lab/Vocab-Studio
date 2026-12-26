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
