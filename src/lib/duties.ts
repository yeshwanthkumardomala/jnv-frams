// Residential campus duty system: duty types, SOP checklists and a generated roster.
import { addDays, today, hm, HOUSES } from './data';

export const DUTY_STATES = ['Scheduled', 'In progress', 'Submitted', 'Returned', 'Approved', 'Missed', 'Swap requested'] as const;

export const SOPS: Record<string, string[]> = {
  mod: ['Open the MOD register at 06:00', 'Complete Part I routine items A–I', 'Run night roll call with house masters (J)', 'Lights-out round in every dormitory (K)', 'Check sick room, CCTV and gate log (Part III)', 'Hand over to the next MOD'],
  mess: ['Taste food before serving', 'Check menu matches the weekly plan', 'Hand washing at the entrance', 'Count students served', 'Note waste and complaints'],
  prep: ['Take attendance in the study hall', 'Collect phones and gadgets', 'Help students with doubts', 'Note students absent without reason'],
  remedial: ['Mark attendance of identified students', 'Cover the planned topic', 'Give practice work', 'Note progress in the remedial register'],
  assembly: ['Arrange lines by house', 'Prayer, pledge and news', 'Uniform and grooming check', 'Announcements from the principal'],
  pt: ['Wake-up bell rung', 'Attendance at the ground', 'Warm-up and drills', 'Note students excused on health grounds'],
  games: ['Issue sports equipment', 'Supervise every play area', 'First-aid kit at the ground', 'Collect equipment back'],
  house: ['Dormitory headcount', 'Check bedding, nets and lights', 'Check washrooms and water', 'Note repairs needed'],
  library: ['Open and record entries', 'Issue and return books', 'Shelf order check', 'Close and lock'],
  invigilation: ['Collect papers from the exam cell', 'Check seating plan and IDs', 'Distribute and collect papers', 'Return papers sealed'],
  gate: ['Open the gate register', 'Check every campus pass and escort', 'Log vehicles and visitors', 'Hand over register at shift change'],
  nightsec: ['Walk the perimeter', 'Check hostel doors are locked', 'Check lights on pathways', 'Note anything unusual'],
  kitchen: ['Wear caps, aprons and gloves', 'Use ingredients from the issue slip', 'Cook to the menu and quantity', 'Clean vessels and floor after service', 'Gas cylinders closed'],
  stores: ['Record stock received', 'Issue rations against the day’s strength', 'Check expiry dates', 'Update the stock register'],
  matron: ['Evening headcount with house masters', 'Check sick or homesick students', 'Lights-out support', 'Morning wake-up and grooming'],
  sickroom: ['Open the sick room register', 'Check temperatures of admitted students', 'Give medicines as prescribed', 'Inform MOD of any referral'],
  ro: ['Check RO plant output and taps', 'Check water tank levels', 'Test generator and inverter', 'Note repairs needed'],
  lab: ['Prepare apparatus for practicals', 'Check chemicals and labels', 'Check first-aid and fire safety', 'Clean and lock after use'],
  cleaning: ['Sweep pathways and classrooms', 'Clean washrooms', 'Empty dustbins', 'Report broken fittings'],
  transport: ['Check fuel, tyres and brakes', 'Carry first-aid kit', 'Log trip start and end', 'Hand over keys'],
};

