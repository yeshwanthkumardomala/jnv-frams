// Sample data generator. Everything here is fictional.
import { makeExtras } from './extras';
import { makeDuties } from './duties';

export const HOUSES = ['Aravali', 'Nilgiri', 'Shivalik', 'Udaygiri'] as const;
export const HOUSE_COLOR: Record<string, string> = {
  Aravali: '#2f6fc9',
  Nilgiri: '#1f8a4c',
  Shivalik: '#c93a32',
  Udaygiri: '#d69a12',
};
export const SESSIONS = ['Morning', 'Games', 'Evening study', 'Night'] as const;
export const GRADES = ['6', '7', '8', '9', '10', '11', '12'];
export const CLASSES: string[] = GRADES.flatMap((g) => ['A', 'B'].map((s) => `${g}${s}`));
export const PASS_REASONS = ['Home visit', 'Medical appointment', 'Family event', 'Sports meet', 'Exam centre'];
// Master on Duty register: Part I routine (A–I), Part II night roll call (J–K), Part III sick room, CCTV and security.
export const MOD_PARTS = [
  { part: 'Part I · Daily routine', items: [
    ['A', 'Rising bell and morning PT'],
    ['B', 'Dormitory and bath area inspection'],
    ['C', 'Morning assembly'],
    ['D', 'Breakfast in the dining hall'],
    ['E', 'Classes begin, period check'],
    ['F', 'Lunch in the dining hall'],
    ['G', 'Rest hour in dormitories'],
    ['H', 'Games and sports field'],
    ['I', 'Evening snacks and prep begins'],
  ] },
  { part: 'Part II · Night', items: [
    ['J', 'Night roll call, all houses'],
    ['K', 'Lights out and dormitory round'],
  ] },
  { part: 'Part III · Safety', items: [
    ['L', 'Sick room status checked'],
    ['M', 'CCTV cameras and recording checked'],
    ['N', 'Gate and security log checked'],
  ] },
];
export const DUTY_CHECKS = MOD_PARTS.flatMap((p) => p.items.map(([k, t]) => `${k}. ${t}`));

const FIRST = ['Sai Kiran','Lakshmi','Karthik','Divya','Harsha','Keerthana','Vamsi','Sravani','Arun','Meenakshi','Pranav','Sowmya','Rakesh','Anusha','Naveen','Bhavana','Teja','Swathi','Manoj','Revathi','Charan','Pavani','Vignesh','Haritha','Surya','Nandini','Akhil','Sneha','Rohith','Deepika','Varun','Yamini','Gopi','Likitha','Abhiram','Mounika','Sathvik','Harini','Praveen','Kavya','Srinivas','Madhavi','Venkatesh','Padma','Raghu','Jyothi','Prasanna','Gayathri','Ajay','Sindhu','Shaik Imran','Salma','Joseph','Mercy','Ganesh','Tejaswini','Dinesh','Aparna','Mahesh','Sirisha'];
const LAST = ['Reddy','Rao','Naidu','Goud','Varma','Raju','Chary','Iyer','Pillai','Nair','Menon','Gowda','Hegde','Murthy','Prasad','Sastry','Kumar','Babu','Chowdary','Krishnan','Subramanian','Rajan','Achari','Setty','Kurup'];

export const pad = (n: number, l = 2) => String(n).padStart(l, '0');
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => ymd(new Date());
export const hm = (d = new Date()) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const nowStamp = () => `${today()}T${hm()}`;
export const addDays = (s: string, n: number) => {
  const [y, m, d] = s.split('-').map(Number);
  return ymd(new Date(y, m - 1, d + n));
};
export const fmtDate = (s: string) => {
  const [y, m, d] = s.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};
export const fmtDay = (s: string) => {
  const [y, m, d] = s.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
};
export const fmtStamp = (s: string) => (s ? `${fmtDate(s)}, ${s.slice(11, 16)}` : '');
export const initials = (n: string) => n.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();

