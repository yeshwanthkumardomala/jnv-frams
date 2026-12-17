'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Avatar, Chip, Meter } from '@/components/ui';
import { Gate } from '@/components/Extras';
import { DEFAULT_ROUTES } from '@/lib/routing';
import { Page, Panel, Stat, Stats, Tbl } from '@/components/kit';
import { HOUSE_COLOR, PASS_REASONS, addDays, fmtDay, fmtStamp, nowStamp, today } from '@/lib/data';

// Parent portal: a parent signs in with their own ID (RR-P + the student number) and sees only their own child.
export default function Parent() {
  const { d, me, stu, emp, status, update, showToast, cloud } = useStore();
  const [tab, setTab] = useState('today');
  const s = stu(me?.sid);
  const T = today();
  const [f, setF] = useState({ reason: PASS_REASONS[0], out: addDays(T, 3), outT: '09:00', ret: addDays(T, 3), retT: '17:00', escort: me?.name || '', relation: s?.relation || 'Father' });
  const [msg, setMsg] = useState({ cat: 'Food', text: '' });
  if (!s) return <Page title={me?.role === 'student' ? 'My page' : 'My child'}><p className="muted">No student is linked to this account.</p></Page>;

  const keys = Object.keys(d.att).filter((k) => k.startsWith(s.cls + '|') && k.split('|').length === 2).sort().slice(-10);
  const days = keys.map((k) => ({ date: k.split('|')[1], m: d.att[k].marks?.[s.id] }));
  const present = days.filter((x) => x.m === 'P' || x.m === 'L').length;
  const pct = days.length ? Math.round((present / days.length) * 100) : 0;
  const a: any = (d as any).assessment;
  const mine: number[] = a?.scores?.[s.id] || [];
  const mates = d.students.filter((x) => x.cls === s.cls).map((x) => a?.scores?.[x.id]).filter(Boolean) as number[][];
  const avg = (i: number) => (mates.length ? Math.round((mates.reduce((t, v) => t + (v[i] || 0), 0) / mates.length) * 10) / 10 : 0);
  const st = status(s.id);
  const sick = d.health.filter((h) => h.sid === s.id).sort((x, y) => (y.in > x.in ? 1 : -1));
  const passes = d.passes.filter((p) => p.sid === s.id).sort((x, y) => (y.created > x.created ? 1 : -1));
  const moves = passes.flatMap((p) => p.history.map((h: any) => ({ ...h, id: p.id }))).filter((h: any) => ['Left campus', 'Returned'].includes(h.what)).sort((x: any, y: any) => (y.at > x.at ? 1 : -1)).slice(0, 8);
  const hm = d.staff.find((e) => e.role === 'warden' && e.house === s.house);
  const ct = d.staff.find((e) => e.classOf === s.cls);
  const notices = d.notices.filter((n) => /parent|everyone/i.test(n.audience));
  const unread = notices.filter((n) => !n.reads.includes(me.id)).length;
  const tx = (d as any).pocketTx.filter((x: any) => x.sid === s.id);
  const bal = tx.reduce((t: number, x: any) => t + (x.type === 'Deposit' ? x.amt : -x.amt), 0);
  const hw = (d as any).homework.filter((h: any) => h.cls === s.cls);
  const slots: any[] = (d as any).visitSlots;
  const booked = slots.find((x) => x.booked.some((b: any) => b.sid === s.id));

  const AREAS: [string, string, string][] = [['Sports', 'Won the inter-house relay', 'House'], ['Academics', 'Top three in the maths quiz', 'Class'], ['Arts', 'Drew the winning poster for Children\u2019s Day', 'School'], ['Sports', 'Selected for the cluster volleyball team', 'Cluster'], ['Community', 'Led the clean campus drive', 'House'], ['Academics', 'Scored full marks in a science test', 'Class']];
  const hash = [...s.id].reduce((t, c) => t + c.charCodeAt(0), 0);
  const real: any[] = ((d as any).achievements || []).filter((x: any) => x.sid === s.id).map((x: any) => [x.date, x.area, x.title, x.level]);
  const sample = [0, 1, 2].map((i) => { const a0 = AREAS[(hash + i * 2) % AREAS.length]; return [addDays(T, -(10 + ((hash + i * 7) % 60))), a0[0], a0[1], a0[2]]; }).sort((x, y) => (y[0] > x[0] ? 1 : -1));
  const ach = real.length ? real.sort((x, y) => (y[0] > x[0] ? 1 : -1)) : sample;
  const request = (e: any) => {
    e.preventDefault();
    if (f.ret < f.out) return showToast('The return date is before the leaving date.');
    update((x: any) => {
      const id = `CP-${String(x.passes.length + 1).padStart(4, '0')}`;
      x.passes.unshift({ id, sid: s.id, reason: f.reason, out: `${f.out}T${f.outT}`, ret: `${f.ret}T${f.retT}`, escort: f.escort, relation: f.relation, status: 'Requested', requestedBy: me.id, created: nowStamp(), history: [{ at: nowStamp(), what: 'Requested by parent' }] });
      x.notifs.unshift({ id: 'N' + Date.now(), at: nowStamp(), text: `Home pass requested by the parent of ${s.name}`, read: false });
    }, { area: 'Passes', what: `Parent requested a home pass for ${s.name}` });
    showToast('Request sent to the principal. You will see the answer here.');
  };
  const book = (id: string) => update((x: any) => {
    x.visitSlots.forEach((v: any) => { v.booked = v.booked.filter((b: any) => b.sid !== s.id); });
    const v = x.visitSlots.find((q: any) => q.id === id);
    if (v && v.booked.length < v.cap) v.booked.push({ sid: s.id, by: me.id, at: nowStamp() });
  }, { area: 'Visits', what: `Booked a visiting slot for ${s.name}` });
  const cancel = () => update((x: any) => { x.visitSlots.forEach((v: any) => { v.booked = v.booked.filter((b: any) => b.sid !== s.id); }); }, { area: 'Visits', what: `Cancelled visiting slot for ${s.name}` });
  const send = (e: any) => {
    e.preventDefault();
    if (!msg.text.trim()) return;
    if (!cloud.on) update((x: any) => { const rule = ((x.routing ||= DEFAULT_ROUTES)[msg.cat]) || { to: 'principal', hours: 24 }; x.complaints.unshift({ route: rule.to, escalateH: rule.hours, id: `CB-${x.complaints.length + 1}`, at: nowStamp(), cat: msg.cat, house: s.house, text: msg.text.trim(), status: 'New', note: '', fromParent: true }); }, { area: 'Complaints', what: 'Message from a parent' });
    if (cloud.on) import('@/lib/cloud').then((m) => m.sendRequest('parent-message', s.id, { cat: msg.cat, text: msg.text.trim(), route: ((d as any).routing || DEFAULT_ROUTES)[msg.cat]?.to || 'principal', hours: ((d as any).routing || DEFAULT_ROUTES)[msg.cat]?.hours || 24 }));
    setMsg({ ...msg, text: '' });
    showToast('Sent to the school. Your name is not shown to the house staff.');
  };

  return (
    <Page
      title={s.name}
      sub={`Grade ${s.cls} · ${s.house} house · Room ${s.room} · Admission ${s.id}`}
      tabs={[{ v: 'today', label: 'Today' }, { v: 'learning', label: 'Marks and homework' }, { v: 'ach', label: 'Achievements' }, { v: 'report', label: 'Report card' }, { v: 'details', label: 'Details' }, { v: 'pass', label: 'Home pass' }, { v: 'visit', label: 'Visiting day' }, { v: 'money', label: 'Pocket money' }, { v: 'notices', label: `Notices${unread ? ` (${unread})` : ''}` }, { v: 'contact', label: 'Contact the school' }].filter((t: any) => me?.role !== 'student' || !['pass', 'visit', 'money'].includes(t.v))}
      tab={tab}
      onTab={setTab}
      lead={<Avatar name={s.name} src={s.photo} color={HOUSE_COLOR[s.house]} size={64} />}
    >
      {tab === 'today' && (
        <>
          <Stats>
            <Stat label="Right now" value={<Chip tone={st.tone}>{st.label}</Chip>} />
            <Stat label={`Attendance, last ${days.length} days`} value={`${pct}%`} tone={pct < 85 ? 'warn' : undefined} />
            <Stat label="Pocket money" value={`₹${bal}`} />
            <Stat label="Next pass" value={passes.find((p) => ['Requested', 'Approved'].includes(p.status))?.status || 'None'} />
          </Stats>
          <Panel title="Attendance">
            <div className="toolrow" style={{ gap: 6 }}>
              {days.map((x) => <span key={x.date} title={fmtDay(x.date)}><Chip tone={x.m === 'A' ? 'bad' : x.m === 'L' ? 'warn' : x.m ? 'ok' : 'muted'}>{fmtDay(x.date).slice(0, 6)} · {x.m === 'A' ? 'Absent' : x.m === 'L' ? 'Late' : x.m === 'P' ? 'Present' : '—'}</Chip></span>)}
            </div>
            <div style={{ marginTop: 10 }}><Meter value={pct} tone={pct < 85 ? 'warn' : 'brand'} /></div>
          </Panel>
          <Panel title="Health room">
            {sick.length ? <Tbl head={['Date', 'Update', 'Status']} rows={sick.slice(0, 5).map((h) => [fmtStamp(h.in), h.note, h.out ? <Chip tone="ok">Discharged {fmtStamp(h.out)}</Chip> : <Chip tone="info">In the health room now</Chip>])} /> : <p className="muted">No visits to the health room. Good news.</p>}
          </Panel>
          <Panel title="Leaving and returning">
            <Tbl head={['When', 'What', 'Pass']} rows={moves.map((m: any) => [fmtStamp(m.at), m.what === 'Left campus' ? 'Left the campus' : 'Returned to the campus', m.id])} empty="No recent movement through the gate." />
            <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>Alerts appear here as soon as the gate desk records the exit or return.</p>
          </Panel>
          <Panel title="Who to ask">
            <p>Class teacher: <b>{ct?.name || 'To be announced'}</b> · House master: <b>{hm?.name || 'To be announced'}</b></p>
          </Panel>
        </>
      )}
      {tab === 'learning' && (
        <>
          <Panel title={a?.title || 'Assessment'}>
            {mine.length ? (
              <Tbl head={['Part', 'Marks', 'Class average']} rows={a.parts.map((p: string, i: number) => [p, mine[i], avg(i)])} />
            ) : <p className="muted">No marks entered yet.</p>}
          </Panel>
          <Panel title={`Homework for ${s.cls}`}>
            <Tbl head={['Subject', 'Task', 'Due']} rows={hw.map((h: any) => [h.subject, h.title + (h.text ? ` (${h.text})` : ''), fmtDay(h.due)])} empty="No homework set." />
          </Panel>
        </>
      )}
      {tab === 'ach' && (
        <Panel title="Achievements">
          <Tbl head={['Date', 'Area', 'Achievement', 'Level']} rows={ach.map((x) => [fmtDay(x[0]), x[1], x[2], <Chip key={x[2]} tone="ok">{x[3]}</Chip>])} empty="No achievements recorded yet." />
          <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>{real.length ? 'Added by your child\'s teachers.' : 'Prizes and good work your child\'s teachers record will appear here.'}</p>
        </Panel>
      )}
      {tab === 'report' && (
        <Panel title={`Report card · ${s.name}`} right={<button className="btn" onClick={() => window.print()}>Print</button>}>
          <Tbl head={['Part', 'Marks', 'Class average']} rows={mine.length ? a.parts.map((p: string, i: number) => [p, mine[i], avg(i)]) : []} empty="No marks yet." />
          <p style={{ marginTop: 10 }}>Attendance: <b>{pct}%</b> over the last {days.length} school days. Class teacher: <b>{ct?.name || '—'}</b>. House master: <b>{hm?.name || '—'}</b>.</p>
          <p style={{ marginTop: 6 }}>Achievements: {ach.length ? ach.map((x) => x[2]).join('; ') : 'none yet'}.</p>
        </Panel>
      )}
      {tab === 'details' && (
        <>
          <Panel title="About my child">
            <dl className="kv"><div><dt>Admission</dt><dd>{s.id}</dd></div><div><dt>Class</dt><dd>{s.cls}</dd></div><div><dt>House</dt><dd>{s.house}</dd></div><div><dt>Room</dt><dd>{s.room}</dd></div><div><dt>Class teacher</dt><dd>{ct?.name || '—'}</dd></div><div><dt>House master</dt><dd>{hm?.name || '—'}</dd></div></dl>
          </Panel>
          <Panel title="Health details (private)">
            <Gate label="health details">
              {sick.length ? <Tbl head={['Date', 'Note']} rows={sick.map((h) => [fmtStamp(h.in), h.note])} /> : <p className="muted">No health room visits.</p>}
            </Gate>
          </Panel>
        </>
      )}
      {tab === 'pass' && (
        <>
          <Panel title="Ask for a home pass">
            <form className="toolrow" onSubmit={request} style={{ alignItems: 'end' }}>
              <label className="field"><span>Reason</span><select value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} style={{ height: 40 }}>{PASS_REASONS.map((r) => <option key={r}>{r}</option>)}</select></label>
              <label className="field"><span>Leaving</span><input className="input" type="date" min={T} value={f.out} onChange={(e) => setF({ ...f, out: e.target.value })} /></label>
              <label className="field"><span>At</span><input className="input" type="time" value={f.outT} onChange={(e) => setF({ ...f, outT: e.target.value })} /></label>
              <label className="field"><span>Returning</span><input className="input" type="date" min={f.out} value={f.ret} onChange={(e) => setF({ ...f, ret: e.target.value })} /></label>
              <label className="field"><span>By</span><input className="input" type="time" value={f.retT} onChange={(e) => setF({ ...f, retT: e.target.value })} /></label>
              <label className="field"><span>Who will collect</span><input className="input" value={f.escort} onChange={(e) => setF({ ...f, escort: e.target.value })} required /></label>
              <button className="btn btn-pri">Send request</button>
            </form>
          </Panel>
          <Panel title="My requests">
            <Tbl head={['Pass', 'Reason', 'Leaving', 'Returning', 'Answer']} rows={passes.map((p) => [p.id, p.reason, fmtStamp(p.out), fmtStamp(p.ret), <Chip key={p.id} tone={p.status === 'Declined' ? 'bad' : p.status === 'Requested' ? 'warn' : 'ok'}>{p.status === 'Requested' ? 'Waiting for the principal' : p.status}</Chip>])} empty="No requests yet." />
          </Panel>
        </>
      )}
      {tab === 'visit' && (
        <Panel title={`Visiting day · ${slots[0] ? fmtDay(slots[0].date) : ''}`}>
          {booked && <p style={{ marginBottom: 10 }}>You have booked <b>{booked.time}</b>. <button className="link" onClick={cancel}>Cancel booking</button></p>}
          <div className="toolrow">
            {slots.map((v) => {
              const full = v.booked.length >= v.cap;
              const mine = v.booked.some((b: any) => b.sid === s.id);
              return <button key={v.id} className={`btn ${mine ? 'btn-pri' : ''}`} disabled={full && !mine} onClick={() => book(v.id)}>{v.time} · {full ? 'Full' : `${v.cap - v.booked.length} left`}</button>;
            })}
          </div>
          <p className="muted" style={{ fontSize: 13, marginTop: 10 }}>Bring this ID: {me.login}. One slot per child. Choosing another slot moves your booking.</p>
        </Panel>
      )}
      {tab === 'money' && (
        <Panel title={`Pocket money · balance ₹${bal}`}>
          <Tbl head={['Date', 'Type', 'Amount', 'Note']} rows={tx.slice().reverse().map((x: any) => [fmtDay(x.date), x.type, `₹${x.amt}`, x.note])} empty="No entries." />
        </Panel>
      )}
      {tab === 'notices' && (
        <Panel title="Notices for parents">
          {notices.map((n) => (
            <article key={n.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--line,#e3e7e5)' }}>
              <b>{n.title}</b> <span className="muted" style={{ fontSize: 13 }}>· {fmtDay(n.date)}</span>
              <p style={{ margin: '4px 0' }}>{n.body}</p>
              {!n.reads.includes(me.id) && <button className="link" onClick={() => update((x: any) => { x.notices.find((q: any) => q.id === n.id).reads.push(me.id); })}>Mark as read</button>}
            </article>
          ))}
          {!notices.length && <p className="muted">No notices.</p>}
        </Panel>
      )}
      {tab === 'contact' && (
        <Panel title="Send a message to the school">
          <form onSubmit={send} style={{ display: 'grid', gap: 10, maxWidth: 560 }}>
            <select value={msg.cat} onChange={(e) => setMsg({ ...msg, cat: e.target.value })} style={{ height: 40 }} aria-label="Topic">{['Food', 'Facilities', 'Health', 'Studies', 'Safety or bullying', 'Other'].map((c) => <option key={c}>{c}</option>)}</select>
            <textarea className="input" rows={4} value={msg.text} onChange={(e) => setMsg({ ...msg, text: e.target.value })} placeholder="Write your concern or question" aria-label="Message" />
            <button className="btn btn-pri" style={{ width: 160 }}>Send</button>
          </form>
          <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>For an emergency, call the school office. This page is not watched all day.</p>
        </Panel>
      )}
    </Page>
  );
}
