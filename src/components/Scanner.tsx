'use client';
import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import { cardToken, studentLogin } from '@/lib/data';
import { cardPayload } from '@/lib/io';

const tokenCache = new Map<string, string>();
async function payloadFor(id: string) {
  if (!tokenCache.has(id)) tokenCache.set(id, cardPayload(await cardToken(id)));
  return tokenCache.get(id)!;
}
const idsOf = (p: any) => [p.id, p.login, p.cls && p.roll != null ? studentLogin(p) : ''].filter(Boolean).map((x: string) => x.toLowerCase());

/** Builds a lookup once per scanner session so a scan is an instant map read, not 400 hashes. */
async function buildIndex(people: any[]) {
  const m = new Map<string, any>();
  await Promise.all(people.map(async (p) => { idsOf(p).forEach((k) => m.set(k, p)); m.set(await payloadFor(p.id), p); }));
  return m;
}
// Matches a scanned card (or a typed ID) to a person in the list.
export async function resolveScan(text: string, people: any[]) {
  const t = text.trim();
  const direct = people.find((p) => idsOf(p).includes(t.toLowerCase()));
  if (direct) return direct;
  if (!t.startsWith('NIVAS:')) return null;
  for (const p of people) if ((await payloadFor(p.id)) === t) return p;
  return null;
}

const beep = () => { try { const c = new (window.AudioContext || (window as any).webkitAudioContext)(); const o = c.createOscillator(); const g = c.createGain(); o.frequency.value = 880; g.gain.value = 0.08; o.connect(g); g.connect(c.destination); o.start(); setTimeout(() => { o.stop(); c.close(); }, 110); } catch {} };

/**
 * Card scanner. Reads the QR on a card with the phone or computer camera, continuously, until closed.
 * Uses the browser's built-in barcode reader when it has one (fast), otherwise a small JavaScript decoder, so it works on every phone.
 */
export default function Scanner({ title, people, onFound, onClose }: { title: string; people: any[]; onFound: (p: any) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [msg, setMsg] = useState('Starting the camera…');
  const [manual, setManual] = useState('');
  const [done, setDone] = useState<string[]>([]);
  const [torch, setTorch] = useState(false);
  const [canTorch, setCanTorch] = useState(false);
  const [facing, setFacing] = useState<'environment' | 'user'>('environment');
  const stream = useRef<MediaStream | null>(null);
  const index = useRef<Map<string, any> | null>(null);
  const recent = useRef<Record<string, number>>({});
  const peopleRef = useRef(people); peopleRef.current = people;
  const foundRef = useRef(onFound); foundRef.current = onFound;

  useEffect(() => { buildIndex(people).then((m) => { index.current = m; }); }, []);

  useEffect(() => {
    let alive = true; let raf = 0; let last = 0;
    const BD = (window as any).BarcodeDetector;
    const det = BD ? new BD({ formats: ['qr_code'] }) : null;
    const cv = document.createElement('canvas'); const cx = cv.getContext('2d', { willReadFrequently: true })!;
    let jsqr: any = null;
    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) { setMsg('This browser has no camera access. Type the ID below.'); return; }
      try {
        stream.current?.getTracks().forEach((t) => t.stop());
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 960 }, height: { ideal: 540 }, frameRate: { ideal: 30 } } as any, audio: false });
        if (!alive) { s.getTracks().forEach((t) => t.stop()); return; }
        stream.current = s;
        const tr: any = s.getVideoTracks()[0];
        try { await tr.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }); } catch {}
        setCanTorch(!!tr.getCapabilities?.()?.torch);
        if (video.current) { video.current.srcObject = s; await video.current.play(); }
        if (!det) jsqr = (await import('jsqr')).default;
        setMsg('Hold the card in the frame. It reads by itself.');
        const loop = async (t: number) => {
          if (!alive) return;
          raf = requestAnimationFrame(loop);
          const v = video.current;
          if (!v || v.readyState < 2 || t - last < 70) return; // about 14 reads a second
          last = t;
          let text = '';
          try {
            if (det) { const c = await det.detect(v); text = c[0]?.rawValue || ''; }
            else {
              const w = Math.min(480, v.videoWidth), h = Math.round((v.videoHeight / v.videoWidth) * w);
              if (!w || !h) return;
              cv.width = w; cv.height = h; cx.drawImage(v, 0, 0, w, h);
              text = jsqr(cx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' })?.data || '';
            }
          } catch {}
          if (text) handle(text);
        };
        raf = requestAnimationFrame(loop);
      } catch { setMsg('Camera permission was not given. Allow it in the browser settings, or type the ID below.'); }
    })();
    return () => { alive = false; cancelAnimationFrame(raf); stream.current?.getTracks().forEach((t) => t.stop()); };
  }, [facing]);

  const flashTorch = async () => { try { const tr: any = stream.current?.getVideoTracks()[0]; await tr.applyConstraints({ advanced: [{ torch: !torch }] }); setTorch(!torch); } catch {} };

  async function handle(text: string) {
    const t = text.trim();
    const now = Date.now();
    if (recent.current[t] && now - recent.current[t] < 1800) return; // same card still in view
    recent.current[t] = now;
    const p = index.current?.get(t.toLowerCase()) || index.current?.get(t) || (await resolveScan(t, peopleRef.current));
    if (!p) return setMsg('Card not recognised. Try again or type the ID.');
    if (recent.current['id:' + p.id] && now - recent.current['id:' + p.id] < 2500) return;
    recent.current['id:' + p.id] = now;
    setMsg(`Marked: ${p.name}`);
    setDone((x) => [p.name, ...x].slice(0, 6));
    foundRef.current(p);
    beep(); try { navigator.vibrate?.(60); } catch {}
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
        <div className="toolrow" style={{ padding: '0 16px 8px', flexWrap: 'wrap' }}>
          <button className="btn" onClick={() => setFacing(facing === 'environment' ? 'user' : 'environment')}>Flip camera</button>
          {canTorch && <button className="btn" onClick={flashTorch}>{torch ? 'Light off' : 'Light on'}</button>}
          {done.length > 0 && <span className="muted" style={{ fontSize: 13 }}>{done.length} just now: {done.join(', ')}</span>}
        </div>
        <form className="toolrow" style={{ padding: '0 16px 16px' }} onSubmit={(e) => { e.preventDefault(); recent.current = {}; handle(manual); setManual(''); }}>
          <input className="input" style={{ flex: 1 }} value={manual} onChange={(e) => setManual(e.target.value)} placeholder="Or type ID, for example RR-6A01" aria-label="ID" />
          <button className="btn btn-pri">Mark</button>
        </form>
      </div>
    </div>
  );
}
