'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Chip, Ribbon } from '@/components/ui';
import { HOUSE_COLOR, fmtDate, today } from '@/lib/data';
import { MEALS } from '@/lib/extras';

export default function Dining() {
  const { d, update, can, stu, activeStudents, showToast } = useStore();
  const T = today();
  const out = d.passes.filter((p) => p.status === 'Out').length;
  const sick = d.health.filter((h) => !h.out).length;
  const expected = activeStudents.length - out - sick;
  const todayCounts = d.meals[T] || {};
  const [entry, setEntry] = useState<Record<string, string>>({});
  const days = Object.keys(d.meals).sort().slice(-7);
  const save = (m: string) => {
    const v = Number(entry[m]);
    if (!v || v < 0 || v > activeStudents.length) return showToast('Enter a count between 1 and ' + activeStudents.length);
    update((x) => { (x.meals[T] ||= {})[m] = v; }, { area: 'Dining', what: `Recorded ${m} count · ${v}` });
    setEntry({ ...entry, [m]: '' });
    showToast('Count saved');
  };
  return (
    <div className="page">
      <Ribbon actions={[{ label: 'Card tap at the counter arrives with RFID', icon: 'card', onClick: () => {}, disabled: true }]} />
      <div className="dash" style={{ maxWidth: 1200 }}>
        <div className="dash-h">
          <div>
            <h1>Dining hall today</h1>
            <p>Expected per meal: {expected} ({activeStudents.length} residents, {out} off campus, {sick} in the health room on a soft diet)</p>
          </div>
        </div>
        <div className="cards" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))' }}>
          {MEALS.map((m) => {
            const v = todayCounts[m.id];
            const gap = v != null ? v - expected : null;
            return (
              <section key={m.id} className="rcard">
                <div className="rcard-h"><div style={{ flex: 1 }}><h3>{m.label}</h3><span className="muted" style={{ fontSize: 13 }}>{m.time}</span></div>{v != null ? <Chip tone={Math.abs(gap) <= 3 ? 'ok' : 'warn'}>{gap > 0 ? '+' : ''}{gap} vs expected</Chip> : <Chip tone="muted">Not recorded</Chip>}</div>
                <b style={{ font: '600 34px/1 var(--display)', fontVariantNumeric: 'tabular-nums' }}>{v ?? '—'}</b>
                {can('dining') && (
                  <form className="toolrow" onSubmit={(e) => { e.preventDefault(); save(m.id); }}>
                    <input className="input" type="number" inputMode="numeric" placeholder="Count" value={entry[m.id] || ''} onChange={(e) => setEntry({ ...entry, [m.id]: e.target.value })} style={{ width: 110 }} aria-label={`${m.label} count`} />
                    <button className="btn">{v != null ? 'Update' : 'Save'}</button>
                  </form>
                )}
              </section>
            );
          })}
        </div>
        <div className="rep-grid">
          <section className="panel">
            <div className="panel-h"><h2>Lunch count, last 7 days</h2><span className="muted" style={{ fontSize: 13 }}>Line marks expected strength</span></div>
            <div className="vbars" style={{ position: 'relative' }}>
              {days.map((dd) => {
                const v = d.meals[dd]?.lunch;
                return (
                  <div key={dd} className="vbar">
                    <b>{v ?? '—'}</b>
                    <i style={{ height: `${v ? ((v - 200) / (activeStudents.length - 200)) * 100 : 3}%` }} />
                    <span>{fmtDate(dd)}</span>
                  </div>
                );
              })}
            </div>
            <p className="muted" style={{ fontSize: 13, marginTop: 6 }}>Bars start at 200 so small gaps show.</p>
          </section>
          <section className="panel">
            <div className="panel-h"><h2>Special diets</h2><span className="muted" style={{ fontSize: 13 }}>{Object.keys(d.diets).length} students</span></div>
            <ul className="todo">
              {Object.entries(d.diets).map(([sid, diet]) => {
                const s = stu(sid);
                return (
                  <li key={sid}>
                    <span className="ti" style={{ background: HOUSE_COLOR[s?.house], color: '#fff', fontWeight: 700, fontSize: 12 }}>{s?.cls}</span>
                    <span className="tt"><b>{s?.name}</b><small>{diet}</small></span>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
