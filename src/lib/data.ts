// Sample data generator. Everything here is fictional.
import { makeExtras } from './extras';
import { makeDuties } from './duties';
import { STUDENT_ROWS, ASSESSMENT } from './students';
import { ROSTER } from './roster';
import { schoolInfo, getSchool, withSchool, code } from './schools';
import { makeMore, MORE_PERMS } from './more';

export const HOUSES = ['Aravali', 'Nilgiri', 'Shivalik', 'Udaygiri'] as const;
export const HOUSE_COLOR: Record<string, string> = {
  Aravali: '#2f6fc9',
  Nilgiri: '#1f8a4c',
  Shivalik: '#c93a32',
  Udaygiri: '#d69a12',
};
export const SESSIONS = ['Wake-up', 'Morning PT', 'Games', 'Evening prep', 'Dinner', 'Night', 'Late round'] as const;
export const SESSION_TIME: Record<string, string> = { 'Wake-up': '05:30', 'Morning PT': '06:00', Games: '16:30', 'Evening prep': '18:30', Dinner: '20:00', Night: '21:30', 'Late round': '23:00' };
export const STUDENT_STATUSES = ['Active', 'On leave', 'Suspended', 'Transferred', 'Withdrawn', 'Alumni'];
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

/** Staff ID code by department: RR-PR01 principal, RR-ADM01 administration/office, RR-IT01 IT, RR-SC01 science, RR-MT01 maths, and so on. */
export function deptCode(row: { title: string; role: string; area?: string; prefix?: string }): string {
  const t = row.title.toLowerCase();
  if (row.role === 'principal') return 'PR';
  if (row.role === 'vp') return 'VP';
  if (row.role === 'office') return 'ADM';
  if (row.role === 'nurse') return 'HL';
  if (row.role === 'gate') return 'SEC';
  if (/mathemat/.test(t)) return 'MT';
  if (/science|physics|chemistry|biology/.test(t)) return 'SC';
  if (/computer|\bit\b/.test(t)) return 'IT';
  if (/hindi/.test(t)) return 'HN';
  if (/english|german/.test(t)) return 'EN';
  if (/telugu/.test(t)) return 'TL';
  if (/social|history|economics|commerce/.test(t)) return 'SS';
  if (/counsellor/.test(t)) return 'CN';
  if (/art|music|pet|librarian/.test(t)) return 'AR';
  if (row.role === 'staff') return 'ST';
  return row.prefix || 'TG';
}
/** Student sign-in ID: RR + class + section + roll, for example RR-6A01. */
export const studentLogin = (s: { cls: string; roll: number }) => `${code()}-${s.cls}${String(s.roll).padStart(2, '0')}`;

/** One sign-in account per student, derived from the student list so it is always in step with class and section. */
export const studentAccounts = (students: any[]) =>
  students.map((x) => ({ id: `SA${x.id.slice(2)}`, login: studentLogin(x), name: x.name, title: `Student · Grade ${x.cls}`, role: 'student', sid: x.id, house: x.house, classOf: null, phone: '', email: '', joined: x.joined, status: ['Transferred', 'Withdrawn'].includes(x.status) ? 'Left' : 'Active' }));

