# Worklog
1. `npm install`
2. In the Supabase SQL Editor, run `supabase/migrations/001_init.sql` once.
3. In Supabase Authentication > URL Configuration, set your site URL and add `http://localhost:5173` as a redirect.
4. Optional: copy `.env.example` to `.env` to override the project in `src/lib/supabase.ts`.
5. `npm run dev` (local), `npm test`, `npm run build` (output in `dist`).
6. Deploy on Vercel or Netlify: import the repo, build `npm run build`, output `dist`.
7. Open the site, choose Create account, confirm the email.
8. Install: use the browser's Install app or Add to Home Screen.

Saving needs a connection; there is no offline queue yet. A running timer is stored in the database, so it survives refreshes.
Manual entry uses the device's timezone; reports use the timezone in Settings.
