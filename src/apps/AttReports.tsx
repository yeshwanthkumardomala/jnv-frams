'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Page, Panel } from '@/components/kit';
import { Chip, Empty } from '@/components/ui';
import { downloadXlsx } from '@/lib/io';
import { reportSheets, scheduleOf, DEFAULT_SCHEDULE, isLeader, makeDueSummaries, buildSummary } from '@/lib/attreport';
import { CLASSES, today } from '@/lib/data';

// Attendance reports. Each one is delivered about 30 minutes after the attendance is closed.
export default function AttReports() {
  const { d, me, role, update, emp } = useStore();
  const [tab, setTab] = useState('in');
  const [open, setOpen] = useState<string | null>(null);
  const all: any[] = (d as any).attReports || [];
  const myShares: any[] = ((d as any).shares || []).filter((x: any) => x.who === me?.id);
  const sees = (r: any) => role === 'admin' || role === 'schooladmin' || r.to.includes(me?.id) || r.cc.includes(me?.id) || r.by === me?.id || (r.kind !== 'school' && r.cls && myShares.some((x) => x.cls === r.cls || x.cls === '*')) || (r.kind === 'school' && myShares.some((x) => x.cls === '*'));
  const mineAll = all.filter(sees);
  const inbox = mineAll.filter((r) => r.sentAt);
  const waiting = mineAll.filter((r) => !r.sentAt);
  const list = tab === 'in' ? inbox : waiting;
  const r = all.find((x) => x.id === open);
  const read = (id: string) => update((x: any) => { const q = x.attReports.find((z: any) => z.id === id); if (q && !q.read.includes(me?.id)) q.read.push(me?.id); });
  const people = d.staff.filter((e: any) => e.role !== 'admin' && e.role !== 'commissioner' && e.status === 'Active' && e.id !== me?.id);
  const [shWho, setShWho] = useState(''); const [shCls, setShCls] = useState(me?.classOf || CLASSES[0]);
  const shares: any[] = (d as any).shares || [];
  const canAll = isLeader(role); const ownClass = role === 'teacher' ? me?.classOf : null;
  const manageable = shares.filter((x) => canAll || (ownClass && x.cls === ownClass));
  const addShare = () => { if (!shWho) return; update((x: any) => { (x.shares ||= []).push({ id: `SH-${Date.now().toString(36)}`, who: shWho, cls: canAll ? shCls : ownClass, by: me?.id, at: Date.now() }); }, { area: 'Access', what: `Shared attendance of ${canAll ? shCls : ownClass} with ${emp(shWho)?.name}` }); setShWho(''); };
  const Access = () => (
    <Panel title="Who can see attendance">
      <p className="muted" style={{ marginBottom: 10 }}>The class teacher sees their own class. Principal, vice principal and office see every class. House masters see their house roll calls. {canAll ? 'You can share any class, or all classes, with one more person (read only).' : ownClass ? `You can share class ${ownClass} with one more person (read only).` : 'Only leaders and the class teacher can share.'}</p>
      {(canAll || ownClass) && <div className="toolrow" style={{ flexWrap: 'wrap', marginBottom: 12 }}>
        <select id="sh-who" className="input" value={shWho} onChange={(e) => setShWho(e.target.value)} style={{ maxWidth: 260 }}><option value="">Choose a person</option>{people.map((e: any) => <option key={e.id} value={e.id}>{e.name} · {e.login}</option>)}</select>
        {canAll ? <select id="sh-cls" className="input" value={shCls} onChange={(e) => setShCls(e.target.value)} style={{ maxWidth: 160 }}><option value="*">All classes</option>{CLASSES.map((c) => <option key={c} value={c}>Class {c}</option>)}</select> : <Chip>Class {ownClass}</Chip>}
        <button id="sh-add" className="btn btn-pri" onClick={addShare}>Give read access</button></div>}
      {manageable.length ? <div className="tbl"><table><thead><tr><th>Person</th><th>Can see</th><th>Given by</th><th></th></tr></thead><tbody>{manageable.map((x) => <tr key={x.id}><td>{emp(x.who)?.name}</td><td>{x.cls === '*' ? 'All classes' : `Class ${x.cls}`}</td><td>{emp(x.by)?.name}</td><td><button className="btn" onClick={() => update((z: any) => { z.shares = z.shares.filter((q: any) => q.id !== x.id); }, { area: 'Access', what: `Removed attendance access for ${emp(x.who)?.name}` })}>Remove</button></td></tr>)}</tbody></table></div> : <p className="muted">No extra access given.</p>}
      {myShares.length > 0 && <p style={{ marginTop: 10 }}>Shared with you: {myShares.map((x) => (x.cls === '*' ? 'all classes' : `class ${x.cls}`)).join(', ')}</p>}
    </Panel>
  );
  const sch = scheduleOf(d);
  const setSch = (n: any) => update((x: any) => { x.attSchedule = n; }, { area: 'Attendance', what: 'Changed whole-school report times' });
  const [newT, setNewT] = useState('11:30');
  const Sched = () => (
    <Panel title="Whole-school attendance statements">
      <p className="muted" style={{ marginBottom: 10 }}>At each time below, a full-school statement (class by class, hostel, absentees) is made from the latest marks and sent to the people chosen. Each one can be downloaded as Excel or printed with spaces for signatures and the school stamp. It is made when a leader's phone or computer is open at that time.</p>
      <div className="toolrow" style={{ flexWrap: 'wrap', marginBottom: 10 }}>{[...sch.times].sort().map((t) => <span key={t} className="chip">{t} <button className="icon-btn" aria-label={`Remove ${t}`} onClick={() => setSch({ ...sch, times: sch.times.filter((q) => q !== t) })}>×</button></span>)}
        <input id="sch-time" type="time" className="input" value={newT} onChange={(e) => setNewT(e.target.value)} style={{ maxWidth: 130 }} /><button className="btn" onClick={() => !sch.times.includes(newT) && setSch({ ...sch, times: [...sch.times, newT] })}>Add time</button></div>
      <div className="toolrow" style={{ flexWrap: 'wrap', marginBottom: 12 }}><b>Send to</b>{[['principal', 'Principal'], ['vp', 'Vice principal'], ['office', 'Office'], ['nurse', 'Nurse'], ['warden', 'House masters']].map(([k, l]) => <label key={k} style={{ display: 'flex', gap: 6 }}><input type="checkbox" checked={sch.to.includes(k)} onChange={() => setSch({ ...sch, to: sch.to.includes(k) ? sch.to.filter((q) => q !== k) : [...sch.to, k] })} />{l}</label>)}</div>
      <div className="toolrow"><button id="sch-now" className="btn btn-pri" onClick={() => update((x: any) => { const n = new Date(); const local = today(); const t = n.toTimeString().slice(0, 5); const b = buildSummary(x, local, t); (x.attReports ||= []).unshift({ id: `SUM-${local}-N${Date.now().toString(36)}`, kind: 'school', scope: 'All', cls: null, house: null, title: `Whole school attendance · ${local} · ${t}`, date: local, time: t, madeAt: Date.now(), sendAt: Date.now(), sentAt: Date.now(), by: me?.id, to: x.staff.filter((e: any) => e.status === 'Active' && scheduleOf(x).to.includes(e.role)).map((e: any) => e.id), cc: [], read: [], present: b.present, absent: b.absent, late: b.late, missing: b.missing, total: b.total, lines: [], mismatches: [], summary: b }); }, { area: 'Attendance', what: 'Made a whole-school statement now' })}>Make one now</button>
        <button className="btn" onClick={() => setSch(DEFAULT_SCHEDULE)}>Back to the usual times</button></div>
    </Panel>
  );
  const t = (ms: number) => new Date(ms).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return (
    <Page title="Attendance reports" sub="Sent about 30 minutes after attendance is closed." tabs={[{ v: 'in', label: `Received (${inbox.length})` }, { v: 'wait', label: `Waiting to send (${waiting.length})` }, { v: 'access', label: 'Who can see' }, ...(isLeader(role) ? [{ v: 'sched', label: 'Schedule' }] : [])]} tab={tab} onTab={setTab}>
      {tab === 'access' ? Access() : tab === 'sched' ? Sched() : r ? (
        <Panel title={r.title}>
          <div className="toolrow" style={{ marginBottom: 10, flexWrap: 'wrap' }}>
            <button className="btn" onClick={() => setOpen(null)}>Back</button>
            <button className="btn" onClick={() => downloadXlsx(`${r.id}.xlsx`, reportSheets(r))}>Download Excel</button>
            <button className="btn" onClick={() => window.print()}>Print</button>
            <Chip tone="ok">Present {r.present}</Chip><Chip tone="warn">Absent {r.absent}</Chip><Chip>Late {r.late}</Chip>{r.missing > 0 && <Chip tone="warn">Missing {r.missing}</Chip>}
          </div>
          <p className="muted" style={{ marginBottom: 8 }}>Closed by {emp(r.by)?.name || r.by} · sent {r.sentAt ? t(r.sentAt) : 'not yet'} · to {r.to.map((i: string) => emp(i)?.name).filter(Boolean).join(', ') || 'no one assigned'}{r.cc.length ? ` · copy to principal and vice principal` : ''}</p>
          {r.kind === 'school' ? (
            <div className="print-sheet">
              <div className="print-head"><b>Jawahar Navodaya Vidyalaya, Rangareddy</b><div>Attendance statement · {r.date} · {r.time}</div></div>
              <div className="tbl"><table><thead><tr><th>Class</th><th>Class teacher</th><th>Strength</th><th>Present</th><th>Absent</th><th>Late</th><th>Not marked</th></tr></thead><tbody>
                {r.summary.classes.map((c: any) => <tr key={c.cls}><td>{c.cls}</td><td>{c.teacher}</td><td>{c.total}</td><td>{c.present}</td><td>{c.absent}</td><td>{c.late}</td><td>{c.unmarked}</td></tr>)}
                <tr><td colSpan={2}><b>Total</b></td><td><b>{r.summary.total}</b></td><td><b>{r.summary.present}</b></td><td><b>{r.summary.absent}</b></td><td><b>{r.summary.late}</b></td><td><b>{r.summary.unmarked}</b></td></tr>
              </tbody></table></div>
              <h3 style={{ marginTop: 12 }}>Hostel</h3>
              <div className="tbl"><table><thead><tr><th>House</th><th>Strength</th><th>Latest roll call</th><th>In</th><th>Missing</th></tr></thead><tbody>{r.summary.houses.map((h: any) => <tr key={h.house}><td>{h.house}</td><td>{h.total}</td><td>{h.session}</td><td>{h.present}</td><td>{h.missing}</td></tr>)}</tbody></table></div>
              <h3 style={{ marginTop: 12 }}>Absent today ({r.summary.absentees.length})</h3>
              <p style={{ fontSize: 13 }}>{r.summary.absentees.map((a: any) => `${a.name} (${a.cls})`).join(', ') || 'None'}</p>
              <div className="stamp-row"><div><span>Prepared by</span></div><div><span>Checked by</span></div><div><span>Principal signature</span></div><div className="stamp-box"><span>School stamp</span></div></div>
            </div>
          ) : <div className="print-sheet"><div className="print-head"><b>Jawahar Navodaya Vidyalaya, Rangareddy</b><div>{r.title}</div></div>
          <div className="tbl" style={{ maxHeight: 460, overflow: 'auto' }}><table><thead><tr><th>Roll</th><th>Name</th><th>Room</th><th>Status</th><th>Marked by</th></tr></thead><tbody>
            {r.lines.map((l: any, i: number) => <tr key={i}><td>{l.roll ?? ''}</td><td>{l.name}</td><td>{l.room ?? ''}</td><td>{l.mark}</td><td>{l.how}</td></tr>)}
          </tbody></table></div>
          <div className="stamp-row"><div><span>Class teacher / house master</span></div><div><span>Checked by</span></div><div><span>Principal signature</span></div><div className="stamp-box"><span>School stamp</span></div></div></div>}
          {r.mismatches?.length > 0 && <><h3 style={{ marginTop: 14 }}>Card and camera did not match</h3><ul className="agenda">{r.mismatches.map((m: any, i: number) => <li key={i}><span className="at">{m.time}</span><span>{m.note}</span></li>)}</ul></>}
        </Panel>
      ) : list.length ? (
        <div className="tbl"><table><thead><tr><th>Report</th><th>Present</th><th>Absent</th><th>{tab === 'in' ? 'Sent' : 'Will send'}</th><th></th></tr></thead><tbody>
          {list.map((x) => <tr key={x.id}><td>{x.title}{tab === 'in' && !x.read.includes(me?.id) && <b style={{ color: 'var(--brand)' }}> · new</b>}</td><td>{x.present}/{x.total}</td><td>{x.absent}</td><td>{t(tab === 'in' ? x.sentAt : x.sendAt)}</td>
            <td><button className="btn" onClick={() => { setOpen(x.id); if (tab === 'in') read(x.id); }}>Open</button></td></tr>)}
        </tbody></table></div>
      ) : <Empty icon="reports" title={tab === 'in' ? 'No reports yet' : 'Nothing waiting'} text="A report is made when a period, a class day or a house roll call is closed." />}
    </Page>
  );
}
