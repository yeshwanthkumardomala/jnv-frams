'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Chip, Confirm, Meter } from '@/components/ui';
import { Page, Panel, Stat, Stats, Tbl } from '@/components/kit';
import { HOUSES, HOUSE_COLOR, fmtDay, fmtStamp, nowStamp, today } from '@/lib/data';

const KINDS = ['Fire', 'Earthquake', 'Lockdown', 'Flood or storm', 'Medical emergency'];
export default function Emergency() {
  const { d, can, update, activeStudents, status, me, showToast } = useStore();
  const em: any = (d as any).emergency;
  const act = em.active;
  const [kind, setKind] = useState(KINDS[0]);
  const [drill, setDrill] = useState(false);
  const [house, setHouse] = useState<string>(HOUSES[0]);
  const [dr, setDr] = useState({ evac: '', notes: '', kind: 'Fire drill' });
  const out = (id: string) => ['Off campus'].includes(status(id).label);
  const here = activeStudents.filter((s) => !out(s.id));
  const safe = act ? Object.keys(act.safe) : [];
  const start = () => update((x: any) => { x.emergency.active = { kind: (drill ? 'Drill: ' : '') + kind, at: nowStamp(), by: me.id, safe: {} }; x.notifs.unshift({ id: 'N' + Date.now(), at: nowStamp(), text: `${drill ? 'Drill' : 'EMERGENCY'}: ${kind}. Count your students.`, read: false }); }, { area: 'Emergency', what: `Started ${drill ? 'drill' : 'emergency'}: ${kind}` });
  const end = () => update((x: any) => { const a = x.emergency.active; const mins = Math.max(1, Math.round((Date.now() - new Date(a.at).getTime()) / 60000)); x.emergency.past.unshift({ ...a, ended: nowStamp(), counted: Object.keys(a.safe).length, total: here.length }); x.emergency.drills.unshift({ id: `DR-${x.emergency.drills.length + 1}`, date: today(), kind: a.kind, evac: `${mins} min`, notes: `${Object.keys(a.safe).length} of ${here.length} counted safe.`, by: me.id }); x.emergency.active = null; }, { area: 'Emergency', what: 'Ended the emergency' });
  const mark = (sid: string, on: boolean) => update((x: any) => { const s = x.emergency.active.safe; if (on) s[sid] = nowStamp(); else delete s[sid]; });
  const markAll = (ids: string[]) => update((x: any) => { ids.forEach((i) => (x.emergency.active.safe[i] = nowStamp())); }, { area: 'Emergency', what: `Counted ${ids.length} students safe` });
  const list = here.filter((s) => s.house === house);
  const missing = here.filter((s) => !safe.includes(s.id));
  return (
    <Page title="Emergency" sub="One-tap muster for fire, earthquake or lockdown. Drills are kept as records.">
      {!act ? (
        <>
          {can('emergency') && (
            <Panel title="Start">
              <div className="toolrow">
                <select value={kind} onChange={(e) => setKind(e.target.value)} style={{ height: 40 }} aria-label="Kind">{KINDS.map((k) => <option key={k}>{k}</option>)}</select>
                <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input type="checkbox" checked={drill} onChange={(e) => setDrill(e.target.checked)} /> This is a drill</label>
                <Confirm label={drill ? 'Start drill' : 'Start emergency'} className="btn btn-pri" confirmLabel="Tap again. Everyone will see the alert" onConfirm={start} />
              </div>
            </Panel>
          )}
          <Panel title="Drill and emergency records">
            <Tbl head={['Date', 'Kind', 'Time to clear', 'Notes']} rows={em.drills.map((x: any) => [fmtDay(x.date), x.kind, x.evac, x.notes])} />
            {can('emergency') && (
              <form className="toolrow" style={{ marginTop: 12 }} onSubmit={(e) => { e.preventDefault(); if (!dr.evac) return; update((x: any) => x.emergency.drills.unshift({ id: `DR-${x.emergency.drills.length + 1}`, date: today(), kind: dr.kind, evac: dr.evac, notes: dr.notes, by: me.id }), { area: 'Emergency', what: `Recorded ${dr.kind}` }); setDr({ ...dr, evac: '', notes: '' }); }}>
                <select value={dr.kind} onChange={(e) => setDr({ ...dr, kind: e.target.value })} style={{ height: 40 }} aria-label="Drill type">{['Fire drill', 'Earthquake drill', 'Evacuation drill'].map((k) => <option key={k}>{k}</option>)}</select>
                <input className="input" placeholder="Time to clear (e.g. 4 min 30 s)" value={dr.evac} onChange={(e) => setDr({ ...dr, evac: e.target.value })} style={{ width: 220 }} aria-label="Time" />
                <input className="input" placeholder="Notes" value={dr.notes} onChange={(e) => setDr({ ...dr, notes: e.target.value })} style={{ flex: 1, minWidth: 200 }} aria-label="Notes" />
                <button className="btn">Add a past drill</button>
              </form>
            )}
          </Panel>
        </>
      ) : (
        <>
          <Stats>
            <Stat label={act.kind} value={`${safe.length} of ${here.length} safe`} tone={missing.length ? 'bad' : undefined} />
            <Stat label="Not yet counted" value={missing.length} tone={missing.length ? 'bad' : undefined} />
            <Stat label="Off campus (excluded)" value={activeStudents.length - here.length} />
          </Stats>
          <Meter value={here.length ? (safe.length / here.length) * 100 : 0} tone={missing.length ? 'warn' : 'brand'} />
          <div className="toolrow">{HOUSES.map((h) => { const hs = here.filter((s) => s.house === h); const n = hs.filter((s) => safe.includes(s.id)).length; return <button key={h} className={`btn ${h === house ? 'btn-pri' : ''}`} onClick={() => setHouse(h)}>{h} · {n}/{hs.length}</button>; })}</div>
          {can('muster') && <div className="toolrow"><button className="btn" onClick={() => markAll(list.map((s) => s.id))}>Mark all of {house} safe</button>{can('emergency') && <Confirm label="End emergency" confirmLabel="Tap again to end" onConfirm={end} className="btn btn-danger" />}</div>}
          <Panel title={`${house} house`}>
            <Tbl head={['Student', 'Class', 'Status', '']} rows={list.map((s) => [s.name, s.cls, safe.includes(s.id) ? <Chip tone="ok">Safe {act.safe[s.id].slice(11)}</Chip> : <Chip tone="bad">Not counted</Chip>, can('muster') ? <button key={s.id} className="btn" style={{ height: 30 }} onClick={() => mark(s.id, !safe.includes(s.id))}>{safe.includes(s.id) ? 'Undo' : 'Safe'}</button> : null])} />
          </Panel>
        </>
      )}
    </Page>
  );
}
