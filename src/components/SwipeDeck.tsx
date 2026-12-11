'use client';
import { useEffect, useRef, useState } from 'react';
import { Avatar } from '@/components/ui';
import { HOUSE_COLOR } from '@/lib/data';

type Kid = { id: string; name: string; roll: number; house: string; cls: string };
type Mark = 'P' | 'A' | 'L';
const LABEL: Record<Mark, string> = { P: 'Present', A: 'Absent', L: 'Late' };

/** Card-by-card attendance: drag right for present, left for absent, up for late. Buttons and arrow keys work too. */
export default function SwipeDeck({ kids, marks, onMark, onClose, title, pct }: { kids: Kid[]; marks: Record<string, string>; onMark: (id: string, v: Mark) => void; onClose: () => void; title: string; pct: (id: string) => number }) {
  const [queue] = useState(() => { const un = kids.filter((k) => !marks[k.id]); return un.length ? un : kids; });
  const [i, setI] = useState(0);
  const [hist, setHist] = useState<{ id: string; prev: string }[]>([]);
  const [drag, setDrag] = useState({ x: 0, y: 0, on: false });
  const [fly, setFly] = useState<Mark | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const cur = queue[i];
  const done = i >= queue.length;

  const decide = (v: Mark) => {
    if (!cur || fly) return;
    setFly(v);
    setTimeout(() => {
      setHist((h) => [...h, { id: cur.id, prev: marks[cur.id] || '' }]);
      onMark(cur.id, v);
      setFly(null); setDrag({ x: 0, y: 0, on: false }); setI((n) => n + 1);
    }, 220);
  };
  const undo = () => {
    const last = hist[hist.length - 1]; if (!last) return;
    setHist((h) => h.slice(0, -1)); setI((n) => Math.max(0, n - 1));
    onMark(last.id, (last.prev || 'P') as Mark);
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') decide('P'); else if (e.key === 'ArrowLeft') decide('A'); else if (e.key === 'ArrowUp') decide('L'); else if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  });

  const dir: Mark | null = fly || (drag.on ? (drag.y < -70 && Math.abs(drag.x) < 90 ? 'L' : drag.x > 60 ? 'P' : drag.x < -60 ? 'A' : null) : null);
  const tx = fly === 'P' ? 520 : fly === 'A' ? -520 : drag.x; const ty = fly === 'L' ? -520 : drag.y;
  const style = { transform: `translate(${tx}px, ${ty}px) rotate(${tx / 18}deg)`, transition: drag.on && !fly ? 'none' : 'transform .22s ease-out' };

  const down = (e: React.PointerEvent) => { if (fly) return; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); start.current = { x: e.clientX, y: e.clientY }; setDrag({ x: 0, y: 0, on: true }); };
  const move = (e: React.PointerEvent) => { if (!start.current) return; setDrag({ x: e.clientX - start.current.x, y: e.clientY - start.current.y, on: true }); };
  const up = () => {
    if (!start.current) return; start.current = null;
    if (drag.y < -110 && Math.abs(drag.x) < 110) return decide('L');
    if (drag.x > 110) return decide('P'); if (drag.x < -110) return decide('A');
    setDrag({ x: 0, y: 0, on: false });
  };

  return (
    <div className="deck-back" role="dialog" aria-modal="true" aria-label="Swipe attendance">
      <div className="deck">
        <div className="deck-top"><b>{title}</b><span>{Math.min(i + 1, queue.length)} of {queue.length}</span><button className="btn" onClick={onClose}>Close</button></div>
        <div className="deck-stage">
          {done ? (
            <div className="deck-done"><h2>All done</h2><p>{queue.length} students marked. Close this and submit the attendance.</p><button className="btn btn-pri" onClick={onClose}>Back to the list</button></div>
          ) : (
            <>
              {queue[i + 1] && <div className="deck-card deck-next" aria-hidden><Avatar name={queue[i + 1].name} color={HOUSE_COLOR[queue[i + 1].house]} size={96} /></div>}
              <div className={`deck-card ${dir ? 'is-' + dir : ''}`} style={style} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
                <Avatar name={cur.name} color={HOUSE_COLOR[cur.house]} size={120} />
                <h2>{cur.name}</h2>
                <p>Roll {cur.roll} · Grade {cur.cls} · {cur.house} house</p>
                <p className="deck-sub">{pct(cur.id)}% over the last 10 days</p>
                {dir && <div className={`deck-stamp s-${dir}`}>{LABEL[dir]}</div>}
              </div>
            </>
          )}
        </div>
        {!done && <div className="deck-hint">Right: present · Left: absent · Up: late</div>}
        <div className="deck-btns">
          <button className="deck-b b-a" onClick={() => decide('A')} disabled={done} aria-label="Absent">✕<small>Absent</small></button>
          <button className="deck-b b-l" onClick={() => decide('L')} disabled={done} aria-label="Late">◷<small>Late</small></button>
          <button className="deck-b b-p" onClick={() => decide('P')} disabled={done} aria-label="Present">✓<small>Present</small></button>
          <button className="deck-b b-u" onClick={undo} disabled={!hist.length} aria-label="Undo">↶<small>Undo</small></button>
        </div>
      </div>
    </div>
  );
}
