'use client';
import { ReactNode, useRef, useState } from 'react';
import Icon from './Icon';
import { Seg } from './ui';

// Small building blocks shared by the newer modules.
export function Page({ title, sub, tabs, tab, onTab, right, children }: { title: string; sub?: string; tabs?: { v: string; label: string }[]; tab?: string; onTab?: (v: string) => void; right?: ReactNode; children: ReactNode }) {
  return (
    <div className="dash">
      <div className="dash-h">
        <div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>
        {right}
      </div>
      {tabs && <div style={{ margin: '0 0 14px', overflowX: 'auto' }}><Seg value={tab || tabs[0].v} options={tabs} onChange={(v) => onTab?.(v)} /></div>}
      <div style={{ display: 'grid', gap: 14 }}>{children}</div>
    </div>
  );
}
export function Panel({ title, right, children }: { title?: string; right?: ReactNode; children: ReactNode }) {
  return (
    <section className="panel">
      {(title || right) && <div className="panel-h"><h2>{title}</h2>{right}</div>}
      {children}
    </section>
  );
}
export function Tbl({ head, rows, empty = 'Nothing here yet.' }: { head: string[]; rows: ReactNode[][]; empty?: string }) {
  if (!rows.length) return <p className="muted">{empty}</p>;
  return (
    <div className="tbl" style={{ maxHeight: 460, overflow: 'auto' }}>
      <table>
        <thead><tr>{head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
export function Stat({ label, value, tone }: { label: string; value: ReactNode; tone?: string }) {
  return (
    <div className="panel" style={{ padding: '12px 14px', minWidth: 140, borderColor: tone === 'bad' ? 'var(--bad)' : tone === 'warn' ? 'var(--accent)' : undefined }}>
      <div className="muted" style={{ fontSize: 13 }}>{label}</div>
      <div style={{ font: '600 26px/1.15 var(--display)' }}>{value}</div>
    </div>
  );
}
export const Stats = ({ children }: { children: ReactNode }) => <div className="toolrow" style={{ alignItems: 'stretch' }}>{children}</div>;

// A short voice recording (up to 30 seconds), kept as a small data URL. Real storage comes with the backend.
export function VoiceNote({ value, onChange, disabled }: { value?: string | null; onChange: (v: string | null) => void; disabled?: boolean }) {
  const [rec, setRec] = useState(false);
  const [err, setErr] = useState('');
  const mr = useRef<any>(null);
  const start = async () => {
    setErr('');
    try {
      const st = await navigator.mediaDevices.getUserMedia({ audio: true });
      const m = new (window as any).MediaRecorder(st);
      const chunks: Blob[] = [];
      m.ondataavailable = (e: any) => chunks.push(e.data);
      m.onstop = () => {
        st.getTracks().forEach((t) => t.stop());
        const fr = new FileReader();
        fr.onload = () => onChange(String(fr.result));
        fr.readAsDataURL(new Blob(chunks, { type: m.mimeType || 'audio/webm' }));
        setRec(false);
      };
      m.start();
      mr.current = m;
      setRec(true);
      setTimeout(() => { try { if (m.state === 'recording') m.stop(); } catch {} }, 30000);
    } catch { setErr('The microphone is not available or was blocked.'); }
  };
  return (
    <div className="toolrow" style={{ alignItems: 'center' }}>
      {!disabled && (rec ? <button type="button" className="btn btn-danger" onClick={() => mr.current?.stop()}>Stop recording</button> : <button type="button" className="btn" onClick={start}>{value ? 'Record again' : 'Record a voice note'}</button>)}
      {rec && <span className="muted" style={{ fontSize: 13 }}>Recording… up to 30 seconds</span>}
      {value && <audio controls src={value} style={{ height: 36, maxWidth: '100%' }} />}
      {value && !disabled && <button type="button" className="link" onClick={() => onChange(null)}>Remove</button>}
      {err && <span style={{ color: 'var(--bad)', fontSize: 13 }}>{err}</span>}
    </div>
  );
}
export { Icon };
