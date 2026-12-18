'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Chip, StudentPicker } from '@/components/ui';
import { Page, Panel, Stat, Stats, Tbl } from '@/components/kit';
import { HOUSES, HOUSE_COLOR, fmtDate, today } from '@/lib/data';
import { inScope, isManager, scopeStudents } from '@/lib/scope';

const REASONS = ['Sports', 'Academics', 'Discipline and tidiness', 'Cultural event', 'Helping others', 'Cleanliness (hostel)', 'Other'];

/** Points for houses. Teachers award to pupils of their own class, wardens to their own house, principal and VP to anyone. */
export default function HousePoints() {
  const { d, me, role, can, update, activeStudents, stu, emp, showToast } = useStore();
  const pts: any[] = (d as any).housePoints || [];
  const mine = scopeStudents(d, me, role, activeStudents);
  const ed = can('housePts');
  const [f, setF] = useState({ sid: '', house: '', n: '5', reason: REASONS[0], note: '' });
  const total = (h: string) => pts.filter((p) => p.house === h).reduce((a, p) => a + p.pts, 0);
  const board = HOUSES.map((h) => ({ h, t: total(h) })).sort((a, b) => b.t - a.t);
  const top = Math.max(1, ...board.map((b) => Math.abs(b.t)));
  const month = today().slice(0, 7);
  const monthly = (h: string) => pts.filter((p) => p.house === h && p.date.startsWith(month)).reduce((a, p) => a + p.pts, 0);
  const visible = pts.filter((p) => isManager(role) || p.by === me?.id || inScope(d, me, role, p));
  const wardenHouse = role === 'warden' ? me?.house : '';
  const add = (e: any) => {
    e.preventDefault();
    const s = f.sid ? stu(f.sid) : null;
    const house = s ? s.house : wardenHouse || f.house;
    const n = parseInt(f.n, 10);
    if (!house || !n) return showToast(role === 'teacher' ? 'Choose a pupil from your class, and the points.' : 'Choose a pupil or a house, and the points.');
    if (!s && role === 'teacher') return showToast('Choose a pupil from your class.');
    if (s && !mine.some((m) => m.id === s.id)) return showToast('You can award points to your own pupils only.');
    update((x: any) => { (x.housePoints ||= []).unshift({ id: `HP-${Date.now()}`, house, cls: s?.cls || '', pupil: s?.id || '', pts: n, reason: f.reason, note: f.note.trim(), date: today(), by: me?.id }); }, { area: 'House points', what: `${n > 0 ? 'Awarded' : 'Removed'} ${Math.abs(n)} points ${n > 0 ? 'to' : 'from'} ${house}` });
    setF({ ...f, sid: '', note: '' });
    showToast('Points recorded.');
  };
  return (
    <Page title="House points" sub="Points for sport, studies, discipline and helping others. Shown to the whole house on the board.">
      <Stats>{board.map((b, i) => <Stat key={b.h} label={`${i + 1}. ${b.h}`} value={b.t} />)}</Stats>
      <Panel title="Standing">
        <div id="hp-board" style={{ display: 'grid', gap: 10 }}>
          {board.map((b) => (
            <div key={b.h} style={{ display: 'grid', gridTemplateColumns: '96px 1fr 64px', gap: 10, alignItems: 'center' }}>
              <b>{b.h}</b>
              <div style={{ background: 'var(--line, #0001)', borderRadius: 8, height: 16, overflow: 'hidden' }}><div style={{ width: `${Math.max(2, (Math.max(0, b.t) / top) * 100)}%`, height: '100%', background: HOUSE_COLOR[b.h] }} /></div>
              <span className="muted" style={{ textAlign: 'right' }}>{b.t} <small>({monthly(b.h)} this month)</small></span>
            </div>
          ))}
        </div>
      </Panel>
      {ed && (
        <Panel title="Give or take away points">
          <form id="hp-form" className="toolrow" onSubmit={add} style={{ alignItems: 'end' }}>
            <div style={{ minWidth: 240 }}><StudentPicker students={mine} value={f.sid} onChange={(id) => setF({ ...f, sid: id })} id="hp-pick" /></div>
            {!f.sid && isManager(role) && <select id="hp-house" value={f.house} onChange={(e) => setF({ ...f, house: e.target.value })} style={{ height: 40 }} aria-label="House"><option value="">Whole house…</option>{HOUSES.map((h) => <option key={h}>{h}</option>)}</select>}
            <input id="hp-n" className="input" style={{ width: 90 }} type="number" value={f.n} onChange={(e) => setF({ ...f, n: e.target.value })} aria-label="Points (use minus to remove)" />
            <select value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} style={{ height: 40 }} aria-label="Reason">{REASONS.map((r) => <option key={r}>{r}</option>)}</select>
            <input className="input" placeholder="Note (optional)" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} aria-label="Note" />
            <button id="hp-go" className="btn btn-pri">Record</button>
          </form>
          <p className="muted" style={{ margin: '8px 0 0', fontSize: 13 }}>{role === 'teacher' ? 'You can award points to pupils of your own class.' : role === 'warden' ? `You can award points to pupils of ${me?.house || 'your'} house.` : 'Pick a pupil, or a whole house.'}</p>
        </Panel>
      )}
      <Panel title="Recent">
        <Tbl head={['Date', 'House', 'Pupil', 'Points', 'Reason', 'By']} rows={visible.slice(0, 60).map((p) => [fmtDate(p.date), p.house, p.pupil ? stu(p.pupil)?.name || p.pupil : 'Whole house', <Chip key="c" tone={p.pts >= 0 ? 'ok' : 'bad'}>{p.pts > 0 ? '+' : ''}{p.pts}</Chip>, p.reason + (p.note ? ` · ${p.note}` : ''), emp(p.by)?.name || ''])} empty="No points given yet." />
      </Panel>
    </Page>
  );
}
