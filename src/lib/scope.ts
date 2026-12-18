import { visibleClasses } from './attreport';
import { CLASSES } from './data';

const ALL = ['admin', 'schooladmin', 'principal', 'vp'];
/** Students a person may act on. Principal, VP and admins: everyone. Class teacher: own class (and classes shared with them). Warden: own house. Others: nobody. */
export function scopeStudents(d: any, me: any, role: string, kids: any[]): any[] {
  if (ALL.includes(role)) return kids;
  if (role === 'teacher') { const cl = visibleClasses(d, me, role, CLASSES); return kids.filter((s) => cl.includes(s.cls)); }
  if (role === 'warden') return me?.house ? kids.filter((s) => s.house === me.house) : [];
  return [];
}
/** Can this person see a record that carries a class and a house? */
export function inScope(d: any, me: any, role: string, r: { cls?: string; house?: string }): boolean {
  if (ALL.includes(role)) return true;
  if (role === 'teacher') return !!r.cls && visibleClasses(d, me, role, CLASSES).includes(r.cls);
  if (role === 'warden') return !!me?.house && r.house === me.house;
  return false;
}
export const isManager = (role: string) => ALL.includes(role);
