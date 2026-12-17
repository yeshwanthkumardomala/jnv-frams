'use client';
import { useEffect, useState } from 'react';
import { useNav } from '@/components/Shell';
import { useStore } from '@/lib/store';
import Icon from '@/components/Icon';
import { Avatar, Chip, Empty, Ribbon, Seg, Workspace } from '@/components/ui';
import Scanner from '@/components/Scanner';
import { queueReport } from '@/lib/attreport';
import { useCardPair } from '@/lib/cardpair';
import { HOUSES, HOUSE_COLOR, SESSIONS, fmtDay, nowStamp, today, hm } from '@/lib/data';

export default function Hostel() {
  const { d, me, role, update, can, stu, emp, activeStudents, showToast, notify } = useStore();
  const T = today();
  const [house, setHouse] = useState<string>(role === 'warden' && me?.house ? me.house : 'Aravali');
  const [session, setSession] = useState<string>(() => SESSIONS.find((s) => !d.checkins.some((c) => c.date === T && c.house === house && c.session === s)) || 'Night');
  const [sel, setSel] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [scan, setScan] = useState(false);
  const { intent, clearIntent } = useNav();
  useEffect(() => { if (intent?.scan) setScan(true); if (intent) clearIntent(); }, []);

  const rc = d.checkins.find((c) => c.date === T && c.house === house && c.session === session);
  const residents = activeStudents.filter((s) => s.house === house).sort((a, b) => a.room.localeCompare(b.room) || a.name.localeCompare(b.name));
  const outIds = new Set(d.passes.filter((p) => p.status === 'Out').map((p) => p.sid));
  const sickIds = new Set(d.health.filter((h) => !h.out).map((h) => h.sid));

  const folders = HOUSES.flatMap((h) =>
    SESSIONS.map((s) => {
      const c = d.checkins.find((x) => x.date === T && x.house === h && x.session === s);
      const miss = c ? Object.values(c.marks).filter((m) => m === 'M').length : 0;
      return { id: `${h}|${s}`, label: s, group: `${h} house`, color: HOUSE_COLOR[h], count: c?.status === 'closed' ? miss : undefined, icon: 'hostel' };
    }),
  );

  const counts = { P: 0, M: 0, Pass: 0, Sick: 0, none: 0 } as Record<string, number>;
  residents.forEach((s) => {
    const m = rc?.marks?.[s.id];
    counts[m || 'none']++;
  });

  const start = () => {
    update(
      (x) => {
        const marks: Record<string, string> = {};
        residents.forEach((s) => {
          if (outIds.has(s.id)) marks[s.id] = 'Pass';
          else if (sickIds.has(s.id)) marks[s.id] = 'Sick';
        });
        x.checkins.push({ id: `CI-${x.checkins.length + 1}`, date: T, house, session, marks, status: 'open', by: me.id, closedAt: null });
      },
      { area: 'Hostel', what: `Started ${session} check-in · ${house}` },
    );
    showToast(`${session} check-in started for ${house}`);
  };
  const mark = (sid: string, v: string, how = 'By hand') =>
    update((x: any) => {
      const c = x.checkins.find((cc: any) => cc.id === rc.id);
      c.marks[sid] = v; (c.how ||= {})[sid] = how;
    });
  const pair = useCardPair({
    active: !!rc && rc.status === 'open', rfid: (d.rfid as any) || {}, people: residents,
    onMatch: (s) => { mark(s.id, 'P', 'RFID + QR'); showToast(`${s.name} · in (card and camera match)`); },
    onMismatch: (a, b) => { update((x: any) => { const c = x.checkins.find((cc: any) => cc.id === rc.id); (c.mismatch ||= []).push({ time: new Date().toTimeString().slice(0, 5), note: `RFID said ${stu(a)?.name || a}, QR said ${stu(b)?.name || b}` }); }); showToast('Card and camera do not match. Not marked.'); },
    onHint: (m) => showToast(m),
  });
  const allPresent = () =>
    update((x) => {
      const c = x.checkins.find((cc) => cc.id === rc.id);
      residents.forEach((s) => { if (!c.marks[s.id]) c.marks[s.id] = 'P'; });
    });
  const close = () => {
    const unmarked = residents.filter((s) => !rc.marks[s.id]).length;
    const missing = residents.filter((s) => rc.marks[s.id] === 'M').length + unmarked;
    update(
      (x) => {
        const c = x.checkins.find((cc) => cc.id === rc.id);
        residents.forEach((s) => { if (!c.marks[s.id]) c.marks[s.id] = 'M'; });
        c.status = 'closed';
        c.closedAt = nowStamp();
        queueReport(x, { kind: 'house', scope: house, title: `${house} house · ${session} roll call · ${fmtDay(T)}`, date: T, marks: c.marks, how: c.how, mismatches: c.mismatch, by: me.id });
      },
      { area: 'Hostel', what: `Closed ${session} check-in · ${house}${missing ? ` · ${missing} missing` : ''}` },
    );
    if (missing) notify(`${session} check-in, ${house}: ${missing} student${missing > 1 ? 's' : ''} not accounted for`, ['principal', 'vp', 'warden']);
    showToast(missing ? `Closed with ${missing} not accounted for` : 'Closed: everyone accounted for');
  };

  const list = residents.filter((s) => !q || (s.name + s.room + s.cls).toLowerCase().includes(q.toLowerCase()));
  const curStu = sel ? stu(sel) : null;
  const history = d.checkins.filter((c) => c.house === house && c.status === 'closed').slice(-8).reverse();
  const editable = rc?.status === 'open' && can('checkin');

  return (
    <div className="page">
      <Ribbon
        actions={[
          { label: rc ? 'Check-in started' : `Start ${session} check-in`, icon: 'hostel', primary: !rc, disabled: !!rc || !can('checkin'), onClick: start },
          { label: 'Scan cards', icon: 'card', disabled: !editable, onClick: () => setScan(true) },
          { label: 'Mark rest present', icon: 'check', disabled: !editable, onClick: allPresent },
          { label: 'Close check-in', icon: 'shield', disabled: !editable, onClick: close },
        ]}
        right={
          <span className="toolrow" style={{ fontSize: 13.5 }}>
            <Chip tone="ok">{counts.P} in</Chip>
            <Chip tone="bad">{counts.M} missing</Chip>
            <Chip tone="warn">{counts.Pass} on pass</Chip>
            <Chip tone="info">{counts.Sick} health room</Chip>
            {rc?.status === 'open' && <Chip tone="muted">{counts.none} to mark</Chip>}
          </span>
        }
      />
      <Workspace
        folders={folders}
        folder={`${house}|${session}`}
        onFolder={(id) => { const [h, s] = id.split('|'); setHouse(h); setSession(s); setSel(null); }}
        hasSelection={!!curStu}
        onBack={() => setSel(null)}
        listTitle={<>{house} · {session}<small>{rc ? (rc.status === 'open' ? 'In progress' : `Closed at ${rc.closedAt?.slice(11, 16)} by ${emp(rc.by)?.name}`) : 'Not started'} · {residents.length} residents</small></>}
        list={
          <>
            <div className="list-tools">
              <input className="input" placeholder="Find by name, room or grade" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            {!rc && (
              <div className="pad">
                <Empty icon="hostel" title={`${session} check-in has not started`} text={can('checkin') ? 'Start it from the ribbon. Students on a pass or in the health room are marked automatically.' : 'The house master starts check-ins.'} />
              </div>
            )}
            {rc &&
              list.map((s) => {
                const m = rc.marks[s.id];
                return (
                  <div key={s.id} className={`item ${sel === s.id ? 'on' : ''}`} style={{ alignItems: 'center', cursor: 'pointer' }} onClick={() => setSel(s.id)}>
                    <Avatar name={s.name} color={HOUSE_COLOR[s.house]} size={32} />
                    <span style={{ display: 'grid' }}>
                      <span className="it-t">{s.name}</span>
                      <span className="it-s">Room {s.room} · Grade {s.cls}</span>
                    </span>
                    <span onClick={(e) => e.stopPropagation()}>
                      {m === 'Pass' ? <Chip tone="warn">On pass</Chip> : m === 'Sick' ? <Chip tone="info">Health room</Chip> : editable ? (
                        <Seg size="sm" value={m || ''} onChange={(v) => mark(s.id, v)} options={[{ v: 'P', label: 'In', tone: 'ok' }, { v: 'M', label: 'Missing', tone: 'bad' }]} />
                      ) : (
                        <Chip tone={m === 'P' ? 'ok' : m === 'M' ? 'bad' : 'muted'}>{m === 'P' ? 'In' : m === 'M' ? 'Missing' : '—'}</Chip>
                      )}
                    </span>
                  </div>
                );
              })}
          </>
        }
        reading={
          curStu ? (
            <div className="read">
              <div className="read-h">
                <Avatar name={curStu.name} color={HOUSE_COLOR[curStu.house]} size={52} />
                <div>
                  <h2>{curStu.name}</h2>
                  <p className="read-sub">Room {curStu.room} · Grade {curStu.cls} · {curStu.house} house</p>
                </div>
              </div>
              <dl className="kv">
                <div><dt>Guardian</dt><dd>{curStu.guardian} ({curStu.relation})</dd></div>
                <div><dt>Phone</dt><dd>{curStu.phone}</dd></div>
                <div><dt>Blood group</dt><dd>{curStu.blood}</dd></div>
              </dl>
              <div className="sect">
                <h3>Recent check-ins</h3>
                <ul className="timeline">
                  {d.checkins.filter((c) => c.marks[curStu.id]).slice(-6).reverse().map((c) => (
                    <li key={c.id}>{c.session} · {c.marks[curStu.id] === 'P' ? 'In' : c.marks[curStu.id] === 'M' ? 'Missing' : c.marks[curStu.id]}<small>{fmtDay(c.date)}</small></li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="read">
              <h2 style={{ marginBottom: 6 }}>{house} house</h2>
              <p className="read-sub" style={{ marginBottom: 18 }}>House master {emp(d.staff.find((e) => e.house === house)?.id)?.name} · {residents.length} residents</p>
              {rc && counts.M > 0 && (
                <div className="sect" style={{ marginTop: 0 }}>
                  <h3>Not accounted for</h3>
                  <ul className="todo">
                    {residents.filter((s) => rc.marks[s.id] === 'M').map((s) => (
                      <li key={s.id}>
                        <Avatar name={s.name} color={HOUSE_COLOR[s.house]} size={32} />
                        <span className="tt"><b>{s.name}</b><small>Room {s.room} · Guardian {s.phone}</small></span>
                        {can('checkin') && <button className="btn" onClick={() => mark(s.id, 'P')}>Found</button>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="sect">
                <h3>Last check-ins</h3>
                <div className="tbl">
                  <table>
                    <thead><tr><th>Date</th><th>Session</th><th className="num">In</th><th className="num">Missing</th><th className="hide-sm">By</th></tr></thead>
                    <tbody>
                      {history.map((c) => {
                        const v = Object.values(c.marks);
                        return (
                          <tr key={c.id}>
                            <td>{fmtDay(c.date)}</td>
                            <td>{c.session}</td>
                            <td className="num">{v.filter((m) => m === 'P').length}</td>
                            <td className="num" style={{ color: v.includes('M') ? 'var(--bad)' : undefined }}>{v.filter((m) => m === 'M').length}</td>
                            <td className="hide-sm">{emp(c.by)?.name}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )
        }
      />
      {scan && rc && <Scanner title={`${house} · ${session} roll call`} people={residents} onFound={(p) => pair.gotQr(p.id)} onClose={() => setScan(false)} />}
    </div>
  );
}
