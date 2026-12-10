# Nivas — residential campus operations (front-end prototype)

Nivas is a campus operations workspace for residential schools: daily attendance,
hostel check-ins, campus passes, the health room, duty logs, notices and reports,
in one place.

**Status:** UI prototype. All data is generated sample data (fictional school,
fictional people). There is no backend yet; changes are kept in the browser only.

## Design

- Mail-client style workspace: app bar → folders → list → reading pane, with a
  contextual command ribbon on top.
- Calendar, People and Desk (an approvals and notices inbox) apps.
- Role switcher (principal, class teacher, house master, gate desk, office, nurse)
  to preview what each role can do.
- ID card verification tokens are SHA-256 digests, computed in the browser with
  the Web Crypto API.

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # static export to ./out
```

## Roadmap

- Backend: Supabase (Postgres, auth, row-level security), deployment on Vercel.
- Upcoming modules: face verification, RFID/NFC cards, mess, parent portal,
  visitor desk, timetable engine.
