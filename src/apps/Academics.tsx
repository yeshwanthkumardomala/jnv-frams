'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Avatar, Chip, Meter, Ribbon, Workspace } from '@/components/ui';
import { CLASSES, HOUSE_COLOR, fmtDate } from '@/lib/data';

const SUBS = ['Mathematics', 'Science', 'English', 'Social science'];
const grade = (p: number) => (p >= 91 ? 'A1' : p >= 81 ? 'A2' : p >= 71 ? 'B1' : p >= 61 ? 'B2' : p >= 51 ? 'C1' : p >= 41 ? 'C2' : p >= 33 ? 'D' : 'E');

export default function Academics() {
  const { d, me, role, update, can, stu, activeStudents, showToast } = useStore();
  const [cls, setCls] = useState(role === 'teacher' && me?.classOf ? me.classOf : '10A');
  const [exam, setExam] = useState('EX-2');
  const [sub, setSub] = useState('Mathematics');
  const [sel, setSel] = useState<string | null>(null);
  const ex = d.exams.find((e) => e.id === exam);
  const kids = activeStudents.filter((s) => s.cls === cls).sort((a, b) => a.roll - b.roll);
  const key = `${exam}|${sub}`;
  const marks = d.marks[key] || {};
  const vals = kids.map((k) => marks[k.id]).filter((v) => v != null);
  const avg = vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length / ex.max) * 100) : null;
  const editable = can('marks');
  const folders = CLASSES.map((c) => ({ id: c, label: `Grade ${c}`, icon: 'reports', group: `Grade ${c.slice(0, -1)}` }));
  const cur = sel ? stu(sel) : null;

  return (
    <div className="page">
      <Ribbon
        actions={d.exams.map((e) => ({ label: e.name, icon: 'reports', primary: e.id === exam, onClick: () => setExam(e.id) }))}
        right={<select value={sub} onChange={(e) => setSub(e.target.value)} style={{ height: 34 }} aria-label="Subject">{SUBS.map((s) => <option key={s}>{s}</option>)}</select>}
      />
      <Workspace
        folders={folders}
        folder={cls}
        onFolder={(c) => { setCls(c); setSel(null); }}
        hasSelection={!!cur}
        onBack={() => setSel(null)}
        listTitle={<>Grade {cls} · {sub}<small>{ex.name} · out of {ex.max} · {fmtDate(ex.date)}{avg != null ? ` · class average ${avg}%` : ''}</small></>}
        list={kids.map((k) => {
          const v = marks[k.id];
          return (
            <div key={k.id} className={`item ${sel === k.id ? 'on' : ''}`} style={{ alignItems: 'center', cursor: 'pointer' }} onClick={() => setSel(k.id)}>
              <Avatar name={k.name} color={HOUSE_COLOR[k.house]} size={30} />
              <span className="it-t">{k.roll}. {k.name}</span>
              <span onClick={(e) => e.stopPropagation()}>
                {editable ? (
                  <input className="input" type="number" min={0} max={ex.max} value={v ?? ''} placeholder="—" aria-label={`Marks for ${k.name}`} style={{ width: 76, height: 32, fontSize: 14 }}
                    onChange={(e) => { const n = e.target.value === '' ? null : Math.max(0, Math.min(ex.max, Number(e.target.value))); update((x) => { x.marks[key] ||= {}; if (n == null) delete x.marks[key][k.id]; else x.marks[key][k.id] = n; }); }} />
                ) : <b className="num">{v ?? '—'}</b>}
              </span>
            </div>
          );
        })}
        reading={cur ? <ReportCard s={cur} /> : (
          <div className="read">
            <h2>Grade {cls} · {ex.name}</h2>
            <p className="read-sub" style={{ marginBottom: 18 }}>Subject averages. Select a student for their report card.</p>
            <div className="hbars">
              {SUBS.map((s) => {
                const m = d.marks[`${exam}|${s}`] || {};
                const v = kids.map((k) => m[k.id]).filter((x) => x != null);
                const a = v.length ? Math.round((v.reduce((p, q) => p + q, 0) / v.length / ex.max) * 100) : 0;
                return <div key={s} className="hbar" style={{ gridTemplateColumns: '130px minmax(0,1fr) 44px' }}><span className="bl" style={{ fontWeight: 500 }}>{s}</span><span className="bt"><i style={{ width: `${a}%` }} /></span><span className="num">{v.length ? a + '%' : '—'}</span></div>;
              })}
            </div>
            {editable && <button className="btn btn-pri" style={{ marginTop: 18 }} onClick={() => showToast('Marks saved as you type')}>Marks save automatically</button>}
          </div>
        )}
      />
    </div>
  );

  function ReportCard({ s }: { s: any }) {
    return (
      <div className="read">
        <div className="read-h"><Avatar name={s.name} color={HOUSE_COLOR[s.house]} size={50} /><div><h2>{s.name}</h2><p className="read-sub">Grade {s.cls} · Roll {s.roll} · progress report</p></div></div>
        <div className="tbl">
          <table>
            <thead><tr><th>Subject</th>{d.exams.filter((e) => e.id !== 'EX-3').map((e) => <th key={e.id} className="num">{e.name}</th>)}<th className="num">Grade</th></tr></thead>
            <tbody>
              {SUBS.map((su) => {
                const a = d.marks[`EX-1|${su}`]?.[s.id], b = d.marks[`EX-2|${su}`]?.[s.id];
                const pct = a != null && b != null ? ((a + b) / 105) * 100 : null;
                return <tr key={su}><td>{su}</td><td className="num">{a ?? '—'}/25</td><td className="num">{b ?? '—'}/80</td><td className="num"><Chip tone={pct >= 60 ? 'ok' : pct >= 40 ? 'warn' : 'bad'}>{pct != null ? grade(pct) : '—'}</Chip></td></tr>;
              })}
            </tbody>
          </table>
        </div>
        <div className="sect"><h3>Overall</h3>{(() => {
          let t = 0, n = 0;
          SUBS.forEach((su) => { const a = d.marks[`EX-1|${su}`]?.[s.id], b = d.marks[`EX-2|${su}`]?.[s.id]; if (a != null && b != null) { t += a + b; n += 105; } });
          const p = n ? Math.round((t / n) * 100) : 0;
          return <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 60px', gap: 12, alignItems: 'center' }}><Meter value={p} /><b className="num">{p}%</b></div>;
        })()}</div>
      </div>
    );
  }
}
