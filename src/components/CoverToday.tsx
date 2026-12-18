'use client';
import { useStore } from '@/lib/store';
import { useNav } from '@/components/Shell';
import { CLASSES, today } from '@/lib/data';
import { PERIODS } from '@/lib/extras';

/** Teachers see the periods they are covering today; the office and principal see how many periods still need a cover teacher. */
export default function CoverToday() {
  const { d, me, role, emp } = useStore();
  const { go } = useNav();
  const T = today();
  const cover: any[] = ((d as any).cover || []).filter((c: any) => c.date === T);
  const mine = cover.filter((c) => c.sub === me?.id);
  const manager = ['principal', 'vp', 'office', 'admin', 'schooladmin'].includes(role);
  let open = 0;
  if (manager) {
    const di = (new Date(T + 'T00:00').getDay() + 6) % 7;
    const absent = new Set((d.leaves || []).filter((l: any) => l.status === 'Approved' && l.from <= T && l.to >= T).map((l: any) => l.eid));
    const st: Record<string, string> = (d as any).subjTeacher || {};
    if (di < 6 && absent.size) CLASSES.forEach((c) => PERIODS.forEach((_, pi) => { const sub = d.timetable[c]?.[di]?.[pi]; const t = st[sub]; if (t && absent.has(t) && !cover.some((x) => x.key === `${T}|${c}|${pi}`)) open++; }));
  }
  if (!mine.length && !open) return null;
  return (
    <section className="panel" id="cover-today" aria-label="Cover today">
      <div className="panel-h"><h2>Cover today</h2>{manager && <button className="link" onClick={() => go('staffhr')}>Assign cover</button>}</div>
      {mine.length > 0 && <ul className="ah-list">{mine.map((c) => <li key={c.key}><span><b>Grade {c.cls}</b> · P{c.pi + 1} {PERIODS[c.pi]}<small className="muted"> · {c.subject}, for {emp(c.absent)?.name}</small></span></li>)}</ul>}
      {manager && open > 0 && <p style={{ margin: 0 }}><b>{open}</b> period{open > 1 ? 's' : ''} still need a cover teacher today.</p>}
    </section>
  );
}
