'use client';
import { useEffect, useState } from 'react';
import { client } from '@/lib/cloud';
import { PREVIEW_ROLES, linkFor } from '@/lib/preview';

/** A visitor asks the Super admin for a time-limited look at the app. */
export default function RequestPreview({ onClose }: { onClose: () => void }) {
  const [f, setF] = useState({ name: '', contact: '', reason: '', role: 'overall' });
  const [id, setId] = useState(() => { try { return localStorage.getItem('nivas-preview-req') || ''; } catch { return ''; } });
  const [st, setSt] = useState<any>(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const poll = async (rid: string) => { try { const { data } = await client().rpc('preview_request_status', { p_id: rid }); setSt(data); } catch {} };
  useEffect(() => { if (!id) return; poll(id); const i = setInterval(() => poll(id), 8000); return () => clearInterval(i); }, [id]);
  const send = async () => {
    setErr(''); if (f.name.trim().length < 2) return setErr('Please enter your name.'); setBusy(true);
    const { data, error } = await client().rpc('preview_request', { p_name: f.name, p_contact: f.contact, p_reason: f.reason, p_role: f.role });
    setBusy(false);
    if (error) return setErr(/Too many/.test(error.message) ? 'Too many requests right now. Please try again later.' : 'Please check your name and details.');
    try { localStorage.setItem('nivas-preview-req', data); } catch {}
    setId(data);
  };
  const again = () => { try { localStorage.removeItem('nivas-preview-req'); } catch {} setId(''); setSt(null); };
  return (
    <div className="demo-pop" role="dialog" aria-label="Request a preview" style={{ maxWidth: 380 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><b style={{ flex: 1 }}>Request a preview</b><button type="button" className="icon-btn" onClick={onClose} aria-label="Close">×</button></div>
      {!id ? (
        <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
          <p className="muted" style={{ fontSize: 12.5 }}>Ask the school's Super admin for a short look at the app with sample data. You will not get an account or see real records.</p>
          <input id="rp-name" className="input" placeholder="Your name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={80} />
          <input id="rp-contact" className="input" placeholder="Phone or email, so we can reach you" value={f.contact} onChange={(e) => setF({ ...f, contact: e.target.value })} maxLength={120} />
          <select className="input" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })} aria-label="What would you like to see">{PREVIEW_ROLES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          <textarea className="input" placeholder="Why would you like to look?" rows={2} value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} maxLength={400} />
          {err && <p style={{ color: 'var(--bad)', fontSize: 13 }}>{err}</p>}
          <button id="rp-send" type="button" className="btn btn-pri" disabled={busy} onClick={send}>Send request</button>
        </div>
      ) : (
        <div id="rp-status" style={{ marginTop: 8 }}>
          {(!st || st.status === 'New') && <p>Request sent. Keep this page open; it updates when the Super admin replies.</p>}
          {st?.status === 'Approved' && <><p><b>Approved.</b> Your preview is ready.</p><a id="rp-open" className="btn btn-pri" href={linkFor(st.code)}>Open the preview</a></>}
          {st?.status === 'Declined' && <><p>Sorry, this request was not approved.</p><button className="btn" onClick={again}>Make a new request</button></>}
          {(st?.status === 'Ended' || st?.status === 'Unknown') && <><p>This request has ended.</p><button className="btn" onClick={again}>Make a new request</button></>}
        </div>
      )}
    </div>
  );
}
