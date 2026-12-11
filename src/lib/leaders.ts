// Class leaders: one boy and one girl for each class. Either can mark that class's attendance.
export type Gender = 'M' | 'F';
const genderOf = (d: any, sid: string): Gender => ((d.students || d.roster || []).find((s: any) => s.id === sid)?.gender === 'F' ? 'F' : 'M');
export function leadersOf(d: any, cls: string): Record<Gender, any> {
  const out: Record<Gender, any> = { M: null, F: null };
  for (const l of (d.classLeaders || []).filter((x: any) => x.cls === cls)) out[(l.g as Gender) || genderOf(d, l.sid)] ||= l;
  return out;
}
export function setLeader(x: any, cls: string, g: Gender, sid: string) {
  x.classLeaders = (x.classLeaders || []).filter((l: any) => !(l.cls === cls && ((l.g as Gender) || genderOf(x, l.sid)) === g));
  if (sid) x.classLeaders.push({ id: `${cls}-${g}`, cls, g, sid });
}
