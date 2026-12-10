'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { appsFor } from '@/components/Shell';
import { Confirm, Field, Seg, Switch } from '@/components/ui';
import { LANGS } from '@/lib/i18n';
import { CloudPanel } from '@/components/Extras';
import { CLASSES, HOUSES, HOUSE_COLOR, PERMS, ROLES, SESSIONS, SESSION_TIME, today } from '@/lib/data';

const ACCENTS = [
  { id: 'sunset', label: 'Sunset orange', c: '#d9480f' },
  { id: 'teal', label: 'Teal', c: '#0b7285' },
  { id: 'indigo', label: 'Indigo', c: '#3b5bdb' },
  { id: 'pine', label: 'Pine', c: '#127a57' },
  { id: 'ocean', label: 'Ocean', c: '#1f63b5' },
  { id: 'plum', label: 'Plum', c: '#7b3fa8' },
  { id: 'saffron', label: 'Saffron', c: '#b8640a' },
  { id: 'ruby', label: 'Ruby', c: '#b3263a' },
  { id: 'slate', label: 'Slate', c: '#3d5566' },
];

export default function Settings() {
  const { d, me, role, update, can, reset, showToast, prefs, setPref, signOut } = useStore();
  const [f, setF] = useState({ name: d.school.name, year: d.school.year, city: d.school.city });
  const [notif, setNotif] = useState<Record<string, boolean>>(() => {
    try { return JSON.parse(localStorage.getItem('nivas-notif') || '') ; } catch { return { duties: true, passes: true, hostel: true, notices: true, chat: true }; }
  });
  const setN = (k: string, v: boolean) => { const n = { ...notif, [k]: v }; setNotif(n); try { localStorage.setItem('nivas-notif', JSON.stringify(n)); } catch {} };
  const editable = can('settings');
  const myApps = appsFor(role, (d as any).appOverrides);

  return (
    <div className="dash" style={{ maxWidth: 1000 }}>
      <div className="dash-h">
        <div>
          <h1>Settings</h1>
          <p>Personal preferences apply on this device. School settings are managed by the Principal.</p>
        </div>
      </div>

      <section className="panel">
        <div className="panel-h"><h2>Appearance</h2></div>
        <div className="pref-row">
          <span><b>Theme</b><small>Follow the device, or pick one</small></span>
          <Seg value={prefs.theme} onChange={(v) => setPref('theme', v)} options={[{ v: 'system', label: 'System' }, { v: 'light', label: 'Light' }, { v: 'dark', label: 'Dark' }]} />
        </div>
        <div className="pref-row">
          <span><b>Colour</b><small>Accent for buttons, highlights and the app bar</small></span>
          <div className="swatches">
            {ACCENTS.map((a) => (
              <button key={a.id} className={`swatch ${prefs.accent === a.id ? 'on' : ''}`} onClick={() => setPref('accent', a.id)} aria-pressed={prefs.accent === a.id}>
                <i style={{ background: a.c }} />
                {a.label}
              </button>
            ))}
            <label className={`swatch ${prefs.accent === 'custom' ? 'on' : ''}`} style={{ cursor: 'pointer' }}>
              <i style={{ background: prefs.custom }} />Custom
              <input id="custom-colour" type="color" value={prefs.custom} onChange={(e) => { setPref('custom', e.target.value); setPref('accent', 'custom'); }} style={{ width: 0, height: 0, opacity: 0, position: 'absolute' }} />
            </label>
          </div>
        </div>
        <div className="pref-row">
          <span><b>Text size</b><small>Scales the whole workspace</small></span>
          <Seg value={prefs.size} onChange={(v) => setPref('size', v)} options={[{ v: 'sm', label: 'Small' }, { v: 'md', label: 'Default' }, { v: 'lg', label: 'Large' }]} />
        </div>
        <div className="pref-row">
          <span><b>Layout density</b><small>Compact fits more rows on screen</small></span>
          <Seg value={prefs.density} onChange={(v) => setPref('density', v)} options={[{ v: 'comfortable', label: 'Comfortable' }, { v: 'compact', label: 'Compact' }]} />
        </div>
        <div className="pref-row">
          <span><b>Language</b><small>Menu and app names. Other text stays in English for now; Telugu and Hindi wording needs a teacher's review.</small></span>
          <span data-notr><Seg value={prefs.lang || 'en'} onChange={(v) => setPref('lang', v)} options={LANGS.map((l) => ({ v: l.id, label: l.label }))} /></span>
        </div>
        <div className="pref-row">
          <span><b>Open on</b><small>The page you see after signing in</small></span>
          <select className="input" style={{ maxWidth: 260 }} value={prefs.start} onChange={(e) => setPref('start', e.target.value)} aria-label="Start page">
            {myApps.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
          </select>
        </div>
        <Switch on={!prefs.motion} onChange={(v) => setPref('motion', !v)} label="Reduce motion" hint="Turns off panel animations" />
        <Switch on={prefs.toasts} onChange={(v) => setPref('toasts', v)} label="Show confirmation messages" hint="Small messages at the bottom after you save" />
        <Switch on={prefs.quiet} onChange={(v) => setPref('quiet', v)} label="Quiet hours" hint="No pop-up messages or sounds during these hours. Emergencies still show." />
        {prefs.quiet && <div className="toolrow"><label className="field"><span>From</span><input className="input" type="time" value={prefs.qFrom} onChange={(e) => setPref('qFrom', e.target.value)} /></label><label className="field"><span>Until</span><input className="input" type="time" value={prefs.qTo} onChange={(e) => setPref('qTo', e.target.value)} /></label></div>}
      </section>

      <section className="panel">
        <div className="panel-h"><h2>Notifications</h2><span className="muted" style={{ fontSize: 13 }}>Which alerts reach your bell</span></div>
        <Switch on={notif.duties} onChange={(v) => setN('duties', v)} label="My duties" hint="New, changed and returned duties" />
        <Switch on={notif.passes} onChange={(v) => setN('passes', v)} label="Campus passes" hint="Requests, exits and overdue returns" />
        <Switch on={notif.hostel} onChange={(v) => setN('hostel', v)} label="Hostel roll call" hint="Students not accounted for" />
        <Switch on={notif.notices} onChange={(v) => setN('notices', v)} label="Notices and announcements" />
        <Switch on={notif.chat} onChange={(v) => setN('chat', v)} label="Staff room messages" />
      </section>

      <section className="panel">
        <div className="panel-h"><h2>My account</h2></div>
        <dl className="kv" style={{ marginBottom: 14 }}>
          <div><dt>Name</dt><dd>{me?.name}</dd></div>
          <div><dt>Staff ID</dt><dd>{me?.login}</dd></div>
          <div><dt>Post</dt><dd>{me?.title}</dd></div>
          <div><dt>Access</dt><dd>{ROLES.find((r) => r.id === role)?.label}</dd></div>
        </dl>
        <h3 style={{ margin: '14px 0 6px' }}>Cloud and storage</h3>
        <CloudPanel />
        <div className="toolrow" style={{ marginTop: 12 }}>
          <button className="btn" onClick={() => { try { Object.keys(sessionStorage).forEach((k) => sessionStorage.removeItem(k)); } catch {} showToast('Image cache reloaded'); setTimeout(() => location.reload(), 400); }}>Reload image cache</button>
          <button className="btn" onClick={signOut}>Sign out</button>
        </div>
        <p className="muted" style={{ fontSize: 13, marginTop: 10 }}>Nivas · Developed by Sidya.works</p>
        <p className="muted" style={{ fontSize: 13, marginTop: 10 }}>Password change and phone sign-in arrive with the backend. Every account will set its own password at first sign-in.</p>
      </section>

      <section className="panel">
        <div className="panel-h"><h2>School profile</h2>{!editable && <span className="muted" style={{ fontSize: 13 }}>View only</span>}</div>
        <form className="form" onSubmit={(e) => { e.preventDefault(); update((x) => { x.school = { ...x.school, ...f }; }, { area: 'Settings', what: 'Updated school profile' }); showToast('Saved'); }}>
          <Field label="School name" wide><input id="st-name" className="input" value={f.name} disabled={!editable} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Academic year"><input id="st-year" className="input" value={f.year} disabled={!editable} onChange={(e) => setF({ ...f, year: e.target.value })} /></Field>
          <Field label="District"><input id="st-city" className="input" value={f.city} disabled={!editable} onChange={(e) => setF({ ...f, city: e.target.value })} /></Field>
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
          <div className="panel-h"><h2>Roll call sessions</h2></div>
          <ul className="agenda">
            {SESSIONS.map((s, i) => <li key={s}><span className="at">{SESSION_TIME[s]}</span><span className="ab"><b>{s}</b><small>Every house, every day</small></span></li>)}
          </ul>
        </section>
      </div>

      {(role === 'principal' || role === 'vp') && (
        <section className="panel">
          <div className="panel-h"><h2>Roles and access</h2></div>
          <div className="tbl">
            <table>
              <thead><tr><th>Permission</th>{ROLES.map((r) => <th key={r.id} style={{ textAlign: 'center' }}>{r.label}</th>)}</tr></thead>
              <tbody>
                {Object.entries(PERMS).map(([k, p]) => (
                  <tr key={k}>
                    <td>{p.label}</td>
                    {ROLES.map((r) => {
                      const ok = p.roles.includes(r.id) || (r.id === 'vp' && k !== 'settings' && p.roles.includes('principal'));
                      return <td key={r.id} style={{ textAlign: 'center', color: ok ? 'var(--brand)' : 'var(--ink-3)', fontWeight: 700 }}>{ok ? '✓' : '·'}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <ChangePassword />

      <section className="panel">
        <div className="panel-h"><h2>Install on this device</h2></div>
        <p className="muted" style={{ marginBottom: 10, fontSize: 14 }}>Add Nivas to the home screen so it opens like an app, full screen, and keeps working without a connection.</p>
        <div className="toolrow">
          <button className="btn btn-pri" onClick={async () => { const ev = (window as any).__nivasInstall; if (!ev) return showToast('Use the browser menu: Android Chrome → Add to home screen; iPhone Safari → Share → Add to Home Screen'); ev.prompt(); await ev.userChoice; (window as any).__nivasInstall = null; }}>Install app</button>
          <span className="muted" style={{ fontSize: 13 }}>iPhone: Share → Add to Home Screen</span>
        </div>
      </section>

      {editable && <Rollover />}

      {editable && (
        <section className="panel">
          <div className="panel-h"><h2>Sample data</h2></div>
          <p className="muted" style={{ marginBottom: 12 }}>Student records are fictional. Staff names and posts are the school's; contact details are not stored here. Everything is kept only in this browser. Reset brings back the original sample records.</p>
          <Confirm label="Reset sample data" onConfirm={() => { reset(); showToast('Sample data reset'); }} />
        </section>
      )}
    </div>
  );
}

function Rollover() {
  const { d, update, attest, showToast } = useStore();
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [y0] = d.school.year.split(/[–-]/).map(Number);
  const next = `${y0 + 1}–${String(y0 + 2).slice(-2)}`;
  const active = d.students.filter((s) => s.status === 'Active' || s.status === 'On leave');
  const leaving = active.filter((s) => s.cls.startsWith('12'));
  const moving = active.length - leaving.length;
  const run = (e: any) => {
    e.preventDefault();
    if (!attest(pw)) return setErr('Wrong password.');
    update((x) => {
      x.students.forEach((s) => {
        if (s.status !== 'Active' && s.status !== 'On leave') return;
        const g = parseInt(s.cls, 10);
        if (g >= 12) { s.status = 'Alumni'; (s as any).leftOn = today(); return; }
        const nc = `${g + 1}${s.cls.slice(-1)}`;
        if (CLASSES.includes(nc)) s.cls = nc;
      });
      CLASSES.forEach((c) => x.students.filter((s) => s.cls === c && s.status !== 'Alumni').sort((a, b) => a.name.localeCompare(b.name)).forEach((s, i) => (s.roll = i + 1)));
      x.staff.forEach((e) => { if (e.classOf) { const g = parseInt(e.classOf, 10); e.classOf = g < 12 ? `${g + 1}${e.classOf.slice(-1)}` : null; } });
      x.school.year = next;
    }, { area: 'Settings', what: `Academic year moved to ${next}: ${moving} promoted, ${leaving.length} to alumni` });
    setPw(''); setErr('');
    showToast(`Welcome to ${next}`);
  };
  return (
    <section className="panel">
      <div className="panel-h"><h2>Start the next academic year</h2><span className="muted" style={{ fontSize: 13 }}>Now {d.school.year}</span></div>
      <ul style={{ margin: '0 0 12px', paddingLeft: 20, color: 'var(--ink-2)', fontSize: 14, display: 'grid', gap: 4 }}>
        <li><b>{moving}</b> students move up one grade, keeping their section and house. Roll numbers are redone alphabetically.</li>
        <li><b>{leaving.length}</b> students in grade 12 become alumni.</li>
        <li>Class teachers move up with their class; grade 12 class teachers become free for grade 6 allotment.</li>
        <li>The year becomes <b>{next}</b>. Attendance, passes and registers stay as history.</li>
      </ul>
      <form className="toolrow" onSubmit={run}>
        <input className="input" type="password" placeholder="Your password to confirm" value={pw} onChange={(e) => { setPw(e.target.value); setErr(''); }} style={{ width: 230 }} aria-label="Password" />
        <button className="btn btn-danger">Start {next}</button>
        {err && <span style={{ color: 'var(--bad)', fontSize: 14 }}>{err}</span>}
      </form>
      <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>This can't be undone from here. New grade 6 admissions are added with Import students in People.</p>
    </section>
  );
}

function ChangePassword() {
  const { attest, setOwnPassword, hasOwnPassword, realMe, showToast, viewing } = useStore();
  const [cur, setCur] = useState('');
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [msg, setMsg] = useState('');
  if (viewing) return null;
  const go = (e: any) => {
    e.preventDefault();
    if (!attest(cur)) return setMsg('Your current password is wrong.');
    if (a.length < 8) return setMsg('Use at least 8 characters.');
    if (a === '123456') return setMsg('Choose something other than the common password.');
    if (a !== b) return setMsg('The two new passwords do not match.');
    setOwnPassword(a); setCur(''); setA(''); setB(''); setMsg(''); showToast('Password changed');
  };
  return (
    <section className="panel">
      <div className="panel-h"><h2>My password</h2><span className="muted" style={{ fontSize: 13 }}>{hasOwnPassword(realMe.id) ? 'You use your own password' : 'Still the common test password'}</span></div>
      <form className="toolrow" onSubmit={go}>
        <input className="input" type="password" autoComplete="current-password" placeholder="Current password" value={cur} onChange={(e) => setCur(e.target.value)} style={{ width: 190 }} aria-label="Current password" />
        <input className="input" type="password" autoComplete="new-password" placeholder="New password" value={a} onChange={(e) => setA(e.target.value)} style={{ width: 190 }} aria-label="New password" />
        <input className="input" type="password" autoComplete="new-password" placeholder="Repeat new password" value={b} onChange={(e) => setB(e.target.value)} style={{ width: 190 }} aria-label="Repeat new password" />
        <button className="btn btn-pri">Change password</button>
        {msg && <span style={{ color: 'var(--bad)', fontSize: 14 }}>{msg}</span>}
      </form>
    </section>
  );
}
