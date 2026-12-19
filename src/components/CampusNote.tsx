'use client';
// Shown after a staff check-in: inside or outside the campus, and, when outside or unclear,
// a box for the person's short reason (for example "Election duty" or "Hospital escort").
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Chip } from '@/components/ui';
import { GeoResult, geoLabel, geoTone } from '@/lib/geo';
import { today } from '@/lib/data';

export type CampusCheck = { who: string; name: string; res: GeoResult | null };

export default function CampusNote({ c }: { c: CampusCheck | null }) {
  const { me, update, showToast } = useStore();
  const [reason, setReason] = useState('');
  const [sent, setSent] = useState(false);
  if (!c) return null;
  if (!c.res) return <p id="campus-note" className="muted" style={{ fontSize: 13.5 }}>Checking {c.name}'s location against the campus boundary…</p>;
  if (c.res.status === 'none') return null;
  const flag = c.res.status === 'outside' || c.res.status === 'unclear';
  const mine = c.who === me?.id;
  const save = () => {
    const r = reason.trim(); if (!r) return showToast('Type a short reason');
    update((x: any) => { const row = (x.campusLog || []).find((q: any) => q.id === `CL-${today()}-${c.who}`); if (row) row.reason = r.slice(0, 120); }, { area: 'Campus', what: 'Added a reason for checking in outside the campus' });
    setSent(true); showToast('Reason saved');
  };
  return (
    <div id="campus-note" style={{ display: 'grid', gap: 6, fontSize: 14 }}>
      <span><Chip tone={geoTone(c.res.status)}>{geoLabel(c.res)}</Chip> {c.name}{c.res.why ? ` · ${c.res.why}` : ''}</span>
      {flag && mine && !sent && (
        <span className="toolrow">
          <input id="campus-reason" className="input" placeholder="Why are you outside the campus? (short reason)" value={reason} maxLength={120} onChange={(e) => setReason(e.target.value)} style={{ maxWidth: 340 }} />
          <button className="btn" onClick={save}>Save reason</button>
        </span>
      )}
      {flag && <span className="muted" style={{ fontSize: 13 }}>The attendance still counts. The office, VP and principal see it in Staff desk → Outside campus.</span>}
    </div>
  );
}
