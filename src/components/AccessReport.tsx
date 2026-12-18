'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { downloadXlsx } from '@/lib/io';

const LABEL: Record<string, string> = { admin: 'Super admin', schooladmin: 'School admin', principal: 'Principal', vp: 'Vice principal', teacher: 'Teacher', warden: 'Warden', office: 'Office', nurse: 'Nurse', gate: 'Gate', staff: 'Staff', commissioner: 'Commissioner' };
const esc = (t: any) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));

/** Who has a login, with what role and what they are tied to. For the Super admin and school admins; no passwords are shown. */
export default function AccessReport() {
  const { d, showToast } = useStore();
  const [open, setOpen] = useState(false);
  const rows = d.staff.map((e: any) => [e.login, e.name, LABEL[e.role] || e.role, e.title || '', e.classOf ? `Class ${e.classOf}` : e.house ? `${e.house} house` : '', e.status || 'Active']);
  const head = ['Login', 'Name', 'Role', 'Title', 'Class or house', 'Status'];
  const print = () => {
    const w = window.open('', '_blank');
    if (!w) return showToast('Allow pop-ups to print.');
    w.document.write(`<!doctype html><title>Who has access</title><style>body{font:13px system-ui;padding:24px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:4px 8px;text-align:left}</style><h2>Who has access, ${esc((d as any).school?.name)}</h2><table><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr>${rows.map((r: any[]) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table><script>onload=()=>print()</script>`);
    w.document.close();
  };
  return (
    <section className="panel" id="access-report">
      <div className="panel-h"><h2>Who has access</h2><button id="ar-toggle" className="link" onClick={() => setOpen(!open)}>{open ? 'Hide' : 'Show'}</button></div>
      <p className="muted" style={{ margin: 0 }}>{rows.length} staff logins with their role. Passwords are never shown.</p>
      {open && (
        <>
          <div className="toolrow" style={{ margin: '10px 0' }}>
            <button id="ar-export" className="btn" onClick={() => downloadXlsx('access-report.xlsx', [{ name: 'Access', rows: [head, ...rows] }])}>Download Excel</button>
            <button id="ar-print" className="btn" onClick={print}>Print or save as PDF</button>
          </div>
          <div className="tbl" style={{ maxHeight: 360, overflow: 'auto' }}><table><thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((r: any[], i: number) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>
        </>
      )}
    </section>
  );
}
