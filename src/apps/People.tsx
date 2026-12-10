'use client';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useStore } from '@/lib/store';
import { useNav } from '@/components/Shell';
import Icon from '@/components/Icon';
import { Avatar, Chip, Empty, Field, House, Ribbon, Workspace } from '@/components/ui';
import { CLASSES, HOUSES, HOUSE_COLOR, STUDENT_STATUSES, cardToken, fmtDate, fmtStamp, pad, today } from '@/lib/data';
import IdCard from '@/components/IdCard';
import ImportDialog from '@/components/ImportDialog';
import { downloadXlsx } from '@/lib/io';
import { readPhoto } from '@/components/ui';

export default function People() {
  const { d, update, can, stu, emp, activeStudents, status, showToast } = useStore();
  const { intent, clearIntent, go } = useNav();
  const [folder, setFolder] = useState('students');
  const [sel, setSel] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [house, setHouse] = useState('');
  const [gender, setGender] = useState('');
  const [sec, setSec] = useState('');
  const [adding, setAdding] = useState(false);
  const [stStatus, setStStatus] = useState('Active');
  const [importing, setImporting] = useState<null | 'students' | 'staff'>(null);

  useEffect(() => {
    if (intent) {
      if (intent.folder) setFolder(intent.folder);
      if (intent.sel) setSel(intent.sel);
      if (intent.import) setImporting(intent.import);
      clearIntent();
    }
  }, []);

  const isStaff = folder.startsWith('staff') || folder.startsWith('area:');
  const areas = Array.from(new Set(d.staff.map((e) => e.area)));
  const folders = [
    { id: 'students', label: 'All students', icon: 'people', count: activeStudents.length, group: 'Students' },
    ...['6', '7', '8', '9', '10', '11', '12'].map((g) => ({ id: 'grade:' + g, label: `Grade ${g}`, icon: 'folder', group: 'Students' })),
    { id: 'staff', label: 'All staff', icon: 'card', count: d.staff.length, group: 'Staff' },
    ...areas.map((a) => ({ id: 'area:' + a, label: a, icon: 'folder', group: 'Staff' })),
  ];

  const ql = q.toLowerCase();
  const list = isStaff
    ? d.staff.filter((e) => (folder === 'staff' || e.area === folder.slice(5)) && (!q || (e.name + e.title + e.id).toLowerCase().includes(ql)))
    : d.students
        .filter((s) => (!stStatus || s.status === stStatus))
        .filter((s) => (folder === 'students' || s.cls.slice(0, -1) === folder.slice(6)) && (!house || s.house === house) && (!gender || s.gender === gender) && (!sec || s.cls.endsWith(sec)) && (!q || (s.name + s.id + s.cls).toLowerCase().includes(ql)))
        .sort((a, b) => a.cls.localeCompare(b.cls, undefined, { numeric: true }) || a.roll - b.roll);
  const shown = list.slice(0, 120);
  const cur = sel ? stu(sel) || emp(sel) : null;

  return (
    <div className="page">
      <Ribbon
        actions={[
          { label: 'Add student', icon: 'plus', primary: true, onClick: () => { setAdding(true); setSel(null); setFolder('students'); }, hide: !can('editPeople') },
          { label: isStaff ? 'Import staff' : 'Import students', icon: 'plus', onClick: () => setImporting(isStaff ? 'staff' : 'students'), hide: !can('editPeople') },
          { label: 'Export', icon: 'reports', onClick: () => isStaff
              ? downloadXlsx('jnvrr-staff.xlsx', [{ name: 'Staff', rows: [['Staff ID', 'Name', 'Designation', 'Area', 'House'], ...d.staff.map((e) => [e.login, e.name, e.title, e.area, e.house || ''])] }])
              : downloadXlsx('jnvrr-students.xlsx', [{ name: 'Students', rows: [['ID', 'Name', 'Grade', 'Roll', 'House', 'Room', 'Status'], ...list.map((s) => [s.id, s.name, s.cls, s.roll, s.house, s.room, s.status])] }]) },
          { label: 'New pass', icon: 'passes', disabled: !cur || isStaff, onClick: () => go('passes', { compose: true }), hide: !can('requestPass') },
          { label: 'Health room', icon: 'health', disabled: !cur || isStaff, onClick: () => go('health', { sel: cur.id }), hide: !can('health') },
        ]}
      />
      {importing && <ImportDialog kind={importing} onClose={() => setImporting(null)} />}
      <Workspace
        folders={folders}
        folder={folder}
        onFolder={(f) => { setFolder(f); setSel(null); setAdding(false); }}
        hasSelection={!!cur || adding}
        onBack={() => { setSel(null); setAdding(false); }}
        listTitle={<>{folders.find((f) => f.id === folder)?.label}<small>{list.length} {isStaff ? 'staff' : `students · ${list.filter((x: any) => x.gender === 'M').length} boys, ${list.filter((x: any) => x.gender === 'F').length} girls`}</small></>}
        list={
          <>
            <div className="list-tools">
              <input className="input" placeholder={isStaff ? 'Search staff' : 'Search name, ID or grade'} value={q} onChange={(e) => setQ(e.target.value)} />
              {!isStaff && (
                <select value={house} onChange={(e) => setHouse(e.target.value)} aria-label="House">
                  <option value="">All houses</option>
                  {HOUSES.map((h) => <option key={h}>{h}</option>)}
                </select>
              )}
              {!isStaff && (
                <select value={gender} onChange={(e) => setGender(e.target.value)} aria-label="Gender">
                  <option value="">Boys and girls</option><option value="M">Boys</option><option value="F">Girls</option>
                </select>
              )}
              {!isStaff && (
                <select value={sec} onChange={(e) => setSec(e.target.value)} aria-label="Section">
                  <option value="">All sections</option><option value="A">Section A</option><option value="B">Section B</option>
                </select>
              )}
              {!isStaff && (
                <select value={stStatus} onChange={(e) => setStStatus(e.target.value)} aria-label="Status">
                  <option value="">All statuses</option>
                  {STUDENT_STATUSES.map((t) => <option key={t}>{t}</option>)}
                </select>
              )}
            </div>
            {shown.length === 0 && <Empty icon="people" title="No matches" text="Try a different name or folder." />}
            {shown.map((p: any) => (
              <button key={p.id} className={`item ${sel === p.id ? 'on' : ''}`} onClick={() => { setSel(p.id); setAdding(false); }}>
                <Avatar name={p.name} src={p.photo} color={p.house ? HOUSE_COLOR[p.house] : undefined} size={34} />
                <span style={{ display: 'grid' }}>
                  <span className="it-t">{p.name}</span>
                  <span className="it-s">{isStaff ? p.title : `${p.cls} · Roll ${p.roll} · ${p.gender === "F" ? "Girl" : "Boy"} · ${p.house}`}</span>
                </span>
                <span className="it-m">
                  {isStaff ? p.login : <Chip tone={status(p.id).tone}>{status(p.id).label}</Chip>}
                </span>
              </button>
            ))}
            {list.length > shown.length && <p className="muted pad" style={{ fontSize: 13 }}>Showing 120 of {list.length}. Narrow by grade or search.</p>}
          </>
        }
        reading={adding ? <AddStudent onDone={(id: string) => { setAdding(false); setSel(id); }} onCancel={() => setAdding(false)} /> : !cur ? <Empty icon="people" title="Select a person" text="Profiles open here with their ID card and recent activity." /> : cur.cls ? <StudentCard s={cur} /> : <StaffCard e={cur} />}
      />
    </div>
  );
}

