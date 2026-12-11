'use client';
import { useEffect, useState } from 'react';
import { useStore } from '@/lib/store';
import { Avatar, Chip, Ribbon, Seg, Workspace, Meter } from '@/components/ui';
import { queueReport, visibleClasses } from '@/lib/attreport';
import Icon from '@/components/Icon';
import { useNav, appsFor } from '@/components/Shell';
import { CLASSES, GRADES, HOUSE_COLOR, fmtDate, schoolDays, today, addDays } from '@/lib/data';
import Scanner from '@/components/Scanner';
import SwipeDeck from '@/components/SwipeDeck';
import { PERIODS } from '@/lib/extras';
import { downloadXlsx } from '@/lib/io';

export default function Attendance() {
  const { d, me, role, update, can, emp, activeStudents, showToast } = useStore();
  const T = today();
  const { go } = useNav();
  const mine = appsFor(role, (d as any).appOverrides, (d as any).userApps?.[me?.id]).map((a: any) => a.id);
  const [cls, setCls] = useState<string>(() => (role === 'teacher' && me?.classOf ? me.classOf : visibleClasses(d, me, role, CLASSES)[0] || '6A'));
  const [date, setDate] = useState(T);
  const [period, setPeriod] = useState('Day');
  const [view, setView] = useState<'mark' | 'register'>('mark');
  const [scan, setScan] = useState(false);
  const [deck, setDeck] = useState(false);
  const { intent, clearIntent } = useNav();
  useEffect(() => { if (intent?.deck) { setDeck(true); clearIntent(); } }, [intent]);
  const key = period === 'Day' ? `${cls}|${date}` : `${cls}|${date}|${period}`;
  const rec = d.att[key];
  const kids = activeStudents.filter((s) => s.cls === cls).sort((a, b) => a.roll - b.roll);
  const locked = rec?.submitted && role !== 'principal';
  const editable = can('classAtt') && !locked;
  const days = [...schoolDays(9), T];

  const allowedCls = visibleClasses(d, me, role, CLASSES);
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
    });
  const allPresent = () =>
    update((x) => {
      x.att[key] ||= { marks: {}, by: me.id, submitted: false };
      kids.forEach((k) => { if (!x.att[key].marks[k.id]) x.att[key].marks[k.id] = 'P'; });
    });
  const submit = () => {
    const missing = kids.filter((k) => !rec?.marks?.[k.id]).length;
    if (missing) return showToast(`Mark ${missing} more student${missing > 1 ? 's' : ''} first`);
    update((x: any) => { x.att[key].submitted = true; x.att[key].by = me.id; queueReport(x, { kind: 'class', scope: cls, title: `Class ${cls} attendance · ${date}`, date, marks: x.att[key].marks, how: x.att[key].how, by: me.id }); }, { area: 'Attendance', what: `Submitted attendance · ${cls} · ${date}` });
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

  return (
    <div className="page">
      {deck && <SwipeDeck kids={kids} marks={rec?.marks || {}} onMark={mark} onClose={() => setDeck(false)} title={`Grade ${cls} · ${fmtDate(date)}${period !== 'Day' ? ` · Period ${period.slice(1)}` : ''}`} pct={pct} />}
      <div className="att-modes" role="tablist" aria-label="Attendance method">
        <button className="on" role="tab" aria-selected="true"><Icon n="attendance" s={18} />Manual</button>
        {editable && <button id="att-deck" role="tab" onClick={() => setDeck(true)}><Icon n="attendance" s={18} />Swipe cards</button>}
        {mine.includes('board') && <button role="tab" onClick={() => go('board')}><Icon n="attendance" s={18} />Swipe board</button>}
        {mine.includes('rfid') && <button role="tab" onClick={() => go('rfid')}><Icon n="card" s={18} />RFID card</button>}
        {mine.includes('face') && <button role="tab" onClick={() => go('face')}><Icon n="people" s={18} />Face scan</button>}
      </div>
      <Ribbon
        actions={[
          { label: view === 'mark' ? 'Monthly register' : 'Back to marking', icon: 'calendar', onClick: () => setView(view === 'mark' ? 'register' : 'mark') },
          { label: 'Scan cards', icon: 'card', onClick: () => setScan(true), disabled: !editable || view !== 'mark' },
          { label: 'Mark rest present', icon: 'check', onClick: allPresent, disabled: !editable || view !== 'mark' },
          { label: rec?.submitted ? 'Submitted' : 'Submit attendance', icon: 'shield', primary: !rec?.submitted, onClick: submit, disabled: !editable || rec?.submitted },
        ]}
        right={
          <span className="toolrow">
            <select value={period} onChange={(e) => setPeriod(e.target.value)} aria-label="Period" style={{ height: 34 }}>
              <option value="Day">Whole day</option>
              {PERIODS.map((p, i) => <option key={p} value={`P${i + 1}`}>Period {i + 1} · {p}</option>)}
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
        listTitle={<>Grade {cls}<small>{fmtDate(date)} · {kids.length} students · {rec?.submitted ? `submitted by ${emp(rec.by)?.name}` : 'not submitted'}</small></>}
        list={view === 'register' ? null : kids.map((k) => {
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
            <h2>Grade {cls}{period !== 'Day' ? ` · Period ${period.slice(1)}` : ''}</h2>
            <p className="read-sub" style={{ marginBottom: 18 }}>Class teacher {d.staff.find((e) => e.classOf === cls)?.name}</p>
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
