// Printable report cards: one student or a whole class. Opens a print window the person can save as PDF.
const SUBS = ['Mathematics', 'Science', 'English', 'Social science'];
const grade = (p: number) => (p >= 91 ? 'A1' : p >= 81 ? 'A2' : p >= 71 ? 'B1' : p >= 61 ? 'B2' : p >= 51 ? 'C1' : p >= 41 ? 'C2' : p >= 33 ? 'D' : 'E');
const esc = (x: any) => String(x ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));

export function cardData(d: any, kids: any[], s: any) {
  const rows = SUBS.map((su) => {
    const a = d.marks[`EX-1|${su}`]?.[s.id], b = d.marks[`EX-2|${su}`]?.[s.id];
    const pct = a != null && b != null ? ((a + b) / 105) * 100 : null;
    return { su, a, b, pct };
  });
  const tot = (k: any) => { let t = 0, n = 0; SUBS.forEach((su) => { const a = d.marks[`EX-1|${su}`]?.[k.id], b = d.marks[`EX-2|${su}`]?.[k.id]; if (a != null && b != null) { t += a + b; n += 105; } }); return n ? (t / n) * 100 : null; };
  const overall = tot(s);
  const ranked = kids.map((k) => ({ id: k.id, p: tot(k) })).filter((x) => x.p != null).sort((x, y) => (y.p as number) - (x.p as number));
  const rank = overall == null ? null : ranked.findIndex((x) => x.id === s.id) + 1;
  let pres = 0, all = 0;
  Object.keys(d.att || {}).forEach((k) => { if (k.startsWith(`${s.cls}|`) && k.split('|').length === 2) { const m = d.att[k].marks?.[s.id]; if (m) { all++; if (m !== 'A') pres++; } } });
  return { rows, overall, rank, of: ranked.length, att: all ? Math.round((pres / all) * 100) : null };
}

export function cardHtml(d: any, kids: any[], s: any) {
  const c = cardData(d, kids, s);
  const rem = (d.remarks || {})[s.id] || {};
  const body = c.rows.map((r) => `<tr><td>${esc(r.su)}</td><td class="n">${r.a ?? '—'}/25</td><td class="n">${r.b ?? '—'}/80</td><td class="n">${r.pct != null ? Math.round(r.pct) + '%' : '—'}</td><td class="n"><b>${r.pct != null ? grade(r.pct) : '—'}</b></td></tr>`).join('');
  return `<section class="card"><header><h1>${esc(d.school?.name)}</h1><p>Progress report</p></header>
<table class="id"><tr><td><b>Name</b> ${esc(s.name)}</td><td><b>Class</b> ${esc(s.cls)} · Roll ${esc(s.roll)}</td><td><b>House</b> ${esc(s.house)}</td></tr></table>
<table><tr><th>Subject</th><th class="n">Unit test</th><th class="n">Half-yearly</th><th class="n">Percent</th><th class="n">Grade</th></tr>${body}</table>
<table class="id"><tr><td><b>Overall</b> ${c.overall != null ? Math.round(c.overall) + '% · ' + grade(c.overall) : '—'}</td><td><b>Class rank</b> ${c.rank ? c.rank + ' of ' + c.of : '—'}</td><td><b>Attendance</b> ${c.att != null ? c.att + '%' : '—'}</td></tr></table>
<div class="rem"><b>Class teacher's remark</b><p>${esc(rem.t) || '&nbsp;'}</p></div>
<div class="rem"><b>Principal's remark</b><p>${esc(rem.p) || '&nbsp;'}</p></div>
<footer><span>Class teacher</span><span>Principal</span><span>Parent</span></footer><small>Developed by Sidya.works</small></section>`;
}

export function printCards(d: any, kids: any[], list: any[], toast: (m: string) => void) {
  const w = window.open('', '_blank', 'width=900,height=1000');
  if (!w) return toast('Allow pop-ups to print report cards.');
  w.document.write(`<title>Report cards</title><style>body{font-family:sans-serif;margin:0;color:#111}.card{box-sizing:border-box;padding:34px 40px;page-break-after:always;min-height:100vh}.card:last-child{page-break-after:auto}h1{font-size:20px;margin:0}header p{margin:2px 0 14px;color:#555}table{width:100%;border-collapse:collapse;margin:10px 0}th,td{border:1px solid #bbb;padding:7px 9px;font-size:13px;text-align:left}th{background:#f2f2f2}.n{text-align:center}.id td{border:0;border-bottom:1px solid #ddd;padding:6px 0}.rem{margin:14px 0}.rem p{border:1px solid #bbb;border-radius:6px;padding:10px;min-height:44px;margin:4px 0 0;font-size:13px}footer{display:flex;justify-content:space-between;margin-top:56px;font-size:12px}footer span{border-top:1px solid #333;padding-top:4px;width:28%;text-align:center}small{display:block;margin-top:24px;color:#888;font-size:10px}</style>${list.map((s) => cardHtml(d, kids, s)).join('')}`);
  w.document.close(); w.focus(); w.print();
}
