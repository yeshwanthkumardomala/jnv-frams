'use client';
import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import { cardToken } from '@/lib/data';
import { cardPayload } from '@/lib/io';

const tokenCache = new Map<string, string>();
async function payloadFor(id: string) {
  if (!tokenCache.has(id)) tokenCache.set(id, cardPayload(await cardToken(id)));
  return tokenCache.get(id)!;
}

// Matches a scanned card (or a typed ID) to a person in the list.
export async function resolveScan(text: string, people: any[]) {
  const t = text.trim();
  const direct = people.find((p) => p.id.toLowerCase() === t.toLowerCase() || p.login?.toLowerCase() === t.toLowerCase());
  if (direct) return direct;
  if (!t.startsWith('NIVAS:')) return null;
  for (const p of people) if ((await payloadFor(p.id)) === t) return p;
  return null;
}

/**
 * Card scanner. Uses the phone camera and the browser's built-in barcode reader where available
 * (Chrome on Android, Edge); otherwise the ID can be typed.
 */
export default function Scanner({ title, people, onFound, onClose }: { title: string; people: any[]; onFound: (p: any) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [msg, setMsg] = useState('Point the camera at the QR code on the card.');
  const [manual, setManual] = useState('');
  const lastRef = useRef<string>('');
  const busy = useRef(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let timer: any;
    const BD = (window as any).BarcodeDetector;
    (async () => {
      if (!BD || !navigator.mediaDevices?.getUserMedia) {
        setMsg('Camera scanning is not available in this browser. Type the student or staff ID below.');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (video.current) {
          video.current.srcObject = stream;
          await video.current.play();
        }
        const det = new BD({ formats: ['qr_code'] });
        timer = setInterval(async () => {
          if (busy.current || !video.current) return;
          busy.current = true;
          try {
            const codes = await det.detect(video.current);
            if (codes[0]) await handle(codes[0].rawValue);
          } catch {}
          busy.current = false;
        }, 400);
      } catch {
        setMsg('Camera permission was not given. Type the ID below instead.');
      }
    })();
    return () => {
      clearInterval(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  async function handle(text: string) {
    const p = await resolveScan(text, people);
    if (!p) return setMsg('Card not recognised. Try again or type the ID.');
    if (lastRef.current === p.id) return;
    lastRef.current = p.id;
    setTimeout(() => { if (lastRef.current === p.id) lastRef.current = ''; }, 2500);
    setMsg(`Marked: ${p.name}`);
    onFound(p);
    try { navigator.vibrate?.(60); } catch {}
  }

  return (
    <div className="scrim" onClick={onClose} style={{ placeItems: 'center' }}>
      <div className="scanner" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        <div className="sheet-h">
          <b>{title}</b>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><Icon n="x" /></button>
        </div>
        <div className="scan-view">
          <video ref={video} playsInline muted />
          <i className="scan-frame" />
        </div>
        <p className="scan-msg" role="status">{msg}</p>
        <form className="toolrow" style={{ padding: '0 16px 16px' }} onSubmit={(e) => { e.preventDefault(); handle(manual); setManual(''); }}>
          <input className="input" style={{ flex: 1 }} value={manual} onChange={(e) => setManual(e.target.value)} placeholder="Or type ID, for example ST0001" aria-label="ID" />
          <button className="btn btn-pri">Mark</button>
        </form>
      </div>
    </div>
  );
}
