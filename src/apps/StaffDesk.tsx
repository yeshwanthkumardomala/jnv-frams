'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Avatar, Chip, Empty, Field, Ribbon, Seg, Workspace } from '@/components/ui';
import { addDays, fmtDay, today, pad, nowStamp } from '@/lib/data';
import CampusNote, { CampusCheck } from '@/components/CampusNote';
import { checkInGeo, geoLabel, geoTone, isGeoTeam, mapLink } from '@/lib/geo';

export default function StaffDesk() {
  const { d, me, realMe, update, can, emp, showToast, notify } = useStore();
  const T = today();
  const [folder, setFolder] = useState('attendance');
  const [area, setArea] = useState('');
  const day = d.staffAtt[T] || {};
  const areas = Array.from(new Set(d.staff.map((e) => e.area)));
  const counts = { P: 0, Absent: 0, Leave: 0, Duty: 0, Late: 0 } as Record<string, number>;
  Object.values(day).forEach((v: any) => (counts[v] = (counts[v] || 0) + 1));
  const unmarked = d.staff.length - Object.keys(day).length;
  // Campus boundary: inside or outside for each staff check-in today; exact places only for the location team.
  const team = isGeoTeam(realMe?.role, realMe?.roles);
  const campusLog: any[] = (d as any).campusLog || [];
  const geoToday: Record<string, any> = {};
  campusLog.filter((r) => r.date === T).forEach((r) => (geoToday[r.who] = r));
  const since = addDays(T, -7);
  const outside = campusLog.filter((r) => r.date >= since && (r.status === 'outside' || r.status === 'unclear') && !r.reviewed).sort((a, b) => b.at.localeCompare(a.at));
  const [self, setSelf] = useState<CampusCheck | null>(null);
  const markSelf = () => {
    mark(me.id, 'P'); showToast('Marked present');
    const c = (d as any).campus;
    if (c) { setSelf({ who: me.id, name: me.name, res: null }); checkInGeo(update as any, c, me.id, 'Mark myself present', me.id).then((res) => setSelf((x) => (x ? { ...x, res } : x))); }
  };
  const folders = [
    { id: 'attendance', label: 'Attendance today', icon: 'attendance', count: unmarked, group: 'Staff desk' },
    { id: 'leave', label: 'Leave', icon: 'calendar', count: d.leaves.filter((l) => l.status === 'Pending').length, group: 'Staff desk' },
    { id: 'apply', label: 'Apply for leave', icon: 'plus', group: 'Staff desk' },
    ...(team ? [{ id: 'outside', label: 'Outside campus', icon: 'shield', count: outside.length, group: 'Campus' }] : []),
  ];
  const mark = (id: string, v: string) => update((x) => { (x.staffAtt[T] ||= {})[id] = v; });
  const markAll = () => update((x) => { x.staffAtt[T] ||= {}; x.staff.forEach((e) => { if (!x.staffAtt[T][e.id]) x.staffAtt[T][e.id] = 'P'; }); }, { area: 'Staff', what: 'Marked remaining staff present' });
  const list = d.staff.filter((e) => !area || e.area === area);

  return (
    <div className="page">
      <Ribbon
        actions={[
          { label: 'Mark rest present', icon: 'check', onClick: markAll, disabled: folder !== 'attendance' || !can('staffAtt') },
          { label: 'Mark myself present', icon: 'attendance', onClick: markSelf, disabled: day[me?.id] === 'P' },
        ]}
        right={folder === 'attendance' ? <span className="toolrow"><Chip tone="ok">{counts.P} present</Chip><Chip tone="warn">{counts.Leave} leave</Chip><Chip tone="info">{counts.Duty} duty</Chip><Chip tone="bad">{counts.Absent} absent</Chip><Chip tone="muted">{unmarked} to mark</Chip></span> : null}
      />
      <Workspace
        folders={folders}
        folder={folder}
        onFolder={setFolder}
        hasSelection={folder === 'apply' || folder === 'outside'}
        onBack={() => setFolder('attendance')}
        listTitle={folder === 'leave' ? <>Leave requests<small>{d.leaves.length} this term</small></> : folder === 'outside' ? <>Outside campus<small>last 7 days</small></> : <>Staff attendance<small>{fmtDay(T)}</small></>}
        listTools={folder === 'attendance' ? <select value={area} onChange={(e) => setArea(e.target.value)} aria-label="Area" style={{ height: 34 }}><option value="">All areas</option>{areas.map((a) => <option key={a}>{a}</option>)}</select> : null}
        list={folder === 'leave' ? d.leaves.slice().reverse().map((l) => (
          <div key={l.id} className="item" style={{ alignItems: 'center' }}>
            <Avatar name={emp(l.eid)?.name} size={34} />
            <span style={{ display: 'grid' }}>
              <span className="it-t">{emp(l.eid)?.name}</span>
              <span className="it-s">{l.type} · {fmtDay(l.from)}{l.to !== l.from ? ` – ${fmtDay(l.to)}` : ''} · {l.reason}</span>
            </span>
            <span className="it-m">
              {l.status === 'Pending' && can('approveLeave') ? (
                <span className="toolrow">
                  <button className="btn btn-pri" style={{ height: 30 }} onClick={() => { update((x) => { x.leaves.find((v) => v.id === l.id).status = 'Approved'; }, { area: 'Staff', what: `Leave approved · ${l.id}` }); showToast('Leave approved'); }}>Approve</button>
                  <button className="btn" style={{ height: 30 }} onClick={() => update((x) => { x.leaves.find((v) => v.id === l.id).status = 'Declined'; }, { area: 'Staff', what: `Leave declined · ${l.id}` })}>Decline</button>
                </span>
              ) : <Chip tone={l.status === 'Approved' ? 'ok' : l.status === 'Pending' ? 'warn' : 'muted'}>{l.status}</Chip>}
            </span>
          </div>
        )) : list.map((e) => {
          const v = day[e.id] || '';
          return (
            <div key={e.id} className="item" style={{ alignItems: 'center' }}>
              <Avatar name={e.name} size={32} />
              <span style={{ display: 'grid' }}>
                <span className="it-t">{e.name}</span>
                <span className="it-s">{e.title}</span>
                {geoToday[e.id] && geoToday[e.id].status !== 'none' && <span><Chip tone={geoTone(geoToday[e.id].status)}>{geoLabel(geoToday[e.id])}</Chip></span>}
              </span>
              {can('staffAtt') ? (
                <Seg size="sm" value={v} onChange={(x) => mark(e.id, x)} options={[{ v: 'P', label: 'P', tone: 'ok' }, { v: 'Late', label: 'Late', tone: 'warn' }, { v: 'Leave', label: 'Leave', tone: 'warn' }, { v: 'Duty', label: 'Duty', tone: 'info' }, { v: 'Absent', label: 'A', tone: 'bad' }]} />
              ) : <Chip tone={v === 'P' ? 'ok' : v ? 'warn' : 'muted'}>{v === 'P' ? 'Present' : v || 'Not marked'}</Chip>}
            </div>
          );
        })}
        reading={folder === 'apply' ? <ApplyLeave /> : folder === 'outside' ? <Outside /> : (
          <div className="read">
            <h2>Staff today</h2>
            <p className="read-sub" style={{ marginBottom: 18 }}>{fmtDay(T)} · {d.staff.length} staff</p>
            <CampusNote c={self} />
            <div className="statrow">
              <div className="stat"><b>{counts.P}</b><span>Present</span></div>
              <div className="stat"><b>{counts.Late || 0}</b><span>Late</span></div>
              <div className="stat"><b>{counts.Leave}</b><span>On leave</span></div>
              <div className="stat"><b>{counts.Duty}</b><span>Duty off campus</span></div>
              <div className="stat"><b>{unmarked}</b><span>Not marked</span></div>
            </div>
            <div className="sect">
              <h3>Upcoming leave</h3>
              {d.leaves.filter((l) => l.status === 'Approved' && l.to >= T).length === 0 ? <p className="muted">No one is on leave in the coming days.</p> : (
                <ul className="timeline">{d.leaves.filter((l) => l.status === 'Approved' && l.to >= T).map((l) => <li key={l.id}>{emp(l.eid)?.name} · {l.type}<small>{fmtDay(l.from)} – {fmtDay(l.to)}</small></li>)}</ul>
              )}
            </div>
          </div>
        )}
      />
    </div>
  );

  /** Check-ins outside the campus boundary or with an unclear location, for the office, VP and principal to review. */
  function Outside() {
    const geo: any[] = (d as any).geoLog || [];
    const flaggedPhotos = d.duties.filter((x: any) => x.date >= since && (x.evMeta || []).some((m: any) => m && (m.status === 'outside' || m.status === 'unclear')));
    const accept = (id: string) => update((x: any) => { const r = (x.campusLog || []).find((q: any) => q.id === id); if (r) r.reviewed = { by: me.id, at: nowStamp() }; }, { area: 'Campus', what: `Accepted an outside-campus check-in · ${id}` });
    return (
      <div className="read" style={{ maxWidth: 900 }}>
        <h2>Outside campus</h2>
        <p className="read-sub" style={{ marginBottom: 14 }}>Staff check-ins in the last 7 days that were outside the campus boundary or had an unclear location. Attendance still counts; accept each one once you have checked the reason.</p>
        {!(d as any).campus && <p className="muted">No campus boundary is set yet. The Super admin or school admin can set it in Super admin → School and lists.</p>}
        {outside.length === 0 ? <p className="muted">Nothing to review.</p> : (
          <div className="tbl"><table>
            <thead><tr><th>When</th><th>Staff</th><th>Where</th><th>Reason</th><th>Exact place</th><th /></tr></thead>
            <tbody>{outside.map((r) => {
              const g = geo.find((q) => q.id === r.geo);
              return (
                <tr key={r.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>{r.at.replace('T', ' ')}</td>
                  <td>{emp(r.who)?.name || r.who}<br /><small className="muted">{r.how}</small></td>
                  <td><Chip tone={geoTone(r.status)}>{geoLabel(r)}</Chip>{r.why ? <><br /><small className="muted">{r.why}</small></> : null}</td>
                  <td>{r.reason || <span className="muted">No reason given</span>}</td>
                  <td>{g ? <a href={mapLink(g.lat, g.lng)} target="_blank" rel="noreferrer">Open map (±{g.acc} m)</a> : <span className="muted">Not on this device</span>}</td>
                  <td><button className="btn" style={{ height: 30 }} onClick={() => accept(r.id)}>Accept</button></td>
                </tr>
              );
            })}</tbody>
          </table></div>
        )}
        {flaggedPhotos.length > 0 && (
          <div className="sect">
            <h3>Duty photos outside the campus</h3>
            <ul className="timeline">{flaggedPhotos.map((x: any) => <li key={x.id}>{x.title} · {emp(x.assignee)?.name}<small>{fmtDay(x.date)} · {x.evMeta.filter((m: any) => m && (m.status === 'outside' || m.status === 'unclear')).length} photo(s) flagged · review it in Duties</small></li>)}</ul>
          </div>
        )}
      </div>
    );
  }

  function ApplyLeave() {
    const [f, setF] = useState({ type: 'Casual', from: addDays(T, 1), to: addDays(T, 1), reason: '' });
    return (
      <form className="read" onSubmit={(e) => {
        e.preventDefault();
        if (f.to < f.from) return showToast('End date must be on or after the start');
        const id = `LV-${pad(d.leaves.length + 1)}`;
        update((x) => { x.leaves.push({ id, eid: me.id, ...f, status: 'Pending' }); }, { area: 'Staff', what: `Applied for leave · ${id}` });
        notify(`Leave request from ${me.name}`);
        showToast('Leave request sent');
        setFolder('leave');
      }}>
        <h2 style={{ marginBottom: 6 }}>Apply for leave</h2>
        <p className="read-sub" style={{ marginBottom: 16 }}>Applying as {me?.name}. The principal is notified.</p>
        <div className="form">
          <Field label="Type"><select id="lv-type" className="input" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>{['Casual', 'Earned', 'Medical', 'Duty leave'].map((t) => <option key={t}>{t}</option>)}</select></Field>
          <span />
          <Field label="From"><input id="lv-from" type="date" className="input" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} /></Field>
          <Field label="To"><input id="lv-to" type="date" className="input" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} /></Field>
          <Field label="Reason" wide><textarea id="lv-reason" className="input" value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></Field>
          <div className="form-actions"><button className="btn btn-pri">Send request</button></div>
        </div>
      </form>
    );
  }
}
