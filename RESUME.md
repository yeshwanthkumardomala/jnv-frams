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

**Super admin console (done, 10 Dec)** — app `admin`, visible to `RR-ADM01` (IT Administrator) and the principal:
- Command centre (live school tiles, alerts, roll calls, duties running), Users and logins (edit name/post/role/house/status, add account, reset password, View as), Passwords and locks (own-password count, unlock, force everyone to set their own), Permissions grid, App access grid, Edit any record (every list, field by field, add/delete, audit-logged), School and lists, Backup and restore (JSON).
- Everyone can set their own password (Settings → My password; forced dialog when required). Stored as salted SHA-256 hash.

## Next steps, in order
1. **RFID attendance page** — `src/apps/Rfid.tsx`, APPS id `rfid`:
   - Inputs: USB RFID reader (keyboard-wedge: types card UID + Enter into a focused field), Web Serial (ESP32 + RC522 sending one UID per line, 115200 baud), and a simulator (tap sample cards).
   - Card enrolment: pick student → tap card → store `d.rfid[uid] = studentId`; seed sample UIDs for a few classes.
   - Mark: choose Class attendance (class + period) or Hostel roll call (house + session); each tap marks Present, ignores repeat taps for 10 s, alerts on unknown cards, live log, missing list, submit.
   - Sample firmware: `hardware/esp32-rc522/esp32-rc522.ino` + wiring table in `hardware/README.md` (RC522: SDA→GPIO5, SCK→18, MOSI→23, MISO→19, RST→22, 3.3V, GND).
