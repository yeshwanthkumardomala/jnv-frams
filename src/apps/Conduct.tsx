'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Chip, StudentPicker } from '@/components/ui';
import { Page, Panel, Stat, Stats, Tbl } from '@/components/kit';
import { addDays, fmtDate, today } from '@/lib/data';
import { inScope, isManager, scopeStudents } from '@/lib/scope';
import { downloadXlsx } from '@/lib/io';

const CATS: Record<string, string[]> = {
  Incident: ['Late or absent', 'Fight or bullying', 'Disrespect', 'Damage to property', 'Out of bounds', 'Phone or banned item', 'Other'],
  'Good conduct': ['Helped someone', 'Honesty', 'Leadership', 'Courage', 'Neat and punctual', 'Other'],
};
/** Private record of incidents and good conduct. Teachers see their own class, wardens their own house, principal and VP everyone. Never shown to parents or pupils. */
export default function Conduct() {
  const { d, me, role, can, update, activeStudents, stu, emp, showToast } = useStore();
  const all: any[] = (d as any).conduct || [];
  const mine = scopeStudents(d, me, role, activeStudents);
  const rows = all.filter((r) => isManager(role) || r.by === me?.id || inScope(d, me, role, r));
  const [f, setF] = useState({ sid: '', kind: 'Incident', cat: CATS.Incident[0], sev: 'Low', note: '' });
  const [flt, setFlt] = useState('Open');
  const closer = isManager(role) || role === 'warden';
  const recent = (sid: string) => all.filter((r) => r.pupil === sid && r.kind === 'Incident' && r.date >= addDays(today(), -30)).length;
  const add = (e: any) => {
    e.preventDefault();
    const s = stu(f.sid);
    if (!s || !mine.some((m) => m.id === s.id)) return showToast('Choose a pupil from your own class or house.');
    if (!f.note.trim()) return showToast('Write what happened.');
    update((x: any) => { (x.conduct ||= []).unshift({ id: `CD-${Date.now()}`, pupil: s.id, cls: s.cls, house: s.house, kind: f.kind, cat: f.cat, sev: f.kind === 'Incident' ? f.sev : '', note: f.note.trim(), date: today(), by: me?.id, status: f.kind === 'Incident' ? 'Open' : 'Closed', follow: '' }); }, { area: 'Conduct', what: `${f.kind} noted for ${s.name}` });
    setF({ ...f, sid: '', note: '' }); showToast('Saved.');
  };
  const setStatus = (id: string, status: string) => {
    const t = '';
    update((x: any) => { const r = (x.conduct || []).find((c: any) => c.id === id); if (r) { r.status = status; if (t) r.follow = t; r.followBy = me?.id; r.followAt = today(); } }, { area: 'Conduct', what: `Marked ${status.toLowerCase()}` });
  };
  const shown = rows.filter((r) => flt === 'All' || (flt === 'Open' ? r.status === 'Open' : flt === 'Good conduct' ? r.kind === 'Good conduct' : r.status === flt));
  const open = rows.filter((r) => r.status === 'Open').length;
  const repeat = new Set(rows.filter((r) => r.kind === 'Incident' && recent(r.pupil) >= 3).map((r) => r.pupil)).size;
  return (
    <Page title="Conduct" sub="A private record of incidents and good conduct. Parents and pupils do not see it."
      right={<button id="cd-export" className="btn" onClick={() => downloadXlsx('conduct.xlsx', [{ name: 'Conduct', rows: [['Date', 'Pupil', 'Class', 'House', 'Kind', 'What', 'Severity', 'Status', 'Note', 'Follow-up', 'Recorded by'], ...rows.map((r) => [r.date, stu(r.pupil)?.name || r.pupil, r.cls, r.house, r.kind, r.cat, r.sev, r.status, r.note, r.follow || '', emp(r.by)?.name || ''])] }])}>Download Excel</button>}>
      <Stats><Stat label="Open incidents" value={open} tone={open ? 'warn' : undefined} /><Stat label="Good conduct" value={rows.filter((r) => r.kind === 'Good conduct').length} /><Stat label="Pupils with 3+ incidents in 30 days" value={repeat} tone={repeat ? 'bad' : undefined} /></Stats>
      {can('conduct') && (
        <Panel title="Add a note">
          <form id="cd-form" className="toolrow" onSubmit={add} style={{ alignItems: 'end' }}>
            <div style={{ minWidth: 240 }}><StudentPicker students={mine} value={f.sid} onChange={(id) => setF({ ...f, sid: id })} id="cd-pick" /></div>
            <select id="cd-kind" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value, cat: CATS[e.target.value][0] })} style={{ height: 40 }} aria-label="Kind"><option>Incident</option><option>Good conduct</option></select>
            <select value={f.cat} onChange={(e) => setF({ ...f, cat: e.target.value })} style={{ height: 40 }} aria-label="What">{CATS[f.kind].map((c) => <option key={c}>{c}</option>)}</select>
            {f.kind === 'Incident' && <select value={f.sev} onChange={(e) => setF({ ...f, sev: e.target.value })} style={{ height: 40 }} aria-label="How serious"><option>Low</option><option>Medium</option><option>High</option></select>}
            <input id="cd-note" className="input" style={{ minWidth: 220, flex: 1 }} placeholder="What happened" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} aria-label="What happened" />
            <button id="cd-go" className="btn btn-pri">Save</button>
          </form>
        </Panel>
      )}
      <div className="toolrow">{['Open', 'Closed', 'Good conduct', 'All'].map((x) => <button key={x} className={`btn${flt === x ? ' btn-pri' : ''}`} onClick={() => setFlt(x)}>{x}</button>)}</div>
      <Panel title="Records">
        <Tbl head={['Date', 'Pupil', 'Kind', 'What', 'Note', 'Status', 'By', '']} rows={shown.slice(0, 100).map((r) => [fmtDate(r.date), <span key="p">{stu(r.pupil)?.name || r.pupil}<small className="muted"> · {r.cls}</small></span>, <Chip key="k" tone={r.kind === 'Good conduct' ? 'ok' : r.sev === 'High' ? 'bad' : 'warn'}>{r.kind === 'Good conduct' ? 'Good' : r.sev || 'Incident'}</Chip>, r.cat, r.note + (r.follow ? ` → ${r.follow}` : ''), r.status, emp(r.by)?.name || '', closer && r.kind === 'Incident' ? (r.status === 'Open' ? <button key="c" className="btn" onClick={() => setStatus(r.id, 'Closed')}>Close</button> : <button key="o" className="btn" onClick={() => setStatus(r.id, 'Open')}>Reopen</button>) : ''])} empty="Nothing here yet." />
      </Panel>
    </Page>
  );
}
