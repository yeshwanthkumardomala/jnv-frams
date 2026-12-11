'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Page, Panel } from '@/components/kit';
import { Chip, Empty } from '@/components/ui';
import { downloadXlsx } from '@/lib/io';
import { reportRows } from '@/lib/attreport';

// Attendance reports. Each one is delivered about 30 minutes after the attendance is closed.
export default function AttReports() {
  const { d, me, role, update, emp } = useStore();
  const [tab, setTab] = useState('in');
  const [open, setOpen] = useState<string | null>(null);
  const all: any[] = (d as any).attReports || [];
  const mineAll = all.filter((r) => role === 'admin' || r.to.includes(me?.id) || r.cc.includes(me?.id) || r.by === me?.id);
  const inbox = mineAll.filter((r) => r.sentAt);
  const waiting = mineAll.filter((r) => !r.sentAt);
  const list = tab === 'in' ? inbox : waiting;
  const r = all.find((x) => x.id === open);
  const read = (id: string) => update((x: any) => { const q = x.attReports.find((z: any) => z.id === id); if (q && !q.read.includes(me?.id)) q.read.push(me?.id); });
  const t = (ms: number) => new Date(ms).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return (
    <Page title="Attendance reports" sub="Sent about 30 minutes after attendance is closed." tabs={[{ v: 'in', label: `Received (${inbox.length})` }, { v: 'wait', label: `Waiting to send (${waiting.length})` }]} tab={tab} onTab={setTab}>
      {r ? (
        <Panel title={r.title}>
          <div className="toolrow" style={{ marginBottom: 10, flexWrap: 'wrap' }}>
            <button className="btn" onClick={() => setOpen(null)}>Back</button>
            <button className="btn" onClick={() => downloadXlsx(`${r.id}.xlsx`, [{ name: 'Attendance', rows: reportRows(r) }])}>Download Excel</button>
            <button className="btn" onClick={() => window.print()}>Print</button>
            <Chip tone="ok">Present {r.present}</Chip><Chip tone="warn">Absent {r.absent}</Chip><Chip>Late {r.late}</Chip>{r.missing > 0 && <Chip tone="warn">Missing {r.missing}</Chip>}
          </div>
          <p className="muted" style={{ marginBottom: 8 }}>Closed by {emp(r.by)?.name || r.by} · sent {r.sentAt ? t(r.sentAt) : 'not yet'} · to {r.to.map((i: string) => emp(i)?.name).filter(Boolean).join(', ') || 'no one assigned'}{r.cc.length ? ` · copy to principal and vice principal` : ''}</p>
          <div className="tbl" style={{ maxHeight: 460, overflow: 'auto' }}><table><thead><tr><th>Roll</th><th>Name</th><th>Room</th><th>Status</th><th>Marked by</th></tr></thead><tbody>
            {r.lines.map((l: any, i: number) => <tr key={i}><td>{l.roll ?? ''}</td><td>{l.name}</td><td>{l.room ?? ''}</td><td>{l.mark}</td><td>{l.how}</td></tr>)}
          </tbody></table></div>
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
