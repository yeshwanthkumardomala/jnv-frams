'use client';
import { useStore } from '@/lib/store';
import { useNav } from '@/components/Shell';
import { CLASSES, today } from '@/lib/data';

/** Principal and VP: classes where today's attendance has not been submitted yet. */
export default function CompletionToday() {
  const { d, role, emp } = useStore();
  const { go } = useNav();
  const T = today();
  if (!['principal', 'vp'].includes(role) || new Date(T + 'T00:00').getDay() === 0) return null;
  const miss = CLASSES.filter((c) => !d.att[`${c}|${T}`]?.submitted);
  if (!miss.length) return null;
  const who = (c: string) => emp(d.staff.find((e: any) => e.classOf === c)?.id)?.name;
  return (
    <section className="panel" id="completion-today" aria-label="Attendance not yet taken">
      <div className="panel-h"><h2>Attendance not yet taken</h2><button className="link" onClick={() => go('completion')}>Full report</button></div>
      <p style={{ margin: 0 }}><b>{miss.length}</b> of {CLASSES.length} classes: {miss.slice(0, 8).map((c) => `${c}${who(c) ? ` (${who(c)})` : ''}`).join(', ')}{miss.length > 8 ? '…' : ''}</p>
    </section>
  );
}
