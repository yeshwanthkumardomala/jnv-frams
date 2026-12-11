'use client';
import { useMemo } from 'react';
import { useStore } from '@/lib/store';
import { SCHOOLS } from '@/lib/schools';
import { totalsOf, Totals } from '@/lib/stats';

/** Commissioner front page: totals for every school, nothing about individuals. */
export default function CommissionerHome() {
  const { d, cloud, schoolData, me } = useStore();
  const live = cloud.on && !cloud.guest;
  const rows: (Totals | null)[] = useMemo(
    () => SCHOOLS.map((s) => live ? (((d as any).schoolStats || []).find((x: any) => x.id === s.id) || null) : totalsOf(schoolData(s.id), s.id)),
    [d, live, schoolData],
  );
  const have = rows.filter(Boolean) as Totals[];
  const sum = (k: keyof Totals) => have.reduce((a, r) => a + (Number(r[k]) || 0), 0);
  const seen = sum('present') + sum('absent');
  const pct = seen ? Math.round((sum('present') / seen) * 1000) / 10 : 0;
  const first = String(me?.name || 'Commissioner');
  return (
    <div id="comm-home">
      <div className="dash-h"><div><h1>All schools</h1><p>{first} · totals only, updated by each school as they work</p></div></div>
      <div className="ah-grid" style={{ marginBottom: 14 }}>
        {[['Schools', have.length], ['Students on roll', sum('students')], ['Staff in position', sum('staff')], ['Present today', sum('present')], ['Absent today', sum('absent')], ['Attendance today', seen ? pct + '%' : '—']].map(([l, v]) => (
          <div key={String(l)} className="ah-tile" style={{ cursor: 'default' }}><b>{v}</b><span>{l}</span></div>
        ))}
      </div>
      <div className="panel">
        <div className="panel-h"><h2>School by school</h2></div>
        <div style={{ overflowX: 'auto' }}>
          <table className="tbl" id="comm-table">
            <thead><tr><th>School</th><th>Students</th><th>Boys</th><th>Girls</th><th>Staff</th><th>Classes marked</th><th>Present</th><th>Absent</th><th>Attendance</th><th>On a pass</th><th>Health room</th></tr></thead>
            <tbody>
              {SCHOOLS.map((s, i) => { const r = rows[i]; return r ? (
                <tr key={s.id}><td><b>{s.short}</b><div className="muted" style={{ fontSize: 12 }}>{s.code}</div></td><td>{r.students}</td><td>{r.boys}</td><td>{r.girls}</td><td>{r.staff}</td><td>{r.classesMarked} of {r.classes}</td><td>{r.present}</td><td>{r.absent}</td><td>{r.present + r.absent ? r.attPct + '%' : '—'}</td><td>{r.onPass}</td><td>{r.inHealth}</td></tr>
              ) : <tr key={s.id}><td><b>{s.short}</b></td><td colSpan={10} className="muted">Nothing reported yet</td></tr>; })}
            </tbody>
          </table>
        </div>
        <p className="muted" style={{ fontSize: 12.5, marginTop: 10 }}>You see counts only. Student and staff records stay with each school.</p>
      </div>
    </div>
  );
}
