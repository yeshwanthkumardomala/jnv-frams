'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Page, Panel, Tbl } from '@/components/kit';
import { CLASSES, addDays, fmtDay, today } from '@/lib/data';
import { SUBJECTS } from '@/lib/extras';

export default function Classroom() {
  const { d, can, update, me, emp } = useStore();
  const [tab, setTab] = useState('hw');
  const T = today();
  const mine = me?.classOf || '6A';
  const ed = can('classroom');
  const [hw, setHw] = useState({ cls: mine, subject: SUBJECTS[0], title: '', due: addDays(T, 1), text: '' });
  const [lp, setLp] = useState({ cls: mine, subject: SUBJECTS[0], date: T, topic: '', plan: '' });
  const [qb, setQb] = useState({ subject: SUBJECTS[0], grade: '8', kind: 'Short answer', marks: 2, q: '' });
  const [fs, setFs] = useState('All');
  const HW: any[] = (d as any).homework, LP: any[] = (d as any).lessons, QB: any[] = (d as any).qbank;
  const sel = (v: string, f: (x: string) => void, opts: string[], label: string) => <select value={v} onChange={(e) => f(e.target.value)} style={{ height: 40 }} aria-label={label}>{opts.map((o) => <option key={o}>{o}</option>)}</select>;
  return (
    <Page title="Classroom" sub="Homework (parents can see it), lesson plans and a question bank." tabs={[{ v: 'hw', label: 'Homework' }, { v: 'lp', label: 'Lesson plans' }, { v: 'qb', label: 'Question bank' }]} tab={tab} onTab={setTab}>
      {tab === 'hw' && (
        <>
          {ed && <Panel title="Set homework"><form className="toolrow" onSubmit={(e) => { e.preventDefault(); if (!hw.title.trim()) return; update((x: any) => x.homework.unshift({ id: `HW-${x.homework.length + 1}`, ...hw, title: hw.title.trim(), by: me.id }), { area: 'Classroom', what: `Homework ${hw.cls} ${hw.subject}` }); setHw({ ...hw, title: '', text: '' }); }}>
            {sel(hw.cls, (v) => setHw({ ...hw, cls: v }), CLASSES, 'Class')}{sel(hw.subject, (v) => setHw({ ...hw, subject: v }), SUBJECTS, 'Subject')}
            <input className="input" style={{ flex: 1, minWidth: 220 }} placeholder="Task" value={hw.title} onChange={(e) => setHw({ ...hw, title: e.target.value })} aria-label="Task" />
            <input className="input" type="date" value={hw.due} onChange={(e) => setHw({ ...hw, due: e.target.value })} aria-label="Due" />
            <button className="btn btn-pri">Set</button></form></Panel>}
          <Panel title="Homework"><Tbl head={['Class', 'Subject', 'Task', 'Due', 'By']} rows={HW.map((h) => [h.cls, h.subject, h.title, fmtDay(h.due), emp(h.by)?.name])} /></Panel>
        </>
      )}
      {tab === 'lp' && (
        <>
          {ed && <Panel title="New lesson plan"><form className="toolrow" onSubmit={(e) => { e.preventDefault(); if (!lp.topic.trim()) return; update((x: any) => x.lessons.unshift({ id: `LP-${x.lessons.length + 1}`, ...lp, by: me.id }), { area: 'Classroom', what: `Lesson plan ${lp.cls} ${lp.subject}` }); setLp({ ...lp, topic: '', plan: '' }); }}>
            {sel(lp.cls, (v) => setLp({ ...lp, cls: v }), CLASSES, 'Class')}{sel(lp.subject, (v) => setLp({ ...lp, subject: v }), SUBJECTS, 'Subject')}
            <input className="input" type="date" value={lp.date} onChange={(e) => setLp({ ...lp, date: e.target.value })} aria-label="Date" />
            <input className="input" placeholder="Topic" value={lp.topic} onChange={(e) => setLp({ ...lp, topic: e.target.value })} aria-label="Topic" />
            <input className="input" style={{ flex: 1, minWidth: 220 }} placeholder="Plan" value={lp.plan} onChange={(e) => setLp({ ...lp, plan: e.target.value })} aria-label="Plan" />
            <button className="btn btn-pri">Save</button></form></Panel>}
          <Panel title="Plans"><Tbl head={['Date', 'Class', 'Subject', 'Topic', 'Plan', 'By']} rows={LP.map((l) => [fmtDay(l.date), l.cls, l.subject, l.topic, l.plan, emp(l.by)?.name])} /></Panel>
        </>
      )}
      {tab === 'qb' && (
        <>
          {ed && <Panel title="Add a question"><form className="toolrow" onSubmit={(e) => { e.preventDefault(); if (!qb.q.trim()) return; update((x: any) => x.qbank.unshift({ id: `QB-${x.qbank.length + 1}`, ...qb, q: qb.q.trim() }), { area: 'Classroom', what: 'Question added' }); setQb({ ...qb, q: '' }); }}>
            {sel(qb.subject, (v) => setQb({ ...qb, subject: v }), SUBJECTS, 'Subject')}{sel(qb.grade, (v) => setQb({ ...qb, grade: v }), ['6', '7', '8', '9', '10', '11', '12'], 'Grade')}{sel(qb.kind, (v) => setQb({ ...qb, kind: v }), ['Short answer', 'Long answer', 'MCQ'], 'Kind')}
            <input className="input" type="number" min={1} style={{ width: 80 }} value={qb.marks} onChange={(e) => setQb({ ...qb, marks: Number(e.target.value) })} aria-label="Marks" />
            <input className="input" style={{ flex: 1, minWidth: 240 }} placeholder="Question" value={qb.q} onChange={(e) => setQb({ ...qb, q: e.target.value })} aria-label="Question" />
            <button className="btn btn-pri">Add</button></form></Panel>}
          <div className="toolrow">{['All', ...SUBJECTS].map((s) => <button key={s} className={`btn ${fs === s ? 'btn-pri' : ''}`} onClick={() => setFs(s)}>{s}</button>)}</div>
          <Panel title={`Questions (${QB.filter((q) => fs === 'All' || q.subject === fs).length})`}><Tbl head={['Subject', 'Grade', 'Kind', 'Marks', 'Question']} rows={QB.filter((q) => fs === 'All' || q.subject === fs).map((q) => [q.subject, q.grade, q.kind, q.marks, q.q])} /></Panel>
        </>
      )}
    </Page>
  );
}
