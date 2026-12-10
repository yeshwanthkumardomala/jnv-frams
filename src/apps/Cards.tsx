'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Avatar, Chip, Ribbon, Workspace } from '@/components/ui';
import { CLASSES, HOUSE_COLOR } from '@/lib/data';
import { CARD_FLOW } from '@/lib/extras';

const TONE = (s: string) => (['Issued', 'Active', 'Replaced'].includes(s) ? 'ok' : ['Lost', 'Damaged', 'Revoked', 'Rejected', 'Expired'].includes(s) ? 'bad' : ['Approved', 'Printed'].includes(s) ? 'info' : 'warn');
const NEXT: Record<string, string[]> = {
  Draft: ['Pending approval'],
  'Pending approval': ['Approved', 'Rejected'],
  Approved: ['Printed'],
  Printed: ['Issued'],
  Issued: ['Lost', 'Damaged', 'Revoked'],
  Lost: ['Replacement requested'],
  Damaged: ['Replacement requested'],
  'Replacement requested': ['Replaced'],
  Rejected: ['Draft'],
};

export default function Cards() {
  const { d, update, can, activeStudents, showToast } = useStore();
  const [folder, setFolder] = useState('students:all');
  const [status, setStatus] = useState('');
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const isStaff = folder === 'staff';
  const cls = folder.startsWith('students:') ? folder.slice(9) : 'all';
  const store = isStaff ? d.staffCards : d.cards;
  const people = isStaff ? d.staff : activeStudents.filter((s) => cls === 'all' || s.cls === cls);
  const list = people.filter((p) => !status || (store[p.id] || 'Draft') === status);
  const counts: Record<string, number> = {};
  people.forEach((p) => { const s = store[p.id] || 'Draft'; counts[s] = (counts[s] || 0) + 1; });
  const folders = [
    { id: 'students:all', label: 'All students', icon: 'card', group: 'Student cards', count: activeStudents.length },
    ...CLASSES.map((c) => ({ id: 'students:' + c, label: `Grade ${c}`, icon: 'folder', group: 'Student cards' })),
    { id: 'staff', label: 'Staff cards', icon: 'card', group: 'Staff cards', count: d.staff.length },
  ];
  const move = (ids: string[], to: string) => {
    if (!ids.length) return;
    update((x) => { const st = isStaff ? x.staffCards : x.cards; ids.forEach((id) => (st[id] = to)); }, { area: 'Cards', what: `${ids.length} card${ids.length > 1 ? 's' : ''} → ${to}` });
    setPicked(new Set());
    showToast(`${ids.length} card${ids.length > 1 ? 's' : ''} moved to ${to.toLowerCase()}`);
  };
  const sel = Array.from(picked);
  const common = sel.length ? (NEXT[store[sel[0]] || 'Draft'] || []).filter((n) => sel.every((id) => (NEXT[store[id] || 'Draft'] || []).includes(n))) : [];
  const editable = can('cards');

  return (
    <div className="page">
      <Ribbon
        actions={[
          { label: 'Select all shown', icon: 'check', onClick: () => setPicked(new Set(list.map((p) => p.id))), hide: !editable },
          { label: 'Clear selection', icon: 'x', onClick: () => setPicked(new Set()), disabled: !sel.length, hide: !editable },
          ...common.map((n) => ({ label: `Move to ${n.toLowerCase()}`, icon: 'card', primary: true, onClick: () => move(sel, n), hide: !editable })),
        ]}
        right={<span className="muted" style={{ fontSize: 13.5 }}>{sel.length ? `${sel.length} selected` : `${list.length} cards`}</span>}
      />
      <Workspace
        folders={folders}
        folder={folder}
        onFolder={(f) => { setFolder(f); setPicked(new Set()); setStatus(''); }}
        hasSelection={false}
        onBack={() => {}}
        listTitle={<>{folders.find((f) => f.id === folder)?.label}<small>Tick cards, then move them along the pipeline</small></>}
        listTools={<select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status" style={{ height: 34 }}><option value="">All statuses</option>{CARD_FLOW.map((s) => <option key={s}>{s}</option>)}</select>}
        list={list.slice(0, 150).map((p) => {
          const s = store[p.id] || 'Draft';
          return (
            <label key={p.id} className={`item ${picked.has(p.id) ? 'on' : ''}`} style={{ alignItems: 'center', cursor: editable ? 'pointer' : 'default' }}>
              {editable ? <input type="checkbox" checked={picked.has(p.id)} onChange={(e) => { const n = new Set(picked); e.target.checked ? n.add(p.id) : n.delete(p.id); setPicked(n); }} style={{ width: 18, height: 18, accentColor: 'var(--brand)' }} /> : <Avatar name={p.name} size={30} />}
              <span style={{ display: 'grid' }}>
                <span className="it-t">{p.name}</span>
                <span className="it-s">{isStaff ? p.title : `${p.id} · Grade ${p.cls} · ${p.house}`}</span>
              </span>
              <Chip tone={TONE(s)}>{s}</Chip>
            </label>
          );
        })}
        reading={
          <div className="read">
            <h2>Card pipeline</h2>
            <p className="read-sub" style={{ marginBottom: 18 }}>{isStaff ? 'Staff' : cls === 'all' ? 'All students' : `Grade ${cls}`} · each card carries a SHA-256 token, never personal details</p>
            <div className="hbars">
              {CARD_FLOW.filter((s) => counts[s]).map((s) => (
                <div key={s} className="hbar" style={{ gridTemplateColumns: '170px minmax(0,1fr) 44px' }}>
                  <span className="bl" style={{ fontWeight: 500 }}>{s}</span>
                  <span className="bt"><i style={{ width: `${(counts[s] / people.length) * 100}%`, background: `var(--${TONE(s) === 'ok' ? 'brand' : TONE(s) === 'bad' ? 'bad' : TONE(s) === 'info' ? 'info' : 'accent'})` }} /></span>
                  <span className="num">{counts[s]}</span>
                </div>
              ))}
            </div>
            <div className="sect">
              <h3>How a card moves</h3>
              <ol style={{ margin: 0, paddingLeft: 20, color: 'var(--ink-2)', fontSize: 14, display: 'grid', gap: 4 }}>
                <li>Office creates drafts from the roster and checks photos.</li>
                <li>The principal approves the proof sheet.</li>
                <li>Cards are printed, then issued in class.</li>
                <li>A lost or damaged card is blocked at once and a replacement is requested.</li>
              </ol>
            </div>
            {!isStaff && (
              <div className="sect">
                <h3>Photos missing</h3>
                <p className="muted" style={{ fontSize: 14 }}>Sample data has no photos, so every card uses initials on the house colour. Photo upload arrives with the backend.</p>
                <div className="toolrow" style={{ marginTop: 10 }}>
                  {people.slice(0, 12).map((p: any) => <Avatar key={p.id} name={p.name} color={HOUSE_COLOR[p.house]} size={30} />)}
                </div>
              </div>
            )}
          </div>
        }
      />
    </div>
  );
}
