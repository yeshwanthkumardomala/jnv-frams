'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useStore } from '@/lib/store';
import Icon from '@/components/Icon';
import { Avatar, Chip, Confirm, Empty, Meter } from '@/components/ui';
import { CLASSES, HOUSES, HOUSE_COLOR, SESSIONS, nowStamp, today } from '@/lib/data';
import { PERIODS } from '@/lib/extras';

type Ev = { at: string; uid: string; kind: 'ok' | 'dup' | 'wrong' | 'unknown' | 'locked'; text: string; sid?: string };

// Turns whatever a reader sends into a clean card UID: "04 a1 b2 00", "04:A1:B2:00", "04A1B200" → "04A1B200".
// Many USB readers type the UID as a decimal number instead; that is converted back to hex.
const clean = (raw: string) => raw.replace(/^UID[:=\s]*/i, '').replace(/[^0-9a-f]/gi, '').toUpperCase();
const lookup = (map: Record<string, string>, raw: string) => {
  const hex = clean(raw);
  if (map[hex]) return { uid: hex, sid: map[hex] };
  if (/^\d{6,12}$/.test(raw.trim())) {
    const h = Number(raw.trim()).toString(16).toUpperCase().padStart(8, '0');
    if (map[h]) return { uid: h, sid: map[h] };
    // some readers send the bytes in reverse order
    const rev = h.match(/../g)!.reverse().join('');
    if (map[rev]) return { uid: rev, sid: map[rev] };
  }
  return { uid: hex || raw.trim(), sid: undefined as string | undefined };
};

function beep(ok: boolean) {
  try {
    const A = (window as any).AudioContext || (window as any).webkitAudioContext;
    const c = new A();
    const o = c.createOscillator();
    const g = c.createGain();
    o.frequency.value = ok ? 880 : 220;
    g.gain.value = 0.08;
    o.connect(g); g.connect(c.destination);
    o.start(); o.stop(c.currentTime + (ok ? 0.12 : 0.35));
    setTimeout(() => c.close(), 600);
  } catch {}
}

