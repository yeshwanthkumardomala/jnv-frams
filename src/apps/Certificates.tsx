'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { StudentPicker } from '@/components/ui';
import { Page, Panel, Tbl } from '@/components/kit';
import { fmtDate, today } from '@/lib/data';
import { qrDataUrl } from '@/lib/io';
import { code } from '@/lib/schools';

const TYPES: Record<string, { code: string; text: (s: any, sch: string) => string }> = {
  Bonafide: { code: 'BON', text: (s, sch) => `This is to certify that ${s.name}, is a bonafide student of ${sch}, studying in Grade ${s.cls} in the current academic year.` },
  Character: { code: 'CHR', text: (s, sch) => `This is to certify that ${s.name}, a student of Grade ${s.cls} at ${sch}, bears a good moral character. To the best of our knowledge, the student has not been involved in any act against school discipline.` },
  Transfer: { code: 'TC', text: (s, sch) => `This is to certify that ${s.name} was a student of ${sch}, last studying in Grade ${s.cls}. The student is leaving the school and is free to join another institution.` },
  Migration: { code: 'MIG', text: (s, sch) => `This is to certify that ${s.name}, last studying in Grade ${s.cls} at ${sch}, is permitted to migrate to another school or board. The school has no objection.` },
};
const esc = (t: any) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));

/** Issues Bonafide, Character, Transfer and Migration certificates with a serial number and a QR, and keeps a register. */
export default function Certificates() {
  const { d, me, update, stu, emp, showToast } = useStore();
  const students = d.students;
  const sch: any = (d as any).school;
  const certs: any[] = (d as any).certs || [];
  const [f, setF] = useState({ sid: '', type: 'Bonafide', purpose: '' });
  const principal = d.staff.find((e: any) => e.role === 'principal');
  const print = async (c: any) => {
    const s = stu(c.pupil) || { name: c.name, cls: c.cls };
    const qr = await qrDataUrl(c.serial);
    const w = window.open('', '_blank');
    if (!w) return showToast('Allow pop-ups to print.');
    w.document.write(`<!doctype html><title>${esc(c.serial)}</title><style>body{font:16px/1.7 Georgia,serif;margin:0;padding:48px 64px;color:#111}h1{text-align:center;margin:0;font-size:26px;letter-spacing:.04em}h2{text-align:center;font-weight:600;font-size:20px;margin:28px 0;text-decoration:underline}.m{display:flex;justify-content:space-between;font-size:14px;margin:24px 0}.sig{display:flex;justify-content:space-between;margin-top:96px;font-size:14px}img{width:90px;height:90px}.box{border:2px double #333;padding:32px 40px;min-height:640px}@media print{body{padding:0}}</style><div class="box"><h1>${esc(sch.name)}</h1><p style="text-align:center;margin:4px 0">${esc(sch.city || '')}</p><div class="m"><span>Serial: <b>${esc(c.serial)}</b></span><span>Date: ${esc(fmtDate(c.date))}</span></div><h2>${esc(c.type.toUpperCase())} CERTIFICATE</h2><p>${esc(TYPES[c.type].text(s, sch.name))}</p>${c.purpose ? `<p>Issued for: ${esc(c.purpose)}.</p>` : ''}<div class="sig"><span><img src="${qr}" alt="QR"></span><span style="text-align:center">${esc(principal?.name || 'Principal')}<br>Principal</span></div></div><script>onload=()=>setTimeout(()=>print(),300)</script>`);
    w.document.close();
  };
  const issue = (e: any) => {
    e.preventDefault();
    const s = stu(f.sid);
    if (!s) return showToast('Choose a student.');
    const yr = (sch.year || '').replace('–', '-');
    const n = certs.filter((c) => c.type === f.type && c.year === yr).length + 1;
    const serial = `${code()}/${TYPES[f.type].code}/${yr}/${String(n).padStart(4, '0')}`;
    const rec = { id: `CE-${Date.now()}`, serial, year: yr, type: f.type, pupil: s.id, name: s.name, cls: s.cls, purpose: f.purpose.trim(), date: today(), by: me?.id };
    update((x: any) => { (x.certs ||= []).unshift(rec); }, { area: 'Certificates', what: `Issued ${f.type} certificate ${serial}` });
    setF({ ...f, sid: '', purpose: '' });
    showToast(`Issued ${serial}.`);
    print(rec);
  };
  return (
    <Page title="Certificates" sub="Bonafide, character, transfer and migration certificates, each with a serial number and QR. Every one is kept in the register.">
      <Panel title="Issue a certificate">
        <form id="ce-form" className="toolrow" onSubmit={issue} style={{ alignItems: 'end' }}>
          <div style={{ minWidth: 240 }}><StudentPicker students={students} value={f.sid} onChange={(id) => setF({ ...f, sid: id })} id="ce-pick" /></div>
          <select id="ce-type" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })} style={{ height: 40 }} aria-label="Type">{Object.keys(TYPES).map((t) => <option key={t}>{t}</option>)}</select>
          <input className="input" placeholder="Purpose (optional)" value={f.purpose} onChange={(e) => setF({ ...f, purpose: e.target.value })} aria-label="Purpose" />
          <button id="ce-go" className="btn btn-pri">Issue and print</button>
        </form>
        <p className="muted" style={{ margin: '8px 0 0', fontSize: 13 }}>Transfer and migration certificates should be issued only after the principal has approved the leaving.</p>
      </Panel>
      <Panel title={`Register (${certs.length})`}>
        <Tbl head={['Serial', 'Student', 'Class', 'Type', 'Date', 'Issued by', '']} rows={certs.slice(0, 200).map((c) => [c.serial, c.name, c.cls, c.type, fmtDate(c.date), emp(c.by)?.name || '', <button key="p" className="btn" onClick={() => print(c)}>Print again</button>])} empty="No certificates issued yet." />
      </Panel>
    </Page>
  );
}
