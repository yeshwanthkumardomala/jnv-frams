'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Chip } from '@/components/ui';
import { Page, Panel, Stat, Stats, Tbl } from '@/components/kit';
import { addDays, today } from '@/lib/data';
import { downloadXlsx } from '@/lib/io';

// Flags students where attendance, marks and health slip together. Pure calculation from existing records.
export default function EarlyWarning() {
  const { d, activeStudents, me, role } = useStore();
  const [only, setOnly] = useState(role === 'teacher' && me?.classOf ? me.classOf : 'All');
  const T = today();
  const rows = activeStudents.filter((s) => only === 'All' || s.cls === only).map((s) => {
    const keys = Object.keys(d.att).filter((k) => k.startsWith(s.cls + '|') && k.split('|').length === 2).sort().slice(-10);
    const pres = keys.filter((k) => ['P', 'L'].includes(d.att[k].marks?.[s.id])).length;
    const att = keys.length ? (pres / keys.length) * 100 : 100;
    const ms: number[] = [];
    d.exams.forEach((e: any) => ['Mathematics', 'Science', 'English', 'Social science'].forEach((su) => { const v = (d.marks as any)[`${e.id}|${su}`]?.[s.id]; if (v != null) ms.push((v / e.max) * 100); }));
    const marks = ms.length ? ms.reduce((a, b) => a + b, 0) / ms.length : 100;
    const visits = d.health.filter((h) => h.sid === s.id && h.in.slice(0, 10) >= addDays(T, -30)).length;
    const score = (att < 85 ? 1 : 0) + (att < 75 ? 1 : 0) + (marks < 55 ? 1 : 0) + (marks < 45 ? 1 : 0) + (visits >= 2 ? 1 : 0);
    const why = [att < 85 && `Attendance ${Math.round(att)}%`, marks < 55 && `Marks ${Math.round(marks)}%`, visits >= 2 && `${visits} health room visits`].filter(Boolean).join(' · ');
    return { s, att, marks, visits, score, why };
  }).filter((r) => r.score >= 1).sort((a, b) => b.score - a.score);
  const hi = rows.filter((r) => r.score >= 3).length;
  return (
    <Page title="Early warning" sub="Students whose attendance, marks or health are slipping. A prompt for a conversation, not a verdict.">
      <div className="toolrow"><select value={only} onChange={(e) => setOnly(e.target.value)} style={{ height: 40 }} aria-label="Class"><option>All</option>{Array.from(new Set(activeStudents.map((s) => s.cls))).sort().map((c) => <option key={c}>{c}</option>)}</select>
        <button className="btn" onClick={() => downloadXlsx('early-warning.xlsx', [{ name: 'Flags', rows: [['Student', 'Class', 'House', 'Attendance %', 'Marks %', 'Health visits (30 d)', 'Score'], ...rows.map((r) => [r.s.name, r.s.cls, r.s.house, Math.round(r.att), Math.round(r.marks), r.visits, r.score])] }])}>Export</button></div>
      <Stats><Stat label="Flagged" value={rows.length} /><Stat label="Needs attention soon (score 3+)" value={hi} tone={hi ? 'bad' : undefined} /></Stats>
      <Panel title="Flagged students"><Tbl head={['Student', 'Class', 'House', 'Why', 'Score']} rows={rows.slice(0, 60).map((r) => [r.s.name, r.s.cls, r.s.house, r.why, <Chip key="c" tone={r.score >= 3 ? 'bad' : r.score === 2 ? 'warn' : 'info'}>{r.score}</Chip>])} empty="Nobody is flagged." /></Panel>
    </Page>
  );
}