export default function Rfid() {
  const { d, can, me, update, showToast, stu, activeStudents, prefs } = useStore();
  const T = today();
  const [tab, setTab] = useState<'tap' | 'enrol' | 'log'>('tap');
  const [mode, setMode] = useState<'class' | 'hostel'>(me?.role === 'warden' ? 'hostel' : 'class');
  const [cls, setCls] = useState<string>(me?.classOf || '6A');
  const [period, setPeriod] = useState('P1');
  const [house, setHouse] = useState<string>(me?.house || HOUSES[0]);
  const [session, setSession] = useState<string>(SESSIONS[0]);
  const [feed, setFeed] = useState<Ev[]>([]);
  const [text, setText] = useState('');
  const [serial, setSerial] = useState<'off' | 'on' | 'unsupported' | 'error'>('off');
  const inRef = useRef<HTMLInputElement>(null);
  const lastTap = useRef<Record<string, number>>({});
  const portRef = useRef<any>(null);

  const key = period === 'Day' ? `${cls}|${T}` : `${cls}|${T}|${period}`;
  const rec = d.att[key];
  const kids = activeStudents.filter((s) => s.cls === cls);
  const rc = d.checkins.find((c) => c.date === T && c.house === house && c.session === session);
  const residents = activeStudents.filter((s) => s.house === house);
  const people = mode === 'class' ? kids : residents;
  const marks: Record<string, string> = (mode === 'class' ? rec?.marks : rc?.marks) || {};
  const present = people.filter((p) => marks[p.id] === 'P').length;
  const closed = mode === 'class' ? !!rec?.submitted : rc?.status === 'closed';
  const ready = mode === 'class' ? can('classAtt') : can('checkin');
  const mapRef = useRef(d.rfid as Record<string, string>);
  mapRef.current = (d as any).rfid || {};

  const push = (e: Ev) => {
    setFeed((f) => [e, ...f].slice(0, 60));
    if (prefs.sound) beep(e.kind === 'ok');
    update((x: any) => { (x.rfidLog ||= []).unshift({ at: e.at, uid: e.uid, kind: e.kind, text: e.text, sid: e.sid, mode, where: mode === 'class' ? `${cls} ${period}` : `${house} ${session}` }); x.rfidLog.length = Math.min(x.rfidLog.length, 300); });
  };

  const tap = useCallback((raw: string) => {
    const { uid, sid } = lookup(mapRef.current, raw);
    const at = nowStamp();
    if (!uid) return;
    if (!sid) return push({ at, uid, kind: 'unknown', text: 'Card not registered. Enrol it first.' });
    const s = stu(sid);
    if (!s) return push({ at, uid, kind: 'unknown', text: 'Card belongs to a student no longer on roll.', sid });
    if (closed) return push({ at, uid, kind: 'locked', text: `${mode === 'class' ? 'Attendance is submitted' : 'Roll call is closed'}. No more taps.`, sid });
    if (mode === 'hostel' && !rc) return push({ at, uid, kind: 'locked', text: 'Start the roll call first.', sid });
    if (mode === 'class' ? s.cls !== cls : s.house !== house)
      return push({ at, uid, kind: 'wrong', text: `${s.name} is in ${mode === 'class' ? `class ${s.cls}` : `${s.house} house`}, not ${mode === 'class' ? cls : house}.`, sid });
    const now = Date.now();
    if (lastTap.current[uid] && now - lastTap.current[uid] < 10000) return push({ at, uid, kind: 'dup', text: `${s.name} just tapped (ignored).`, sid });
    lastTap.current[uid] = now;
    update((x: any) => {
      if (mode === 'class') { x.att[key] ||= { marks: {}, by: me.id, submitted: false }; x.att[key].marks[sid] = 'P'; }
      else { const c = x.checkins.find((v: any) => v.id === rc.id); c.marks[sid] = 'P'; }
    });
    push({ at, uid, kind: 'ok', text: `${s.name} · ${s.cls} · ${s.house} marked present`, sid });
  }, [mode, cls, house, session, period, rec, rc, closed, d.checkins.length]);

  // Keep the input focused so a USB reader (which "types" the UID) always lands in it.
  useEffect(() => {
    if (tab !== 'tap') return;
    const t = setInterval(() => { if (document.activeElement === document.body) inRef.current?.focus(); }, 800);
    inRef.current?.focus();
    return () => clearInterval(t);
  }, [tab]);

  // Reader connected by USB cable to an ESP32/Arduino (Web Serial, Chrome or Edge). One UID per line.
  const connectSerial = async () => {
    const nav: any = navigator;
    if (!nav.serial) return setSerial('unsupported');
    try {
      const port = await nav.serial.requestPort();
      await port.open({ baudRate: 115200 });
      portRef.current = port;
      setSerial('on');
      const dec = new TextDecoderStream();
      port.readable.pipeTo(dec.writable).catch(() => {});
      const rd = dec.readable.getReader();
      let buf = '';
      (async () => {
        try {
          for (;;) {
            const { value, done } = await rd.read();
            if (done) break;
            buf += value;
            let i;
            while ((i = buf.search(/[\r\n]/)) >= 0) { const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (line) tapRef.current(line); }
          }
        } catch {}
        setSerial('off');
      })();
    } catch { setSerial('error'); }
  };
  const tapRef = useRef(tap);
  tapRef.current = tap;
  useEffect(() => () => { try { portRef.current?.close(); } catch {} }, []);

  const startRoll = () => {
    update((x) => {
      const m: Record<string, string> = {};
      const out = new Set(x.passes.filter((p) => p.status === 'Out').map((p) => p.sid));
      const sick = new Set(x.health.filter((h: any) => !h.out).map((h: any) => h.sid));
      residents.forEach((s) => { if (out.has(s.id)) m[s.id] = 'Pass'; else if (sick.has(s.id)) m[s.id] = 'Sick'; });
      x.checkins.push({ id: `CI-${x.checkins.length + 1}`, date: T, house, session, marks: m, status: 'open', by: me.id, closedAt: null });
    }, { area: 'Hostel', what: `Started ${session} check-in · ${house} (RFID)` });
  };
  const finish = () => {
    if (mode === 'class') {
      update((x: any) => { x.att[key] ||= { marks: {}, by: me.id, submitted: false }; kids.forEach((k) => { if (!x.att[key].marks[k.id]) x.att[key].marks[k.id] = 'A'; }); x.att[key].submitted = true; x.att[key].by = me.id; }, { area: 'Attendance', what: `Submitted attendance · ${cls} · ${T} (RFID)` });
      showToast(`Attendance for ${cls} submitted. Untapped students marked absent.`);
    } else {
      const missing = residents.filter((s) => !marks[s.id]).length;
      update((x) => { const c = x.checkins.find((v) => v.id === rc.id); residents.forEach((s) => { if (!c.marks[s.id]) c.marks[s.id] = 'M'; }); c.status = 'closed'; c.closedAt = nowStamp(); }, { area: 'Hostel', what: `Closed ${session} check-in · ${house} (RFID)${missing ? ` · ${missing} missing` : ''}` });
      showToast(missing ? `Closed. ${missing} not accounted for.` : 'Closed. Everyone present.');
    }
  };

  if (!can('classAtt') && !can('checkin'))
    return <div className="dash"><Empty icon="card" title="Not available for your role" text="RFID attendance is used by teachers, house masters and the principal." /></div>;

  const last = feed[0];
  const tone = (k: string) => (k === 'ok' ? 'ok' : k === 'dup' ? 'warn' : 'bad');
  const notYet = people.filter((p) => !marks[p.id]);
  const sample = people.find((p) => !marks[p.id]) || people[0];
  const uidOf = (sid: string) => Object.entries(mapRef.current).find(([, v]) => v === sid)?.[0] || '';

  return (
    <div className="dash">
      <div className="dash-h">
        <div>
          <h1>RFID attendance</h1>
          <p>Tap a card on the reader to mark a student present. Works with a USB reader that types the card number, an ESP32 reader over USB, or the on-screen simulator.</p>
        </div>
        <div className="toolrow">
          {(['tap', 'enrol', 'log'] as const).map((t) => <button key={t} className={`btn ${tab === t ? 'btn-pri' : ''}`} onClick={() => setTab(t)}>{t === 'tap' ? 'Tap and mark' : t === 'enrol' ? 'Cards' : `Log (${((d as any).rfidLog || []).length})`}</button>)}
        </div>
      </div>

      {tab === 'tap' && (
        <div className="rfid-grid">
          <section className="panel">
            <div className="panel-h"><h2>What are you marking?</h2></div>
            <div className="toolrow" style={{ marginBottom: 10 }}>
              <button className={`btn ${mode === 'class' ? 'btn-pri' : ''}`} onClick={() => setMode('class')} disabled={!can('classAtt')}>Class attendance</button>
              <button className={`btn ${mode === 'hostel' ? 'btn-pri' : ''}`} onClick={() => setMode('hostel')} disabled={!can('checkin')}>Hostel roll call</button>
            </div>
            {mode === 'class' ? (
              <div className="toolrow">
                <select value={cls} onChange={(e) => setCls(e.target.value)} style={{ height: 40 }} aria-label="Class">{CLASSES.map((c) => <option key={c} value={c}>Class {c}</option>)}</select>
                <select value={period} onChange={(e) => setPeriod(e.target.value)} style={{ height: 40 }} aria-label="Period"><option value="Day">Whole day</option>{PERIODS.map((p, i) => <option key={p} value={`P${i + 1}`}>Period {i + 1} · {p}</option>)}</select>
              </div>
            ) : (
              <div className="toolrow">
                <select value={house} onChange={(e) => setHouse(e.target.value)} style={{ height: 40 }} aria-label="House">{HOUSES.map((h) => <option key={h}>{h}</option>)}</select>
                <select value={session} onChange={(e) => setSession(e.target.value)} style={{ height: 40 }} aria-label="Session">{SESSIONS.map((s) => <option key={s}>{s}</option>)}</select>
                {!rc && ready && <button className="btn btn-pri" onClick={startRoll}>Start roll call</button>}
              </div>
            )}

            <div className={`rfid-pad rfid-${last?.kind || 'idle'}`} aria-live="polite">
              <Icon n="card" s={34} />
              {last ? (
                <>
                  <b>{last.kind === 'ok' ? 'Present' : last.kind === 'dup' ? 'Already tapped' : last.kind === 'unknown' ? 'Unknown card' : last.kind === 'wrong' ? 'Wrong group' : 'Cannot mark'}</b>
                  <span>{last.text}</span>
                </>
              ) : (
                <>
                  <b>{closed ? 'Closed' : mode === 'hostel' && !rc ? 'Start the roll call' : 'Waiting for a card'}</b>
                  <span>{closed ? 'This record is submitted.' : 'Tap a card on the reader.'}</span>
                </>
              )}
            </div>

            <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) { tap(text); setText(''); } }} className="toolrow" style={{ marginTop: 10 }}>
              <input ref={inRef} className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Reader input: click here, then tap (or type the card number)" aria-label="Reader input" style={{ flex: 1, minWidth: 220 }} autoComplete="off" />
              <button className="btn">Add</button>
            </form>

            <div className="toolrow" style={{ marginTop: 10 }}>
              <button className="btn" onClick={connectSerial} disabled={serial === 'on'}>{serial === 'on' ? 'Serial reader connected' : 'Connect ESP32 reader (USB)'}</button>
              {serial === 'unsupported' && <span className="muted" style={{ fontSize: 13 }}>This browser can't open serial devices. Use Chrome or Edge on a computer or Android.</span>}
              {serial === 'error' && <span className="muted" style={{ fontSize: 13 }}>Could not connect. Check the cable and that no other app is using the reader.</span>}
            </div>

            <details style={{ marginTop: 14 }}>
              <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Simulator (no hardware needed)</summary>
              <div className="toolrow" style={{ marginTop: 10 }}>
                <select id="rfid-sim" style={{ height: 40, minWidth: 220 }} aria-label="Student card to tap" defaultValue="">
                  <option value="">Choose a student…</option>
                  {people.slice().sort((a, b) => a.name.localeCompare(b.name)).map((p) => <option key={p.id} value={uidOf(p.id)}>{p.name} · {marks[p.id] === 'P' ? 'present' : 'not yet'}</option>)}
                </select>
                <button className="btn btn-pri" onClick={() => { const v = (document.getElementById('rfid-sim') as HTMLSelectElement).value; if (v) tap(v); }}>Tap this card</button>
                <button className="btn" onClick={() => sample && tap(uidOf(sample.id))}>Tap the next student</button>
                <button className="btn" onClick={() => tap('DEADBEEF')}>Tap an unknown card</button>
                <button className="btn" onClick={() => { const o = activeStudents.find((s) => (mode === 'class' ? s.cls !== cls : s.house !== house)); if (o) tap(uidOf(o.id)); }}>Tap a wrong-group card</button>
              </div>
            </details>
          </section>

          <section className="panel">
            <div className="panel-h"><h2>{mode === 'class' ? `Class ${cls}` : `${house} · ${session}`}</h2><Chip tone={closed ? 'ok' : 'warn'}>{closed ? 'Submitted' : 'Open'}</Chip></div>
            <p style={{ font: '600 28px/1.1 var(--display)' }}>{present} <span className="muted" style={{ fontSize: 16, fontWeight: 500 }}>of {people.length} present</span></p>
            <Meter value={people.length ? (present / people.length) * 100 : 0} />
            <div className="toolrow" style={{ margin: '12px 0' }}>
              <Confirm label={mode === 'class' ? 'Submit and mark the rest absent' : 'Close and mark the rest missing'} className="btn btn-pri" onConfirm={finish} />
            </div>
            <h3 style={{ margin: '4px 0 6px', fontSize: 15 }}>Not tapped yet · {notYet.length}</h3>
            <ul className="todo" style={{ maxHeight: 220, overflow: 'auto' }}>
              {notYet.slice(0, 40).map((p) => (
                <li key={p.id}><Avatar name={p.name} src={p.photo} color={HOUSE_COLOR[p.house]} size={28} /><span className="tt"><b>{p.name}</b><small>{p.cls} · {p.house}{marks[p.id] ? ` · ${marks[p.id]}` : ''}</small></span></li>
              ))}
              {!notYet.length && <li className="muted">Everyone is accounted for.</li>}
            </ul>
            <h3 style={{ margin: '14px 0 6px', fontSize: 15 }}>Live taps</h3>
            <ul className="todo" style={{ maxHeight: 220, overflow: 'auto' }}>
              {feed.map((e, i) => <li key={i}><span className="tt"><b>{e.text}</b><small>{e.at.slice(11, 19)} · {e.uid}</small></span><Chip tone={tone(e.kind) as any}>{e.kind === 'ok' ? 'Marked' : e.kind}</Chip></li>)}
              {!feed.length && <li className="muted">No taps yet.</li>}
            </ul>
          </section>
        </div>
      )}

      {tab === 'enrol' && <Enrol />}
      {tab === 'log' && <Log />}
    </div>
  );

  function Enrol() {
    const [q, setQ] = useState('');
    const [sid, setSid] = useState('');
    const [uid, setUid] = useState('');
    const [hit, setHit] = useState('');
    const inv = Object.fromEntries(Object.entries(mapRef.current).map(([u, s]) => [s, u]));
    const list = activeStudents.filter((s) => !q || `${s.name} ${s.id} ${s.cls}`.toLowerCase().includes(q.toLowerCase())).slice(0, 50);
    const save = (e: any) => {
      e.preventDefault();
      const u = clean(uid);
      if (!sid || u.length < 6) return setHit('Choose a student and enter or tap a card number (at least 6 characters).');
      const owner = mapRef.current[u];
      if (owner && owner !== sid) return setHit(`That card already belongs to ${stu(owner)?.name || owner}. Unassign it first.`);
      update((x: any) => { Object.keys(x.rfid).forEach((k) => { if (x.rfid[k] === sid) delete x.rfid[k]; }); x.rfid[u] = sid; }, { area: 'RFID', what: `Card ${u} assigned to ${stu(sid)?.name}` });
      setHit(`Card ${u} is now ${stu(sid)?.name}'s card.`); setUid('');
    };
    return (
      <div style={{ display: 'grid', gap: 14 }}>
        <section className="panel">
          <div className="panel-h"><h2>Assign a card</h2><span className="muted" style={{ fontSize: 13 }}>{Object.keys(mapRef.current).length} cards registered</span></div>
          {can('editPeople') ? (
            <form className="toolrow" onSubmit={save}>
              <select value={sid} onChange={(e) => setSid(e.target.value)} style={{ height: 40, minWidth: 240 }} aria-label="Student">
                <option value="">Choose a student…</option>
                {activeStudents.slice().sort((a, b) => a.name.localeCompare(b.name)).map((s) => <option key={s.id} value={s.id}>{s.name} · {s.cls}</option>)}
              </select>
              <input className="input" value={uid} onChange={(e) => setUid(e.target.value)} placeholder="Tap the new card here, or type its number" aria-label="Card number" style={{ width: 280 }} autoComplete="off" />
              <button className="btn btn-pri">Save card</button>
            </form>
          ) : <p className="muted">Only the office and principal can assign cards.</p>}
          {hit && <p style={{ marginTop: 8, fontSize: 14 }}>{hit}</p>}
        </section>
        <section className="panel">
          <div className="panel-h"><h2>Registered cards</h2><input className="input" style={{ width: 220 }} placeholder="Search a student" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" /></div>
          <div className="tbl" style={{ maxHeight: 360, overflow: 'auto' }}>
            <table>
              <thead><tr><th>Student</th><th>Class</th><th>Card UID</th><th></th></tr></thead>
              <tbody>
                {list.map((s) => (
                  <tr key={s.id}><td>{s.name}</td><td>{s.cls}</td><td><code>{inv[s.id] || '—'}</code></td>
                    <td>{inv[s.id] && (can('editPeople')) && <button className="btn" style={{ height: 28, fontSize: 13 }} onClick={() => update((x: any) => { delete x.rfid[inv[s.id]]; }, { area: 'RFID', what: `Card unassigned from ${s.name}` })}>Unassign</button>}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>These card numbers are sample values for testing. Real cards are read once and saved here. Showing the first 50 matches.</p>
        </section>
      </div>
    );
  }

  function Log() {
    const log: any[] = (d as any).rfidLog || [];
    return (
      <section className="panel">
        <div className="panel-h"><h2>Recent taps</h2>{log.length > 0 && <Confirm label="Clear log" onConfirm={() => update((x: any) => { x.rfidLog = []; })} />}</div>
        {log.length ? (
          <div className="tbl" style={{ maxHeight: 520, overflow: 'auto' }}>
            <table>
              <thead><tr><th>Time</th><th>Card</th><th>Where</th><th>Result</th></tr></thead>
              <tbody>{log.map((l, i) => <tr key={i}><td>{l.at.replace('T', ' ').slice(5, 19)}</td><td><code>{l.uid}</code></td><td>{l.where}</td><td>{l.text}</td></tr>)}</tbody>
            </table>
          </div>
        ) : <p className="muted">No taps recorded yet. The last 300 are kept.</p>}
      </section>
    );
  }
}
