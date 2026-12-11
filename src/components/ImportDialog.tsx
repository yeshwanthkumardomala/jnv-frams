'use client';
import { code } from '@/lib/schools';
import { useState } from 'react';
import Icon from './Icon';
import { useStore } from '@/lib/store';
import { CLASSES, HOUSES, pad, today } from '@/lib/data';
import { downloadCsv, readSheet } from '@/lib/io';

const roleFor = (title: string) => {
  const t = title.toLowerCase();
  if (t.includes('vice principal')) return ['vp', 'Leadership', 'VP'];
  if (t.includes('principal')) return ['principal', 'Leadership', 'PRN'];
  if (/pgt/.test(t)) return ['teacher', 'Teaching', 'PGT'];
  if (/tgt/.test(t)) return ['teacher', 'Teaching', 'TGT'];
  if (/counsel/.test(t)) return ['teacher', 'Teaching', 'CN'];
  if (/teacher|librar|pet|music|art/.test(t)) return ['teacher', 'Teaching', 'MT'];
  if (/nurse/.test(t)) return ['nurse', 'Health', 'SN'];
  if (/chowkidar|security|guard/.test(t)) return ['gate', 'Security', 'CW'];
  if (/superintendent|ssa|jsa|assistant|clerk|office/.test(t)) return ['office', 'Office', 'OFF'];
  if (/cook|mess|catering|kitchen/.test(t)) return ['staff', 'Mess and kitchen', 'MK'];
  if (/matron/.test(t)) return ['staff', 'Hostel', 'MA'];
  return ['staff', 'Maintenance', 'ST'];
};

