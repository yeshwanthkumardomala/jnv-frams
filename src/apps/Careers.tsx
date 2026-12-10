'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import Icon from '@/components/Icon';
import { Avatar, Chip, Ribbon, Seg, Workspace } from '@/components/ui';
import { HOUSE_COLOR, fmtStamp } from '@/lib/data';
import { CAREER_Q, CAREERS } from '@/lib/extras';

const AREAS = ['Analytical', 'Creative', 'People', 'Nature', 'Leading', 'Practical'];

export default function Careers() {
  const { d, update, can, stu, activeStudents, showToast } = useStore();
  const [folder, setFolder] = useState('check');
  const seniors = activeStudents.filter((s) => Number(s.cls.slice(0, -1)) >= 9);
  const [who, setWho] = useState(seniors[0]?.id);
  const [qi, setQi] = useState(0);
  const [f, setF] = useState({ area: '', route: '', q: '' });
  const [cmp, setCmp] = useState<string[]>([]);
  const [nc, setNc] = useState({ name: '', area: 'Analytical', route: 'Degree', subjects: '', exams: '' });
  const all: any[] = [...CAREERS, ...((d as any).customCareers || [])];
  const saved: string[] = ((d as any).careerSaved || {})[who] || [];
  const toggleSave = (n: string) => update((x: any) => { const m = (x.careerSaved ||= {}); const l = (m[who] ||= []); m[who] = l.includes(n) ? l.filter((v: string) => v !== n) : [...l, n]; });
  const answers: number[] = d.careerAnswers[who] || [];
  const done = answers.filter((a) => a != null).length;
  const scores = AREAS.map((a) => ({ a, v: CAREER_Q.reduce((s, q, i) => s + (q[0] === a ? answers[i] || 0 : 0), 0) })).sort((x, y) => y.v - x.v);
  const folders = [
    { id: 'check', label: 'Interest check', icon: 'attendance', group: 'Careers' },
    { id: 'results', label: 'Results and matches', icon: 'reports', group: 'Careers' },
    { id: 'explore', label: 'Explore careers', icon: 'search', group: 'Careers' },
    { id: 'saved', label: 'Saved and compare', icon: 'check', count: saved.length || undefined, group: 'Careers' },
    { id: 'counsel', label: 'Counselling desk', icon: 'people', count: d.counselling.filter((c) => c.status === 'Requested').length, group: 'Careers' },
  ];
  const answer = (v: number) => {
    update((x) => { (x.careerAnswers[who] ||= [])[qi] = v; });
    if (qi < CAREER_Q.length - 1) setQi(qi + 1);
  };
  const list = all.filter((c) => (!f.area || c.area === f.area) && (!f.route || c.route === f.route) && (!f.q || c.name.toLowerCase().includes(f.q.toLowerCase())));

  return (
    <div className="page">
      <Ribbon
        actions={[]}
        right={<label className="toolrow" style={{ fontSize: 13.5 }}><span className="muted">Student</span><select value={who} onChange={(e) => { setWho(e.target.value); setQi(0); }} style={{ height: 34, maxWidth: 240 }} aria-label="Student">{seniors.map((s) => <option key={s.id} value={s.id}>{s.name} · {s.cls}</option>)}</select></label>}
      />
      <Workspace
        folders={folders}
        folder={folder}
        onFolder={setFolder}
        hasSelection={true}
        onBack={() => {}}
        list={null}
        reading={
          folder === 'check' ? (
            <div className="read" style={{ maxWidth: 680 }}>
              <p className="muted" style={{ fontSize: 13.5 }}>Question {qi + 1} of {CAREER_Q.length} · {done} answered · about 4 minutes</p>
              <div className="meter" style={{ margin: '8px 0 22px' }}><i className="m-brand" style={{ width: `${(done / CAREER_Q.length) * 100}%` }} /></div>
              <Chip tone="info">{CAREER_Q[qi][0]}</Chip>
              <h2 style={{ margin: '12px 0 22px', fontSize: 26 }}>{CAREER_Q[qi][1]}</h2>
              <div style={{ display: 'grid', gap: 10 }}>
                {['Not really', 'Sometimes', 'Very much'].map((l, i) => (
                  <button key={l} className={`btn ${answers[qi] === i + 1 ? 'btn-pri' : ''}`} style={{ height: 48, justifyContent: 'flex-start', fontSize: 15 }} onClick={() => answer(i + 1)}>{l}</button>
                ))}
              </div>
              <div className="toolrow" style={{ marginTop: 18, justifyContent: 'space-between' }}>
                <button className="btn" disabled={qi === 0} onClick={() => setQi(qi - 1)}>Previous</button>
                {done === CAREER_Q.length ? <button className="btn btn-pri" onClick={() => setFolder('results')}>See results</button> : <button className="btn" disabled={qi === CAREER_Q.length - 1} onClick={() => setQi(qi + 1)}>Next</button>}
              </div>
              <p className="muted" style={{ fontSize: 13, marginTop: 22 }}>This is a short interest check to start a conversation. It is not an aptitude test and does not close any option.</p>
            </div>
          ) : folder === 'results' ? (
            <div className="read">
              <h2>{stu(who)?.name}: {done === CAREER_Q.length ? `strongest interest is ${scores[0].a.toLowerCase()}` : `${done} of ${CAREER_Q.length} answered`}</h2>
              <p className="read-sub" style={{ marginBottom: 18 }}>Scores add up the answers in each interest area (max 6).</p>
              <div className="hbars">{scores.map((s) => <div key={s.a} className="hbar" style={{ gridTemplateColumns: '110px minmax(0,1fr) 36px' }}><span className="bl" style={{ fontWeight: 500 }}>{s.a}</span><span className="bt"><i style={{ width: `${(s.v / 6) * 100}%` }} /></span><span className="num">{s.v}</span></div>)}</div>
              <div className="sect"><h3>Careers to explore</h3><div className="toolrow">{CAREERS.filter((c) => c.area === scores[0].a || c.area === scores[1].a).map((c) => <Chip key={c.name} tone="ok">{c.name}</Chip>)}</div></div>
            </div>
          ) : folder === 'explore' ? (
            <div className="read" style={{ maxWidth: 1000 }}>
              <h2 style={{ marginBottom: 14 }}>Explore careers</h2>
              <div className="toolrow" style={{ marginBottom: 16 }}>
                <input className="input" style={{ width: 200 }} placeholder="Search" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} aria-label="Search careers" />
                <select value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })} style={{ height: 40 }} aria-label="Interest area"><option value="">All areas</option>{AREAS.map((a) => <option key={a}>{a}</option>)}</select>
                <select value={f.route} onChange={(e) => setF({ ...f, route: e.target.value })} style={{ height: 40 }} aria-label="Study route"><option value="">All routes</option>{['Degree', 'Diploma', 'ITI', 'Professional', 'Multiple'].map((a) => <option key={a}>{a}</option>)}</select>
              </div>
              <div className="cards" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
                {list.map((c) => (
                  <div key={c.name} className="rcard">
                    <b>{c.name}</b>
                    <span className="muted" style={{ fontSize: 13.5 }}>{c.area} · {c.route}</span>
                    <span style={{ fontSize: 13.5 }}>Helpful subjects: {c.subjects}</span>
                    {c.exams && <span style={{ fontSize: 13.5 }}>Entrance: {c.exams}</span>}
                    <button className={`btn ${saved.includes(c.name) ? 'btn-pri' : ''}`} style={{ height: 32, width: 'fit-content' }} onClick={() => toggleSave(c.name)}>{saved.includes(c.name) ? 'Saved' : 'Save for this student'}</button>
                  </div>
                ))}
              </div>
              {can('counsel') && (
                <form className="panel" style={{ marginTop: 18, display: 'grid', gap: 10 }} onSubmit={(e) => { e.preventDefault(); if (!nc.name.trim() || all.some((c) => c.name.toLowerCase() === nc.name.trim().toLowerCase())) return showToast('Give a new, unique career name'); update((x: any) => { (x.customCareers ||= []).push({ ...nc, name: nc.name.trim() }); }, { area: 'Careers', what: `Added career ${nc.name.trim()}` }); setNc({ name: '', area: 'Analytical', route: 'Degree', subjects: '', exams: '' }); showToast('Career added'); }}>
                  <h3 style={{ margin: 0 }}>Add a career to the library</h3>
                  <div className="toolrow">
                    <input className="input" style={{ width: 200 }} placeholder="Career name" value={nc.name} onChange={(e) => setNc({ ...nc, name: e.target.value })} aria-label="Career name" />
                    <select value={nc.area} onChange={(e) => setNc({ ...nc, area: e.target.value })} style={{ height: 40 }} aria-label="Area">{AREAS.map((a) => <option key={a}>{a}</option>)}</select>
                    <select value={nc.route} onChange={(e) => setNc({ ...nc, route: e.target.value })} style={{ height: 40 }} aria-label="Route">{['Degree', 'Diploma', 'ITI', 'Professional', 'Multiple'].map((a) => <option key={a}>{a}</option>)}</select>
                    <input className="input" style={{ width: 200 }} placeholder="Helpful subjects" value={nc.subjects} onChange={(e) => setNc({ ...nc, subjects: e.target.value })} aria-label="Subjects" />
                    <input className="input" style={{ width: 180 }} placeholder="Entrance exams" value={nc.exams} onChange={(e) => setNc({ ...nc, exams: e.target.value })} aria-label="Entrance exams" />
                    <button className="btn btn-pri">Add</button>
                  </div>
                </form>
              )}
            </div>
          ) : folder === 'saved' ? (
            <div className="read" style={{ maxWidth: 1000 }}>
              <h2 style={{ marginBottom: 6 }}>Saved careers</h2>
              <p className="read-sub" style={{ marginBottom: 14 }}>Tick up to three to compare side by side.</p>
              {saved.length === 0 ? <p className="muted">Nothing saved for this student yet. Save careers from Explore careers.</p> : (
                <ul className="todo">
                  {saved.map((n) => (
                    <li key={n}>
                      <input type="checkbox" checked={cmp.includes(n)} disabled={!cmp.includes(n) && cmp.length >= 3} onChange={() => setCmp(cmp.includes(n) ? cmp.filter((v) => v !== n) : [...cmp, n])} style={{ width: 18, height: 18, accentColor: 'var(--brand)' }} aria-label={`Compare ${n}`} />
                      <span className="tt"><b>{n}</b><small>{all.find((c) => c.name === n)?.area} · {all.find((c) => c.name === n)?.route}</small></span>
                      <button className="link" onClick={() => toggleSave(n)}>Remove</button>
                    </li>
                  ))}
                </ul>
              )}
              {cmp.length >= 2 && (
                <div className="tbl" style={{ marginTop: 16 }}>
                  <table>
                    <thead><tr><th></th>{cmp.map((n) => <th key={n}>{n}</th>)}</tr></thead>
                    <tbody>
                      {[['Interest area', 'area'], ['Study route', 'route'], ['Helpful subjects', 'subjects'], ['Entrance exams', 'exams']].map(([l, k]) => (
                        <tr key={k}><td><b>{l}</b></td>{cmp.map((n) => <td key={n}>{all.find((c) => c.name === n)?.[k] || '—'}</td>)}</tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : (
            <div className="read">
              <h2 style={{ marginBottom: 14 }}>Counselling desk</h2>
              <ul className="todo">
                {d.counselling.map((c) => {
                  const s = stu(c.sid);
                  return (
                    <li key={c.id}>
                      <Avatar name={s?.name} color={HOUSE_COLOR[s?.house]} size={34} />
                      <span className="tt"><b>{s?.name} · Grade {s?.cls}</b><small>{c.topic} · {fmtStamp(c.at)}</small></span>
                      {c.status === 'Requested' && can('counsel') ? <button className="btn btn-pri" onClick={() => { update((x) => { x.counselling.find((v) => v.id === c.id).status = 'Scheduled'; }, { area: 'Careers', what: `Scheduled ${c.id}` }); showToast('Session scheduled'); }}>Schedule</button> : <Chip tone={c.status === 'Done' ? 'ok' : c.status === 'Scheduled' ? 'info' : 'warn'}>{c.status}</Chip>}
                    </li>
                  );
                })}
              </ul>
            </div>
          )
        }
      />
    </div>
  );
}
