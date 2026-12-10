'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Page, Panel, Tbl } from '@/components/kit';
import { Chip } from '@/components/ui';
import { fmtDay, today } from '@/lib/data';

// Staff record a student's achievement; parents see it on their Achievements tab.
export default function Achievements() {
  const { d, me, update, showToast, activeStudents } = useStore();
  const [f, setF] = useState({ sid: '', area: 'Sports', title: '', level: 'School', date: today() });
  const list: any[] = ((d as any).achievements || []).slice().sort((a: any, b: any) => (b.date > a.date ? 1 : -1));
  const stu = (id: string) => d.students.find((s) => s.id === id);
  const mineStudents = me?.classOf ? activeStudents.filter((s) => s.cls === me.classOf) : me?.house && me.role === 'warden' ? activeStudents.filter((s) => s.house === me.house) : activeStudents;
  return (
    <Page title="Achievements" sub="Record prizes, selections and good work. Parents see these on their child's page.">
      <Panel title="Add an achievement">
        <form className="toolrow" style={{ alignItems: 'end' }} onSubmit={(e) => { e.preventDefault(); if (!f.sid || f.title.trim().length < 3) return; update((x: any) => { (x.achievements ||= []).unshift({ id: 'AC' + Date.now(), sid: f.sid, date: f.date, area: f.area, title: f.title.trim(), level: f.level, by: me.id }); }, { area: 'Achievements', what: `Added an achievement for ${stu(f.sid)?.name}` }); setF({ ...f, title: '' }); showToast('Added.'); }}>
          <label className="field"><span>Student</span><select id="ac-sid" className="input" value={f.sid} onChange={(e) => setF({ ...f, sid: e.target.value })} style={{ height: 40 }}><option value="">Choose</option>{mineStudents.map((s) => <option key={s.id} value={s.id}>{s.name} · {s.cls}</option>)}</select></label>
          <label className="field"><span>Area</span><select className="input" value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })} style={{ height: 40 }}>{['Sports', 'Academics', 'Arts', 'Community', 'Other'].map((a) => <option key={a}>{a}</option>)}</select></label>
          <label className="field"><span>What</span><input id="ac-title" className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
          <label className="field"><span>Level</span><select className="input" value={f.level} onChange={(e) => setF({ ...f, level: e.target.value })} style={{ height: 40 }}>{['Class', 'House', 'School', 'Cluster', 'District', 'State', 'National'].map((a) => <option key={a}>{a}</option>)}</select></label>
          <label className="field"><span>Date</span><input className="input" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></label>
          <button id="ac-add" className="btn btn-pri">Add</button>
        </form>
      </Panel>
      <Panel title="Recorded">
        <Tbl head={['Date', 'Student', 'Area', 'Achievement', 'Level']} rows={list.map((a) => [fmtDay(a.date), stu(a.sid)?.name || a.sid, a.area, a.title, <Chip key={a.id} tone="ok">{a.level}</Chip>])} empty="Nothing recorded yet." />
      </Panel>
    </Page>
  );
}
