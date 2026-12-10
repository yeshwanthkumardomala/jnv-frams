'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Chip, StudentPicker } from '@/components/ui';
import { Page, Panel, Stat, Stats, Tbl } from '@/components/kit';
import { addDays, fmtDate, fmtDay, nowStamp, today } from '@/lib/data';

function Growth({ pts }: { pts: { date: string; h: number; w: number }[] }) {
  if (pts.length < 2) return <p className="muted">Needs at least two readings to draw a chart.</p>;
  const W = 420, H = 120, P = 24;
  const hs = pts.map((p) => p.h), ws = pts.map((p) => p.w);
  const sx = (i: number) => P + (i * (W - 2 * P)) / (pts.length - 1);
  const line = (v: number[], c: string) => { const mn = Math.min(...v) - 2, mx = Math.max(...v) + 2; return <polyline fill="none" stroke={c} strokeWidth="2.4" points={v.map((x, i) => `${sx(i)},${H - P - ((x - mn) / (mx - mn)) * (H - 2 * P)}`).join(' ')} />; };
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="spark" role="img" aria-label="Height and weight over time">
      {line(hs, 'var(--brand)')}{line(ws, '#c98a00')}
      <text x={P} y={H - 6} fontSize="11" fill="currentColor">{fmtDate(pts[0].date)}</text>
      <text x={W - P} y={H - 6} fontSize="11" textAnchor="end" fill="currentColor">{fmtDate(pts[pts.length - 1].date)}</text>
      <text x={P} y={12} fontSize="11" fill="var(--brand)">Height {hs[hs.length - 1]} cm</text>
      <text x={W - P} y={12} fontSize="11" textAnchor="end" fill="#c98a00">Weight {ws[ws.length - 1]} kg</text>
    </svg>
  );
}