function QR({ seed }: { seed: string }) {
  const n = 21;
  const cells: React.ReactElement[] = [];
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  const finder = (x: number, y: number) => x < 7 && y < 7;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const inF = finder(x, y) || finder(n - 1 - x, y) || finder(x, n - 1 - y);
      let on: boolean;
      if (inF) {
        const fx = x < 7 ? x : n - 1 - x, fy = y < 7 ? y : n - 1 - y;
        on = fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4);
      } else {
        h = (h * 1103515245 + 12345) >>> 0;
        on = (h >>> 16) % 2 === 0;
      }
      if (on) cells.push(<rect key={x + '-' + y} x={x} y={y} width="1" height="1" />);
    }
  return (
    <svg viewBox={`-1 -1 ${n + 2} ${n + 2}`} className="idc-qr" aria-label="Card verification code (sample)">
      <rect x="-1" y="-1" width={n + 2} height={n + 2} fill="#fff" />
      <g fill="#14201b">{cells}</g>
    </svg>
  );
}

function StudentCard({ s }: { s: any }) {
  const { d, update, can, status, showToast } = useStore();
  const { go } = useNav();
  const [token, setToken] = useState('');
  useEffect(() => {
    cardToken(s.id).then(setToken).catch(() => setToken(''));
  }, [s.id]);
  const st = status(s.id);
  const cardStatus = d.cards[s.id] || 'Not issued';
  let p = 0, t = 0;
  Object.entries(d.att).forEach(([k, v]: any) => { if (k.startsWith(s.cls + '|') && v.marks[s.id]) { t++; if (v.marks[s.id] !== 'A') p++; } });
  const pct = t ? Math.round((p / t) * 100) : 100;
  const passes = d.passes.filter((x) => x.sid === s.id);
  const visits = d.health.filter((x) => x.sid === s.id);
  const setCard = (v: string) => { update((x) => { x.cards[s.id] = v; }, { area: 'People', what: `Card ${v.toLowerCase()} · ${s.id}` }); showToast(`Card marked ${v.toLowerCase()}`); };

  return (
    <div className="read">
      <div className="read-h">
        <Avatar name={s.name} src={s.photo} color={HOUSE_COLOR[s.house]} size={56} />
        <div style={{ flex: 1 }}>
          <h2>{s.name}</h2>
          <p className="read-sub">{s.id} · Class {s.cls.slice(0, -1)}, section {s.cls.slice(-1)} · Roll {s.roll} · {s.gender === 'F' ? 'Girl' : 'Boy'} · <House h={s.house} /></p>
        </div>
        <Chip tone={st.tone}>{st.label}</Chip>
      </div>
      <dl className="kv">
        <div><dt>Date of birth</dt><dd>{fmtDate(s.dob)} {s.dob.slice(0, 4)}</dd></div>
        <div><dt>Gender</dt><dd>{s.gender === 'F' ? 'Female' : 'Male'}</dd></div>
        <div><dt>Room</dt><dd>{s.room}</dd></div>
        <div><dt>Blood group</dt><dd>{s.blood}</dd></div>
        <div><dt>Guardian</dt><dd>{s.guardian} ({s.relation})</dd></div>
        <div><dt>Guardian phone</dt><dd>{s.phone}</dd></div>
        <div><dt>Attendance, 10 days</dt><dd>{pct}%</dd></div>
      </dl>

      <div className="sect">
        <h3>Photos and status</h3>
        <div className="toolrow" style={{ gap: 18, alignItems: 'flex-start' }}>
          <div style={{ display: 'grid', gap: 6, justifyItems: 'center' }}>
            <Avatar name={s.name} src={s.photo} size={72} color={HOUSE_COLOR[s.house]} />
            <small className="muted">Student</small>
            {can('editPeople') && <label className="link" style={{ cursor: 'pointer' }}>{s.photo ? 'Change' : 'Add photo'}<input type="file" accept="image/*" capture="user" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; const u = await readPhoto(f, 320); update((x) => { x.students.find((v) => v.id === s.id).photo = u; }, { area: 'People', what: `Photo updated · ${s.id}` }); }} /></label>}
          </div>
          <div style={{ display: 'grid', gap: 6, justifyItems: 'center' }}>
            <Avatar name={s.guardian} src={s.guardianPhoto} size={72} color="var(--ink-3)" />
            <small className="muted">Guardian · {s.relation}</small>
            {can('editPeople') && <label className="link" style={{ cursor: 'pointer' }}>{s.guardianPhoto ? 'Change' : 'Add photo'}<input type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; const u = await readPhoto(f, 320); update((x) => { x.students.find((v) => v.id === s.id).guardianPhoto = u; }, { area: 'People', what: `Guardian photo updated · ${s.id}` }); }} /></label>}
          </div>
          <label className="field" style={{ minWidth: 180 }}>
            <span>Record status</span>
            <select className="input" value={s.status} disabled={!can('editPeople')} onChange={(e) => { const v = e.target.value; update((x) => { x.students.find((st) => st.id === s.id).status = v; }, { area: 'People', what: `Status ${v} · ${s.id}` }); showToast(`Status set to ${v}`); }}>
              {STUDENT_STATUSES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
        </div>
        <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>The guardian photo appears at the gate so the chowkidar can check who is collecting the student.</p>
      </div>

      <div className="sect">
        <h3>ID card</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 18, alignItems: 'start' }}>
          <IdCard person={s} school={d.school.name} year={d.school.year} template={(d as any).cardTemplate || 'classic'} />
          <div style={{ display: 'grid', gap: 10 }}>
            <div className="toolrow">
              <span className="muted" style={{ fontSize: 14 }}>Status</span>
              <Chip tone={cardStatus === 'Issued' ? 'ok' : cardStatus === 'Lost' || cardStatus === 'Revoked' ? 'bad' : 'warn'}>{cardStatus}</Chip>
            </div>
            <div>
              <div className="muted" style={{ fontSize: 13, marginBottom: 4 }}>Verification token (SHA-256, first 32 characters are in the QR)</div>
              <div className="token">{token || 'Computing…'}</div>
              <p className="muted" style={{ fontSize: 12.5, marginTop: 6 }}>The QR holds only this token. A scanner looks it up; no personal details are readable from the card.</p>
            </div>
            {can('editPeople') && (
              <div className="toolrow">
                {cardStatus !== 'Issued' && <button className="btn btn-pri" onClick={() => setCard('Issued')}>Issue card</button>}
                {cardStatus === 'Issued' && <button className="btn" onClick={() => setCard('Lost')}>Report lost</button>}
                {cardStatus !== 'Revoked' && <button className="btn" onClick={() => setCard('Revoked')}>Revoke</button>}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="sect">
        <h3>Activity</h3>
        {passes.length + visits.length === 0 ? (
          <p className="muted">No passes or health room visits.</p>
        ) : (
          <ul className="timeline">
            {[...passes.map((x) => ({ at: x.out, what: `Campus pass · ${x.reason} · ${x.status}` })), ...visits.map((x) => ({ at: x.in, what: `Health room · ${x.note}` }))]
              .sort((a, b) => b.at.localeCompare(a.at))
              .map((a, i) => <li key={i}>{a.what}<small>{fmtStamp(a.at)}</small></li>)}
          </ul>
        )}
      </div>
    </div>
  );
}

