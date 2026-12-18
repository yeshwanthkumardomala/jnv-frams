'use client';
import { useMemo, useState } from 'react';
import { useStore } from '@/lib/store';
import { appsFor } from '@/components/Shell';
import { PERMS } from '@/lib/data';
import { downloadXlsx } from '@/lib/io';

const ROLES: [string, string][] = [['admin', 'Super admin'], ['schooladmin', 'School admin'], ['commissioner', 'Commissioner'], ['principal', 'Principal'], ['vp', 'Vice principal'], ['teacher', 'Teacher'], ['warden', 'Warden'], ['office', 'Office'], ['nurse', 'Nurse'], ['gate', 'Gate'], ['staff', 'Staff'], ['parent', 'Parent'], ['student', 'Student']];

/** Read-only view of who can open which page and who can do which action, with Excel and print copies. */
export default function PermMatrix() {
  const { d, showToast } = useStore();
  const [show, setShow] = useState(false);
  const ov = (d as any).appOverrides; const po = (d as any).permOverrides;
  const data = useMemo(() => {
    const pages = ROLES.map(([r]) => new Set(appsFor(r, ov).map((a: any) => a.id)));
    const can = (role: string, p: string) => {
      if (role === 'admin' || role === 'schooladmin') return true;
      const roles: string[] = po?.[p] ?? PERMS[p].roles;
      return roles.includes(role) || (role === 'vp' && p !== 'settings' && !po?.[p] && roles.includes('principal'));
    };
    const apps = appsFor('admin', ov).filter((a: any) => a.id !== 'parent').concat(appsFor('parent', ov).filter((a: any) => a.id === 'parent'));
    return {
      pageRows: apps.map((a: any) => [a.label, ...ROLES.map((_, i) => (pages[i].has(a.id) ? 'Yes' : ''))]),
      actRows: Object.keys(PERMS).map((p) => [PERMS[p].label, ...ROLES.map(([r]) => (can(r, p) ? 'Yes' : ''))]),
    };
  }, [ov, po]);
  const head = ['', ...ROLES.map((r) => r[1])];
  const exportIt = () => downloadXlsx('who-can-do-what.xlsx', [{ name: 'Pages', rows: [['Page', ...head.slice(1)], ...data.pageRows] }, { name: 'Actions', rows: [['Action', ...head.slice(1)], ...data.actRows] }]);
  const print = () => {
    const w = window.open('', '_blank', 'width=1000,height=900');
    if (!w) return showToast('Allow pop-ups to print.');
    const esc = (x: any) => String(x).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c] as string));
    const tbl = (t: string, first: string, rows: string[][]) => `<h2>${t}</h2><table><tr><th>${first}</th>${head.slice(1).map((h) => `<th>${esc(h)}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((c, i) => `<td${i ? ' class="c"' : ''}>${c === 'Yes' ? '&#10003;' : esc(c)}</td>`).join('')}</tr>`).join('')}</table>`;
    w.document.write(`<title>Who can do what</title><style>body{font-family:sans-serif;padding:20px;font-size:11px}table{border-collapse:collapse;width:100%;margin-bottom:18px}th,td{border:1px solid #ccc;padding:3px 5px}th{background:#f3f3f3;font-size:10px}.c{text-align:center}</style><h1>${esc(d.school.name)} · Who can do what</h1>${tbl('Pages', 'Page', data.pageRows)}${tbl('Actions', 'Action', data.actRows)}<p style="color:#777">Developed by Sidya.works</p>`);
    w.document.close(); w.focus(); w.print();
  };
  const Tbl = ({ first, rows }: { first: string; rows: string[][] }) => (
    <div style={{ overflowX: 'auto' }}>
      <table className="tbl" style={{ minWidth: 760, fontSize: 13 }}>
        <thead><tr><th style={{ textAlign: 'left' }}>{first}</th>{head.slice(1).map((h) => <th key={h} style={{ fontSize: 11 }}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} style={j ? { textAlign: 'center', color: 'var(--ok)' } : undefined}>{c === 'Yes' ? '✓' : c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
  return (
    <div className="panel" id="perm-matrix">
      <div className="panel-h"><h2>Who can do what</h2><button id="pm-toggle" className="link" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button></div>
      <p className="muted" style={{ margin: '0 0 8px' }}>Pages and actions for every role, read-only. Use it for school management and inspection.</p>
      {show && (<><h3 style={{ margin: '8px 0' }}>Pages</h3><Tbl first="Page" rows={data.pageRows as string[][]} /><h3 style={{ margin: '14px 0 8px' }}>Actions</h3><Tbl first="Action" rows={data.actRows as string[][]} /></>)}
      <div className="toolrow" style={{ marginTop: 10 }}><button id="pm-export" className="btn" onClick={exportIt}>Export to Excel</button><button id="pm-print" className="btn" onClick={print}>Print</button></div>
    </div>
  );
}
