import { PERIODS } from '@/lib/extras';
import { today, nowStamp } from '@/lib/data';

/** Current period by the clock: 'P1'..'P7' with its from-to window, or a label before and after classes. */
export function periodNow(date = new Date()) {
  const m = date.getHours() * 60 + date.getMinutes();
  const t = (x: string) => +x.slice(0, 2) * 60 + +x.slice(3, 5);
  const ends = [...PERIODS.slice(1), '15:10'];
  for (let i = 0; i < PERIODS.length; i++) if (m >= t(PERIODS[i]) && m < t(ends[i])) return { key: `P${i + 1}`, label: `Period ${i + 1}`, from: PERIODS[i], to: ends[i] };
  return { key: '', label: m < t(PERIODS[0]) ? 'Before classes' : 'After classes', from: '', to: '' };
}
export const hhmm = () => { const n = new Date(); return `${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`; };

/** Marks one student or staff member present for the day and the current period, and logs it with the time and how. */
export function markPresentIn(x: any, id: string, how: string, by: string) {
  const pr = periodNow(); const T = today(); const s = x.students.find((q: any) => q.id === id);
  if (s) {
    const dayKey = `${s.cls}|${T}`;
    const rec = (x.att[dayKey] ||= { marks: {}, by, submitted: false });
    if (!rec.marks[id] || rec.marks[id] === 'A') rec.marks[id] = 'P';
    if (pr.key) { const pk = `${dayKey}|${pr.key}`; const r2 = (x.att[pk] ||= { marks: {}, by, submitted: false }); r2.marks[id] = 'P'; (r2.how ||= {})[id] = how; }
  } else (x.staffAtt[T] ||= {})[id] = 'P';
  (x.faceLog ||= []).unshift({ at: nowStamp(), time: hhmm(), id, kind: s ? 'student' : 'staff', period: pr.label, from: pr.from, to: pr.to, how });
  x.faceLog = x.faceLog.slice(0, 300);
  return pr;
}
