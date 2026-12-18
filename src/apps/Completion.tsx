'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Chip } from '@/components/ui';
import { Page, Panel, Stat, Stats } from '@/components/kit';
import { CLASSES, fmtDate, schoolDays, today } from '@/lib/data';
import { downloadXlsx } from '@/lib/io';

const SUBJECTS = ['Mathematics', 'Science', 'English', 'Social science'];
/** For the principal and VP: which classes have not had attendance taken, and where marks are still missing. */
export default function Completion() {
  const { d, emp, activeStudents } = useStore();
  const [tab, setTab] = useState('att');
  const sunday = new Date(today() + 'T00:00').getDay() === 0;
  const days = sunday ? schoolDays(5) : [...schoolDays(4), today()];
  const teacherOf = (c: string) => emp(d.staff.find((e: any) => e.classOf === c)?.id)?.name || '—';
  const done = (c: string, day: string) => !!d.att[`${c}|${day}`]?.submitted;
  const missingToday = CLASSES.filter((c) => !done(c, days[days.length - 1]));
  const exam = (d.exams.find((e: any) => e.id === 'EX-2') || d.exams[0]) as any;
  const markRows = CLASSES.map((c) => { const ks = activeStudents.filter((s) => s.cls === c); return { c, n: ks.length, per: SUBJECTS.map((su) => { const m = (d.marks as any)[`${exam.id}|${su}`] || {}; return ks.length ? Math.round((ks.filter((k) => m[k.id] != null).length / ks.length) * 100) : 0; }) }; });
  const gaps = markRows.reduce((a, r) => a + r.per.filter((p) => p < 100).length, 0);
  return (
    <Page title="Completion report" sub="Which classes still need attendance taken or marks entered." tabs={[{ v: 'att', label: 'Attendance' }, { v: 'marks', label: 'Marks' }]} tab={tab} onTab={setTab}
      right={<button id="cr-export" className="btn" onClick={() => downloadXlsx('completion.xlsx', [{ name: 'Attendance', rows: [['Class', 'Class teacher', ...days], ...CLASSES.map((c) => [c, teacherOf(c), ...days.map((x) => (done(c, x) ? 'Taken' : 'Missing'))])] }, { name: 'Marks', rows: [['Class', 'Class teacher', ...SUBJECTS.map((s) => `${s} % entered`)], ...markRows.map((r) => [r.c, teacherOf(r.c), ...r.per])] }])}>Download Excel</button>}>
      {tab === 'att' && (
        <>
          <Stats><Stat label="Missing today" value={missingToday.length} tone={missingToday.length ? 'warn' : undefined} /><Stat label="Classes" value={CLASSES.length} /></Stats>
          <Panel title="Last 5 school days">
            <div className="tbl" style={{ maxHeight: 520, overflow: 'auto' }}>
              <table id="cr-att"><thead><tr><th>Class</th><th>Class teacher</th>{days.map((x) => <th key={x}>{fmtDate(x).slice(0, 6)}</th>)}</tr></thead>
                <tbody>{CLASSES.map((c) => <tr key={c}><td>{c}</td><td>{teacherOf(c)}</td>{days.map((x) => <td key={x}>{done(c, x) ? <Chip tone="ok">Taken</Chip> : <Chip tone={x === today() ? 'warn' : 'bad'}>Missing</Chip>}</td>)}</tr>)}</tbody></table>
            </div>
          </Panel>
        </>
      )}
      {tab === 'marks' && (
        <>
          <Stats><Stat label={`Gaps in ${exam.name}`} value={gaps} tone={gaps ? 'warn' : undefined} /></Stats>
          <Panel title={`${exam.name}: share of students with marks entered`}>
            <div className="tbl" style={{ maxHeight: 520, overflow: 'auto' }}>
              <table id="cr-marks"><thead><tr><th>Class</th><th>Class teacher</th>{SUBJECTS.map((s) => <th key={s}>{s}</th>)}</tr></thead>
                <tbody>{markRows.map((r) => <tr key={r.c}><td>{r.c}</td><td>{teacherOf(r.c)}</td>{r.per.map((p, i) => <td key={i}><Chip tone={p === 100 ? 'ok' : p === 0 ? 'bad' : 'warn'}>{p}%</Chip></td>)}</tr>)}</tbody></table>
            </div>
          </Panel>
        </>
      )}
    </Page>
  );
}
