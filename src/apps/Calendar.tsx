'use client';
import { useEffect, useRef, useState } from 'react';
import { useStore } from '@/lib/store';
import Icon from '@/components/Icon';
import { Field, Ribbon } from '@/components/ui';
import { addDays, fmtDate, fmtDay, today, ymd, pad } from '@/lib/data';

const START = 6, END = 22, HOUR = 52;
const KIND: Record<string, { label: string; c: string }> = {
  routine: { label: 'Campus routine', c: '#127a57' },
  class: { label: 'Classes', c: '#2b63b5' },
  event: { label: 'Events', c: '#c9780d' },
  meeting: { label: 'Meetings', c: '#6b5bb5' },
  exam: { label: 'Exams', c: '#c03a26' },
};

function weekStart(s: string) {
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const dow = (dt.getDay() + 6) % 7;
  return addDays(s, -dow);
}

export default function CalendarApp() {
  const { d, me, update, showToast } = useStore();
  const T = today();
  const [anchor, setAnchor] = useState(T);
  const [show, setShow] = useState<Record<string, boolean>>({ routine: true, class: true, event: true, meeting: true, exam: true });
  const [adding, setAdding] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const ws = weekStart(anchor);
  const days = Array.from({ length: 6 }, (_, i) => addDays(ws, i));

  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = (7.5 - START) * HOUR;
  }, []);

  const routine = [
    { title: 'Morning check-in', start: '06:15', end: '06:45' },
    { title: 'Assembly', start: '07:40', end: '08:00' },
    { title: 'Games', start: '16:30', end: '17:30' },
    { title: 'Evening study', start: '18:30', end: '20:00' },
    { title: 'Night check-in', start: '21:30', end: '22:00' },
  ];
  const classes = ['08:10', '09:00', '09:50', '11:00', '11:50', '13:30'].map((t, i) => ({ title: `Period ${i + 1}`, start: t, end: `${pad(Number(t.slice(0, 2)) + (Number(t.slice(3)) + 40 >= 60 ? 1 : 0))}:${pad((Number(t.slice(3)) + 40) % 60)}` }));

  const eventsFor = (day: string) => {
    const out: any[] = [];
    if (show.routine) routine.forEach((r) => out.push({ ...r, kind: 'routine' }));
    if (show.class && me?.classOf) classes.forEach((c, i) => (i + day.charCodeAt(9)) % 3 !== 0 && out.push({ ...c, title: `${c.title} · Grade ${me.classOf}`, kind: 'class' }));
    d.events.filter((e) => e.date === day && show[e.kind]).forEach((e) => out.push(e));
    return out;
  };
  const top = (t: string) => (Number(t.slice(0, 2)) + Number(t.slice(3)) / 60 - START) * HOUR;
  const now = new Date();
  const nowTop = (now.getHours() + now.getMinutes() / 60 - START) * HOUR;

  // mini month
  const [y, m] = anchor.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const lead = (first.getDay() + 6) % 7;
  const cells = Array.from({ length: 42 }, (_, i) => ymd(new Date(y, m - 1, 1 - lead + i)));
  const leaves = d.leaves.filter((l) => l.status === 'Approved');

  return (
    <div className="page">
      <Ribbon
        actions={[
          { label: 'New event', icon: 'plus', primary: true, onClick: () => setAdding((a) => !a) },
          { label: 'Today', icon: 'calendar', onClick: () => setAnchor(T) },
          { label: 'Previous week', icon: 'back', onClick: () => setAnchor(addDays(ws, -7)) },
          { label: 'Next week', icon: 'more', onClick: () => setAnchor(addDays(ws, 7)) },
        ]}
        right={<b style={{ fontFamily: 'var(--display)', whiteSpace: 'nowrap' }}>{fmtDate(days[0])} – {fmtDate(days[5])} {days[5].slice(0, 4)}</b>}
      />
      <div className="cal">
        <aside className="cal-side">
          <div className="mini">
            <div style={{ gridColumn: '1/-1', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <b style={{ color: 'var(--ink)', fontSize: 14 }}>{first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</b>
              <span>
                <button aria-label="Previous month" onClick={() => setAnchor(ymd(new Date(y, m - 2, 1)))}>‹</button>
                <button aria-label="Next month" onClick={() => setAnchor(ymd(new Date(y, m, 1)))}>›</button>
              </span>
            </div>
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x, i) => <b key={i}>{x}</b>)}
            {cells.map((c) => (
              <button key={c} className={`${c.slice(5, 7) !== pad(m) ? 'dim' : ''} ${c === T ? 'today' : ''} ${days.includes(c) ? 'sel' : ''}`} onClick={() => setAnchor(c)}>
                {Number(c.slice(8))}
              </button>
            ))}
          </div>
          <div className="cal-legend">
            {Object.entries(KIND).map(([k, v]) => (
              <label key={k}>
                <input type="checkbox" checked={show[k]} onChange={(e) => setShow({ ...show, [k]: e.target.checked })} />
                <i style={{ background: v.c }} />
                {v.label}
              </label>
            ))}
          </div>
          {leaves.length > 0 && (
            <div style={{ marginTop: 18 }}>
              <div className="fgroup-h" style={{ padding: '0 0 6px' }}>Staff on leave</div>
              {leaves.map((l) => (
                <p key={l.id} style={{ fontSize: 13.5, marginBottom: 6 }}>
                  <b>{d.staff.find((e) => e.id === l.eid)?.name}</b>
                  <br />
                  <span className="muted">{fmtDate(l.from)} – {fmtDate(l.to)}</span>
                </p>
              ))}
            </div>
          )}
        </aside>
        <div className="cal-main">
          {adding && <AddEvent onDone={() => setAdding(false)} />}
          <div className="week" ref={scroller}>
            <div className="wk-h" style={{ gridColumn: 1 }} />
            {days.map((dd) => (
              <div key={dd} className={`wk-h ${dd === T ? 'today' : ''}`}>
                {fmtDay(dd).split(' ')[0]}
                <b>{Number(dd.slice(8))}</b>
              </div>
            ))}
            <div className="wk-times">
              {Array.from({ length: END - START + 1 }, (_, i) => <div key={i}>{pad(START + i)}:00</div>)}
            </div>
            {days.map((dd, i) => (
              <div key={dd} className="wk-col" style={{ gridColumn: i + 2, height: (END - START + 1) * HOUR }}>
                {dd === T && nowTop > 0 && nowTop < (END - START) * HOUR && <div className="now-line" style={{ top: nowTop }} />}
                {eventsFor(dd).map((e, j) => (
                  <button key={j} className="ev" style={{ top: top(e.start), height: Math.max(22, top(e.end) - top(e.start) - 2), ['--c' as any]: KIND[e.kind]?.c }} title={`${e.title} ${e.start}–${e.end}`} onClick={() => showToast(`${e.title} · ${e.start}–${e.end}`)}>
                    <b>{e.title}</b>
                    <small>{e.start}–{e.end}</small>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  function AddEvent({ onDone }: { onDone: () => void }) {
    const [f, setF] = useState({ title: '', date: anchor, start: '10:00', end: '11:00', kind: 'event' });
    return (
      <form className="form" style={{ padding: 16, borderBottom: '1px solid var(--line)', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))' }} onSubmit={(e) => {
        e.preventDefault();
        if (!f.title.trim() || f.end <= f.start) return showToast('Add a title and an end after the start');
        update((x) => { x.events.push({ id: 'EV' + Date.now(), ...f }); }, { area: 'Calendar', what: `Added event · ${f.title}` });
        showToast('Event added');
        onDone();
      }}>
        <Field label="Title"><input id="ev-title" className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field label="Date"><input id="ev-date" type="date" className="input" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
        <Field label="Start"><input id="ev-start" type="time" className="input" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} /></Field>
        <Field label="End"><input id="ev-end" type="time" className="input" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} /></Field>
        <Field label="Type">
          <select id="ev-kind" className="input" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>
            <option value="event">Event</option><option value="meeting">Meeting</option><option value="exam">Exam</option>
          </select>
        </Field>
        <div className="form-actions" style={{ alignItems: 'end' }}>
          <button type="button" className="btn" onClick={onDone}>Cancel</button>
          <button className="btn btn-pri">Add</button>
        </div>
      </form>
    );
  }
}