2. **Front-end upgrades (no backend needed)**: emergency muster / lockdown, maintenance tickets, visitor log with photo, medicine stock with expiry, mess menu planner + ration by strength, library issue/return, early-warning list (attendance + marks + health).
3. **Backend (needs owner)**: Supabase (auth, database with row-level security, storage for photos, realtime), Vercel hosting. Then parent portal + WhatsApp/SMS gate alerts, RFID gateway to the database, face recognition (owner's repo), Telugu/Hindi UI.
4. Re-run the headless test (`scratchpad` script logic: sign-in, lockout, all apps render, palette actions, notice confirm, import, timeline, role limits, mobile width) and publish `out/` to `gh-pages`.

## What the owner needs to provide
- **Vercel**: in Claude, Settings → Connectors → connect Vercel (or create the project in the Vercel dashboard from this repo; framework Next.js, output is static).
- **Supabase**: create a project, then share the Project URL and anon key (the service key goes only into Vercel environment variables, never in chat or code).
- **GitHub**: pushing works from Claude already. If a session can't push, reconnect GitHub under claude.ai Settings → Connectors.

## Publishing steps (for whoever resumes)
```
npx next build
# copy out/ into the gh-pages worktree (git worktree add ../ghp gh-pages), add .nojekyll, commit, push
```


## Update: RFID attendance page DONE
- `src/apps/Rfid.tsx` (app id `rfid`): tap and mark (class by period or hostel roll call), cards tab, log. Inputs: USB keyboard reader, ESP32 over Web Serial, simulator.
- Sample firmware and wiring in `hardware/`.
- Admin account renamed to Yeshwanth Robotics (RR-ADM01).
- Still to do: see the balance list in README (maintenance tickets, visitor log, medicine stock, library, early warning, etc.), then backend (Supabase and Vercel).


## Update: second wave of front-end modules DONE
Owner decisions (10 Dec 2026): no SMS/WhatsApp (parents log in on this platform), no AI assistant for now, Phase 4 (hardware, face recognition, biometrics) paused, visible features first and backend afterwards.
- New data lives in `src/lib/more.ts` (seed) with permissions in `MORE_PERMS`. Parent accounts are `d.guardians` (login RR-P####); the store searches staff plus guardians.
- New apps in `src/apps/`: Parent, Beds, Welfare, Emergency, Medical, MessPlan, Maintenance, Visitors, Assets, Library, Classroom, Exams, EarlyWarning, StaffHr, Returns. Shared pieces in `src/components/kit.tsx`.
- `src/lib/i18n.ts`: Telugu and Hindi menu labels (draft, needs a teacher's review).
- Old saved browser data is merged with new seed keys on load, so no reset is needed.
### Next
1. Owner reviews the pages and lists changes.
2. Backend: Supabase schema + RLS, auth with own passwords, storage, realtime, hash-chained audit, then Vercel deploy.
3. Phase 4 only when the owner unpauses it.

## Update: logo, installable app, update prompt
- Logo from the owner's image: `public/logo.png` (full), `public/mark.png` (sidebar), icons and maskable icon in `public/`. Source image is not stored in the repo.
- `npm run build` stamps `public/version.json` and `src/lib/build.ts`; an open app compares them every 5 minutes and on focus and shows "Update now".
- Install: Settings → Install app, or "Install app" on the sign-in page (help text for iPhone, Android, computer).
- The site UI never shows the repository name or link (checked in source; only library notices inside bundled code mention it).

## Backend (Supabase free plan) — status
- Project `nivas-jnvrr` (ref ygbsbdrnqvrdrluwjpji, Mumbai). URL https://ygbsbdrnqvrdrluwjpji.supabase.co ; front end uses ONLY the publishable key (never the service key).
- Done: tables profiles, collection_perms, records, requests, routing_rules, audit_log (SHA-256 chain, immutable, audit_verify()), backups; RLS on all; private `media` bucket; pg_cron `nivas-nightly-backup` 22:00 IST (keeps 14); Edge Function `admin-users` (create/import/reset/status/link/backup/download/restore, Super admin only).
- Login = school ID mapped to `<id>@nivas.school` auth email.
- TODO: first Super admin account (owner chooses password), connect front end (IndexedDB offline store + outbox), board attendance swipe, DP/profile edit, requests inbox, 3 languages, Vercel deploy.
- Done: Class board (src/apps/Board.tsx) — teacher's own login → own class (classOf), swipe cards right/left/up + buttons + undo, RFID wedge taps, monitor mode → "waiting for teacher check" → teacher submits. Board-number binding is still to do.
- Still TODO: DP + profile self-edit/approvals, requests inbox + routing UI, full 3-language text, front-end ↔ Supabase sync, Vercel deploy.
- Done: full 3-language site. `src/components/Translator.tsx` translates every page (text, placeholders, labels) from the dictionaries in `src/lib/dict1.ts`/`dict2.ts` (English ¦ Telugu ¦ Hindi, `{n}` = number, `*` = rest of text). Language is remembered per person (`nivas-lang-<id>`), picker on sign-in and in Settings. Telugu/Hindi fonts bundled (@fontsource); `scripts/fixcss.mjs` fixes font URLs after build. Names, notice bodies and other sample data stay as written (manual per-language notices). Drafts need a teacher's review. To add words: append a line to a dict.
- Done (22:30): developer credit "Developed by Sidya.works" on sign-in, account menu, Settings, README. Account menu (avatar): profile, settings, language, Sign out. Sign-in has "Request an account" (sends a request, Super admin sees it under Admin > Account requests; accounts are still created by the school). Fixed blank content on phones for Admin/Careers/Community/Staff room, tab strip, stat card grid, page header avatar, even bottom bar.

## Latest (demo, help, tour, profile)
- Demo mode pop-up (sign-in), demo banner, no persistence in demo. Help dialog -> Admin "Help reports and change requests". First-time tour per user. Profile: DP, about, emergency name; phone/email/address go to office approval. Admin sets student photos. Parent: Achievements (sample), Report card, Details + password gate for health.
- NOT done: cloud sync to Supabase (schema + edge fn admin-users exist), first Super admin account (must be created by the owner), guest-signup edge function, IndexedDB, te/hi translations of new strings, student login role.

## Update 3 (cloud, guest, Excel/CSV)
- src/lib/cloud.ts (Supabase client, push/pull of `records` rows, guest signup, admin-users calls), src/lib/idb.ts (IndexedDB, persist, storage meter), src/lib/dataio.ts (Excel/CSV export+import, photos excluded).
- Cloud sign-in uses `<login>@nivas.school`. Edge functions: admin-users (create/import/setrole/list/reset/status/link/backup/restore), guest-signup (public, rate limited, creates role `guest`). Guests see only GuestHome.
- NEXT_PUBLIC_REQUIRE_CLOUD=1 (Vercel) disables local test logins; GitHub Pages stays a sandbox with local sample logins.
- Profile self-update trigger blocks role/status changes; prof_read hides profiles from guests/parents.
- Super admin: create the auth user in Supabase dashboard (rr-adm01@nivas.school, own password, auto-confirm) then set profiles.role='admin' (profile row must exist, or ask Claude to insert it after the user exists).
- Not tested from sandbox: any live Supabase call (host blocked). Test on a phone.
- Added: request routing editor (Admin), quiet hours (Settings), cloud help reports in Admin. Later upgrades: student login, parent requests via private requests table, per-role data minimisation on devices.
- Face check-in (staff, test mode): src/apps/Face.tsx, models in public/models, signatures stay on device (not synced, not in Excel). Students off until consent.

## Update: navigation and attendance
- Back button/gesture now steps back through in-app pages (history pushState, Home is the base) instead of closing the app.
- Ribbon buttons no longer squeeze or overlap on phones; the strip scrolls sideways.
- Attendance page has a method strip: Manual, Swipe board, RFID card, Face scan (only shown when the role may open that app). Face check-in is open to all staff roles and the Super admin, not parents or guests.

## Update: IDs, students, face
- New ID codes by department; students sign in as RR-<class><section><roll> (derived accounts, role student, view like the parent page without passes, visiting day or pocket money).
- Supabase: student role in RLS, private `faces` bucket and `face_enrol` table (staff only). Face check-in marks staff or students present with time and period, camera picker, ID number entry.

- Super admin → ID codes and access: ID scheme, department codes, create staff accounts with the next free ID, and a personal app list per person (`userApps`).

- Scanner rewritten: continuous reading, built-in barcode reader or jsQR fallback (works on iOS), precomputed lookup, beep, light and camera flip. Class board has a "Scan ID card" button and a Face scan shortcut. README rewritten.

- Card check: RFID + QR (and camera) must agree within 5 s (Class board and hostel roll call); mismatches are logged. Attendance reports (Attendance reports app) are built when a period, class day or house roll call closes and delivered about 30 minutes later to the class teacher or house master, copy to principal and VP; synced via `attReports` (Supabase collection_perms row added).

- Face check-in: default "ID number + face" (type the ID, the face on camera must match it, with blink or head-turn). RFID and QR pairing stays available for later hardware.

- Visibility: class teacher sees own class, house master own house, principal/VP/office all; Supabase `can_access` enforces it (att read no longer open to wardens/nurse). Sharing: leaders can share any class or all classes (read only), class teacher can share own class (`shares` records). Whole-school statements at set times (`attSchedule`, default 09:30, 13:00, 17:30, 21:30) with Excel and a print layout with signature and stamp spaces. Face check-in simplified: no blink or confirm options; a typed ID must match the face.

- Face enrolment: one-tap automatic 3-sample capture; blink or head-turn check is automatic again (no tick boxes). Attendance shortcuts (Swipe, Enrol face, ID + face, RFID card, QR card) on Home and as a floating button on every page.

- Language review (Dec 2026): greetings now proper (Telugu శుభోదయం / శుభ మధ్యాహ్నం / శుభ సాయంత్రం, Hindi सुप्रभात / शुभ दोपहर / शुभ संध्या) via `Good morning, *` prefix entries in dict3; sign-in errors translated; stale sign-in example ID replaced (RR-ADM01). Whole-site crawl (every app, every role, phone and desktop) checks page errors and overflow. Translations are still machine-assisted: a Telugu/Hindi-speaking teacher should review before real use.

- Face check-in distance: camera asks for 1280x720; detection is two-pass (416 px, then a finer 608 px search for far faces); hints "A little closer" / "Move back a little". Tested with synthetic videos from very far to very close, all recognised. A phone camera cannot focus at 10 cm; about 25 cm to 1 m is the real range.
- Language: greeting is one string so it translates whole (శుభోదయం / सुप्रभात); about 140 more Telugu/Hindi entries (face, attendance, routine, notices).

- Swipe cards attendance (Attendance page tab and Home shortcut): one card per student; drag right = present, left = absent, up = late; buttons, arrow keys and undo. Only class teacher / principal (classAtt) can use it.

- Roll grid (Attendance, default tab): all students shown present; tap = absent, again = late, again = undo; "Confirm and submit" shows counts and names, then marks the rest present and submits at once. Class leader: chosen per class (Attendance, reading pane) and stored in `classLeaders`; that student signs in with their student ID, sees only Attendance for their class, and the class teacher can still correct it. Cloud: `can_access` extended, plus `classLeaders` and `roster` (minimal name/roll/house list kept in sync by admin/principal/VP/office devices) in collection_perms.

- Super admin home (components/AdminHome.tsx, shown on Home only for admin): system health (cloud sync, last backup, accounts, waiting items, Back up now), today (attendance by class, passes, health room), needs-you list, quick actions, recent changes, setup checklist. Cloud counts load only when signed in to the cloud.

- Role-tiered Home: admin = AdminHome only (control + surveillance); principal/VP/office = stats (attendance by class, headcount, needs attention, hostel, activity); warden = hostel + attendance shortcuts; class teacher = own class panel with roll grid, swipe cards and class-leader picker (changeable any time) + shortcuts; staff = my day, today, notices. Attendance shortcuts and floating button only for teacher, warden, gate.

- Student and parent Home (FamilyHome): greeting, My page / My child, latest notices; class leaders also get 'Take class attendance'. No school-wide counts.

## Update: several schools (Rangareddy RR, Medchal MDC)
- Schools are listed in `src/lib/schools.ts` (id, code, name). Every login ID starts with the school code (RR-PR01, MDC-PR01). Super admin `Yesh-05` and commissioner `COM-01` have no school code.
- Roles: `admin` = Super admin (developer, every school, switcher in the top bar); `schooladmin` = school admin and sub admin (`<CODE>-SA01`, `<CODE>-SA02`, same powers inside their own school, treated like admin in the app); `commissioner` = sees only per-school totals (`CommissionerHome`).
- Each school keeps its own data on the device (`dataKey(id)`; Rangareddy keeps `nivas-jnvrr-v6`). `makeSeed(schoolId)` builds sample data for a school. Local sign-in to another school's login switches school automatically.
- Totals for the commissioner: `src/lib/stats.ts` `totalsOf`; each school's principal/office/admin client writes a `schoolStats` record (id = school id).
- Database (applied in Supabase): `schools` table, `school_id` on records/profiles/requests/help_reports/audit_log/face_enrol, new `can_access(..., r_school)`, commissioner only reads `schoolStats`, school admin full access in own school. Edge function `admin-users` v3: school admin can create and manage logins in own school only; developer picks the school.
- Client upserts with `onConflict: 'school_id,collection,id'`. The OLD primary key (id, collection) on `records` must be dropped once this build is live (otherwise the same record id in two schools collides).
- Super admin home now starts with a "Schools" panel (`AdminHome`): a card per school (totals, cloud account count, "Open this school") and a shortcut to create school logins.
- Class leaders are now one boy and one girl per class (`src/lib/leaders.ts`, records `classLeaders` with `g: 'M'|'F'`, id `<cls>-M/F`). `ClassLeaders` panel (Super admin, school admin, principal, VP, office; first 6A and 6B, "Show all classes") lists class teacher + both leaders and lets them be chosen; class teachers choose for their own class on Home and Attendance.
- Home shows a 'Face check-in' card to everyone except Super admin, principal, VP and commissioner (staff, school admin; not students/parents).
- Students can use Face check-in (own face only, no enrol tab). In the cloud their check-in is saved by the database function `self_checkin` (marks only that student, today). `face_enrol` is now keyed (school_id, person_id); students can read only their own enrolled face (`face_read_own`); photos are stored under `<school>/<person>.jpg`.
- Shared previews: Super admin home → "Share a preview" (`SharePreview`) makes a time-limited link `?pass=CODE` (sample data only, role view incl. "Overall view", 1 h to 7 days, stop any time). Visitors can use "Request a preview" on the sign-in page; Super admin approves/declines. DB: `preview_passes`, `preview_requests` (admin-only tables) and three anon-callable functions `preview_check`, `preview_request`, `preview_request_status`. Visitor side: `previewSignIn` in the store, countdown in `DemoBanner`, re-checked every 30 s. The site code itself is still public; a pass only gates the demo experience.
- Later: a packaged app version (the site is already installable as an app on phones).
- 'Share a preview' is now its own page (app id 'share', Super admin only), opened from a Quick action on the Super admin home and from All apps.

## Role rails and data per profile (Dec 2026)
- Left rail is now per role (`PINS` in `Shell.tsx`): office, nurse, gate, teacher, warden, staff, parent, student each pin their own pages; everything else stays in All apps.
- Admin and school admin no longer see the parent page ("My child"); students see "My page".
- Gate no longer gets the attendance shortcuts card; office no longer gets the principal's hostel/headcount/activity panels.
- Updates (bell and Desk) are targeted by role (`roles` on a notification); Needs attention is role-aware (nurse sees health room; class and MOD reminders only for leadership/wardens).
- Role check: sign in as each role in both schools and compare rail and home sections (kept outside the repo).

## Upgrades (Dec 2026)
- Daily digest card on principal and VP Home (`DailyDigest.tsx`) with a one-page printout.
- Inspection pack (Reports, also a Super admin quick action) now has Students, Staff, Maintenance, Assets and a "Left out" sheet (no photos, medical, safeguarding, money, guardian contacts, passwords).
- Usage report (`UsagePanel.tsx`, `usage.ts`): Super admin only, off by default, counts page opens per role on this device, no names.
- Offline: app now follows the real connection; Attendance shows "You are offline / saved on this phone"; existing queue syncs on reconnect.
- Visitor QR: office/principal/VP/admin approve a visit (valid 1 hour, today or 3 days, default today); gate scans or types the code; code works once and expires.
- Backup "Test restore (no changes)": edge function `admin-users` v4 action `verify` (dry run, Super admin only).
- Domain: nivas.v05.in added to the Vercel project; DNS record at GoDaddy needed (CNAME nivas to the value Vercel shows). The app and install mode use relative paths so they work on any domain; installed copies from the old address must be reinstalled.
- Server code is now kept in `supabase/functions/admin-users/index.ts` and matches the deployed version 4.

## Dec 18 – attendance corrections and layout polish
- Principal, VP, school admin and super admin can correct a submitted register (roll grid shows "Save correction"; list shows "corrected by"). Class teacher can still correct a class leader's submission. Office/nurse/gate cannot mark.
- Boy and girl class leaders verified (mark + submit on an open day).
- Floating Attendance button hidden on Home/Attendance/Board/RFID/Face pages.
- Phone: wrapped attendance method tabs, padded roll grid, fixed chart bars, 4-in-a-row stats, digest odd tile spans full width, "Got it" no longer wraps.
- tsconfig now excludes `supabase/` (the server function source broke the Vercel build for commit bf4748a).

## Dec 18 – upgrades batch 1 (client side)
- Idle log-out: `src/components/IdleGuard.tsx`, 30 min, 1-minute warning, cloud (non-preview) logins only. Not testable from the sandbox; test on nivas.v05.in.
- Data check panel (`DataCheck.tsx`) and Who-can-do-what matrix (`PermMatrix.tsx`, read-only, Excel + print) on the Super admin / school admin home.
- Report cards: `src/lib/reportcard.ts`; teacher and principal remarks (`d.remarks[sid] = {t,p}`), print/save as PDF for one student or whole class (Academics).
- Cover today panel (`CoverToday.tsx`) on Home: teachers see periods they cover; office/principal see open periods. Cover assignment itself already lived in Leave and training + Timetable.
- NOT built yet (need DB/server change, awaiting approval): #12 login attempt limit, #15 weekly commissioner summary.

## Dec 18 – login attempt limit and weekly commissioner summary
- #15 needed no database change: each school's published totals (`schoolStats`) now carry a `week` block (7-day attendance by day, passes, health-room admissions, maintenance opened/closed/open). Commissioner Home has a "Last 7 days" panel + Excel export. Totals only.
- #12: migration `supabase/migrations/20261218_login_attempt_limit.sql` (applied). Tables `login_attempts`, `login_failures` (auth-admin only), hook `public.hook_password_attempt`, admin RPCs `recent_failures()` and `unlock_login(text)`. 5 wrong passwords in 15 min => 15 min lock (also blocks the correct password), covers the Super admin too (self-expires). Tested in SQL with a dummy user id.
- **Hook is OFF until switched on in the Supabase dashboard:** Authentication > Auth Hooks > Password verification > Postgres > `public.hook_password_attempt`. If the free plan refuses it, nothing else changes; do not replace it with a client-side counter (bypassable).
- Super/school admin home has a "Sign-in problems" panel (cloud only) with Unlock.

## Dec 18 – sign-in screen
- Sign-in tidied for phones (compact hero, two side-by-side buttons: "Don't know your staff ID?" and "Request a preview", centred footer links).
- Demo mode removed entirely from sign-in (only "Request a preview" remains). Install moved from sign-in to the All apps sheet (`InstallCard.tsx`).
- "Don't know your staff ID?" now needs a code. Cloud: RPCs `find_login(code, query, school)` (anon, throttled: 10 wrong codes / 10 min across everyone; since 19 Dec it answers `{error}` or `{hits}` instead of raising, so wrong codes are really counted) and `set_lookup_code(code)` (Super admin). Code is salted+hashed in `app_settings`, starts as 0410. Results exclude admin, commissioner, parents, students. Sandbox (no cloud) uses `d.lookupCode` (default 0410). Super admin changes it under "Staff ID search code" on the Super admin home.
- Fix (same day): the ID search read `profiles`, which only held the Super admin, so it found nobody. It now reads the staff list in `records` (rr has 47). Medchal staff appear once a Medchal admin has signed in and synced. Signing in itself still needs each person's cloud account (Admin > Cloud accounts > Create all).

## Dec 18 – Wave 1 (client side, no database change needed)
- New pages: **House points** (`housepoints`), **Conduct** (`conduct`), **Certificates** (`certs`), **Lost and found** (`lostfound`), **Completion report** (`completion`, principal/VP). New Home panel `CompletionToday`; Super admin **Who has access** (`AccessReport`, Excel + print, no passwords); **Study hour 1/2** periods (`S1`,`S2`) in Attendance; role tours for teacher, warden, principal, office.
- Scoping (`src/lib/scope.ts`): principal/VP/admins everyone; teacher own class (and shared classes); warden own house; teachers cannot award whole-house points.
- Cloud safety: new records use the field `pupil`, never `sid`, so `can_access` keeps parents and students out. They carry `cls`/`house`, so teachers/wardens are limited by the database too. Collections: `housePoints`, `conduct`, `certs`, `lostFound`.
- Known limits: in the cloud a teacher's house-points board only counts their own class (needs a `house_board` RPC later); certificate QR holds the serial only (public verify page needs a table + RPC, not built); conduct is not shared with parents.
- Tests: `scratchpad/t/w1.py`–`w5.py`; role regression 0 failures.

## Update 19 Dec: database security fixes
- Staff ID lookup: wrong codes are now counted (find_login returns `{error}`/`{hits}`), so the 10-per-10-minutes limit works. Change the search code from the default 0410 on the Super admin home.
- Guests: media files readable by staff roles only; activity-log entries always carry the signed-in writer, and guests cannot add any.
- Signed-out visitors: no table rights, no access to can_access / is_face_manager / is_face_staff; all row rules apply to signed-in users only. Public functions left on purpose: find_login, preview_check, preview_request, preview_request_status.
- Speed: auth.uid() wrapped in rules, six foreign-key indexes added.
- SQL in supabase/migrations/20261219_*.sql.
