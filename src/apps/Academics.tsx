'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Avatar, Chip, Meter, Ribbon, Workspace } from '@/components/ui';
import { CLASSES, HOUSE_COLOR, fmtDate } from '@/lib/data';
import { downloadXlsx } from '@/lib/io';
import { printCards } from '@/lib/reportcard';

const SUBS = ['Mathematics', 'Science', 'English', 'Social science'];
const grade = (p: number) => (p >= 91 ? 'A1' : p >= 81 ? 'A2' : p >= 71 ? 'B1' : p >= 61 ? 'B2' : p >= 51 ? 'C1' : p >= 41 ? 'C2' : p >= 33 ? 'D' : 'E');

export default function Academics() {
  const { d, me, role, update, can, stu, activeStudents, showToast } = useStore();
  const [cls, setCls] = useState(role === 'teacher' && me?.classOf ? me.classOf : '9A');
  const [exam, setExam] = useState('EX-2');
  const [sub, setSub] = useState('Mathematics');
  const [sel, setSel] = useState<string | null>(null);
  const [assess, setAssess] = useState(false);
  const ex = d.exams.find((e) => e.id === exam);
  const kids = activeStudents.filter((s) => s.cls === cls).sort((a, b) => a.roll - b.roll);
  const key = `${exam}|${sub}`;
  const marks = d.marks[key] || {};
  const vals = kids.map((k) => marks[k.id]).filter((v) => v != null);
  const avg = vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length / ex.max) * 100) : null;
  const editable = can('marks');
  const folders = CLASSES.map((c) => ({ id: c, label: `Grade ${c}`, icon: 'reports', group: `Grade ${c.slice(0, -1)}` }));
  const cur = sel ? stu(sel) : null;

  if (assess) return <Assessment onBack={() => setAssess(false)} />;
  return (
    <div className="page">
      <Ribbon
        actions={[...d.exams.map((e) => ({ label: e.name, icon: 'reports', primary: e.id === exam, onClick: () => setExam(e.id) })), { label: 'Class report cards', icon: 'reports', onClick: () => printCards(d, kids, kids, showToast) }, ...((d as any).assessment ? [{ label: 'Level-2 assessment', icon: 'attendance', onClick: () => setAssess(true) }] : [])]}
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
        <div className="sect"><h3>Remarks</h3>
          {(['t', 'p'] as const).map((k) => {
            const canEdit = k === 't' ? (can('marks') && (role !== 'teacher' || me?.classOf === s.cls)) : ['principal', 'vp', 'admin', 'schooladmin'].includes(role);
            const val = ((d as any).remarks || {})[s.id]?.[k] || '';
            return <label key={k} style={{ display: 'grid', gap: 4, marginBottom: 8, fontSize: 13 }}>{k === 't' ? "Class teacher's remark" : "Principal's remark"}
              <textarea id={`rem-${k}`} className="input" rows={2} maxLength={240} disabled={!canEdit} value={val} placeholder={canEdit ? 'Write a short remark' : 'Not written yet'} onChange={(e) => update((x: any) => { x.remarks ||= {}; x.remarks[s.id] = { ...(x.remarks[s.id] || {}), [k]: e.target.value }; }, { area: 'Academics', what: `Remark for ${s.name}` })} /></label>;
          })}
          <button id="rc-print" className="btn" onClick={() => printCards(d, kids, [s], showToast)}>Print or save as PDF</button>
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

function Assessment({ onBack }: { onBack: () => void }) {
  const { d, stu } = useStore();
  const a: any = (d as any).assessment;
  const [cls, setCls] = useState('');
  const ids = Object.keys(a.scores).filter((id) => stu(id));
  const rows = ids.map((id) => { const s = stu(id); const p = a.scores[id]; return { s, p, t: p.reduce((x: number, y: number) => x + y, 0) }; });
  const max = [0, 1, 2].map((i) => Math.max(...rows.map((r) => r.p[i])));
  const maxT = max.reduce((x, y) => x + y, 0);
  const avg = (rs: any[]) => (rs.length ? Math.round((rs.reduce((x, r) => x + r.t, 0) / rs.length) * 10) / 10 : 0);
  const classes = Array.from(new Set(rows.map((r) => r.s.cls))).sort((x, y) => x.localeCompare(y, undefined, { numeric: true }));
  const byClass = classes.map((c) => { const rs = rows.filter((r) => r.s.cls === c); return { c, n: rs.length, v: avg(rs), b: avg(rs.filter((r) => r.s.gender === 'M')), g: avg(rs.filter((r) => r.s.gender === 'F')) }; });
  const list = rows.filter((r) => !cls || r.s.cls === cls).sort((x, y) => y.t - x.t);
  const partAvg = [0, 1, 2].map((i) => Math.round((rows.reduce((x, r) => x + r.p[i], 0) / rows.length) * 10) / 10);
  const weakest = partAvg.map((v, i) => ({ i, r: v / (max[i] || 1) })).sort((x, y) => x.r - y.r)[0];
  const exp = () => downloadXlsx('level2-assessment.xlsx', [{ name: 'Assessment', rows: [['Student', 'Class', 'Gender', 'House', ...a.parts, 'Total'], ...rows.map((r) => [r.s.name, r.s.cls, r.s.gender === 'F' ? 'Female' : 'Male', r.s.house, ...r.p, r.t])] }, { name: 'By class', rows: [['Class', 'Students', 'Average', 'Boys avg', 'Girls avg'], ...byClass.map((c) => [c.c, c.n, c.v, c.b, c.g])] }]);
  return (
    <div className="dash">
      <div className="dash-h">
        <div>
          <button className="link" onClick={onBack}>← Exams and marks</button>
          <h1>{a.title}: average {avg(rows)} of {maxT}</h1>
          <p>{rows.length} students in grades 6–9 · trainer {a.trainer} · {fmtDate(a.date)} · {a.parts[weakest.i]} is the weakest part ({partAvg[weakest.i]} of {max[weakest.i]})</p>
        </div>
        <div className="toolrow"><button className="btn btn-pri" onClick={exp}>Export to Excel</button></div>
      </div>
      <div className="rep-grid">
        <section className="panel">
          <div className="panel-h"><h2>Average by class</h2><span className="muted" style={{ fontSize: 13 }}>Out of {maxT}</span></div>
          <div className="hbars">
            {byClass.map((c) => (
              <div key={c.c} className="hbar" style={{ gridTemplateColumns: '64px minmax(0,1fr) 120px' }}>
                <span className="bl">{c.c}</span>
                <span className="bt"><i style={{ width: `${(c.v / maxT) * 100}%` }} /></span>
                <span className="num" style={{ fontSize: 13 }}>{c.v} · B {c.b} · G {c.g}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="panel">
          <div className="panel-h"><h2>Average by part</h2></div>
          <div className="hbars">
            {a.parts.map((p: string, i: number) => (
              <div key={p} className="hbar" style={{ gridTemplateColumns: '64px minmax(0,1fr) 70px' }}>
                <span className="bl">{p}</span>
                <span className="bt"><i style={{ width: `${(partAvg[i] / (max[i] || 1)) * 100}%`, background: i === weakest.i ? 'var(--accent)' : undefined }} /></span>
                <span className="num">{partAvg[i]} / {max[i]}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
      <section className="panel">
        <div className="panel-h"><h2>Students</h2>
          <select value={cls} onChange={(e) => setCls(e.target.value)} style={{ height: 34 }} aria-label="Class"><option value="">All classes</option>{classes.map((c) => <option key={c}>{c}</option>)}</select>
        </div>
        <div className="tbl" style={{ maxHeight: 460, overflow: 'auto' }}>
          <table>
            <thead><tr><th>#</th><th>Student</th><th>Class</th><th>Gender</th>{a.parts.map((p: string) => <th key={p} className="num">{p}</th>)}<th className="num">Total</th></tr></thead>
            <tbody>
              {list.map((r, i) => (
                <tr key={r.s.id}><td className="num">{i + 1}</td><td>{r.s.name}</td><td>{r.s.cls}</td><td>{r.s.gender === 'F' ? 'Girl' : 'Boy'}</td>{r.p.map((v: number, j: number) => <td key={j} className="num">{v}</td>)}<td className="num"><b>{r.t}</b></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