export type Role = 'principal' | 'vp' | 'teacher' | 'warden' | 'gate' | 'office' | 'nurse' | 'staff';
export const ROLES: { id: Role; label: string }[] = [
  { id: 'principal', label: 'Principal' },
  { id: 'teacher', label: 'Class teacher' },
  { id: 'warden', label: 'House master' },
  { id: 'gate', label: 'Gate desk' },
  { id: 'office', label: 'Office' },
  { id: 'nurse', label: 'Nurse' },
  { id: 'vp', label: 'Vice Principal' },
  { id: 'staff', label: 'Support staff' },
];

export const PERMS: Record<string, { label: string; roles: Role[] }> = {
  approvePass: { label: 'Approve campus passes', roles: ['principal'] },
  requestPass: { label: 'Request campus passes', roles: ['principal', 'teacher', 'warden'] },
  gate: { label: 'Record exits and returns', roles: ['gate', 'principal'] },
  checkin: { label: 'Run hostel check-ins', roles: ['warden', 'principal'] },
  classAtt: { label: 'Mark class attendance', roles: ['teacher', 'principal'] },
  editPeople: { label: 'Add and edit records', roles: ['office', 'principal'] },
  health: { label: 'Admit and discharge (health room)', roles: ['nurse', 'warden', 'principal'] },
  duty: { label: 'Write the duty log', roles: ['principal', 'teacher', 'warden'] },
  assignTasks: { label: 'Assign and review tasks', roles: ['principal'] },
  staffAtt: { label: 'Mark staff attendance', roles: ['office', 'principal'] },
  cards: { label: 'Manage ID cards', roles: ['office', 'principal'] },
  dining: { label: 'Record dining counts', roles: ['office', 'principal', 'warden'] },
  programmes: { label: 'Manage grant programmes', roles: ['principal', 'office'] },
  marks: { label: 'Enter marks', roles: ['teacher', 'principal'] },
  counsel: { label: 'Run counselling sessions', roles: ['teacher', 'principal'] },
  post: { label: 'Post to community feeds', roles: ['principal', 'teacher', 'warden', 'office', 'nurse'] },
  ackDuty: { label: 'Sign off duty logs', roles: ['principal'] },
  notices: { label: 'Publish notices', roles: ['principal', 'office'] },
  approveLeave: { label: 'Approve staff leave', roles: ['principal'] },
  audit: { label: 'View the audit trail', roles: ['principal'] },
  settings: { label: 'Change school settings', roles: ['principal'] },
};

export function schoolDays(n: number, before = today()) {
  const out: string[] = [];
  let d = addDays(before, -1);
  while (out.length < n) {
    const [y, m, dd] = d.split('-').map(Number);
    if (new Date(y, m - 1, dd).getDay() !== 0) out.unshift(d);
    d = addDays(d, -1);
  }
  return out;
}

