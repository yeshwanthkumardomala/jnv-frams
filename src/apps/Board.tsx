'use client';
import { useEffect, useRef, useState } from 'react';
import { useStore } from '@/lib/store';
import { Avatar } from '@/components/ui';
import { HOUSE_COLOR, today } from '@/lib/data';
import { queueReport } from '@/lib/attreport';
import { periodNow } from '@/apps/Face';
import Scanner from '@/components/Scanner';
import { useNav, appsFor } from '@/components/Shell';

type Mark = 'P' | 'A' | 'L';
const LABEL: Record<Mark, string> = { P: 'Present', A: 'Absent', L: 'Late' };

// Class board: swipe cards (right = present, left = absent, up = late), RFID tap, monitor -> teacher check.
export default function Board() {
  const { d, me, role, update, activeStudents, showToast } = useStore();
  const T = today();
  const cls: string | null = me?.classOf || null;
  const [per, setPer] = useState(() => periodNow().key || 'P1');
  const key = cls ? `${cls}|${T}|${per}` : '';
  const dayKey = cls ? `${cls}|${T}` : '';
  const rec = key ? d.att[key] : null;
  const kids = activeStudents.filter((s: any) => s.cls === cls).sort((a: any, b: any) => a.roll - b.roll);
  const marks: Record<string, Mark> = rec?.marks || {};
  const left = kids.filter((k: any) => !marks[k.id]);
  const top: any = left[0];
  const [mode, setMode] = useState<'teacher' | 'monitor'>('teacher');
  const [hist, setHist] = useState<string[]>([]);
  const [drag, setDrag] = useState({ x: 0, y: 0 });
  const start = useRef<{ x: number; y: number } | null>(null);
  const buf = useRef('');
  const final = !!rec?.submitted;
  const [two, setTwo] = useState(true);
  const pend = useRef<{ rfid?: { sid: string; at: number }; qr?: { sid: string; at: number } }>({});
  /** Card must be read twice, by the RFID reader and by the camera QR, within 5 seconds, and both must be the same student. */
  const got = (kind: 'rfid' | 'qr', sid: string) => {
    const P = pend.current; const now = Date.now();
    (P as any)[kind] = { sid, at: now };
    const o = kind === 'rfid' ? P.qr : P.rfid;
    if (!o || now - o.at > 5000) { showToast(kind === 'rfid' ? 'Card tapped. Now show the QR to the camera.' : 'QR read. Now tap the card on the reader.'); return; }
    pend.current = {};
    const mine = kids.find((k: any) => k.id === sid);
    if (o.sid === sid && mine) { set(sid, 'P', 'RFID + QR'); setHist((h) => [...h, sid]); showToast(`${mine.name} · present (card and camera match)`); return; }
    const nm = (id: string) => d.students.find((s: any) => s.id === id)?.name || id;
    update((x: any) => { x.att[key] ||= { marks: {}, by: me.id, submitted: false }; (x.att[key].mismatch ||= []).push({ time: new Date().toTimeString().slice(0, 5), note: `RFID said ${nm(kind === 'rfid' ? sid : o.sid)}, QR said ${nm(kind === 'qr' ? sid : o.sid)}` }); }, { area: 'Attendance', what: 'Card and camera did not match' });
    showToast('Card and camera do not match. Not marked.');
  };
  const [scan, setScan] = useState(false);
  const { go } = useNav();
  const canFace = appsFor(role, (d as any).appOverrides, (d as any).userApps?.[me?.id]).some((a: any) => a.id === 'face');

  const set = (sid: string, v: Mark | null, how = 'By hand') => update((x: any) => {
    x.att[key] ||= { marks: {}, by: me.id, submitted: false };
    x.att[key].how ||= {};
    if (v) { x.att[key].marks[sid] = v; x.att[key].how[sid] = how; } else { delete x.att[key].marks[sid]; delete x.att[key].how[sid]; }
    x.att[key].by = me.id;
    x.att[key].viaMonitor = mode === 'monitor' || undefined;
  });
  const decide = (v: Mark) => { if (!top || final) return; set(top.id, v); setHist((h) => [...h, top.id]); setDrag({ x: 0, y: 0 }); };
  const undo = () => { const id = hist[hist.length - 1]; if (!id || final) return; set(id, null); setHist((h) => h.slice(0, -1)); };

  // RFID reader behaves like a keyboard: UID then Enter. A tap marks present and removes the card.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (final) return;
      if (e.key === 'Enter') {
        const uid = buf.current.trim().toUpperCase(); buf.current = '';
        if (!uid) return;
        const sid = (d.rfid as any)[uid];
        const s = kids.find((k: any) => k.id === sid);
        if (two) { if (!sid) { showToast('Unknown card'); return; } got('rfid', sid); return; }
        if (!s) { showToast(sid ? 'That card is for another class' : 'Unknown card'); return; }
        set(s.id, 'P', 'RFID'); setHist((h) => [...h, s.id]); showToast(`${s.name} · present`);
      } else if (e.key.length === 1) buf.current += e.key;
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });

  if (!cls) return <div className="page"><div className="panel" style={{ padding: 24 }}>Board mode opens for a class teacher. Sign in with your own login on the class board.</div></div>;
  const monitorDone = !!rec && !left.length && !final && rec.viaMonitor;
  const counts = { P: 0, A: 0, L: 0 } as Record<Mark, number>;
  Object.values(marks).forEach((m) => counts[m]++);
  const canSubmit = role !== 'parent' && role !== 'student' && mode === 'teacher' && !left.length && !final;

  return (
    <div className="page board">
      <div className="board-head">
        <div><h1>Class {cls} · {new Date().toDateString()}</h1>
          <p className="muted">{final ? 'Final: submitted by the teacher' : monitorDone ? 'Waiting for teacher check' : `${left.length} of ${kids.length} students left`}</p></div>
        <div className="toolrow">
          <select aria-label="Period" value={per} onChange={(e) => setPer(e.target.value)} style={{ height: 40 }}>{['P1','P2','P3','P4','P5','P6','P7'].map((q) => <option key={q} value={q}>Period {q.slice(1)}</option>)}</select>
          <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13 }}><input id="board-two" type="checkbox" checked={two} onChange={(e) => setTwo(e.target.checked)} />Card + camera must match</label>
          <button id="board-scan" className="btn primary" disabled={final} onClick={() => setScan(true)}>Scan ID card</button>
          {canFace && <button className="btn" onClick={() => go('face')}>Face scan</button>}
          <button className={`btn${mode === 'teacher' ? ' primary' : ''}`} onClick={() => setMode('teacher')}>Teacher</button>
          <button className={`btn${mode === 'monitor' ? ' primary' : ''}`} onClick={() => setMode('monitor')}>Class monitor</button>
        </div>
      </div>
      <div className="board-main">
        <div className="board-stack" aria-live="polite">
          {top && !final ? (
            <div className="board-card"
              style={{ transform: `translate(${drag.x}px,${drag.y}px) rotate(${drag.x / 18}deg)`, borderColor: drag.x > 60 ? '#2e7d32' : drag.x < -60 ? '#c62828' : drag.y < -60 ? '#ef6c00' : undefined }}
              onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture?.(e.pointerId); start.current = { x: e.clientX, y: e.clientY }; }}
              onPointerMove={(e) => { if (start.current) setDrag({ x: e.clientX - start.current.x, y: Math.min(0, e.clientY - start.current.y) }); }}
              onPointerUp={() => { start.current = null; if (drag.x > 110) decide('P'); else if (drag.x < -110) decide('A'); else if (drag.y < -110) decide('L'); else setDrag({ x: 0, y: 0 }); }}>
              <Avatar name={top.name} src={top.dp || null} size={180} color={(HOUSE_COLOR as any)[top.house]} />
              <h2>{top.name}</h2>
              <p className="muted">Roll {top.roll} · {top.house}</p>
              <span className="board-hint">{drag.x > 60 ? 'Present' : drag.x < -60 ? 'Absent' : drag.y < -60 ? 'Late' : 'Swipe right · left · up'}</span>
            </div>
          ) : (
            <div className="board-card board-done"><h2>{final ? 'Attendance is final' : 'All students marked'}</h2>
              <p>Present {counts.P} · Absent {counts.A} · Late {counts.L}</p></div>
          )}
          <div className="board-btns">
            <button className="btn" onClick={() => decide('A')} disabled={!top || final}>✕ Absent</button>
            <button className="btn" onClick={() => decide('L')} disabled={!top || final}>↑ Late</button>
            <button className="btn primary" onClick={() => decide('P')} disabled={!top || final}>✓ Present</button>
            <button className="btn" onClick={undo} disabled={!hist.length || final}>↶ Undo</button>
          </div>
        </div>
        <div className="board-side">
          <h3>Tap an RFID card to mark present</h3>
          <div className="board-counts"><b>{counts.P}</b> present · <b>{counts.A}</b> absent · <b>{counts.L}</b> late</div>
          <div className="board-list">
            {kids.map((k: any) => (
              <button key={k.id} className={`board-row m-${marks[k.id] || 'none'}`} disabled={final || mode === 'monitor' && false}
                onClick={() => { if (final) return; const order: (Mark | null)[] = ['P', 'A', 'L', null]; set(k.id, order[(order.indexOf(marks[k.id] || null) + 1) % 4]); }}>
                <Avatar name={k.name} src={k.dp || null} size={28} color={(HOUSE_COLOR as any)[k.house]} /> <span>{k.name}</span>
                <em>{marks[k.id] ? LABEL[marks[k.id]] : '—'}</em>
              </button>
            ))}
          </div>
          {monitorDone && mode === 'monitor' && <p className="muted">Marked by the class monitor. The teacher will check and submit.</p>}
          <button className="btn primary" disabled={!canSubmit} onClick={() => {
            update((x: any) => { x.att[key].submitted = true; x.att[key].by = me.id; x.att[key].viaMonitor = undefined;
              queueReport(x, { kind: 'period', scope: cls + '|' + per, title: `Class ${cls} · Period ${per.slice(1)} · ${T}`, date: T, marks: x.att[key].marks, how: x.att[key].how, mismatches: x.att[key].mismatch, by: me.id });
              kids.forEach((k: any) => { x.att[dayKey] ||= { marks: {}, by: me.id, submitted: false }; if (x.att[key].marks[k.id]) x.att[dayKey].marks[k.id] = x.att[key].marks[k.id]; }); },
              { area: 'Attendance', what: `Board attendance checked and submitted · ${cls} · ${T}` });
            showToast('Attendance submitted');
          }}>{final ? 'Submitted' : mode === 'monitor' ? 'Teacher must check and submit' : 'Check and submit'}</button>
        </div>
      </div>
      {scan && <Scanner title={`Class ${cls} · ${two ? 'card check (tap the card too)' : 'scan ID cards'}`} people={two ? activeStudents : kids} onFound={(p) => { if (final) return; if (two) return got('qr', p.id); set(p.id, 'P', 'QR'); setHist((h) => [...h, p.id]); }} onClose={() => setScan(false)} />}
    </div>
  );
}
