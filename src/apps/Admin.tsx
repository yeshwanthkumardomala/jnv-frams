'use client';
import { code, getSchool } from '@/lib/schools';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { useStore } from '@/lib/store';
import { pickPhoto } from '@/components/Extras';
import { adminCall, client } from '@/lib/cloud';
import { DEFAULT_ROUTES } from '@/lib/routing';
import { exportXlsx, exportCsv, importXlsx, tablesOf } from '@/lib/dataio';
import { useNav, APPS } from '@/components/Shell';
import Icon from '@/components/Icon';
import { Chip, Confirm, Empty, Field, Workspace } from '@/components/ui';
import { deptCode, HOUSES, PERMS, ROLES, SESSIONS, fmtStamp, nowStamp, pad, today, studentAccounts } from '@/lib/data';
import { downloadXlsx } from '@/lib/io';
import CampusBoundary from '@/components/CampusBoundary';

// Super admin console: the IT administrator (and the principal) can see and change everything.
const PREFIX: Record<string, string> = { admin: 'ADM', principal: 'PRN', vp: 'VP', teacher: 'TCH', warden: 'HM', gate: 'CW', office: 'OFF', nurse: 'SN', staff: 'ST' };
const EDITABLE_ROLES = ROLES.filter((r) => r.id !== 'commissioner').map((r) => r.id);

// Collections the data editor can open, in plain words.
const COLLECTIONS: { key: string; label: string; idKey?: string }[] = [
  { key: 'students', label: 'Students', idKey: 'id' },
  { key: 'staff', label: 'Staff', idKey: 'login' },
  { key: 'duties', label: 'Duties', idKey: 'id' },
  { key: 'passes', label: 'Campus passes', idKey: 'id' },
  { key: 'health', label: 'Health room visits' },
  { key: 'leaves', label: 'Staff leave', idKey: 'id' },
  { key: 'notices', label: 'Notices', idKey: 'id' },
  { key: 'events', label: 'Calendar events', idKey: 'id' },
  { key: 'tasks', label: 'Tasks', idKey: 'id' },
  { key: 'checkins', label: 'Hostel roll calls' },
  { key: 'proposals', label: 'Programme proposals', idKey: 'id' },
  { key: 'deliveries', label: 'Deliveries', idKey: 'id' },
  { key: 'posts', label: 'Community posts', idKey: 'id' },
  { key: 'albums', label: 'Albums', idKey: 'id' },
  { key: 'guardians', label: 'Parent accounts', idKey: 'id' },
  { key: 'pocketTx', label: 'Pocket money', idKey: 'id' },
  { key: 'complaints', label: 'Complaint box', idKey: 'id' },
  { key: 'meds', label: 'Medicine stock', idKey: 'id' },
  { key: 'tickets', label: 'Maintenance tickets', idKey: 'id' },
  { key: 'visitors', label: 'Visitors', idKey: 'id' },
  { key: 'assets', label: 'Assets', idKey: 'id' },
  { key: 'books', label: 'Library books', idKey: 'id' },
  { key: 'loans', label: 'Library loans', idKey: 'id' },
  { key: 'homework', label: 'Homework', idKey: 'id' },
  { key: 'exams', label: 'Exams', idKey: 'id' },
  { key: 'counselling', label: 'Counselling notes', idKey: 'id' },
  { key: 'chat', label: 'Staff room messages', idKey: 'id' },
  { key: 'notifs', label: 'Notifications', idKey: 'id' },
  { key: 'audit', label: 'Audit trail (read-only)' },
];

