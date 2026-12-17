'use client';
import { useState } from 'react';
import { APPS } from './Shell';
import { ROLES } from '@/lib/data';
import { clearUsage, readUsage, setUsageOn, usageOn } from '@/lib/usage';
import { downloadXlsx } from '@/lib/io';

/** Which pages each role actually opens, so the Super admin can decide what to simplify. Counts only, this device only. */
export default function UsagePanel() {
  const [on, setOn] = useState(usageOn());
  const [rows, setRows] = useState(readUsage());
  const label = (id: string) => APPS.find((a) => a.id === id)?.label || id;
  const rl = (id: string) => ROLES.find((r) => r.id === id)?.label || id;
  const toggle = () => { setUsageOn(!on); setOn(!on); setRows(readUsage()); };
  return (
    <section className="panel" id="ah-usage" aria-label="Usage report">
      <div className="panel-h"><h2>Usage report</h2><span className="muted" style={{ fontSize: 13 }}>This device only. Counts of page opens, no names or student data.</span></div>
      <div className="toolrow" style={{ flexWrap: 'wrap' }}>
        <button id="usage-toggle" className={`btn ${on ? '' : 'btn-pri'}`} onClick={toggle}>{on ? 'Turn off' : 'Turn on'}</button>
        <button className="btn" disabled={!rows.length} onClick={() => setRows(readUsage())}>Refresh</button>
        <button className="btn" disabled={!rows.length} onClick={() => downloadXlsx('usage-report.xlsx', [{ name: 'Usage', rows: [['Role', 'Page', 'Opens'], ...rows.map((r) => [rl(r.role), label(r.app), r.n])] }])}>Export</button>
        <button className="btn" disabled={!rows.length} onClick={() => { clearUsage(); setRows([]); }}>Clear</button>
      </div>
      {!on && <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>Counting is off. Turn it on to start recording which pages each role opens.</p>}
      {on && !rows.length && <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>Counting is on. Nothing recorded yet.</p>}
      {rows.length > 0 && <div style={{ overflowX: 'auto', marginTop: 8 }}><table className="tbl"><thead><tr><th>Role</th><th>Page</th><th>Opens</th></tr></thead><tbody>{rows.slice(0, 25).map((r) => <tr key={r.role + r.app}><td>{rl(r.role)}</td><td>{label(r.app)}</td><td>{r.n}</td></tr>)}</tbody></table></div>}
    </section>
  );
}
