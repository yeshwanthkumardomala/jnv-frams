'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Avatar, Chip, Empty, Field, Ribbon, Seg, Workspace } from '@/components/ui';
import { addDays, fmtDay, today, pad } from '@/lib/data';

export default function StaffDesk() {
  const { d, me, update, can, emp, showToast, notify } = useStore();
  const T = today();
  const [folder, setFolder] = useState('attendance');
  const [area, setArea] = useState('');
  const day = d.staffAtt[T] || {};
  const areas = Array.from(new Set(d.staff.map((e) => e.area)));
  const counts = { P: 0, Absent: 0, Leave: 0, Duty: 0, Late: 0 } as Record<string, number>;
  Object.values(day).forEach((v: any) => (counts[v] = (counts[v] || 0) + 1));
  const unmarked = d.staff.length - Object.keys(day).length;
  const folders = [
    { id: 'attendance', label: 'Attendance today', icon: 'attendance', count: unmarked, group: 'Staff desk' },
    { id: 'leave', label: 'Leave', icon: 'calendar', count: d.leaves.filter((l) => l.status === 'Pending').length, group: 'Staff desk' },
    { id: 'apply', label: 'Apply for leave', icon: 'plus', group: 'Staff desk' },
  ];
  const mark = (id: string, v: string) => update((x) => { (x.staffAtt[T] ||= {})[id] = v; });
  const markAll = () => update((x) => { x.staffAtt[T] ||= {}; x.staff.forEach((e) => { if (!x.staffAtt[T][e.id]) x.staffAtt[T][e.id] = 'P'; }); }, { area: 'Staff', what: 'Marked remaining staff present' });
  const list = d.staff.filter((e) => !area || e.area === area);

  return (
    <div className="page">
      <Ribbon
        actions={[
          { label: 'Mark rest present', icon: 'check', onClick: markAll, disabled: folder !== 'attendance' || !can('staffAtt') },
          { label: 'Mark myself present', icon: 'attendance', onClick: () => { mark(me.id, 'P'); showToast('Marked present'); }, disabled: day[me?.id] === 'P' },
        ]}
        right={folder === 'attendance' ? <span className="toolrow"><Chip tone="ok">{counts.P} present</Chip><Chip tone="warn">{counts.Leave} leave</Chip><Chip tone="info">{counts.Duty} duty</Chip><Chip tone="bad">{counts.Absent} absent</Chip><Chip tone="muted">{unmarked} to mark</Chip></span> : null}
      />
      <Workspace
        folders={folders}
        folder={folder}
        onFolder={setFolder}
        hasSelection={folder === 'apply'}
        onBack={() => setFolder('attendance')}
        listTitle={folder === 'leave' ? <>Leave requests<small>{d.leaves.length} this term</small></> : <>Staff attendance<small>{fmtDay(T)}</small></>}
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
              </span>
              {can('staffAtt') ? (
                <Seg size="sm" value={v} onChange={(x) => mark(e.id, x)} options={[{ v: 'P', label: 'P', tone: 'ok' }, { v: 'Late', label: 'Late', tone: 'warn' }, { v: 'Leave', label: 'Leave', tone: 'warn' }, { v: 'Duty', label: 'Duty', tone: 'info' }, { v: 'Absent', label: 'A', tone: 'bad' }]} />
              ) : <Chip tone={v === 'P' ? 'ok' : v ? 'warn' : 'muted'}>{v === 'P' ? 'Present' : v || 'Not marked'}</Chip>}
            </div>
          );
        })}
        reading={folder === 'apply' ? <ApplyLeave /> : (
          <div className="read">
            <h2>Staff today</h2>
            <p className="read-sub" style={{ marginBottom: 18 }}>{fmtDay(T)} · {d.staff.length} staff</p>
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
