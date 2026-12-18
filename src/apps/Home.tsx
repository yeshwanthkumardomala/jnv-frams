'use client';
import { Fragment } from 'react';
import { useStore } from '@/lib/store';
import { useNav } from '@/components/Shell';
import Icon from '@/components/Icon';
import { Chip } from '@/components/ui';
import { HOUSES, SESSIONS, SESSION_TIME, CLASSES, today, fmtDay, fmtStamp } from '@/lib/data';

import { QuickPanel } from '@/components/QuickAttend';
import AdminHome from '@/components/AdminHome';
import DailyDigest from '@/components/DailyDigest';
import CoverToday from '@/components/CoverToday';
import CompletionToday from '@/components/CompletionToday';
import ClassLeaders from '@/components/ClassLeaders';
import { leadersOf, setLeader } from '@/lib/leaders';
import CommissionerHome from '@/components/CommissionerHome';
export default function Home() {
  const { role: r0 } = useStore();
  if (r0 === 'student' || r0 === 'parent') return <FamilyHome />;
  if (r0 === 'commissioner') return <CommissionerHome />;
  return <StaffHome />;
}

function StaffHome() {
  const { d, me, role, activeStudents, unaccounted, can, emp, stu } = useStore();
  const { go } = useNav();
  const T = today();
  const isAdmin = role === 'admin' || role === 'schooladmin', isTeacher = role === 'teacher', isTop = ['principal', 'vp', 'office'].includes(role);
  const showHead = !isTeacher && role !== 'staff' && role !== 'office';
  const showHostel = role === 'principal' || role === 'vp' || role === 'warden';
  const showNeeds = !isTeacher && role !== 'staff';
  const out = d.passes.filter((p) => p.status === 'Out');
  const sick = d.health.filter((h) => !h.out);
  const missing = unaccounted();
  const total = activeStudents.length;
  const onCampus = total - out.length - sick.length - missing.length;
  const segs = [
    { label: 'On campus', v: onCampus, c: 'var(--brand)' },
    { label: 'Off campus on a pass', v: out.length, c: 'var(--accent)' },
    { label: 'In the health room', v: sick.length, c: 'var(--info)' },
    { label: 'Not accounted for', v: missing.length, c: 'var(--bad)' },
  ];

  const nowS = `${T}T${new Date().toTimeString().slice(0, 5)}`;
  const overdue = out.filter((p) => p.ret < nowS);
  const reqPasses = d.passes.filter((p) => p.status === 'Requested');
  const reqLeave = d.leaves.filter((l) => l.status === 'Pending');
  const pendingClasses = CLASSES.filter((c) => !d.att[`${c}|${T}`]?.submitted);
  const dutyToday = d.duty[T];

  const todo = [
    missing.length > 0 && { icon: 'hostel', tone: 'bad', title: `${missing.length} student${missing.length > 1 ? 's' : ''} not accounted for`, sub: missing.map((m) => `${m.name} (${m.house}, ${m.session})`).join(', '), act: () => go('hostel') },
    overdue.length > 0 && { icon: 'passes', tone: 'bad', title: `${overdue.length} campus pass overdue`, sub: 'Expected back earlier today', act: () => go('passes', { folder: 'overdue' }) },
    can('approvePass') && reqPasses.length > 0 && { icon: 'passes', tone: 'warn', title: `${reqPasses.length} campus passes to approve`, sub: 'Requested by house masters', act: () => go('desk', { folder: 'action' }) },
    can('approveLeave') && reqLeave.length > 0 && { icon: 'calendar', tone: 'warn', title: `${reqLeave.length} leave requests`, sub: 'Staff leave waiting for a decision', act: () => go('desk', { folder: 'action' }) },
    role === 'nurse' && sick.length > 0 && { icon: 'health', tone: 'info', title: `${sick.length} student${sick.length > 1 ? 's' : ''} in the health room`, sub: sick.map((h: any) => stu(h.sid)?.name).join(', '), act: () => go('health') },
    ['principal', 'vp', 'admin', 'schooladmin'].includes(role) && pendingClasses.length > 0 && { icon: 'attendance', tone: 'info', title: `${pendingClasses.length} classes yet to mark attendance`, sub: pendingClasses.slice(0, 6).join(', ') + (pendingClasses.length > 6 ? '…' : ''), act: () => go('attendance') },
    ['principal', 'vp', 'warden', 'admin', 'schooladmin'].includes(role) && dutyToday && dutyToday.status === 'Draft' && { icon: 'dutylog', tone: 'info', title: 'MOD register in progress', sub: `${emp(dutyToday.officer)?.name} · ${Object.values(dutyToday.checks).filter((c: any) => c.done).length} of 14 items`, act: () => go('dutylog') },
  ].filter(Boolean) as any[];

  const agenda = [
    ...d.events.filter((e) => e.date === T).map((e) => ({ t: e.start, title: e.title, sub: `${e.start}–${e.end}` })),
    ...SESSIONS.map((x) => ({ t: SESSION_TIME[x], title: `${x} roll call`, sub: 'All houses' })),
  ].sort((a, b) => a.t.localeCompare(b.t));

  const tone: Record<string, string> = { bad: 'var(--bad-soft)', warn: 'var(--accent-soft)', info: 'var(--info-soft)' };
  const toneInk: Record<string, string> = { bad: 'var(--bad)', warn: 'var(--accent)', info: 'var(--info)' };

  return (
    <div className="dash">
      {!['admin', 'principal', 'vp'].includes(role) && (
        <section className="panel" id="home-face" aria-label="Face check-in">
          <div className="toolrow" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <div><b>Mark your attendance</b><div className="muted" style={{ fontSize: 13 }}>Look at the camera to check in with your face.</div></div>
            <button id="home-face-go" className="btn btn-pri" onClick={() => go('face')}>Face check-in</button>
          </div>
        </section>
      )}
      {isAdmin && <><AdminHome /><ClassLeaders /></>}
      {!isAdmin && <QuickPanel />}
      {isTeacher && <TeacherClass />}
      <div className="dash-h">
        <div>
          <h1>{`Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, ${(me?.name || '').split(' ').find((w: string) => !w.endsWith('.') && w.length > 2) || me?.name}`}</h1>
          <p>{fmtDay(T)} · {total} students in residence · {d.staff.length} staff</p>
        </div>
        <div className="toolrow">
          {can('requestPass') && <button className="btn" onClick={() => go('passes', { compose: true })}>
            <Icon n="plus" s={17} /> New pass
          </button>}
          {can('checkin') && <button className="btn btn-pri" onClick={() => go('hostel', { scan: true })}>
            <Icon n="hostel" s={17} /> Start roll call
          </button>}
        </div>
      </div>

      {(role === 'principal' || role === 'vp') && <DailyDigest />}
      {!isAdmin && <CoverToday />}
      {!isAdmin && <CompletionToday />}
      {!isAdmin && <MyDay />}
      {isTop && <><ClassTable /><ClassLeaders /></>}

      {showHead && !isAdmin && <section className="panel headcount" aria-label="Where students are right now">
        <div className="panel-h">
          <h2>Where students are right now</h2>
          <span className="muted" style={{ fontSize: 13 }}>Updates with every pass, check-in and admission</span>
        </div>
        <div className="hc-figs">
          {segs.map((s) => (
            <div key={s.label} className="hc-fig" style={{ ['--c' as any]: s.c }}>
              <b>{s.v}</b>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
        <div className="hc-bar" role="img" aria-label={segs.map((s) => `${s.label} ${s.v}`).join(', ')}>
          {segs.filter((s) => s.v > 0).map((s) => (
            <i key={s.label} style={{ flex: s.v, ['--c' as any]: s.c }} title={`${s.label}: ${s.v}`} />
          ))}
        </div>
        <div className="hc-foot">
          <span>0</span>
          <span>{total} students</span>
        </div>
      </section>}

      {!isAdmin && <div className="dash-grid">
        <div className="dash-col">
          {showNeeds && <section className="panel">
            <div className="panel-h">
              <h2>Needs attention</h2>
              <span className="muted" style={{ fontSize: 13 }}>{todo.length} items</span>
            </div>
            {todo.length === 0 ? (
              <p className="muted">All clear for now.</p>
            ) : (
              <ul className="todo">
                {todo.map((t, i) => (
                  <li key={i}>
                    <span className="ti" style={{ background: tone[t.tone], color: toneInk[t.tone] }}>
                      <Icon n={t.icon} s={18} />
                    </span>
                    <span className="tt">
                      <b>{t.title}</b>
                      <small>{t.sub}</small>
                    </span>
                    <button className="btn" onClick={t.act}>Open</button>
                  </li>
                ))}
              </ul>
            )}
          </section>}

          {showHostel && <section className="panel">
            <div className="panel-h">
              <h2>Hostel check-ins today</h2>
              <button className="link" onClick={() => go('hostel')}>Open hostel</button>
            </div>
            <div className="grid-checkin">
              <span />
              {HOUSES.map((h) => (
                <span key={h} className="gh">{h}</span>
              ))}
              {SESSIONS.map((s) => (
                <Fragment key={s}>
                  <span className="gr">{s}</span>
                  {HOUSES.map((h) => {
                    const c = d.checkins.find((x) => x.date === T && x.house === h && x.session === s);
                    const miss = c ? Object.values(c.marks).filter((m) => m === 'M').length : 0;
                    const cls = !c ? '' : c.status === 'open' ? 'open' : miss ? 'miss' : 'done';
                    return (
                      <span key={s + h} className={`cell ${cls}`}>
                        {!c ? '—' : c.status === 'open' ? 'Open' : miss ? `${miss} missing` : 'All in'}
                      </span>
                    );
                  })}
                </Fragment>
              ))}
            </div>
          </section>}
        </div>

        <div className="dash-col">
          <section className="panel">
            <div className="panel-h">
              <h2>Today</h2>
              <button className="link" onClick={() => go('calendar')}>Calendar</button>
            </div>
            <ul className="agenda">
              {agenda.map((a, i) => (
                <li key={i}>
                  <span className="at">{a.t}</span>
                  <span className="ab">
                    <b>{a.title}</b>
                    <small>{a.sub}</small>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="panel">
            <div className="panel-h">
              <h2>Latest notices</h2>
              <button className="link" onClick={() => go('desk', { folder: 'notices' })}>All notices</button>
            </div>
            <ul className="agenda">
              {d.notices.slice(0, 3).map((n) => (
                <li key={n.id} style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}>
                  <span className="ab">
                    <b>{n.title}</b>
                    <small>{emp(n.by)?.name} · {fmtDay(n.date)}</small>
                  </span>
                  <Chip tone={n.reads.includes(me?.id) ? 'muted' : 'ok'}>{n.reads.includes(me?.id) ? 'Read' : 'New'}</Chip>
                </li>
              ))}
            </ul>
          </section>

          {(role === 'principal' || role === 'vp') && <section className="panel">
            <div className="panel-h">
              <h2>Recent activity</h2>
              {can('audit') && <button className="link" onClick={() => go('audit')}>Audit trail</button>}
            </div>
            <ul className="agenda">
              {d.audit.slice(0, 5).map((a, i) => (
                <li key={i}>
                  <span className="at" style={{ fontSize: 13 }}>{a.at.slice(11, 16)}</span>
                  <span className="ab">
                    <b style={{ fontWeight: 500 }}>{a.what}</b>
                    <small>{emp(a.by)?.name} · {a.area} · {fmtStamp(a.at).split(',')[0]}</small>
                  </span>
                </li>
              ))}
            </ul>
          </section>}
        </div>
      </div>}
    </div>
  );
}

function MyDay() {
  const { d, me, can } = useStore();
  const { go } = useNav();
  const T = today();
  const nowHM = new Date().toTimeString().slice(0, 5);
  const mine = d.duties.filter((x) => x.assignee === me?.id && x.date === T).sort((a, b) => a.start.localeCompare(b.start));
  const next = mine.find((x) => !['Approved', 'Submitted', 'Missed'].includes(x.status));
  const returned = d.duties.filter((x) => x.assignee === me?.id && x.status === 'Returned');
  const toConfirm = d.notices.filter((n: any) => n.confirm && !n.acks?.[me?.id]?.endsWith('|pw'));
  const unread = d.notices.filter((n) => !n.reads.includes(me?.id));
  const myClass = me?.classOf;
  const classDone = myClass && d.att[`${myClass}|${T}`]?.submitted;
  const myHouse = me?.role === 'warden' ? me.house : null;
  const nextSession = myHouse ? SESSIONS.find((x) => SESSION_TIME[x] >= nowHM && !d.checkins.some((c) => c.date === T && c.house === myHouse && c.session === x)) : null;
  const review = can('assignTasks') ? d.duties.filter((x) => x.status === 'Submitted' && x.assignee !== me?.id).length : 0;
  const cards = [
    next && { tone: next.start <= nowHM ? 'now' : 'next', label: next.start <= nowHM ? 'On duty now' : 'Next duty', title: next.title, sub: `${next.start}–${next.end} · ${next.place}`, cta: next.status === 'Scheduled' ? 'Open' : 'Continue', act: () => go('duties', { sel: next.id, folder: 'mine' }) },
    !next && mine.length > 0 && { tone: 'done', label: 'Duties today', title: `All ${mine.length} done`, sub: 'Nothing left for you today', cta: 'View', act: () => go('duties', { folder: 'mine' }) },
    returned.length > 0 && { tone: 'warn', label: 'Returned to you', title: `${returned.length} dut${returned.length > 1 ? 'ies need' : 'y needs'} correction`, sub: returned[0].title, cta: 'Fix', act: () => go('duties', { folder: 'returned' }) },
    review > 0 && { tone: 'warn', label: 'To review', title: `${review} duties waiting`, sub: 'Signed and submitted by staff', cta: 'Review', act: () => go('duties', { folder: 'review' }) },
    myClass && { tone: classDone ? 'done' : 'next', label: `Class ${myClass}`, title: classDone ? 'Attendance marked' : 'Attendance not marked yet', sub: 'Your class today', cta: classDone ? 'View' : 'Mark', act: () => go('attendance') },
    myHouse && { tone: nextSession ? 'next' : 'done', label: `${myHouse} house`, title: nextSession ? `${nextSession} roll call at ${SESSION_TIME[nextSession]}` : 'All roll calls done', sub: 'Scan cards or tap names', cta: nextSession ? 'Start' : 'View', act: () => go('hostel', nextSession ? { scan: true } : undefined) },
    toConfirm.length > 0 && { tone: 'warn', label: 'Notices', title: `${toConfirm.length} to confirm with password`, sub: toConfirm[0].title, cta: 'Read', act: () => go('desk', { folder: 'notices' }) },
    !toConfirm.length && unread.length > 0 && { tone: 'next', label: 'Notices', title: `${unread.length} unread`, sub: unread[0].title, cta: 'Read', act: () => go('desk', { folder: 'notices' }) },
  ].filter(Boolean) as any[];
  if (!cards.length) return null;
  return (
    <section className="myday" aria-label="My day">
      <h2>My day</h2>
      <div className="myday-row">
        {cards.map((c, i) => (
          <button key={i} className={`md-card md-${c.tone}`} onClick={c.act}>
            <small>{c.label}</small>
            <b>{c.title}</b>
            <span>{c.sub}</span>
            <em>{c.cta} →</em>
          </button>
        ))}
      </div>
    </section>
  );
}

/** Class teacher's own panel: today's class numbers, quick ways to take attendance, and who the class leader is (changeable any time). */
function TeacherClass() {
  const { d, me, activeStudents, update } = useStore();
  const { go } = useNav();
  const T = today(); const cls = me?.classOf;
  if (!cls) return null;
  const rec = d.att[`${cls}|${T}`]; const kids = activeStudents.filter((s: any) => s.cls === cls).sort((a: any, b: any) => a.roll - b.roll);
  const v = Object.values(rec?.marks || {}); const n = (m: string) => v.filter((x) => x === m).length;
  return (
    <section className="panel" aria-label="My class">
      <div className="panel-h"><h2>Class {cls}</h2><span className="muted" style={{ fontSize: 13 }}>{rec?.submitted ? (rec.byLeader ? 'Submitted by the class leader. Check it.' : 'Attendance submitted') : 'Attendance not submitted yet'}</span></div>
      <div className="ah-grid">
        <div className="ah-tile"><b>{rec ? n('P') : '–'}</b><span>Present</span></div>
        <div className="ah-tile"><b style={{ color: 'var(--bad)' }}>{rec ? n('A') : '–'}</b><span>Absent</span></div>
        <div className="ah-tile"><b>{kids.length}</b><span>Students</span></div>
      </div>
      <div className="toolrow" style={{ marginTop: 10, flexWrap: 'wrap' }}>
        <button className="btn btn-pri" onClick={() => go('attendance')}>Take attendance (roll grid)</button>
        <button className="btn" onClick={() => go('attendance', { deck: true })}>Swipe cards</button>
        {(['M', 'F'] as const).map((g) => { const lg = leadersOf(d, cls)[g]; return (
          <label key={g} className="toolrow" style={{ gap: 6 }}>{g === 'M' ? 'Boys leader' : 'Girls leader'}
            <select id={`home-leader-${g}`} className="input" style={{ height: 36 }} value={lg?.sid || ''} aria-label={g === 'M' ? 'Boys class leader' : 'Girls class leader'} onChange={(e) => update((x: any) => setLeader(x, cls, g, e.target.value), { area: 'Attendance', what: `${g === 'M' ? 'Boys' : 'Girls'} class leader for ${cls}` })}>
              <option value="">None</option>
              {kids.filter((k: any) => k.gender === g).map((k: any) => <option key={k.id} value={k.id}>{k.roll}. {k.name}</option>)}
            </select>
          </label>
        ); })}
      </div>
    </section>
  );
}

/** Whole-school attendance by class, for the principal, vice principal and office. */
function ClassTable() {
  const { d } = useStore();
  const { go } = useNav();
  const T = today();
  return (
    <section className="panel" aria-label="Attendance by class">
      <div className="panel-h"><h2>Attendance by class</h2><button className="link" onClick={() => go('attrep')}>Reports</button></div>
      <div style={{ overflowX: 'auto' }}>
        <table className="tbl" style={{ width: '100%', fontSize: 13.5 }}>
          <thead><tr><th align="left">Class</th><th>Present</th><th>Absent</th><th>Late</th><th>%</th><th align="left">Status</th></tr></thead>
          <tbody>{CLASSES.map((c) => {
            const r = d.att[`${c}|${T}`]; const v = Object.values(r?.marks || {}); const n = (m: string) => v.filter((x) => x === m).length;
            const pct = v.length ? Math.round(((v.length - n('A')) / v.length) * 100) : null;
            return <tr key={c} onClick={() => go('attendance')} style={{ cursor: 'pointer' }}><td>{c}</td><td align="center">{n('P')}</td><td align="center" style={{ color: n('A') ? 'var(--bad)' : undefined }}>{n('A')}</td><td align="center">{n('L')}</td><td align="center">{pct ?? '–'}</td><td>{r?.submitted ? (r.byLeader ? 'Submitted by leader' : 'Submitted') : 'Not yet'}</td></tr>;
          })}</tbody>
        </table>
      </div>
    </section>
  );
}

/** Student and parent front page: only their own things. No school-wide numbers. A class leader also gets the class attendance card. */
function FamilyHome() {
  const { d, me, role, update } = useStore();
  const { go } = useNav();
  const T = today(); const h = new Date().getHours();
  const name = (me?.name || '').split(' ').find((w: string) => !w.endsWith('.') && w.length > 2) || me?.name;
  const ld = role === 'student' ? ((d as any).classLeaders || []).find((l: any) => l.sid === me?.sid) : null;
  const rec = ld ? d.att[`${ld.cls}|${T}`] : null;
  const notices = d.notices.filter((n: any) => /parent|everyone|student/i.test(n.audience)).slice(0, 4);
  return (
    <div className="dash">
      <div className="dash-h"><div>
        <h1>{`Good ${h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'}, ${name}`}</h1>
        <p>{fmtDay(T)}</p>
      </div></div>
      {role === 'student' && (
        <section className="panel" id="home-face" aria-label="Face check-in">
          <div className="toolrow" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <div><b>Mark your attendance</b><div className="muted" style={{ fontSize: 13 }}>Look at the camera to check in with your face.</div></div>
            <button id="home-face-go" className="btn btn-pri" onClick={() => go('face')}>Face check-in</button>
          </div>
        </section>
      )}
      {ld && (
        <section className="panel" aria-label="Class leader">
          <div className="panel-h"><h2>Class {ld.cls} leader</h2><span className="muted" style={{ fontSize: 13 }}>{rec?.submitted ? 'Attendance submitted' : 'Attendance not taken yet'}</span></div>
          <div className="toolrow"><button className="btn btn-pri" onClick={() => go('attendance')}>Take class attendance</button></div>
        </section>
      )}
      <section className="panel">
        <div className="panel-h"><h2>{role === 'student' ? 'My page' : 'My child'}</h2></div>
        <div className="toolrow"><button className="btn" onClick={() => go('parent')}>Open</button></div>
      </section>
      <section className="panel">
        <div className="panel-h"><h2>Latest notices</h2></div>
        {notices.length ? notices.map((n: any) => <div key={n.id} className="item"><span style={{ display: 'grid' }}><span className="it-t">{n.title}</span><span className="it-s">{fmtDay(String(n.at || T).slice(0, 10))}</span></span></div>) : <p className="muted">No notices.</p>}
      </section>
    </div>
  );
}
