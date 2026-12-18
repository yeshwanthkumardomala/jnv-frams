'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Chip } from '@/components/ui';
import { Page, Panel, Stat, Stats, Tbl } from '@/components/kit';
import { fmtDate, today } from '@/lib/data';

/** Things found on campus, and who they were given back to. */
export default function LostFound() {
  const { d, me, update, emp, showToast } = useStore();
  const items: any[] = (d as any).lostFound || [];
  const [f, setF] = useState({ item: '', where: '', note: '' });
  const [who, setWho] = useState<Record<string, string>>({});
  const add = (e: any) => {
    e.preventDefault();
    if (!f.item.trim()) return;
    update((x: any) => { (x.lostFound ||= []).unshift({ id: `LF-${Date.now()}`, item: f.item.trim(), where: f.where.trim(), note: f.note.trim(), date: today(), by: me?.id, status: 'Found', to: '' }); }, { area: 'Lost and found', what: `Logged ${f.item.trim()}` });
    setF({ item: '', where: '', note: '' }); showToast('Logged.');
  };
  const giveBack = (id: string) => {
    const t = (who[id] || '').trim();
    if (!t) return showToast('Write who took it.');
    update((x: any) => { const r = (x.lostFound || []).find((i: any) => i.id === id); if (r) { r.status = 'Returned'; r.to = t; r.returnedOn = today(); r.returnedBy = me?.id; } }, { area: 'Lost and found', what: 'Item given back' });
  };
  const open = items.filter((i) => i.status === 'Found');
  return (
    <Page title="Lost and found" sub="Log what is found. Give it back and note who took it.">
      <Stats><Stat label="Waiting to be claimed" value={open.length} /><Stat label="Given back" value={items.length - open.length} /></Stats>
      <Panel title="Log a found item">
        <form id="lf-form" className="toolrow" onSubmit={add} style={{ alignItems: 'end' }}>
          <input id="lf-item" className="input" placeholder="What (e.g. blue water bottle)" value={f.item} onChange={(e) => setF({ ...f, item: e.target.value })} aria-label="Item" />
          <input className="input" placeholder="Where found" value={f.where} onChange={(e) => setF({ ...f, where: e.target.value })} aria-label="Where found" />
          <input className="input" placeholder="Name on it, colour… (optional)" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} aria-label="Note" />
          <button id="lf-go" className="btn btn-pri">Log</button>
        </form>
      </Panel>
      <Panel title="Items">
        <Tbl head={['Date', 'Item', 'Where', 'Note', 'Logged by', 'Status']} rows={items.slice(0, 150).map((i) => [fmtDate(i.date), i.item, i.where, i.note, emp(i.by)?.name || '', i.status === 'Found' ? <span key="s" className="toolrow"><input className="input" style={{ width: 150 }} placeholder="Given to…" value={who[i.id] || ''} onChange={(e) => setWho({ ...who, [i.id]: e.target.value })} aria-label="Given to" /><button className="btn" onClick={() => giveBack(i.id)}>Give back</button></span> : <Chip key="r" tone="ok">Given to {i.to}</Chip>])} empty="Nothing logged." />
      </Panel>
    </Page>
  );
}
