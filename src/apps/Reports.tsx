'use client';
import { useEffect, useState } from 'react';
import { useNav } from '@/components/Shell';
import { useStore } from '@/lib/store';
import { downloadXlsx } from '@/lib/io';
import { CLASSES, HOUSES, HOUSE_COLOR, PASS_REASONS, fmtDate, schoolDays, today } from '@/lib/data';

export default function Reports() {
  const { d, activeStudents, emp, can, showToast } = useStore();
  const { intent, clearIntent } = useNav();
  const T = today();
  const [span, setSpan] = useState(10);
  const [grade, setGrade] = useState('');
  const days = schoolDays(span);

  const byClass = CLASSES.filter((c) => !grade || c.startsWith(grade)).map((c) => {
    let p = 0, t = 0;
    days.forEach((dd) => Object.values(d.att[`${c}|${dd}`]?.marks || {}).forEach((m) => { t++; if (m !== 'A') p++; }));
    return { c, v: t ? Math.round((p / t) * 1000) / 10 : 0 };
  }).sort((a, b) => b.v - a.v);
  const low = byClass[byClass.length - 1];
  const overall = Math.round((byClass.reduce((s, x) => s + x.v, 0) / byClass.length) * 10) / 10;
  const minV = Math.floor(Math.min(...byClass.map((x) => x.v)) - 2);

  const nights = schoolDays(7).map((dd) => ({
    dd,
    v: d.checkins.filter((c) => c.date === dd && c.session === 'Night').reduce((s, c) => s + Object.values(c.marks).filter((m) => m === 'M').length, 0),
  }));
  const maxN = Math.max(1, ...nights.map((n) => n.v));

  const reasons = PASS_REASONS.map((r) => ({ r, v: d.passes.filter((p) => p.reason === r).length })).sort((a, b) => b.v - a.v);
  const maxR = Math.max(1, ...reasons.map((r) => r.v));

  const nowS = `${T}T${new Date().toTimeString().slice(0, 5)}`;
  const tk = { assigned: d.tasks.length, done: d.tasks.filter((t) => t.status === 'Completed').length, overdue: d.tasks.filter((t) => t.status !== 'Completed' && t.status !== 'Submitted' && t.due < nowS).length };
  const houses = HOUSES.map((h) => ({ h, n: activeStudents.filter((s) => s.house === h).length }));
  const sa = Object.values(d.staffAtt[T] || {});

  function inspection() {
    const att: (string | number)[][] = [['Grade', ...days, 'Average %']];
    CLASSES.forEach((c) => {
      const row: (string | number)[] = [c];
      let sum = 0, n = 0;
      days.forEach((dd) => { const m = Object.values(d.att[`${c}|${dd}`]?.marks || {}); const v = m.length ? Math.round((m.filter((x) => x !== 'A').length / m.length) * 1000) / 10 : ''; row.push(v); if (v !== '') { sum += v as number; n++; } });
      row.push(n ? Math.round((sum / n) * 10) / 10 : '');
      att.push(row);
    });
    const roll: (string | number)[][] = [['Date', 'House', 'Session', 'Present', 'Missing', 'Leave/Sick', 'Taken by']];
    d.checkins.filter((c) => days.includes(c.date) || c.date === T).forEach((c) => { const v = Object.values(c.marks); roll.push([c.date, c.house, c.session, v.filter((m) => m === 'P').length, v.filter((m) => m === 'M').length, v.filter((m) => m !== 'P' && m !== 'M').length, emp(c.by)?.name || '']); });
    const passes: (string | number)[][] = [['Pass', 'Student', 'Grade', 'Reason', 'Out', 'Due back', 'Status']];
    d.passes.forEach((p) => { const st = d.students.find((x) => x.id === p.sid); passes.push([p.id, st?.name || '', st?.cls || '', p.reason, p.out, p.ret, p.status]); });
    const health: (string | number)[][] = [['Student', 'Grade', 'Complaint', 'In', 'Out']];
    d.health.forEach((h: any) => { const st = d.students.find((x) => x.id === h.sid); health.push([st?.name || '', st?.cls || '', h.note || '', h.in || '', h.out || '']); });
    const duties: (string | number)[][] = [['Date', 'Duty', 'Staff', 'Status', 'Checklist']];
    d.duties.filter((x) => x.date <= T).forEach((x) => duties.push([x.date, x.title, emp(x.assignee)?.name || '', x.status, `${x.checklist.filter((c: any) => c[1]).length}/${x.checklist.length}`]));
    const mod: (string | number)[][] = [['Date', 'Officer', 'Status']];
    Object.entries(d.duty).forEach(([dt, v]: any) => mod.push([dt, emp(v.officer)?.name || '', v.status]));
    const strength: (string | number)[][] = [['House', 'Students'], ...houses.map((h) => [h.h, h.n]), ['Total', activeStudents.length]];
    downloadXlsx(`inspection-pack-${T}.xlsx`, [
      { name: 'Strength', rows: strength }, { name: 'Class attendance', rows: att }, { name: 'Hostel roll call', rows: roll },
      { name: 'Campus passes', rows: passes }, { name: 'Health room', rows: health }, { name: 'Duties', rows: duties }, { name: 'MOD register', rows: mod },
      { name: 'Students', rows: [['ID', 'Name', 'Grade', 'House', 'Status'], ...d.students.map((x: any) => [x.id, x.name, x.cls, x.house, x.status])] },
      { name: 'Staff', rows: [['ID', 'Name', 'Title', 'Role', 'Status'], ...d.staff.map((x: any) => [x.id, x.name, x.title, x.role, x.status])] },
      { name: 'Maintenance', rows: [['Job', 'Issue', 'Area', 'Priority', 'Status'], ...(((d as any).tickets || []) as any[]).map((x) => [x.id, x.title || '', x.area || '', x.priority || '', x.status || ''])] },
      { name: 'Assets', rows: [['ID', 'Item', 'Category', 'Location', 'Qty', 'Condition', 'Value'], ...(((d as any).assets || []) as any[]).map((x) => [x.id, x.name, x.cat, x.loc, x.qty, x.cond, x.value])] },
      { name: 'Left out', rows: [['Not included in this pack'], ['Photos and face data'], ['Medical notes and medicine records'], ['Safeguarding log and complaints'], ['Pocket money ledger'], ['Parent and guardian contact details'], ['Passwords and sign-in data']] },
    ]);
    showToast('Inspection pack downloaded');
  }

  useEffect(() => { if ((intent as any)?.pack) { inspection(); clearIntent(); } }, []);

  return (
    <div className="dash">
      <div className="dash-h">
        <div>
          <h1>Attendance held at {overall}% over the last {span} school days</h1>
          <p>Grade {low.c} is lowest at {low.v}%. {fmtDate(days[0])} to {fmtDate(days[days.length - 1])}.</p>
        </div>
        <div className="toolrow no-print">
          <select value={span} onChange={(e) => setSpan(Number(e.target.value))} style={{ height: 38 }} aria-label="Period">
            <option value={5}>Last 5 days</option><option value={10}>Last 10 days</option><option value={20}>Last 20 days</option>
          </select>
          <select value={grade} onChange={(e) => setGrade(e.target.value)} style={{ height: 38 }} aria-label="Grade">
            <option value="">All grades</option>{['6', '7', '8', '9', '10', '11', '12'].map((g) => <option key={g} value={g}>Grade {g}</option>)}
          </select>
          {<button className="btn btn-pri" onClick={inspection}>Inspection pack (Excel)</button>}
          <button className="btn" onClick={() => window.print()}>Print</button>
        </div>
      </div>

      <div className="rep-grid">
        <section className="panel">
          <div className="panel-h"><h2>Class attendance, {span} days</h2><span className="muted" style={{ fontSize: 13 }}>Scale starts at {minV}%</span></div>
          <div className="hbars">
            {byClass.map((x) => (
              <div key={x.c} className={`hbar ${x.v < 92 ? 'low' : ''}`}>
                <span className="bl">Grade {x.c}</span>
                <span className="bt"><i style={{ width: `${((x.v - minV) / (100 - minV)) * 100}%` }} /></span>
                <span className="num">{x.v}%</span>
              </div>
            ))}
          </div>
        </section>

        <div className="dash-col">
          <section className="panel">
            <div className="panel-h"><h2>Missing at night check-in</h2><span className="muted" style={{ fontSize: 13 }}>Students, all houses</span></div>
            <div className="vbars">
              {nights.map((n) => (
                <div key={n.dd} className="vbar">
                  <b>{n.v}</b>
                  <i style={{ height: `${Math.max(3, (n.v / maxN) * 100)}%`, background: n.v ? 'var(--bad)' : 'var(--brand)', opacity: n.v ? 1 : 0.35 }} />
                  <span>{fmtDate(n.dd)}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="panel">
            <div className="panel-h"><h2>Campus passes by reason</h2><span className="muted" style={{ fontSize: 13 }}>{d.passes.length} this term</span></div>
            <div className="hbars">
              {reasons.map((x) => (
                <div key={x.r} className="hbar" style={{ gridTemplateColumns: '150px minmax(0,1fr) 36px' }}>
                  <span className="bl" style={{ fontWeight: 500 }}>{x.r}</span>
                  <span className="bt"><i style={{ width: `${(x.v / maxR) * 100}%`, background: 'var(--accent)' }} /></span>
                  <span className="num">{x.v}</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        <section className="panel">
          <div className="panel-h"><h2>Task completion</h2><span className="muted" style={{ fontSize: 13 }}>All areas, this term</span></div>
          <div className="statrow">
            <div className="stat"><b>{tk.assigned}</b><span>Assigned</span></div>
            <div className="stat"><b>{tk.done}</b><span>Completed</span></div>
            <div className="stat"><b style={{ color: 'var(--bad)' }}>{tk.overdue}</b><span>Overdue</span></div>
            <div className="stat"><b>{tk.assigned ? Math.round((tk.done / tk.assigned) * 100) : 0}%</b><span>Completion rate</span></div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-h"><h2>Residents by house</h2></div>
          <div className="statrow">
            {houses.map((x) => (
              <div key={x.h} className="stat" style={{ borderLeft: `3px solid ${HOUSE_COLOR[x.h]}`, paddingLeft: 12 }}>
                <b>{x.n}</b>
                <span>{x.h}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="panel">
          <div className="panel-h"><h2>Staff today</h2></div>
          <div className="statrow">
            <div className="stat"><b>{sa.filter((v) => v === 'P').length}</b><span>Present</span></div>
            <div className="stat"><b>{sa.filter((v) => v === 'Leave').length}</b><span>On leave</span></div>
            <div className="stat"><b>{sa.filter((v) => v === 'Duty').length}</b><span>On duty off campus</span></div>
            <div className="stat"><b>{d.staff.length - sa.length}</b><span>Not marked</span></div>
          </div>
        </section>
      </div>
    </div>
  );
}
