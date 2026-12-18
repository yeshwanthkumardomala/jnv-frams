// Sample data for the second wave of modules (parents, welfare, medical, mess, maintenance, library, exams...). Fictional.
import { addDays, pad, today } from './data';
import { code } from './schools';

export const MORE_PERMS: Record<string, { label: string; roles: string[] }> = {
  safeguard: { label: 'See the safeguarding log', roles: ['principal'] },
  complaints: { label: 'Read the complaint box', roles: ['principal', 'warden'] },
  muster: { label: 'Count students in an emergency', roles: ['principal', 'teacher', 'warden', 'nurse', 'gate', 'office'] },
  emergency: { label: 'Start or end an emergency', roles: ['principal', 'warden'] },
  meds: { label: 'Manage medicine and medical records', roles: ['nurse', 'principal'] },
  messplan: { label: 'Plan menus and manage stores', roles: ['office', 'warden', 'principal'] },
  fixTicket: { label: 'Work on maintenance tickets', roles: ['staff', 'office', 'principal'] },
  visitors: { label: 'Record visitors and vehicles', roles: ['gate', 'office', 'principal'] },
  assets: { label: 'Manage assets and lab items', roles: ['office', 'principal'] },
  library: { label: 'Issue and return books', roles: ['office', 'teacher', 'principal'] },
  classroom: { label: 'Homework, lesson plans, question bank', roles: ['teacher', 'principal'] },
  exams: { label: 'Plan exams and seating', roles: ['principal', 'office'] },
  hr: { label: 'See everyone’s leave and training', roles: ['principal', 'office'] },
  housePts: { label: 'Give house points', roles: ['principal', 'vp', 'teacher', 'warden'] },
  conduct: { label: 'Write conduct notes', roles: ['principal', 'vp', 'teacher', 'warden'] },
  certs: { label: 'Issue certificates', roles: ['principal', 'vp', 'office'] },
};