export default function ImportDialog({ kind, onClose }: { kind: 'students' | 'staff'; onClose: () => void }) {
  const { d, update, showToast } = useStore();
  const [rows, setRows] = useState<any[]>([]);
  const [err, setErr] = useState('');
  const [file, setFile] = useState('');

  const template = () =>
    kind === 'students'
      ? downloadCsv('student-import-template.csv', [['Student Name', 'Standard', 'Division', 'Gender', 'House', 'Guardian'], ['Sai Kiran Reddy', '6TH', 'A', 'MALE', '', 'Ramesh Reddy']])
      : downloadCsv('staff-import-template.csv', [['name', 'designation', 'house'], ['K. Example', 'TGT Science', '']]);

  const check = (r: any) => {
    const name = r['name'] || r['name of the employee'] || r['student name'] || '';
    if (kind === 'students') {
      // Accepts "6A", "6 A", or separate Standard ("6TH") + Division ("A") columns.
      const std = (r['standard'] || r['std'] || '').match(/\d+/)?.[0] || '';
      const div = (r['division'] || r['section'] || r['div'] || '').trim().toUpperCase();
      const grade = std ? `${Number(std)}${div}` : (r['grade'] || r['class'] || '').replace(/\s|-|th|TH/g, '').toUpperCase();
      const gRaw = (r['gender'] || r['sex'] || '').trim().toUpperCase();
      const gender = gRaw.startsWith('F') || gRaw.startsWith('G') ? 'F' : gRaw.startsWith('M') || gRaw.startsWith('B') ? 'M' : '';
      const hIn = (r['house'] || '').toLowerCase();
      const house = hIn ? HOUSES.find((h) => h.toLowerCase() === hIn) || '' : 'auto';
      const problems = [!name && 'name missing', !CLASSES.includes(grade) && `class "${std ? r['standard'] + ' ' + div : r['grade'] || r['class'] || ''}" not recognised`, !house && 'house unknown', !gender && 'gender missing', d.students.some((s) => s.cls === grade && s.name.toLowerCase() === name.toLowerCase()) && 'already in this class'].filter(Boolean);
      return { name, grade, house, gender, room: r['room'] || '', dob: r['dob'] || '', blood: r['blood'] || r['blood group'] || '', guardian: r['guardian'] || r['guardian name'] || '', relation: r['relation'] || 'Guardian', problems };
    }
    const title = r['designation'] || r['post'] || '';
    const dup = d.staff.some((e) => e.name.toLowerCase() === name.toLowerCase());
    return { name, title, house: r['house'] || '', problems: [!name && 'name missing', !title && 'designation missing', dup && 'already in staff list'].filter(Boolean) };
  };

  const load = async (f: File) => {
    setErr('');
    setFile(f.name);
    try {
      const raw = await readSheet(f);
      if (!raw.length) return setErr('No rows found. Check that the first row has column headings.');
      setRows(raw.map(check));
    } catch {
      setErr('Could not read this file. Use .xlsx or .csv with headings in the first row.');
    }
  };

  const ok = rows.filter((r) => !r.problems.length);
  const create = () => {
    update(
      (x) => {
        if (kind === 'students') {
          ok.forEach((r, i) => {
            const id = `ST${pad(x.students.length + 1, 4)}`;
            const roll = x.students.filter((s) => s.cls === r.grade).length + 1;
            const house = r.house === 'auto' ? HOUSES[(x.students.filter((s) => s.cls === r.grade && s.gender === r.gender).length + (r.gender === 'F' ? 2 : 0)) % 4] : r.house;
            x.students.push({ id, name: r.name, cls: r.grade, roll, gender: r.gender, house, room: r.room || "—", dob: r.dob || '2014-01-01', blood: r.blood || '—', guardian: r.guardian || '—', relation: r.relation, phone: '', status: 'Active', joined: today() });
            x.cards[id] = 'Draft';
          });
        } else {
          const seq: Record<string, number> = {};
          x.staff.forEach((e) => { const p = e.login.replace(/^[A-Z]+-/, '').replace(/\d+$/, ''); seq[p] = Math.max(seq[p] || 0, Number(e.login.match(/\d+$/)?.[0] || 0)); });
          ok.forEach((r) => {
            const [role, area, prefix] = roleFor(r.title);
            seq[prefix] = (seq[prefix] || 0) + 1;
            const house = HOUSES.find((h) => h.toLowerCase() === r.house.toLowerCase()) || null;
            x.staff.push({ id: `EM${pad(x.staff.length + 1, 3)}`, login: `${code()}-${prefix}${pad(seq[prefix])}`, name: r.name, title: house ? `House Master · ${r.title}` : r.title, area, role: (house ? 'warden' : role) as any, house, classOf: null, phone: '', email: '', joined: today(), status: 'Active' });
            x.staffCards[`EM${pad(x.staff.length, 3)}`] = 'Draft';
          });
        }
      },
      { area: 'People', what: `Imported ${ok.length} ${kind} from ${file}` },
    );
    showToast(`${ok.length} ${kind} added`);
    onClose();
  };

  return (
    <div className="scrim" onClick={onClose}>
      <div className="palette" style={{ width: 'min(760px, 100%)' }} onClick={(e) => e.stopPropagation()} role="dialog" aria-label={`Import ${kind}`}>
        <div className="sheet-h">
          <b>Import {kind}</b>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><Icon n="x" /></button>
        </div>
        <div className="pad" style={{ display: 'grid', gap: 12 }}>
          <p className="muted" style={{ fontSize: 14 }}>
            Upload an Excel (.xlsx) or CSV file with headings in the first row.{' '}
            {kind === 'students' ? 'Needed: student name, class (6A, or Standard + Division columns) and gender. Optional: house (spread evenly if left out), room, dob, blood, guardian, relation.' : 'Needed: name and designation. Optional: house (makes them house master). A staff ID is created for each person.'}
          </p>
          <div className="toolrow">
            <label className="btn btn-pri"><Icon n="plus" s={16} /> Choose file<input type="file" accept=".xlsx,.csv" hidden onChange={(e) => e.target.files?.[0] && load(e.target.files[0])} /></label>
            <button className="btn" onClick={template}>Download template</button>
            {file && <span className="muted" style={{ fontSize: 13.5 }}>{file}</span>}
          </div>
          {err && <p style={{ color: 'var(--bad)', fontSize: 14 }}>{err}</p>}
          {rows.length > 0 && (
            <>
              <p style={{ fontSize: 14 }}><b>{ok.length}</b> ready to add · <b style={{ color: rows.length - ok.length ? 'var(--bad)' : undefined }}>{rows.length - ok.length}</b> need fixing</p>
              <div className="tbl" style={{ maxHeight: 320, overflow: 'auto' }}>
                <table>
                  <thead><tr><th>Name</th>{kind === 'students' ? <><th>Class</th><th>Gender</th><th>House</th></> : <th>Designation</th>}<th>Check</th></tr></thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr key={i}>
                        <td>{r.name || '—'}</td>
                        {kind === 'students' ? <><td>{r.grade}</td><td>{r.gender === 'F' ? 'Girl' : r.gender === 'M' ? 'Boy' : '—'}</td><td>{r.house === 'auto' ? 'Auto' : r.house}</td></> : <td>{r.title}</td>}
                        <td style={{ color: r.problems.length ? 'var(--bad)' : 'var(--brand-ink)', fontSize: 13 }}>{r.problems.length ? r.problems.join(', ') : 'Ready'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="toolrow" style={{ justifyContent: 'flex-end' }}>
                <button className="btn" onClick={onClose}>Cancel</button>
                <button className="btn btn-pri" disabled={!ok.length} onClick={create}>Add {ok.length} {kind}</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
