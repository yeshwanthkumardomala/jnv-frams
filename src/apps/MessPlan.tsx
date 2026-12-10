'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Chip } from '@/components/ui';
import { Page, Panel, Stat, Stats, Tbl } from '@/components/kit';
import { fmtDay, today } from '@/lib/data';
import { downloadXlsx } from '@/lib/io';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MEALS = ['breakfast', 'lunch', 'snacks', 'dinner'];
export default function MessPlan() {
  const { d, can, update, activeStudents, me, showToast } = useStore();
  const [tab, setTab] = useState('menu');
  const ed = can('messplan');
  const T = today();
  const dayIdx = (new Date().getDay() + 6) % 7;
  const [day, setDay] = useState(DAYS[dayIdx]);
  const strength = activeStudents.filter((s) => !d.passes.some((p) => p.sid === s.id && p.status === 'Out')).length;
  const [strengthIn, setStrengthIn] = useState<number | ''>('');
  const n = strengthIn === '' ? strength : strengthIn;
  const menu = (d as any).menu;
  const rations: any[] = (d as any).rations;
  const stock: any[] = (d as any).stock;
  const bills: any[] = (d as any).bills;
  const waste: any[] = (d as any).waste;
  const [mv, setMv] = useState({ item: stock[0]?.item || '', type: 'In', qty: 0, note: '' });
  const [bill, setBill] = useState({ vendor: '', amt: 0, note: '' });
  const [w, setW] = useState({ meal: 'lunch', kg: 0, note: '' });
  const need = (r: any) => Math.round(((r.g * n) / 1000) * 10) / 10;
  const need7 = (r: any) => Math.round(need(r) * 7);
  const wasteKg = waste.reduce((t, x) => t + x.kg, 0);
  return (
    <Page title="Mess planner" sub="Weekly menu, ration needs from today's strength, stock, bills and wastage." tabs={[{ v: 'menu', label: 'Menu and ration' }, { v: 'stock', label: 'Stock' }, { v: 'bills', label: 'Vendor bills' }, { v: 'waste', label: 'Wastage' }]} tab={tab} onTab={setTab}>
      {tab === 'menu' && (
        <>
          <Panel title="Weekly menu" right={<span className="muted" style={{ fontSize: 13 }}>Tap a cell to edit</span>}>
            <div className="tbl" style={{ overflow: 'auto' }}>
              <table>
                <thead><tr><th>Day</th>{MEALS.map((m) => <th key={m} style={{ textTransform: 'capitalize' }}>{m}</th>)}</tr></thead>
                <tbody>{DAYS.map((dd) => <tr key={dd} className={dd === DAYS[dayIdx] ? 'row-on' : ''}><td><b>{dd}</b></td>{MEALS.map((m) => <td key={m}>{ed ? <input className="input" style={{ height: 32, minWidth: 170 }} defaultValue={menu[dd][m]} onBlur={(e) => e.target.value !== menu[dd][m] && update((x: any) => { x.menu[dd][m] = e.target.value; }, { area: 'Mess', what: `Menu ${dd} ${m}` })} aria-label={`${dd} ${m}`} /> : menu[dd][m]}</td>)}</tr>)}</tbody>
              </table>
            </div>
          </Panel>
          <Panel title="Ration for the day" right={<div className="toolrow"><span className="muted" style={{ fontSize: 13 }}>Students to feed</span><input className="input" style={{ width: 90, height: 34 }} type="number" min={0} value={n} onChange={(e) => setStrengthIn(e.target.value === '' ? '' : Number(e.target.value))} aria-label="Strength" /></div>}>
            <Tbl head={['Item', 'Grams per student', 'Needed today', 'Needed for 7 days', 'In stock', '']} rows={rations.map((r) => { const st = stock.find((x) => x.item === r.item); const t = r.item === 'Eggs' ? Math.round(r.g * n) : need(r); return [r.item, r.g, `${t} ${r.unit === 'pcs' ? 'pcs' : r.unit}`, `${r.item === 'Eggs' ? Math.round(r.g * n * 7) : need7(r)} ${r.unit}`, st ? `${st.qty} ${st.unit}` : '—', st && st.qty < need7(r) ? <Chip key="c" tone="warn">Short for the week</Chip> : <Chip key="c" tone="ok">Enough</Chip>]; })} />
            <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>Worked out from {n} students on campus now (students out on a pass are not counted). Quantities per student are editable guidelines in the data.</p>
            <button className="btn" style={{ marginTop: 8 }} onClick={() => downloadXlsx('mess-ration.xlsx', [{ name: 'Ration', rows: [['Item', 'Unit', 'Needed today', 'Students'], ...rations.map((r) => [r.item, r.unit, r.item === 'Eggs' ? Math.round(r.g * n) : need(r), n])] }])}>Export to Excel</button>
          </Panel>
        </>
      )}
      {tab === 'stock' && (
        <>
          <Panel title="Stores"><Tbl head={['Item', 'In stock', 'Minimum', 'Level']} rows={stock.map((s) => [s.item, `${s.qty} ${s.unit}`, s.min, s.qty < s.min ? <Chip key="c" tone="bad">Low</Chip> : <Chip key="c" tone="ok">OK</Chip>])} /></Panel>
          {ed && <Panel title="Stock in or out">
            <form className="toolrow" onSubmit={(e) => { e.preventDefault(); if (mv.qty <= 0) return; const s = stock.find((x) => x.item === mv.item); if (mv.type === 'Out' && s && s.qty < mv.qty) return showToast('Not enough in stock.'); update((x: any) => { const q = x.stock.find((z: any) => z.item === mv.item); q.qty += mv.type === 'In' ? mv.qty : -mv.qty; x.stockTx.unshift({ id: `ST-${x.stockTx.length + 1}`, item: mv.item, date: T, type: mv.type, qty: mv.qty, note: mv.note, by: me.id }); }, { area: 'Mess', what: `Stock ${mv.type.toLowerCase()} · ${mv.item} ${mv.qty}` }); setMv({ ...mv, qty: 0, note: '' }); }}>
              <select value={mv.item} onChange={(e) => setMv({ ...mv, item: e.target.value })} style={{ height: 40 }} aria-label="Item">{stock.map((s) => <option key={s.id}>{s.item}</option>)}</select>
              <select value={mv.type} onChange={(e) => setMv({ ...mv, type: e.target.value })} style={{ height: 40 }} aria-label="Direction"><option>In</option><option>Out</option></select>
              <input className="input" type="number" min={0} style={{ width: 100 }} value={mv.qty} onChange={(e) => setMv({ ...mv, qty: Number(e.target.value) })} aria-label="Quantity" />
              <input className="input" placeholder="Note" value={mv.note} onChange={(e) => setMv({ ...mv, note: e.target.value })} style={{ width: 200 }} aria-label="Note" />
              <button className="btn btn-pri">Save</button>
            </form>
          </Panel>}
          <Panel title="Movements"><Tbl head={['Date', 'Item', 'Type', 'Qty', 'Note']} rows={(d as any).stockTx.slice(0, 20).map((x: any) => [fmtDay(x.date), x.item, x.type, x.qty, x.note])} /></Panel>
        </>
      )}
      {tab === 'bills' && (
        <>
          <Stats><Stat label="Unpaid" value={`₹${bills.filter((b) => !b.paid).reduce((t, b) => t + b.amt, 0).toLocaleString('en-IN')}`} tone="warn" /><Stat label="Paid" value={`₹${bills.filter((b) => b.paid).reduce((t, b) => t + b.amt, 0).toLocaleString('en-IN')}`} /></Stats>
          <Panel title="Vendor bills"><Tbl head={['Date', 'Vendor', 'Note', 'Amount', 'Status']} rows={bills.map((b) => [fmtDay(b.date), b.vendor, b.note, `₹${b.amt.toLocaleString('en-IN')}`, ed ? <button key={b.id} className="btn" style={{ height: 30 }} onClick={() => update((x: any) => { const q = x.bills.find((z: any) => z.id === b.id); q.paid = !q.paid; }, { area: 'Mess', what: `Bill ${b.id} ${b.paid ? 'marked unpaid' : 'paid'}` })}>{b.paid ? 'Paid' : 'Mark paid'}</button> : b.paid ? 'Paid' : 'Unpaid'])} /></Panel>
          {ed && <Panel title="Add a bill"><form className="toolrow" onSubmit={(e) => { e.preventDefault(); if (!bill.vendor.trim() || bill.amt <= 0) return; update((x: any) => x.bills.unshift({ id: `VB-${x.bills.length + 1}`, vendor: bill.vendor.trim(), date: T, amt: bill.amt, note: bill.note, paid: false }), { area: 'Mess', what: `Bill from ${bill.vendor}` }); setBill({ vendor: '', amt: 0, note: '' }); }}>
            <input className="input" placeholder="Vendor" value={bill.vendor} onChange={(e) => setBill({ ...bill, vendor: e.target.value })} aria-label="Vendor" />
            <input className="input" type="number" style={{ width: 120 }} value={bill.amt} onChange={(e) => setBill({ ...bill, amt: Number(e.target.value) })} aria-label="Amount" />
            <input className="input" placeholder="For" value={bill.note} onChange={(e) => setBill({ ...bill, note: e.target.value })} aria-label="Note" />
            <button className="btn btn-pri">Add</button></form></Panel>}
        </>
      )}
      {tab === 'waste' && (
        <>
          <Stats><Stat label="Wasted (logged)" value={`${wasteKg} kg`} /><Stat label="Per student per meal (approx.)" value={`${Math.round((wasteKg / Math.max(1, waste.length) / Math.max(1, strength)) * 1000)} g`} /></Stats>
          <Panel title="Food wastage"><Tbl head={['Date', 'Meal', 'Kg', 'Note']} rows={waste.map((x) => [fmtDay(x.date), x.meal, x.kg, x.note])} /></Panel>
          {ed && <Panel title="Log wastage"><form className="toolrow" onSubmit={(e) => { e.preventDefault(); if (w.kg <= 0) return; update((x: any) => x.waste.unshift({ id: `WS-${x.waste.length + 1}`, date: T, meal: w.meal, kg: w.kg, note: w.note }), { area: 'Mess', what: `Wastage ${w.kg} kg` }); setW({ ...w, kg: 0, note: '' }); }}>
            <select value={w.meal} onChange={(e) => setW({ ...w, meal: e.target.value })} style={{ height: 40 }} aria-label="Meal">{MEALS.map((m) => <option key={m}>{m}</option>)}</select>
            <input className="input" type="number" step="0.5" style={{ width: 100 }} value={w.kg} onChange={(e) => setW({ ...w, kg: Number(e.target.value) })} aria-label="Kilograms" />
            <input className="input" placeholder="What was left" value={w.note} onChange={(e) => setW({ ...w, note: e.target.value })} aria-label="Note" />
            <button className="btn btn-pri">Log</button></form></Panel>}
        </>
      )}
    </Page>
  );
}
