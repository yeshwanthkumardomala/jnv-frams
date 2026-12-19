'use client';
import { Fragment, useEffect, useState } from 'react';
import { useStore } from '@/lib/store';
import { useNav } from '@/components/Shell';
import Icon from '@/components/Icon';
import { Avatar, Chip, Empty, Field, Meter, Ribbon, Workspace, readPhoto } from '@/components/ui';
import { downloadXlsx } from '@/lib/io';
import { addDays, fmtDay, fmtDate, nowStamp, hm, today, pad } from '@/lib/data';
import { DUTY_TYPES, SOPS, typeOf } from '@/lib/duties';
import { DAYS, PERIODS } from '@/lib/extras';
import { OFF_CAMPUS_DUTIES, classify, geoLabel, geoTone, getFix, isGeoTeam, logGeo, mapLink } from '@/lib/geo';

const TONE: Record<string, string> = { Scheduled: 'muted', 'In progress': 'info', Submitted: 'warn', Returned: 'bad', Approved: 'ok', Missed: 'bad', 'Swap requested': 'warn' };

export default function Duties() {
  const { d, me, realMe, role, update, can, emp, showToast, notify, attest } = useStore();
  const team = isGeoTeam(realMe?.role, realMe?.roles);
  const { go, intent, clearIntent } = useNav();
  const T = today();
  const reviewer = can('assignTasks') || me?.title?.startsWith('Catering');
  const [folder, setFolder] = useState(() => (d.duties.some((x) => x.assignee === me?.id) ? 'mine' : reviewer ? 'review' : 'today'));
  const [day, setDay] = useState(T);
  const [sel, setSel] = useState<string | null>(null);
  const [assign, setAssign] = useState(false);
  const [pw, setPw] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => {
    if (!intent) return;
    if (intent.folder) setFolder(intent.folder);
    if (intent.sel) setSel(intent.sel);
    if (intent.assign) setAssign(true);
    clearIntent();
  }, []);

  const canReview = (x: any) => x.assignee !== me?.id && (can('assignTasks') || (me?.title?.startsWith('Catering') && x.type === 'kitchen'));
  const match = (x: any, f: string) => {
    if (f === 'mine') return x.assignee === me?.id && x.date >= addDays(T, -1);
    if (f === 'today') return x.date === day;
    if (f === 'review') return x.status === 'Submitted' && canReview(x);
    if (f === 'returned') return x.status === 'Returned';
    if (f === 'missed') return x.status === 'Missed';
    if (f === 'swaps') return x.status === 'Swap requested';
    if (f.startsWith('type:')) return x.type === f.slice(5) && x.date === day;
    return false;
  };
  const folders = [
    { id: 'mine', label: 'My duties', icon: 'shield', group: 'Duties' },
    { id: 'today', label: 'Duties by day', icon: 'calendar', group: 'Duties' },
    { id: 'review', label: 'Waiting for review', icon: 'check', group: 'Duties' },
    { id: 'returned', label: 'Returned', icon: 'undo', group: 'Duties' },
    { id: 'swaps', label: 'Swap requests', icon: 'people', group: 'Duties' },
    { id: 'missed', label: 'Missed', icon: 'bell', group: 'Duties' },
    { id: 'timeline', label: 'Day timeline', icon: 'clock', group: 'Views' },
    { id: 'roster', label: 'Weekly roster', icon: 'calendar', group: 'Views' },
    { id: 'evidence', label: 'Duty evidence', icon: 'folder', group: 'Views' },
    { id: 'workload', label: 'Fair workload', icon: 'reports', group: 'Views' },
    { id: 'sop', label: 'SOP checklists', icon: 'dutylog', group: 'Views' },
    ...DUTY_TYPES.map((t) => ({ id: 'type:' + t.id, label: t.label, color: t.color, group: t.group })),
  ].map((f: any) => ({ ...f, count: ['timeline', 'roster', 'workload', 'sop', 'evidence'].includes(f.id) ? undefined : d.duties.filter((x) => match(x, f.id)).length }));

  const wide = ['timeline', 'roster', 'workload', 'sop', 'evidence'].includes(folder);
  const list = d.duties.filter((x) => match(x, folder)).filter((x) => !q || `${x.title} ${emp(x.assignee)?.name} ${x.place}`.toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start));
  const cur = d.duties.find((x) => x.id === sel);
  const mine = cur && cur.assignee === me?.id;

  const act = (id: string, patch: any, what: string, extra?: (x: any) => void) => {
    update((x) => {
      const t = x.duties.find((v) => v.id === id);
      Object.assign(t, patch);
      t.history.push({ at: nowStamp(), what });
      extra?.(t);
    }, { area: 'Duties', what: `${what} · ${id}` });
    showToast(what);
  };
  const submit = () => {
    if (!attest(pw)) return showToast('Enter your password to sign this duty');
    const open = cur.checklist.filter((c: any) => !c[1]).length;
    act(cur.id, { status: 'Submitted' }, open ? `Submitted with signature (${open} items not ticked)` : 'Submitted with signature');
    setPw('');
  };
  const exportCsv = () => {
    const rows: (string | number)[][] = [['Duty ID', 'Date', 'Start', 'End', 'Duty', 'Place', 'Staff ID', 'Name', 'Status', 'Checklist done', 'Photos', 'Reviewed by']];
    [...d.duties].sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start)).forEach((x) => rows.push([x.id, x.date, x.start, x.end, x.title, x.place, emp(x.assignee)?.login || '', emp(x.assignee)?.name || '', x.status, `${x.checklist.filter((c: any) => c[1]).length}/${x.checklist.length}`, x.evidence.length, x.reviewer ? emp(x.reviewer)?.name || '' : '']));
    downloadXlsx(`duty-roster-${T}.xlsx`, [{ name: 'Duties', rows }]);
    showToast('Roster exported to Excel');
  };
  // A fresh location reading for each batch of photos, checked against the campus boundary.
  const geo = () => getFix(15000, 0);
  /** One photo's caption: time and inside/outside. The location team also gets a link to the exact place. */
  const evCaption = (m: any) => {
    if (!m) return null;
    const g = m.geo && typeof m.geo === 'string' && m.geo.startsWith('GL-') ? ((d as any).geoLog || []).find((q: any) => q.id === m.geo) : null;
    const old = m.geo && typeof m.geo === 'string' && !m.geo.startsWith('GL-') ? m.geo : ''; // photos saved before the boundary existed
    return (
      <figcaption>
        {m.at.slice(11, 16)}
        {m.status && m.status !== 'none' ? <> · <Chip tone={geoTone(m.status)}>{geoLabel(m)}</Chip></> : m.geo ? ' · location saved' : ' · location not shared'}
        {team && g ? <> · <a href={mapLink(g.lat, g.lng)} target="_blank" rel="noreferrer">map ±{g.acc} m</a></> : null}
        {team && old ? ` · 📍 ${old}` : null}
      </figcaption>
    );
  };
  const days7 = Array.from({ length: 7 }, (_, i) => addDays(T, i - 3));
  const dayPicker = (
    <div className="toolrow" style={{ gap: 4 }}>
      {days7.map((x) => (
        <button key={x} className={`btn ${day === x ? 'btn-pri' : ''}`} style={{ height: 32, padding: '0 9px', fontSize: 13 }} onClick={() => setDay(x)}>
          {x === T ? 'Today' : fmtDay(x).split(',')[0]}
        </button>
      ))}
    </div>
  );

  return (
    <div className="page">
      <Ribbon
        actions={[
          { label: 'Assign duty', icon: 'plus', primary: true, onClick: () => { setAssign(true); setSel(null); if (wide) setFolder('today'); }, hide: !can('assignTasks') },
          { label: 'Start', icon: 'shield', disabled: !mine || !['Scheduled', 'Returned'].includes(cur?.status), onClick: () => act(cur.id, { status: 'In progress' }, 'Started') },
          { label: 'Approve', icon: 'check', disabled: !cur || cur.status !== 'Submitted' || !canReview(cur), onClick: () => act(cur.id, { status: 'Approved', reviewer: me.id }, 'Approved'), hide: !reviewer },
          { label: 'Return', icon: 'undo', disabled: !cur || cur.status !== 'Submitted' || !canReview(cur), onClick: () => act(cur.id, { status: 'Returned', reviewer: me.id }, 'Returned for correction'), hide: !reviewer },
          { label: 'Request swap', icon: 'people', disabled: !mine || cur?.status !== 'Scheduled', onClick: () => { act(cur.id, { status: 'Swap requested' }, 'Swap requested'); notify(`${me.name} asked to swap ${cur.title} on ${fmtDate(cur.date)}`); } },
          { label: 'Export to Excel', icon: 'reports', onClick: exportCsv, hide: !can('assignTasks') },
        ]}
        right={folder === 'today' || folder === 'timeline' || folder.startsWith('type:') ? dayPicker : null}
      />
      <Workspace
        folders={folders}
        folder={folder}
        onFolder={(f) => { setFolder(f); setSel(null); setAssign(false); }}
        hasSelection={!!cur || assign}
        onBack={() => { setSel(null); setAssign(false); }}
        listTitle={<>{folders.find((f) => f.id === folder)?.label}<small>{list.length} duties{folder === 'today' || folder.startsWith('type:') ? ` · ${fmtDay(day)}` : ''}</small></>}
        list={wide ? null : (
          <>
            <div className="list-tools"><input className="input" placeholder="Filter by duty, name or place" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            {list.length === 0 ? <Empty icon="shield" title="No duties here" /> : list.map((x) => {
              const t = typeOf(x.type);
              const done = x.checklist.filter((c: any) => c[1]).length;
              return (
                <button key={x.id} className={`item ${sel === x.id ? 'on' : ''}`} onClick={() => { setSel(x.id); setAssign(false); }}>
                  <span className="avatar" style={{ width: 34, height: 34, background: t.color }}><Icon n="shield" s={16} /></span>
                  <span style={{ display: 'grid', gap: 2 }}>
                    <span className="it-t">{x.title}</span>
                    <span className="it-s">{emp(x.assignee)?.name} · {x.place}</span>
                    <span style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto', gap: 8, alignItems: 'center', fontSize: 12.5, color: 'var(--ink-3)' }}>
                      <Meter value={(done / x.checklist.length) * 100} tone={x.status === 'Missed' ? 'bad' : 'brand'} />{done}/{x.checklist.length}
                    </span>
                  </span>
                  <span className="it-m"><Chip tone={TONE[x.status]}>{x.status}</Chip>{folder === 'mine' ? fmtDay(x.date).split(',')[0] : ''} {x.start}</span>
                </button>
              );
            })}
          </>
        )}
        reading={assign ? <AssignDuty onDone={(id: string) => { setAssign(false); setFolder('today'); setSel(id); }} onCancel={() => setAssign(false)} /> :
          folder === 'timeline' ? <Timeline /> : folder === 'roster' ? <Roster /> : folder === 'workload' ? <Workload /> : folder === 'sop' ? <SopLibrary /> : folder === 'evidence' ? <Evidence /> :
          !cur ? <Empty icon="shield" title="Select a duty" text="Open a duty to tick its checklist, add photos, sign it and send it for review." /> : (
          <div className="read">
            <div className="read-h">
              <span className="rcard-i" style={{ background: typeOf(cur.type).color, color: '#fff' }}><Icon n="shield" s={22} /></span>
              <div style={{ flex: 1 }}>
                <h2>{cur.title}</h2>
                <p className="read-sub">{fmtDay(cur.date)} · {cur.start}–{cur.end} · {cur.place} · {cur.id}</p>
              </div>
              <Chip tone={TONE[cur.status]}>{cur.status}</Chip>
            </div>
            <dl className="kv" style={{ marginBottom: 6 }}>
              <div><dt>On duty</dt><dd>{emp(cur.assignee)?.name}</dd></div>
              <div><dt>Staff ID</dt><dd>{emp(cur.assignee)?.login}</dd></div>
              <div><dt>Post</dt><dd>{emp(cur.assignee)?.title}</dd></div>
              <div><dt>Reviewed by</dt><dd>{cur.reviewer ? emp(cur.reviewer)?.name : '—'}</dd></div>
            </dl>
            {cur.type === 'mod' && <button className="btn" style={{ marginTop: 10 }} onClick={() => go('dutylog')}><Icon n="dutylog" s={16} /> Open MOD register for {fmtDate(cur.date)}</button>}
            <div className="sect">
              <h3>SOP checklist</h3>
              <div className="checks">
                {cur.checklist.map((c: any, i: number) => (
                  <label key={i} className={`check ${c[1] ? 'done' : ''}`} style={{ gridTemplateColumns: '28px minmax(0,1fr)' }}>
                    <input type="checkbox" checked={c[1]} disabled={!mine || !['In progress', 'Returned'].includes(cur.status)} onChange={(e) => update((x) => { x.duties.find((v) => v.id === cur.id).checklist[i][1] = e.target.checked; })} />
                    <span>{c[0]}</span>
                  </label>
                ))}
              </div>
              {mine && cur.status === 'Scheduled' && <p className="muted" style={{ fontSize: 13.5, marginTop: 8 }}>Press Start in the ribbon when your duty begins.</p>}
            </div>
            <div className="sect">
              <h3>Photos and evidence</h3>
              <div className="photos">
                {cur.evidence.map((src: string, i: number) => (
                  <figure key={i} className="ev">
                    {src.startsWith('data:') ? <img src={src} alt={`Evidence ${i + 1}`} /> : <span className="ph-file">{src}</span>}
                    {evCaption(cur.evMeta?.[i])}
                  </figure>
                ))}
                {cur.evidence.length === 0 && <span className="muted">No photos yet.</span>}
              </div>
              {mine && ['In progress', 'Returned'].includes(cur.status) && (
                <label className="btn" style={{ marginTop: 10, width: 'fit-content' }}>
                  <Icon n="plus" s={16} /> Add photo
                  <input type="file" accept="image/*" multiple hidden onChange={async (e) => {
                    const files = Array.from(e.target.files || []).slice(0, 4);
                    const [urls, fix] = await Promise.all([Promise.all(files.map((f) => readPhoto(f, 640).catch(() => f.name))), geo()]);
                    const campus = (d as any).campus;
                    let res = classify(fix, campus);
                    if (OFF_CAMPUS_DUTIES.includes(cur.type) && res.status === 'outside') res = { ...res, status: 'offduty' };
                    update((x: any) => {
                      const t = x.duties.find((v: any) => v.id === cur.id);
                      const meta = ((t as any).evMeta ||= t.evidence.map(() => null));
                      // The exact place goes to the location team's log; the duty itself keeps only inside or outside.
                      const g = fix ? logGeo(x, { who: me.id, kind: 'photo', ref: cur.id, fix, res }) : '';
                      t.evidence.push(...urls);
                      urls.forEach(() => meta.push({ at: nowStamp(), geo: g, status: res.status, dist: res.dist ?? null, acc: res.acc ?? null }));
                    }, { area: 'Duties', what: `Added ${urls.length} photo(s)${fix ? ` · ${geoLabel(res) || 'location saved'}` : ''} · ${cur.id}` });
                    if (res.status === 'outside' || res.status === 'unclear') showToast(`${geoLabel(res)}. The photo is saved and marked for review.`);
                  }} />
                </label>
              )}
            </div>
            <div className="sect">
              <h3>Notes</h3>
              <textarea className="input" value={cur.notes} disabled={!mine} onChange={(e) => update((x) => { x.duties.find((v) => v.id === cur.id).notes = e.target.value; })} placeholder="Anything the reviewer should know" aria-label="Notes" />
            </div>
            {mine && ['In progress', 'Returned'].includes(cur.status) && (
              <div className="sect panel" style={{ display: 'grid', gap: 10 }}>
                <h3 style={{ margin: 0 }}>Sign and submit</h3>
                <p className="muted" style={{ fontSize: 13.5 }}>Your password confirms that you did this duty. Someone else reviews it; nobody can approve their own duty.</p>
                <div className="toolrow">
                  <input className="input" type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Your password" aria-label="Password to sign" style={{ width: 200 }} autoComplete="current-password" />
                  <button className="btn btn-pri" onClick={submit}>Sign and submit</button>
                </div>
              </div>
            )}
            {cur.status === 'Submitted' && canReview(cur) && (
              <div className="read-actions" style={{ marginTop: 20 }}>
                <button className="btn btn-pri" onClick={() => act(cur.id, { status: 'Approved', reviewer: me.id }, 'Approved')}><Icon n="check" s={17} /> Approve</button>
                <button className="btn" onClick={() => act(cur.id, { status: 'Returned', reviewer: me.id }, 'Returned for correction')}>Return</button>
              </div>
            )}
            {cur.status === 'Swap requested' && can('assignTasks') && <ReassignBox />}
            {mine && cur.status === 'In progress' && <HandoverBox />}
            {cur.handover && <p className="muted" style={{ fontSize: 13.5, marginTop: 10 }}>Handed over by {emp(cur.handover.from)?.name}: “{cur.handover.note || 'no note'}”</p>}
            <div className="sect">
              <h3>History</h3>
              <ul className="timeline">{cur.history.map((h: any, i: number) => <li key={i}>{h.what}<small>{h.at.slice(0, 10)} {h.at.slice(11, 16)}</small></li>)}</ul>
            </div>
          </div>
        )}
      />
    </div>
  );

  function clashes(staffId: string, date: string, start: string, end: string) {
    const [y, m, dd] = date.split('-').map(Number);
    const di = (new Date(y, m - 1, dd).getDay() + 6) % 7;
    if (di > 5) return [];
    const out: string[] = [];
    Object.entries(d.timetable).forEach(([cls, week]: any) =>
      PERIODS.forEach((p, pi) => {
        const subj = week[di]?.[pi];
        if (subj && d.subjTeacher[subj] === staffId) {
          const pe = `${String(Number(p.slice(0, 2)) + (Number(p.slice(3)) + 40 >= 60 ? 1 : 0)).padStart(2, '0')}:${String((Number(p.slice(3)) + 40) % 60).padStart(2, '0')}`;
          if (start < pe && end > p) out.push(`Teaching grade ${cls}, period ${pi + 1} (${p})`);
        }
      }),
    );
    d.duties.filter((x) => x.assignee === staffId && x.date === date && x.end > x.start && start < x.end && end > x.start).forEach((x) => out.push(`Already on ${x.title} ${x.start}–${x.end}`));
    return out;
  }

  function HandoverBox() {
    const [to, setTo] = useState('');
    const [note, setNote] = useState('');
    const pool = d.staff.filter((e) => e.id !== cur.assignee && e.area === emp(cur.assignee)?.area);
    return (
      <details className="sect panel" style={{ display: 'grid', gap: 10 }}>
        <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Hand over this duty</summary>
        <p className="muted" style={{ fontSize: 13.5, margin: '8px 0' }}>For an emergency mid-duty. The colleague takes over the checklist from where you stopped and signs at the end.</p>
        <div className="toolrow">
          <select value={to} onChange={(e) => setTo(e.target.value)} style={{ height: 38 }} aria-label="Hand over to">
            <option value="">Choose a colleague</option>
            {pool.map((e) => <option key={e.id} value={e.id}>{e.name} · {e.title}</option>)}
          </select>
          <input className="input" placeholder="What's done, what's left" value={note} onChange={(e) => setNote(e.target.value)} style={{ flex: 1, minWidth: 180 }} aria-label="Handover note" />
          <button className="btn btn-pri" disabled={!to} onClick={() => { act(cur.id, { assignee: to, handover: { from: me.id, note, at: nowStamp() } }, `Handed over to ${emp(to)?.name}${note ? ': ' + note : ''}`); notify(`${me.name} handed ${cur.title} over to ${emp(to)?.name}`); setSel(null); }}>Hand over</button>
        </div>
      </details>
    );
  }

  function Timeline() {
    const rows = DUTY_TYPES.map((t) => ({ t, items: d.duties.filter((x) => x.type === t.id && x.date === day) })).filter((r) => r.items.length);
    const toMin = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
    const S = 5 * 60, E = 24 * 60;
    const pos = (a: string, b: string) => { let x = toMin(a), y = toMin(b); if (y <= x) y = E; return { left: `${((Math.max(x, S) - S) / (E - S)) * 100}%`, width: `${Math.max(((Math.min(y, E) - Math.max(x, S)) / (E - S)) * 100, 1.2)}%` }; };
    const memo = new Map<any, { n: number; of: Record<string, number> }>();
    const lanes = (items: any[]) => {
      if (memo.has(items)) return memo.get(items)!;
      const ends: number[] = []; const of: Record<string, number> = {};
      [...items].sort((a, b) => a.start.localeCompare(b.start)).forEach((x) => {
        const a = toMin(x.start); let b = toMin(x.end); if (b <= a) b = E;
        let l = ends.findIndex((e) => e <= a); if (l < 0) { l = ends.length; ends.push(0); }
        ends[l] = b; of[x.id] = l;
      });
      const r = { n: Math.max(1, ends.length), of }; memo.set(items, r); return r;
    };
    const now = new Date();
    const nowM = now.getHours() * 60 + now.getMinutes();
    return (
      <div className="read">
        <h2>Day timeline</h2>
        <p className="read-sub" style={{ marginBottom: 14 }}>{fmtDay(day)} · {d.duties.filter((x) => x.date === day).length} duties · tap a bar to open it</p>
        <div className="tl-wrap">
          <div className="tl">
            <div className="tl-row tl-head"><span /><div className="tl-ticks">{[6, 9, 12, 15, 18, 21].map((h) => <i key={h} style={{ left: `${((h * 60 - S) / (E - S)) * 100}%` }}>{pad(h)}:00</i>)}</div></div>
            {rows.map(({ t, items }) => (
              <div key={t.id} className="tl-row">
                <span className="tl-l"><b style={{ background: t.color }} />{t.label}</span>
                <div className="tl-track" style={{ height: 26 * lanes(items).n }}>
                  {day === T && nowM > S && <em style={{ left: `${((nowM - S) / (E - S)) * 100}%` }} />}
                  {items.map((x) => (
                    <button key={x.id} className={`tl-bar st-${x.status.replace(/\s/g, '-').toLowerCase()}`} style={{ ...pos(x.start, x.end), top: 3 + 26 * lanes(items).of[x.id], background: t.color }} title={`${x.title} · ${x.start}–${x.end} · ${emp(x.assignee)?.name} · ${x.status}`} onClick={() => { setFolder('today'); setSel(x.id); }}>
                      {emp(x.assignee)?.name.split(' ').slice(-1)[0]}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
        <p className="muted" style={{ fontSize: 13, marginTop: 10 }}>Faded bars are approved or done; striped bars are missed. The red line is now.</p>
      </div>
    );
  }

  function ReassignBox() {
    const [to, setTo] = useState('');
    const pool = d.staff.filter((e) => e.area === emp(cur.assignee)?.area && e.id !== cur.assignee);
    const cl = to ? clashes(to, cur.date, cur.start, cur.end) : [];
    return (
      <div className="sect panel" style={{ display: 'grid', gap: 10 }}>
        <h3 style={{ margin: 0 }}>Swap request</h3>
        <div className="toolrow">
          <select value={to} onChange={(e) => setTo(e.target.value)} style={{ height: 38 }} aria-label="Reassign to">
            <option value="">Choose a replacement</option>
            {pool.map((e) => <option key={e.id} value={e.id}>{e.name} · {e.title}</option>)}
          </select>
          <button className="btn btn-pri" disabled={!to} onClick={() => act(cur.id, { status: 'Scheduled', assignee: to }, `Reassigned to ${emp(to)?.name}`)}>Reassign</button>
          <button className="btn" onClick={() => act(cur.id, { status: 'Scheduled' }, 'Swap declined')}>Decline swap</button>
        </div>
        {cl.map((c) => <p key={c} style={{ color: 'var(--bad)', fontSize: 13.5 }}>Clash: {c}</p>)}
      </div>
    );
  }

  function AssignDuty({ onDone, onCancel }: any) {
    const [f, setF] = useState({ type: 'mess', extra: '', date: addDays(T, 1), start: '12:30', end: '13:15', place: 'Dining hall', assignee: d.staff[7].id });
    const cl = clashes(f.assignee, f.date, f.start, f.end);
    return (
      <form className="read" onSubmit={(e) => {
        e.preventDefault();
        const id = `DT-${String(d.duties.length + 1).padStart(4, '0')}`;
        update((x) => { x.duties.push({ id, type: f.type, date: f.date, start: f.start, end: f.end, place: f.place, assignee: f.assignee, title: f.extra ? `${typeOf(f.type).label} · ${f.extra}` : typeOf(f.type).label, checklist: SOPS[f.type].map((s) => [s, false]), status: 'Scheduled', evidence: [], notes: '', history: [{ at: nowStamp(), what: `Assigned by ${me.name}` }], reviewer: null }); }, { area: 'Duties', what: `Assigned ${id}` });
        notify(`New duty for ${emp(f.assignee)?.name}: ${typeOf(f.type).label} on ${fmtDate(f.date)}`);
        showToast('Duty assigned');
        onDone(id);
      }}>
        <h2 style={{ marginBottom: 16 }}>Assign duty</h2>
        <div className="form">
          <Field label="Duty type"><select id="ad-type" className="input" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>{DUTY_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select></Field>
          <Field label="Detail (meal, house, grade)"><input id="ad-extra" className="input" value={f.extra} onChange={(e) => setF({ ...f, extra: e.target.value })} /></Field>
          <Field label="Staff member" wide><select id="ad-who" className="input" value={f.assignee} onChange={(e) => setF({ ...f, assignee: e.target.value })}>{d.staff.map((e) => <option key={e.id} value={e.id}>{e.name} · {e.title} · {e.login}</option>)}</select></Field>
          <Field label="Date"><input id="ad-date" type="date" className="input" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
          <Field label="Place"><input id="ad-place" className="input" value={f.place} onChange={(e) => setF({ ...f, place: e.target.value })} /></Field>
          <Field label="Starts"><input id="ad-start" type="time" className="input" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} /></Field>
          <Field label="Ends"><input id="ad-end" type="time" className="input" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} /></Field>
          {cl.length > 0 && <div className="wide" style={{ gridColumn: '1/-1', color: 'var(--bad)', fontSize: 14 }}>{cl.map((c) => <p key={c}>Clash: {c}</p>)}</div>}
          <div className="form-actions"><button type="button" className="btn" onClick={onCancel}>Cancel</button><button className="btn btn-pri">{cl.length ? 'Assign anyway' : 'Assign'}</button></div>
        </div>
      </form>
    );
  }

  function Roster() {
    const types = DUTY_TYPES.filter((t) => d.duties.some((x) => x.type === t.id));
    return (
      <div className="read" style={{ maxWidth: 'none' }}>
        <h2>Weekly duty roster</h2>
        <p className="read-sub" style={{ marginBottom: 16 }}>{fmtDate(days7[0])} – {fmtDate(days7[6])} · {d.duties.length} duties · your duties are highlighted</p>
        <div className="tbl">
          <table>
            <thead><tr><th>Duty</th>{days7.map((x) => <th key={x} style={{ background: x === T ? 'var(--sel)' : undefined }}>{fmtDay(x)}</th>)}</tr></thead>
            <tbody>
              {types.map((t) => (
                <tr key={t.id}>
                  <td style={{ borderLeft: `3px solid ${t.color}`, fontWeight: 600, whiteSpace: 'nowrap' }}>{t.label}</td>
                  {days7.map((x) => {
                    const items = d.duties.filter((v) => v.type === t.id && v.date === x);
                    return (
                      <td key={x} style={{ fontSize: 12.5, verticalAlign: 'top', minWidth: 130 }}>
                        {items.map((v) => (
                          <button key={v.id} className="rost" onClick={() => { setFolder('today'); setDay(x); setSel(v.id); }} style={{ fontWeight: v.assignee === me?.id ? 700 : 400, background: v.assignee === me?.id ? 'var(--brand-soft)' : undefined }}>
                            {(emp(v.assignee)?.name || '').split(' ').filter((w: string) => !w.endsWith('.')).join(' ')}{v.title.includes('·') ? ` · ${v.title.split('·').pop().trim()}` : ''}
                          </button>
                        ))}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  function Workload() {
    const counts = d.staff.map((e) => ({ e, n: d.duties.filter((x) => x.assignee === e.id).length, hrs: d.duties.filter((x) => x.assignee === e.id).reduce((s, x) => { const a = Number(x.start.slice(0, 2)) * 60 + Number(x.start.slice(3)); let b = Number(x.end.slice(0, 2)) * 60 + Number(x.end.slice(3)); if (b <= a) b += 1440; return s + (b - a) / 60; }, 0) })).filter((x) => x.n).sort((a, b) => b.hrs - a.hrs);
    const avg = counts.reduce((s, x) => s + x.hrs, 0) / counts.length;
    const max = Math.max(...counts.map((x) => x.hrs));
    return (
      <div className="read" style={{ maxWidth: 1000 }}>
        <h2>Duty hours this week</h2>
        <p className="read-sub" style={{ marginBottom: 16 }}>Average {avg.toFixed(1)} hours per person. Amber marks more than 1.5 times the average, a sign to rebalance.</p>
        <div className="hbars">
          {counts.map(({ e, n, hrs }) => (
            <div key={e.id} className={`hbar ${hrs > avg * 1.5 ? 'low' : ''}`} style={{ gridTemplateColumns: 'minmax(0,230px) minmax(0,1fr) 110px' }}>
              <span className="bl" style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.name} <span className="muted" style={{ fontSize: 12 }}>· {e.title.split('·')[0]}</span></span>
              <span className="bt"><i style={{ width: `${(hrs / max) * 100}%` }} /></span>
              <span className="num">{hrs.toFixed(1)} h · {n}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  function SopLibrary() {
    return (
      <div className="read" style={{ maxWidth: 1100 }}>
        <h2>SOP checklists</h2>
        <p className="read-sub" style={{ marginBottom: 16 }}>Each duty type carries its own checklist. The person on duty ticks each step and signs at the end.</p>
        <div className="cards">
          {DUTY_TYPES.map((t) => (
            <div key={t.id} className="rcard" style={{ borderTop: `3px solid ${t.color}` }}>
              <h3>{t.label}</h3>
              <span className="muted" style={{ fontSize: 13 }}>{t.group}</span>
              <ol style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, color: 'var(--ink-2)', display: 'grid', gap: 3 }}>{SOPS[t.id].map((s) => <li key={s}>{s}</li>)}</ol>
            </div>
          ))}
        </div>
      </div>
    );
  }

  function Evidence() {
    const items = d.duties.filter((x) => x.evidence.length || x.status === 'Approved').slice(-60).reverse();
    return (
      <div className="read" style={{ maxWidth: 1100 }}>
        <h2>Duty evidence</h2>
        <p className="read-sub" style={{ marginBottom: 16 }}>Signed duties with their photos and checklists, newest first.</p>
        <div className="tbl">
          <table>
            <thead><tr><th>Date</th><th>Duty</th><th>Staff</th><th className="num">Checklist</th><th className="num">Photos</th><th>Location</th><th>Status</th></tr></thead>
            <tbody>
              {items.map((x) => (
                <tr key={x.id} className="click" onClick={() => { setFolder('today'); setDay(x.date); setSel(x.id); }}>
                  <td style={{ whiteSpace: 'nowrap' }}>{fmtDate(x.date)}</td>
                  <td>{x.title}</td>
                  <td>{emp(x.assignee)?.name}</td>
                  <td className="num">{x.checklist.filter((c: any) => c[1]).length}/{x.checklist.length}</td>
                  <td className="num">{x.evidence.length}</td>
                  <td>{(() => {
                    const ms = ((x as any).evMeta || []).filter((m: any) => m && m.status && m.status !== 'none');
                    if (!ms.length) return <span className="muted">—</span>;
                    const bad = ms.find((m: any) => m.status === 'outside') || ms.find((m: any) => m.status === 'unclear');
                    const m = bad || ms[0];
                    return <Chip tone={geoTone(m.status)}>{geoLabel(m)}</Chip>;
                  })()}</td>
                  <td><Chip tone={TONE[x.status]}>{x.status}</Chip></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }
}
