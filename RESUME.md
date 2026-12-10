# RESUME — pick up here next session

Last updated: 10 Dec 2026. Read `HANDOFF.md` for rules, stack and how to run.

## Links
- Live site (GitHub Pages, branch `gh-pages`): https://yeshwanthkumardomala.github.io/jnv-frams/
  - If it shows 404: repo **Settings → Pages → Deploy from a branch → `gh-pages` / root → Save**, wait 1–2 minutes.
- Test sign-in: any staff ID (e.g. `RR-PRN01` principal, `RR-ADM01` IT administrator, `RR-TGT01` house master, `RR-CK01` cook). Password `123456` (never pre-filled).

## Done so far
**Base platform**
- Mail-client style workspace (folders | list | reading pane), role-based apps, Ctrl K search + quick actions, light/dark, 6 colour palettes, text size, compact mode, reduced motion.
- 44 staff with own staff IDs (incl. new `RR-ADM01` IT Administrator with access to everything).
- 431 students: 323 from the owner's Level-2 sheet (grades 6–9, sections A/B, gender) + 108 sample seniors (grades 10–12). Houses spread evenly.
- Every change is logged (Audit) with who/when; offline outbox with retry/discard.

**Apps**: Home (My day), Desk (approvals, notices with password confirmation, date filters, reminders), Duties (20 duty types, SOP checklists, sign with password, review, swaps, handover, day timeline, photo evidence with location, Excel export), MOD register, Staff room (chat, photos, session reports), People (gender/section/house/status filters, photos, ID cards, Excel import/export), Attendance (periods, QR scan, monthly register), Hostel (7 roll-call sessions, card scan), Passes (gate scan, guardian photo check), Health, Mess (card scan per meal, special diets), ID cards (3 designs, print sheet, missing photos), Academics (marks, **Level-2 assessment view** with class/part/gender averages + export), Careers (interest check, saved, compare, add career), Programmes, Community (albums with photos), Calendar, Tasks, Timetable, Staff desk, Reports (filters + Inspection pack Excel), Audit (filters + export), Settings (appearance, install as app, academic-year rollover, school profile).
- Sign-in: keep me signed in, forgot password note, lock after 5 wrong tries, help/privacy.
- Installable phone app (manifest + offline cache).

**Done in code but not yet visible in the menu (finish next):**
- Store support for: `admin` role (sees all apps, all permissions), per-person own passwords (salted SHA-256, `src/lib/sha256.ts`, verified), locked/closed accounts, permission overrides (`d.permOverrides`), app-access overrides (`d.appOverrides`), "view as" another person (read-only, banner "Back to my account").

## Next steps, in order
1. **Super admin console** — new file `src/apps/Admin.tsx`, add `{ id: 'admin', label: 'Super admin', icon: 'shield', group: 'Oversight', roles: ['admin','principal'] }` to `APPS` in `Shell.tsx` and to `VIEWS` in `app/page.tsx`. Tabs:
   - Command centre: headcount, roll calls today per house/session, duties today by status, meals served, passes out, health room, alerts.
   - Users & logins: table with role select, Active/Locked/Left, password state (common/own/must change), Reset password (delete `passwords[id]`, set `mustChange[id]`), View as, Add staff.
   - Permissions: grid of PERMS × roles writing `d.permOverrides`.
   - App access: grid of APPS × roles writing `d.appOverrides`.
   - Security: who has own password, locked accounts, `Accounts` audit entries.
   - Plus: blocking "Set your own password" dialog in Shell when `d.mustChange[realMe.id]`; "Change my password" panel in Settings (uses `setOwnPassword`).
2. **RFID attendance page** — `src/apps/Rfid.tsx`, APPS id `rfid`:
   - Inputs: USB RFID reader (keyboard-wedge: types card UID + Enter into a focused field), Web Serial (ESP32 + RC522 sending one UID per line, 115200 baud), and a simulator (tap sample cards).
   - Card enrolment: pick student → tap card → store `d.rfid[uid] = studentId`; seed sample UIDs for a few classes.
   - Mark: choose Class attendance (class + period) or Hostel roll call (house + session); each tap marks Present, ignores repeat taps for 10 s, alerts on unknown cards, live log, missing list, submit.
   - Sample firmware: `hardware/esp32-rc522/esp32-rc522.ino` + wiring table in `hardware/README.md` (RC522: SDA→GPIO5, SCK→18, MOSI→23, MISO→19, RST→22, 3.3V, GND).
3. **Front-end upgrades (no backend needed)**: emergency muster / lockdown, maintenance tickets, visitor log with photo, medicine stock with expiry, mess menu planner + ration by strength, library issue/return, early-warning list (attendance + marks + health).
4. **Backend (needs owner)**: Supabase (auth, database with row-level security, storage for photos, realtime), Vercel hosting. Then parent portal + WhatsApp/SMS gate alerts, RFID gateway to the database, face recognition (owner's repo), Telugu/Hindi UI.
5. Re-run the headless test (`scratchpad` script logic: sign-in, lockout, all apps render, palette actions, notice confirm, import, timeline, role limits, mobile width) and publish `out/` to `gh-pages`.

## What the owner needs to provide
- **Vercel**: in Claude, Settings → Connectors → connect Vercel (or create the project in the Vercel dashboard from this repo; framework Next.js, output is static).
- **Supabase**: create a project, then share the Project URL and anon key (the service key goes only into Vercel environment variables, never in chat or code).
- **GitHub**: pushing works from Claude already. If a session can't push, reconnect GitHub under claude.ai Settings → Connectors.

## Publishing steps (for whoever resumes)
```
npx next build
# copy out/ into the gh-pages worktree (git worktree add ../ghp gh-pages), add .nojekyll, commit, push
```
