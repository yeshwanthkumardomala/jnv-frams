'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { useNav, appsFor } from '@/components/Shell';
import Scanner from '@/components/Scanner';
import Icon from '@/components/Icon';
import { markPresentIn, periodNow } from '@/lib/mark';

const ALLOWED = ['teacher', 'warden', 'gate'];

/** One place for every way of taking attendance. Used on the Home page and as a floating button everywhere. */
function useOptions() {
  const { d, me, role, update, showToast, activeStudents } = useStore();
  const { go } = useNav();
  const [scan, setScan] = useState(false);
  const ok = (id: string) => appsFor(role, (d as any).appOverrides, (d as any).userApps?.[me?.id]).some((a: any) => a.id === id);
  const people = [...activeStudents, ...d.staff.filter((e: any) => e.status === 'Active')];
  const opts = [
    { k: 'swipe', icon: 'attendance', label: 'Swipe', sub: 'Class board', on: ok('board') || ok('attendance'), run: () => go(ok('board') && me?.classOf ? 'board' : 'attendance') },
    { k: 'deck', icon: 'attendance', label: 'Swipe cards', sub: 'Right present, left absent', on: ok('attendance'), run: () => go('attendance', { deck: true }) },
    { k: 'enroll', icon: 'people', label: 'Enrol face', sub: 'Add a face', on: ok('face'), run: () => go('face', { face: 'enroll' }) },
    { k: 'idface', icon: 'people', label: 'ID + face', sub: 'Type ID, show face', on: ok('face'), run: () => go('face', { face: 'idtype' }) },
    { k: 'rfid', icon: 'card', label: 'RFID card', sub: 'Tap to mark', on: ok('rfid'), run: () => go('rfid') },
    { k: 'qr', icon: 'card', label: 'QR card', sub: 'Scan with camera', on: true, run: () => setScan(true) },
  ].filter((o) => o.on);
  const modal = scan ? <Scanner title={`QR card attendance · ${periodNow().label}`} people={people} onFound={(p) => { update((x: any) => { markPresentIn(x, p.id, 'QR card', me?.id); }, { area: 'Attendance', what: `QR card: ${p.name}` }); showToast(`${p.name} marked present`); }} onClose={() => setScan(false)} /> : null;
  return { opts, modal, show: ALLOWED.includes(role) && !(d as any).cloudGuest };
}

export function QuickPanel() {
  const { opts, modal, show } = useOptions();
  if (!show || !opts.length) return null;
  return (
    <section className="quick-att" aria-label="Attendance shortcuts">
      <h2>Attendance, all ways</h2>
      <div className="quick-grid">{opts.map((o) => <button key={o.k} id={`qa-${o.k}`} className="quick-btn" onClick={o.run}><Icon n={o.icon as any} s={22} /><b>{o.label}</b><small>{o.sub}</small></button>)}</div>
      {modal}
    </section>
  );
}

export function QuickFab() {
  const { opts, modal, show } = useOptions();
  const [open, setOpen] = useState(false);
  if (!show || !opts.length) return null;
  return (
    <>
      <div className="quick-fab">
        {open && <div className="quick-menu" role="menu">{opts.map((o) => <button key={o.k} role="menuitem" id={`qf-${o.k}`} onClick={() => { setOpen(false); o.run(); }}><Icon n={o.icon as any} s={18} />{o.label}</button>)}</div>}
        <button id="quick-fab" className="quick-fab-btn" aria-expanded={open} aria-label="Attendance shortcuts" onClick={() => setOpen(!open)}><Icon n="attendance" s={22} /><span>Attendance</span></button>
      </div>
      {modal}
    </>
  );
}
