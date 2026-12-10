'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Chip, Confirm, StudentPicker } from '@/components/ui';
import { Page, Panel, Stat, Stats, Tbl } from '@/components/kit';
import { HOUSES, fmtDay, fmtStamp, nowStamp, today } from '@/lib/data';

export default function Welfare() {
  const { d, can, update, stu, activeStudents, showToast, me } = useStore();
  const tabs = [{ v: 'money', label: 'Pocket money' }, { v: 'box', label: 'Complaint box' }, ...(can('safeguard') ? [{ v: 'safe', label: 'Safeguarding log' }] : [])];
  const [tab, setTab] = useState('money');
  const [pm, setPm] = useState({ sid: '', type: 'Deposit', amt: 100, note: '' });
  const [cm, setCm] = useState({ cat: 'Food', house: HOUSES[0] as string, text: '' });
  const [sg, setSg] = useState({ sid: '', type: 'Welfare concern', detail: '' });
  const tx: any[] = (d as any).pocketTx;
  const bal = (sid: string) => tx.filter((x) => x.sid === sid).reduce((t, x) => t + (x.type === 'Deposit' ? x.amt : -x.amt), 0);
  const cur = pm.sid ? bal(pm.sid) : 0;
  const canMoney = can('dining') || can('editPeople') || can('checkin');
  const addTx = () => {
    if (!pm.sid || pm.amt <= 0) return;
    if (pm.type === 'Spend' && pm.amt > cur) return showToast('Not enough balance. Current balance is ₹' + cur + '.');
    update((x: any) => x.pocketTx.push({ id: `PM-${String(x.pocketTx.length + 1).padStart(3, '0')}`, sid: pm.sid, date: today(), type: pm.type, amt: pm.amt, note: pm.note || (pm.type === 'Deposit' ? 'Deposit' : 'Spend'), by: me.id }), { area: 'Pocket money', what: `${pm.type} ₹${pm.amt} · ${stu(pm.sid)?.name}` });
    setPm({ ...pm, amt: 100, note: '' });
  };
  const box: any[] = (d as any).complaints;
  const sg_: any[] = (d as any).safeguard;
  return (
    <Page title="Welfare" sub="Pocket money, the complaint box and confidential safeguarding." tabs={tabs} tab={tab} onTab={setTab}>
      {tab === 'money' && (
        <>
          {canMoney && (
            <Panel title="Deposit or spend">
              <div className="toolrow">
                <div style={{ minWidth: 260 }}><StudentPicker students={activeStudents} value={pm.sid} onChange={(id) => setPm({ ...pm, sid: id })} id="pm-pick" /></div>
                <select value={pm.type} onChange={(e) => setPm({ ...pm, type: e.target.value })} style={{ height: 40 }} aria-label="Type"><option>Deposit</option><option>Spend</option></select>
                <input className="input" type="number" min={1} value={pm.amt} onChange={(e) => setPm({ ...pm, amt: Number(e.target.value) })} style={{ width: 100 }} aria-label="Amount" />
                <input className="input" placeholder="Note" value={pm.note} onChange={(e) => setPm({ ...pm, note: e.target.value })} style={{ width: 180 }} aria-label="Note" />
                <button className="btn btn-pri" onClick={addTx} disabled={!pm.sid}>Save</button>
                {pm.sid && <Chip tone="info">Balance ₹{cur}</Chip>}
              </div>
            </Panel>
          )}
          <Panel title="Recent entries">
            <Tbl head={['Date', 'Student', 'Type', 'Amount', 'Note']} rows={tx.slice().reverse().slice(0, 40).map((x) => [fmtDay(x.date), stu(x.sid)?.name, x.type, (x.type === 'Spend' ? '−' : '+') + '₹' + x.amt, x.note])} />
          </Panel>
        </>
      )}
      {tab === 'box' && (
        <>
          <Panel title="Drop a complaint (no name is saved)">
            <form className="toolrow" onSubmit={(e) => { e.preventDefault(); if (!cm.text.trim()) return; update((x: any) => x.complaints.unshift({ id: `CB-${x.complaints.length + 1}`, at: nowStamp(), cat: cm.cat, house: cm.house, text: cm.text.trim(), status: 'New', note: '' })); setCm({ ...cm, text: '' }); showToast('Dropped in the box. Thank you.'); }}>
              <select value={cm.cat} onChange={(e) => setCm({ ...cm, cat: e.target.value })} style={{ height: 40 }} aria-label="Topic">{['Food', 'Facilities', 'Bullying', 'Health', 'Studies', 'Other'].map((c) => <option key={c}>{c}</option>)}</select>
              <select value={cm.house} onChange={(e) => setCm({ ...cm, house: e.target.value })} style={{ height: 40 }} aria-label="House">{HOUSES.map((h) => <option key={h}>{h}</option>)}</select>
              <input className="input" style={{ flex: 1, minWidth: 240 }} placeholder="What happened?" value={cm.text} onChange={(e) => setCm({ ...cm, text: e.target.value })} aria-label="Complaint" />
              <button className="btn btn-pri">Drop in box</button>
            </form>
            <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>This form does not record who dropped it. Students can use a shared tablet. Parents write from their own page.</p>
          </Panel>
          {can('complaints') ? (
            <Panel title="In the box">
              <Stats><Stat label="New" value={box.filter((c) => c.status === 'New').length} tone={box.some((c) => c.status === 'New') ? 'warn' : undefined} /><Stat label="Being looked into" value={box.filter((c) => c.status === 'Looking into').length} /><Stat label="Closed" value={box.filter((c) => c.status === 'Closed').length} /></Stats>
              <Tbl head={['When', 'Topic', 'House', 'Complaint', 'Status', 'Note']} rows={box.map((c) => [fmtStamp(c.at), c.cat + (c.fromParent ? ' (parent)' : ''), c.house, c.text,
                <select key={c.id} value={c.status} onChange={(e) => update((x: any) => { x.complaints.find((q: any) => q.id === c.id).status = e.target.value; }, { area: 'Complaints', what: `${c.id} → ${e.target.value}` })} style={{ height: 30 }} aria-label="Status">{['New', 'Looking into', 'Closed'].map((o) => <option key={o}>{o}</option>)}</select>,
                <input key={c.id + 'n'} className="input" style={{ height: 30, minWidth: 160 }} defaultValue={c.note} onBlur={(e) => update((x: any) => { x.complaints.find((q: any) => q.id === c.id).note = e.target.value; })} aria-label="Note" />])} />
            </Panel>
          ) : <p className="muted">Only the principal and house masters can read what is in the box.</p>}
        </>
      )}
      {tab === 'safe' && can('safeguard') && (
        <>
          <Panel title="Confidential. Visible to the principal and administrator only.">
            <div className="toolrow">
              <div style={{ minWidth: 260 }}><StudentPicker students={activeStudents} value={sg.sid} onChange={(id) => setSg({ ...sg, sid: id })} id="sg-pick" /></div>
              <select value={sg.type} onChange={(e) => setSg({ ...sg, type: e.target.value })} style={{ height: 40 }} aria-label="Type">{['Welfare concern', 'Bullying', 'Health', 'Family', 'Other'].map((o) => <option key={o}>{o}</option>)}</select>
              <input className="input" style={{ flex: 1, minWidth: 240 }} placeholder="What was reported or observed, and the next step" value={sg.detail} onChange={(e) => setSg({ ...sg, detail: e.target.value })} aria-label="Details" />
              <button className="btn btn-pri" disabled={!sg.sid || !sg.detail.trim()} onClick={() => { update((x: any) => x.safeguard.unshift({ id: `SG-${x.safeguard.length + 1}`, at: nowStamp(), sid: sg.sid, type: sg.type, detail: sg.detail.trim(), by: me.id, status: 'Open' }), { area: 'Safeguarding', what: 'Added a safeguarding entry' }); setSg({ sid: '', type: sg.type, detail: '' }); }}>Add entry</button>
            </div>
          </Panel>
          <Panel title="Entries">
            <Tbl head={['When', 'Student', 'Type', 'Details', 'Status']} rows={sg_.map((x) => [fmtStamp(x.at), stu(x.sid)?.name, x.type, x.detail,
              <select key={x.id} value={x.status} onChange={(e) => update((q: any) => { q.safeguard.find((z: any) => z.id === x.id).status = e.target.value; }, { area: 'Safeguarding', what: `${x.id} → ${e.target.value}` })} style={{ height: 30 }} aria-label="Status">{['Open', 'Monitoring', 'Closed'].map((o) => <option key={o}>{o}</option>)}</select>])} />
            <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>Opening an entry is recorded in the audit trail. These entries are sample text only.</p>
          </Panel>
        </>
      )}
    </Page>
  );
}
