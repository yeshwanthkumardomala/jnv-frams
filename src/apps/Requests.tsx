'use client';
import { useEffect, useState } from 'react';
import { useStore } from '@/lib/store';
import { Page, Panel } from '@/components/kit';
import { Chip } from '@/components/ui';
import { listRequests, updateRequest } from '@/lib/cloud';

// Parent messages routed to you by the school's rules. Only you, the principal and the Super admin can read each one.
export default function Requests() {
  const { cloud, me } = useStore();
  const [rows, setRows] = useState<any[]>([]);
  const [reply, setReply] = useState<Record<string, string>>({});
  const load = () => listRequests().then(setRows).catch(() => {});
  useEffect(() => { if (cloud.on) load(); }, [cloud.on]);
  if (!cloud.on) return <Page title="Requests" sub="Parent messages sent to you."><p className="muted">Sign in to the cloud to see requests. This device is in sample mode.</p></Page>;
  const answer = async (r: any, done: boolean) => {
    const text = (reply[r.id] || '').trim();
    const thread = text ? [...(r.thread || []), { at: new Date().toISOString(), by: me?.name, text }] : r.thread;
    await updateRequest(r.id, { thread, status: done ? 'Done' : 'Seen' });
    setReply({ ...reply, [r.id]: '' }); load();
  };
  return (
    <Page title="Requests" sub="Parent messages routed to you. If nobody answers in time they go up to the principal.">
      {rows.length === 0 && <Panel><p className="muted">Nothing waiting.</p></Panel>}
      {rows.map((r) => (
        <Panel key={r.id} title={`${r.payload?.cat || r.kind} · ${r.sid || ''}`} right={<span style={{ display: 'flex', gap: 6 }}>{r.escalated && <Chip tone="bad">Escalated</Chip>}<Chip tone={r.status === 'Done' ? 'ok' : 'warn'}>{r.status}</Chip></span>}>
          <p>{r.payload?.text}</p>
          <p className="muted" style={{ fontSize: 12.5 }}>{String(r.created_at).slice(0, 16).replace('T', ' ')}</p>
          {(r.thread || []).map((t: any, i: number) => <p key={i} style={{ marginTop: 6 }}><b>{t.by}:</b> {t.text}</p>)}
          {r.status !== 'Done' && <div className="toolrow" style={{ marginTop: 8 }}><input className="input" placeholder="Write a reply" value={reply[r.id] || ''} onChange={(e) => setReply({ ...reply, [r.id]: e.target.value })} /><button className="btn" onClick={() => answer(r, false)}>Reply</button><button className="btn btn-pri" onClick={() => answer(r, true)}>Mark done</button></div>}
        </Panel>
      ))}
    </Page>
  );
}
