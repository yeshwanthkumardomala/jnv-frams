'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { CLASSES } from '@/lib/data';
import { leadersOf, setLeader } from '@/lib/leaders';

/** Class teachers and class leaders (one boy, one girl) for each class. Class teachers set their own class; admins, the principal and the office set any. */
export default function ClassLeaders({ first = ['6A', '6B'] }: { first?: string[] }) {
  const { d, role, me, update, activeStudents } = useStore();
  const [all, setAll] = useState(false);
  const classes = all ? CLASSES : first.filter((c) => CLASSES.includes(c));
  const canAny = ['admin', 'schooladmin', 'principal', 'vp', 'office'].includes(role);
  return (
    <section className="panel" id="class-leaders" aria-label="Class leaders">
      <div className="panel-h"><h2>Class teachers and leaders</h2><button className="link" onClick={() => setAll(!all)}>{all ? 'Show first two classes' : 'Show all classes'}</button></div>
      <div style={{ overflowX: 'auto' }}>
        <table className="tbl">
          <thead><tr><th>Class</th><th>Class teacher</th><th>Boys leader</th><th>Girls leader</th></tr></thead>
          <tbody>
            {classes.map((c) => {
              const teacher = d.staff.find((e: any) => e.classOf === c);
              const kids = activeStudents.filter((s: any) => s.cls === c).sort((a: any, b: any) => a.roll - b.roll);
              const lead = leadersOf(d, c);
              const canSet = canAny || (role === 'teacher' && me?.classOf === c);
              return (
                <tr key={c}>
                  <td><b>{c}</b></td>
                  <td>{teacher?.name || <span className="muted">Not assigned</span>}</td>
                  {(['M', 'F'] as const).map((g) => (
                    <td key={g}>
                      {canSet ? (
                        <select id={`cl-${c}-${g}`} className="input" style={{ height: 36, minWidth: 150 }} aria-label={`${g === 'M' ? 'Boys' : 'Girls'} leader of ${c}`} value={lead[g]?.sid || ''} onChange={(e) => update((x: any) => setLeader(x, c, g, e.target.value), { area: 'Attendance', what: `${g === 'M' ? 'Boys' : 'Girls'} class leader for ${c}` })}>
                          <option value="">None</option>
                          {kids.filter((k: any) => k.gender === g).map((k: any) => <option key={k.id} value={k.id}>{k.roll}. {k.name}</option>)}
                        </select>
                      ) : (kids.find((k: any) => k.id === lead[g]?.sid)?.name || <span className="muted">None</span>)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="muted" style={{ fontSize: 12.5, marginTop: 8 }}>A class leader signs in with their own student ID and can take that class's attendance. The class teacher can still correct it.</p>
    </section>
  );
}
