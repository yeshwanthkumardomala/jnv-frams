'use client';
import { leadersOf, setLeader } from '@/lib/leaders';
import { useEffect, useState } from 'react';
import { useStore, leaderRef } from '@/lib/store';
import { Avatar, Chip, Ribbon, Seg, Workspace, Meter } from '@/components/ui';
import { queueReport, visibleClasses, isLeader as isLeaderRole } from '@/lib/attreport';
import Icon from '@/components/Icon';
import { useNav, appsFor } from '@/components/Shell';
import { CLASSES, GRADES, HOUSE_COLOR, fmtDate, schoolDays, today, addDays } from '@/lib/data';
import Scanner from '@/components/Scanner';
import SwipeDeck from '@/components/SwipeDeck';
import { PERIODS } from '@/lib/extras';
import { downloadXlsx } from '@/lib/io';

const plabel = (p: string) => (p[0] === 'S' ? `Study hour ${p.slice(1)}` : `Period ${p.slice(1)}`);
export default function Attendance() {
  const { d, me, role, update, can, emp, activeStudents, showToast, online, queue } = useStore();
  const T = today();
  const { go } = useNav();
  const mine = appsFor(role, (d as any).appOverrides, (d as any).userApps?.[me?.id]).map((a: any) => a.id);
  const isStu = role === 'student';
  const [cls, setCls] = useState<string>(() => isStu ? leaderRef.cls : (role === 'teacher' && me?.classOf ? me.classOf : visibleClasses(d, me, role, CLASSES)[0] || '6A'));
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');
  const [confirm, setConfirm] = useState(false);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [date, setDate] = useState(T);
  const [period, setPeriod] = useState('Day');
  const [view, setView] = useState<'mark' | 'register'>('mark');
  const [scan, setScan] = useState(false);
  const [deck, setDeck] = useState(false);
  const { intent, clearIntent } = useNav();
  useEffect(() => { if (intent?.deck) { setDeck(true); clearIntent(); } }, [intent]);
  useEffect(() => { setDraft({}); }, [cls, date, period]);
  const key = period === 'Day' ? `${cls}|${date}` : `${cls}|${date}|${period}`;
  const rec = d.att[key];
  const kidsFull = activeStudents.filter((s) => s.cls === cls);
  const kids = (kidsFull.length ? kidsFull : ((d as any).roster || []).filter((s: any) => s.cls === cls && s.status === 'Active')).sort((a: any, b: any) => a.roll - b.roll);
  const leaderOf = (c: string) => ((d as any).classLeaders || []).find((l: any) => l.cls === c);
  const iLead = isStu && leaderRef.cls === cls;
  const canCorrect = ['principal', 'vp', 'schooladmin', 'admin'].includes(role);
  const locked = rec?.submitted && !canCorrect && !(role === 'teacher' && rec?.byLeader);
  const editable = (can('classAtt') || iLead) && !locked;
  const days = [...schoolDays(9), T];

  const allowedCls = isStu ? [leaderRef.cls] : visibleClasses(d, me, role, CLASSES);
  const folders = allowedCls.map((c) => ({
    id: c,
    label: `Grade ${c}`,
    group: `Grade ${c.slice(0, -1)}`,
    icon: d.att[`${c}|${T}`]?.submitted ? 'check' : 'attendance',
  }));

  const mark = (sid: string, v: string) =>
    update((x) => {
      x.att[key] ||= { marks: {}, by: me.id, submitted: false };
      x.att[key].marks[sid] = v;
      if (x.att[key].submitted && !isStu) { x.att[key].editedBy = me.id; x.att[key].editedAt = new Date().toISOString(); }
      if (isStu) x.att[key].byLeader = true;
    });
  const allPresent = () =>
    update((x) => {
      x.att[key] ||= { marks: {}, by: me.id, submitted: false };
      kids.forEach((k) => { if (!x.att[key].marks[k.id]) x.att[key].marks[k.id] = 'P'; });
    });
  // Roll grid: everyone is present unless tapped. Confirm fills the rest in and submits at once.
  const gridMarks = () => Object.fromEntries(kids.map((k: any) => [k.id, draft[k.id] || rec?.marks?.[k.id] || 'P']));
  const tap = (id: string) => setDraft((m) => { const cur = m[id] || rec?.marks?.[id] || 'P'; return { ...m, [id]: cur === 'P' ? 'A' : cur === 'A' ? 'L' : 'P' }; });
  const confirmNow = () => {
    const marks = gridMarks();
    update((x: any) => {
      x.att[key] ||= { marks: {}, by: me.id, submitted: false };
      const was = x.att[key].submitted;
      x.att[key].marks = marks; x.att[key].submitted = true;
      if (was) { x.att[key].editedBy = me.id; x.att[key].editedAt = new Date().toISOString(); }
      else { x.att[key].by = me.id; x.att[key].byLeader = isStu || undefined; }
      queueReport(x, { kind: 'class', scope: cls, title: `Class ${cls} attendance · ${date}`, date, marks, how: x.att[key].how, by: me.id });
    }, { area: 'Attendance', what: `${rec?.submitted ? 'Roll grid corrected' : 'Roll grid submitted'} · ${cls} · ${date}` });
    setConfirm(false); setDraft({}); showToast(rec?.submitted ? `Attendance for ${cls} corrected` : `Attendance for ${cls} submitted`);
  };
  const submit = () => {
    const missing = kids.filter((k: any) => !rec?.marks?.[k.id]).length;
    if (missing) return showToast(`Mark ${missing} more student${missing > 1 ? 's' : ''} first`);
    update((x: any) => { x.att[key].submitted = true; x.att[key].by = me.id; x.att[key].byLeader = isStu || undefined; queueReport(x, { kind: 'class', scope: cls, title: `Class ${cls} attendance · ${date}`, date, marks: x.att[key].marks, how: x.att[key].how, by: me.id }); }, { area: 'Attendance', what: `Submitted attendance · ${cls} · ${date}` });
    showToast(`Attendance for ${cls} submitted`);
  };

  const c = { P: 0, A: 0, L: 0, none: 0 } as Record<string, number>;
  kids.forEach((k) => c[rec?.marks?.[k.id] || 'none']++);

  const pct = (sid: string) => {
    let p = 0, t = 0;
    days.forEach((dd) => { const m = d.att[`${cls}|${dd}`]?.marks?.[sid]; if (m) { t++; if (m !== 'A') p++; } });
    return t ? Math.round((p / t) * 100) : 100;
  };
  const dayPct = (dd: string) => {
    const r = d.att[`${cls}|${dd}`];
    if (!r) return null;
    const v = Object.values(r.marks);
    return v.length ? Math.round((v.filter((m) => m !== 'A').length / v.length) * 100) : null;
  };

  function RollGrid() {
    const mk = gridMarks();
    const n = (v: string) => kids.filter((k: any) => mk[k.id] === v).length;
    return (
      <div className="roll">
        <p className="muted roll-hint">{editable ? 'Everyone is shown present. Tap a name to mark absent, tap again for late, once more to undo.' : 'Attendance is locked.'}</p>
        <div className="roll-grid">
          {kids.map((k: any) => (
            <button key={k.id} id={`roll-${k.roll}`} className={`roll-tile t-${mk[k.id]}`} disabled={!editable} onClick={() => tap(k.id)} aria-label={`${k.name}, ${mk[k.id] === 'P' ? 'present' : mk[k.id] === 'A' ? 'absent' : 'late'}`}>
              <b>{k.roll}</b><span>{String(k.name).split(' ').filter((w: string) => w.length > 2)[0] || k.name}</span><em>{mk[k.id]}</em>
            </button>
          ))}
        </div>
        <div className="roll-foot"><span><b>{n('P')}</b> present · <b style={{ color: 'var(--bad)' }}>{n('A')}</b> absent · <b style={{ color: 'var(--accent)' }}>{n('L')}</b> late</span>{editable && <button id="roll-submit" className="btn btn-pri" onClick={() => setConfirm(true)}>{rec?.submitted ? 'Save correction' : 'Submit'}</button>}</div>
      </div>
    );
  }
  const mkAll = gridMarks();
  const absent = kids.filter((k: any) => mkAll[k.id] === 'A'); const late = kids.filter((k: any) => mkAll[k.id] === 'L');

  return (
    <div className="page">
      {(!online || queue.length > 0) && <div id="att-offline" className="panel" role="status" style={{ borderColor: 'var(--accent)' }}><b>{online ? `Syncing ${queue.length} saved change${queue.length > 1 ? 's' : ''}` : 'You are offline'}</b><div className="muted" style={{ fontSize: 13 }}>{online ? 'Your marks are safe and are being sent now.' : 'Marks are saved on this phone and will be sent when the connection returns.'}</div></div>}
      {confirm && (
        <div className="deck-back" role="dialog" aria-modal="true" aria-label="Confirm attendance">
          <div className="deck" style={{ gap: 12 }}>
            <h2 style={{ margin: 0 }}>{rec?.submitted ? 'Correct attendance' : 'Confirm attendance'}</h2>
            <p style={{ margin: 0 }}>Grade {cls} · {fmtDate(date)}{period !== 'Day' ? ` · ${plabel(period)}` : ''}</p>
            <div className="statrow">
              <div className="stat"><b>{kids.length - absent.length - late.length}</b><span>Present</span></div>
              <div className="stat"><b style={{ color: 'var(--bad)' }}>{absent.length}</b><span>Absent</span></div>
              <div className="stat"><b style={{ color: 'var(--accent)' }}>{late.length}</b><span>Late</span></div>
            </div>
            {absent.length > 0 && <p style={{ margin: 0 }}><b>Absent:</b> {absent.map((k: any) => `${k.roll}. ${k.name}`).join(', ')}</p>}
            {late.length > 0 && <p style={{ margin: 0 }}><b>Late:</b> {late.map((k: any) => `${k.roll}. ${k.name}`).join(', ')}</p>}
            <p className="muted" style={{ margin: 0 }}>Everyone else is marked present.</p>
            <div className="toolrow"><button className="btn" onClick={() => setConfirm(false)}>Go back</button><button id="att-confirm" className="btn btn-pri" onClick={confirmNow}>{rec?.submitted ? 'Save correction' : 'Confirm and submit'}</button></div>
          </div>
        </div>
      )}
      {deck && <SwipeDeck kids={kids} marks={rec?.marks || {}} onMark={mark} onClose={() => setDeck(false)} title={`Grade ${cls} · ${fmtDate(date)}${period !== 'Day' ? ` · ${plabel(period)}` : ''}`} pct={pct} />}
      <div className="att-modes" role="tablist" aria-label="Attendance method">
        <button id="att-grid" className={layout === 'grid' ? 'on' : ''} role="tab" aria-selected={layout === 'grid'} onClick={() => { setLayout('grid'); setView('mark'); }}><Icon n="attendance" s={18} />Roll grid</button>
        <button id="att-list" className={layout === 'list' ? 'on' : ''} role="tab" aria-selected={layout === 'list'} onClick={() => { setLayout('list'); setView('mark'); }}><Icon n="attendance" s={18} />Manual list</button>
        {editable && <button id="att-deck" role="tab" onClick={() => setDeck(true)}><Icon n="attendance" s={18} />Swipe cards</button>}
        {mine.includes('board') && <button role="tab" onClick={() => go('board')}><Icon n="attendance" s={18} />Swipe board</button>}
        {mine.includes('rfid') && <button role="tab" onClick={() => go('rfid')}><Icon n="card" s={18} />RFID card</button>}
        {mine.includes('face') && <button role="tab" onClick={() => go('face')}><Icon n="people" s={18} />Face scan</button>}
      </div>
      <Ribbon
        actions={[
          { label: view === 'mark' ? 'Monthly register' : 'Back to marking', icon: 'calendar', onClick: () => setView(view === 'mark' ? 'register' : 'mark') },
          { label: 'Scan cards', icon: 'card', onClick: () => setScan(true), disabled: !editable || view !== 'mark' || isStu },
          { label: 'Mark rest present', icon: 'check', onClick: allPresent, disabled: !editable || view !== 'mark' || layout === 'grid' },
          { label: rec?.submitted ? (editable && layout === 'grid' ? 'Save correction' : 'Submitted') : layout === 'grid' ? 'Confirm and submit' : 'Submit attendance', icon: 'shield', primary: !rec?.submitted || (editable && layout === 'grid'), onClick: layout === 'grid' && view === 'mark' ? () => setConfirm(true) : submit, disabled: !editable || (rec?.submitted && layout !== 'grid') },
        ]}
        right={
          <span className="toolrow">
            <select value={period} onChange={(e) => setPeriod(e.target.value)} aria-label="Period" style={{ height: 34 }}>
              <option value="Day">Whole day</option>
              {PERIODS.map((p, i) => <option key={p} value={`P${i + 1}`}>Period {i + 1} · {p}</option>)}
              {['teacher', 'warden', 'principal', 'vp', 'admin', 'schooladmin'].includes(role) && <><option value="S1">Study hour 1 (evening)</option><option value="S2">Study hour 2 (night)</option></>}
            </select>
            <input id="att-date" type="date" className="input" style={{ height: 34, width: 160 }} value={date} max={T} onChange={(e) => setDate(e.target.value || T)} aria-label="Date" />
          </span>
        }
      />
      <Workspace
        folders={folders}
        folder={cls}
        onFolder={(f) => setCls(f)}
        hasSelection={view === 'register'}
        onBack={() => setView('mark')}
        listTitle={<>Grade {cls}<small>{fmtDate(date)} · {kids.length} students · {rec?.submitted ? `submitted by ${rec.byLeader ? 'class leader' : emp(rec.by)?.name}${rec.editedBy ? ` · corrected by ${emp(rec.editedBy)?.name || 'staff'}` : ''}` : 'not submitted'}</small></>}
        list={view === 'register' ? null : layout === 'grid' ? <RollGrid /> : kids.map((k: any) => {
          const m = rec?.marks?.[k.id] || '';
          return (
            <div key={k.id} className="item" style={{ alignItems: 'center' }}>
              <Avatar name={k.name} color={HOUSE_COLOR[k.house]} size={32} />
              <span style={{ display: 'grid' }}>
                <span className="it-t">{k.roll}. {k.name}</span>
                <span className="it-s">{pct(k.id)}% over 10 days</span>
              </span>
              {editable ? (
                <Seg size="sm" value={m} onChange={(v) => mark(k.id, v)} options={[{ v: 'P', label: 'P', tone: 'ok' }, { v: 'A', label: 'A', tone: 'bad' }, { v: 'L', label: 'L', tone: 'warn' }]} />
              ) : (
                <Chip tone={m === 'P' ? 'ok' : m === 'A' ? 'bad' : m === 'L' ? 'warn' : 'muted'}>{m === 'P' ? 'Present' : m === 'A' ? 'Absent' : m === 'L' ? 'Late' : 'Not marked'}</Chip>
              )}
            </div>
          );
        })}
        reading={view === 'register' ? <Register /> : (
          <div className="read">
            <h2>Grade {cls}{period !== 'Day' ? ` · ${plabel(period)}` : ''}</h2>
            <p className="read-sub" style={{ marginBottom: 18 }}>Class teacher {d.staff.find((e) => e.classOf === cls)?.name}</p>
            {(() => {
              const lds = leadersOf(d, cls); const nm = (l: any) => l && ((d as any).roster || d.students).find((q: any) => q.id === l.sid)?.name; const ldKid = [nm(lds.M), nm(lds.F)].filter(Boolean).join(' and ');
              const canSet = !isStu && (isLeaderRole(role) || (role === 'teacher' && me?.classOf === cls));
              return (
                <div className="sect" style={{ marginBottom: 14 }}>
                  <h3>Class leader</h3>
                  <p className="muted" style={{ marginBottom: 8 }}>{ldKid ? `${ldKid} can sign in with their student ID and take this class's attendance. The class teacher can still correct it.` : 'No leaders chosen. Choose one boy and one girl; they can mark this class when the teacher is away.'}</p>
                  {canSet && <div className="leader-pick">{(['M', 'F'] as const).map((g) => (
                    <label key={g} className="toolrow" style={{ gap: 6 }}>{g === 'M' ? 'Boys leader' : 'Girls leader'}
                      <select id={`att-leader-${g}`} className="input" value={leadersOf(d, cls)[g]?.sid || ''} aria-label={g === 'M' ? 'Boys class leader' : 'Girls class leader'} onChange={(e) => update((x: any) => setLeader(x, cls, g, e.target.value), { area: 'Attendance', what: `${g === 'M' ? 'Boys' : 'Girls'} class leader for ${cls}` })}>
                        <option value="">None</option>
                        {kids.filter((k: any) => k.gender === g).map((k: any) => <option key={k.id} value={k.id}>{k.roll}. {k.name}</option>)}
                      </select>
                    </label>
                  ))}</div>}
                </div>
              );
            })()}
            <div className="statrow">
              <div className="stat"><b>{c.P}</b><span>Present</span></div>
              <div className="stat"><b style={{ color: 'var(--bad)' }}>{c.A}</b><span>Absent</span></div>
              <div className="stat"><b style={{ color: 'var(--accent)' }}>{c.L}</b><span>Late</span></div>
              <div className="stat"><b style={{ color: 'var(--ink-3)' }}>{c.none}</b><span>Not marked</span></div>
            </div>
            <div className="sect">
              <h3>Last 10 school days</h3>
              <div className="vbars" style={{ height: 160 }}>
                {days.map((dd) => {
                  const v = dayPct(dd);
                  return (
                    <div key={dd} className="vbar" title={`${fmtDate(dd)}: ${v ?? '—'}%`}>
                      <b>{v ?? '—'}</b>
                      <i style={{ height: `${v ? Math.max(6, (v - 70) * 3.3) : 4}%`, background: v != null && v < 90 ? 'var(--accent)' : undefined, opacity: v == null ? 0.3 : 1 }} />
                      <span>{fmtDate(dd).split(' ')[0]}</span>
                    </div>
                  );
                })}
              </div>
              <p className="muted" style={{ fontSize: 13, marginTop: 6 }}>Bars start at 70% so day-to-day changes are visible. Amber marks days under 90%.</p>
            </div>
            <div className="sect">
              <h3>Students under 90%</h3>
              {kids.filter((k) => pct(k.id) < 90).length === 0 ? (
                <p className="muted">Everyone is at 90% or above.</p>
              ) : (
                <div style={{ display: 'grid', gap: 10 }}>
                  {kids.filter((k) => pct(k.id) < 90).map((k) => (
                    <div key={k.id} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 120px 44px', gap: 10, alignItems: 'center', fontSize: 14 }}>
                      <span>{k.name}</span>
                      <Meter value={pct(k.id)} tone="warn" />
                      <span className="num">{pct(k.id)}%</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      />
      {scan && <Scanner title={`Grade ${cls} attendance`} people={kids} onFound={(p) => mark(p.id, 'P')} onClose={() => setScan(false)} />}
    </div>
  );

  function Register() {
    const [y, m] = date.split('-').map(Number);
    const dim = new Date(y, m, 0).getDate();
    const days = Array.from({ length: dim }, (_, i) => `${y}-${String(m).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`).filter((x) => x <= T && new Date(Number(x.slice(0, 4)), Number(x.slice(5, 7)) - 1, Number(x.slice(8))).getDay() !== 0);
    const cell = (sid: string, dd: string) => d.att[`${cls}|${dd}`]?.marks?.[sid] || '';
    const pctOf = (sid: string) => { const v = days.map((dd) => cell(sid, dd)).filter(Boolean); return v.length ? Math.round((v.filter((x) => x !== 'A').length / v.length) * 100) : null; };
    const exportIt = () => downloadXlsx(`attendance-${cls}-${date.slice(0, 7)}.xlsx`, [{ name: `Grade ${cls}`, rows: [['Roll', 'Name', ...days.map((dd) => dd.slice(8)), '%'], ...kids.map((k) => [k.roll, k.name, ...days.map((dd) => cell(k.id, dd)), pctOf(k.id) ?? ''])] }]);
    return (
      <div className="read" style={{ maxWidth: 'none' }}>
        <div className="read-h">
          <div style={{ flex: 1 }}>
            <h2>Monthly register · Grade {cls}</h2>
            <p className="read-sub">{new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })} · {days.length} school days so far · term percentage is used for exam eligibility (75% minimum)</p>
          </div>
          <div className="toolrow no-print">
            <button className="btn" onClick={() => setDate(addDays(`${y}-${String(m).padStart(2, '0')}-01`, -1))}>Previous month</button>
            <button className="btn" onClick={exportIt}>Export Excel</button>
            <button className="btn" onClick={() => window.print()}>Print</button>
          </div>
        </div>
        <div className="tbl" style={{ overflowX: 'auto' }}>
          <table className="reg">
            <thead><tr><th>Student</th>{days.map((dd) => <th key={dd}>{Number(dd.slice(8))}</th>)}<th>%</th></tr></thead>
            <tbody>
              {kids.map((k) => {
                const pc = pctOf(k.id);
                return (
                  <tr key={k.id}>
                    <td>{k.roll}. {k.name}</td>
                    {days.map((dd) => { const v = cell(k.id, dd); return <td key={dd} className={v}>{v || '·'}</td>; })}
                    <td style={{ fontWeight: 700, color: pc != null && pc < 75 ? 'var(--bad)' : undefined }}>{pc ?? '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }
}
