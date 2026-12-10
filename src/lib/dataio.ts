// Whole-system data in Excel (one sheet per collection) and CSV (one collection at a time). Photos stay out of the sheets.
const SKIP = new Set(['passwords', 'mustChange', 'faceSigs']);
const isPhoto = (k: string, v: any) => (k === 'photo' || k === 'dp') && typeof v === 'string' && v.startsWith('data:');
const cell = (k: string, v: any): string | number => {
  if (v == null) return '';
  if (isPhoto(k, v)) return '';
  if (typeof v === 'object') return JSON.stringify(v);
  return typeof v === 'number' ? v : String(v);
};
export type Table = { name: string; head: string[]; rows: (string | number)[][] };

export function tablesOf(d: any): Table[] {
  const out: Table[] = [];
  for (const [name, val] of Object.entries(d)) {
    if (SKIP.has(name) || val == null) continue;
    let items: any[]; let keyed = false;
    if (Array.isArray(val)) items = val;
    else if (typeof val === 'object' && Object.values(val as any).every((x) => x && typeof x === 'object')) { items = Object.entries(val as any).map(([k, v]) => ({ _key: k, ...(v as any) })); keyed = true; }
    else { out.push({ name, head: ['_value'], rows: [[JSON.stringify(val)]] }); continue; }
    if (!items.length) continue;
    if (!items.every((x) => x && typeof x === 'object' && !Array.isArray(x))) { out.push({ name, head: ['_value'], rows: [[JSON.stringify(val)]] }); continue; }
    const head = [...new Set(items.flatMap((x) => Object.keys(x)))];
    out.push({ name: keyed ? name + '@' : name, head, rows: items.map((x) => head.map((h) => cell(h, x[h]))) });
  }
  return out;
}

export async function exportXlsx(d: any, file: string) {
  const E = (await import('exceljs')).default || (await import('exceljs'));
  const wb = new (E as any).Workbook();
  for (const t of tablesOf(d)) {
    const ws = wb.addWorksheet(t.name.slice(0, 31));
    ws.addRow(t.head); ws.getRow(1).font = { bold: true };
    t.rows.forEach((r) => ws.addRow(r.map((c) => (typeof c === 'string' && c.length > 32000 ? c.slice(0, 32000) : c))));
  }
  const buf = await wb.xlsx.writeBuffer();
  save(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), file);
}

const q = (c: any) => { const s = String(c ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export function exportCsv(d: any, name: string, file: string) {
  const t = tablesOf(d).find((x) => x.name === name);
  if (!t) return false;
  save(new Blob(['﻿' + [t.head, ...t.rows].map((r) => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' }), file);
  return true;
}

const revive = (v: any): any => {
  if (typeof v === 'string' && /^[\[{]/.test(v)) { try { return JSON.parse(v); } catch { return v; } }
  if (v && typeof v === 'object' && 'result' in v) return v.result;
  if (v && typeof v === 'object' && 'text' in v) return v.text;
  return v === '' ? undefined : v;
};
// Reads a workbook made by exportXlsx back into collections. Collections found in the file replace the current ones.
export async function importXlsx(f: File): Promise<Record<string, any>> {
  const E = (await import('exceljs')).default || (await import('exceljs'));
  const wb = new (E as any).Workbook();
  await wb.xlsx.load(await f.arrayBuffer());
  const out: Record<string, any> = {};
  wb.eachSheet((ws: any) => {
    const head: string[] = []; const rows: any[] = [];
    ws.eachRow((row: any, n: number) => {
      const vals = (row.values as any[]).slice(1);
      if (n === 1) { vals.forEach((h, i) => (head[i] = String(h))); return; }
      const o: any = {};
      head.forEach((h, i) => { const v = revive(vals[i]); if (v !== undefined) o[h] = v; });
      rows.push(o);
    });
    let name = ws.name;
    if (head.length === 1 && head[0] === '_value') { try { out[name] = JSON.parse(rows[0]._value); } catch {} return; }
    if (name.endsWith('@')) { name = name.slice(0, -1); const m: any = {}; rows.forEach((r) => { const { _key, ...rest } = r; m[_key] = rest; }); out[name] = m; }
    else out[name] = rows;
  });
  return out;
}

function save(blob: Blob, name: string) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