export const DUTY_TYPES = [
  { id: 'mod', label: 'Master on Duty (MOD)', group: 'Teaching staff', color: '#127a57' },
  { id: 'mess', label: 'Mess duty', group: 'Teaching staff', color: '#c9780d' },
  { id: 'prep', label: 'Night prep supervision', group: 'Teaching staff', color: '#4a52b0' },
  { id: 'remedial', label: 'Remedial class', group: 'Teaching staff', color: '#2b63b5' },
  { id: 'assembly', label: 'Assembly duty', group: 'Teaching staff', color: '#6b5bb5' },
  { id: 'pt', label: 'Morning PT', group: 'Teaching staff', color: '#5a7d2a' },
  { id: 'games', label: 'Games supervision', group: 'Teaching staff', color: '#5a7d2a' },
  { id: 'house', label: 'House and dormitory duty', group: 'Teaching staff', color: '#a35b2a' },
  { id: 'library', label: 'Library duty', group: 'Teaching staff', color: '#7a6a3a' },
  { id: 'invigilation', label: 'Exam invigilation', group: 'Teaching staff', color: '#c03a26' },
  { id: 'gate', label: 'Gate duty', group: 'Security', color: '#3e5a6b' },
  { id: 'nightsec', label: 'Night security round', group: 'Security', color: '#3e5a6b' },
  { id: 'kitchen', label: 'Kitchen shift', group: 'Mess and kitchen', color: '#c9780d' },
  { id: 'stores', label: 'Mess stores and stock', group: 'Mess and kitchen', color: '#c9780d' },
  { id: 'matron', label: 'Hostel matron duty', group: 'Hostel and health', color: '#b5427a' },
  { id: 'sickroom', label: 'Sick room duty', group: 'Hostel and health', color: '#2b63b5' },
  { id: 'ro', label: 'RO water and power check', group: 'Maintenance', color: '#14857f' },
  { id: 'lab', label: 'Lab preparation', group: 'Maintenance', color: '#14857f' },
  { id: 'cleaning', label: 'Campus cleanliness round', group: 'Maintenance', color: '#14857f' },
  { id: 'transport', label: 'Transport duty', group: 'Maintenance', color: '#3e5a6b' },
];
export const typeOf = (id: string) => DUTY_TYPES.find((t) => t.id === id) || DUTY_TYPES[0];