export function makeSeed() {
  let s = 20261;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)];
  const T = today();

  const students: any[] = [];
  let n = 1;
  CLASSES.forEach((c, ci) => {
    const gi = Math.floor(ci / 2);
    for (let i = 1; i <= 18; i++) {
      const ln = pick(LAST);
      students.push({
        id: `ST${pad(n, 4)}`,
        name: `${pick(FIRST)} ${ln}`,
        cls: c,
        roll: i,
        house: HOUSES[Math.floor(r() * 4)],
        room: `${pick(['N', 'S', 'E', 'W'])}-${100 + Math.floor(r() * 24) + 1}`,
        blood: pick(['A+', 'B+', 'O+', 'AB+', 'O-', 'A-']),
        dob: `${2015 - gi}-${pad(1 + Math.floor(r() * 12))}-${pad(1 + Math.floor(r() * 28))}`,
        guardian: `${pick(FIRST)} ${ln}`,
        relation: pick(['Father', 'Mother', 'Guardian']),
        phone: `+91 90000 ${pad(10000 + n, 5)}`,
        status: n % 97 === 0 ? 'Transferred' : 'Active',
        joined: `${2026 - (gi % 3)}-06-${pad(1 + Math.floor(r() * 20))}`,
      });
      n++;
    }
  });

  // [title, area, role, house?, login prefix]
  const STAFF_DEF: [string, string, Role | 'staff' | 'vp', string | null, string][] = [
    ['Principal', 'Leadership', 'principal', null, 'PRN'],
    ['Vice Principal', 'Leadership', 'vp', null, 'VP'],
    ['House Master · TGT English', 'Teaching', 'warden', 'Aravali', 'TGT'],
    ['House Master · TGT Science', 'Teaching', 'warden', 'Nilgiri', 'TGT'],
    ['House Master · TGT Social Science', 'Teaching', 'warden', 'Shivalik', 'TGT'],
    ['House Master · TGT Hindi', 'Teaching', 'warden', 'Udaygiri', 'TGT'],
    ['PGT Mathematics', 'Teaching', 'teacher', null, 'PGT'],
    ['PGT Physics', 'Teaching', 'teacher', null, 'PGT'],
    ['PGT Chemistry', 'Teaching', 'teacher', null, 'PGT'],
    ['PGT Biology', 'Teaching', 'teacher', null, 'PGT'],
    ['PGT English', 'Teaching', 'teacher', null, 'PGT'],
    ['TGT Telugu', 'Teaching', 'teacher', null, 'TGT'],
    ['TGT Social Science', 'Teaching', 'teacher', null, 'TGT'],
    ['TGT Mathematics', 'Teaching', 'teacher', null, 'TGT'],
    ['PGT Computer Science', 'Teaching', 'teacher', null, 'PGT'],
    ['PET (Male)', 'Teaching', 'teacher', null, 'MT'],
    ['Art Teacher', 'Teaching', 'teacher', null, 'MT'],
    ['Music Teacher', 'Teaching', 'teacher', null, 'MT'],
    ['Librarian', 'Teaching', 'teacher', null, 'MT'],
    ['Counsellor', 'Teaching', 'teacher', null, 'CN'],
    ['Office Superintendent', 'Office', 'office', null, 'OS'],
    ['Junior Secretariat Assistant', 'Office', 'office', null, 'JSA'],
    ['Staff Nurse', 'Health', 'nurse', null, 'SN'],
    ['Catering Assistant', 'Mess and kitchen', 'staff', null, 'CA'],
    ['Chowkidar (Day)', 'Security', 'gate', null, 'CW'],
    ['Chowkidar (Night)', 'Security', 'gate', null, 'CW'],
    ['Cook', 'Mess and kitchen', 'staff', null, 'CK'],
    ['Cook', 'Mess and kitchen', 'staff', null, 'CK'],
    ['Mess Helper', 'Mess and kitchen', 'staff', null, 'MH'],
    ['Mess Helper', 'Mess and kitchen', 'staff', null, 'MH'],
    ['Matron (Boys hostel)', 'Hostel', 'staff', null, 'MA'],
    ['Matron (Girls hostel)', 'Hostel', 'staff', null, 'MA'],
    ['Electrician cum Plumber', 'Maintenance', 'staff', null, 'EP'],
    ['Lab Attendant', 'Labs', 'staff', null, 'LA'],
    ['Driver', 'Transport', 'staff', null, 'DR'],
    ['Multi Tasking Staff', 'Maintenance', 'staff', null, 'MTS'],
    ['Multi Tasking Staff', 'Maintenance', 'staff', null, 'MTS'],
    ['PET (Female)', 'Teaching', 'teacher', null, 'MT'],
    ['ATL Facilitator', 'Teaching', 'teacher', null, 'MT'],
    ['TGT Hindi', 'Teaching', 'teacher', null, 'TGT'],
  ];
  const seq: Record<string, number> = {};
  const usedFirst = new Set<string>();
  const staffName = () => {
    let f = pick(FIRST);
    while (usedFirst.has(f)) f = pick(FIRST);
    usedFirst.add(f);
    return `${f} ${pick(LAST)}`;
  };
  const staff = STAFF_DEF.map(([title, area, role, house, prefix], i) => {
    seq[prefix] = (seq[prefix] || 0) + 1;
    return {
      id: `EM${pad(i + 1, 3)}`,
      login: `RR-${prefix}${pad(seq[prefix])}`,
      name: staffName(),
      title,
      area,
      role,
      house: house || null,
      classOf: i >= 6 && i <= 19 ? CLASSES[i - 6] : null,
      phone: `+91 90001 ${pad(20000 + i, 5)}`,
      email: `staff${pad(i + 1, 2)}@jnvrr.sample`,
      joined: `${2012 + (i % 13)}-07-01`,
      status: 'Active',
    };
  });
  const roleUser: Record<Role, string> = {
    principal: 'EM001',
    teacher: 'EM013',
    warden: 'EM003',
    gate: 'EM025',
    office: 'EM021',
    nurse: 'EM023',
    vp: 'EM002',
    staff: 'EM024',
  };

  const active = students.filter((x) => x.status === 'Active');
  const days = schoolDays(10);

  const att: Record<string, any> = {};
  days.forEach((d) =>
    CLASSES.forEach((c) => {
      const marks: Record<string, string> = {};
      active.filter((x) => x.cls === c).forEach((x) => {
        const v = r();
        marks[x.id] = v < 0.93 ? 'P' : v < 0.97 ? 'A' : 'L';
      });
      att[`${c}|${d}`] = { marks, by: staff[6 + CLASSES.indexOf(c)].id, submitted: true };
    }),
  );
  CLASSES.slice(0, 6).forEach((c) => {
    const marks: Record<string, string> = {};
    active.filter((x) => x.cls === c).forEach((x) => (marks[x.id] = r() < 0.95 ? 'P' : 'A'));
    att[`${c}|${T}`] = { marks, by: staff[6 + CLASSES.indexOf(c)].id, submitted: true };
  });

  const passes: any[] = [];
  let pid = 1;
  const mkPass = (st: string, outD: string, outT: string, retD: string, retT: string, status: string, extra: any = {}) => {
    const stu = pick(active);
    passes.push({
      id: `CP-${pad(pid++, 4)}`,
      sid: stu.id,
      reason: pick(PASS_REASONS),
      out: `${outD}T${outT}`,
      ret: `${retD}T${retT}`,
      escort: stu.guardian,
      relation: stu.relation,
      status,
      requestedBy: 'EM003',
      created: `${addDays(outD, -1)}T16:20`,
      history: [{ at: `${addDays(outD, -1)}T16:20`, what: 'Requested' }],
      ...extra,
    });
  };
  for (let i = 0; i < 6; i++) mkPass('', addDays(T, -6 + i), '09:30', addDays(T, -5 + i), '17:00', 'Returned');
  mkPass('', T, '07:30', T, '12:00', 'Out');
  mkPass('', T, '09:00', addDays(T, 1), '18:00', 'Out');
  mkPass('', addDays(T, 1), '10:00', addDays(T, 2), '17:00', 'Approved');
  mkPass('', addDays(T, 1), '08:00', addDays(T, 1), '15:00', 'Requested');
  mkPass('', addDays(T, 2), '09:00', addDays(T, 3), '17:00', 'Requested');
  mkPass('', addDays(T, 2), '14:00', addDays(T, 2), '19:00', 'Requested');
  mkPass('', addDays(T, -2), '10:00', addDays(T, -2), '16:00', 'Declined');
  passes.forEach((p) => {
    if (['Approved', 'Out', 'Returned'].includes(p.status)) p.history.push({ at: p.created.slice(0, 11) + '18:05', what: 'Approved' });
    if (['Out', 'Returned'].includes(p.status)) p.history.push({ at: p.out, what: 'Left campus' });
    if (p.status === 'Returned') p.history.push({ at: p.ret, what: 'Returned' });
    if (p.status === 'Declined') p.history.push({ at: p.created.slice(0, 11) + '18:05', what: 'Declined' });
  });

  const outIds = new Set(passes.filter((p) => p.status === 'Out').map((p) => p.sid));
  const health: any[] = [];
  const free = active.filter((x) => !outIds.has(x.id));
  [
    [T, '08:40', null, 'Fever, 38.4°C. Rest and fluids.'],
    [T, '11:15', null, 'Sprained ankle in games. Ice pack.'],
    [addDays(T, -1), '20:10', addDays(T, -1) + 'T22:00', 'Headache. Discharged after rest.'],
    [addDays(T, -3), '09:00', addDays(T, -2) + 'T09:00', 'Stomach upset. Observed overnight.'],
  ].forEach(([d, t, out, note], i) => {
    const stu = free[30 + i * 17];
    health.push({ id: `HR-${pad(i + 1, 3)}`, sid: stu.id, in: `${d}T${t}`, out, note, by: 'EM023' });
  });
  const sickIds = new Set(health.filter((h) => !h.out).map((h) => h.sid));

  const checkins: any[] = [];
  let cid = 1;
  days.slice(-7).forEach((d) =>
    HOUSES.forEach((h) => {
      const marks: Record<string, string> = {};
      active.filter((x) => x.house === h).forEach((x) => (marks[x.id] = r() < 0.985 ? 'P' : 'M'));
      checkins.push({ id: `CI-${cid++}`, date: d, house: h, session: 'Night', marks, status: 'closed', by: staff[2 + HOUSES.indexOf(h)].id, closedAt: `${d}T21:40` });
    }),
  );
  HOUSES.forEach((h, hi) => {
    const marks: Record<string, string> = {};
    let missed = 0;
    active.filter((x) => x.house === h).forEach((x) => {
      if (outIds.has(x.id)) marks[x.id] = 'Pass';
      else if (sickIds.has(x.id)) marks[x.id] = 'Sick';
      else if (h === 'Udaygiri' && missed < 1 && r() < 0.2) {
        marks[x.id] = 'M';
        missed++;
      } else marks[x.id] = 'P';
    });
    checkins.push({ id: `CI-${cid++}`, date: T, house: h, session: 'Morning', marks, status: 'closed', by: staff[2 + hi].id, closedAt: `${T}T06:20` });
  });

  const cards: Record<string, string> = {};
  active.forEach((x) => (cards[x.id] = Number(x.cls.slice(0, -1)) <= 10 ? 'Issued' : 'Draft'));

  const staffAtt: Record<string, Record<string, string>> = { [T]: {} };
  staff.forEach((e, i) => {
    if (i < 19) staffAtt[T][e.id] = i === 7 ? 'Leave' : i === 15 ? 'Duty' : 'P';
  });

  const leaves = [
    { id: 'LV-01', eid: 'EM008', from: T, to: addDays(T, 1), type: 'Casual', reason: 'Family function', status: 'Approved' },
    { id: 'LV-02', eid: 'EM014', from: addDays(T, 3), to: addDays(T, 3), type: 'Casual', reason: 'Bank work', status: 'Pending' },
    { id: 'LV-03', eid: 'EM018', from: addDays(T, 5), to: addDays(T, 7), type: 'Earned', reason: 'Travel home', status: 'Pending' },
    { id: 'LV-04', eid: 'EM008', from: addDays(T, -9), to: addDays(T, -8), type: 'Medical', reason: 'Fever', status: 'Approved' },
  ];

  const duty: Record<string, any> = {};
  const y = days[days.length - 1];
  const fullChecks: Record<string, any> = {};
  DUTY_CHECKS.forEach((c, i) => (fullChecks[c] = { done: true, time: `${pad(5 + i * 1.4 | 0)}:${pad((i * 17) % 60)}`, remark: '' }));
  duty[y] = { officer: 'EM012', checks: fullChecks, incidents: 'None.', visitors: 'Two parents met house masters, 16:00–17:00.', handover: 'Health room has one student under observation.', status: 'Signed off', signedBy: 'EM001' };
  const todayChecks: Record<string, any> = {};
  DUTY_CHECKS.slice(0, 4).forEach((c, i) => (todayChecks[c] = { done: true, time: ['05:30', '06:00', '07:40', '08:05'][i], remark: i === 2 ? 'Assembly on science week' : '' }));
  duty[T] = { officer: 'EM013', checks: todayChecks, incidents: '', visitors: '', handover: '', status: 'Draft', signedBy: null };

  const notices = [
    { id: 'NT-03', title: 'Science week starts Monday', body: 'Each class presents one working model in the main hall, 10:00–13:00. Class teachers to share team lists by Friday.', date: T, by: 'EM001', audience: 'All staff', reads: ['EM001', 'EM002', 'EM007', 'EM008', 'EM011'] },
    { id: 'NT-02', title: 'Revised evening study timings', body: 'From this week evening study runs 18:30–20:00 for grades 9–12 and 18:30–19:30 for grades 6–8.', date: addDays(T, -2), by: 'EM001', audience: 'All staff', reads: staff.slice(0, 18).map((e) => e.id) },
    { id: 'NT-01', title: 'Water tank cleaning on Saturday', body: 'Supply will be off 09:00–13:00 in the north and east blocks. House masters to inform students.', date: addDays(T, -5), by: 'EM021', audience: 'House masters', reads: staff.slice(0, 24).map((e) => e.id) },
  ];

  const events = [
    { id: 'EV1', title: 'Science week', date: addDays(T, 3), start: '10:00', end: '13:00', kind: 'event' },
    { id: 'EV2', title: 'Parent visiting day', date: addDays(T, 5), start: '14:00', end: '17:00', kind: 'event' },
    { id: 'EV3', title: 'Staff meeting', date: addDays(T, 1), start: '16:00', end: '17:00', kind: 'meeting' },
    { id: 'EV4', title: 'House football final', date: addDays(T, 2), start: '16:30', end: '18:00', kind: 'event' },
    { id: 'EV5', title: 'Unit test, grade 10', date: T, start: '09:00', end: '10:30', kind: 'exam' },
  ];

  const audit = [
    { at: `${T}T06:20`, by: 'EM006', role: 'warden', area: 'Hostel', what: 'Closed Morning check-in · Udaygiri' },
    { at: `${T}T07:31`, by: 'EM025', role: 'gate', area: 'Passes', what: 'Recorded exit · CP-0007' },
    { at: `${T}T08:42`, by: 'EM023', role: 'nurse', area: 'Health', what: 'Admitted HR-001' },
    { at: `${T}T09:05`, by: 'EM007', role: 'teacher', area: 'Attendance', what: 'Submitted attendance · 6A' },
    { at: `${addDays(T, -1)}T21:40`, by: 'EM003', role: 'warden', area: 'Hostel', what: 'Closed Night check-in · Aravali' },
  ];

  const notifs = [
    { id: 'N1', at: `${T}T06:21`, text: 'Morning check-in, Udaygiri: 1 student not accounted for', read: false },
    { id: 'N2', at: `${T}T08:42`, text: 'Health room admission recorded', read: false },
    { id: 'N3', at: `${addDays(T, -1)}T18:10`, text: 'Three campus passes waiting for approval', read: true },
  ];

  const duties = makeDuties(staff);
  const modOn = (date: string) => duties.find((x) => x.type === 'mod' && x.date === date)?.assignee;
  if (duty[T]) duty[T].officer = modOn(T) || duty[T].officer;
  if (duty[y]) duty[y].officer = modOn(y) || duty[y].officer;

  return {
    v: 4,
    duties,
    school: { id: 'jnvrr', name: 'Jawahar Navodaya Vidyalaya, Rangareddy', short: 'JNV Rangareddy', year: '2026–27', city: 'Rangareddy, Telangana' },
    students, staff, roleUser, att, passes, health, checkins, cards, staffAtt, leaves, duty, notices, events, audit, notifs,
    ...makeExtras(staff, active),
  };
}

export type Data = ReturnType<typeof makeSeed>;

// SHA-256 token for an ID card, computed with Web Crypto.
export async function cardToken(id: string, salt = 'nivas-sample-salt') {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${id}`));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}
