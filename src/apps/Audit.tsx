'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Empty } from '@/components/ui';
import { ROLES, fmtStamp } from '@/lib/data';

export default function Audit() {
  const { d, can, emp } = useStore();
  const [area, setArea] = useState('');
  const [q, setQ] = useState('');
  if (!can('audit'))
    return <div className="dash"><Empty icon="shield" title="Restricted" text="The audit trail is visible to the principal. Switch the role at the top to preview it." /></div>;
  const areas = Array.from(new Set(d.audit.map((a) => a.area)));
  const list = d.audit.filter((a) => (!area || a.area === area) && (!q || (a.what + emp(a.by)?.name).toLowerCase().includes(q.toLowerCase())));
  return (
    <div className="dash">
      <div className="dash-h">
        <div>
          <h1>Audit trail</h1>
          <p>Every change is recorded with who made it, in which role, and when. {d.audit.length} entries.</p>
        </div>
        <div className="toolrow">
          <input className="input" style={{ width: 220 }} placeholder="Search entries" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search entries" />
          <select value={area} onChange={(e) => setArea(e.target.value)} style={{ height: 40 }} aria-label="Area">
            <option value="">All areas</option>
            {areas.map((a) => <option key={a}>{a}</option>)}
          </select>
        </div>
      </div>
      <div className="tbl">
        <table>
          <thead><tr><th>When</th><th>Who</th><th className="hide-sm">Role</th><th>Area</th><th>What</th></tr></thead>
          <tbody>
            {list.map((a, i) => (
              <tr key={i}>
                <td style={{ whiteSpace: 'nowrap' }}>{fmtStamp(a.at)}</td>
                <td>{emp(a.by)?.name}</td>
                <td className="hide-sm">{ROLES.find((r) => r.id === a.role)?.label}</td>
                <td>{a.area}</td>
                <td>{a.what}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
