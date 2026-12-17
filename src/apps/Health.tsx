'use client';
import { useEffect, useState } from 'react';
import { useStore } from '@/lib/store';
import { useNav } from '@/components/Shell';
import Icon from '@/components/Icon';
import { Avatar, Chip, Empty, Field, Ribbon, StudentPicker, Workspace } from '@/components/ui';
import { HOUSE_COLOR, fmtStamp, nowStamp, pad } from '@/lib/data';

export default function Health() {
  const { d, update, can, stu, emp, activeStudents, showToast, notify } = useStore();
  const { intent, clearIntent } = useNav();
  const [folder, setFolder] = useState('in');
  const [sel, setSel] = useState<string | null>(null);
  const [admit, setAdmit] = useState<string | null>(null);

  useEffect(() => {
    if (intent?.sel) setAdmit(intent.sel);
    if (intent) clearIntent();
  }, []);

  const inRoom = d.health.filter((h) => !h.out);
  const past = d.health.filter((h) => h.out);
  const folders = [
    { id: 'in', label: 'In the health room', icon: 'health', count: inRoom.length, group: 'Health room' },
    { id: 'past', label: 'Discharged', icon: 'check', group: 'Health room' },
  ];
  const list = (folder === 'in' ? inRoom : past).slice().sort((a, b) => b.in.localeCompare(a.in));
  const cur = d.health.find((h) => h.id === sel);

  const discharge = (id: string) => {
    update((x) => { x.health.find((h) => h.id === id).out = nowStamp(); }, { area: 'Health', what: `Discharged ${id}` });
    showToast('Discharged');
  };

  return (
    <div className="page">
      <Ribbon
        actions={[
          { label: 'Admit student', icon: 'plus', primary: true, onClick: () => { setAdmit(''); setSel(null); }, hide: !can('health') },
          { label: 'Discharge', icon: 'undo', disabled: !cur || !!cur.out, onClick: () => discharge(cur.id), hide: !can('health') },
        ]}
      />
      <Workspace
        folders={folders}
        folder={folder}
        onFolder={(f) => { setFolder(f); setSel(null); setAdmit(null); }}
        hasSelection={!!cur || admit !== null}
        onBack={() => { setSel(null); setAdmit(null); }}
        listTitle={<>{folders.find((f) => f.id === folder)?.label}<small>{list.length} records</small></>}
        list={list.length === 0 ? <Empty icon="health" title="No one here" text="Admissions appear here and are marked automatically in hostel check-ins." /> : list.map((h) => {
          const s = stu(h.sid);
          return (
            <button key={h.id} className={`item ${sel === h.id ? 'on' : ''}`} onClick={() => { setSel(h.id); setAdmit(null); }}>
              <Avatar name={s?.name} color={HOUSE_COLOR[s?.house]} size={34} />
              <span style={{ display: 'grid' }}>
                <span className="it-t">{s?.name}</span>
                <span className="it-s">{h.note}</span>
              </span>
              <span className="it-m">{fmtStamp(h.in)}<Chip tone={h.out ? 'muted' : 'info'}>{h.out ? 'Discharged' : 'Resting'}</Chip></span>
            </button>
          );
        })}
        reading={
          admit !== null ? (
            <AdmitForm initial={admit} onDone={(id: string) => { setAdmit(null); setFolder('in'); setSel(id); }} onCancel={() => setAdmit(null)} />
          ) : cur ? (
            <div className="read">
              <div className="read-h">
                <Avatar name={stu(cur.sid)?.name} color={HOUSE_COLOR[stu(cur.sid)?.house]} size={52} />
                <div style={{ flex: 1 }}>
                  <h2>{stu(cur.sid)?.name}</h2>
                  <p className="read-sub">Grade {stu(cur.sid)?.cls} · {stu(cur.sid)?.house} house · {cur.id}</p>
                </div>
                <Chip tone={cur.out ? 'muted' : 'info'}>{cur.out ? 'Discharged' : 'Resting'}</Chip>
              </div>
              {!cur.out && can('health') && <div className="read-actions"><button className="btn btn-pri" onClick={() => discharge(cur.id)}><Icon n="undo" s={17} /> Discharge</button></div>}
              <dl className="kv">
                <div><dt>Admitted</dt><dd>{fmtStamp(cur.in)}</dd></div>
                <div><dt>Discharged</dt><dd>{cur.out ? fmtStamp(cur.out) : '—'}</dd></div>
                <div><dt>Recorded by</dt><dd>{emp(cur.by)?.name}</dd></div>
                <div><dt>Blood group</dt><dd>{stu(cur.sid)?.blood}</dd></div>
                <div><dt>Guardian</dt><dd>{stu(cur.sid)?.guardian}, {stu(cur.sid)?.phone}</dd></div>
              </dl>
              <div className="sect"><h3>Notes</h3><p style={{ fontSize: 15 }}>{cur.note}</p></div>
            </div>
          ) : (
            <Empty icon="health" title="Select a record" text="Open an admission to see notes and discharge." />
          )
        }
      />
    </div>
  );

  function AdmitForm({ initial, onDone, onCancel }: any) {
    const [sid, setSid] = useState(initial || '');
    const [note, setNote] = useState('');
    return (
      <form className="read" onSubmit={(e) => {
        e.preventDefault();
        if (!sid) return showToast('Choose a student');
        const id = `HR-${pad(d.health.length + 1, 3)}`;
        update((x) => { x.health.push({ id, sid, in: nowStamp(), out: null, note: note || 'Under observation.', by: x.roleUser.nurse }); }, { area: 'Health', what: `Admitted ${id}` });
        notify(`Health room: ${stu(sid)?.name} admitted`, ['principal', 'vp', 'warden', 'nurse']);
        showToast('Admitted');
        onDone(id);
      }}>
        <h2 style={{ marginBottom: 16 }}>Admit to health room</h2>
        <div className="form">
          <Field label="Student" wide><StudentPicker students={activeStudents} value={sid} onChange={setSid} id="hr-stu" /></Field>
          <Field label="Symptoms and care given" wide><textarea id="hr-note" className="input" rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Temperature, symptoms, medicine given" /></Field>
          <div className="form-actions"><button type="button" className="btn" onClick={onCancel}>Cancel</button><button className="btn btn-pri">Admit</button></div>
        </div>
      </form>
    );
  }
}
