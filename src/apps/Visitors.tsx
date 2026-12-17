'use client';
import { useEffect, useState } from 'react';
import Scanner from '@/components/Scanner';
import { qrDataUrl } from '@/lib/io';
import { useStore } from '@/lib/store';
import { Chip, StudentPicker, readPhoto } from '@/components/ui';
import { Page, Panel, Stat, Stats, Tbl } from '@/components/kit';
import { fmtStamp, nowStamp, today } from '@/lib/data';

export default function Visitors() {
  const { d, me, role, can, update, stu, emp, activeStudents, showToast } = useStore();
  const [tab, setTab] = useState('visitors');
  const [f, setF] = useState({ name: '', phone: '', purpose: 'Meet child', sid: '', vehicle: '', photo: null as string | null });
  const [v, setV] = useState({ plate: '', kind: 'Vendor truck', who: '' });
  const ed = can('visitors');
  const vis: any[] = (d as any).visitors;
  const veh: any[] = (d as any).vehicles;
  const inside = vis.filter((x) => x.in && !x.out);
  const today_ = vis.filter((x) => x.in && x.in.startsWith(today()));
  const approver = ['office', 'principal', 'vp', 'admin', 'schooladmin'].includes(role);
  const [ex, setEx] = useState({ name: '', purpose: 'Meet child', sid: '', hours: 'day' });
  const [scan, setScan] = useState(false);
  const [showQr, setShowQr] = useState<string | null>(null);
  const [qr, setQr] = useState('');
  useEffect(() => { if (showQr) qrDataUrl(showQr).then(setQr); else setQr(''); }, [showQr]);
  const nowT = () => new Date().toISOString().slice(0, 16);
  const expected = vis.filter((x) => !x.in && x.code && x.exp && x.exp >= nowS());
  function nowS() { const t = new Date(); const p2 = (n: number) => String(n).padStart(2, '0'); return `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}T${p2(t.getHours())}:${p2(t.getMinutes())}`; }
  const expiry = (k: string) => { const t = new Date(); if (k === 'hour') t.setHours(t.getHours() + 1); else if (k === '3days') t.setDate(t.getDate() + 3); else t.setHours(23, 59, 0, 0); const p2 = (n: number) => String(n).padStart(2, '0'); return `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}T${p2(t.getHours())}:${p2(t.getMinutes())}`; };
  const approve = (e: any) => {
    e.preventDefault();
    if (!ex.name.trim()) return;
    const code = 'VQ-' + Array.from(crypto.getRandomValues(new Uint8Array(6))).map((b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');
    update((x: any) => { x.visitors.unshift({ id: `VS-X${Date.now()}`, pass: code, code, name: ex.name.trim(), phone: '', whom: ex.sid || null, purpose: ex.purpose, in: '', out: null, exp: expiry(ex.hours), by: me?.id, photo: null, vehicle: '' }); }, { area: 'Visitors', what: `Approved a visit for ${ex.name.trim()}` });
    setEx({ name: '', purpose: 'Meet child', sid: '', hours: ex.hours });
    setShowQr(code);
  };
  const letIn = (p: any) => { update((x: any) => { const r = x.visitors.find((v: any) => v.code === p.id); if (r && !r.in) { r.in = nowS(); r.code = null; } }, { area: 'Visitors', what: `Let in an approved visitor (${p.name})` }); showToast(`${p.name} let in.`); };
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
          {approver && (
            <Panel title="Approve a visit">
              <form className="toolrow" onSubmit={approve} style={{ alignItems: 'end' }}>
                <input id="ex-name" className="input" placeholder="Visitor name" value={ex.name} onChange={(e) => setEx({ ...ex, name: e.target.value })} aria-label="Visitor name" />
                <select value={ex.purpose} onChange={(e) => setEx({ ...ex, purpose: e.target.value })} style={{ height: 40 }} aria-label="Purpose">{['Meet child', 'Bring items', 'Official visit', 'Delivery', 'Other'].map((x) => <option key={x}>{x}</option>)}</select>
                <div style={{ minWidth: 240 }}><StudentPicker students={activeStudents} value={ex.sid} onChange={(id) => setEx({ ...ex, sid: id })} id="ex-pick" /></div>
                <select id="ex-valid" value={ex.hours} onChange={(e) => setEx({ ...ex, hours: e.target.value })} style={{ height: 40 }} aria-label="Valid for"><option value="hour">Valid 1 hour</option><option value="day">Valid today</option><option value="3days">Valid 3 days</option></select>
                <button id="ex-go" className="btn btn-pri">Approve and show QR</button>
              </form>
              {showQr && <div id="ex-qr" style={{ display: 'flex', gap: 14, alignItems: 'center', marginTop: 12, flexWrap: 'wrap' }}>{qr ? <img src={qr} alt="Visitor QR code" style={{ width: 150, height: 150 }} /> : <span style={{ width: 150, height: 150 }} />}<div><b>{showQr}</b><div className="muted" style={{ fontSize: 13 }}>Show this QR at the gate. It works once, and only until it expires.</div><button className="btn" onClick={() => setShowQr(null)} style={{ marginTop: 8 }}>Done</button></div></div>}
              {expected.length > 0 && <div style={{ marginTop: 10 }}><b style={{ fontSize: 13 }}>Waiting at the gate list</b>{expected.map((x) => <div key={x.id} className="toolrow" style={{ justifyContent: 'space-between', padding: '4px 0' }}><span>{x.name} · {x.purpose} · until {fmtStamp(x.exp)}</span><span><button className="btn" onClick={() => setShowQr(x.code)}>Show QR</button> <button className="btn" onClick={() => update((y: any) => { y.visitors = y.visitors.filter((v: any) => v.id !== x.id); }, { area: 'Visitors', what: `Cancelled a visit for ${x.name}` })}>Cancel</button></span></div>)}</div>}
            </Panel>
          )}
          {ed && <div className="toolrow" style={{ margin: '8px 0' }}><button id="ex-scan" className="btn btn-pri" onClick={() => setScan(true)}>Scan visitor QR</button></div>}
          {scan && <Scanner title="Visitor QR" people={expected.map((x) => ({ id: x.code, login: x.code, name: x.name }))} onFound={letIn} onClose={() => setScan(false)} />}
          <Panel title="Log">
            <Tbl head={['Pass', 'Visitor', 'To see', 'Purpose', 'In', 'Out', '']} rows={vis.filter((x) => x.in).map((x) => [x.pass, <span key="n" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>{x.photo && <img src={x.photo} alt="" width={32} height={32} style={{ borderRadius: 16, objectFit: 'cover' }} />}{x.name}</span>, x.whom ? (stu(x.whom)?.name || emp(x.whom)?.name) : '—', x.purpose, fmtStamp(x.in), x.out ? fmtStamp(x.out) : <Chip key="c" tone="warn">Inside</Chip>, ed && !x.out ? <button key="o" className="btn" style={{ height: 30 }} onClick={() => update((q: any) => { q.visitors.find((z: any) => z.id === x.id).out = nowStamp(); }, { area: 'Visitors', what: `Visitor out: ${x.name}` })}>Sign out</button> : null])} />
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
