'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Chip, StudentPicker } from '@/components/ui';
import { Page, Panel, Stat, Stats, Tbl } from '@/components/kit';
import { HOUSES, HOUSE_COLOR, fmtDate, nowStamp, today } from '@/lib/data';

const CAP = 14;
export default function Beds() {
  const { d, can, update, stu, activeStudents, showToast } = useStore();
  const [tab, setTab] = useState('map');
  const [house, setHouse] = useState<string>(HOUSES[0]);
  const [mv, setMv] = useState({ sid: '', room: '' });
  const [bl, setBl] = useState({ sid: '', item: '', qty: 1 });
  const editable = can('checkin') || can('editPeople');
  const res = activeStudents.filter((s) => s.house === house);
  const rooms: Record<string, any[]> = {};
  res.forEach((s) => (rooms[s.room] ||= []).push(s));
  const names = Object.keys(rooms).sort();
  const all = Array.from(new Set(d.students.filter((s) => s.house === house).map((s) => s.room))).sort();
  const free = all.reduce((t, r) => t + Math.max(0, CAP - (rooms[r]?.length || 0)), 0);
  const gender = (r: string) => (r[0] === 'G' ? 'girls' : 'boys');
  const move = () => {
    const s = stu(mv.sid);
    if (!s || !mv.room) return;
    if (gender(mv.room) !== (s.gender === 'F' ? 'girls' : 'boys')) return showToast('That room is for ' + gender(mv.room) + '.');
    if ((rooms[mv.room]?.length || 0) >= CAP) return showToast('That room is full.');
    update((x) => { const t = x.students.find((q) => q.id === s.id); t.room = mv.room; }, { area: 'Hostel', what: `Moved ${s.name} to room ${mv.room}` });
    showToast(`${s.name} is now in ${mv.room}.`);
    setMv({ sid: '', room: '' });
  };
  const belongings: any[] = (d as any).belongings;
  return (
    <Page title="Rooms and beds" sub="Who sleeps where, free beds, laundry and stored belongings." tabs={[{ v: 'map', label: 'Bed map' }, { v: 'things', label: 'Laundry and belongings' }]} tab={tab} onTab={setTab}>
      {tab === 'map' && (
        <>
          <div className="toolrow">{HOUSES.map((h) => <button key={h} className={`btn ${h === house ? 'btn-pri' : ''}`} onClick={() => setHouse(h)} style={h === house ? { background: HOUSE_COLOR[h], borderColor: HOUSE_COLOR[h] } : {}}>{h}</button>)}</div>
          <Stats><Stat label="Students" value={res.length} /><Stat label="Rooms" value={all.length} /><Stat label={`Free beds (${CAP} per room)`} value={free} /></Stats>
          {editable && (
            <Panel title="Move a student">
              <div className="toolrow">
                <div style={{ minWidth: 260 }}><StudentPicker students={res} value={mv.sid} onChange={(id) => setMv({ ...mv, sid: id })} id="bed-pick" /></div>
                <select value={mv.room} onChange={(e) => setMv({ ...mv, room: e.target.value })} style={{ height: 40 }} aria-label="New room"><option value="">New room…</option>{all.map((r) => <option key={r} value={r}>{r} ({rooms[r]?.length || 0}/{CAP})</option>)}</select>
                <button className="btn btn-pri" onClick={move} disabled={!mv.sid || !mv.room}>Move</button>
              </div>
            </Panel>
          )}
          {all.map((r) => {
            const occ = rooms[r] || [];
            return (
              <Panel key={r} title={`Room ${r}`} right={<Chip tone={occ.length >= CAP ? 'bad' : occ.length > CAP - 3 ? 'warn' : 'ok'}>{occ.length}/{CAP}</Chip>}>
                <div className="toolrow" style={{ gap: 6 }}>
                  {Array.from({ length: CAP }).map((_, i) => occ[i] ? <span key={i} className="bed" title={occ[i].name}><small className="muted">Bed {i + 1}</small><b>{occ[i].name}</b><small>{occ[i].cls}</small></span> : <span key={i} className="bed empty">Bed {i + 1} · free</span>)}
                </div>
              </Panel>
            );
          })}
        </>
      )}
      {tab === 'things' && (
        <>
          {can('health') || editable ? (
            <Panel title="Record an item">
              <div className="toolrow">
                <div style={{ minWidth: 260 }}><StudentPicker students={activeStudents} value={bl.sid} onChange={(id) => setBl({ ...bl, sid: id })} id="bl-pick" /></div>
                <input className="input" placeholder="Item (e.g. Bedsheets)" value={bl.item} onChange={(e) => setBl({ ...bl, item: e.target.value })} style={{ width: 200 }} aria-label="Item" />
                <input className="input" type="number" min={1} value={bl.qty} onChange={(e) => setBl({ ...bl, qty: Number(e.target.value) })} style={{ width: 80 }} aria-label="Quantity" />
                <button className="btn btn-pri" disabled={!bl.sid || !bl.item.trim()} onClick={() => { update((x: any) => x.belongings.unshift({ id: `BL-${x.belongings.length + 1}`, sid: bl.sid, item: bl.item.trim(), qty: bl.qty, status: 'Laundry', date: today() }), { area: 'Hostel', what: `Recorded ${bl.item} for ${stu(bl.sid)?.name}` }); setBl({ sid: '', item: '', qty: 1 }); }}>Send to laundry</button>
              </div>
            </Panel>
          ) : null}
          <Panel title="Laundry and belongings">
            <Tbl head={['Student', 'Item', 'Qty', 'Since', 'Status', '']} rows={belongings.map((b) => [stu(b.sid)?.name, b.item, b.qty, fmtDate(b.date), <Chip key={b.id} tone={b.status === 'Laundry' ? 'warn' : b.status === 'Stored' ? 'info' : 'ok'}>{b.status}</Chip>,
              editable || can('health') ? <select key={b.id} value={b.status} onChange={(e) => update((x: any) => { x.belongings.find((q: any) => q.id === b.id).status = e.target.value; }, { area: 'Hostel', what: `${b.item}: ${e.target.value}` })} aria-label="Status" style={{ height: 30 }}>{['With student', 'Laundry', 'Stored'].map((o) => <option key={o}>{o}</option>)}</select> : null])} />
          </Panel>
        </>
      )}
    </Page>
  );
}
