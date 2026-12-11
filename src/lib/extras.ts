// Extra sample data for the wider modules. Fictional throughout.
import { CLASSES, addDays, pad, schoolDays, today } from './data';

import { schoolInfo } from './schools';
// The current school (changes when the developer switches schools).
export const SCHOOL = { get id() { return 'jnv' + schoolInfo().id; }, get name() { return schoolInfo().name; }, get short() { return schoolInfo().short; }, get city() { return schoolInfo().city; } };

export const SUBJECTS = ['Mathematics', 'Science', 'English', 'Hindi', 'Social science', 'Computer science', 'Art', 'Physical education'];
export const PERIODS = ['08:10', '09:00', '09:50', '11:00', '11:50', '13:30', '14:20'];
export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const MEALS = [
  { id: 'breakfast', label: 'Breakfast', time: '07:45' },
  { id: 'lunch', label: 'Lunch', time: '12:40' },
  { id: 'snacks', label: 'Evening snacks', time: '17:30' },
  { id: 'dinner', label: 'Dinner', time: '20:00' },
];
export const CARD_FLOW = ['Draft', 'Pending approval', 'Approved', 'Printed', 'Issued', 'Lost', 'Damaged', 'Replacement requested', 'Replaced', 'Expired', 'Revoked', 'Rejected', 'Active'];
export const TASK_STATES = ['Assigned', 'In progress', 'Submitted', 'Returned', 'Completed'];
export const FEEDS = [
  { id: 'operations', label: 'Campus operations', hint: 'Routines, kitchen, labs, maintenance' },
  { id: 'achievements', label: 'Achievements', hint: 'Awards, results, competitions' },
  { id: 'duty', label: 'Duty rounds', hint: 'Rounds, check-ins, security notes' },
  { id: 'celebrations', label: 'Celebrations', hint: 'Albums from events and festivals' },
];
export const CAREER_Q = [
  ['Analytical', 'I enjoy finding patterns in numbers or puzzles.'],
  ['Analytical', 'I like working out how machines or systems work.'],
  ['Creative', 'I enjoy drawing, writing stories or making music.'],
  ['Creative', 'I like designing things that look good.'],
  ['People', 'I enjoy helping friends solve their problems.'],
  ['People', 'I like explaining things to others.'],
  ['Nature', 'I enjoy working with plants, animals or the outdoors.'],
  ['Nature', 'I am curious about how the body and health work.'],
  ['Leading', 'I like organising events or leading a team.'],
  ['Leading', 'I enjoy persuading people with good arguments.'],
  ['Practical', 'I like building or fixing things with my hands.'],
  ['Practical', 'I enjoy sports, physical tasks or field work.'],
];
export const CAREERS = [
  { name: 'Software engineer', area: 'Analytical', route: 'Degree', subjects: 'Maths, Computer science' },
  { name: 'Data analyst', area: 'Analytical', route: 'Degree', subjects: 'Maths, Statistics' },
  { name: 'Civil engineer', area: 'Practical', route: 'Degree', subjects: 'Maths, Physics' },
  { name: 'Electrician', area: 'Practical', route: 'ITI', subjects: 'Science' },
  { name: 'Doctor', area: 'Nature', route: 'Professional', subjects: 'Biology, Chemistry' },
  { name: 'Nurse', area: 'Nature', route: 'Diploma', subjects: 'Biology' },
  { name: 'Agricultural scientist', area: 'Nature', route: 'Degree', subjects: 'Biology, Chemistry' },
  { name: 'Teacher', area: 'People', route: 'Degree', subjects: 'Any' },
  { name: 'Psychologist', area: 'People', route: 'Degree', subjects: 'Biology, Humanities' },
  { name: 'Graphic designer', area: 'Creative', route: 'Diploma', subjects: 'Art' },
  { name: 'Architect', area: 'Creative', route: 'Professional', subjects: 'Maths, Art' },
  { name: 'Journalist', area: 'Creative', route: 'Degree', subjects: 'English, Social science' },
  { name: 'Civil services officer', area: 'Leading', route: 'Multiple', subjects: 'Any' },
  { name: 'Entrepreneur', area: 'Leading', route: 'Multiple', subjects: 'Any' },
  { name: 'Lawyer', area: 'Leading', route: 'Professional', subjects: 'English, Social science' },
  { name: 'Defence officer', area: 'Practical', route: 'Multiple', subjects: 'Maths, Physics' },
  { name: 'Chartered accountant', area: 'Analytical', route: 'Professional', subjects: 'Maths, Commerce' },
  { name: 'Sports coach', area: 'Practical', route: 'Diploma', subjects: 'Physical education' },
];
export const BUDGET_HEADS = [
  { id: 'H1', name: 'Science and maths learning kits', cap: 150000 },
  { id: 'H2', name: 'Robotics and tinkering lab consumables', cap: 120000 },
  { id: 'H3', name: 'Digital safety awareness', cap: 30000 },
  { id: 'H4', name: 'Guidance and career counselling', cap: 50000 },
  { id: 'H5', name: 'Learning platform and digital content', cap: 90000 },
  { id: 'H6', name: 'Sports equipment and coaching', cap: 100000 },
  { id: 'H7', name: 'Art and culture programme', cap: 80000 },
  { id: 'H8', name: 'Library books', cap: 40000 },
  { id: 'H9', name: 'Student identity cards', cap: 60000 },
  { id: 'H10', name: 'Exposure visits', cap: 200000 },
];
export const PROGRAMMES = [
  { id: 'tinker', name: 'Tinkering and robotics lab', head: 'H2', icon: 'labs', pillars: ['Lab inventory and consumables log', 'Student batches and project tracking', 'Inter-school innovation challenges', 'Mentor feedback on each project'] },
  { id: 'safety', name: 'Digital safety club', head: 'H3', icon: 'shield', pillars: ['Monthly awareness sessions', 'Student ambassadors', 'Confidential concern reporting', 'Guardian advisories'] },
  { id: 'careers', name: 'Career guidance', head: 'H4', icon: 'people', pillars: ['Interest check for grades 9–12', 'Counsellor sessions and notes', 'Entrance exam calendar', 'Alumni mentor pairing'] },
  { id: 'learning', name: 'Learning platform', head: 'H5', icon: 'reports', pillars: ['Lesson and homework sharing', 'Chapter quizzes with auto-marking', 'Remedial practice tracks', 'Offline lessons on phones'] },
];

