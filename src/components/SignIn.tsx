'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { ROLES, Role } from '@/lib/data';
import { SCHOOL } from '@/lib/extras';

export default function SignIn() {
  const { signIn, d } = useStore();
  const [role, setRole] = useState<Role>('principal');
  return (
    <div className="signin">
      <div className="si-side">
        <svg viewBox="0 0 32 32" width="44" height="44" aria-hidden="true">
          <rect width="32" height="32" rx="9" fill="#1d9a6c" />
          <path d="M8 23V10l8 8V10M24 9v14" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <h1>Nivas</h1>
        <p>The campus workspace for JNV Rangareddy. Attendance, hostel check-ins, passes, health, duties and notices in one place.</p>
        <ul>
          <li>Every change is recorded with who made it</li>
          <li>Each role sees only what it needs</li>
          <li>Works on any phone, even with a weak signal</li>
        </ul>
      </div>
      <form className="si-card" onSubmit={(e) => { e.preventDefault(); signIn(role, SCHOOL.id); }}>
        <h2>Sign in</h2>
        <p className="muted" style={{ marginBottom: 18 }}>Demo workspace. Students and staff are fictional sample records. Pick a role to look around; no password is needed.</p>
        <div className="si-school">
          <b>{SCHOOL.name}</b>
          <span>{SCHOOL.city} · Academic year {d.school.year}</span>
        </div>
        <div className="field" style={{ marginTop: 14 }}>
          <span>Continue as</span>
          <div className="si-roles">
            {ROLES.map((r) => (
              <button type="button" key={r.id} className={role === r.id ? 'on' : ''} onClick={() => setRole(r.id)}>{r.label}</button>
            ))}
          </div>
        </div>
        <button className="btn btn-pri" style={{ width: '100%', height: 44, marginTop: 20, fontSize: 15 }}>
          Enter {SCHOOL.short}
        </button>
        <p className="muted" style={{ fontSize: 12.5, marginTop: 14 }}>In the full version staff sign in with their phone and a one-time code. There are no shared or default passwords.</p>
      </form>
    </div>
  );
}
