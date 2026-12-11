'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Page, Panel, Stat, Stats, Tbl } from '@/components/kit';
import { today } from '@/lib/data';
import { downloadXlsx } from '@/lib/io';

// Monthly return figures worked out from the records. The layout follows the usual enrolment, attendance and staff headings; check against the current NVS and UDISE+ forms before submitting.
export default function Returns() {
  const { d } = useStore();
  const [month, setMonth] = useState(today().slice(0, 7));
  const act = d.students.filter((s) => s.status === 'Active');
  const grades = ['6', '7', '8', '9', '10', '11', '12'];
  const enrol = grades.map((g) => { const x = act.filter((s) => s.cls.slice(0, -1) === g); return [`Class ${g}`, x.filter((s) => s.gender === 'M').length, x.filter((s) => s.gender === 'F').length, x.length]; });
  const days = Object.keys(d.att).filter((k) => k.split('|').length === 2 && k.split('|')[1].startsWith(month));
  let p = 0, t = 0;
  days.forEach((k) => Object.values(d.att[k].marks || {}).forEach((m: any) => { t++; if (m === 'P' || m === 'L') p++; }));
  const attPct = t ? Math.round((p / t) * 1000) / 10 : 0;
  const staffRows = Object.entries(d.staff.reduce((a: Record<string, number>, e) => { if (e.status === 'Active') a[e.title] = (a[e.title] || 0) + 1; return a; }, {})) as [string, number][];
  const inM = (s: string) => s?.startsWith(month);
  const facts: [string, any][] = [
    ['Students on roll', act.length], ['Boys', act.filter((s) => s.gender === 'M').length], ['Girls', act.filter((s) => s.gender === 'F').length],
    ['Average attendance this month (%)', attPct], ['School days recorded', new Set(days.map((k) => k.split('|')[1])).size],
    ['Campus passes issued', d.passes.filter((x) => inM(x.created)).length], ['Health room visits', d.health.filter((h) => inM(h.in)).length],
    ['Staff in position', d.staff.filter((e) => e.status === 'Active').length], ['Maintenance jobs closed', (d as any).tickets.filter((x: any) => x.status === 'Closed' && inM(x.doneAt || '')).length],
    ['Drills held', (d as any).emergency.drills.filter((x: any) => inM(x.date)).length],
  ];
  const exp = () => downloadXlsx(`return-${month}.xlsx`, [{ name: 'Summary', rows: [['Item', 'Value'], ...facts] }, { name: 'Enrolment', rows: [['Class', 'Boys', 'Girls', 'Total'], ...enrol] }, { name: 'Staff', rows: [['Post', 'Count'], ...staffRows] }]);
  return (
    <Page title="NVS and UDISE returns" sub="Monthly figures filled in from the records. Export and copy into the official form.">
      <div className="toolrow"><input className="input" type="month" value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Month" /><button className="btn btn-pri" onClick={exp}>Export to Excel</button></div>
      <Stats>{facts.slice(0, 5).map(([k, v]) => <Stat key={k} label={k} value={v} />)}</Stats>
      <Panel title="Summary"><Tbl head={['Item', 'Value']} rows={facts.map(([k, v]) => [k, v])} /></Panel>
      <Panel title="Enrolment by class and gender"><Tbl head={['Class', 'Boys', 'Girls', 'Total']} rows={enrol} /></Panel>
      <Panel title="Staff by post"><Tbl head={['Post', 'Count']} rows={staffRows} /></Panel>
      <p className="muted" style={{ fontSize: 13 }}>This is a worksheet, not a filed return. Check each figure against the current NVS and UDISE+ forms.</p>
    </Page>
  );
}