function StaffCard({ e }: { e: any }) {
  const { d } = useStore();
  const T = today();
  const att = d.staffAtt[T]?.[e.id];
  const leaves = d.leaves.filter((l) => l.eid === e.id);
  return (
    <div className="read">
      <div className="read-h">
        <Avatar name={e.name} color={e.house ? HOUSE_COLOR[e.house] : undefined} size={56} />
        <div style={{ flex: 1 }}>
          <h2>{e.name}</h2>
          <p className="read-sub">{e.title} · Staff ID {e.login}</p>
        </div>
        <Chip tone={att === 'P' ? 'ok' : att === 'Leave' ? 'warn' : att === 'Duty' ? 'info' : 'muted'}>{att === 'P' ? 'Present today' : att || 'Not marked'}</Chip>
      </div>
      <dl className="kv">
        <div><dt>Area</dt><dd>{e.area}</dd></div>
        <div><dt>Class teacher of</dt><dd>{e.classOf ? `Grade ${e.classOf}` : '—'}</dd></div>
        <div><dt>House</dt><dd>{e.house || '—'}</dd></div>
        <div><dt>Phone</dt><dd>{e.phone || 'Added with the secure backend'}</dd></div>
        <div><dt>Email</dt><dd>{e.email || 'Added with the secure backend'}</dd></div>
        <div><dt>Joined</dt><dd>{fmtDate(e.joined)} {e.joined.slice(0, 4)}</dd></div>
      </dl>
      <div className="sect">
        <h3>Leave</h3>
        {leaves.length === 0 ? <p className="muted">No leave on record.</p> : (
          <ul className="timeline">{leaves.map((l) => <li key={l.id}>{l.type} · {l.status}<small>{fmtDate(l.from)} – {fmtDate(l.to)} · {l.reason}</small></li>)}</ul>
        )}
      </div>
    </div>
  );
}

