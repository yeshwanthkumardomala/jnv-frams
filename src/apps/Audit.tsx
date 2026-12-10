'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Empty } from '@/components/ui';
import { ROLES, fmtStamp } from '@/lib/data';
import { downloadXlsx } from '@/lib/io';

export default function Audit() {
  const { d, can, emp } = useStore();
  const [area, setArea] = useState('');
  const [q, setQ] = useState('');
  const [who, setWho] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  if (!can('audit'))
    return <div className="dash"><Empty icon="shield" title="Restricted" text="The audit trail is visible to the principal. Sign in as the principal to see it." /></div>;
  const areas = Array.from(new Set(d.audit.map((a) => a.area)));
  const people = Array.from(new Set(d.audit.map((a) => a.by))).map((id) => emp(id)).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name));
  const list = d.audit.filter((a) => (!area || a.area === area) && (!who || a.by === who) && (!from || a.at.slice(0, 10) >= from) && (!to || a.at.slice(0, 10) <= to) && (!q || (a.what + emp(a.by)?.name).toLowerCase().includes(q.toLowerCase())));
  const exp = () => downloadXlsx('audit-trail.xlsx', [{ name: 'Audit', rows: [['When', 'Staff ID', 'Name', 'Role', 'Area', 'What'], ...list.map((a) => [a.at.replace('T', ' '), emp(a.by)?.login || '', emp(a.by)?.name || '', ROLES.find((r) => r.id === a.role)?.label || '', a.area, a.what])] }]);
  return (
    <div className="dash">
      <div className="dash-h">
        <div>
          <h1>Audit trail</h1>
          <p>Every change is recorded with who made it, in which role, and when. {d.audit.length} entries, {list.length} shown.</p>
        </div>
        <div className="toolrow">
          <input className="input" style={{ width: 220 }} placeholder="Search entries" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search entries" />
          <select value={area} onChange={(e) => setArea(e.target.value)} style={{ height: 40 }} aria-label="Area">
            <option value="">All areas</option>
            {areas.map((a) => <option key={a}>{a}</option>)}
          </select>
          <select value={who} onChange={(e) => setWho(e.target.value)} style={{ height: 40 }} aria-label="Who">
            <option value="">Everyone</option>
            {people.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
          <input type="date" className="input" style={{ width: 150 }} value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
          <input type="date" className="input" style={{ width: 150 }} value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
          <button className="btn" onClick={exp}>Export {list.length}</button>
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
