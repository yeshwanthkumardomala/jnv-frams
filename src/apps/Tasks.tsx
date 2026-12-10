'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import Icon from '@/components/Icon';
import { Avatar, Chip, Empty, Field, Meter, Ribbon, Workspace } from '@/components/ui';
import { fmtStamp, nowStamp, pad, today, addDays } from '@/lib/data';

const TONE: Record<string, string> = { Assigned: 'muted', 'In progress': 'info', Submitted: 'warn', Returned: 'bad', Completed: 'ok', Overdue: 'bad' };

export default function Tasks() {
  const { d, me, update, can, emp, showToast, notify } = useStore();
  const [folder, setFolder] = useState(can('assignTasks') ? 'review' : 'mine');
  const [sel, setSel] = useState<string | null>(null);
  const [compose, setCompose] = useState(false);
  const now = nowStamp();
  const view = (t: any) => (t.status !== 'Completed' && t.status !== 'Submitted' && t.due < now ? 'Overdue' : t.status);
  const match = (t: any, f: string) =>
    f === 'all' ? true : f === 'mine' ? t.assignee === me?.id : f === 'review' ? t.status === 'Submitted' : f === 'overdue' ? view(t) === 'Overdue' : f === 'done' ? t.status === 'Completed' : f === 'open' ? !['Completed'].includes(t.status) : true;
  const folders = [
    { id: 'mine', label: 'Assigned to me', icon: 'dutylog' },
    { id: 'review', label: 'Waiting for review', icon: 'shield' },
    { id: 'open', label: 'Open', icon: 'folder' },
    { id: 'overdue', label: 'Overdue', icon: 'bell' },
    { id: 'done', label: 'Completed', icon: 'check' },
    { id: 'all', label: 'All tasks', icon: 'folder' },
  ].map((f) => ({ ...f, group: 'Tasks', count: d.tasks.filter((t) => match(t, f.id)).length }));
  const list = d.tasks.filter((t) => match(t, folder)).sort((a, b) => a.due.localeCompare(b.due));
  const cur = d.tasks.find((t) => t.id === sel);

  const set = (id: string, patch: any, what?: string) => {
    update((x) => Object.assign(x.tasks.find((t) => t.id === id), patch), what ? { area: 'Tasks', what: `${what} · ${id}` } : undefined);
    if (what) showToast(what);
  };

  return (
    <div className="page">
      <Ribbon
        actions={[
          { label: 'New task', icon: 'plus', primary: true, onClick: () => { setCompose(true); setSel(null); }, hide: !can('assignTasks') },
          { label: 'Start', icon: 'dutylog', disabled: !cur || cur.assignee !== me?.id || !['Assigned', 'Returned'].includes(cur.status), onClick: () => set(cur.id, { status: 'In progress' }, 'Task started') },
          { label: 'Submit', icon: 'shield', disabled: !cur || cur.assignee !== me?.id || cur.status !== 'In progress', onClick: () => set(cur.id, { status: 'Submitted' }, 'Submitted for review') },
          { label: 'Approve', icon: 'check', disabled: !cur || cur.status !== 'Submitted' || cur.assignee === me?.id, onClick: () => set(cur.id, { status: 'Completed' }, 'Task approved'), hide: !can('assignTasks') },
          { label: 'Return', icon: 'undo', disabled: !cur || cur.status !== 'Submitted' || cur.assignee === me?.id, onClick: () => set(cur.id, { status: 'Returned' }, 'Returned for changes'), hide: !can('assignTasks') },
        ]}
      />
      <Workspace
        folders={folders}
        folder={folder}
        onFolder={(f) => { setFolder(f); setSel(null); setCompose(false); }}
        hasSelection={!!cur || compose}
        onBack={() => { setSel(null); setCompose(false); }}
        listTitle={<>{folders.find((f) => f.id === folder)?.label}<small>{list.length} tasks</small></>}
        list={list.length === 0 ? <Empty icon="dutylog" title="No tasks here" /> : list.map((t) => {
          const v = view(t);
          const done = t.checklist.filter((c: any) => c[1]).length;
          return (
            <button key={t.id} className={`item ${sel === t.id ? 'on' : ''}`} onClick={() => { setSel(t.id); setCompose(false); }}>
              <Avatar name={emp(t.assignee)?.name} size={34} />
              <span style={{ display: 'grid', gap: 2 }}>
                <span className="it-t">{t.title}</span>
                <span className="it-s">{emp(t.assignee)?.name} · due {fmtStamp(t.due)}</span>
                <span style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto', gap: 8, alignItems: 'center', fontSize: 12.5, color: 'var(--ink-3)' }}>
                  <Meter value={(done / t.checklist.length) * 100} tone={v === 'Overdue' ? 'bad' : 'brand'} />
                  {done}/{t.checklist.length}
                </span>
              </span>
              <span className="it-m"><Chip tone={TONE[v]}>{v}</Chip>{t.priority === 'High' && <span style={{ color: 'var(--bad)', fontWeight: 600 }}>High</span>}</span>
            </button>
          );
        })}
        reading={compose ? <NewTask onDone={(id: string) => { setCompose(false); setFolder('open'); setSel(id); }} onCancel={() => setCompose(false)} /> : !cur ? <Empty icon="dutylog" title="Select a task" text="Checklists, evidence and review happen here. Nobody can approve their own task." /> : (
          <div className="read">
            <div className="read-h">
              <div style={{ flex: 1 }}>
                <h2>{cur.title}</h2>
                <p className="read-sub">{cur.area} · assigned by {emp(cur.by)?.name} to {emp(cur.assignee)?.name} · due {fmtStamp(cur.due)}</p>
              </div>
              <Chip tone={TONE[view(cur)]}>{view(cur)}</Chip>
            </div>
            <div className="sect" style={{ marginTop: 0 }}>
              <h3>Checklist</h3>
              <div className="checks">
                {cur.checklist.map((c: any, i: number) => (
                  <label key={i} className={`check ${c[1] ? 'done' : ''}`} style={{ gridTemplateColumns: '28px minmax(0,1fr)' }}>
                    <input type="checkbox" checked={c[1]} disabled={cur.assignee !== me?.id || !['In progress', 'Assigned', 'Returned'].includes(cur.status)} onChange={(e) => update((x) => { x.tasks.find((t) => t.id === cur.id).checklist[i][1] = e.target.checked; })} />
                    <span>{c[0]}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="sect">
              <h3>Evidence</h3>
              <div className="toolrow">
                {cur.evidence.length === 0 && <span className="muted">No files attached yet.</span>}
                {cur.evidence.map((f: string) => <Chip key={f} tone="info">{f}</Chip>)}
              </div>
              {cur.assignee === me?.id && cur.status !== 'Completed' && (
                <label className="btn" style={{ marginTop: 10, width: 'fit-content' }}>
                  <Icon n="plus" s={16} /> Attach photo or file
                  <input type="file" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) update((x) => { x.tasks.find((t) => t.id === cur.id).evidence.push(f.name); }, { area: 'Tasks', what: `Attached ${f.name} · ${cur.id}` }); }} />
                </label>
              )}
            </div>
            <div className="sect">
              <h3>Notes</h3>
              <textarea className="input" value={cur.notes} onChange={(e) => set(cur.id, { notes: e.target.value })} placeholder="Notes for the reviewer" aria-label="Notes" />
            </div>
          </div>
        )}
      />
    </div>
  );

  function NewTask({ onDone, onCancel }: any) {
    const [f, setF] = useState({ title: '', area: 'Maintenance', assignee: d.staff[6].id, due: `${addDays(today(), 1)}T17:00`, priority: 'Normal', checklist: '' });
    return (
      <form className="read" onSubmit={(e) => {
        e.preventDefault();
        if (!f.title.trim()) return showToast('Add a title');
        const id = `TK-${pad(d.tasks.length + 1)}`;
        const items = f.checklist.split('\n').map((s) => s.trim()).filter(Boolean);
        update((x) => { x.tasks.push({ id, title: f.title, area: f.area, assignee: f.assignee, by: me.id, due: f.due, priority: f.priority, status: 'Assigned', checklist: (items.length ? items : ['Done']).map((s) => [s, false]), evidence: [], notes: '' }); }, { area: 'Tasks', what: `Assigned ${id}` });
        notify(`New task for ${emp(f.assignee)?.name}: ${f.title}`);
        showToast('Task assigned');
        onDone(id);
      }}>
        <h2 style={{ marginBottom: 16 }}>New task</h2>
        <div className="form">
          <Field label="Title" wide><input id="tk-title" className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
          <Field label="Assign to"><select id="tk-who" className="input" value={f.assignee} onChange={(e) => setF({ ...f, assignee: e.target.value })}>{d.staff.map((e) => <option key={e.id} value={e.id}>{e.name} · {e.title}</option>)}</select></Field>
          <Field label="Area"><select id="tk-area" className="input" value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })}>{['Maintenance', 'Academics', 'Dining', 'Safety', 'Sports', 'Hostel', 'Office'].map((a) => <option key={a}>{a}</option>)}</select></Field>
          <Field label="Due"><input id="tk-due" type="datetime-local" className="input" value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} /></Field>
          <Field label="Priority"><select id="tk-pri" className="input" value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })}>{['Low', 'Normal', 'High'].map((a) => <option key={a}>{a}</option>)}</select></Field>
          <Field label="Checklist, one item per line" wide><textarea id="tk-check" className="input" rows={4} value={f.checklist} onChange={(e) => setF({ ...f, checklist: e.target.value })} /></Field>
          <div className="form-actions"><button type="button" className="btn" onClick={onCancel}>Cancel</button><button className="btn btn-pri">Assign</button></div>
        </div>
      </form>
    );
  }
}