export function makeExtras(staff: any[], students: any[]) {
  let s = 777;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)];
  const T = today();
  const teachers = staff.filter((e) => e.role === 'teacher' || e.role === 'warden');

  const tasks = [
    { id: 'TK-01', title: 'Kitchen hygiene inspection', area: 'Dining', assignee: 'EM024', by: 'EM001', due: `${T}T11:00`, priority: 'High', status: 'Completed', checklist: [['Floor and drains clean', true], ['Cold storage below 5°C', true], ['Staff caps and gloves', true]], evidence: ['kitchen-inspection.jpg'], notes: 'All clear.' },
    { id: 'TK-02', title: 'Drinking water filter check, north block', area: 'Maintenance', assignee: 'EM003', by: 'EM001', due: `${T}T16:00`, priority: 'Normal', status: 'In progress', checklist: [['Check filter indicator', true], ['Note flow rate', false], ['Log next service date', false]], evidence: [], notes: '' },
    { id: 'TK-03', title: 'Evening study supervision, grade 10', area: 'Academics', assignee: 'EM013', by: 'EM002', due: `${T}T20:00`, priority: 'Normal', status: 'Assigned', checklist: [['Attendance in study hall', false], ['Phones collected', false]], evidence: [], notes: '' },
    { id: 'TK-04', title: 'Fire extinguisher monthly check', area: 'Safety', assignee: 'EM025', by: 'EM001', due: `${addDays(T, -1)}T17:00`, priority: 'High', status: 'Assigned', checklist: [['Pressure gauge in green', false], ['Seal intact', false], ['Tag signed', false]], evidence: [], notes: '' },
    { id: 'TK-05', title: 'Science week model list', area: 'Academics', assignee: 'EM008', by: 'EM001', due: `${addDays(T, 2)}T13:00`, priority: 'Normal', status: 'Submitted', checklist: [['Collect lists from class teachers', true], ['Book main hall', true]], evidence: ['model-list.pdf'], notes: 'Lists collected from 14 classes.' },
    { id: 'TK-06', title: 'Sports store stock count', area: 'Sports', assignee: 'EM037', by: 'EM002', due: `${addDays(T, -3)}T15:00`, priority: 'Low', status: 'Returned', checklist: [['Count balls and nets', true], ['List damaged items', false]], evidence: [], notes: 'Please add the damaged items list.' },
  ];

  // timetable: class -> day -> period -> {subject, teacher}
  const subjTeacher: Record<string, string> = {
    Mathematics: 'EM018', Science: 'EM019', English: 'EM008', Hindi: 'EM007', 'Social science': 'EM006', 'Computer science': 'EM020', Art: 'EM036', 'Physical education': 'EM037',
  };
  const timetable: Record<string, string[][]> = {};
  CLASSES.forEach((c, ci) =>
    (timetable[c] = DAYS.map((_, di) => PERIODS.map((__, pi) => SUBJECTS[(ci + di * 3 + pi * 2) % SUBJECTS.length]))),
  );
  const roster = DAYS.map((day, i) => ({
    day,
    morning: teachers[(i * 3) % teachers.length].id,
    games: teachers[(i * 3 + 1) % teachers.length].id,
    study: teachers[(i * 3 + 2) % teachers.length].id,
    night: staff[2 + (i % 4)].id,
  }));

  const staffCards: Record<string, string> = {};
  staff.forEach((e, i) => (staffCards[e.id] = i < 20 ? 'Issued' : i < 23 ? 'Printed' : 'Draft'));

  const diets: Record<string, string> = {};
  students.filter((_, i) => i % 23 === 0).forEach((x, i) => (diets[x.id] = ['No onion or garlic', 'Diabetic diet', 'Lactose free', 'Soft diet (health room)'][i % 4]));
  const meals: Record<string, Record<string, number>> = {};
  schoolDays(6).concat([T]).forEach((d) => {
    meals[d] = {};
    ['breakfast', 'lunch', 'snacks', 'dinner'].forEach((m, mi) => {
      if (d === T && mi > 1) return;
      meals[d][m] = 236 + Math.floor(r() * 10);
    });
  });

  const proposals = [
    { id: 'PR-01', title: 'Robotics kits and mentoring', items: [{ head: 'H2', amount: 110000, quarter: 'Q3', beneficiaries: 120 }], status: 'Sanctioned', provider: 'Sample STEM provider', created: addDays(T, -40) },
    { id: 'PR-02', title: 'Digital safety sessions', items: [{ head: 'H3', amount: 25000, quarter: 'Q3', beneficiaries: 250 }], status: 'In delivery', provider: 'Sample awareness trust', created: addDays(T, -30) },
    { id: 'PR-03', title: 'Career guidance programme', items: [{ head: 'H4', amount: 45000, quarter: 'Q4', beneficiaries: 108 }], status: 'Committee review', provider: 'Sample counselling centre', created: addDays(T, -6) },
    { id: 'PR-04', title: 'Library refresh', items: [{ head: 'H8', amount: 38000, quarter: 'Q4', beneficiaries: 250 }], status: 'Draft', provider: 'Local book distributor', created: addDays(T, -1) },
  ];
  const deliveries = [
    { id: 'DL-01', proposal: 'PR-02', session: 'Session 1: Safe passwords', date: addDays(T, -12), trainer: 'Sample trainer A', attendance: 118, evidence: ['attendance-sheet.pdf', 'session-photo-1.jpg'], status: 'Signed' },
    { id: 'DL-02', proposal: 'PR-02', session: 'Session 2: Spotting scams', date: addDays(T, -5), trainer: 'Sample trainer A', attendance: 121, evidence: ['attendance-sheet.pdf'], status: 'Evidence submitted' },
    { id: 'DL-03', proposal: 'PR-02', session: 'Session 3: Kind online', date: addDays(T, 4), trainer: 'Sample trainer B', attendance: 0, evidence: [], status: 'Scheduled' },
    { id: 'DL-04', proposal: 'PR-01', session: 'Kit handover and lab set-up', date: addDays(T, -20), trainer: 'Sample engineer', attendance: 40, evidence: ['handover-note.pdf', 'lab-photo.jpg'], status: 'Signed' },
  ];

  const posts = [
    { id: 'PO-1', feed: 'achievements', by: 'EM037', at: `${addDays(T, -1)}T18:20`, text: 'Aravali house wins the inter-house relay. Well run, everyone.', likes: 14, photos: 2 },
    { id: 'PO-2', feed: 'operations', by: 'EM024', at: `${T}T08:10`, text: 'New menu board up in the dining hall for this week.', likes: 6, photos: 1 },
    { id: 'PO-3', feed: 'duty', by: 'EM013', at: `${T}T07:45`, text: 'Assembly on science week done; morning rounds clear in all blocks.', likes: 3, photos: 0 },
    { id: 'PO-4', feed: 'achievements', by: 'EM011', at: `${addDays(T, -3)}T12:00`, text: 'Two grade 11 students selected for the district debate final.', likes: 21, photos: 1 },
    { id: 'PO-5', feed: 'operations', by: 'EM020', at: `${addDays(T, -2)}T15:30`, text: 'Computer lab has 10 new keyboards installed.', likes: 4, photos: 1 },
  ];
  const albums = [
    { id: 'AL-1', title: 'Independence day', kind: 'National day', year: '2026–27', photos: 48, cover: '#d48a1e' },
    { id: 'AL-2', title: 'Annual sports meet', kind: 'Sports', year: '2026–27', photos: 112, cover: '#14857f' },
    { id: 'AL-3', title: 'Harvest festival evening', kind: 'Cultural', year: '2026–27', photos: 65, cover: '#d0533d' },
    { id: 'AL-4', title: 'Science week 2025', kind: 'Academic', year: '2025–26', photos: 80, cover: '#4a52b0' },
  ];

  const exams = [
    { id: 'EX-1', name: 'Unit test 1', max: 25, date: addDays(T, -45) },
    { id: 'EX-2', name: 'Half-yearly', max: 80, date: addDays(T, -20) },
    { id: 'EX-3', name: 'Unit test 2', max: 25, date: addDays(T, 10) },
  ];
  const marks: Record<string, Record<string, number>> = {};
  students.forEach((st) => {
    ['EX-1', 'EX-2'].forEach((ex) =>
      ['Mathematics', 'Science', 'English', 'Social science'].forEach((sub) => {
        const max = ex === 'EX-1' ? 25 : 80;
        (marks[`${ex}|${sub}`] ||= {})[st.id] = Math.round(max * (0.45 + r() * 0.52));
      }),
    );
  });

  const counselling = [
    { id: 'CS-1', sid: students[180].id, topic: 'Choosing a stream after grade 10', status: 'Requested', at: `${T}T09:30` },
    { id: 'CS-2', sid: students[200].id, topic: 'Preparing for entrance exams', status: 'Scheduled', at: `${addDays(T, 1)}T15:00` },
    { id: 'CS-3', sid: students[226].id, topic: 'Interest in design careers', status: 'Done', at: `${addDays(T, -4)}T15:00` },
  ];

  const staffBy = (pred: (e: any) => boolean) => staff.find(pred)?.id;
  const P = staffBy((e) => e.title === 'Principal');
  const CA = staffBy((e) => e.title.startsWith('Catering'));
  const HM = (h: string) => staffBy((e) => e.house === h);
  const chat = [
    { id: 'M1', ch: 'announcements', by: P, at: `${addDays(T, -1)}T19:30`, text: 'Inspection team visits on Monday. Please keep registers updated and dormitories in order.', photos: [] },
    { id: 'M2', ch: 'general', by: staff[7].id, at: `${T}T07:10`, text: 'Good morning everyone. Physics lab is booked for grade 11 practicals till 11:00.', photos: [] },
    { id: 'M3', ch: 'general', by: staff[15].id, at: `${T}T07:25`, text: 'Telugu elocution entries close on Friday. Class teachers, please send names.', photos: [] },
    { id: 'M4', ch: 'duty', by: staff[6].id, at: `${T}T06:20`, text: 'MOD update: rising bell and PT done, all houses present at the ground.', photos: [] },
    { id: 'M5', ch: 'duty', by: staff[24].id, at: `${T}T07:35`, text: 'Gate: two students left on approved passes with their parents.', photos: [] },
    { id: 'M6', ch: 'mess', by: CA, at: `${T}T08:20`, text: 'Breakfast served: idli, sambar and chutney. Milk delivery came at 06:10.', photos: [] },
    { id: 'M7', ch: 'mess', by: staff[26].id, at: `${T}T11:50`, text: 'Lunch ready: rice, dal, cabbage curry, curd. Extra chapatis for the sports team.', photos: [] },
    { id: 'M8', ch: 'house-aravali', by: HM('Aravali'), at: `${addDays(T, -1)}T21:40`, text: 'Night roll call done, all present. Two fans need repair in room N-112.', photos: [] },
    { id: 'M9', ch: 'house-nilgiri', by: HM('Nilgiri'), at: `${addDays(T, -1)}T21:35`, text: 'All present. One student in the sick room overnight with fever.', photos: [] },
    { id: 'M10', ch: 'activities', by: staff[35].id, at: `${addDays(T, -1)}T17:45`, text: '', photos: [], activity: { title: 'Rangoli competition, house-wise', date: addDays(T, -1), time: '15:30–17:00', place: 'Assembly ground', participants: 64, summary: 'Each house made two rangolis on the theme of the harvest festival. Nilgiri won first place, Shivalik second.' } },
    { id: 'M11', ch: 'activities', by: staff[19].id, at: `${addDays(T, -2)}T16:40`, text: '', photos: [], activity: { title: 'ATL session: line-following robot', date: addDays(T, -2), time: '14:00–16:00', place: 'ATL lab', participants: 24, summary: 'Grade 8 teams wired IR sensors and tested their robots on a printed track. Three teams finished the course.' } },
    { id: 'M12', ch: 'general', by: P, at: `${T}T09:05`, text: 'Thank you all for the smooth science week preparations. Keep it up.', photos: [] },
  ];
  return { chat, tasks, timetable, subjTeacher, roster, cover: [], staffCards, diets, meals, proposals, deliveries, posts, albums, exams, marks, counselling, careerAnswers: {} as Record<string, number[]> };
}