export type Role = 'admin' | 'schooladmin' | 'commissioner' | 'principal' | 'vp' | 'teacher' | 'warden' | 'gate' | 'office' | 'nurse' | 'staff' | 'parent' | 'student';
export const ROLES: { id: Role; label: string }[] = [
  { id: 'principal', label: 'Principal' },
  { id: 'teacher', label: 'Class teacher' },
  { id: 'warden', label: 'House master' },
  { id: 'gate', label: 'Gate desk' },
  { id: 'office', label: 'Office' },
  { id: 'nurse', label: 'Nurse' },
  { id: 'vp', label: 'Vice Principal' },
  { id: 'staff', label: 'Support staff' },
  { id: 'admin', label: 'Super admin' },
  { id: 'schooladmin', label: 'School admin' },
  { id: 'commissioner', label: 'Commissioner' },
  { id: 'parent', label: 'Parent' },
  { id: 'student', label: 'Student' },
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
  ...(MORE_PERMS as any),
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

export function makeSeed(sid?: string) { const id = sid || getSchool(); return withSchool(id, () => seedFor(id)); }
function seedFor(sid: string) {
  const sc = schoolInfo(sid); const isRR = sc.id === 'rr';
  let s = isRR ? 20261 : 77311 + sc.code.length * 13;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)];
  const T = today();

  const students: any[] = [];
  const assessment: Record<string, number[]> = {};
  let n = 1;
  const BLOOD = ['A+', 'B+', 'O+', 'AB+', 'O-', 'A-'];
  const add = (name: string, cls: string, gender: 'M' | 'F', roll: number, houseIdx: number) => {
    const g = Number(cls.slice(0, -1));
    const ln = pick(LAST);
    students.push({
      id: `ST${pad(n, 4)}`,
      name,
      cls,
      roll,
      gender,
      house: HOUSES[houseIdx % 4],
      room: `${gender === 'F' ? 'G' : 'B'}${HOUSES[houseIdx % 4][0]}-${100 + Math.floor(r() * 12) + 1}`,
      blood: pick(BLOOD),
      dob: `${2020 - g}-${pad(1 + Math.floor(r() * 12))}-${pad(1 + Math.floor(r() * 28))}`,
      guardian: `${pick(FIRST.filter((_, i) => i % 2 === 0))} ${ln}`,
      relation: pick(['Father', 'Mother', 'Guardian']),
      phone: `+91 90000 ${pad(10000 + n, 5)}`,
      status: n % 97 === 0 ? 'Transferred' : n % 131 === 0 ? 'On leave' : 'Active',
      joined: `${2026 - (g - 6)}-06-${pad(1 + Math.floor(r() * 20))}`,
    });
    n++;
  };
  // Grades 6–9: the owner's student sheet. Houses are spread evenly (boys and girls separately).
  CLASSES.forEach((c) => {
    const rows = isRR ? STUDENT_ROWS.filter((x) => x[1] === c) : [];
    if (!rows.length) return;
    const hc = { M: 0, F: 0 } as Record<string, number>;
    rows.forEach((x, i) => { add(x[0], c, x[2], i + 1, hc[x[2]]++ + (x[2] === 'F' ? 2 : 0)); assessment[students[students.length - 1].id] = x[3]; });
  });
  // Grades 10–12: generated sample students.
  CLASSES.filter((c) => !isRR || !STUDENT_ROWS.some((x) => x[1] === c)).forEach((c) => {
    for (let i = 1; i <= (isRR ? 18 : 28); i++) {
      const k = Math.floor(r() * FIRST.length);
      add(`${FIRST[k]} ${pick(LAST)}`, c, k % 2 === 0 ? 'M' : 'F', i, i);
    }
  });

  const seq: Record<string, number> = {};
  const staff: any[] = ROSTER.map((row, i) => {
    const pf = deptCode(row);
    seq[pf] = (seq[pf] || 0) + 1;
    return {
      id: `EM${pad(i + 1, 3)}`,
      login: row.role === 'admin' ? 'Yesh-05' : `${sc.code}-${pf}${pad(seq[pf])}`,
      name: isRR || row.role === 'admin' ? row.name : i === 0 ? 'A. Ravinder Reddy' : i === 1 ? 'P. Sunitha Rao' : `${FIRST[(i * 5) % FIRST.length]} ${LAST[(i * 3 + 1) % LAST.length]}`,
      title: row.title,
      area: row.area,
      role: row.role,
      house: row.house,
      classOf: i >= 6 && i <= 19 ? CLASSES[i - 6] : null,
      phone: '',
      email: '',
      joined: `${2012 + (i % 13)}-07-01`,
      status: 'Active',
    };
  });
  // School administrators (the school admin and a sub admin have the same powers) and the commissioner, who sees only school totals.
  [['School administrator', `${sc.code}-SA01`, 'Administration'], ['Sub administrator', `${sc.code}-SA02`, 'Administration']].forEach(([title, login, area], k) => staff.push({ id: `EM${pad(staff.length + 1, 3)}`, login, name: isRR ? (k ? 'K. Anitha' : 'G. Narsimha Rao') : (k ? 'S. Vasantha' : 'B. Mallikarjun'), title, area, role: 'schooladmin', house: null, classOf: null, phone: '', email: '', joined: '2018-07-01', status: 'Active' }));
  staff.push({ id: `EM${pad(staff.length + 1, 3)}`, login: 'COM-01', name: 'Regional Commissioner', title: 'Commissioner', area: 'Oversight', role: 'commissioner', house: null, classOf: null, phone: '', email: '', joined: '2018-07-01', status: 'Active' });
  const roleUser: Record<Role, string> = {
    schooladmin: staff.find((e) => e.role === 'schooladmin')?.id || 'EM001',
    commissioner: staff.find((e) => e.role === 'commissioner')?.id || 'EM001',
    principal: 'EM001',
    admin: staff.find((e) => e.role === 'admin')?.id || 'EM001',
    teacher: 'EM013',
    warden: 'EM003',
    gate: 'EM025',
    office: 'EM021',
    nurse: 'EM023',
    vp: 'EM002',
    staff: 'EM024',
    parent: 'PG0001',
    student: 'SA0001',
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
    checkins.push({ id: `CI-${cid++}`, date: T, house: h, session: 'Wake-up', marks, status: 'closed', by: staff[2 + hi].id, closedAt: `${T}T06:20` });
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
    { id: 'NT-03', title: 'Science week starts Monday', body: 'Each class presents one working model in the main hall, 10:00–13:00. Class teachers to share team lists by Friday.', date: T, by: 'EM001', audience: 'All staff', reads: ['EM001', 'EM002', 'EM007', 'EM008', 'EM011'], confirm: false, acks: {} as Record<string, string> },
    { id: 'NT-02', title: 'Revised evening study timings', body: 'From this week evening study runs 18:30–20:00 for grades 9–12 and 18:30–19:30 for grades 6–8.', date: addDays(T, -2), by: 'EM001', audience: 'All staff', reads: staff.slice(0, 18).map((e) => e.id), confirm: true, acks: {} as Record<string, string> },
    { id: 'NT-01', title: 'Water tank cleaning on Saturday', body: 'Supply will be off 09:00–13:00 in the north and east blocks. House masters to inform students.', date: addDays(T, -5), by: 'EM021', audience: 'House masters', reads: staff.slice(0, 24).map((e) => e.id), confirm: false, acks: {} as Record<string, string> },
  ];

  const events = [
    { id: 'EV1', title: 'Science week', date: addDays(T, 3), start: '10:00', end: '13:00', kind: 'event' },
    { id: 'EV2', title: 'Parent visiting day', date: addDays(T, 5), start: '14:00', end: '17:00', kind: 'event' },
    { id: 'EV3', title: 'Staff meeting', date: addDays(T, 1), start: '16:00', end: '17:00', kind: 'meeting' },
    { id: 'EV4', title: 'House football final', date: addDays(T, 2), start: '16:30', end: '18:00', kind: 'event' },
    { id: 'EV5', title: 'Unit test, grade 10', date: T, start: '09:00', end: '10:30', kind: 'exam' },
  ];

  const audit = [
    { at: `${T}T06:20`, by: 'EM006', role: 'warden', area: 'Hostel', what: 'Closed Wake-up roll call · Udaygiri' },
    { at: `${T}T07:31`, by: 'EM025', role: 'gate', area: 'Passes', what: 'Recorded exit · CP-0007' },
    { at: `${T}T08:42`, by: 'EM023', role: 'nurse', area: 'Health', what: 'Admitted HR-001' },
    { at: `${T}T09:05`, by: 'EM007', role: 'teacher', area: 'Attendance', what: 'Submitted attendance · 6A' },
    { at: `${addDays(T, -1)}T21:40`, by: 'EM003', role: 'warden', area: 'Hostel', what: 'Closed Night check-in · Aravali' },
  ];

  const notifs: any[] = [
    { id: 'N1', at: `${T}T06:21`, text: 'Wake-up roll call, Udaygiri: 1 student not accounted for', read: false, roles: ['principal', 'vp', 'warden'] },
    { id: 'N2', at: `${T}T08:42`, text: 'Health room admission recorded', read: false, roles: ['principal', 'vp', 'warden', 'nurse'] },
    { id: 'N3', at: `${addDays(T, -1)}T18:10`, text: 'Three campus passes waiting for approval', read: true, roles: ['principal', 'vp', 'office', 'warden', 'gate'] },
  ];

  const more = makeMore(students, staff, active);
  const duties = makeDuties(staff);
  const modOn = (date: string) => duties.find((x) => x.type === 'mod' && x.date === date)?.assignee;
  if (duty[T]) duty[T].officer = modOn(T) || duty[T].officer;
  if (duty[y]) duty[y].officer = modOn(y) || duty[y].officer;

  return {
    v: 6,
    assessment: { ...ASSESSMENT, scores: assessment },
    // Sample RFID card UIDs (4 bytes, hex), one per student. Real UIDs are set when cards are issued (RFID attendance → Cards).
    rfid: Object.fromEntries(students.map((x: any, i: number) => [(0x04a1b200 + i * 7919).toString(16).toUpperCase().padStart(8, '0'), x.id])),
    rfidLog: [] as any[],
    duties,
    school: { id: sc.id === 'rr' ? 'jnvrr' : `jnv${sc.id}`, name: sc.name, short: sc.short, year: '2026–27', city: sc.city },
    classLeaders: [] as any[],
    housePoints: [] as any[],
    conduct: [] as any[],
    certs: [] as any[],
    lostFound: [] as any[],
    schoolStats: [] as any[],
    roster: students.map((x: any) => ({ id: x.id, name: x.name, roll: x.roll, cls: x.cls, house: x.house, status: x.status })),
    students, staff, roleUser, att, passes, health, checkins, cards, staffAtt, leaves, duty, events, audit, notifs,
    ...more, notices: [...notices, ...more.parentNotices],
    ...makeExtras(staff, active),
  };
}

export type Data = ReturnType<typeof makeSeed>;

// SHA-256 token for an ID card, computed with Web Crypto.
export async function cardToken(id: string, salt = 'nivas-sample-salt') {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${id}`));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}
