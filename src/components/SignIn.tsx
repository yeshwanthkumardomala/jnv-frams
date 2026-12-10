'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { SCHOOL } from '@/lib/extras';
import Icon from './Icon';

export default function SignIn() {
  const { signIn, d } = useStore();
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [find, setFind] = useState(false);
  const [q, setQ] = useState('');
  const matches = q.trim().length < 2 ? [] : d.staff.filter((e) => (e.name + ' ' + e.title).toLowerCase().includes(q.toLowerCase())).slice(0, 8);

  return (
    <div className="signin">
      <div className="si-side">
        <svg viewBox="0 0 32 32" width="44" height="44" aria-hidden="true">
          <rect width="32" height="32" rx="9" fill="#1d9a6c" />
          <path d="M8 23V10l8 8V10M24 9v14" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <h1>Nivas</h1>
        <p>The all-in-one campus workspace for {SCHOOL.name}. Duties, MOD register, hostel, mess, attendance, passes, health and the staff room in one place.</p>
        <ul>
          <li>Every staff member signs in with their own staff ID</li>
          <li>Each person sees their own duties and the tools for their role</li>
          <li>Every change is recorded with who made it</li>
        </ul>
      </div>
      <form
        className="si-card"
        onSubmit={(e) => {
          e.preventDefault();
          const m = signIn(login, password);
          setErr(m);
        }}
      >
        <h2>Sign in</h2>
        <div className="si-school">
          <b>{SCHOOL.name}</b>
          <span>{SCHOOL.city} · Academic year {d.school.year}</span>
        </div>
        <label className="field" style={{ marginTop: 16 }}>
          <span>Staff ID</span>
          <input id="si-login" className="input" value={login} onChange={(e) => setLogin(e.target.value)} placeholder="For example RR-PGT01" autoComplete="username" autoCapitalize="characters" spellCheck={false} />
        </label>
        <label className="field" style={{ marginTop: 12 }}>
          <span>Password</span>
          <span style={{ position: 'relative', display: 'block' }}>
            <input id="si-pass" className="input" type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" style={{ paddingRight: 64 }} />
            <button type="button" className="link" style={{ position: 'absolute', right: 12, top: 10 }} onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
          </span>
        </label>
        {err && <p style={{ color: 'var(--bad)', fontSize: 14, marginTop: 10 }}>{err}</p>}
        <button className="btn btn-pri" style={{ width: '100%', height: 44, marginTop: 18, fontSize: 15 }}>Sign in</button>
        <button type="button" className="link" style={{ marginTop: 14 }} onClick={() => setFind(!find)}>
          {find ? 'Hide' : "Don't know your staff ID?"}
        </button>
        {find && (
          <div style={{ marginTop: 10, display: 'grid', gap: 8 }}>
            <input className="input" placeholder="Type your name or post" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search staff by name" />
            {matches.map((e) => (
              <button type="button" key={e.id} className="si-find" onClick={() => { setLogin(e.login); setFind(false); setQ(''); }}>
                <span><b>{e.name}</b><small>{e.title}</small></span>
                <code>{e.login}</code>
              </button>
            ))}
          </div>
        )}
        <p className="muted" style={{ fontSize: 12.5, marginTop: 16, display: 'flex', gap: 6 }}>
          <Icon n="shield" s={15} /> Demo workspace with fictional student and staff records.
        </p>
      </form>
    </div>
  );
}
