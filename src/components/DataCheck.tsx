'use client';
import { useMemo, useState } from 'react';
import { useStore } from '@/lib/store';
import { useNav } from '@/components/Shell';
import { downloadXlsx } from '@/lib/io';

type Row = { who: string; id: string; where: string; issue: string; kind: 'student' | 'staff' | 'class' };
const digits = (v: any) => String(v || '').replace(/\D/g, '');

/** Lists records with gaps so the office can fix them before they cause trouble. Photos are only checked as present or absent. */
export default function DataCheck() {
  const { d, activeStudents } = useStore();
  const { go } = useNav();
  const [open, setOpen] = useState<string | null>(null);
  const rows = useMemo(() => {
    const out: Row[] = [];
    const kids: any[] = (activeStudents && activeStudents.length ? activeStudents : ((d as any).roster || []).filter((s: any) => s.status === 'Active'));
    const seen: Record<string, string> = {};
    kids.forEach((k) => {
      const w = `Grade ${k.cls || '?'} · Roll ${k.roll ?? '?'}`;
      const add = (issue: string) => out.push({ who: k.name || k.id, id: k.id, where: w, issue, kind: 'student' });
      if (!k.dp) add('No photo');
      if (!k.house) add('No house');
      if (!k.cls) add('No class');
      if (!k.gender) add('No gender (needed for class leaders)');
      if (!k.guardian) add('No guardian name');
      if (digits(k.phone).length < 10) add('Guardian phone missing or too short');
      if (!k.dob) add('No date of birth');
      if (!k.blood) add('No blood group');
      const rk = `${k.cls}|${k.roll}`; if (k.cls && seen[rk]) add(`Same roll number as ${seen[rk]}`); else seen[rk] = k.name;
    });
    ((d as any).staff || []).filter((e: any) => e.status === 'Active' && !['commissioner'].includes(e.role)).forEach((e: any) => {
      const w = e.title || e.role;
      const add = (issue: string) => out.push({ who: e.name, id: e.id, where: w, issue, kind: 'staff' });
      if (!e.dp) add('No photo');
      if (digits(e.phone).length < 10) add('Phone missing or too short');
      if (!e.email) add('No email');
      if (e.role === 'teacher' && !e.classOf && !(e.subjects || e.subject)) add('Teacher with no class or subject');
    });
    const cls = Array.from(new Set(kids.map((k) => k.cls).filter(Boolean)));
    cls.forEach((c) => {
      if (!((d as any).staff || []).some((e: any) => e.classOf === c)) out.push({ who: `Grade ${c}`, id: String(c), where: 'Class', issue: 'No class teacher', kind: 'class' });
      const ld = ((d as any).classLeaders || []).filter((l: any) => l.cls === c);
      if (!ld.some((l: any) => l.g === 'M')) out.push({ who: `Grade ${c}`, id: String(c), where: 'Class', issue: 'No boys leader', kind: 'class' });
      if (!ld.some((l: any) => l.g === 'F')) out.push({ who: `Grade ${c}`, id: String(c), where: 'Class', issue: 'No girls leader', kind: 'class' });
    });
    return out;
  }, [d, activeStudents]);
  const groups = useMemo(() => { const m: Record<string, Row[]> = {}; rows.forEach((r) => { const k = `${r.kind === 'student' ? 'Students' : r.kind === 'staff' ? 'Staff' : 'Classes'}: ${r.issue.replace(/Same roll number as .*/, 'Duplicate roll number')}`; (m[k] ||= []).push(r); }); return Object.entries(m).sort((a, b) => b[1].length - a[1].length); }, [rows]);
  const exportIt = () => downloadXlsx(`data-check-${new Date().toISOString().slice(0, 10)}.xlsx`, [{ name: 'Gaps', rows: [['Type', 'Name or class', 'ID', 'Where', 'Gap'], ...rows.map((r) => [r.kind, r.who, r.id, r.where, r.issue])] }]);
  return (
    <div className="panel" id="data-check">
      <div className="panel-h"><h2>Data check</h2><span className="muted" style={{ fontSize: 13 }}>{rows.length ? `${rows.length} gaps in ${groups.length} kinds` : 'No gaps found'}</span></div>
      {rows.length === 0 ? <p className="muted">Every active student, staff member and class has the basics filled in.</p> : (
        <>
          <p className="muted" style={{ margin: '0 0 8px' }}>Gaps are listed by kind. Open one to see who, then fix it in People or Super admin.</p>
          <div style={{ display: 'grid', gap: 6 }}>
            {groups.map(([k, list]) => (
              <div key={k}>
                <button className="item" style={{ width: '100%', textAlign: 'left' }} aria-expanded={open === k} onClick={() => setOpen(open === k ? null : k)}>
                  <span style={{ display: 'grid' }}><span className="it-t">{k}</span></span><b>{list.length}</b>
                </button>
                {open === k && <ul className="ah-list" style={{ margin: '4px 0 8px' }}>{list.slice(0, 25).map((r, i) => <li key={r.id + i} style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}><span>{r.who}<small className="muted"> · {r.where}</small></span><button className="link" onClick={() => go(r.kind === 'class' ? 'attendance' : r.kind === 'staff' ? 'admin' : 'people', r.kind === 'student' ? { folder: 'students' } : undefined)}>Fix</button></li>)}{list.length > 25 && <li className="muted">and {list.length - 25} more in the Excel export</li>}</ul>}
              </div>
            ))}
          </div>
          <div className="toolrow" style={{ marginTop: 10 }}><button id="dc-export" className="btn" onClick={exportIt}>Export to Excel</button></div>
        </>
      )}
    </div>
  );
}
