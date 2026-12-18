'use client';
import { useEffect, useRef, useState } from 'react';
import { useStore } from '@/lib/store';

/** Signs a cloud login out after 30 minutes without activity, with a one-minute warning. */
export const IDLE_MIN = 30;
export default function IdleGuard() {
  const { cloud, signOut } = useStore();
  const active = cloud.on && !cloud.guest;
  const last = useRef(Date.now());
  const [left, setLeft] = useState<number | null>(null);
  const warn = useRef(false);
  useEffect(() => {
    if (!active) { setLeft(null); return; }
    last.current = Date.now(); warn.current = false;
    const bump = () => { if (!warn.current) last.current = Date.now(); };
    const ev = ['pointerdown', 'keydown', 'touchstart', 'scroll', 'wheel'];
    ev.forEach((e) => window.addEventListener(e, bump, { passive: true }));
    const t = setInterval(() => {
      const idle = (Date.now() - last.current) / 1000;
      const remain = IDLE_MIN * 60 - idle;
      if (remain <= 0) { warn.current = false; setLeft(null); signOut(); }
      else if (remain <= 60) { warn.current = true; setLeft(Math.ceil(remain)); }
      else { warn.current = false; setLeft(null); }
    }, 1000);
    return () => { ev.forEach((e) => window.removeEventListener(e, bump)); clearInterval(t); };
  }, [active]);
  if (!active || left === null) return null;
  return (
    <div className="deck-back" role="alertdialog" aria-modal="true" aria-label="Still there?">
      <div className="deck" style={{ gap: 12 }}>
        <h2 style={{ margin: 0 }}>Still there?</h2>
        <p style={{ margin: 0 }}>For safety you will be signed out in <b id="idle-left">{left}</b> seconds because there has been no activity. Your work is saved.</p>
        <div className="toolrow"><button className="btn" onClick={() => signOut()}>Sign out now</button><button id="idle-stay" className="btn btn-pri" onClick={() => { last.current = Date.now(); warn.current = false; setLeft(null); }}>Stay signed in</button></div>
      </div>
    </div>
  );
}
