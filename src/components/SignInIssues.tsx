'use client';
import { useEffect, useState } from 'react';
import { useStore } from '@/lib/store';
import * as cl from '@/lib/cloud';

type Row = { login: string; name: string; fails_24h: number; locked_until: string | null };

/** Cloud logins with wrong-password attempts in the last day. After 5 wrong passwords a login is locked for 15 minutes; an administrator can unlock it early. */
export default function SignInIssues() {
  const { cloud, showToast } = useStore();
  const live = cloud.on && !cloud.guest;
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState('');
  const load = () => { if (!live) return; (cl.client().rpc('recent_failures') as any).then((r: any) => { if (r.error) setErr('Could not load.'); else { setErr(''); setRows(r.data || []); } }).catch(() => setErr('Could not load.')); };
  useEffect(load, [live]);
  if (!live) return null;
  const unlock = async (login: string) => { const r: any = await cl.client().rpc('unlock_login', { p_login: login }); if (r.error) showToast('Could not unlock.'); else { showToast(`${login} unlocked`); load(); } };
  const now = Date.now();
  return (
    <div className="panel" id="signin-issues">
      <div className="panel-h"><h2>Sign-in problems</h2><button className="link" onClick={load}>Refresh</button></div>
      <p className="muted" style={{ margin: '0 0 8px' }}>A login locks for 15 minutes after 5 wrong passwords. Wrong attempts in the last 24 hours:</p>
      {err ? <p className="muted">{err}</p> : !rows ? <p className="muted">Loading…</p> : rows.length === 0 ? <p className="muted">No wrong-password attempts in the last day.</p> : (
        <ul className="ah-list">
          {rows.map((r) => { const locked = r.locked_until && new Date(r.locked_until).getTime() > now; return (
            <li key={r.login} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center' }}>
              <span>{r.name} <small className="muted">· {r.login} · {r.fails_24h} wrong</small></span>
              {locked ? <button className="btn" id={`unlock-${r.login}`} onClick={() => unlock(r.login)}>Unlock</button> : <span className="muted" style={{ fontSize: 13 }}>Not locked</span>}
            </li>); })}
        </ul>
      )}
    </div>
  );
}
