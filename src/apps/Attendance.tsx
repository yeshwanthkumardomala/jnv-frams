'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Avatar, Chip, Ribbon, Seg, Workspace, Meter } from '@/components/ui';
import { CLASSES, GRADES, HOUSE_COLOR, fmtDate, schoolDays, today } from '@/lib/data';

export default function Attendance() {
  const { d, me, role, update, can, emp, activeStudents, showToast } = useStore();
  const T = today();
  const [cls, setCls] = useState<string>(role === 'teacher' && me?.classOf ? me.classOf : '6A');
  const [date, setDate] = useState(T);
  const key = `${cls}|${date}`;
  const rec = d.att[key];
  const kids = activeStudents.filter((s) => s.cls === cls).sort((a, b) => a.roll - b.roll);
  const locked = rec?.submitted && role !== 'principal';
  const editable = can('classAtt') && !locked;
  const days = [...schoolDays(9), T];

  const folders = CLASSES.map((c) => ({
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
    update((x) => { x.att[key].submitted = true; x.att[key].by = me.id; }, { area: 'Attendance', what: `Submitted attendance · ${cls} · ${date}` });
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
      <Ribbon
        actions={[
          { label: 'Mark rest present', icon: 'check', onClick: allPresent, disabled: !editable },
          { label: rec?.submitted ? 'Submitted' : 'Submit attendance', icon: 'shield', primary: !rec?.submitted, onClick: submit, disabled: !editable || rec?.submitted },
        ]}
        right={
          <span className="toolrow">
            <input id="att-date" type="date" className="input" style={{ height: 34, width: 160 }} value={date} max={T} onChange={(e) => setDate(e.target.value || T)} aria-label="Date" />
          </span>
        }
      />
      <Workspace
        folders={folders}
        folder={cls}
        onFolder={(f) => setCls(f)}
        hasSelection={false}
        onBack={() => {}}
        listTitle={<>Grade {cls}<small>{fmtDate(date)} · {kids.length} students · {rec?.submitted ? `submitted by ${emp(rec.by)?.name}` : 'not submitted'}</small></>}
        list={kids.map((k) => {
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
        reading={
          <div className="read">
            <h2>Grade {cls}</h2>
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
        }
      />
    </div>
  );
}
