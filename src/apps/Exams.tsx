'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { StudentPicker } from '@/components/ui';
import { Page, Panel, Tbl } from '@/components/kit';
import { fmtDay } from '@/lib/data';
import { downloadXlsx } from '@/lib/io';

export default function Exams() {
  const { d, can, update, activeStudents, stu } = useStore();
  const [tab, setTab] = useState('tt');
  const slots: any[] = (d as any).examSlots;
  const rooms: [string, number][] = (d as any).examRooms;
  const dates = Array.from(new Set(slots.map((s) => s.date))).sort();
  const [date, setDate] = useState(dates[0]);
  const [sid, setSid] = useState('');
  const ed = can('exams');
  const grades = ['6', '7', '8', '9', '10', '11', '12'];
  // Seating: interleave grades so neighbours are from different grades, then fill rooms in order.
  const writing = grades.filter((g) => slots.some((s) => s.grade === g && s.date === date));
  const byGrade = writing.map((g) => activeStudents.filter((s) => s.cls.startsWith(g + '') && s.cls.slice(0, -1) === g).sort((a, b) => a.name.localeCompare(b.name)));
  const order: any[] = [];
  for (let i = 0; byGrade.some((l) => i < l.length); i++) byGrade.forEach((l) => l[i] && order.push(l[i]));
  const plan: { room: string; cap: number; seats: any[] }[] = [];
  let k = 0;
  rooms.forEach(([room, cap]) => { const seats = order.slice(k, k + cap); k += cap; if (seats.length) plan.push({ room, cap, seats }); });
  const unseated = order.length - k > 0 ? order.length - k : 0;
  const s = stu(sid);
  const ex: any[] = d.exams;
  const sub = ['Mathematics', 'Science', 'English', 'Social science'];
  const att = s ? Object.keys(d.att).filter((q) => q.startsWith(s.cls + '|') && q.split('|').length === 2) : [];
  const pres = s ? att.filter((q) => ['P', 'L'].includes(d.att[q].marks?.[s.id])).length : 0;
  return (
    <Page title="Exams" sub="Timetable, seating plans and report cards." tabs={[{ v: 'tt', label: 'Timetable' }, { v: 'seat', label: 'Seating plan' }, { v: 'card', label: 'Report cards' }]} tab={tab} onTab={setTab}>
      {tab === 'tt' && (
        <Panel title="Half-yearly examination timetable (sample)">
          <div className="tbl" style={{ overflow: 'auto' }}><table><thead><tr><th>Date</th>{grades.map((g) => <th key={g}>Grade {g}</th>)}<th>Time</th></tr></thead>
            <tbody>{dates.map((dt) => <tr key={dt}><td><b>{fmtDay(dt)}</b></td>{grades.map((g) => <td key={g}>{slots.find((x) => x.grade === g && x.date === dt)?.subject || '—'}</td>)}<td>09:30–12:00</td></tr>)}</tbody></table></div>
        </Panel>
      )}
      {tab === 'seat' && (
        <>
          <div className="toolrow"><select value={date} onChange={(e) => setDate(e.target.value)} style={{ height: 40 }} aria-label="Exam date">{dates.map((x) => <option key={x} value={x}>{fmtDay(x)}</option>)}</select>
            <button className="btn" onClick={() => downloadXlsx('seating-plan.xlsx', plan.map((p) => ({ name: p.room, rows: [['Seat', 'Student', 'Class'], ...p.seats.map((q, i) => [i + 1, q.name, q.cls])] })))}>Export to Excel</button>
            <span className="muted" style={{ fontSize: 13 }}>{order.length} students · neighbours are from different grades{unseated ? ` · ${unseated} without a seat. Add a room in the data.` : ''}</span></div>
          {plan.map((p) => <Panel key={p.room} title={`${p.room} · ${p.seats.length}/${p.cap}`}><div className="toolrow" style={{ gap: 4 }}>{p.seats.map((q, i) => <span key={q.id} className="bed" style={{ width: 118 }} title={q.name}><small className="muted">Seat {i + 1}</small><b>{q.name}</b><small>{q.cls}</small></span>)}</div></Panel>)}
        </>
      )}
      {tab === 'card' && (
        <>
          <div className="print-only-hide" style={{ maxWidth: 340 }}><StudentPicker students={activeStudents} value={sid} onChange={setSid} id="rc-pick" /></div>
          {s && (
            <>
              <div className="print-only-hide"><button className="btn btn-pri" onClick={() => window.print()}>Print or save as PDF</button></div>
              <div className="card-sheet-pdf">
                <h2 style={{ margin: 0 }}>{d.school.name}</h2>
                <p style={{ margin: '2px 0 14px' }}>Progress report · Academic year {d.school.year}</p>
                <p><b>{s.name}</b> · Grade {s.cls} · Admission {s.id} · {s.house} house</p>
                <table style={{ width: '100%', borderCollapse: 'collapse', margin: '12px 0' }}>
                  <thead><tr><th style={{ textAlign: 'left', borderBottom: '1px solid #999' }}>Subject</th>{ex.filter((e) => e.date < new Date().toISOString().slice(0, 10)).map((e) => <th key={e.id} style={{ textAlign: 'right', borderBottom: '1px solid #999' }}>{e.name} (/{e.max})</th>)}</tr></thead>
                  <tbody>{sub.map((su) => <tr key={su}><td style={{ padding: '4px 0' }}>{su}</td>{ex.filter((e) => e.date < new Date().toISOString().slice(0, 10)).map((e) => <td key={e.id} style={{ textAlign: 'right' }}>{(d.marks as any)[`${e.id}|${su}`]?.[s.id] ?? '—'}</td>)}</tr>)}</tbody>
                </table>
                <p>Attendance: <b>{att.length ? Math.round((pres / att.length) * 100) : 0}%</b> ({pres} of {att.length} school days recorded)</p>
                <p style={{ marginTop: 28 }}>Class teacher ______________ &nbsp;&nbsp;&nbsp; Principal ______________ &nbsp;&nbsp;&nbsp; Parent ______________</p>
              </div>
            </>
          )}
        </>
      )}
    </Page>
  );
}
