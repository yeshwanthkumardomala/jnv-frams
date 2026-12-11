// Attendance reports. When a period, class day or house roll call is closed, a report is queued and delivered about
// 30 minutes later to the people who need it (class teacher or house master, with a copy to the principal and vice principal).
export const REPORT_DELAY_MIN = 30;
export type Line = { name: string; roll?: number; room?: string; mark: string; how: string };

const label: Record<string, string> = { P: 'Present', A: 'Absent', L: 'Late', M: 'Missing', S: 'Sick', O: 'Out on pass' };

export function queueReport(x: any, o: { kind: 'period' | 'class' | 'house'; scope: string; title: string; date: string; marks: Record<string, string>; how?: Record<string, string>; mismatches?: any[]; by: string }) {
  const kids: any[] = x.students.filter((s: any) => (o.kind === 'house' ? s.house === o.scope : s.cls === o.scope.split('|')[0]) && s.status === 'Active');
  const lines: Line[] = kids
    .sort((a, b) => (a.roll || 0) - (b.roll || 0))
    .map((s) => ({ name: s.name, roll: s.roll, room: s.room, mark: label[o.marks[s.id]] || 'Not marked', how: o.how?.[s.id] || 'By hand' }));
  const count = (m: string) => lines.filter((l) => l.mark === m).length;
  const to: string[] = x.staff.filter((e: any) => e.status === 'Active' && (o.kind === 'house' ? e.role === 'warden' && e.house === o.scope : e.role === 'teacher' && e.classOf === o.scope.split('|')[0])).map((e: any) => e.id);
  const cc: string[] = x.staff.filter((e: any) => e.status === 'Active' && ['principal', 'vp'].includes(e.role)).map((e: any) => e.id);
  const id = `AR-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
  (x.attReports ||= []).unshift({
    id, kind: o.kind, scope: o.scope, cls: o.kind === 'house' ? null : o.scope.split('|')[0], house: o.kind === 'house' ? o.scope : null, title: o.title, date: o.date, madeAt: Date.now(), sendAt: Date.now() + REPORT_DELAY_MIN * 60000, sentAt: null,
    by: o.by, to, cc, read: [], present: count('Present'), absent: count('Absent'), late: count('Late'), missing: count('Missing'), total: lines.length,
    lines, mismatches: o.mismatches || [],
  });
  x.attReports = x.attReports.slice(0, 400);
}

export const dueReports = (d: any) => (d.attReports || []).some((r: any) => !r.sentAt && r.sendAt <= Date.now());
export function deliverDue(x: any) { (x.attReports || []).forEach((r: any) => { if (!r.sentAt && r.sendAt <= Date.now()) r.sentAt = Date.now(); }); }
export const reportRows = (r: any): (string | number)[][] => [
  [r.title], [`Date: ${r.date}`, `Present ${r.present}`, `Absent ${r.absent}`, `Late ${r.late}`, `Missing ${r.missing}`, `Total ${r.total}`], [],
  ['Roll', 'Name', 'Room', 'Status', 'Marked by'], ...r.lines.map((l: Line) => [l.roll ?? '', l.name, l.room ?? '', l.mark, l.how]),
  ...(r.mismatches?.length ? [[], ['Card and camera did not match'], ...r.mismatches.map((m: any) => [m.time, m.note])] : []),
];

// ───────────── Whole-school summaries at set times, and who can see which class ─────────────
export const DEFAULT_SCHEDULE = { times: ['09:30', '13:00', '17:30', '21:30'], to: ['principal', 'vp', 'office'] };
export const scheduleOf = (d: any): { times: string[]; to: string[] } => d.attSchedule || DEFAULT_SCHEDULE;
const LEADERS = ['admin', 'schooladmin', 'principal', 'vp', 'office'];
export const isLeader = (role: string) => LEADERS.includes(role);

/** Classes a person may open: leaders see all; a class teacher sees their own class plus any class shared with them. */
export function visibleClasses(d: any, me: any, role: string, all: string[]): string[] {
  if (isLeader(role) || role === 'nurse' || role === 'gate') return all;
  const shares: any[] = (d.shares || []).filter((s: any) => s.who === me?.id);
  if (shares.some((s) => s.cls === '*')) return all;
  const mine = [me?.classOf, ...shares.map((s) => s.cls)].filter(Boolean);
  return all.filter((c) => mine.includes(c));
}

const dayMarks = (x: any, cls: string, date: string): Record<string, string> => {
  const day = x.att[`${cls}|${date}`]?.marks;
  if (day && Object.keys(day).length) return day;
  for (let p = 7; p >= 1; p--) { const m = x.att[`${cls}|${date}|P${p}`]?.marks; if (m && Object.keys(m).length) return m; }
  return {};
};

export function buildSummary(x: any, date: string, time: string) {
  const kids = x.students.filter((s: any) => s.status === 'Active');
  const classes = Array.from(new Set(kids.map((s: any) => s.cls))).sort((a: any, b: any) => parseInt(a) - parseInt(b) || String(a).localeCompare(String(b))) as string[];
  const cls = classes.map((c) => {
    const ks = kids.filter((s: any) => s.cls === c); const m = dayMarks(x, c, date);
    const n = (v: string) => ks.filter((s: any) => m[s.id] === v).length;
    return { cls: c, teacher: x.staff.find((e: any) => e.classOf === c)?.name || '', total: ks.length, present: n('P'), absent: n('A'), late: n('L'), unmarked: ks.filter((s: any) => !m[s.id]).length };
  });
  const absentees = classes.flatMap((c) => { const m = dayMarks(x, c, date); return kids.filter((s: any) => s.cls === c && m[s.id] === 'A').sort((a: any, b: any) => a.roll - b.roll).map((s: any) => ({ cls: c, roll: s.roll, name: s.name, house: s.house })); });
  const houses = Array.from(new Set(kids.map((s: any) => s.house))).sort().map((h: any) => {
    const ks = kids.filter((s: any) => s.house === h);
    const cs = (x.checkins || []).filter((c: any) => c.date === date && c.house === h);
    const last = cs[cs.length - 1];
    const n = (v: string) => (last ? ks.filter((s: any) => last.marks[s.id] === v).length : 0);
    return { house: h, total: ks.length, session: last?.session || 'Not started', present: n('P'), missing: n('M'), other: last ? ks.length - n('P') - n('M') : 0 };
  });
  const sum = (k: string) => cls.reduce((t: number, r: any) => t + r[k], 0);
  return { classes: cls, absentees, houses, present: sum('present'), absent: sum('absent'), late: sum('late'), missing: houses.reduce((t: number, h: any) => t + h.missing, 0), total: sum('total'), unmarked: sum('unmarked') };
}

/** Creates the whole-school report for every scheduled time that has passed today and has none yet. Same id on every device, so devices agree. */
export function makeDueSummaries(x: any, now = new Date()) {
  const local = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const sch = scheduleOf(x); let made = 0;
  for (const t of sch.times) {
    const id = `SUM-${local}-${t.replace(':', '')}`;
    if (t > hhmm || (x.attReports || []).some((r: any) => r.id === id)) continue;
    const b = buildSummary(x, local, t);
    const to: string[] = x.staff.filter((e: any) => e.status === 'Active' && sch.to.includes(e.role)).map((e: any) => e.id);
    (x.attReports ||= []).unshift({ id, kind: 'school', scope: 'All', cls: null, house: null, title: `Whole school attendance · ${local} · ${t}`, date: local, time: t, madeAt: Date.now(), sendAt: Date.now(), sentAt: Date.now(), by: 'system', to, cc: [], read: [], present: b.present, absent: b.absent, late: b.late, missing: b.missing, total: b.total, lines: [], mismatches: [], summary: b });
    made++;
  }
  if (made) x.attReports = x.attReports.slice(0, 400);
  return made;
}
export const summaryDue = (d: any, now = new Date()) => {
  const local = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  return scheduleOf(d).times.some((t) => t <= hhmm && !(d.attReports || []).some((r: any) => r.id === `SUM-${local}-${t.replace(':', '')}`));
};
export const reportSheets = (r: any): { name: string; rows: (string | number)[][] }[] => {
  if (r.kind !== 'school') return [{ name: 'Attendance', rows: reportRows(r) }];
  const s = r.summary;
  return [
    { name: 'Summary', rows: [[r.title], [], ['Class', 'Class teacher', 'Strength', 'Present', 'Absent', 'Late', 'Not marked'], ...s.classes.map((c: any) => [c.cls, c.teacher, c.total, c.present, c.absent, c.late, c.unmarked]), ['Total', '', s.total, s.present, s.absent, s.late, s.unmarked]] },
    { name: 'Absentees', rows: [['Class', 'Roll', 'Name', 'House'], ...s.absentees.map((a: any) => [a.cls, a.roll, a.name, a.house])] },
    { name: 'Hostel', rows: [['House', 'Strength', 'Latest roll call', 'In', 'Missing', 'Other'], ...s.houses.map((h: any) => [h.house, h.total, h.session, h.present, h.missing, h.other])] },
  ];
};