export default function Medical() {
  const { d, can, update, stu, activeStudents, me, showToast } = useStore();
  const [tab, setTab] = useState('stock');
  const [sid, setSid] = useState('');
  const [ds, setDs] = useState({ med: 'MD-1', qty: 1, note: '' });
  const [gr, setGr] = useState({ h: '', w: '' });
  const [vac, setVac] = useState({ vaccine: '', next: '' });
  const [vs, setVs] = useState({ doctor: '', note: '' });
  const [nm, setNm] = useState({ name: '', unit: 'tablets', qty: 0, min: 10, expiry: addDays(today(), 365) });
  const T = today();
  const ed = can('meds');
  const meds: any[] = (d as any).meds;
  const soon = meds.filter((m) => m.expiry <= addDays(T, 60));
  const low = meds.filter((m) => m.qty <= m.min);
  const s = stu(sid);
  const g = (d as any).growth.filter((x: any) => x.sid === sid).sort((a: any, b: any) => (a.date > b.date ? 1 : -1));
  const last = g[g.length - 1];
  const bmi = last ? Math.round((last.w / Math.pow(last.h / 100, 2)) * 10) / 10 : null;
  const dispense = () => {
    const m = meds.find((x) => x.id === ds.med);
    if (!m || !sid || ds.qty < 1) return showToast('Choose a student, a medicine and a quantity.');
    if (m.expiry < T) return showToast('That batch has expired. Do not give it.');
    if (m.qty < ds.qty) return showToast('Not enough in stock.');
    update((x: any) => { x.meds.find((q: any) => q.id === m.id).qty -= ds.qty; x.medLog.unshift({ id: `ML-${x.medLog.length + 1}`, at: nowStamp(), sid, med: m.name, qty: ds.qty, note: ds.note, by: me.id }); }, { area: 'Medical', what: `Gave ${ds.qty} ${m.name} to ${s?.name}` });
    showToast('Recorded.');
  };
  return (
    <Page title="Medical records" sub="Medicine stock with expiry alerts, growth, immunisation and doctor visits." tabs={[{ v: 'stock', label: 'Medicine stock' }, { v: 'student', label: 'Student records' }]} tab={tab} onTab={setTab}>
      {tab === 'stock' && (
        <>
          <Stats><Stat label="Medicines" value={meds.length} /><Stat label="Expired or expiring in 60 days" value={soon.length} tone={soon.length ? 'bad' : undefined} /><Stat label="Low stock" value={low.length} tone={low.length ? 'warn' : undefined} /></Stats>
          <Panel title="Stock">
            <Tbl head={['Medicine', 'In stock', 'Minimum', 'Expiry', 'Batch', 'Alert']} rows={meds.map((m) => [m.name, `${m.qty} ${m.unit}`, m.min, fmtDate(m.expiry), m.batch, m.expiry < T ? <Chip key="a" tone="bad">Expired</Chip> : m.expiry <= addDays(T, 60) ? <Chip key="a" tone="warn">Expires soon</Chip> : m.qty <= m.min ? <Chip key="a" tone="warn">Reorder</Chip> : <Chip key="a" tone="ok">OK</Chip>])} />
          </Panel>
          {ed && (
            <>
              <Panel title="Give medicine to a student">
                <div className="toolrow">
                  <div style={{ minWidth: 260 }}><StudentPicker students={activeStudents} value={sid} onChange={setSid} id="med-pick" /></div>
                  <select value={ds.med} onChange={(e) => setDs({ ...ds, med: e.target.value })} style={{ height: 40 }} aria-label="Medicine">{meds.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
                  <input className="input" type="number" min={1} value={ds.qty} onChange={(e) => setDs({ ...ds, qty: Number(e.target.value) })} style={{ width: 80 }} aria-label="Quantity" />
                  <input className="input" placeholder="Reason" value={ds.note} onChange={(e) => setDs({ ...ds, note: e.target.value })} style={{ width: 180 }} aria-label="Reason" />
                  <button className="btn btn-pri" onClick={dispense}>Record</button>
                </div>
              </Panel>
              <Panel title="Add a medicine">
                <form className="toolrow" onSubmit={(e) => { e.preventDefault(); if (!nm.name.trim()) return; update((x: any) => x.meds.push({ id: `MD-${x.meds.length + 1}`, ...nm, name: nm.name.trim(), batch: 'NEW' }), { area: 'Medical', what: `Added medicine ${nm.name}` }); setNm({ ...nm, name: '', qty: 0 }); }}>
                  <input className="input" placeholder="Name" value={nm.name} onChange={(e) => setNm({ ...nm, name: e.target.value })} aria-label="Name" />
                  <input className="input" style={{ width: 110 }} value={nm.unit} onChange={(e) => setNm({ ...nm, unit: e.target.value })} aria-label="Unit" />
                  <input className="input" style={{ width: 90 }} type="number" value={nm.qty} onChange={(e) => setNm({ ...nm, qty: Number(e.target.value) })} aria-label="Quantity" />
                  <input className="input" style={{ width: 90 }} type="number" value={nm.min} onChange={(e) => setNm({ ...nm, min: Number(e.target.value) })} aria-label="Minimum" />
                  <input className="input" type="date" value={nm.expiry} onChange={(e) => setNm({ ...nm, expiry: e.target.value })} aria-label="Expiry" />
                  <button className="btn">Add</button>
                </form>
              </Panel>
              <Panel title="Recently given"><Tbl head={['When', 'Student', 'Medicine', 'Qty', 'Reason']} rows={(d as any).medLog.slice(0, 15).map((l: any) => [l.at.replace('T', ' '), stu(l.sid)?.name, l.med, l.qty, l.note])} /></Panel>
            </>
          )}
        </>
      )}
      {tab === 'student' && (
        <>
          <Panel title="Choose a student"><div style={{ maxWidth: 340 }}><StudentPicker students={activeStudents} value={sid} onChange={setSid} id="rec-pick" /></div></Panel>
          {s && (
            <>
              <Panel title={`${s.name} · blood group ${s.blood}`} right={s.phone ? <a className="btn btn-pri" href={`tel:${s.phone.replace(/\s/g, '')}`}>Call {s.relation.toLowerCase()} · {s.guardian}</a> : null}>
                <Stats><Stat label="Latest height" value={last ? `${last.h} cm` : '—'} /><Stat label="Latest weight" value={last ? `${last.w} kg` : '—'} /><Stat label="BMI" value={bmi ?? '—'} /></Stats>
                <Growth pts={g} />
                {ed && <form className="toolrow" style={{ marginTop: 8 }} onSubmit={(e) => { e.preventDefault(); if (!gr.h || !gr.w) return; update((x: any) => x.growth.push({ id: `GR-${Date.now()}`, sid, date: T, h: Number(gr.h), w: Number(gr.w) }), { area: 'Medical', what: `Growth reading · ${s.name}` }); setGr({ h: '', w: '' }); }}>
                  <input className="input" style={{ width: 120 }} type="number" step="0.1" placeholder="Height cm" value={gr.h} onChange={(e) => setGr({ ...gr, h: e.target.value })} aria-label="Height" />
                  <input className="input" style={{ width: 120 }} type="number" step="0.1" placeholder="Weight kg" value={gr.w} onChange={(e) => setGr({ ...gr, w: e.target.value })} aria-label="Weight" />
                  <button className="btn">Add reading</button>
                </form>}
              </Panel>
              <Panel title="Immunisation">
                <Tbl head={['Vaccine', 'Given', 'Next due']} rows={(d as any).immun.filter((x: any) => x.sid === sid).map((x: any) => [x.vaccine, fmtDay(x.date), x.next ? <Chip key={x.id} tone={x.next <= addDays(T, 30) ? 'warn' : 'muted'}>{fmtDay(x.next)}</Chip> : '—'])} />
                {ed && <form className="toolrow" style={{ marginTop: 8 }} onSubmit={(e) => { e.preventDefault(); if (!vac.vaccine.trim()) return; update((x: any) => x.immun.push({ id: `IM-${Date.now()}`, sid, vaccine: vac.vaccine.trim(), date: T, next: vac.next || null }), { area: 'Medical', what: `Vaccine recorded · ${s.name}` }); setVac({ vaccine: '', next: '' }); }}>
                  <input className="input" placeholder="Vaccine" value={vac.vaccine} onChange={(e) => setVac({ ...vac, vaccine: e.target.value })} aria-label="Vaccine" />
                  <input className="input" type="date" value={vac.next} onChange={(e) => setVac({ ...vac, next: e.target.value })} aria-label="Next due" />
                  <button className="btn">Add</button>
                </form>}
              </Panel>
              <Panel title="Doctor visits and health room">
                <Tbl head={['Date', 'Who', 'Note']} rows={[...(d as any).visits.filter((x: any) => x.sid === sid).map((v: any) => [fmtDay(v.date), v.doctor, v.note]), ...d.health.filter((h) => h.sid === sid).map((h) => [fmtDay(h.in.slice(0, 10)), 'Health room', h.note])]} />
                {ed && <form className="toolrow" style={{ marginTop: 8 }} onSubmit={(e) => { e.preventDefault(); if (!vs.doctor.trim()) return; update((x: any) => x.visits.unshift({ id: `DV-${Date.now()}`, sid, date: T, doctor: vs.doctor.trim(), note: vs.note }), { area: 'Medical', what: `Doctor visit · ${s.name}` }); setVs({ doctor: '', note: '' }); }}>
                  <input className="input" placeholder="Doctor or clinic" value={vs.doctor} onChange={(e) => setVs({ ...vs, doctor: e.target.value })} aria-label="Doctor" />
                  <input className="input" style={{ flex: 1, minWidth: 200 }} placeholder="Note" value={vs.note} onChange={(e) => setVs({ ...vs, note: e.target.value })} aria-label="Note" />
                  <button className="btn">Add visit</button>
                </form>}
              </Panel>
            </>
          )}
        </>
      )}
    </Page>
  );
}