function AddStudent({ onDone, onCancel }: any) {
  const { d, update, showToast } = useStore();
  const [f, setF] = useState({ name: '', cls: '6A', gender: 'M', house: 'Aravali', room: 'N-101', dob: '2015-01-01', blood: 'O+', guardian: '', relation: 'Father', phone: '' });
  const set = (k: string, v: string) => setF((o) => ({ ...o, [k]: v }));
  return (
    <form className="read" onSubmit={(e) => {
      e.preventDefault();
      if (!f.name.trim() || !f.guardian.trim()) return showToast('Name and guardian are required');
      const id = `ST${pad(d.students.length + 1, 4)}`;
      const roll = d.students.filter((s) => s.cls === f.cls).length + 1;
      update((x) => { x.students.push({ id, ...f, roll, status: 'Active', joined: today() }); x.cards[id] = 'Draft'; }, { area: 'People', what: `Added student ${id}` });
      showToast(`${f.name} added`);
      onDone(id);
    }}>
      <h2 style={{ marginBottom: 16 }}>Add student</h2>
      <div className="form">
        <Field label="Full name" wide><input id="as-name" className="input" value={f.name} onChange={(e) => set('name', e.target.value)} /></Field>
        <Field label="Grade"><select id="as-cls" className="input" value={f.cls} onChange={(e) => set('cls', e.target.value)}>{CLASSES.map((c) => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Gender"><select id="as-gender" className="input" value={f.gender} onChange={(e) => set('gender', e.target.value)}><option value="M">Boy</option><option value="F">Girl</option></select></Field>
        <Field label="House"><select id="as-house" className="input" value={f.house} onChange={(e) => set('house', e.target.value)}>{HOUSES.map((h) => <option key={h}>{h}</option>)}</select></Field>
        <Field label="Room"><input id="as-room" className="input" value={f.room} onChange={(e) => set('room', e.target.value)} /></Field>
        <Field label="Date of birth"><input id="as-dob" type="date" className="input" value={f.dob} onChange={(e) => set('dob', e.target.value)} /></Field>
        <Field label="Blood group"><select id="as-blood" className="input" value={f.blood} onChange={(e) => set('blood', e.target.value)}>{['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((b) => <option key={b}>{b}</option>)}</select></Field>
        <Field label="Relation"><select id="as-rel" className="input" value={f.relation} onChange={(e) => set('relation', e.target.value)}>{['Father', 'Mother', 'Guardian'].map((b) => <option key={b}>{b}</option>)}</select></Field>
        <Field label="Guardian name"><input id="as-guard" className="input" value={f.guardian} onChange={(e) => set('guardian', e.target.value)} /></Field>
        <Field label="Guardian phone"><input id="as-phone" className="input" value={f.phone} onChange={(e) => set('phone', e.target.value)} placeholder="+91" /></Field>
        <div className="form-actions">
          <button type="button" className="btn" onClick={onCancel}>Cancel</button>
          <button className="btn btn-pri">Add student</button>
        </div>
      </div>
    </form>
  );
}
