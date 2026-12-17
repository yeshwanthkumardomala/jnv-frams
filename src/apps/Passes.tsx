'use client';
import { useEffect, useState } from 'react';
import { useStore } from '@/lib/store';
import { useNav } from '@/components/Shell';
import Icon from '@/components/Icon';
import { Avatar, Chip, Empty, Field, Ribbon, StudentPicker, Workspace } from '@/components/ui';
import { HOUSE_COLOR, PASS_REASONS, addDays, fmtStamp, nowStamp, pad, today } from '@/lib/data';
import Scanner from '@/components/Scanner';

const TONE: Record<string, string> = { Requested: 'warn', Approved: 'info', Out: 'warn', Returned: 'ok', Declined: 'muted', Overdue: 'bad' };

export default function Passes() {
  const { d, update, can, stu, emp, activeStudents, showToast, notify } = useStore();
  const { intent, clearIntent } = useNav();
  const [folder, setFolder] = useState('requested');
  const [sel, setSel] = useState<string | null>(null);
  const [compose, setCompose] = useState(false);
  const [q, setQ] = useState('');
  const [scan, setScan] = useState(false);

  useEffect(() => {
    if (intent) {
      if (intent.folder) setFolder(intent.folder);
      if (intent.sel) setSel(intent.sel);
      if (intent.compose) setCompose(true);
      clearIntent();
    }
  }, []);

  const now = nowStamp();
  const view = (p: any) => (p.status === 'Out' && p.ret < now ? 'Overdue' : p.status);
  const match = (p: any, f: string) =>
    f === 'all' ? true : f === 'overdue' ? view(p) === 'Overdue' : f === 'out' ? p.status === 'Out' : p.status.toLowerCase() === f;
  const folders = [
    { id: 'requested', label: 'To approve', icon: 'desk' },
    { id: 'approved', label: 'Approved', icon: 'check' },
    { id: 'out', label: 'Off campus', icon: 'door' },
    { id: 'overdue', label: 'Overdue', icon: 'bell' },
    { id: 'returned', label: 'Returned', icon: 'undo' },
    { id: 'declined', label: 'Declined', icon: 'x' },
    { id: 'all', label: 'All passes', icon: 'folder' },
  ].map((f) => ({ ...f, count: d.passes.filter((p) => match(p, f.id)).length, group: 'Campus passes' }));

  const list = d.passes
    .filter((p) => match(p, folder))
    .filter((p) => !q || `${stu(p.sid)?.name} ${p.id} ${p.reason}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.out.localeCompare(a.out));
  const cur = d.passes.find((p) => p.id === sel);

  const act = (id: string, status: string, what: string) => {
    update(
      (x) => {
        const p = x.passes.find((pp) => pp.id === id);
        p.status = status;
        p.history.push({ at: nowStamp(), what });
      },
      { area: 'Passes', what: `${what} · ${id}` },
    );
    showToast(`${id}: ${what.toLowerCase()}`);
  };

  return (
    <div className="page">
      <Ribbon
        actions={[
          { label: 'Gate scan', icon: 'card', onClick: () => setScan(true), hide: !can('gate') },
          { label: 'New pass', icon: 'plus', primary: true, onClick: () => { setCompose(true); setSel(null); }, hide: !can('requestPass') },
          { label: 'Approve', icon: 'check', onClick: () => cur && act(cur.id, 'Approved', 'Approved'), disabled: !cur || cur.status !== 'Requested', hide: !can('approvePass') },
          { label: 'Decline', icon: 'x', onClick: () => cur && act(cur.id, 'Declined', 'Declined'), disabled: !cur || cur.status !== 'Requested', hide: !can('approvePass') },
          { label: 'Record exit', icon: 'door', onClick: () => cur && act(cur.id, 'Out', 'Left campus'), disabled: !cur || cur.status !== 'Approved', hide: !can('gate') },
          { label: 'Record return', icon: 'undo', onClick: () => cur && act(cur.id, 'Returned', 'Returned'), disabled: !cur || cur.status !== 'Out', hide: !can('gate') },
        ]}
      />
      <Workspace
        folders={folders}
        folder={folder}
        onFolder={(f) => { setFolder(f); setSel(null); setCompose(false); }}
        hasSelection={!!cur || compose}
        onBack={() => { setSel(null); setCompose(false); }}
        listTitle={<>{folders.find((f) => f.id === folder)?.label}<small>{list.length} passes</small></>}
        list={
          <>
            <div className="list-tools">
              <input className="input" placeholder="Filter by student, pass or reason" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            {list.length === 0 ? (
              <Empty icon="passes" title="Nothing here" text="Passes in this folder will appear here." />
            ) : (
              list.map((p) => {
                const s = stu(p.sid);
                const v = view(p);
                return (
                  <button key={p.id} className={`item ${sel === p.id ? 'on' : ''} ${p.status === 'Requested' ? 'unread' : ''}`} onClick={() => { setSel(p.id); setCompose(false); }}>
                    <Avatar name={s?.name} color={HOUSE_COLOR[s?.house]} size={34} />
                    <span style={{ display: 'grid' }}>
                      <span className="it-t">{s?.name}</span>
                      <span className="it-s">{p.reason} · Grade {s?.cls}</span>
                      <span className="it-s">{fmtStamp(p.out)} → {fmtStamp(p.ret)}</span>
                    </span>
                    <span className="it-m">
                      <Chip tone={TONE[v]}>{v === 'Out' ? 'Off campus' : v}</Chip>
                      {p.id}
                    </span>
                  </button>
                );
              })
            )}
          </>
        }
        reading={
          compose ? (
            <NewPass onDone={(id) => { setCompose(false); setFolder('requested'); setSel(id); }} onCancel={() => setCompose(false)} />
          ) : cur ? (
            <PassDetail p={cur} view={view(cur)} act={act} />
          ) : (
            <Empty icon="passes" title="Select a pass" text="Choose a pass from the list to see its details and history." />
          )
        }
      />
      {scan && (
        <Scanner
          title="Gate: scan the student's card"
          people={activeStudents}
          onFound={(st) => {
            const p = d.passes.find((x) => x.sid === st.id && (x.status === 'Approved' || x.status === 'Out'));
            if (!p) { showToast(`${st.name}: no approved pass. Do not let the student leave.`); return; }
            if (p.status === 'Approved') act(p.id, 'Out', 'Left campus'); else act(p.id, 'Returned', 'Returned');
            setSel(p.id); setFolder('all');
          }}
          onClose={() => setScan(false)}
        />
      )}
    </div>
  );
}

  function PassDetail({ p, view, act }: any) {
    const { d, update, can, stu, emp, activeStudents, showToast, notify } = useStore();
    const s = stu(p.sid);
    return (
      <div className="read">
        <div className="read-h">
          <Avatar name={s?.name} color={HOUSE_COLOR[s?.house]} size={52} />
          <div style={{ flex: 1 }}>
            <h2>{s?.name}</h2>
            <p className="read-sub">
              Grade {s?.cls} · {s?.house} house · Room {s?.room} · {p.id}
            </p>
          </div>
          <Chip tone={TONE[view]}>{view === 'Out' ? 'Off campus' : view}</Chip>
        </div>
        <div className="read-actions">
          {can('approvePass') && p.status === 'Requested' && (
            <>
              <button className="btn btn-pri" onClick={() => act(p.id, 'Approved', 'Approved')}><Icon n="check" s={17} /> Approve</button>
              <button className="btn" onClick={() => act(p.id, 'Declined', 'Declined')}>Decline</button>
            </>
          )}
          {can('gate') && p.status === 'Approved' && <button className="btn btn-pri" onClick={() => act(p.id, 'Out', 'Left campus')}><Icon n="door" s={17} /> Record exit</button>}
          {can('gate') && p.status === 'Out' && <button className="btn btn-pri" onClick={() => act(p.id, 'Returned', 'Returned')}><Icon n="undo" s={17} /> Record return</button>}
          {view === 'Overdue' && <Chip tone="bad">Expected back {fmtStamp(p.ret)}</Chip>}
        </div>
        <dl className="kv">
          <div><dt>Reason</dt><dd>{p.reason}</dd></div>
          <div><dt>Leaves</dt><dd>{fmtStamp(p.out)}</dd></div>
          <div><dt>Returns by</dt><dd>{fmtStamp(p.ret)}</dd></div>
          <div><dt>Escort</dt><dd>{p.escort} ({p.relation})</dd></div>
          <div><dt>Escort phone</dt><dd>{s?.phone}</dd></div>
          <div><dt>Requested by</dt><dd>{emp(p.requestedBy)?.name}</dd></div>
        </dl>
        <div className="sect">
          <h3>Gate check</h3>
          <p className="muted" style={{ fontSize: 14 }}>
            The gate desk matches the escort against the guardian on record before recording an exit. Guardian on record: <b>{s?.guardian}</b> ({s?.relation}).
          </p>
          <div className="toolrow" style={{ marginTop: 12, gap: 16 }}>
            <span style={{ display: 'grid', justifyItems: 'center', gap: 4 }}><Avatar name={s?.name} src={s?.photo} size={64} color={HOUSE_COLOR[s?.house]} /><small className="muted">Student</small></span>
            <span style={{ display: 'grid', justifyItems: 'center', gap: 4 }}><Avatar name={s?.guardian} src={s?.guardianPhoto} size={64} color="var(--ink-3)" /><small className="muted">Guardian on record</small></span>
            {!s?.guardianPhoto && <small className="muted" style={{ maxWidth: 240 }}>No guardian photo yet. The office can add one in People.</small>}
          </div>
        </div>
        <div className="sect">
          <h3>History</h3>
          <ul className="timeline">
            {p.history.map((h: any, i: number) => (
              <li key={i}>
                {h.what}
                <small>{fmtStamp(h.at)}</small>
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  function NewPass({ onDone, onCancel }: any) {
    const { d, update, can, stu, emp, activeStudents, showToast, notify } = useStore();
    const T = today();
    const [sid, setSid] = useState('');
    const [f, setF] = useState({ reason: PASS_REASONS[0], outD: addDays(T, 1), outT: '09:00', retD: addDays(T, 1), retT: '17:00', escort: '', relation: 'Father' });
    const s = stu(sid);
    const [err, setErr] = useState('');
    const set = (k: string, v: string) => setF((o) => ({ ...o, [k]: v }));
    const submit = (e: any) => {
      e.preventDefault();
      if (!sid) return setErr('Choose a student.');
      if (`${f.retD}T${f.retT}` <= `${f.outD}T${f.outT}`) return setErr('Return time must be after the exit time.');
      const id = `CP-${pad(d.passes.length + 1, 4)}`;
      update(
        (x) => {
          x.passes.push({ id, sid, reason: f.reason, out: `${f.outD}T${f.outT}`, ret: `${f.retD}T${f.retT}`, escort: f.escort || s.guardian, relation: f.relation, status: 'Requested', requestedBy: x.roleUser.principal, created: nowStamp(), history: [{ at: nowStamp(), what: 'Requested' }] });
        },
        { area: 'Passes', what: `Requested ${id}` },
      );
      notify(`New campus pass ${id} waiting for approval`, ['principal', 'vp', 'office', 'warden', 'gate']);
      showToast(`${id} sent for approval`);
      onDone(id);
    };
    return (
      <form className="read" onSubmit={submit}>
        <div className="read-h">
          <div>
            <h2>New campus pass</h2>
            <p className="read-sub">The principal approves it; the gate desk records the exit and return.</p>
          </div>
        </div>
        <div className="form">
          <Field label="Student" wide>
            <StudentPicker students={activeStudents} value={sid} onChange={(v) => { setSid(v); const st = stu(v); if (st) setF((o) => ({ ...o, escort: st.guardian, relation: st.relation })); }} />
          </Field>
          <Field label="Reason">
            <select id="np-reason" className="input" value={f.reason} onChange={(e) => set('reason', e.target.value)}>
              {PASS_REASONS.map((r) => <option key={r}>{r}</option>)}
            </select>
          </Field>
          <Field label="Escort relation">
            <select id="np-rel" className="input" value={f.relation} onChange={(e) => set('relation', e.target.value)}>
              {['Father', 'Mother', 'Guardian', 'Staff escort'].map((r) => <option key={r}>{r}</option>)}
            </select>
          </Field>
          <Field label="Leaves on"><input id="np-od" type="date" className="input" value={f.outD} onChange={(e) => set('outD', e.target.value)} /></Field>
          <Field label="At"><input id="np-ot" type="time" className="input" value={f.outT} onChange={(e) => set('outT', e.target.value)} /></Field>
          <Field label="Returns on"><input id="np-rd" type="date" className="input" value={f.retD} onChange={(e) => set('retD', e.target.value)} /></Field>
          <Field label="By"><input id="np-rt" type="time" className="input" value={f.retT} onChange={(e) => set('retT', e.target.value)} /></Field>
          <Field label="Escort name" wide><input id="np-esc" className="input" value={f.escort} onChange={(e) => set('escort', e.target.value)} placeholder="Filled from the guardian on record" /></Field>
          {err && <p style={{ color: 'var(--bad)', gridColumn: '1/-1', fontSize: 14 }}>{err}</p>}
          <div className="form-actions">
            <button type="button" className="btn" onClick={onCancel}>Cancel</button>
            <button type="submit" className="btn btn-pri">Send for approval</button>
          </div>
        </div>
      </form>
    );
  }
