'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Chip, readPhoto } from '@/components/ui';
import { Page, Panel, Stat, Stats, Tbl } from '@/components/kit';
import { fmtStamp, nowStamp } from '@/lib/data';

export default function Maintenance() {
  const { d, can, update, me, emp, showToast, role } = useStore();
  const [tab, setTab] = useState('open');
  const [f, setF] = useState({ title: '', area: '', priority: 'Normal' });
  const fix = can('fixTicket');
  const tickets: any[] = (d as any).tickets;
  const workers = d.staff.filter((e) => ['staff', 'office'].includes(e.role) && e.status === 'Active');
  const shown = tickets.filter((t) => (tab === 'open' ? t.status !== 'Closed' : tab === 'mine' ? t.assignee === me.id : t.status === 'Closed'));
  const set = (id: string, patch: any, what: string) => update((x: any) => { Object.assign(x.tickets.find((t: any) => t.id === id), patch); }, { area: 'Maintenance', what: `${id}: ${what}` });
  const done = async (t: any, file?: File) => {
    if (!file) return showToast('Add a photo of the finished job first.');
    const photo = await readPhoto(file, 640);
    set(t.id, { status: 'Closed', photo, doneAt: nowStamp(), note: t.note || 'Done.' }, 'closed with a photo');
    showToast('Closed with a photo.');
  };
  return (
    <Page title="Maintenance" sub="Report a fault. The assigned worker closes the job with a photo." tabs={[{ v: 'open', label: 'Open jobs' }, { v: 'mine', label: 'Assigned to me' }, { v: 'closed', label: 'Closed' }]} tab={tab} onTab={setTab}>
      <Stats><Stat label="Open" value={tickets.filter((t) => t.status === 'Open').length} tone="warn" /><Stat label="Assigned" value={tickets.filter((t) => t.status === 'Assigned').length} /><Stat label="Closed" value={tickets.filter((t) => t.status === 'Closed').length} /></Stats>
      <Panel title="Report a fault">
        <form className="toolrow" onSubmit={(e) => { e.preventDefault(); if (!f.title.trim()) return; update((x: any) => x.tickets.unshift({ id: `MT-${1005 + x.tickets.length - 4}`, title: f.title.trim(), area: f.area || 'Campus', priority: f.priority, status: 'Open', assignee: null, by: me.id, at: nowStamp(), photo: null, doneAt: null, note: '' }), { area: 'Maintenance', what: `Reported: ${f.title}` }); setF({ title: '', area: '', priority: 'Normal' }); showToast('Reported.'); }}>
          <input className="input" style={{ flex: 1, minWidth: 240 }} placeholder="What is broken?" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} aria-label="Fault" />
          <input className="input" style={{ width: 180 }} placeholder="Where" value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })} aria-label="Where" />
          <select value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })} style={{ height: 40 }} aria-label="Priority">{['Low', 'Normal', 'High'].map((p) => <option key={p}>{p}</option>)}</select>
          <button className="btn btn-pri">Report</button>
        </form>
      </Panel>
      <Panel title="Jobs">
        <Tbl head={['Job', 'Where', 'Priority', 'Reported', 'Worker', 'Status', '']} rows={shown.map((t) => [<span key="t"><b>{t.id}</b> {t.title}{t.photo && <img src={t.photo} alt="After the job" style={{ display: 'block', width: 90, marginTop: 4, borderRadius: 6 }} />}</span>, t.area, <Chip key="p" tone={t.priority === 'High' ? 'bad' : t.priority === 'Low' ? 'muted' : 'info'}>{t.priority}</Chip>, `${emp(t.by)?.name || ''} · ${fmtStamp(t.at)}`,
          can('assignTasks') || role === 'admin' || role === 'schooladmin' || can('fixTicket') && role === 'office' ? <select key="w" value={t.assignee || ''} disabled={t.status === 'Closed'} onChange={(e) => set(t.id, { assignee: e.target.value || null, status: e.target.value ? 'Assigned' : 'Open' }, 'assigned')} style={{ height: 30 }} aria-label="Worker"><option value="">Unassigned</option>{workers.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select> : emp(t.assignee)?.name || 'Unassigned',
          <Chip key="s" tone={t.status === 'Closed' ? 'ok' : t.status === 'Assigned' ? 'info' : 'warn'}>{t.status}</Chip>,
          t.status !== 'Closed' && fix && (t.assignee === me.id || can('assignTasks') || role === 'admin' || role === 'schooladmin') ? <label key="c" className="btn" style={{ height: 30, cursor: 'pointer' }}>Close with photo<input type="file" accept="image/*" capture="environment" hidden onChange={(e) => done(t, e.target.files?.[0])} /></label> : t.doneAt ? fmtStamp(t.doneAt) : null])} />
      </Panel>
    </Page>
  );
}
