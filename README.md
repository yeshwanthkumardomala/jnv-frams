# Nivas — campus operations for JNV Rangareddy

The all-in-one campus workspace for **Jawahar Navodaya Vidyalaya, Rangareddy (JNV RR)**: duties and the MOD register, hostel roll calls, mess, attendance, campus passes, health room, ID cards, academics, notices and the staff room.

## Links
- **Live site:** https://yeshwanthkumardomala.github.io/jnv-frams/
  (served from the `gh-pages` branch; if it shows 404, switch on Settings → Pages → `gh-pages` / root)
- **Where to resume work:** [RESUME.md](RESUME.md) — done, in progress, next steps
- **Rules and setup:** [HANDOFF.md](HANDOFF.md)

## Try it
Sign in with any staff ID and the test password `123456` (it is never pre-filled).

| Staff ID | Who | Sees |
|---|---|---|
| Yesh-05 | IT Administrator | Everything |
| RR-PR01 | Principal | Everything except system admin |
| RR-VP01 | Vice Principal | Same as principal, except settings |
| RR-SC01 etc. | House masters | Hostel, passes, students, duties |
| RR-MT01, RR-HN01… | Class teachers | Attendance, academics, duties |
| RR-SN01 | Staff nurse | Health room |
| RR-CW01 / CW02 | Chowkidars | Gate, passes |
| RR-CK01, RR-MH01 | Cook, mess helper | Duties, mess, staff room |

Forgot your ID? Use "Don't know your staff ID?" on the sign-in page.

## What's in it
- **Home "My day"**: your next duty, your class, your house's next roll call, notices to confirm.
- **Duties**: 20 duty types with SOP checklists, sign with password, review/return, swaps, handover, day timeline, photo evidence with time and location, Excel export.
- **MOD register**, **Staff room** (chat, photos, session reports), **Desk** (approvals, notices with password confirmation and read receipts).
- **Students**: 431 records (323 from the school's Level-2 sheet for grades 6–9 with section and gender); filters by grade, section, gender, house and status; photos; Excel import/export.
- **Attendance** by period with QR card scanning and a monthly register; **Hostel** roll calls (7 sessions) with card scanning; **Passes** with gate scan and guardian photo check; **Health room**; **Mess** with card scanning per meal.
- **ID cards**: QR codes carrying a SHA-256 token (no personal details), 3 designs, print sheets, missing-photo list.
- **Academics** (marks, Level-2 assessment analysis), **Careers**, **Programmes**, **Community** albums, **Calendar**, **Timetable**, **Tasks**.
- **Super admin** (IT Administrator and principal): command centre, users and logins, permissions and app access grids, edit any record, backup and restore, view as any person.
- **Reports** with an Excel inspection pack, **Audit** trail with filters, academic-year rollover.
- Works offline (changes wait in an outbox), installs on a phone as an app, light/dark theme and 6 colour palettes.

## Coming next
RFID attendance page with ESP32 + RC522 sample, emergency muster, maintenance tickets, visitor log, medicine stock, library — then the Supabase + Vercel backend, parent alerts and face recognition. Details in [RESUME.md](RESUME.md).

## Run locally
```bash
npm install
npm run dev      # http://localhost:3000
npx next build   # static export to ./out
```

Test version: all data is kept in the browser. Student and staff names are sample data.


### RFID attendance
Tap cards to mark class or hostel attendance. Works with USB readers, an ESP32 + RC522 sample (see `hardware/`), or the built-in simulator.


### Second wave (all front-end, sample data)
- **Parents:** sign in with RR-P plus the student number (for example RR-P0001). They see only their own child: attendance, marks, homework, health room, gate movement, pocket money, notices; they can ask for a home pass, book a visiting slot and message the school.
- **Hostel and welfare:** rooms and beds, laundry and belongings, pocket money, complaint box, confidential safeguarding log, emergency muster and lockdown with drill records.
- **Health:** medicine stock with expiry alerts, growth charts, immunisation, doctor visits, one-tap guardian call.
- **Mess:** weekly menu, ration from today's strength, stock, vendor bills, wastage.
- **Staff and admin:** maintenance tickets closed with a photo, visitor and vehicle log, asset and lab register, leave balances, cover suggestions, training, NVS/UDISE worksheet.
- **Academics:** report card print, exam timetable and seating, homework, lesson plans, question bank, library, early-warning list.
- **Everyday:** English, Telugu and Hindi menu labels; voice notes in the MOD register.
- Not built yet: backend (Supabase and Vercel), SMS/WhatsApp (not wanted), AI assistant (not wanted for now), hardware and face recognition (paused).

---
Nivas is developed by Sidya.works.


## ID codes
Staff: RR + department code + number (PR principal, VP, ADM office and administration, IT, SC science, MT maths, HN Hindi, EN English, TL Telugu, SS social, AR arts and sports, HL health, SEC gate, ST support). Students: RR + class + section + roll (RR-6A01). Parents: RR-P + student number. The Super admin is Yesh-05.
