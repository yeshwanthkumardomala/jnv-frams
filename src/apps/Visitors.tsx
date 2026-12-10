'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Chip, StudentPicker, readPhoto } from '@/components/ui';
import { Page, Panel, Stat, Stats, Tbl } from '@/components/kit';
import { fmtStamp, nowStamp, today } from '@/lib/data';

export default function Visitors() {
  const { d, can, update, stu, emp, activeStudents, showToast } = useStore();
  const [tab, setTab] = useState('visitors');
  const [f, setF] = useState({ name: '', phone: '', purpose: 'Meet child', sid: '', vehicle: '', photo: null as string | null });
  const [v, setV] = useState({ plate: '', kind: 'Vendor truck', who: '' });
  const ed = can('visitors');
  const vis: any[] = (d as any).visitors;
  const veh: any[] = (d as any).vehicles;
  const inside = vis.filter((x) => !x.out);
  const today_ = vis.filter((x) => x.in.startsWith(today()));
  const add = (e: any) => {
    e.preventDefault();
    if (!f.name.trim()) return;
    update((x: any) => { const n = 31 + x.visitors.length - 2; x.visitors.unshift({ id: `VS-${x.visitors.length + 1}`, name: f.name.trim(), phone: '', whom: f.sid || null, purpose: f.purpose, in: nowStamp(), out: null, photo: f.photo, pass: `V-${String(n).padStart(3, '0')}`, vehicle: f.vehicle }); }, { area: 'Visitors', what: `Visitor in: ${f.name}` });
    setF({ name: '', phone: '', purpose: 'Meet child', sid: '', vehicle: '', photo: null });
    showToast('Visitor pass issued.');
  };
  return (
    <Page title="Visitors" sub="Gate entry with photo and visitor pass, plus the vehicle log." tabs={[{ v: 'visitors', label: 'Visitors' }, { v: 'vehicles', label: 'Vehicles' }]} tab={tab} onTab={setTab}>
      {tab === 'visitors' && (
        <>
          <Stats><Stat label="Inside now" value={inside.length} tone={inside.length ? 'warn' : undefined} /><Stat label="Today" value={today_.length} /></Stats>
          {ed && (
            <Panel title="New visitor">
              <form className="toolrow" onSubmit={add} style={{ alignItems: 'end' }}>
                <input className="input" placeholder="Visitor name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} aria-label="Visitor name" />
                <select value={f.purpose} onChange={(e) => setF({ ...f, purpose: e.target.value })} style={{ height: 40 }} aria-label="Purpose">{['Meet child', 'Bring items', 'Official visit', 'Delivery', 'Interview', 'Other'].map((p) => <option key={p}>{p}</option>)}</select>
                <div style={{ minWidth: 240 }}><StudentPicker students={activeStudents} value={f.sid} onChange={(id) => setF({ ...f, sid: id })} id="vis-pick" /></div>
                <input className="input" style={{ width: 150 }} placeholder="Vehicle no." value={f.vehicle} onChange={(e) => setF({ ...f, vehicle: e.target.value.toUpperCase() })} aria-label="Vehicle" />
                <label className="btn" style={{ cursor: 'pointer' }}>{f.photo ? 'Photo added' : 'Take photo'}<input type="file" accept="image/*" capture="user" hidden onChange={async (e) => { const fl = e.target.files?.[0]; if (fl) setF({ ...f, photo: await readPhoto(fl, 360) }); }} /></label>
                <button className="btn btn-pri">Let in</button>
              </form>
            </Panel>
          )}
          <Panel title="Log">
            <Tbl head={['Pass', 'Visitor', 'To see', 'Purpose', 'In', 'Out', '']} rows={vis.map((x) => [x.pass, <span key="n" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>{x.photo && <img src={x.photo} alt="" width={32} height={32} style={{ borderRadius: 16, objectFit: 'cover' }} />}{x.name}</span>, x.whom ? (stu(x.whom)?.name || emp(x.whom)?.name) : '—', x.purpose, fmtStamp(x.in), x.out ? fmtStamp(x.out) : <Chip key="c" tone="warn">Inside</Chip>, ed && !x.out ? <button key="o" className="btn" style={{ height: 30 }} onClick={() => update((q: any) => { q.visitors.find((z: any) => z.id === x.id).out = nowStamp(); }, { area: 'Visitors', what: `Visitor out: ${x.name}` })}>Sign out</button> : null])} />
          </Panel>
        </>
      )}
      {tab === 'vehicles' && (
        <>
          {ed && <Panel title="Vehicle in"><form className="toolrow" onSubmit={(e) => { e.preventDefault(); if (!v.plate.trim()) return; update((x: any) => x.vehicles.unshift({ id: `VH-${x.vehicles.length + 1}`, plate: v.plate.trim().toUpperCase(), kind: v.kind, who: v.who, in: nowStamp(), out: null }), { area: 'Visitors', what: `Vehicle in: ${v.plate}` }); setV({ plate: '', kind: v.kind, who: '' }); }}>
            <input className="input" placeholder="Number plate" value={v.plate} onChange={(e) => setV({ ...v, plate: e.target.value })} aria-label="Plate" />
            <select value={v.kind} onChange={(e) => setV({ ...v, kind: e.target.value })} style={{ height: 40 }} aria-label="Kind">{['Vendor truck', 'School bus', 'Staff vehicle', 'Visitor car', 'Ambulance', 'Other'].map((p) => <option key={p}>{p}</option>)}</select>
            <input className="input" placeholder="Driver or company" value={v.who} onChange={(e) => setV({ ...v, who: e.target.value })} aria-label="Who" />
            <button className="btn btn-pri">Log entry</button></form></Panel>}
          <Panel title="Vehicle log"><Tbl head={['Plate', 'Kind', 'Who', 'In', 'Out', '']} rows={veh.map((x) => [x.plate, x.kind, x.who, fmtStamp(x.in), x.out ? fmtStamp(x.out) : <Chip key="c" tone="warn">Inside</Chip>, ed && !x.out ? <button key="o" className="btn" style={{ height: 30 }} onClick={() => update((q: any) => { q.vehicles.find((z: any) => z.id === x.id).out = nowStamp(); }, { area: 'Visitors', what: `Vehicle out: ${x.plate}` })}>Out</button> : null])} /></Panel>
        </>
      )}
    </Page>
  );
}
