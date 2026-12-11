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