export function makeDuties(staff: any[]) {
  const T = today();
  const by = (pred: (e: any) => boolean) => staff.filter(pred);
  const teachers = by((e) => e.role === 'teacher' || e.role === 'warden');
  const subject = by((e) => e.role === 'teacher' && /^(PGT|TGT)/.test(e.title));
  const pet = by((e) => e.title.startsWith('PET'));
  const housem = by((e) => e.role === 'warden');
  const librarian = by((e) => e.title === 'Librarian')[0];
  const cw = by((e) => e.title.startsWith('Chowkidar'));
  const cooks = by((e) => e.title === 'Cook');
  const helpers = by((e) => e.title === 'Mess Helper');
  const ca = by((e) => e.title.startsWith('Catering'))[0];
  const matrons = by((e) => e.title.startsWith('Matron'));
  const nurse = by((e) => e.title === 'Staff Nurse')[0];
  const ep = by((e) => e.title.startsWith('Electrician'))[0];
  const hasAll = (...xs: any[]) => xs.every((x) => (Array.isArray(x) ? x.length : x));
  const la = by((e) => e.title === 'Lab Attendant')[0];
  const mts = by((e) => e.title === 'Multi Tasking Staff');
  const driver = by((e) => e.title === 'Driver')[0];

  const out: any[] = [];
  let n = 1;
  const add = (date: string, type: string, assignee: string, start: string, end: string, place: string, extra = '') => {
    out.push({
      id: `DT-${String(n++).padStart(4, '0')}`,
      type, date, start, end, place, assignee,
      title: extra ? `${typeOf(type).label} · ${extra}` : typeOf(type).label,
      checklist: SOPS[type].map((s) => [s, false]),
      status: 'Scheduled', evidence: [] as string[], notes: '', history: [{ at: `${addDays(date, -2)}T17:00`, what: 'Rostered' }], reviewer: null as string | null,
    });
  };

  for (let k = -3; k <= 3; k++) {
    const date = addDays(T, k);
    const di = k + 10;
    const [y, m, d] = date.split('-').map(Number);
    const sunday = new Date(y, m - 1, d).getDay() === 0;
    const r = (arr: any[], off = 0) => arr[(di * 3 + off) % arr.length].id;
    add(date, 'mod', r(subject, 0), '06:00', '06:00', 'Whole campus', '24 hours');
    [['Breakfast', '07:30', '08:15'], ['Lunch', '12:30', '13:15'], ['Snacks', '17:15', '17:45'], ['Dinner', '19:45', '20:30']].forEach(([meal, s, e], i) => add(date, 'mess', r(teachers, 5 + i * 2), s, e, 'Dining hall', meal));
    HOUSES.forEach((h, i) => add(date, 'prep', (di + i) % 2 === 0 ? housem[i].id : r(teachers, 13 + i), '18:30', '20:00', `${h} study hall`, h));
    HOUSES.forEach((h, i) => add(date, 'house', housem[i].id, '21:00', '21:45', `${h} dormitories`, h));
    if (!sunday) {
      add(date, 'assembly', r(teachers, 21), '07:30', '07:50', 'Assembly ground');
      add(date, 'pt', pet[di % pet.length].id, '05:45', '06:30', 'Playground');
      add(date, 'games', pet[(di + 1) % pet.length].id, '16:30', '17:30', 'Playground');
      add(date, 'remedial', r(subject, 7), '16:00', '16:45', 'Room 9A', 'Grade 9 Mathematics');
      add(date, 'remedial', r(subject, 11), '16:00', '16:45', 'Room 10B', 'Grade 10 Science');
      if (librarian) add(date, 'library', librarian.id, '14:00', '16:00', 'Library');
      if (la) add(date, 'lab', la.id, '08:30', '13:00', 'Science labs');
    }
    if (k === 2) ['9A', '9B', '10A', '10B'].forEach((c, i) => add(date, 'invigilation', r(subject, 17 + i), '09:00', '10:30', `Room ${c}`, `Unit test, grade ${c}`));
    add(date, 'gate', cw[0].id, '06:00', '18:00', 'Main gate', 'Day shift');
    add(date, 'gate', cw[1].id, '18:00', '06:00', 'Main gate', 'Night shift');
    add(date, 'nightsec', cw[1].id, '23:00', '23:45', 'Campus perimeter');
    [['Breakfast', '05:00', '08:30'], ['Lunch', '10:00', '13:30'], ['Dinner', '17:00', '20:30']].forEach(([meal, s, e], i) => {
      add(date, 'kitchen', cooks[(di + i) % cooks.length].id, s, e, 'Kitchen', `${meal} · cook`);
      add(date, 'kitchen', helpers[(di + i) % helpers.length].id, s, e, 'Kitchen', `${meal} · helper`);
    });
    add(date, 'stores', ca.id, '09:00', '10:00', 'Mess stores');
    if (matrons[0]) add(date, 'matron', matrons[0].id, '18:00', '07:00', 'Boys hostel');
    if (matrons[1]) add(date, 'matron', matrons[1].id, '18:00', '07:00', 'Girls hostel');
    add(date, 'sickroom', nurse.id, '08:00', '20:00', 'Sick room');
    add(date, 'ro', ep.id, '07:00', '08:00', 'RO plant and power room');
    mts.forEach((e, i) => add(date, 'cleaning', e.id, '06:30', '08:30', i === 0 ? 'Academic block' : 'Hostel block'));
    if (driver && [2, 5].includes(new Date(y, m - 1, d).getDay())) add(date, 'transport', driver.id, '10:00', '13:00', 'School bus', 'Hospital and market run');
  }

  const now = hm();
  let s = 99;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  out.forEach((x) => {
    const overnight = x.end <= x.start;
    const ended = x.date < T || (x.date === T && !overnight && x.end <= now);
    const started = x.date < T || (x.date === T && x.start <= now);
    if (ended) {
      const v = rnd();
      x.checklist.forEach((c: any) => (c[1] = true));
      x.status = x.date < addDays(T, -1) ? (v < 0.04 ? 'Missed' : 'Approved') : v < 0.5 ? 'Approved' : 'Submitted';
      if (x.status === 'Missed') x.checklist.forEach((c: any) => (c[1] = false));
      if (x.status !== 'Missed') x.history.push({ at: `${x.date}T${x.end}`, what: 'Submitted with signature' });
      if (x.status === 'Approved') x.history.push({ at: `${x.date}T${x.end}`, what: 'Approved' });
    } else if (started) {
      x.status = 'In progress';
      x.checklist.forEach((c: any, i: number) => (c[1] = i < Math.ceil(x.checklist.length / 2)));
      x.history.push({ at: `${x.date}T${x.start}`, what: 'Started' });
    }
  });
  return out;
}
