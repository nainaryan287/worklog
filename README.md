# Worklog (GitHub Pages build)

1. Supabase -> SQL Editor -> New query -> paste `supabase_setup.sql` -> Run.
2. Supabase -> Authentication -> URL Configuration: set Site URL (and add a Redirect URL) to your GitHub Pages address, e.g. https://USER.github.io/REPO/
3. (No config needed: the Supabase URL and key are already inside `worklog.js`.)
4. Upload these files to the ROOT of a GitHub repo -> Settings -> Pages -> Deploy from branch (main, / root).

Rules: overlapping timed sessions are counted once per day; duration-only sessions add in full; streaks are computed from days meeting your minimum; the subject chart uses raw session minutes.
Offline: the app shell is cached; adding sessions offline is not supported yet. Calendar, Goals and Analytics (year heatmap, radar, comparisons, CSV export) are included. Goal-completion alerts appear in the app, not as push notifications.
