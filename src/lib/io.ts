// Import and export helpers: CSV and Excel files, and QR codes.

export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let cur: string[] = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { cur.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      cur.push(cell); rows.push(cur); cur = []; cell = '';
    } else cell += c;
  }
  if (cell || cur.length) { cur.push(cell); rows.push(cur); }
  const clean = rows.filter((r) => r.some((x) => x.trim()));
  const head = (clean.shift() || []).map((h) => h.trim().toLowerCase());
  return clean.map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] || '').trim()])));
}

export async function readSheet(file: File): Promise<Record<string, string>[]> {
  if (/\.csv$/i.test(file.name)) return parseCsv(await file.text());
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(await file.arrayBuffer());
  const ws = wb.worksheets[0];
  const out: Record<string, string>[] = [];
  let head: string[] = [];
  ws.eachRow((row, n) => {
    const vals = (row.values as any[]).slice(1).map((v) => (v == null ? '' : typeof v === 'object' && 'text' in v ? String(v.text) : String(v)).trim());
    if (n === 1) head = vals.map((h) => h.toLowerCase());
    else if (vals.some(Boolean)) out.push(Object.fromEntries(head.map((h, i) => [h, vals[i] || ''])));
  });
  return out;
}

function save(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export function downloadCsv(name: string, rows: (string | number)[][]) {
  const csv = rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  save(new Blob(['﻿' + csv], { type: 'text/csv' }), name);
}

export async function downloadXlsx(name: string, sheets: { name: string; rows: (string | number)[][] }[]) {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Nivas';
  sheets.forEach((s) => {
    const ws = wb.addWorksheet(s.name.slice(0, 31));
    s.rows.forEach((r) => ws.addRow(r));
    ws.getRow(1).font = { bold: true };
    ws.columns.forEach((c) => (c.width = 18));
    ws.views = [{ state: 'frozen', ySplit: 1 }];
  });
  const buf = await wb.xlsx.writeBuffer();
  save(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), name);
}

export async function qrDataUrl(text: string) {
  const QR = (await import('qrcode')).default;
  return QR.toDataURL(text, { margin: 1, width: 240, errorCorrectionLevel: 'M' });
}

// Card QR payload: only the SHA-256 token, never personal details.
export const cardPayload = (token: string) => `NIVAS:${token.slice(0, 32)}`;
