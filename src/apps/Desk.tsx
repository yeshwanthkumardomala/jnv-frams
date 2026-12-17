'use client';
import { useEffect, useState } from 'react';
import { useStore } from '@/lib/store';
import { useNav } from '@/components/Shell';
import Icon from '@/components/Icon';
import { Avatar, Chip, Empty, Field, Ribbon, Workspace } from '@/components/ui';
import { HOUSE_COLOR, fmtDay, fmtStamp, nowStamp, today, pad } from '@/lib/data';

// One inbox for everything that needs a person's decision or attention.
export default function Desk() {
  const { d, update, can, stu, emp, me, role, showToast, attest, notify } = useStore();
  const [range, setRange] = useState('all');
  const [pw, setPw] = useState('');
  const [pwErr, setPwErr] = useState('');
  const { intent, clearIntent, go } = useNav();
  const [folder, setFolder] = useState('action');
  const [sel, setSel] = useState<string | null>(null);
  const [compose, setCompose] = useState(false);

  useEffect(() => {
    if (intent?.folder) setFolder(intent.folder);
    if (intent?.compose) setCompose(true);
    if (intent) clearIntent();
  }, []);

  const action: any[] = [
    ...(can('approvePass') ? d.passes.filter((p) => p.status === 'Requested').map((p) => ({ key: 'p:' + p.id, kind: 'pass', at: p.created, title: `Campus pass · ${stu(p.sid)?.name}`, sub: `${p.reason} · ${fmtStamp(p.out)} → ${fmtStamp(p.ret)}`, ref: p })) : []),
    ...(can('approveLeave') ? d.leaves.filter((l) => l.status === 'Pending').map((l) => ({ key: 'l:' + l.id, kind: 'leave', at: l.from + 'T08:00', title: `Leave · ${emp(l.eid)?.name}`, sub: `${l.type} · ${fmtDay(l.from)}${l.to !== l.from ? ' – ' + fmtDay(l.to) : ''}`, ref: l })) : []),
    ...(can('ackDuty') ? Object.entries(d.duty).filter(([, v]: any) => v.status === 'Submitted').map(([date, v]: any) => ({ key: 'm:' + date, kind: 'duty', at: date + 'T22:00', title: `MOD register · ${fmtDay(date)}`, sub: `Submitted by ${emp(v.officer)?.name}`, ref: { date, ...v } })) : []),
  ].sort((a, b) => b.at.localeCompare(a.at));
  const inRange = (date: string) => {
    const T = today();
    const days = (Date.parse(T) - Date.parse(date)) / 864e5;
    if (range === '10') return days <= 10;
    if (range === 'month') return date.slice(0, 7) === T.slice(0, 7);
    if (range === 'prev') { const t = new Date(T); t.setDate(0); return date.slice(0, 7) === `${t.getFullYear()}-${pad(t.getMonth() + 1)}`; }
    if (range === 'older') { const t = new Date(T); t.setDate(0); return date.slice(0, 7) < `${t.getFullYear()}-${pad(t.getMonth() + 1)}`; }
    return true;
  };
  const notices = d.notices.filter((n) => inRange(n.date)).map((n) => ({ key: 'n:' + n.id, kind: 'notice', at: n.date + 'T09:00', title: (n.confirm ? '🔒 ' : '') + n.title, sub: `${emp(n.by)?.name} · ${n.audience}`, unread: !n.reads.includes(me?.id), ref: n }));
  const updates = d.notifs.filter((n: any) => !n.roles || n.roles.includes(role) || role === 'admin' || role === 'schooladmin').map((n) => ({ key: 'u:' + n.id, kind: 'update', at: n.at, title: n.text, sub: fmtStamp(n.at), unread: !n.read, ref: n }));
  const done = [
    ...d.passes.filter((p) => ['Approved', 'Declined', 'Out', 'Returned'].includes(p.status)).map((p) => ({ key: 'p:' + p.id, kind: 'pass', at: p.history[p.history.length - 1].at, title: `Campus pass · ${stu(p.sid)?.name}`, sub: `${p.status} · ${p.reason}`, ref: p })),
    ...d.leaves.filter((l) => l.status !== 'Pending').map((l) => ({ key: 'l:' + l.id, kind: 'leave', at: l.from + 'T08:00', title: `Leave · ${emp(l.eid)?.name}`, sub: `${l.status} · ${l.type}`, ref: l })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  const sets: Record<string, any[]> = { action, notices, updates, done };
  const folders = [
    { id: 'action', label: 'Needs my decision', icon: 'desk', count: action.length, group: 'Desk' },
    { id: 'notices', label: 'Notices', icon: 'bell', count: notices.filter((n) => n.unread).length, group: 'Desk' },
    { id: 'updates', label: 'Updates', icon: 'dot', count: updates.filter((n) => n.unread).length, group: 'Desk' },
    { id: 'done', label: 'Decided', icon: 'check', group: 'Desk' },
  ];
  const items = sets[folder] || [];
  const cur = items.find((i) => i.key === sel);

  const decidePass = (id: string, status: string) => {
    update((x) => { const p = x.passes.find((pp) => pp.id === id); p.status = status; p.history.push({ at: nowStamp(), what: status }); }, { area: 'Passes', what: `${status} · ${id}` });
    showToast(`Pass ${status.toLowerCase()}`);
    setSel(null);
  };
  const decideLeave = (id: string, status: string) => {
    update((x) => { x.leaves.find((l) => l.id === id).status = status; }, { area: 'Staff', what: `Leave ${status.toLowerCase()} · ${id}` });
    showToast(`Leave ${status.toLowerCase()}`);
    setSel(null);
  };
  const signDuty = (date: string) => {
    update((x) => { x.duty[date].status = 'Signed off'; x.duty[date].signedBy = x.roleUser.principal; }, { area: 'Duty log', what: `Signed off duty log · ${date}` });
    showToast('Duty log signed off');
    setSel(null);
  };
  const ack = (id: string, confirmed = false) => {
    update((x) => { const n = x.notices.find((nn) => nn.id === id); if (!n.reads.includes(me.id)) n.reads.push(me.id); (n.acks ||= {})[me.id] = nowStamp() + (confirmed ? '|pw' : ''); }, { area: 'Notices', what: `${confirmed ? 'Confirmed with password' : 'Acknowledged'} ${id}` });
    setPw(''); setPwErr('');
  };
  const confirmAck = (id: string) => {
    if (!attest(pw)) return setPwErr('Wrong password.');
    ack(id, true);
    showToast('Confirmed');
  };

  useEffect(() => {
    if (cur?.kind === 'update' && cur.unread) update((x) => { x.notifs.find((n) => n.id === cur.ref.id).read = true; });
  }, [sel]);

  return (
    <div className="page">
      <Ribbon
        actions={[
          { label: 'New notice', icon: 'plus', primary: true, onClick: () => { setCompose(true); setSel(null); setFolder('notices'); }, hide: !can('notices') },
          { label: 'Approve', icon: 'check', disabled: !cur || !['pass', 'leave'].includes(cur.kind) || folder !== 'action', onClick: () => cur.kind === 'pass' ? decidePass(cur.ref.id, 'Approved') : decideLeave(cur.ref.id, 'Approved') },
          { label: 'Decline', icon: 'x', disabled: !cur || !['pass', 'leave'].includes(cur.kind) || folder !== 'action', onClick: () => cur.kind === 'pass' ? decidePass(cur.ref.id, 'Declined') : decideLeave(cur.ref.id, 'Declined') },
          { label: 'Mark all read', icon: 'check', onClick: () => update((x) => { x.notifs.forEach((n) => (n.read = true)); x.notices.forEach((n) => { if (!n.reads.includes(me.id)) n.reads.push(me.id); }); }) },
        ]}
      />
      <Workspace
        folders={folders}
        folder={folder}
        onFolder={(f) => { setFolder(f); setSel(null); setCompose(false); }}
        hasSelection={!!cur || compose}
        onBack={() => { setSel(null); setCompose(false); }}
        listTitle={<>{folders.find((f) => f.id === folder)?.label}<small>{items.length} items</small></>}
        listTools={folder === 'notices' ? (
          <select value={range} onChange={(e) => setRange(e.target.value)} aria-label="Date range" style={{ height: 34 }}>
            <option value="all">All notices</option><option value="10">Last 10 days</option><option value="month">This month</option><option value="prev">Previous month</option><option value="older">Older</option>
          </select>
        ) : undefined}
        list={
          items.length === 0 ? (
            <Empty icon="desk" title="You're all caught up" text="New requests and notices land here." />
          ) : (
            items.map((i) => (
              <button key={i.key} className={`item ${sel === i.key ? 'on' : ''} ${i.unread || folder === 'action' ? 'unread' : ''}`} onClick={() => { setSel(i.key); setCompose(false); }}>
                <span className="avatar" style={{ width: 34, height: 34, background: i.kind === 'pass' ? 'var(--accent)' : i.kind === 'leave' ? 'var(--info)' : i.kind === 'duty' ? '#6b5bb5' : 'var(--brand)' }}>
                  <Icon n={i.kind === 'pass' ? 'passes' : i.kind === 'leave' ? 'calendar' : i.kind === 'duty' ? 'dutylog' : 'bell'} s={17} />
                </span>
                <span style={{ display: 'grid' }}>
                  <span className="it-t">{i.title}</span>
                  <span className="it-s">{i.sub}</span>
                </span>
                <span className="it-m">{fmtStamp(i.at).split(',')[0]}</span>
              </button>
            ))
          )
        }
        reading={
          compose ? (
            <NoticeForm onDone={(id: string) => { setCompose(false); setSel('n:' + id); }} onCancel={() => setCompose(false)} />
          ) : !cur ? (
            <Empty icon="desk" title="Select an item" text="Requests open here with everything you need to decide." />
          ) : cur.kind === 'pass' ? (
            <div className="read">
              <div className="read-h">
                <Avatar name={stu(cur.ref.sid)?.name} color={HOUSE_COLOR[stu(cur.ref.sid)?.house]} size={50} />
                <div style={{ flex: 1 }}>
                  <h2>Campus pass for {stu(cur.ref.sid)?.name}</h2>
                  <p className="read-sub">Grade {stu(cur.ref.sid)?.cls} · {stu(cur.ref.sid)?.house} house · requested by {emp(cur.ref.requestedBy)?.name}</p>
                </div>
                <Chip tone={cur.ref.status === 'Requested' ? 'warn' : 'muted'}>{cur.ref.status}</Chip>
              </div>
              {cur.ref.status === 'Requested' && (
                <div className="read-actions">
                  <button className="btn btn-pri" onClick={() => decidePass(cur.ref.id, 'Approved')}><Icon n="check" s={17} /> Approve</button>
                  <button className="btn" onClick={() => decidePass(cur.ref.id, 'Declined')}>Decline</button>
                  <button className="btn" onClick={() => go('passes', { sel: cur.ref.id, folder: 'all' })}>Open in Passes</button>
                </div>
              )}
              <dl className="kv">
                <div><dt>Reason</dt><dd>{cur.ref.reason}</dd></div>
                <div><dt>Leaves</dt><dd>{fmtStamp(cur.ref.out)}</dd></div>
                <div><dt>Returns by</dt><dd>{fmtStamp(cur.ref.ret)}</dd></div>
                <div><dt>Escort</dt><dd>{cur.ref.escort} ({cur.ref.relation})</dd></div>
                <div><dt>Passes this term</dt><dd>{d.passes.filter((p) => p.sid === cur.ref.sid).length}</dd></div>
                <div><dt>Attendance, last 10 days</dt><dd>{attPct(d, stu(cur.ref.sid))}%</dd></div>
              </dl>
            </div>
          ) : cur.kind === 'leave' ? (
            <div className="read">
              <div className="read-h">
                <Avatar name={emp(cur.ref.eid)?.name} size={50} />
                <div style={{ flex: 1 }}>
                  <h2>{cur.ref.type} leave · {emp(cur.ref.eid)?.name}</h2>
                  <p className="read-sub">{emp(cur.ref.eid)?.title}</p>
                </div>
                <Chip tone={cur.ref.status === 'Pending' ? 'warn' : cur.ref.status === 'Approved' ? 'ok' : 'muted'}>{cur.ref.status}</Chip>
              </div>
              {cur.ref.status === 'Pending' && (
                <div className="read-actions">
                  <button className="btn btn-pri" onClick={() => decideLeave(cur.ref.id, 'Approved')}><Icon n="check" s={17} /> Approve</button>
                  <button className="btn" onClick={() => decideLeave(cur.ref.id, 'Declined')}>Decline</button>
                </div>
              )}
              <dl className="kv">
                <div><dt>From</dt><dd>{fmtDay(cur.ref.from)}</dd></div>
                <div><dt>To</dt><dd>{fmtDay(cur.ref.to)}</dd></div>
                <div><dt>Reason</dt><dd>{cur.ref.reason}</dd></div>
                <div><dt>Class duties to cover</dt><dd>{emp(cur.ref.eid)?.classOf ? `Grade ${emp(cur.ref.eid).classOf} attendance` : 'None'}</dd></div>
              </dl>
            </div>
          ) : cur.kind === 'duty' ? (
            <div className="read">
              <div className="read-h"><div style={{ flex: 1 }}><h2>MOD register · {fmtDay(cur.ref.date)}</h2><p className="read-sub">Duty officer {emp(cur.ref.officer)?.name}</p></div></div>
              <div className="read-actions">
                <button className="btn btn-pri" onClick={() => signDuty(cur.ref.date)}><Icon n="check" s={17} /> Sign off</button>
                <button className="btn" onClick={() => go('dutylog')}>Open duty log</button>
              </div>
              <dl className="kv">
                <div><dt>Checkpoints done</dt><dd>{Object.values(cur.ref.checks).filter((c: any) => c.done).length} of 14</dd></div>
                <div><dt>Incidents</dt><dd>{cur.ref.incidents || 'None recorded'}</dd></div>
                <div><dt>Handover</dt><dd>{cur.ref.handover || '—'}</dd></div>
              </dl>
            </div>
          ) : cur.kind === 'notice' ? (
            <div className="read">
              <div className="read-h">
                <div style={{ flex: 1 }}>
                  <h2>{cur.ref.title}</h2>
                  <p className="read-sub">{emp(cur.ref.by)?.name} · {fmtDay(cur.ref.date)} · To {cur.ref.audience}</p>
                </div>
              </div>
              <p style={{ fontSize: 16, lineHeight: 1.6, maxWidth: '65ch' }}>{cur.ref.body}</p>
              <div className="read-actions" style={{ marginTop: 20 }}>
                {cur.ref.reads.includes(me?.id) && (!cur.ref.confirm || cur.ref.acks?.[me?.id]?.endsWith('|pw')) ? (
                  <Chip tone="ok">{cur.ref.confirm ? 'You confirmed this with your password' : 'You acknowledged this'}{cur.ref.acks?.[me?.id] ? ` · ${fmtStamp(cur.ref.acks[me.id].split('|')[0])}` : ''}</Chip>
                ) : cur.ref.confirm ? (
                  <form className="toolrow" onSubmit={(e) => { e.preventDefault(); confirmAck(cur.ref.id); }}>
                    <span className="muted" style={{ fontSize: 14, width: '100%' }}>This notice needs your password to confirm you have read it.</span>
                    <input className="input" type="password" autoComplete="current-password" placeholder="Your password" value={pw} onChange={(e) => { setPw(e.target.value); setPwErr(''); }} style={{ width: 200 }} aria-label="Password" />
                    <button className="btn btn-pri"><Icon n="check" s={17} /> Confirm read</button>
                    {pwErr && <span style={{ color: 'var(--bad)', fontSize: 14 }}>{pwErr}</span>}
                  </form>
                ) : <button className="btn btn-pri" onClick={() => ack(cur.ref.id)}><Icon n="check" s={17} /> Acknowledge</button>}
              </div>
              <div className="sect">
                <h3>Read receipts · {cur.ref.reads.length} of {d.staff.length}</h3>
                {can('notices') && cur.ref.reads.length < d.staff.length && (
                  <div className="toolrow" style={{ marginBottom: 10 }}>
                    <span className="muted" style={{ fontSize: 13.5 }}>Not yet read: {d.staff.filter((e) => !cur.ref.reads.includes(e.id)).slice(0, 6).map((e) => e.name).join(', ')}{d.staff.length - cur.ref.reads.length > 6 ? ` and ${d.staff.length - cur.ref.reads.length - 6} more` : ''}</span>
                    <button className="btn" onClick={() => { notify(`Reminder: please read "${cur.ref.title}"`); showToast(`Reminder sent to ${d.staff.length - cur.ref.reads.length} staff`); }}>Send reminder</button>
                  </div>
                )}
                <div className="toolrow">
                  {d.staff.map((e) => (
                    <span key={e.id} title={e.name} style={{ opacity: cur.ref.reads.includes(e.id) ? 1 : 0.28 }}>
                      <Avatar name={e.name} size={28} />
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="read">
              <h2>{cur.title}</h2>
              <p className="read-sub">{cur.sub}</p>
            </div>
          )
        }
      />
    </div>
  );
}

function attPct(d: any, s: any) {
  if (!s) return 0;
  let p = 0, t = 0;
  Object.entries(d.att).forEach(([k, v]: any) => {
    if (k.startsWith(s.cls + '|') && v.marks[s.id]) {
      t++;
      if (v.marks[s.id] !== 'A') p++;
    }
  });
  return t ? Math.round((p / t) * 100) : 100;
}

function NoticeForm({ onDone, onCancel }: any) {
  const { d, update, me, showToast, notify } = useStore();
  const [f, setF] = useState({ title: '', body: '', audience: 'All staff', confirm: false });
  return (
    <form
      className="read"
      onSubmit={(e) => {
        e.preventDefault();
        if (!f.title.trim()) return;
        const id = `NT-${pad(d.notices.length + 1)}`;
        update((x) => { x.notices.unshift({ id, ...f, date: today(), by: me.id, reads: [me.id], acks: {} }); }, { area: 'Notices', what: `Published ${id}` });
        notify(`New notice: ${f.title}`);
        showToast('Notice published');
        onDone(id);
      }}
    >
      <h2 style={{ marginBottom: 16 }}>New notice</h2>
      <div className="form">
        <Field label="Title" wide><input id="nt-title" className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required /></Field>
        <Field label="Audience" wide>
          <select id="nt-aud" className="input" value={f.audience} onChange={(e) => setF({ ...f, audience: e.target.value })}>
            {['All staff', 'Teaching staff', 'House masters', 'Support staff'].map((a) => <option key={a}>{a}</option>)}
          </select>
        </Field>
        <Field label="Message" wide><textarea id="nt-body" className="input" rows={6} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></Field>
        <label className="toolrow" style={{ gridColumn: '1 / -1', fontSize: 14 }}><input type="checkbox" checked={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.checked })} style={{ width: 18, height: 18, accentColor: 'var(--brand)' }} /> Staff must confirm with their password (for circulars that need proof of reading)</label>
        <div className="form-actions">
          <button type="button" className="btn" onClick={onCancel}>Cancel</button>
          <button className="btn btn-pri">Publish</button>
        </div>
      </div>
    </form>
  );
}
