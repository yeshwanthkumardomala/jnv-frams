'use client';
import { useMemo } from 'react';
import { useStore } from '@/lib/store';
import { SCHOOLS } from '@/lib/schools';
import { totalsOf, Totals } from '@/lib/stats';
import { downloadXlsx } from '@/lib/io';
import { fmtDate } from '@/lib/data';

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
  const wk = SCHOOLS.map((s, i) => ({ s, w: rows[i]?.week }));
  const exportWeek = () => downloadXlsx('weekly-summary.xlsx', [
    { name: 'Week by school', rows: [['School', 'Attendance %', 'Passes', 'Health room admissions', 'Maintenance opened', 'Maintenance closed', 'Open now'], ...wk.map(({ s, w }) => [s.short, w?.attPct ?? '', w?.passes ?? '', w?.health ?? '', w?.ticketsOpened ?? '', w?.ticketsClosed ?? '', w?.openNow ?? ''])] },
    { name: 'Attendance by day', rows: [['School', 'Day', 'Classes marked', 'Present', 'Absent', 'Attendance %'], ...wk.flatMap(({ s, w }) => (w?.days || []).map((x) => [s.short, x.day, x.classesMarked, x.present, x.absent, x.attPct]))] },
  ]);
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
      <div className="panel" id="comm-week" style={{ marginTop: 14 }}>
        <div className="panel-h"><h2>Last 7 days</h2><button id="comm-week-export" className="btn" onClick={exportWeek}>Export to Excel</button></div>
        <div style={{ overflowX: 'auto' }}>
          <table className="tbl">
            <thead><tr><th>School</th><th>Attendance</th><th>Passes</th><th>Health room</th><th>Maintenance opened</th><th>Closed</th><th>Open now</th></tr></thead>
            <tbody>{wk.map(({ s, w }) => w ? <tr key={s.id}><td><b>{s.short}</b></td><td>{w.attPct}%</td><td>{w.passes}</td><td>{w.health}</td><td>{w.ticketsOpened}</td><td>{w.ticketsClosed}</td><td>{w.openNow}</td></tr> : <tr key={s.id}><td><b>{s.short}</b></td><td colSpan={6} className="muted">Waiting for the school's next update</td></tr>)}</tbody>
          </table>
        </div>
        <h3 style={{ margin: '14px 0 6px' }}>Attendance by day</h3>
        <div style={{ overflowX: 'auto' }}>
          <table className="tbl" id="comm-days">
            <thead><tr><th>School</th>{(wk.find((x) => x.w)?.w?.days || []).map((x) => <th key={x.day}>{fmtDate(x.day)}</th>)}</tr></thead>
            <tbody>{wk.filter((x) => x.w).map(({ s, w }) => <tr key={s.id}><td><b>{s.short}</b></td>{w!.days.map((x) => <td key={x.day}>{x.classesMarked ? `${x.attPct}%` : '—'}</td>)}</tr>)}</tbody>
          </table>
        </div>
        <p className="muted" style={{ fontSize: 12.5, marginTop: 10 }}>Totals only, no names.</p>
      </div>
    </div>
  );
}
