# Nivas

**One campus. One workspace. Every day, running smoothly.**

Nivas is an all-in-one operations platform for a single residential school, built for **Jawahar Navodaya Vidyalaya, Rangareddy**. It replaces paper registers, scattered spreadsheets and WhatsApp groups with one app that works on phones and computers, keeps working offline, and is available in English, Telugu and Hindi.

Developed by **Sidya.works**.

> **Proprietary software. All rights reserved.** Copying, cloning, forking, viewing the source, hosting or using Nivas without written permission from Sidya.works is not allowed. See [LICENSE](LICENSE).

## Live versions

| Version | Purpose |
|---|---|
| **Production** (Vercel) | Real cloud sign-in only. Accounts are created by the school's Super admin. |
| **Sandbox** (GitHub Pages) | Sample data for trying the app. Nothing here is real, and sign-in is local to the browser. |

Both are static builds of this repository. Production deploys from `main`. The sandbox is served from the `gh-pages` branch.

## Who uses it

| Person | Sign-in ID | What they see |
|---|---|---|
| Super admin | fixed ID | Everything, including accounts, access, backups |
| Principal, Vice Principal | `RR-PR01`, `RR-VP01` | School-wide views and approvals |
| Teachers, house masters | `RR-SC01`, `RR-MT01`, ... | Their class or house, attendance, academics, duties |
| Office, nurse, gate, support staff | `RR-ADM01`, `RR-HL01`, `RR-SEC01`, `RR-ST01` | Only the apps their position needs |
| Students | `RR-6A01` (class, section, roll) | Their own attendance, marks, achievements, notices |
| Parents | `RR-P0001` | Their own child only |

Each position gets its own list of apps, and the Super admin can give any single person a personal list.

## Features

**Daily running**
- Duties with SOP checklists, the MOD register, a staff room, and a desk for approvals and notices with read receipts.
- Campus passes with gate scan, hostel roll calls, mess planning, health room, emergency muster.

**Attendance, three ways**
- **Manual and swipe:** the class board, with swipe right, left or up for present, absent or late.
- **RFID cards:** tap-to-mark with USB readers or an ESP32 reader (sample in `hardware/`).
- **Face scan:** on-device matching with a blink or head-turn liveness check. A match marks the person present with the time and the period.
- **Shortcuts:** every attendance method is one tap away on the Home page and from a floating Attendance button on every screen.
- **ID card QR scanning** works with any phone camera and reads continuously, so a whole queue can be scanned without pressing anything.

**Students and families**
- Student records, ID cards with QR tokens (no personal details on the card), achievements, report cards, marks and homework.
- Parent portal with home-pass requests, visiting-day booking and a request line to the school that is routed to the right person and escalated if unanswered.

**Administration**
- Super admin console: ID codes, accounts, per-person app access, routing rules, permissions, audit trail, backups, view as any person.
- Excel and CSV import and export for all data except photos.

**Platform**
- Installable on a phone, works offline with a sync outbox, auto-locks when idle, light and dark themes, a colour picker in Settings, and a first-time tour per role.

## ID codes

| Who | Pattern | Example |
|---|---|---|
| Staff | `RR-` + department code + number | `RR-SC02` |
| Students | `RR-` + class + section + roll | `RR-10B12` |
| Parents | `RR-P` + student number | `RR-P0007` |

Department codes: PR principal, VP, ADM office and administration, IT, SC science, MT maths, HN Hindi, EN English, TL Telugu, SS social science and commerce, AR arts, sports and library, CN counsellors, HL health, SEC gate, ST support, mess and estate.

## Architecture

- **Front end:** Next.js (App Router) with React and TypeScript, exported as a static site.
- **Cloud:** Supabase on the free plan: Postgres with row-level security, Auth, Edge Functions, a private storage bucket for face photos, and a nightly backup job.
- **Hosting:** Vercel for production, GitHub Pages for the sandbox.
- **On-device:** IndexedDB for offline data. Face matching uses `@vladmandic/face-api` in the browser, so camera frames never leave the device. QR reading uses the browser's barcode reader where present and `jsQR` otherwise.

## Privacy and security

- Row-level security limits every account to what its position allows. Parents and students can read only records linked to their own child or themselves.
- The service-role key lives only in server-side Edge Function secrets. The front end uses the public key.
- Face photos are kept in a private bucket readable by staff only, and only after a consent tick at enrolment. Face matching happens on the device.
- Real student and parent data goes in only after school management approval. The sandbox contains sample data only.
- Super admin actions are written to a hash-chained audit trail.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # static export to ./out
```

For a cloud-only build, set `NEXT_PUBLIC_REQUIRE_CLOUD=1`. Without it, local sample sign-in is enabled, using the common sample password supplied to testers.

## Project notes

- [RESUME.md](RESUME.md): what is done, what is next, how to resume work
- [HANDOFF.md](HANDOFF.md): rules and setup
- `hardware/`: ESP32 + RC522 RFID reader sample

## Roadmap

Liveness against video replay, a student face-attendance pilot with parental consent, minimal data held per phone, email notices, a school domain, and a paid database plan for daily backups.

---
Nivas by Sidya.works.
