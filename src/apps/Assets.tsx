'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Chip } from '@/components/ui';
import { Page, Panel, Stat, Stats, Tbl } from '@/components/kit';
import { fmtDate, today } from '@/lib/data';
import { downloadXlsx } from '@/lib/io';

export default function Assets() {
  const { d, can, update } = useStore();
  const [cat, setCat] = useState('All');
  const [f, setF] = useState({ name: '', cat: 'IT', loc: '', qty: 1, value: 0 });
  const ed = can('assets');
  const list: any[] = (d as any).assets;
  const cats = ['All', ...Array.from(new Set(list.map((a) => a.cat)))];
  const shown = list.filter((a) => cat === 'All' || a.cat === cat);
  const total = shown.reduce((t, a) => t + a.value, 0);
  return (
    <Page title="Assets and labs" sub="Everything the school owns, with condition and location. Lab equipment is under the Lab category.">
      <Stats><Stat label="Items listed" value={shown.length} /><Stat label="Value" value={`₹${total.toLocaleString('en-IN')}`} /><Stat label="Needs repair" value={shown.filter((a) => a.cond === 'Needs repair').length} tone="warn" /></Stats>
      <div className="toolrow">{cats.map((c) => <button key={c} className={`btn ${c === cat ? 'btn-pri' : ''}`} onClick={() => setCat(c)}>{c}</button>)}<button className="btn" onClick={() => downloadXlsx('assets.xlsx', [{ name: 'Assets', rows: [['ID', 'Item', 'Category', 'Location', 'Qty', 'Condition', 'Bought', 'Value'], ...shown.map((a) => [a.id, a.name, a.cat, a.loc, a.qty, a.cond, a.bought, a.value])] }])}>Export</button></div>
      <Panel title="Register">
        <Tbl head={['ID', 'Item', 'Category', 'Location', 'Qty', 'Condition', 'Bought', 'Value']} rows={shown.map((a) => [a.id, a.name, a.cat, a.loc, a.qty, ed ? <select key={a.id} value={a.cond} onChange={(e) => update((x: any) => { x.assets.find((q: any) => q.id === a.id).cond = e.target.value; }, { area: 'Assets', what: `${a.name}: ${e.target.value}` })} style={{ height: 30 }} aria-label="Condition">{['Good', 'Fair', 'Needs repair', 'Written off'].map((o) => <option key={o}>{o}</option>)}</select> : <Chip key={a.id} tone={a.cond === 'Good' ? 'ok' : a.cond === 'Fair' ? 'info' : 'warn'}>{a.cond}</Chip>, fmtDate(a.bought), `₹${a.value.toLocaleString('en-IN')}`])} />
      </Panel>
      {ed && <Panel title="Add an item"><form className="toolrow" onSubmit={(e) => { e.preventDefault(); if (!f.name.trim()) return; update((x: any) => x.assets.push({ id: `AS-${String(x.assets.length + 1).padStart(3, '0')}`, name: f.name.trim(), cat: f.cat, loc: f.loc, qty: f.qty, cond: 'Good', bought: today(), value: f.value }), { area: 'Assets', what: `Added ${f.name}` }); setF({ ...f, name: '' }); }}>
        <input className="input" placeholder="Item" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} aria-label="Item" />
        <select value={f.cat} onChange={(e) => setF({ ...f, cat: e.target.value })} style={{ height: 40 }} aria-label="Category">{['IT', 'Hostel', 'Facilities', 'Lab', 'Sports', 'Library', 'Other'].map((c) => <option key={c}>{c}</option>)}</select>
        <input className="input" placeholder="Location" value={f.loc} onChange={(e) => setF({ ...f, loc: e.target.value })} aria-label="Location" />
        <input className="input" type="number" min={1} style={{ width: 80 }} value={f.qty} onChange={(e) => setF({ ...f, qty: Number(e.target.value) })} aria-label="Quantity" />
        <input className="input" type="number" style={{ width: 120 }} placeholder="Value ₹" value={f.value} onChange={(e) => setF({ ...f, value: Number(e.target.value) })} aria-label="Value" />
        <button className="btn btn-pri">Add</button></form></Panel>}
    </Page>
  );
}
