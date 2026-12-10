'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Chip, Ribbon } from '@/components/ui';
import { CLASSES, today } from '@/lib/data';
import { DAYS, PERIODS } from '@/lib/extras';

const SUBJ_COLOR: Record<string, string> = { Mathematics: '#2b63b5', Science: '#127a57', English: '#6b5bb5', Hindi: '#c9780d', 'Social science': '#a35b2a', 'Computer science': '#14857f', Art: '#d0533d', 'Physical education': '#5a7d2a' };

export default function Timetable() {
  const { d, me, role, update, emp, showToast } = useStore();
  const [tab, setTab] = useState<'class' | 'roster' | 'cover'>('class');
  const [cls, setCls] = useState(role === 'teacher' && me?.classOf ? me.classOf : '9A');
  const T = today();
  const [y, m, dd] = T.split('-').map(Number);
  const dow = (new Date(y, m - 1, dd).getDay() + 6) % 7;
  const todayName = DAYS[dow] || 'Sat';
  const onLeave = d.leaves.filter((l) => l.status === 'Approved' && l.from <= T && l.to >= T).map((l) => l.eid);
  const needCover = onLeave.flatMap((eid) =>
    CLASSES.flatMap((c) => PERIODS.map((p, pi) => ({ c, p, pi, subj: d.timetable[c]?.[DAYS.indexOf(todayName)]?.[pi] })).filter((x) => x.subj && d.subjTeacher[x.subj] === eid).map((x) => ({ ...x, eid }))),
  );
  const coverOf = (k: string) => (d.cover as any[]).find((c) => c.key === k);
  const free = d.staff.filter((e) => (e.role === 'teacher' || e.role === 'warden') && !onLeave.includes(e.id));

  return (
    <div className="page">
      <Ribbon
        actions={[
          { label: 'Class timetable', icon: 'calendar', primary: tab === 'class', onClick: () => setTab('class') },
          { label: 'Duty roster', icon: 'dutylog', primary: tab === 'roster', onClick: () => setTab('roster') },
          { label: `Cover today${needCover.length ? ` (${needCover.length})` : ''}`, icon: 'people', primary: tab === 'cover', onClick: () => setTab('cover') },
        ]}
        right={tab === 'class' ? <select value={cls} onChange={(e) => setCls(e.target.value)} aria-label="Grade" style={{ height: 34 }}>{CLASSES.map((c) => <option key={c} value={c}>Grade {c}</option>)}</select> : null}
      />
      <div className="dash" style={{ maxWidth: 1300 }}>
        {tab === 'class' && (
          <>
            <div className="dash-h"><div><h1>Grade {cls} timetable</h1><p>Class teacher {d.staff.find((e) => e.classOf === cls)?.name} · {PERIODS.length} periods a day</p></div></div>
            <div className="tbl">
              <table>
                <thead><tr><th>Day</th>{PERIODS.map((p, i) => <th key={p}>P{i + 1} · {p}</th>)}</tr></thead>
                <tbody>
                  {DAYS.map((day, di) => (
                    <tr key={day} style={{ background: day === todayName ? 'var(--sel)' : undefined }}>
                      <td><b>{day}</b></td>
                      {PERIODS.map((_, pi) => {
                        const s = d.timetable[cls][di][pi];
                        return (
                          <td key={pi} style={{ borderLeft: `3px solid ${SUBJ_COLOR[s]}`, minWidth: 120 }}>
                            <b style={{ fontWeight: 600, fontSize: 13.5 }}>{s}</b>
                            <div className="muted" style={{ fontSize: 12.5 }}>{emp(d.subjTeacher[s])?.name}</div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        {tab === 'roster' && (
          <>
            <div className="dash-h"><div><h1>Duty roster this week</h1><p>Rotations are spread evenly across teaching staff; house masters take night check-ins.</p></div></div>
            <div className="tbl">
              <table>
                <thead><tr><th>Day</th><th>Morning rounds</th><th>Games</th><th>Evening study</th><th>Night check-in</th></tr></thead>
                <tbody>
                  {d.roster.map((r: any) => (
                    <tr key={r.day} style={{ background: r.day === todayName ? 'var(--sel)' : undefined }}>
                      <td><b>{r.day}</b></td>
                      {['morning', 'games', 'study', 'night'].map((k) => <td key={k} style={{ fontWeight: r[k] === me?.id ? 700 : 400 }}>{emp(r[k])?.name}{r[k] === me?.id && ' (you)'}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        {tab === 'cover' && (
          <>
            <div className="dash-h"><div><h1>{needCover.length ? `${needCover.length} periods need cover today` : 'No cover needed today'}</h1><p>Built from approved leave: {onLeave.map((e) => emp(e)?.name).join(', ') || 'no one'} on leave.</p></div></div>
            {needCover.length > 0 && (
              <div className="tbl">
                <table>
                  <thead><tr><th>Period</th><th>Grade</th><th>Subject</th><th>Absent teacher</th><th>Cover</th></tr></thead>
                  <tbody>
                    {needCover.map((x) => {
                      const k = `${T}|${x.c}|${x.pi}`;
                      const cv = coverOf(k);
                      return (
                        <tr key={k}>
                          <td>P{x.pi + 1} · {x.p}</td>
                          <td>{x.c}</td>
                          <td>{x.subj}</td>
                          <td>{emp(x.eid)?.name}</td>
                          <td>
                            {cv ? <Chip tone="ok">{emp(cv.by)?.name}</Chip> : (
                              <select defaultValue="" aria-label="Choose cover" onChange={(e) => { const v = e.target.value; update((xx) => { (xx.cover as any[]).push({ key: k, by: v }); }, { area: 'Timetable', what: `Cover set · ${x.c} P${x.pi + 1}` }); showToast('Cover assigned'); }} style={{ height: 32 }}>
                                <option value="" disabled>Choose a teacher</option>
                                {free.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                              </select>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
