'use client';
import { useStore } from '@/lib/store';
import { CLASSES, HOUSES, HOUSE_COLOR, PASS_REASONS, fmtDate, schoolDays, today } from '@/lib/data';

export default function Reports() {
  const { d, activeStudents } = useStore();
  const T = today();
  const days = schoolDays(10);

  const byClass = CLASSES.map((c) => {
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

  return (
    <div className="dash">
      <div className="dash-h">
        <div>
          <h1>Attendance held at {overall}% over the last 10 school days</h1>
          <p>Grade {low.c} is lowest at {low.v}%. Sample data, {fmtDate(days[0])} to {fmtDate(days[days.length - 1])}.</p>
        </div>
      </div>

      <div className="rep-grid">
        <section className="panel">
          <div className="panel-h"><h2>Class attendance, 10 days</h2><span className="muted" style={{ fontSize: 13 }}>Scale starts at {minV}%</span></div>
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
