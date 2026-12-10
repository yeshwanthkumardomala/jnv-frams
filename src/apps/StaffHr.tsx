'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Chip } from '@/components/ui';
import { Page, Panel, Stat, Stats, Tbl } from '@/components/kit';
import { CLASSES, fmtDay, nowStamp, today } from '@/lib/data';
import { DAYS, PERIODS } from '@/lib/extras';

const QUOTA: Record<string, number> = { Casual: 12, Earned: 30, Medical: 10 };
const span = (a: string, b: string) => Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000) + 1;

export default function StaffHr() {
  const { d, can, update, me, emp } = useStore();
  const all = can('hr') || can('approveLeave');
  const [tab, setTab] = useState('bal');
  const [date, setDate] = useState(today());
  const [tr, setTr] = useState({ eid: me?.id, title: '', hours: 4 });
  const people = d.staff.filter((e) => e.status === 'Active' && (all || e.id === me?.id));
  const used = (id: string, type: string) => d.leaves.filter((l) => l.eid === id && l.type === type && l.status === 'Approved').reduce((t, l) => t + span(l.from, l.to), 0);
  // cover suggestions
  const di = (new Date(date + 'T00:00').getDay() + 6) % 7;
  const absent = new Set(d.leaves.filter((l) => l.status === 'Approved' && l.from <= date && l.to >= date).map((l) => l.eid));
  const cover: any[] = (d as any).cover;
  const st: Record<string, string> = (d as any).subjTeacher;
  const busy = (pi: number) => new Set(CLASSES.map((c) => st[d.timetable[c]?.[di]?.[pi]]).filter(Boolean));
  const teachers = d.staff.filter((e) => e.role === 'teacher' && e.status === 'Active' && !absent.has(e.id));
  const needs: any[] = [];
  if (di < 6) CLASSES.forEach((c) => PERIODS.forEach((_, pi) => { const sub = d.timetable[c]?.[di]?.[pi]; const t = st[sub]; if (t && absent.has(t)) needs.push({ key: `${date}|${c}|${pi}`, cls: c, pi, subject: sub, absent: t }); }));
  const given = (id: string) => cover.filter((x) => x.sub === id).length;
  const suggest = (n: any) => { const b = busy(n.pi); const taken = new Set(cover.filter((x) => x.date === date && x.pi === n.pi).map((x) => x.sub)); return teachers.filter((t) => !b.has(t.id) && !taken.has(t.id)).sort((a, z) => given(a.id) - given(z.id))[0]; };
  const done = (n: any) => cover.find((x) => x.key === n.key);
  const tra: any[] = (d as any).training;
  return (
    <Page title="Leave and training" sub="Leave balances, cover for absent teachers and training records." tabs={[{ v: 'bal', label: 'Leave balances' }, { v: 'cover', label: 'Cover for absences' }, { v: 'train', label: 'Training' }]} tab={tab} onTab={setTab}>
      {tab === 'bal' && (
        <Panel title={all ? 'Everyone' : 'My balance'}>
          <Tbl head={['Name', ...Object.keys(QUOTA).map((k) => `${k} (left of ${QUOTA[k]})`), 'Pending requests']} rows={people.map((e) => [e.name, ...Object.keys(QUOTA).map((k) => { const l = QUOTA[k] - used(e.id, k); return <Chip key={k} tone={l <= 2 ? 'warn' : 'ok'}>{l}</Chip>; }), d.leaves.filter((l) => l.eid === e.id && l.status === 'Pending').length])} />
          <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>Counts approved leave only. Apply for leave from the Staff desk.</p>
        </Panel>
      )}
      {tab === 'cover' && (
        <>
          <div className="toolrow"><input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" /><span className="muted">{absent.size} teacher(s) or staff on approved leave on {fmtDay(date)}</span></div>
          <Panel title="Periods that need cover">
            <Tbl head={['Class', 'Period', 'Subject', 'Absent', 'Suggested cover', '']} rows={needs.map((n) => { const dn = done(n); const sg = suggest(n); return [n.cls, `P${n.pi + 1} · ${PERIODS[n.pi]}`, n.subject, emp(n.absent)?.name, dn ? <Chip key="c" tone="ok">{emp(dn.sub)?.name}</Chip> : sg ? sg.name : <Chip key="c" tone="bad">Nobody free</Chip>, can('assignTasks') && !dn && sg ? <button key="b" className="btn" style={{ height: 30 }} onClick={() => update((x: any) => x.cover.push({ key: n.key, date, cls: n.cls, pi: n.pi, subject: n.subject, absent: n.absent, sub: sg.id, at: nowStamp() }), { area: 'Cover', what: `${sg.name} covers ${n.cls} P${n.pi + 1}` })}>Assign</button> : null]; })} empty="No cover needed on this date." />
            <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>Suggestions pick a teacher who has no class in that period and has covered the fewest so far.</p>
          </Panel>
        </>
      )}
      {tab === 'train' && (
        <>
          <Stats><Stat label="Records" value={tra.filter((t) => all || t.eid === me?.id).length} /><Stat label="Hours" value={tra.filter((t) => all || t.eid === me?.id).reduce((t, x) => t + x.hours, 0)} /></Stats>
          <Panel title="Training records"><Tbl head={['Date', 'Staff', 'Training', 'Hours']} rows={tra.filter((t) => all || t.eid === me?.id).map((t) => [fmtDay(t.date), emp(t.eid)?.name, t.title, t.hours])} /></Panel>
          {all && <Panel title="Add a record"><form className="toolrow" onSubmit={(e) => { e.preventDefault(); if (!tr.title.trim()) return; update((x: any) => x.training.unshift({ id: `TR-${x.training.length + 1}`, eid: tr.eid, title: tr.title.trim(), date: today(), hours: tr.hours }), { area: 'Training', what: `Training: ${tr.title}` }); setTr({ ...tr, title: '' }); }}>
            <select value={tr.eid} onChange={(e) => setTr({ ...tr, eid: e.target.value })} style={{ height: 40 }} aria-label="Staff">{d.staff.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select>
            <input className="input" placeholder="Training" value={tr.title} onChange={(e) => setTr({ ...tr, title: e.target.value })} aria-label="Training" />
            <input className="input" type="number" min={1} style={{ width: 80 }} value={tr.hours} onChange={(e) => setTr({ ...tr, hours: Number(e.target.value) })} aria-label="Hours" />
            <button className="btn btn-pri">Add</button></form></Panel>}
        </>
      )}
    </Page>
  );
}
