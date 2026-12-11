// School totals: the only thing the commissioner sees. No names, no individual records.
import { today } from './data';
import { SCHOOLS } from './schools';

export type Totals = { id: string; code: string; name: string; students: number; boys: number; girls: number; staff: number; classes: number; classesMarked: number; present: number; absent: number; late: number; attPct: number; onPass: number; inHealth: number; day: string; at: string };

export function totalsOf(d: any, schoolId: string): Totals {
  const sc = SCHOOLS.find((x) => x.id === schoolId) || SCHOOLS[0];
  const T = today();
  const act = (d.students || []).filter((s: any) => s.status === 'Active');
  let present = 0, absent = 0, late = 0, classesMarked = 0;
  const classes = new Set(act.map((s: any) => s.cls));
  classes.forEach((c: any) => {
    const rec = d.att?.[`${c}|${T}`];
    if (!rec?.submitted) return;
    classesMarked++;
    Object.values(rec.marks || {}).forEach((m: any) => { if (m === 'A') absent++; else if (m === 'L') { late++; present++; } else present++; });
  });
  const seen = present + absent;
  return {
    id: sc.id, code: sc.code, name: sc.name, students: act.length,
    boys: act.filter((s: any) => s.gender === 'M').length, girls: act.filter((s: any) => s.gender === 'F').length,
    staff: (d.staff || []).filter((e: any) => e.status === 'Active' && !['admin', 'schooladmin', 'commissioner'].includes(e.role)).length,
    classes: classes.size, classesMarked, present, absent, late, attPct: seen ? Math.round((present / seen) * 1000) / 10 : 0,
    onPass: (d.passes || []).filter((p: any) => p.status === 'Out').length, inHealth: (d.health || []).filter((h: any) => !h.out).length,
    day: T, at: new Date().toISOString().slice(0, 16),
  };
}
const same = (a: any, b: any) => !!a && !!b && JSON.stringify({ ...a, at: 0 }) === JSON.stringify({ ...b, at: 0 });
export const sameTotals = same;
