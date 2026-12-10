# Nivas · JNV Rangareddy — handoff notes

Read this first when resuming work (by a person or by Claude). It records what the owner asked for, the rules, what is done and what is next.

## Owner's rules
- Single school only: **Jawahar Navodaya Vidyalaya, Rangareddy (JNV RR)**. No other schools.
- **Plan first, then build.** Do not build, push or deploy without the owner's go-ahead.
- Own design. Never copy the look or code of the reference site it was inspired by, and never name or link it in the app.
- Do not show the GitHub link anywhere on the site.
- Common password for every account is `123456` (test only). It must never be pre-filled on the sign-in page. In the real version each person sets their own.
- South Indian names; Navodaya houses Aravali, Nilgiri, Shivalik, Udaygiri.
- Staff and student names in the code are sample data (owner confirmed), so they may be used freely.
- Push to `main` regularly (about every 10 minutes of work) so nothing is lost.

## How to run
```
npm install
npm run dev          # http://localhost:3000
npx next build       # static export to ./out
```
Published build lives on branch `gh-pages` (contents of `out/`).
Live link (after GitHub Pages is switched on: Settings → Pages → `gh-pages` / root):
https://yeshwanthkumardomala.github.io/jnv-frams/

## Stack
Next.js 15 (App Router, static export), React 19, TypeScript. No backend yet: all data is kept in the browser (localStorage key `nivas-jnvrr-v6`). ExcelJS for Excel import/export, `qrcode` for ID-card QR codes, Web Crypto SHA-256 for card tokens.

Key files:
- `src/lib/data.ts` — data model, roles, permissions, seed data
- `src/lib/roster.ts` — the 43 staff and their posts
- `src/lib/students.ts` — the 323 students (grades 6–9) from the owner's sheet
- `src/lib/store.tsx` — state, sign-in, permissions, offline outbox
- `src/components/Shell.tsx` — app bar, app launcher, search/actions palette
- `src/apps/*.tsx` — one file per app

## Status
See `RESUME_REPORT.md` for the full list of what is done, what is pending and what needs the owner.

## Waiting on the owner
- Supabase project (URL + anon key, later the service key in Vercel env only) for the real backend.
- Vercel: connect the Vercel connector in Claude (Settings → Connectors) or add the repo in the Vercel dashboard.
- GitHub Pages switch (see above).