export function makeMore(students: any[], staff: any[], active: any[]) {
  let s = 4242;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const T = today();
  const guardians = students.map((x) => {
    const num = x.id.slice(2);
    return { id: `PG${num}`, login: `${code()}-P${num}`, name: x.guardian, title: `${x.relation} of ${x.name}`, role: 'parent', sid: x.id, house: null, classOf: null, phone: '', email: '', joined: x.joined, status: ['Transferred', 'Withdrawn'].includes(x.status) ? 'Left' : 'Active' };
  });

  const parentNotices = [
    { id: 'NT-P2', title: 'Parent visiting day', body: 'Visiting day is open 14:00–17:00. Please book a slot in My child → Visiting day. Bring an ID card.', date: addDays(T, -1), by: 'EM001', audience: 'All parents', reads: [] as string[], confirm: false, acks: {} as Record<string, string> },
    { id: 'NT-P1', title: 'Winter uniform and bedding', body: 'Students should carry two blankets and the winter uniform from this month.', date: addDays(T, -6), by: 'EM001', audience: 'All parents', reads: [] as string[], confirm: false, acks: {} as Record<string, string> },
  ];

  const pocketTx: any[] = [];
  active.slice(0, 30).forEach((x, i) => {
    pocketTx.push({ id: `PM-${pad(pocketTx.length + 1, 3)}`, sid: x.id, date: addDays(T, -20), type: 'Deposit', amt: 500, note: 'Deposited by guardian', by: 'EM021' });
    if (i % 3 === 0) pocketTx.push({ id: `PM-${pad(pocketTx.length + 1, 3)}`, sid: x.id, date: addDays(T, -9), type: 'Spend', amt: 60 + (i % 5) * 20, note: 'Canteen', by: 'EM021' });
  });

  const belongings = [
    { id: 'BL-1', sid: active[3].id, item: 'Trunk (blue)', qty: 1, status: 'With student', date: addDays(T, -30) },
    { id: 'BL-2', sid: active[9].id, item: 'Bedsheets', qty: 2, status: 'Laundry', date: addDays(T, -1) },
    { id: 'BL-3', sid: active[14].id, item: 'Uniform shirts', qty: 3, status: 'Laundry', date: addDays(T, -1) },
    { id: 'BL-4', sid: active[21].id, item: 'Cricket bat', qty: 1, status: 'Stored', date: addDays(T, -12) },
  ];

  const complaints = [
    { id: 'CB-3', at: `${addDays(T, -1)}T19:10`, cat: 'Food', house: 'Nilgiri', text: 'Curd was sour at dinner for two days.', status: 'Looking into', note: 'Mess in-charge informed.' },
    { id: 'CB-2', at: `${addDays(T, -4)}T21:00`, cat: 'Facilities', house: 'Shivalik', text: 'Two bathroom taps are leaking on the first floor.', status: 'Closed', note: 'Fixed. See maintenance MT-1003.' },
    { id: 'CB-1', at: `${addDays(T, -8)}T20:20`, cat: 'Bullying', house: 'Aravali', text: 'Some seniors take juniors’ snacks at night.', status: 'New', note: '' },
  ];
  const safeguard = [
    { id: 'SG-1', at: `${addDays(T, -3)}T11:30`, sid: active[40].id, type: 'Welfare concern', detail: 'Has seemed withdrawn for a week and eats little. Counsellor to talk to the student; house master to observe quietly.', by: 'EM001', status: 'Open' },
  ];
  const emergency = {
    active: null as null | { kind: string; at: string; by: string; safe: Record<string, string> },
    drills: [
      { id: 'DR-2', date: addDays(T, -18), kind: 'Fire drill', evac: '4 min 10 s', notes: 'All blocks clear. Assembly point B was crowded.', by: 'EM001' },
      { id: 'DR-1', date: addDays(T, -75), kind: 'Earthquake drill', evac: '5 min 40 s', notes: 'Hostel stairs were slow. Marshals appointed.', by: 'EM001' },
    ] as any[],
    past: [] as any[],
  };

  const meds = [
    { id: 'MD-1', name: 'Paracetamol 500 mg', unit: 'tablets', qty: 240, min: 100, expiry: addDays(T, 300), batch: 'PC2406' },
    { id: 'MD-2', name: 'ORS sachets', unit: 'sachets', qty: 30, min: 60, expiry: addDays(T, 200), batch: 'OR2501' },
    { id: 'MD-3', name: 'Cetirizine 10 mg', unit: 'tablets', qty: 80, min: 40, expiry: addDays(T, 35), batch: 'CT2312' },
    { id: 'MD-4', name: 'Antacid syrup', unit: 'bottles', qty: 8, min: 5, expiry: addDays(T, 120), batch: 'AN2502' },
    { id: 'MD-5', name: 'Antiseptic solution', unit: 'bottles', qty: 6, min: 4, expiry: addDays(T, -10), batch: 'AS2401' },
    { id: 'MD-6', name: 'Bandage rolls', unit: 'rolls', qty: 40, min: 20, expiry: addDays(T, 600), batch: 'BR2502' },
    { id: 'MD-7', name: 'Cough syrup', unit: 'bottles', qty: 12, min: 6, expiry: addDays(T, 50), batch: 'CS2503' },
    { id: 'MD-8', name: 'Digital thermometer strips', unit: 'packs', qty: 3, min: 5, expiry: addDays(T, 700), batch: 'TH2501' },
  ];
  const medLog: any[] = [];
  const growth: any[] = [];
  const immun: any[] = [];
  active.slice(0, 40).forEach((x, i) => {
    const g = Number(x.cls.slice(0, -1));
    const h = 118 + g * 6 + (i % 7);
    const w = 20 + g * 3.2 + (i % 5);
    growth.push({ id: `GR-${i}a`, sid: x.id, date: addDays(T, -180), h, w: Math.round(w * 10) / 10 });
    growth.push({ id: `GR-${i}b`, sid: x.id, date: addDays(T, -5), h: h + 3 + (i % 3), w: Math.round((w + 1.4 + (i % 4) * 0.3) * 10) / 10 });
    immun.push({ id: `IM-${i}`, sid: x.id, vaccine: i % 2 ? 'Td booster' : 'Typhoid', date: addDays(T, -200), next: i % 4 === 0 ? addDays(T, 12) : addDays(T, 160) });
  });
  const visits = [
    { id: 'DV-2', sid: active[5].id, date: addDays(T, -10), doctor: 'Dr. Ramya (visiting paediatrician)', note: 'Routine check. Advised iron-rich diet.' },
    { id: 'DV-1', sid: active[22].id, date: addDays(T, -26), doctor: 'Dr. Suresh (eye clinic)', note: 'Vision test. Spectacles prescribed.' },
  ];

  const menu: Record<string, Record<string, string>> = {
    Mon: { breakfast: 'Idli, sambar, chutney', lunch: 'Rice, dal, brinjal curry, curd', snacks: 'Sundal, tea', dinner: 'Chapati, aloo curry, rice, rasam' },
    Tue: { breakfast: 'Pongal, vada, chutney', lunch: 'Rice, sambar, beans poriyal, curd', snacks: 'Banana, milk', dinner: 'Rice, dal fry, cabbage fry' },
    Wed: { breakfast: 'Upma, chutney', lunch: 'Rice, rasam, ridge gourd curry, egg', snacks: 'Peanut chikki, tea', dinner: 'Chapati, mixed veg curry, rice' },
    Thu: { breakfast: 'Dosa, sambar', lunch: 'Veg biryani, raita', snacks: 'Biscuits, milk', dinner: 'Rice, dal, potato fry, curd' },
    Fri: { breakfast: 'Puri, potato curry', lunch: 'Rice, sambar, bhindi fry, curd', snacks: 'Sprouts chaat, tea', dinner: 'Chapati, paneer curry, rice' },
    Sat: { breakfast: 'Idli, podi, chutney', lunch: 'Rice, dal, cauliflower curry, egg', snacks: 'Fruit, milk', dinner: 'Rice, rasam, beans fry' },
    Sun: { breakfast: 'Poha, banana', lunch: 'Chicken or veg curry, rice, curd', snacks: 'Samosa, tea', dinner: 'Chapati, dal tadka, rice' },
  };
  // grams per student per day
  const rations = [
    { item: 'Rice', unit: 'kg', g: 300 }, { item: 'Wheat flour', unit: 'kg', g: 120 }, { item: 'Toor dal', unit: 'kg', g: 60 },
    { item: 'Vegetables', unit: 'kg', g: 250 }, { item: 'Milk', unit: 'L', g: 300 }, { item: 'Cooking oil', unit: 'L', g: 30 },
    { item: 'Sugar', unit: 'kg', g: 40 }, { item: 'Eggs', unit: 'pcs', g: 0.5 },
  ];
  const stock = rations.map((x, i) => ({ id: `SK-${i + 1}`, item: x.item, unit: x.unit, qty: [820, 210, 150, 90, 120, 75, 60, 400][i], min: [400, 120, 80, 120, 150, 40, 30, 300][i] }));
  const stockTx = [{ id: 'ST-1', item: 'Rice', date: addDays(T, -3), type: 'In', qty: 500, note: 'Vendor delivery', by: 'EM021' }];
  const bills = [
    { id: 'VB-2', vendor: 'Sri Lakshmi Provisions', date: addDays(T, -3), amt: 41200, note: 'Rice and dal', paid: false },
    { id: 'VB-1', vendor: 'Anjaneya Vegetables', date: addDays(T, -7), amt: 18650, note: 'Weekly vegetables', paid: true },
  ];
  const waste = [
    { id: 'WS-2', date: addDays(T, -1), meal: 'dinner', kg: 6, note: 'Rice left over' },
    { id: 'WS-1', date: addDays(T, -2), meal: 'lunch', kg: 4.5, note: 'Brinjal curry not liked' },
  ];

  const tickets = [
    { id: 'MT-1004', title: 'Light not working in Aravali dormitory, ground floor', area: 'Aravali house', priority: 'High', status: 'Assigned', assignee: staff.find((e) => /electric/i.test(e.title))?.id || staff[24].id, by: 'EM003', at: `${addDays(T, -1)}T18:30`, photo: null, doneAt: null, note: '' },
    { id: 'MT-1003', title: 'Leaking taps, Shivalik first-floor bathroom', area: 'Shivalik house', priority: 'Normal', status: 'Closed', assignee: staff[24].id, by: 'EM005', at: `${addDays(T, -4)}T09:10`, photo: null, doneAt: `${addDays(T, -3)}T15:00`, note: 'Washers replaced.' },
    { id: 'MT-1002', title: 'Broken bench near the basketball court', area: 'Sports field', priority: 'Low', status: 'Open', assignee: null, by: 'EM013', at: `${addDays(T, -2)}T16:40`, photo: null, doneAt: null, note: '' },
    { id: 'MT-1001', title: 'Water cooler in main block not cooling', area: 'Main block', priority: 'Normal', status: 'Open', assignee: null, by: 'EM001', at: `${T}T08:05`, photo: null, doneAt: null, note: '' },
  ];

  const visitors = [
    { id: 'VS-3', name: 'Ramesh Reddy', phone: '', whom: active[2].id, purpose: 'Meet son', in: `${T}T10:20`, out: null, photo: null, pass: 'V-031', vehicle: 'TS 08 AB 4412' },
    { id: 'VS-2', name: 'Nirmala Devi', phone: '', whom: active[17].id, purpose: 'Bring uniform', in: `${addDays(T, -1)}T15:05`, out: `${addDays(T, -1)}T15:40`, photo: null, pass: 'V-030', vehicle: '' },
    { id: 'VS-1', name: 'Courier (Blue Dart)', phone: '', whom: 'EM021', purpose: 'Delivery to office', in: `${addDays(T, -1)}T11:00`, out: `${addDays(T, -1)}T11:10`, photo: null, pass: 'V-029', vehicle: 'TS 09 UB 1180' },
  ];
  const vehicles = [
    { id: 'VH-2', plate: 'TS 10 EA 3321', kind: 'Vendor truck', who: 'Sri Lakshmi Provisions', in: `${addDays(T, -3)}T08:30`, out: `${addDays(T, -3)}T09:15` },
    { id: 'VH-1', plate: 'TS 07 TC 5502', kind: 'School bus', who: 'Driver, Bus 2', in: `${T}T07:10`, out: null },
  ];

  const assets = [
    { id: 'AS-001', name: 'Desktop computers', cat: 'IT', loc: 'Computer lab', qty: 30, cond: 'Good', bought: '2023-08-01', value: 1260000 },
    { id: 'AS-002', name: 'Projectors', cat: 'IT', loc: 'Classrooms', qty: 14, cond: 'Good', bought: '2022-06-15', value: 560000 },
    { id: 'AS-003', name: 'Student cots', cat: 'Hostel', loc: 'Dormitories', qty: 440, cond: 'Fair', bought: '2019-05-10', value: 1760000 },
    { id: 'AS-004', name: 'Water purifiers', cat: 'Facilities', loc: 'All houses', qty: 8, cond: 'Good', bought: '2024-01-12', value: 240000 },
    { id: 'AS-005', name: 'Generator 62 kVA', cat: 'Facilities', loc: 'Power room', qty: 1, cond: 'Good', bought: '2021-03-02', value: 780000 },
    { id: 'AS-006', name: 'Microscopes', cat: 'Lab', loc: 'Biology lab', qty: 18, cond: 'Good', bought: '2020-07-07', value: 270000 },
    { id: 'AS-007', name: 'Physics lab kits', cat: 'Lab', loc: 'Physics lab', qty: 12, cond: 'Fair', bought: '2020-07-07', value: 96000 },
    { id: 'AS-008', name: 'Chemistry glassware sets', cat: 'Lab', loc: 'Chemistry lab', qty: 20, cond: 'Needs repair', bought: '2020-07-07', value: 60000 },
    { id: 'AS-009', name: 'Robotics kits', cat: 'Lab', loc: 'Tinkering lab', qty: 10, cond: 'Good', bought: '2025-02-20', value: 150000 },
    { id: 'AS-010', name: 'Football goalposts', cat: 'Sports', loc: 'Playground', qty: 2, cond: 'Good', bought: '2022-11-01', value: 45000 },
  ];

  const books = [
    ['Wings of Fire', 'A. P. J. Abdul Kalam', 4], ['Malgudi Days', 'R. K. Narayan', 3], ['Discovery of India', 'Jawaharlal Nehru', 2],
    ['Panchatantra Tales', 'Vishnu Sharma', 5], ['A Brief History of Time', 'Stephen Hawking', 2], ['Gitanjali', 'Rabindranath Tagore', 2],
    ['Swami and Friends', 'R. K. Narayan', 3], ['Ignited Minds', 'A. P. J. Abdul Kalam', 3], ['Our Environment', 'NCERT', 6],
    ['Mathematics for Class 8', 'NCERT', 8], ['Science for Class 9', 'NCERT', 8], ['Telugu Vachanam', 'Various', 3],
  ].map((b, i) => ({ id: `BK-${pad(i + 1, 3)}`, title: b[0], author: b[1], copies: b[2] }));
  const loans = [
    { id: 'LN-4', bookId: 'BK-001', sid: active[11].id, issued: addDays(T, -9), due: addDays(T, 5), returned: null },
    { id: 'LN-3', bookId: 'BK-002', sid: active[30].id, issued: addDays(T, -20), due: addDays(T, -6), returned: null },
    { id: 'LN-2', bookId: 'BK-004', sid: active[48].id, issued: addDays(T, -15), due: addDays(T, -1), returned: addDays(T, -2) },
    { id: 'LN-1', bookId: 'BK-005', sid: active[60].id, issued: addDays(T, -3), due: addDays(T, 11), returned: null },
  ];

  const examSubjects = ['English', 'Mathematics', 'Science', 'Social science', 'Hindi', 'Telugu'];
  const examSlots: any[] = [];
  ['6', '7', '8', '9', '10', '11', '12'].forEach((g) => examSubjects.forEach((sub, i) => examSlots.push({ id: `EX-${g}-${i}`, grade: g, subject: sub, date: addDays(T, 14 + i * 2), start: '09:30', end: '12:00' })));
  const examRooms = [['Hall A', 90], ['Hall B', 90], ['Hall C', 90], ['Room 101', 30], ['Room 102', 30], ['Room 103', 30], ['Room 104', 30], ['Room 105', 30], ['Room 106', 30]];
  const homework = [
    { id: 'HW-3', cls: '8A', subject: 'Mathematics', title: 'Exercise 5.2, questions 1 to 10', due: addDays(T, 1), by: 'EM013', text: 'Show all steps.' },
    { id: 'HW-2', cls: '9A', subject: 'Science', title: 'Draw and label the plant cell', due: addDays(T, 2), by: 'EM013', text: 'Use a pencil and a ruler.' },
    { id: 'HW-1', cls: '6A', subject: 'English', title: 'Write ten lines about your house', due: addDays(T, 1), by: 'EM013', text: '' },
  ];
  const lessons = [
    { id: 'LP-2', cls: '8A', subject: 'Mathematics', date: T, topic: 'Linear equations in one variable', plan: 'Recap, three worked examples, pair practice, exit question.', by: 'EM013' },
    { id: 'LP-1', cls: '9A', subject: 'Science', date: addDays(T, -1), topic: 'The fundamental unit of life', plan: 'Onion peel slide demo, drawing, discussion.', by: 'EM013' },
  ];
  const qbank = [
    { id: 'QB-3', subject: 'Mathematics', grade: '8', kind: 'Short answer', marks: 3, q: 'Solve: 3x + 7 = 22.' },
    { id: 'QB-2', subject: 'Science', grade: '9', kind: 'Long answer', marks: 5, q: 'Explain the structure of a plant cell with a neat diagram.' },
    { id: 'QB-1', subject: 'English', grade: '6', kind: 'Short answer', marks: 2, q: 'Write the opposite of: brave, early.' },
  ];
  const training = [
    { id: 'TR-3', eid: 'EM013', title: 'Fire safety and first aid', date: addDays(T, -40), hours: 6 },
    { id: 'TR-2', eid: 'EM007', title: 'Learning outcomes workshop', date: addDays(T, -60), hours: 12 },
    { id: 'TR-1', eid: 'EM003', title: 'Child protection and POCSO awareness', date: addDays(T, -90), hours: 4 },
  ];
  const visitSlots: any[] = [];
  const vd = addDays(T, 5);
  ['14:00', '14:20', '14:40', '15:00', '15:20', '15:40', '16:00', '16:20', '16:40'].forEach((t) => visitSlots.push({ id: `VSL-${t}`, date: vd, time: t, cap: 8, booked: [] as any[] }));
  return { guardians, parentNotices, pocketTx, belongings, complaints, safeguard, emergency, meds, medLog, growth, immun, visits, menu, rations, stock, stockTx, bills, waste, tickets, visitors, vehicles, assets, books, loans, examSlots, examRooms, homework, lessons, qbank, training, visitSlots };
}
