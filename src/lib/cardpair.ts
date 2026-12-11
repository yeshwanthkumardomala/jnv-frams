import { useEffect, useRef } from 'react';

/**
 * Two-factor card check. The RFID reader (keyboard style) and the camera QR must both read the same student within 5 seconds.
 * Calls onMatch when they agree, onMismatch when they name different people, onHint after the first half arrives.
 */
export function useCardPair(o: { active: boolean; rfid: Record<string, string>; people: any[]; onMatch: (s: any) => void; onMismatch: (a: string, b: string) => void; onHint: (m: string) => void }) {
  const pend = useRef<{ rfid?: { sid: string; at: number }; qr?: { sid: string; at: number } }>({});
  const buf = useRef('');
  const ref = useRef(o); ref.current = o;
  const got = (kind: 'rfid' | 'qr', sid: string) => {
    const P = pend.current; const now = Date.now(); (P as any)[kind] = { sid, at: now };
    const other = kind === 'rfid' ? P.qr : P.rfid;
    if (!other || now - other.at > 5000) return ref.current.onHint(kind === 'rfid' ? 'Card tapped. Now show the QR to the camera.' : 'QR read. Now tap the card on the reader.');
    pend.current = {};
    const s = ref.current.people.find((k) => k.id === sid);
    if (other.sid === sid && s) ref.current.onMatch(s); else ref.current.onMismatch(kind === 'rfid' ? sid : other.sid, kind === 'qr' ? sid : other.sid);
  };
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (!ref.current.active) return;
      const t = e.target as HTMLElement; if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
      if (e.key === 'Enter') { const uid = buf.current.trim().toUpperCase(); buf.current = ''; if (!uid) return; const sid = ref.current.rfid[uid]; if (!sid) return ref.current.onHint('Unknown card'); got('rfid', sid); }
      else if (e.key.length === 1) buf.current += e.key;
    };
    window.addEventListener('keydown', on); return () => window.removeEventListener('keydown', on);
  }, []);
  return { gotQr: (sid: string) => got('qr', sid) };
}