export default function Admin() {
  const { d, can, realMe, viewAs, viewing, update } = useStore();
  const { go } = useNav();
  const [folder, setFolder] = useState('centre');
  const isAdmin = realMe?.role === 'admin' || realMe?.role === 'schooladmin' || realMe?.role === 'principal';
  if (!isAdmin || viewing)
    return <div className="dash"><Empty icon="shield" title="Super admin only" text="This console is for the IT administrator and the principal." /></div>;
  const folders = [
    { id: 'centre', label: 'Command centre', icon: 'home', group: 'Oversee' },
    { id: 'ids', label: 'ID codes and access', icon: 'shield', group: 'Accounts' },
    { id: 'users', label: 'Users and logins', icon: 'people', group: 'Accounts', count: d.staff.length },
    { id: 'requests', label: 'Account requests', icon: 'people', group: 'Accounts' },
    { id: 'cloud', label: 'Cloud accounts', icon: 'people', group: 'Accounts' },
    { id: 'routing', label: 'Request routing', icon: 'people', group: 'Accounts' },
    { id: 'helpr', label: 'Help reports and change requests', icon: 'people', group: 'Accounts' },
    { id: 'parents', label: 'Parent accounts', icon: 'people', group: 'Accounts', count: ((d as any).guardians || []).length },
    { id: 'security', label: 'Passwords and locks', icon: 'shield', group: 'Accounts' },
    { id: 'perms', label: 'Permissions', icon: 'check', group: 'Access' },
    { id: 'apps', label: 'App access', icon: 'menu', group: 'Access' },
    { id: 'data', label: 'Edit any record', icon: 'desk', group: 'Data' },
    { id: 'school', label: 'School and lists', icon: 'settings', group: 'Data' },
    { id: 'backup', label: 'Backup and restore', icon: 'reports', group: 'Data' },
  ];
  const V: Record<string, () => React.ReactElement> = { centre: Centre, ids: IdCodes, users: Users, requests: Requests, helpr: HelpReports, routing: Routing, cloud: CloudAccounts, parents: Parents, security: Security, perms: Perms, apps: AppAccess, data: DataEditor, school: School, backup: Backup };
  const View = V[folder];
  return (
    <div className="page">
      <Workspace folders={folders as any} folder={folder} onFolder={setFolder} list={null} hasSelection={false} onBack={() => {}} reading={<View />} />
    </div>
  );

  // ───────────── Command centre ─────────────
  function Centre() {
    const { activeStudents, unaccounted, emp } = useStore();
    const T = today();
    const out = d.passes.filter((p) => p.status === 'Out').length;
    const sick = d.health.filter((h: any) => !h.out).length;
    const dut = d.duties.filter((x) => x.date === T);
    const by = (s: string) => dut.filter((x) => x.status === s).length;
    const meals = d.meals?.[T] || {};
    const roll = HOUSES.map((h) => ({ h, done: SESSIONS.filter((s) => d.checkins.some((c) => c.date === T && c.house === h && c.session === s)) }));
    const miss = unaccounted();
    const staffIn = Object.values(d.staffAtt?.[T] || {}).filter((v: any) => v === 'P' || v?.status === 'P').length;
    const alerts = [
      miss.length && { t: `${miss.length} ${miss.length === 1 ? 'student' : 'students'} missing at the last roll call`, go: 'hostel' },
      by('Missed') && { t: `${by('Missed')} ${by('Missed') === 1 ? 'duty' : 'duties'} missed today`, go: 'duties' },
      d.passes.filter((p) => p.status === 'Out' && p.ret < nowStamp()).length && { t: `${d.passes.filter((p) => p.status === 'Out' && p.ret < nowStamp()).length} ${d.passes.filter((p) => p.status === 'Out' && p.ret < nowStamp()).length === 1 ? 'pass' : 'passes'} overdue`, go: 'passes' },
      d.staff.filter((e) => e.status === 'Locked').length && { t: `${d.staff.filter((e) => e.status === 'Locked').length} accounts locked`, go: null },
    ].filter(Boolean) as any[];
    const tile = (label: string, v: any, sub: string, app?: string) => (
      <button className="panel kpi-tile" onClick={() => app && go(app)} style={{ textAlign: 'left', cursor: app ? 'pointer' : 'default' }}>
        <small className="muted">{label}</small>
        <b style={{ font: '600 30px/1.1 var(--display)', display: 'block', margin: '4px 0' }}>{v}</b>
        <span className="muted" style={{ fontSize: 13 }}>{sub}</span>
      </button>
    );
    return (
      <div className="read" style={{ maxWidth: 1180 }}>
        <h2>Command centre</h2>
        <p className="read-sub" style={{ marginBottom: 16 }}>The whole school today, {fmtStamp(nowStamp())}. Tap a tile to open it.</p>
        {alerts.length > 0 && (
          <div className="panel" style={{ marginBottom: 14, borderLeft: '4px solid var(--bad)' }}>
            <b>Needs attention</b>
            <ul style={{ margin: '6px 0 0', paddingLeft: 18, display: 'grid', gap: 4 }}>{alerts.map((a, i) => <li key={i}>{a.go ? <button className="link" onClick={() => go(a.go)}>{a.t}</button> : a.t}</li>)}</ul>
          </div>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 10 }}>
          {tile('Students on roll', activeStudents.length, `${activeStudents.filter((s) => s.gender === 'M').length} boys · ${activeStudents.filter((s) => s.gender === 'F').length} girls`, 'people')}
          {tile('Out on pass', out, 'Campus passes now', 'passes')}
          {tile('In the health room', sick, 'Not yet discharged', 'health')}
          {tile('Missing at roll call', miss.length, 'Last session per house', 'hostel')}
          {tile('Duties today', `${by('Approved') + by('Submitted')}/${dut.length}`, `${by('In progress')} in progress · ${by('Missed')} missed`, 'duties')}
          {tile('Staff present', `${staffIn}/${d.staff.length}`, 'Marked today', 'staffdesk')}
          {tile('Meals served', Object.values(meals).reduce((a: number, b: any) => a + (Number(b) || 0), 0), Object.entries(meals).map(([k, v]) => `${k} ${v}`).join(' · ') || 'Nothing recorded yet', 'dining')}
          {tile('Changes today', d.audit.filter((a) => a.at.slice(0, 10) === T).length, 'Audit trail entries', 'audit')}
        </div>
        <h3 style={{ margin: '20px 0 8px' }}>Roll calls today</h3>
        <div className="tbl"><table>
          <thead><tr><th>House</th>{SESSIONS.map((s) => <th key={s}>{s}</th>)}</tr></thead>
          <tbody>{roll.map((r) => <tr key={r.h}><td><b>{r.h}</b></td>{SESSIONS.map((s) => <td key={s}>{r.done.includes(s) ? <Chip tone="ok">Done</Chip> : <span className="muted">—</span>}</td>)}</tr>)}</tbody>
        </table></div>
        <h3 style={{ margin: '20px 0 8px' }}>Duties now</h3>
        <ul className="todo">
          {dut.filter((x) => x.status === 'In progress').slice(0, 12).map((x) => (
            <li key={x.id}><span className="tt"><b>{x.title}</b><small>{x.start}–{x.end} · {x.place} · {emp(x.assignee)?.name}</small></span><Chip tone="warn">In progress</Chip></li>
          ))}
          {!dut.some((x) => x.status === 'In progress') && <li className="muted">No duty is running right now.</li>}
        </ul>
      </div>
    );
  }

  // ───────────── Users and logins ─────────────
  function Parents() {
    const [q, setQ] = useState('');
    const g: any[] = (d as any).guardians || [];
    const list = g.filter((x) => !q || (x.login + x.name + x.title).toLowerCase().includes(q.toLowerCase())).slice(0, 80);
    return (
      <div className="dash">
        <div className="dash-h"><div><h1>Parent accounts</h1><p>One account per student, ID {code()}-P plus the student number. Parents see only their own child.</p></div></div>
        <input className="input" style={{ maxWidth: 320, marginBottom: 10 }} placeholder="Search parent or student" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        <div className="tbl" style={{ maxHeight: 520, overflow: 'auto' }}><table><thead><tr><th>Login</th><th>Parent</th><th>Child</th><th>Status</th><th></th></tr></thead><tbody>
          {list.map((x) => (
            <tr key={x.id}><td><code>{x.login}</code></td><td>{x.name}</td><td>{x.title.split(' of ').slice(1).join(' of ')}</td>
              <td><select value={x.status} aria-label="Status" style={{ height: 30 }} onChange={(e) => update((z: any) => { z.guardians.find((q: any) => q.id === x.id).status = e.target.value; }, { area: 'Accounts', what: `${x.login} → ${e.target.value}` })}>{['Active', 'Locked', 'Left'].map((o) => <option key={o}>{o}</option>)}</select></td>
              <td><button className="btn" style={{ height: 30 }} onClick={() => { viewAs(x.id); go('parent'); }}>View as</button></td></tr>
          ))}</tbody></table></div>
      </div>
    );
  }
  function Users() {
    const { update, showToast } = useStore();
    const [q, setQ] = useState('');
    const [role, setRole] = useState('');
    const [nu, setNu] = useState({ name: '', title: '', role: 'teacher', area: 'Teaching', house: '' });
    const list = d.staff.filter((e) => (!role || e.role === role) && (!q || `${e.name} ${e.login} ${e.title}`.toLowerCase().includes(q.toLowerCase())));
    const set = (id: string, patch: any, what: string) => update((x) => { Object.assign(x.staff.find((e) => e.id === id), patch); }, { area: 'Accounts', what });
    const pwState = (id: string) => ((d as any).mustChange?.[id] ? 'Must change' : (d as any).passwords?.[id] ? 'Own password' : 'Common test password');
    const add = (e: any) => {
      e.preventDefault();
      if (!nu.name.trim() || !nu.title.trim()) return showToast('Name and post are needed');
      const p = deptCode({ title: nu.title, role: nu.role });
      let n = 1; while (d.staff.some((s) => s.login.toLowerCase() === `${code().toLowerCase()}-${p}${pad(n)}`.toLowerCase())) n++;
      const login = `${code()}-${p}${pad(n)}`;
      update((x) => {
        x.staff.push({ id: `EM${pad(x.staff.length + 1, 3)}`, login, name: nu.name.trim(), title: nu.title.trim(), area: nu.area, role: nu.role as any, house: nu.house || null, classOf: null, phone: '', email: '', joined: today(), status: 'Active' } as any);
      }, { area: 'Accounts', what: `Added ${login} ${nu.name.trim()}` });
      showToast(`Account ${login} created`);
      setNu({ name: '', title: '', role: 'teacher', area: 'Teaching', house: '' });
    };
    return (
      <div className="read" style={{ maxWidth: 1240 }}>
        <h2>Users and logins</h2>
        <p className="read-sub" style={{ marginBottom: 12 }}>{d.staff.length} accounts. Change a role, lock an account, reset a password, or see the app exactly as that person does.</p>
        <div className="toolrow" style={{ marginBottom: 10 }}>
          <input className="input" style={{ width: 240 }} placeholder="Search name, ID or post" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search accounts" />
          <select value={role} onChange={(e) => setRole(e.target.value)} style={{ height: 40 }} aria-label="Role"><option value="">All roles</option>{ROLES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</select>
          <button className="btn" onClick={() => downloadXlsx('accounts.xlsx', [{ name: 'Accounts', rows: [['Staff ID', 'Name', 'Post', 'Role', 'Status', 'Password'], ...d.staff.map((e) => [e.login, e.name, e.title, ROLES.find((r) => r.id === e.role)?.label || e.role, e.status, pwState(e.id)])] }])}>Export</button>
        </div>
        <div className="tbl" style={{ maxHeight: 520, overflow: 'auto' }}>
          <table>
            <thead><tr><th>Staff ID</th><th>Name and post</th><th>Role</th><th>House</th><th>Status</th><th>Password</th><th></th></tr></thead>
            <tbody>
              {list.map((e) => {
                const self = e.id === realMe.id;
                return (
                  <tr key={e.id}>
                    <td><b>{e.login}</b></td>
                    <td><input className="input cell" value={e.name} onChange={(v) => set(e.id, { name: v.target.value }, `Renamed ${e.login}`)} aria-label="Name" /><input className="input cell muted" value={e.title} onChange={(v) => set(e.id, { title: v.target.value }, `Changed post of ${e.login}`)} aria-label="Post" /></td>
                    <td><select value={e.role} disabled={self} onChange={(v) => set(e.id, { role: v.target.value }, `Role of ${e.login} → ${v.target.value}`)} aria-label="Role">{EDITABLE_ROLES.map((r) => <option key={r} value={r}>{ROLES.find((x) => x.id === r)?.label}</option>)}</select></td>
                    <td><select value={e.house || ''} onChange={(v) => set(e.id, { house: v.target.value || null }, `House of ${e.login} → ${v.target.value || 'none'}`)} aria-label="House"><option value="">—</option>{HOUSES.map((h) => <option key={h}>{h}</option>)}</select></td>
                    <td><select value={e.status || 'Active'} disabled={self} onChange={(v) => set(e.id, { status: v.target.value }, `${e.login} → ${v.target.value}`)} aria-label="Status">{['Active', 'Locked', 'Left'].map((s) => <option key={s}>{s}</option>)}</select></td>
                    <td style={{ fontSize: 13 }}>{pwState(e.id)}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {!self && <button className="btn" style={{ height: 30, fontSize: 13 }} onClick={() => { viewAs(e.id); go('home'); }}>View as</button>}{' '}
                      <button className="btn" style={{ height: 30, fontSize: 13 }} onClick={() => { update((x: any) => { if (x.passwords) delete x.passwords[e.id]; (x.mustChange ||= {})[e.id] = true; }, { area: 'Accounts', what: `Password reset for ${e.login}` }); showToast(`${e.login} signs in with 123456 and must set a new password`); }}>Reset password</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <form className="panel" style={{ marginTop: 16 }} onSubmit={add}>
          <h3 style={{ margin: '0 0 10px' }}>Add an account</h3>
          <div className="toolrow">
            <input className="input" style={{ width: 200 }} placeholder="Full name" value={nu.name} onChange={(e) => setNu({ ...nu, name: e.target.value })} aria-label="Full name" />
            <input className="input" style={{ width: 200 }} placeholder="Post, e.g. TGT Science" value={nu.title} onChange={(e) => setNu({ ...nu, title: e.target.value })} aria-label="Post" />
            <select value={nu.role} onChange={(e) => setNu({ ...nu, role: e.target.value })} style={{ height: 40 }} aria-label="Role">{EDITABLE_ROLES.map((r) => <option key={r} value={r}>{ROLES.find((x) => x.id === r)?.label}</option>)}</select>
            <select value={nu.area} onChange={(e) => setNu({ ...nu, area: e.target.value })} style={{ height: 40 }} aria-label="Area">{['Leadership', 'Teaching', 'Hostel', 'Office', 'Health', 'Security', 'Mess and kitchen', 'Maintenance'].map((a) => <option key={a}>{a}</option>)}</select>
            <select value={nu.house} onChange={(e) => setNu({ ...nu, house: e.target.value })} style={{ height: 40 }} aria-label="House"><option value="">No house</option>{HOUSES.map((h) => <option key={h}>{h}</option>)}</select>
            <button className="btn btn-pri">Create account</button>
          </div>
          <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>A staff ID is made from the role (e.g. RR-TCH01). The person signs in with the common test password until they set their own.</p>
        </form>
      </div>
    );
  }

  // ───────────── Passwords and locks ─────────────
  function Security() {
    const { update, showToast } = useStore();
    const own = d.staff.filter((e) => (d as any).passwords?.[e.id]);
    const locked = d.staff.filter((e) => e.status === 'Locked');
    const acc = d.audit.filter((a) => a.area === 'Accounts').slice(0, 30);
    return (
      <div className="read" style={{ maxWidth: 1000 }}>
        <h2>Passwords and locks</h2>
        <p className="read-sub" style={{ marginBottom: 14 }}>{own.length} of {d.staff.length} people have set their own password (kept only as a salted SHA-256 hash). The rest use the common test password.</p>
        <div className="toolrow" style={{ marginBottom: 16 }}>
          <Confirm label="Make everyone set their own password" onConfirm={() => { update((x: any) => { x.mustChange = Object.fromEntries(x.staff.filter((e: any) => !x.passwords?.[e.id]).map((e: any) => [e.id, true])); }, { area: 'Accounts', what: 'Required everyone without an own password to set one' }); showToast('Done: they will be asked at next sign-in'); }} />
          <Confirm label="Clear that requirement" onConfirm={() => { update((x: any) => { x.mustChange = {}; }, { area: 'Accounts', what: 'Cleared password-change requirement' }); }} />
        </div>
        <h3>Locked accounts</h3>
        {locked.length ? (
          <ul className="todo">{locked.map((e) => <li key={e.id}><span className="tt"><b>{e.name}</b><small>{e.login} · {e.title}</small></span><button className="btn" onClick={() => update((x) => { x.staff.find((v) => v.id === e.id).status = 'Active'; }, { area: 'Accounts', what: `Unlocked ${e.login}` })}>Unlock</button></li>)}</ul>
        ) : <p className="muted">No locked accounts.</p>}
        <h3 style={{ marginTop: 18 }}>Account changes</h3>
        {acc.length ? <ul className="todo">{acc.map((a, i) => <li key={i}><span className="tt"><b>{a.what}</b><small>{fmtStamp(a.at)}</small></span></li>)}</ul> : <p className="muted">No account changes yet.</p>}
      </div>
    );
  }

  // ───────────── Permissions grid ─────────────
  function Perms() {
    const { update } = useStore();
    const ov = (d as any).permOverrides || {};
    const roles = ROLES.filter((r) => r.id !== 'admin' && r.id !== 'schooladmin' && r.id !== 'commissioner');
    const has = (p: string, r: string) => (ov[p] ?? PERMS[p].roles).includes(r);
    const flip = (p: string, r: string) => update((x: any) => {
      const cur: string[] = [...((x.permOverrides ||= {})[p] ?? PERMS[p].roles)];
      x.permOverrides[p] = cur.includes(r) ? cur.filter((v) => v !== r) : [...cur, r];
    }, { area: 'Access', what: `${has(p, r) ? 'Removed' : 'Gave'} "${PERMS[p].label}" ${has(p, r) ? 'from' : 'to'} ${ROLES.find((x) => x.id === r)?.label}` });
    return (
      <div className="read" style={{ maxWidth: 1200 }}>
        <h2>Permissions</h2>
        <p className="read-sub" style={{ marginBottom: 12 }}>Tick what each role may do. The system administrator always has every permission. Changes apply at once.</p>
        <div className="toolrow" style={{ marginBottom: 10 }}><Confirm label="Restore the defaults" onConfirm={() => update((x: any) => { x.permOverrides = {}; }, { area: 'Access', what: 'Restored default permissions' })} /></div>
        <div className="tbl" style={{ overflow: 'auto' }}>
          <table className="grid-perm">
            <thead><tr><th>Permission</th>{roles.map((r) => <th key={r.id}>{r.label}</th>)}</tr></thead>
            <tbody>
              {Object.entries(PERMS).map(([p, v]) => (
                <tr key={p}><td>{v.label}{ov[p] && <small className="muted"> · changed</small>}</td>
                  {roles.map((r) => <td key={r.id} style={{ textAlign: 'center' }}><input type="checkbox" checked={has(p, r.id)} onChange={() => flip(p, r.id)} aria-label={`${v.label} for ${r.label}`} /></td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ───────────── App access grid ─────────────

  // ───────────── ID codes, new accounts and personal app access ─────────────
  function IdCodes() {
    const { update, showToast } = useStore();
    const DEPTS: [string, string][] = [['PR', 'Principal'], ['VP', 'Vice principal'], ['ADM', 'Administration and office'], ['IT', 'IT and computer science'], ['SC', 'Science'], ['MT', 'Mathematics'], ['HN', 'Hindi'], ['EN', 'English and languages'], ['TL', 'Telugu'], ['SS', 'Social science and commerce'], ['AR', 'Arts, sports and library'], ['CN', 'Counsellors'], ['HL', 'Health'], ['SEC', 'Gate and security'], ['ST', 'Support, mess and estate']];
    const [nu, setNu] = useState({ name: '', title: '', dept: 'SC', role: 'teacher', house: '', classOf: '' });
    const [who, setWho] = useState('');
    const nextFree = (dept: string) => { let n = 1; while (d.staff.some((s) => s.login.toLowerCase() === `${code().toLowerCase()}-${dept}${pad(n)}`.toLowerCase())) n++; return `${code()}-${dept}${pad(n)}`; };
    const login = nextFree(nu.dept);
    const add = (e: any) => {
      e.preventDefault();
      if (!nu.name.trim() || !nu.title.trim()) return showToast('Name and post are needed');
      update((x: any) => { x.staff.push({ id: `EM${pad(x.staff.length + 1, 3)}`, login, name: nu.name.trim(), title: nu.title.trim(), area: 'Staff', role: nu.role, house: nu.house || null, classOf: nu.classOf || null, phone: '', email: '', joined: today(), status: 'Active' }); }, { area: 'Accounts', what: `Added ${login} ${nu.name.trim()}` });
      showToast(`Account ${login} created. Sample password is shown in Users and logins.`);
      setNu({ ...nu, name: '', title: '', house: '', classOf: '' });
    };
    const person = d.staff.find((s) => s.id === who);
    const roleApps = (r: string) => APPS.filter((a) => ((d as any).appOverrides?.[a.id] ?? a.roles).includes(r)).map((a) => a.id);
    const mine: string[] | undefined = (d as any).userApps?.[who];
    const eff = mine ?? (person ? roleApps(person.role) : []);
    const flip = (id: string) => update((x: any) => { const cur: string[] = [...((x.userApps ||= {})[who] ?? roleApps(person!.role))]; x.userApps[who] = cur.includes(id) ? cur.filter((v) => v !== id) : [...cur, id]; }, { area: 'Access', what: `Changed app access for ${person?.login}` });
    return (
      <div className="read" style={{ maxWidth: 1200 }}>
        <h2>ID codes and access</h2>
        <p className="read-sub" style={{ marginBottom: 12 }}>Every person gets an ID code. Create the account here, then choose exactly which apps that person sees.</p>
        <div className="tbl" style={{ marginBottom: 14 }}><table><thead><tr><th>Who</th><th>Pattern</th><th>Example</th></tr></thead><tbody>
          <tr><td>Super admin</td><td>Fixed</td><td><code>Yesh-05</code></td></tr>
          <tr><td>Staff</td><td><code>{code()}-</code> + department code + number</td><td><code>RR-PR01</code>, <code>RR-SC02</code>, <code>RR-MT01</code></td></tr>
          <tr><td>Students</td><td><code>{code()}-</code> + class + section + roll</td><td><code>RR-6A01</code>, <code>RR-10B12</code></td></tr>
          <tr><td>Parents</td><td><code>{code()}-P</code> + student number</td><td><code>RR-P0001</code></td></tr>
        </tbody></table></div>
        <div className="tbl" style={{ marginBottom: 18 }}><table><thead><tr><th>Code</th><th>Department</th><th>In use</th></tr></thead><tbody>
          {DEPTS.map(([c, n]) => <tr key={c}><td><code>{code()}-{c}</code></td><td>{n}</td><td>{d.staff.filter((s) => s.login.startsWith(`${code()}-${c}`)).length}</td></tr>)}
        </tbody></table></div>
        <h3>Create a staff account</h3>
        <form onSubmit={add} className="toolrow" style={{ flexWrap: 'wrap', marginBottom: 18 }}>
          <input id="id-name" className="input" placeholder="Full name" value={nu.name} onChange={(e) => setNu({ ...nu, name: e.target.value })} style={{ maxWidth: 220 }} />
          <input id="id-title" className="input" placeholder="Post, e.g. TGT Science" value={nu.title} onChange={(e) => setNu({ ...nu, title: e.target.value })} style={{ maxWidth: 220 }} />
          <select id="id-dept" className="input" value={nu.dept} onChange={(e) => setNu({ ...nu, dept: e.target.value })} style={{ maxWidth: 220 }}>{DEPTS.map(([c, n]) => <option key={c} value={c}>{c} · {n}</option>)}</select>
          <select id="id-role" className="input" value={nu.role} onChange={(e) => setNu({ ...nu, role: e.target.value })} style={{ maxWidth: 180 }}>{ROLES.filter((r) => !['admin', 'parent', 'student'].includes(r.id)).map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</select>
          {nu.role === 'warden' && <select className="input" value={nu.house} onChange={(e) => setNu({ ...nu, house: e.target.value })} style={{ maxWidth: 160 }}><option value="">House…</option>{HOUSES.map((h) => <option key={h}>{h}</option>)}</select>}
          {nu.role === 'teacher' && <input className="input" placeholder="Class, e.g. 7B" value={nu.classOf} onChange={(e) => setNu({ ...nu, classOf: e.target.value })} style={{ maxWidth: 120 }} />}
          <span className="chip">New ID: <b id="id-next">{login}</b></span>
          <button id="id-add" className="btn btn-pri" type="submit">Create</button>
        </form>
        <h3>App access for one person</h3>
        <div className="toolrow" style={{ marginBottom: 10 }}>
          <select id="id-who" className="input" value={who} onChange={(e) => setWho(e.target.value)} style={{ maxWidth: 320 }}><option value="">Choose a person</option>{d.staff.filter((s) => s.role !== 'admin').map((s) => <option key={s.id} value={s.id}>{s.login} · {s.name}</option>)}</select>
          {mine && <Confirm label="Back to the role's apps" onConfirm={() => update((x: any) => { delete x.userApps?.[who]; }, { area: 'Access', what: `Reset app access for ${person?.login}` })} />}
        </div>
        {person && <><p className="muted" style={{ marginBottom: 8 }}>{mine ? 'Personal list in use.' : `Following the ${ROLES.find((r) => r.id === person.role)?.label} list. Tick or untick to give this person their own list.`}</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(210px,1fr))', gap: 6 }}>
            {APPS.filter((a) => a.id !== 'admin' && a.id !== 'home').map((a) => <label key={a.id} style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input type="checkbox" checked={eff.includes(a.id)} onChange={() => flip(a.id)} />{a.label}</label>)}
          </div></>}
      </div>
    );
  }
  function AppAccess() {
    const { update } = useStore();
    const ov = (d as any).appOverrides || {};
    const roles = ROLES.filter((r) => r.id !== 'admin' && r.id !== 'schooladmin' && r.id !== 'commissioner');
    const has = (a: any, r: string) => (ov[a.id] ?? a.roles).includes(r);
    const flip = (a: any, r: string) => update((x: any) => {
      const cur: string[] = [...((x.appOverrides ||= {})[a.id] ?? a.roles)];
      x.appOverrides[a.id] = cur.includes(r) ? cur.filter((v) => v !== r) : [...cur, r];
    }, { area: 'Access', what: `${has(a, r) ? 'Hid' : 'Showed'} ${a.label} ${has(a, r) ? 'from' : 'to'} ${ROLES.find((x) => x.id === r)?.label}` });
    return (
      <div className="read" style={{ maxWidth: 1200 }}>
        <h2>App access</h2>
        <p className="read-sub" style={{ marginBottom: 12 }}>Choose which apps each role sees in their menu. Permissions still decide what they can change inside an app.</p>
        <div className="toolrow" style={{ marginBottom: 10 }}><Confirm label="Restore the defaults" onConfirm={() => update((x: any) => { x.appOverrides = {}; }, { area: 'Access', what: 'Restored default app access' })} /></div>
        <div className="tbl" style={{ overflow: 'auto' }}>
          <table className="grid-perm">
            <thead><tr><th>App</th>{roles.map((r) => <th key={r.id}>{r.label}</th>)}</tr></thead>
            <tbody>
              {APPS.filter((a) => a.id !== 'admin').map((a) => (
                <tr key={a.id}><td>{a.label}{ov[a.id] && <small className="muted"> · changed</small>}</td>
                  {roles.map((r) => <td key={r.id} style={{ textAlign: 'center' }}><input type="checkbox" checked={has(a, r.id)} disabled={a.id === 'home'} onChange={() => flip(a, r.id)} aria-label={`${a.label} for ${r.label}`} /></td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ───────────── Edit any record ─────────────
  function DataEditor() {
    const { update, showToast } = useStore();
    const [key, setKey] = useState('students');
    const [q, setQ] = useState('');
    const [page, setPage] = useState(0);
    const [open, setOpen] = useState<number | null>(null);
    const meta = COLLECTIONS.find((c) => c.key === key)!;
    const ro = key === 'audit';
    const rows: any[] = ((d as any)[key] || []) as any[];
    const idx = useMemo(() => rows.map((r, i) => i).filter((i) => !q || JSON.stringify(rows[i]).toLowerCase().includes(q.toLowerCase())), [rows, q]);
    const cols = useMemo(() => {
      const c = new Set<string>();
      rows.slice(0, 50).forEach((r) => Object.keys(r || {}).forEach((k) => { const v = r[k]; if (v === null || ['string', 'number', 'boolean'].includes(typeof v)) c.add(k); }));
      return Array.from(c).filter((k) => !['photo', 'pic', 'pics'].includes(k)).slice(0, 7);
    }, [rows]);
    const per = 40;
    const view = idx.slice(page * per, page * per + per);
    const label = (r: any) => (meta.idKey && r?.[meta.idKey]) || r?.id || r?.title || r?.name || '';
    const setField = (i: number, k: string, raw: string, kind: string) => {
      let v: any = raw;
      if (kind === 'number') v = raw === '' ? 0 : Number(raw);
      if (kind === 'boolean') v = raw === 'true';
      if (kind === 'null') v = raw === '' ? null : raw;
      update((x: any) => { x[key][i][k] = v; }, { area: 'Data editor', what: `${meta.label} · ${label(rows[i])} · ${k}` });
    };
    const addRow = () => {
      const t = rows[0] || {};
      const blank: any = {};
      Object.entries(t).forEach(([k, v]) => { blank[k] = typeof v === 'number' ? 0 : typeof v === 'boolean' ? false : Array.isArray(v) ? [] : v && typeof v === 'object' ? {} : ''; });
      if ('id' in blank) blank.id = `${key.slice(0, 2).toUpperCase()}-${Date.now().toString().slice(-6)}`;
      update((x: any) => { x[key].unshift(blank); }, { area: 'Data editor', what: `Added a record to ${meta.label}` });
      setQ(''); setPage(0); setOpen(0);
    };
    const del = (i: number) => { update((x: any) => { x[key].splice(i, 1); }, { area: 'Data editor', what: `Deleted ${meta.label} · ${label(rows[i])}` }); setOpen(null); showToast('Record deleted'); };
    return (
      <div className="read" style={{ maxWidth: 1240 }}>
        <h2>Edit any record</h2>
        <p className="read-sub" style={{ marginBottom: 12 }}>Every list in the system, editable field by field. Every change goes into the audit trail.</p>
        <div className="toolrow" style={{ marginBottom: 10 }}>
          <select value={key} onChange={(e) => { setKey(e.target.value); setPage(0); setOpen(null); setQ(''); }} style={{ height: 40 }} aria-label="List">
            {COLLECTIONS.filter((c) => Array.isArray((d as any)[c.key])).map((c) => <option key={c.key} value={c.key}>{c.label} ({(d as any)[c.key].length})</option>)}
          </select>
          <input className="input" style={{ width: 240 }} placeholder="Search in this list" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} aria-label="Search records" />
          {!ro && <button className="btn btn-pri" onClick={addRow}><Icon n="plus" s={16} /> Add record</button>}
          <button className="btn" onClick={() => downloadXlsx(`${key}.xlsx`, [{ name: meta.label.slice(0, 30), rows: [cols, ...idx.map((i) => cols.map((c) => rows[i]?.[c] ?? ''))] }])}>Export</button>
          <span className="muted" style={{ fontSize: 13 }}>{idx.length} records</span>
        </div>
        <div className="tbl" style={{ overflow: 'auto' }}>
          <table>
            <thead><tr>{cols.map((c) => <th key={c}>{c}</th>)}<th></th></tr></thead>
            <tbody>
              {view.map((i) => (
                <tr key={i} className={open === i ? 'row-on' : ''}>
                  {cols.map((c) => <td key={c} style={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{String(rows[i]?.[c] ?? '')}</td>)}
                  <td><button className="btn" style={{ height: 30, fontSize: 13 }} onClick={() => setOpen(open === i ? null : i)}>{open === i ? 'Close' : ro ? 'View' : 'Edit'}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {idx.length > per && (
          <div className="toolrow" style={{ marginTop: 8 }}>
            <button className="btn" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
            <span className="muted" style={{ fontSize: 13 }}>Page {page + 1} of {Math.ceil(idx.length / per)}</span>
            <button className="btn" disabled={(page + 1) * per >= idx.length} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
        {open !== null && rows[open] && (
          <div className="panel" style={{ marginTop: 14 }}>
            <div className="panel-h"><h2>{meta.label} · {label(rows[open]) || `record ${open + 1}`}</h2>{!ro && <Confirm label="Delete record" className="btn btn-danger" onConfirm={() => del(open)} />}</div>
            <div className="form">
              {Object.entries(rows[open]).map(([k, v]) => {
                const kind = v === null ? 'null' : typeof v;
                if (['photo', 'pic'].includes(k) && typeof v === 'string' && v.startsWith('data:')) return <Field key={k} label={k}><img src={v} alt="" style={{ width: 72, borderRadius: 8 }} /></Field>;
                if (kind === 'object') return <JsonField key={k} k={k} v={v} ro={ro} onSave={(nv) => update((x: any) => { x[key][open][k] = nv; }, { area: 'Data editor', what: `${meta.label} · ${label(rows[open])} · ${k}` })} />;
                if (kind === 'boolean') return <Field key={k} label={k}><select className="input" disabled={ro} value={String(v)} onChange={(e) => setField(open, k, e.target.value, kind)}><option value="true">Yes</option><option value="false">No</option></select></Field>;
                return <Field key={k} label={k}><input className="input" disabled={ro || k === 'id'} type={kind === 'number' ? 'number' : 'text'} value={v === null ? '' : String(v)} onChange={(e) => setField(open, k, e.target.value, kind)} /></Field>;
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ───────────── School and lists ─────────────
  function School() {
    const { update } = useStore();
    const s: any = d.school;
    const set = (k: string, v: string) => update((x: any) => { x.school[k] = v; }, { area: 'School', what: `School ${k} → ${v}` });
    return (
      <div className="read" style={{ maxWidth: 820 }}>
        <h2>School and lists</h2>
        <p className="read-sub" style={{ marginBottom: 14 }}>The school's details shown across the app, on ID cards and in exports.</p>
        <div className="form">
          <Field label="School name" wide><input className="input" value={s.name} onChange={(e) => set('name', e.target.value)} /></Field>
          <Field label="Short name"><input className="input" value={s.short} onChange={(e) => set('short', e.target.value)} /></Field>
          <Field label="Academic year"><input className="input" value={s.year} onChange={(e) => set('year', e.target.value)} /></Field>
          <Field label="Place"><input className="input" value={s.city} onChange={(e) => set('city', e.target.value)} /></Field>
          <Field label="School code"><input className="input" value={s.code || ''} onChange={(e) => set('code', e.target.value)} placeholder="e.g. NVS/HYD/…" /></Field>
          <Field label="Office phone"><input className="input" value={s.phone || ''} onChange={(e) => set('phone', e.target.value)} /></Field>
          <Field label="Emergency contact"><input className="input" value={s.emergency || ''} onChange={(e) => set('emergency', e.target.value)} /></Field>
        </div>
        <p className="muted" style={{ fontSize: 13, marginTop: 12 }}>Houses ({HOUSES.join(', ')}), roll-call sessions and duty types are fixed in this version; to change them, edit the records under "Edit any record".</p>
        <CampusBoundary />
      </div>
    );
  }

  // ───────────── Backup and restore ─────────────
  function Backup() {
    const { update, reset, showToast } = useStore();
    const [err, setErr] = useState('');
    const [csvSel, setCsvSel] = useState('students');
    const size = Math.round(JSON.stringify(d).length / 1024);
    const download = () => {
      const blob = new Blob([JSON.stringify(d)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `nivas-backup-${today()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
    const restore = async (f: File) => {
      setErr('');
      try {
        const data = JSON.parse(await f.text());
        if (!data || !Array.isArray(data.students) || !Array.isArray(data.staff)) return setErr('This file is not a Nivas backup.');
        update((x: any) => { Object.keys(x).forEach((k) => delete x[k]); Object.assign(x, data); }, { area: 'Backup', what: `Restored backup ${f.name}` });
        showToast('Backup restored');
      } catch { setErr('Could not read this file.'); }
    };
    return (
      <div className="read" style={{ maxWidth: 820 }}>
        <h2>Backup and restore</h2>
        <p className="read-sub" style={{ marginBottom: 14 }}>Everything in the system is about {size} KB. Download a copy regularly until the cloud backend is connected.</p>
        <div className="toolrow">
          <button className="btn btn-pri" onClick={download}>Download full backup</button>
          <label className="btn">Restore from a backup<input type="file" accept=".json,application/json" hidden onChange={(e) => e.target.files?.[0] && restore(e.target.files[0])} /></label>
          <Confirm label="Reset to sample data" className="btn btn-danger" onConfirm={reset} />
        </div>
        <h3 style={{ margin: '18px 0 6px' }}>Excel and CSV (no photos)</h3>
        <div className="toolrow">
          <button id="bk-xlsx" className="btn" onClick={() => exportXlsx(d, `nivas-data-${today()}.xlsx`)}>Download all data (Excel)</button>
          <label className="btn">Load data from Excel<input id="bk-xin" type="file" accept=".xlsx" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { const got = await importXlsx(f); const keep: any = {}; ['students', 'staff', 'guardians'].forEach((k) => { keep[k] = new Map(((d as any)[k] || []).map((x: any) => [x.id, x])); }); update((x: any) => { Object.entries(got).forEach(([k, v]: any) => { if (['students', 'staff', 'guardians'].includes(k) && Array.isArray(v)) v.forEach((r: any) => { const o = keep[k].get(r.id); if (o?.photo) r.photo = o.photo; if (o?.dp) r.dp = o.dp; }); x[k] = v; }); }, { area: 'Backup', what: `Loaded data from ${f.name}` }); showToast(`Loaded ${Object.keys(got).length} sheets`); } catch { setErr('Could not read this Excel file.'); } }} /></label>
          <select id="bk-sel" className="input" value={csvSel} onChange={(e) => setCsvSel(e.target.value)} style={{ maxWidth: 200 }}>{tablesOf(d).map((t) => <option key={t.name}>{t.name}</option>)}</select>
          <button id="bk-csv" className="btn" onClick={() => exportCsv(d, csvSel || 'students', `${csvSel || 'students'}-${today()}.csv`)}>Download this list (CSV)</button>
        </div>
        <p className="muted" style={{ fontSize: 13, marginTop: 6 }}>Data is kept as sheets and CSV lists. Photos are stored separately and are not in these files; loading Excel keeps existing photos.</p>
        {err && <p style={{ color: 'var(--bad)', marginTop: 10 }}>{err}</p>}
        <p className="muted" style={{ fontSize: 13, marginTop: 12 }}>Restoring replaces everything on this device with the backup. Download a fresh backup first if unsure.</p>
      </div>
    );
  }
}

function JsonField({ k, v, ro, onSave }: { k: string; v: any; ro: boolean; onSave: (v: any) => void }) {
  const [t, setT] = useState(() => JSON.stringify(v, null, 1));
  const [err, setErr] = useState('');
  const big = t.length > 4000;
  return (
    <Field label={`${k} (list or group)`} wide>
      {big ? <p className="muted" style={{ fontSize: 13 }}>Too large to edit here ({Math.round(t.length / 1024)} KB).</p> : (
        <>
          <textarea className="input" rows={Math.min(8, t.split('\n').length)} value={t} disabled={ro} onChange={(e) => { setT(e.target.value); setErr(''); }} style={{ fontFamily: 'ui-monospace, monospace', fontSize: 12.5 }} />
          {!ro && <div className="toolrow" style={{ marginTop: 6 }}><button type="button" className="btn" onClick={() => { try { onSave(JSON.parse(t)); setErr(''); } catch { setErr('Not valid — check brackets and quotes.'); } }}>Save {k}</button>{err && <span style={{ color: 'var(--bad)', fontSize: 13 }}>{err}</span>}</div>}
        </>
      )}
    </Field>
  );
}

// Requests sent from the sign-in screen. The Super admin creates the login, then marks the request done.
function Requests() {
  const [list, setList] = useState<any[]>([]);
  const k = 'nivas-account-requests';
  useEffect(() => { try { setList(JSON.parse(localStorage.getItem(k) || '[]')); } catch {} }, []);
  const save = (l: any[]) => { setList(l); try { localStorage.setItem(k, JSON.stringify(l)); } catch {} };
  return (
    <div className="dash">
      <div className="dash-h"><div><h1>Account requests</h1><p>People who asked for a login from the sign-in screen. Create their account in Users or Parent accounts, then mark it done.</p></div></div>
      <div className="tbl"><table><thead><tr><th>When</th><th>Name</th><th>Type</th><th>Details</th><th>Phone</th><th>Status</th><th></th></tr></thead><tbody>
        {list.length === 0 && <tr><td colSpan={7} className="muted">No requests.</td></tr>}
        {list.map((r, i) => (
          <tr key={i}><td>{String(r.at).slice(0, 10)}</td><td>{r.name}</td><td>{r.kind}</td><td>{r.ref}{r.note ? ` · ${r.note}` : ''}</td><td>{r.phone}</td><td>{r.status}</td>
            <td><button className="btn" style={{ height: 30 }} onClick={() => save(list.map((x, j) => (j === i ? { ...x, status: x.status === 'Done' ? 'New' : 'Done' } : x)))}>{r.status === 'Done' ? 'Reopen' : 'Mark done'}</button></td></tr>
        ))}
      </tbody></table></div>
    </div>
  );
}

// Problems reported from Help, and profile changes (name, phone, address) waiting for approval.
function HelpReports() {
  const { d, update } = useStore();
  const [sp, setSp] = useState(d.students[0]?.id || '');
  const [cloudHr, setCloudHr] = useState<any[]>([]);
  const { cloud } = useStore();
  useEffect(() => { if (cloud.on) client().from('help_reports').select('*').order('created_at', { ascending: false }).limit(100).then((r) => setCloudHr((r.data || []).map((x: any) => ({ id: 'c' + x.id, at: String(x.created_at).slice(0, 16).replace('T', ' '), who: x.who + (x.role === 'guest' ? ' (guest)' : ''), kind: 'Message', text: x.message, status: x.status || 'New', cloud: x.id })))); }, [cloud.on]);
  const hr: any[] = [...cloudHr, ...((d as any).helpReports || [])];
  const cr: any[] = (d as any).changeReqs || [];
  return (
    <div className="dash">
      <div className="dash-h"><div><h1>Help reports and change requests</h1><p>Problems people reported, and profile changes the office must approve.</p></div></div>
      <div className="tbl"><table><thead><tr><th>When</th><th>Who</th><th>Type</th><th>Message</th><th>Status</th><th></th></tr></thead><tbody>
        {hr.length === 0 && <tr><td colSpan={6} className="muted">No reports.</td></tr>}
        {hr.map((r) => <tr key={r.id}><td>{r.at}</td><td>{r.who}</td><td>{r.kind}</td><td>{r.text}</td><td>{r.status}</td><td><button className="btn" style={{ height: 30 }} onClick={() => (r.cloud ? client().from('help_reports').update({ status: r.status === 'Done' ? 'New' : 'Done' }).eq('id', r.cloud).then(() => setCloudHr((l) => l.map((z) => (z.id === r.id ? { ...z, status: z.status === 'Done' ? 'New' : 'Done' } : z)))) : update((x: any) => { const q = x.helpReports.find((z: any) => z.id === r.id); q.status = q.status === 'Done' ? 'New' : 'Done'; }))}>{r.status === 'Done' ? 'Reopen' : 'Mark done'}</button></td></tr>)}
      </tbody></table></div>
      <h2 style={{ margin: '20px 0 8px' }}>Student photos (Super admin only)</h2>
      <div className="toolrow"><select id="sp-stu" className="input" value={sp} onChange={(e) => setSp(e.target.value)} style={{ maxWidth: 320 }}>{d.students.slice(0, 400).map((x) => <option key={x.id} value={x.id}>{x.name} · {x.cls}</option>)}</select>
        <input id="sp-file" type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f && sp) pickPhoto(f, (u) => update((x: any) => { x.students.find((z: any) => z.id === sp).photo = u; }, { area: 'Students', what: 'Set a student photo' })); }} /></div>
      <h2 style={{ margin: '20px 0 8px' }}>Profile change requests</h2>
      <div className="tbl"><table><thead><tr><th>When</th><th>Who</th><th>Field</th><th>New value</th><th>Status</th><th></th></tr></thead><tbody>
        {cr.length === 0 && <tr><td colSpan={6} className="muted">None waiting.</td></tr>}
        {cr.map((r) => <tr key={r.id}><td>{r.at}</td><td>{r.who}</td><td>{r.field}</td><td>{r.value}</td><td>{r.status}</td><td>{r.status === 'Pending' && <><button className="btn btn-pri" style={{ height: 30 }} onClick={() => update((x: any) => { const q = x.changeReqs.find((z: any) => z.id === r.id); q.status = 'Approved'; const m = [...x.staff, ...x.guardians].find((e: any) => e.id === r.by); if (m) m[r.field] = r.value; }, { area: 'Accounts', what: `Approved ${r.field} change for ${r.who}` })}>Approve</button> <button className="btn" style={{ height: 30 }} onClick={() => update((x: any) => { x.changeReqs.find((z: any) => z.id === r.id).status = 'Declined'; })}>Decline</button></>}</td></tr>)}
      </tbody></table></div>
    </div>
  );
}

// Creates and manages real (cloud) logins. Only works while signed in to the cloud as Super admin.
function CloudAccounts() {
  const { d, cloud } = useStore();
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [list, setList] = useState<any[]>([]);
  const [up, setUp] = useState({ login: '', role: 'parent', ref: '', sids: '' });
  const [rs, setRs] = useState({ login: '', pw: '' });
  const load = async () => { const r = await adminCall({ action: 'list' }); if (r.error) setMsg(r.error); else setList(r.profiles || []); };
  useEffect(() => { if (cloud.on) load(); }, [cloud.on]);
  if (!cloud.on) return <div className="dash"><div className="dash-h"><div><h1>Cloud accounts</h1><p>Sign in to the cloud as Super admin (with your own cloud login) to manage real accounts.</p></div></div></div>;
  const createAll = async () => {
    if (pw.length < 8) return setMsg('Choose a starting password of at least 8 characters. People must change it at first sign-in.');
    setBusy(true); setMsg('');
    const g: any[] = (d as any).guardians || [];
    const users = [
      ...d.staff.map((e: any) => ({ login: e.login, name: e.name, title: e.title, role: e.role, ref_id: e.id, house: e.house || null, class_of: e.classOf || null, password: pw })),
      ...g.map((x: any) => ({ login: x.login, name: x.name, title: 'Parent', role: 'parent', ref_id: x.id, student_ids: [x.sid], password: pw })),
      ...studentAccounts(d.students).filter((x: any) => x.status === 'Active').map((x: any) => ({ login: x.login, name: x.name, title: x.title, role: 'student', ref_id: x.id, student_ids: [x.sid], class_of: x.classOf, password: pw })),
    ].filter((u) => u.role !== 'admin' && (cloud.profile?.role === 'admin' || u.role !== 'commissioner'));
    let ok = 0, bad = 0;
    for (let i = 0; i < users.length; i += 25) { const r = await adminCall({ action: 'import', school_id: getSchool(), users: users.slice(i, i + 25) }); (r.results || []).forEach((x: any) => (x.ok ? ok++ : bad++)); if (r.error) { setMsg(r.error); break; } setMsg(`Created ${ok} so far…`); }
    setMsg(`Done. ${ok} accounts ready, ${bad} failed.`); setBusy(false); load();
  };
  const act = async (b: any) => { const r = await adminCall(b); setMsg(r.error || 'Done.'); load(); };
  return (
    <div className="dash">
      <div className="dash-h"><div><h1>Cloud accounts</h1><p>Real logins that work on any phone. Staff, parents and students are created from this school's list.</p></div></div>
      <Panel2 title="Create logins for all staff, parents and students">
        <div className="toolrow"><input id="ca-pw" className="input" type="password" placeholder="Starting password (8+)" value={pw} onChange={(e) => setPw(e.target.value)} style={{ maxWidth: 260 }} /><button id="ca-go" className="btn btn-pri" disabled={busy} onClick={createAll}>{busy ? 'Working…' : 'Create all'}</button></div>
        <p className="muted" style={{ fontSize: 13, marginTop: 6 }}>You choose this password and share it privately. Each person is asked to set their own at first sign-in. Existing accounts are skipped. The Super admin account itself is never created here.</p>
      </Panel2>
      <Panel2 title="Upgrade a guest or change a role">
        <div className="toolrow">
          <select className="input" value={up.login} onChange={(e) => setUp({ ...up, login: e.target.value })} style={{ maxWidth: 260 }}><option value="">Choose a person</option>{list.map((p) => <option key={p.login} value={p.login}>{p.login} · {p.name} ({p.role})</option>)}</select>
          <select className="input" value={up.role} onChange={(e) => setUp({ ...up, role: e.target.value })} style={{ maxWidth: 160 }}>{ROLES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}<option value="admin">Super admin</option><option value="guest">Guest</option></select>
          <input className="input" placeholder="Local ID (staff EM… / parent PG…)" value={up.ref} onChange={(e) => setUp({ ...up, ref: e.target.value })} style={{ maxWidth: 220 }} />
          <input className="input" placeholder="Student IDs for a parent (comma)" value={up.sids} onChange={(e) => setUp({ ...up, sids: e.target.value })} style={{ maxWidth: 240 }} />
          <button className="btn btn-pri" disabled={!up.login} onClick={() => act({ action: 'setrole', login: up.login, role: up.role, ref_id: up.ref || null, student_ids: up.sids.split(',').map((x) => x.trim()).filter(Boolean) })}>Save</button>
        </div>
      </Panel2>
      <Panel2 title="Reset password, lock or close">
        <div className="toolrow">
          <input className="input" placeholder="Login ID" value={rs.login} onChange={(e) => setRs({ ...rs, login: e.target.value })} style={{ maxWidth: 160 }} />
          <input className="input" type="password" placeholder="New temporary password" value={rs.pw} onChange={(e) => setRs({ ...rs, pw: e.target.value })} style={{ maxWidth: 220 }} />
          <button className="btn" disabled={!rs.login || rs.pw.length < 8} onClick={() => act({ action: 'reset', login: rs.login, password: rs.pw })}>Reset</button>
          {['Locked', 'Closed', 'Active'].map((st) => <button key={st} className="btn" disabled={!rs.login} onClick={() => act({ action: 'status', login: rs.login, status: st })}>{st === 'Active' ? 'Reopen' : st === 'Locked' ? 'Lock' : 'Close'}</button>)}
        </div>
      </Panel2>
      {msg && <p style={{ margin: '10px 0' }}>{msg}</p>}
      <div className="tbl"><table><thead><tr><th>Login</th><th>Name</th><th>Role</th><th>Status</th><th>Linked</th></tr></thead><tbody>
        {list.slice(0, 200).map((p) => <tr key={p.login}><td>{p.login}</td><td>{p.name}</td><td>{p.role}</td><td>{p.status}</td><td>{(p.student_ids || []).join(', ') || p.ref_id || ''}</td></tr>)}
      </tbody></table></div>
    </div>
  );
}
function Panel2({ title, children }: { title: string; children: React.ReactNode }) { return <section className="panel" style={{ marginBottom: 12 }}><div className="panel-h"><h2>{title}</h2></div>{children}</section>; }

// Who handles which kind of parent message, and when it escalates to the principal.
function Routing() {
  const { d, update } = useStore();
  const rules: Record<string, { to: string; hours: number }> = (d as any).routing || DEFAULT_ROUTES;
  const msgs: any[] = d.complaints.filter((c: any) => c.fromParent);
  const ageH = (at: string) => { const t = Date.parse(String(at).replace(' ', 'T')); return isNaN(t) ? 0 : (Date.now() - t) / 3600000; };
  const set = (k: string, v: any) => update((x: any) => { x.routing = { ...(x.routing || DEFAULT_ROUTES), [k]: { ...(x.routing || DEFAULT_ROUTES)[k], ...v } }; }, { area: 'Routing', what: `Changed routing for ${k}` });
  return (
    <div className="dash">
      <div className="dash-h"><div><h1>Request routing</h1><p>Where each parent message goes, and when it goes up to the principal if nobody has replied.</p></div></div>
      <div className="tbl"><table><thead><tr><th>Topic</th><th>Goes to</th><th>Escalate after (hours)</th></tr></thead><tbody>
        {Object.entries(rules).map(([k, r]) => <tr key={k}><td>{k}</td><td><select className="input" value={r.to} onChange={(e) => set(k, { to: e.target.value })}>{['principal', 'vp', 'teacher', 'warden', 'office', 'nurse'].map((o) => <option key={o}>{o}</option>)}</select></td><td><input className="input" type="number" min={1} value={r.hours} onChange={(e) => set(k, { hours: +e.target.value || 1 })} style={{ maxWidth: 90 }} /></td></tr>)}
      </tbody></table></div>
      <h2 style={{ margin: '20px 0 8px' }}>Parent messages</h2>
      <div className="tbl"><table><thead><tr><th>When</th><th>Topic</th><th>Handled by</th><th>Status</th></tr></thead><tbody>
        {msgs.length === 0 && <tr><td colSpan={4} className="muted">No parent messages.</td></tr>}
        {msgs.slice(0, 40).map((c: any) => { const esc = c.status === 'New' && c.escalateH && ageH(c.at) > c.escalateH; return <tr key={c.id}><td>{c.at}</td><td>{c.cat}</td><td>{esc ? 'principal (escalated)' : c.route || 'principal'}</td><td>{c.status}</td></tr>; })}
      </tbody></table></div>
    </div>
  );
}
