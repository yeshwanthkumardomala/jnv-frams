'use client';
import { useEffect, useState } from 'react';
import { useStore } from '@/lib/store';
import { useNav } from '@/components/Shell';
import { Avatar, Chip, Field } from '@/components/ui';
import { HOUSE_COLOR, ROLES, cardToken, fmtDate, fmtStamp, today } from '@/lib/data';

export default function Profile() {
  const { d, me, role, update, showToast, signOut, emp } = useStore();
  const { go } = useNav();
  const [f, setF] = useState({ phone: me?.phone || '', email: me?.email || '' });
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
          <Avatar name={me?.name} size={64} color={me?.house ? HOUSE_COLOR[me.house] : undefined} />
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
          <form className="form" onSubmit={(e) => { e.preventDefault(); update((x) => { const m = x.staff.find((s) => s.id === me.id); m.phone = f.phone; m.email = f.email; }, { area: 'Profile', what: 'Updated contact details' }); showToast('Saved'); }}>
            <Field label="Phone"><input id="pf-phone" className="input" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
            <Field label="Email"><input id="pf-email" className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
            <div className="form-actions"><button className="btn btn-pri">Save</button></div>
          </form>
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
