'use client';
import { useStore } from '@/lib/store';
import { Stat, Stats } from './kit';
import { CLASSES, fmtDay, today } from '@/lib/data';

/** One-screen summary of the day for the principal and vice principal, with a one-page printout. */
export default function DailyDigest() {
  const { d, activeStudents, unaccounted, showToast } = useStore();
  const T = today();
  const marked = CLASSES.filter((c) => d.att[`${c}|${T}`]?.submitted);
  let present = 0, absent = 0;
  marked.forEach((c) => Object.values(d.att[`${c}|${T}`]?.marks || {}).forEach((m: any) => (m === 'A' ? absent++ : present++)));
  const nowS = `${T}T${new Date().toTimeString().slice(0, 5)}`;
  const out = d.passes.filter((p) => p.status === 'Out');
  const overdue = out.filter((p) => p.ret < nowS).length;
  const waiting = d.passes.filter((p) => p.status === 'Requested').length;
  const sick = d.health.filter((h: any) => !h.out).length;
  const missing = unaccounted().length;
  const jobs = (((d as any).tickets || []) as any[]).filter((x) => x.status !== 'Closed').length;
  const leaves = d.leaves.filter((l) => l.status === 'Pending').length;
  const items: [string, string | number, string?][] = [
    ['Classes marked', `${marked.length} of ${CLASSES.length}`], ['Present / absent', `${present} / ${absent}`, absent > 0 ? 'warn' : undefined],
    ['Students on a pass', out.length], ['Passes overdue', overdue, overdue ? 'bad' : undefined], ['Passes to approve', waiting, waiting ? 'warn' : undefined],
    ['In the health room', sick], ['Not accounted for', missing, missing ? 'bad' : undefined], ['Open maintenance jobs', jobs], ['Leave to decide', leaves, leaves ? 'warn' : undefined],
  ];
  const print = () => {
    const w = window.open('', '_blank', 'width=800,height=900');
    if (!w) return showToast('Allow pop-ups to print the digest.');
    const esc = (x: any) => String(x).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c] as string));
    w.document.write(`<title>Daily digest</title><body style="font-family:sans-serif;padding:28px"><h1 style="margin:0">${esc(d.school.name)}</h1><p style="color:#666">Daily digest · ${esc(fmtDay(T))} · ${activeStudents.length} students in residence</p><table style="border-collapse:collapse;width:100%">${items.map(([a, b]) => `<tr><td style="padding:8px;border-bottom:1px solid #ddd">${esc(a)}</td><td style="padding:8px;border-bottom:1px solid #ddd;text-align:right"><b>${esc(b)}</b></td></tr>`).join('')}</table><p style="color:#888;font-size:12px;margin-top:24px">Developed by Sidya.works</p></body>`);
    w.document.close(); w.focus(); w.print();
  };
  return (
    <section className="panel" id="home-digest" aria-label="Daily digest">
      <div className="panel-h"><h2>Today in one view</h2><button id="digest-print" className="btn" onClick={print}>Print one page</button></div>
      <Stats>{items.map(([a, b, t]) => <Stat key={a} label={a} value={b} tone={t} />)}</Stats>
    </section>
  );
}
