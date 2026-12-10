'use client';
import { useEffect, useState } from 'react';
import { useStore } from '@/lib/store';
import { useNav } from '@/components/Shell';
import { Avatar, Chip, Field } from '@/components/ui';
import { pickPhoto } from '@/components/Extras';
import { LANGS } from '@/lib/i18n';
import { nowStamp } from '@/lib/data';
import { HOUSE_COLOR, ROLES, cardToken, fmtDate, fmtStamp, today } from '@/lib/data';

export default function Profile() {
  const { d, me, role, update, showToast, signOut, emp, prefs, setPref } = useStore();
  const { go } = useNav();
  const [f, setF] = useState({ phone: me?.phone || '', email: me?.email || '', address: (me as any)?.address || '' });
  const [about, setAbout] = useState((me as any)?.about || '');
  const [emg, setEmg] = useState((me as any)?.emgName || '');
  const mine = (x: any) => [...x.staff, ...((x as any).guardians || [])].find((e: any) => e.id === me.id);
  const [token, setToken] = useState('');
  useEffect(() => { if (me) cardToken(me.id).then(setToken).catch(() => {}); }, [me?.id]);
  const T = today();
  const myTasks = d.tasks.filter((t) => t.assignee === me?.id && t.status !== 'Completed');
  const myDuties = d.roster.filter((r: any) => Object.values(r).includes(me?.id));
  const myLeave = d.leaves.filter((l) => l.eid === me?.id);
  return (
    <div className="dash" style={{ maxWidth: 1100 }}>
      <div className="dash-h">
        <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
          <label style={{ cursor: 'pointer', position: 'relative' }} title="Change photo">
            <Avatar name={me?.name} src={(me as any)?.dp} size={64} color={me?.house ? HOUSE_COLOR[me.house] : undefined} />
            <input id="pf-dp" type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => { const fl = e.target.files?.[0]; if (fl) pickPhoto(fl, (u) => update((x: any) => { mine(x).dp = u; }, { area: 'Profile', what: 'Changed own photo' })); }} />
            <small className="muted" style={{ display: 'block', textAlign: 'center', fontSize: 11 }}>Change</small>
          </label>
          <div>
            <h1>{me?.name}</h1>
            <p>{me?.title} · Staff ID {me?.login} · signed in as {ROLES.find((r) => r.id === role)?.label}</p>
          </div>
        </div>
        <button className="btn" onClick={signOut}>Sign out</button>
      </div>
      <div className="rep-grid">
        <section className="panel">
          <div className="panel-h"><h2>My details</h2></div>
          <dl className="kv" style={{ marginBottom: 16 }}>
            <div><dt>Area</dt><dd>{me?.area}</dd></div>
            <div><dt>Joined</dt><dd>{me && fmtDate(me.joined)} {me?.joined.slice(0, 4)}</dd></div>
            <div><dt>Class teacher of</dt><dd>{me?.classOf ? `Grade ${me.classOf}` : '—'}</dd></div>
            <div><dt>House</dt><dd>{me?.house || '—'}</dd></div>
            <div><dt>Today</dt><dd>{d.staffAtt[T]?.[me?.id] === 'P' ? 'Present' : d.staffAtt[T]?.[me?.id] || 'Not marked'}</dd></div>
          </dl>
          <div className="form">
            <Field label="About me"><textarea id="pf-about" className="input" rows={2} value={about} onChange={(e) => setAbout(e.target.value)} /></Field>
            <Field label="Emergency contact name"><input id="pf-emg" className="input" value={emg} onChange={(e) => setEmg(e.target.value)} /></Field>
            <Field label="Language"><select className="input" value={prefs.lang} onChange={(e) => setPref('lang', e.target.value)}>{LANGS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}</select></Field>
            <div className="form-actions"><button id="pf-save" className="btn btn-pri" onClick={() => { update((x: any) => { const m = mine(x); m.about = about; m.emgName = emg; }, { area: 'Profile', what: 'Updated own profile' }); showToast('Saved.'); }}>Save</button></div>
            <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>Phone, email and address changes go to the office to approve.</p>
            <Field label="Phone"><input id="pf-phone" className="input" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
            <Field label="Email"><input id="pf-email" className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
            <Field label="Address"><input id="pf-addr" className="input" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></Field>
            <div className="form-actions"><button id="pf-req" className="btn" onClick={() => { const ch = (['phone', 'email', 'address'] as const).filter((k) => f[k] !== ((me as any)?.[k] || '')); if (!ch.length) return showToast('Nothing changed.'); update((x: any) => { (x.changeReqs ||= []); ch.forEach((k, i) => x.changeReqs.unshift({ id: 'CR' + Date.now() + i, at: nowStamp(), by: me.id, who: me.name, field: k, value: f[k], status: 'Pending' })); }, { area: 'Profile', what: 'Asked the office to change contact details' }); showToast('Sent to the office for approval.'); }}>Ask the office to change</button></div>
          </div>
        </section>
        <div className="dash-col">
          <section className="panel">
            <div className="panel-h"><h2>My staff card</h2><Chip tone={d.staffCards[me?.id] === 'Issued' ? 'ok' : 'warn'}>{d.staffCards[me?.id] || 'Draft'}</Chip></div>
            <div className="muted" style={{ fontSize: 13, marginBottom: 4 }}>Verification token (SHA-256)</div>
            <div className="token">{token || 'Computing…'}</div>
          </section>
          <section className="panel">
            <div className="panel-h"><h2>My open tasks</h2><button className="link" onClick={() => go('tasks')}>Tasks</button></div>
            {myTasks.length === 0 ? <p className="muted">Nothing open.</p> : <ul className="agenda">{myTasks.map((t) => <li key={t.id} style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><span className="ab"><b>{t.title}</b><small>Due {fmtStamp(t.due)}</small></span><Chip tone="info">{t.status}</Chip></li>)}</ul>}
          </section>
          <section className="panel">
            <div className="panel-h"><h2>My duties this week</h2><button className="link" onClick={() => go('timetable')}>Roster</button></div>
            {myDuties.length === 0 ? <p className="muted">No rostered duties.</p> : <ul className="agenda">{myDuties.map((r: any) => <li key={r.day}><span className="at">{r.day}</span><span className="ab"><b>{['morning', 'games', 'study', 'night'].filter((k) => r[k] === me?.id).map((k) => ({ morning: 'Morning rounds', games: 'Games', study: 'Evening study', night: 'Night check-in' } as any)[k]).join(', ')}</b></span></li>)}</ul>}
          </section>
          <section className="panel">
            <div className="panel-h"><h2>My leave</h2><button className="link" onClick={() => go('staffdesk')}>Apply</button></div>
            {myLeave.length === 0 ? <p className="muted">No leave taken this term.</p> : <ul className="agenda">{myLeave.map((l) => <li key={l.id} style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><span className="ab"><b>{l.type}</b><small>{fmtDate(l.from)} – {fmtDate(l.to)}</small></span><Chip tone={l.status === 'Approved' ? 'ok' : 'warn'}>{l.status}</Chip></li>)}</ul>}
          </section>
        </div>
      </div>
    </div>
  );
}
