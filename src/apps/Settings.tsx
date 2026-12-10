'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Confirm, Field } from '@/components/ui';
import { HOUSES, HOUSE_COLOR, PERMS, ROLES, SESSIONS } from '@/lib/data';

export default function Settings() {
  const { d, update, can, reset, showToast } = useStore();
  const [f, setF] = useState({ name: d.school.name, year: d.school.year, city: d.school.city });
  const editable = can('settings');
  return (
    <div className="dash" style={{ maxWidth: 1100 }}>
      <div className="dash-h">
        <div>
          <h1>Settings</h1>
          <p>School profile, houses, check-in sessions and who can do what.</p>
        </div>
      </div>

      <section className="panel">
        <div className="panel-h"><h2>School profile</h2></div>
        <form className="form" onSubmit={(e) => { e.preventDefault(); update((x) => { x.school = { ...x.school, ...f }; }, { area: 'Settings', what: 'Updated school profile' }); showToast('Saved'); }}>
          <Field label="School name" wide><input id="st-name" className="input" value={f.name} disabled={!editable} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Academic year"><input id="st-year" className="input" value={f.year} disabled={!editable} onChange={(e) => setF({ ...f, year: e.target.value })} /></Field>
          <Field label="City"><input id="st-city" className="input" value={f.city} disabled={!editable} onChange={(e) => setF({ ...f, city: e.target.value })} /></Field>
          {editable && <div className="form-actions"><button className="btn btn-pri">Save</button></div>}
        </form>
      </section>

      <div className="rep-grid">
        <section className="panel">
          <div className="panel-h"><h2>Houses</h2></div>
          <div className="statrow">
            {HOUSES.map((h) => (
              <div key={h} className="stat" style={{ borderLeft: `3px solid ${HOUSE_COLOR[h]}`, paddingLeft: 12 }}>
                <b style={{ fontSize: 18 }}>{h}</b>
                <span>{d.staff.find((e) => e.house === h)?.name}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="panel">
          <div className="panel-h"><h2>Check-in sessions</h2></div>
          <ul className="agenda">
            {SESSIONS.map((s, i) => (
              <li key={s}><span className="at">{['06:15', '16:30', '18:30', '21:30'][i]}</span><span className="ab"><b>{s}</b><small>Every house, every day</small></span></li>
            ))}
          </ul>
        </section>
      </div>

      <section className="panel">
        <div className="panel-h"><h2>Roles and access</h2><span className="muted" style={{ fontSize: 13 }}>Enforced by the database in the full version</span></div>
        <div className="tbl">
          <table>
            <thead><tr><th>Permission</th>{ROLES.map((r) => <th key={r.id} style={{ textAlign: 'center' }}>{r.label}</th>)}</tr></thead>
            <tbody>
              {Object.entries(PERMS).map(([k, p]) => (
                <tr key={k}>
                  <td>{p.label}</td>
                  {ROLES.map((r) => <td key={r.id} style={{ textAlign: 'center', color: p.roles.includes(r.id) ? 'var(--brand)' : 'var(--ink-3)', fontWeight: 700 }}>{p.roles.includes(r.id) ? '✓' : '·'}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <div className="panel-h"><h2>Sample data</h2></div>
        <p className="muted" style={{ marginBottom: 12 }}>Everything in this prototype is fictional and stored only in this browser. Reset brings back the original sample school.</p>
        <Confirm label="Reset sample data" onConfirm={() => { reset(); showToast('Sample data reset'); }} />
      </section>
    </div>
  );
}
