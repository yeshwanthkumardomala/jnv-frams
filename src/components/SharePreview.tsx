'use client';
import { useEffect, useState } from 'react';
import { useStore } from '@/lib/store';
import * as cl from '@/lib/cloud';
import { PREVIEW_ROLES, DURATIONS, newCode, linkFor, fmtLeft } from '@/lib/preview';

/** Super admin: share a time-limited preview of the app (sample data only), and answer preview requests. */
export default function SharePreview() {
  const { cloud, showToast } = useStore();
  const live = cloud.on && !cloud.guest && cloud.profile?.role === 'admin';
  const [label, setLabel] = useState(''); const [role, setRole] = useState('overall'); const [hours, setHours] = useState(24);
  const [passes, setPasses] = useState<any[]>([]); const [reqs, setReqs] = useState<any[]>([]); const [made, setMade] = useState('');
  const [busy, setBusy] = useState(false); const [dur, setDur] = useState<Record<string, number>>({});
  const load = async () => {
    if (!live) return; const c = cl.client();
    const [p, r] = await Promise.all([c.from('preview_passes').select('*').order('created_at', { ascending: false }).limit(20), c.from('preview_requests').select('*').order('created_at', { ascending: false }).limit(20)]);
    setPasses(p.data || []); setReqs(r.data || []);
  };
  useEffect(() => { load(); }, [live]);
  const make = async (lbl: string, rl: string, h: number, requestId?: string) => {
    const code = newCode();
    const { error } = await cl.client().from('preview_passes').insert({ code, label: lbl || 'Guest', role: rl, expires_at: new Date(Date.now() + h * 3600e3).toISOString(), request_id: requestId || null });
    if (error) { showToast('Could not make the link: ' + error.message); return ''; }
    return code;
  };
  const create = async () => { setBusy(true); const code = await make(label.trim(), role, hours); setBusy(false); if (code) { setMade(linkFor(code)); setLabel(''); load(); } };
  const copy = async (t: string) => { try { await navigator.clipboard.writeText(t); showToast('Link copied'); } catch { showToast('Select the link and copy it'); } };
  const revoke = async (code: string) => { await cl.client().from('preview_passes').update({ revoked: true }).eq('code', code); load(); };
  const approve = async (r: any) => {
    const h = dur[r.id] || 24; const code = await make(r.name, r.role, h, r.id); if (!code) return;
    await cl.client().from('preview_requests').update({ status: 'Approved', decided_at: new Date().toISOString(), pass_code: code }).eq('id', r.id);
    setMade(linkFor(code)); load();
  };
  const decline = async (r: any) => { await cl.client().from('preview_requests').update({ status: 'Declined', decided_at: new Date().toISOString() }).eq('id', r.id); load(); };
  const roleName = (k: string) => (PREVIEW_ROLES.find((x) => x[0] === k)?.[1] || k).replace(/ \(.*/, '');
  const active = passes.filter((p) => !p.revoked && new Date(p.expires_at).getTime() > Date.now());
  const newReqs = reqs.filter((r) => r.status === 'New');
  return (
    <div className="panel" id="share-preview">
      <div className="panel-h"><h2>Share a preview</h2>{newReqs.length > 0 && <span className="chip" style={{ background: 'var(--accent-soft)' }}>{newReqs.length} request{newReqs.length > 1 ? 's' : ''} waiting</span>}</div>
      {!live ? <p className="muted">Sign in to the cloud as Super admin to share a time-limited preview. A preview shows sample data only; nobody gets a real account.</p> : (
        <>
          <div className="toolrow" style={{ flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <label className="field" style={{ minWidth: 150 }}><span>Who is it for</span><input id="pv-label" className="input" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Name or school" /></label>
            <label className="field"><span>View</span><select id="pv-role" className="input" value={role} onChange={(e) => setRole(e.target.value)}>{PREVIEW_ROLES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
            <label className="field"><span>Lasts</span><select id="pv-hours" className="input" value={hours} onChange={(e) => setHours(+e.target.value)}>{DURATIONS.map(([h, l]) => <option key={h} value={h}>{l}</option>)}</select></label>
            <button id="pv-make" className="btn btn-pri" disabled={busy} onClick={create}>Make link</button>
          </div>
          {made && (
            <div id="pv-made" className="toolrow" style={{ marginTop: 10, flexWrap: 'wrap' }}>
              <input className="input" readOnly value={made} style={{ flex: 1, minWidth: 220 }} aria-label="Preview link" onFocus={(e) => e.currentTarget.select()} />
              <button className="btn" onClick={() => copy(made)}>Copy link</button>
              {typeof navigator !== 'undefined' && (navigator as any).share && <button className="btn" onClick={() => (navigator as any).share({ title: 'Nivas preview', url: made }).catch(() => {})}>Share…</button>}
            </div>
          )}
          {newReqs.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <h3 style={{ fontSize: 14 }}>Requests</h3>
              {newReqs.map((r) => (
                <div key={r.id} className="toolrow" style={{ flexWrap: 'wrap', padding: '6px 0', borderTop: '1px solid var(--line)' }}>
                  <div style={{ flex: 1, minWidth: 200 }}><b>{r.name}</b> · {roleName(r.role)}<div className="muted" style={{ fontSize: 12.5 }}>{r.contact}{r.reason ? ` · ${r.reason}` : ''}</div></div>
                  <select className="input" style={{ height: 34 }} value={dur[r.id] || 24} onChange={(e) => setDur({ ...dur, [r.id]: +e.target.value })} aria-label="How long">{DURATIONS.map(([h, l]) => <option key={h} value={h}>{l}</option>)}</select>
                  <button className="btn btn-pri" onClick={() => approve(r)}>Approve</button><button className="btn" onClick={() => decline(r)}>Decline</button>
                </div>
              ))}
            </div>
          )}
          <div style={{ marginTop: 12 }}>
            <h3 style={{ fontSize: 14 }}>Active links</h3>
            {active.length === 0 ? <p className="muted" style={{ fontSize: 13 }}>None right now.</p> : active.map((p) => (
              <div key={p.code} className="toolrow" style={{ flexWrap: 'wrap', padding: '6px 0', borderTop: '1px solid var(--line)' }}>
                <div style={{ flex: 1, minWidth: 200 }}><b>{p.label}</b> · {roleName(p.role)}<div className="muted" style={{ fontSize: 12.5 }}>{fmtLeft(new Date(p.expires_at).getTime() - Date.now())} left · opened {p.opens} time{p.opens === 1 ? '' : 's'}</div></div>
                <button className="btn" onClick={() => copy(linkFor(p.code))}>Copy link</button><button className="btn" onClick={() => revoke(p.code)}>Stop now</button>
              </div>
            ))}
          </div>
          <p className="muted" style={{ fontSize: 12.5, marginTop: 8 }}>A preview shows sample data only, with a countdown. It ends by itself, or when you stop it.</p>
        </>
      )}
    </div>
  );
}
