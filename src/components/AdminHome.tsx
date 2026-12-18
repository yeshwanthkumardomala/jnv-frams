'use client';
import DataCheck from './DataCheck';
import SignInIssues from './SignInIssues';
import LookupCode from './LookupCode';
import PermMatrix from './PermMatrix';
import AccessReport from './AccessReport';
import { useEffect, useState } from 'react';
import { useStore } from '@/lib/store';
import { useNav } from '@/components/Shell';
import UsagePanel from './UsagePanel';
import Icon from '@/components/Icon';
import { CLASSES, today, fmtStamp } from '@/lib/data';
import * as cl from '@/lib/cloud';
import { SCHOOLS } from '@/lib/schools';
import { totalsOf, Totals } from '@/lib/stats';

/** Super admin front page: system health, today's school, things that need a decision, quick actions, recent changes, setup checklist. */
export default function AdminHome() {
  const { d, cloud, activeStudents, unaccounted, showToast, school, switchSchool, schoolData, realMe } = useStore();
  const dev = realMe?.role === 'admin';
  const [cloudSch, setCloudSch] = useState<Record<string, { stats: Totals | null; accounts: number }>>({});
  const { go } = useNav();
  const T = today();
  const [cloudInfo, setCloudInfo] = useState<{ backup: string; helps: number; reqs: number; signups: number; profiles: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const live = cloud.on && !cloud.guest;

  const load = () => {
    if (!live) return;
    const c = cl.client(); const week = new Date(Date.now() - 7 * 864e5).toISOString();
    Promise.all([
      c.from('backups').select('at').order('at', { ascending: false }).limit(1),
      c.from('help_reports').select('id', { count: 'exact', head: true }).neq('status', 'Done'),
      c.from('requests').select('id', { count: 'exact', head: true }).neq('status', 'Closed'),
      c.from('guest_signups').select('id', { count: 'exact', head: true }).gte('at', week),
      c.from('profiles').select('id', { count: 'exact', head: true }).eq('status', 'Active'),
    ]).then(([b, h, r, g, p]: any[]) => setCloudInfo({ backup: b.data?.[0]?.at || '', helps: h.count || 0, reqs: r.count || 0, signups: g.count || 0, profiles: p.count || 0 })).catch(() => {});
  };
  useEffect(load, [live]);
  useEffect(() => {
    if (!live || !dev) return;
    const c = cl.client();
    Promise.all([
      c.from('records').select('school_id,data').eq('collection', 'schoolStats'),
      ...SCHOOLS.map((s) => c.from('profiles').select('id', { count: 'exact', head: true }).eq('school_id', s.id).eq('status', 'Active')),
    ]).then(([st, ...cnt]: any[]) => {
      const m: Record<string, any> = {};
      SCHOOLS.forEach((s, i) => { m[s.id] = { stats: (st.data || []).find((x: any) => x.school_id === s.id)?.data || null, accounts: cnt[i]?.count || 0 }; });
      setCloudSch(m);
    }).catch(() => {});
  }, [live, dev, school]);

  const backupNow = async () => {
    setBusy(true);
    const r = await cl.adminCall({ action: 'backup' });
    setBusy(false);
    if (r?.error) return showToast('Backup failed: ' + r.error);
    showToast('Backup saved'); load();
  };

  const [vr, setVr] = useState<any>(null);
  const verifyNow = async () => {
    setBusy(true);
    const r = await cl.adminCall({ action: 'verify' });
    setBusy(false);
    if (r?.error) return showToast('Check failed: ' + r.error);
    setVr(r);
  };

  const locked = [...d.staff].filter((e: any) => ['Locked'].includes(e.status)).length;
  const mustChange = Object.keys((d as any).mustChange || {}).length;
  const att = CLASSES.map((c) => d.att[`${c}|${T}`]);
  const submitted = att.filter((r) => r?.submitted).length;
  const marks = att.flatMap((r) => Object.values(r?.marks || {}));
  const nP = marks.filter((m) => m === 'P').length, nA = marks.filter((m) => m === 'A').length, nL = marks.filter((m) => m === 'L').length;
  const pendingCls = CLASSES.filter((c) => !d.att[`${c}|${T}`]?.submitted);
  const out = d.passes.filter((p) => p.status === 'Out').length;
  const reqPass = d.passes.filter((p) => p.status === 'Requested').length;
  const sick = d.health.filter((h) => !h.out).length;
  const missing = unaccounted().length;
  const emergency = (d as any).emergency?.active || (d as any).emergency?.status === 'Active';
  const mism = (d as any).attReports?.reduce?.((t: number, r: any) => t + (r.mismatches?.length || 0), 0) || 0;
  const blocked = Object.values((d as any).cardsBlocked || {}).length;
  const recent = d.audit.slice(0, 10);
  const ago = (iso: string) => { if (!iso) return 'never'; const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000); return m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };

  const setup = [
    { ok: live, t: 'Cloud is connected' },
    { ok: !!cloudInfo?.backup && Date.now() - new Date(cloudInfo.backup).getTime() < 3 * 864e5, t: 'A backup was saved in the last 3 days' },
    { ok: mustChange === 0, t: 'Everyone has changed the starting password' },
    { ok: !!(d as any).faceSigs && Object.keys((d as any).faceSigs).length > 0, t: 'Faces enrolled (only with school and parent consent)' },
    { ok: ((d as any).classLeaders || []).length > 0, t: 'Class leaders chosen' },
  ];

  const Tile = ({ icon, label, value, sub, tone, act }: any) => (
    <button className="ah-tile" onClick={act} style={tone ? { borderColor: `var(--${tone})` } : undefined}>
      <Icon n={icon} s={18} /><b>{value}</b><span>{label}</span>{sub && <small>{sub}</small>}
    </button>
  );

  return (
    <section className="ah" aria-label="Super admin overview">
      {dev && (
        <div className="panel" id="ah-schools">
          <div className="panel-h"><h2>Schools</h2><span className="muted" style={{ fontSize: 13 }}>Working in {SCHOOLS.find((x) => x.id === school)?.short}</span></div>
          <div className="ah-grid">
            {SCHOOLS.map((s) => {
              const here = s.id === school;
              const t: Totals | null = live ? (here ? totalsOf(d, s.id) : cloudSch[s.id]?.stats || null) : totalsOf(schoolData(s.id), s.id);
              const acc = cloudSch[s.id]?.accounts;
              return (
                <div key={s.id} className="ah-tile" style={{ cursor: 'default', borderColor: here ? 'var(--brand)' : undefined, gap: 4 }}>
                  <span><b style={{ fontSize: 16 }}>{s.short}</b> · {s.code}</span>
                  {t ? <small style={{ fontSize: 13, color: 'var(--ink-2)' }}>{t.students} students · {t.staff} staff · {t.classesMarked} of {t.classes} classes marked{t.present + t.absent ? ` · ${t.attPct}% present` : ''}</small> : <small style={{ fontSize: 13 }}>No numbers reported yet</small>}
                  {live && <small style={{ fontSize: 13, color: acc === 0 ? 'var(--bad)' : 'var(--ink-2)' }}>{acc === undefined ? '…' : acc === 0 ? 'No cloud accounts yet' : `${acc} cloud accounts`}</small>}
                  <div className="toolrow" style={{ marginTop: 6 }}>
                    {here ? <span className="chip">You are here</span> : <button id={`ah-open-${s.id}`} className="btn" onClick={() => switchSchool(s.id)}>Open this school</button>}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="toolrow" style={{ flexWrap: 'wrap', marginTop: 8 }}>
            <button id="ah-make-admin" className="btn btn-pri" onClick={() => go('admin')}><Icon n="plus" s={16} /> Create school logins</button>
            <span className="muted" style={{ fontSize: 12.5 }}>School admin IDs look like {SCHOOLS.find((x) => x.id === school)?.code}-SA01. The commissioner is COM-01. “Cloud accounts → Create all” makes them for the school you are in.</span>
          </div>
        </div>
      )}
      <div className="panel">
        <div className="panel-h"><h2>System health</h2><span className="muted" style={{ fontSize: 13 }}>{live ? 'Cloud on' : 'This device only'}</span></div>
        <div className="ah-grid">
          <Tile icon="shield" label="Cloud sync" value={live ? (cloud.error ? 'Problem' : cloud.pending ? `${cloud.pending} waiting` : 'In sync') : 'Off'} sub={live ? `Last ${cloud.last || 'sync pending'}` : 'Sign in with a cloud account'} tone={cloud.error ? 'bad' : undefined} act={() => go('admin')} />
          <Tile icon="reports" label="Last backup" value={live ? ago(cloudInfo?.backup || '') : 'Device only'} sub="Nightly at 10 PM" act={backupNow} />
          <Tile icon="people" label={live ? 'Cloud accounts' : 'Staff accounts'} value={live ? cloudInfo?.profiles ?? '…' : d.staff.length} sub={`${locked} locked · ${mustChange} on starting password`} act={() => go('admin')} />
          <Tile icon="desk" label="Waiting for you" value={live ? (cloudInfo ? cloudInfo.helps + cloudInfo.reqs + cloudInfo.signups : '…') : 0} sub={live ? `${cloudInfo?.helps ?? 0} help · ${cloudInfo?.reqs ?? 0} requests · ${cloudInfo?.signups ?? 0} sign-ups` : 'Cloud needed'} act={() => go('admin')} />
        </div>
        <div className="toolrow" style={{ marginTop: 10 }}><button id="ah-backup" className="btn" disabled={!live || busy} onClick={backupNow}>{busy ? 'Saving…' : 'Back up now'}</button>{dev && <button id="ah-verify" className="btn" disabled={!live || busy} onClick={verifyNow}>Test restore (no changes)</button>}</div>
        {vr && <div id="ah-verify-out" className="muted" style={{ fontSize: 13, marginTop: 8 }}><b style={{ color: vr.ok ? 'var(--ok, #0a7)' : 'var(--bad)' }}>{vr.ok ? 'Backup can be restored' : `${vr.malformed} rows are damaged`}</b> · saved {new Date(vr.backup_at).toLocaleString()} · {vr.total_in_backup} records. Nothing was changed.{vr.rows?.some((x: any) => x.backup !== x.live) && <span> Some sets differ from live data because changes were made after the backup.</span>}</div>}
      </div>

      <div className="panel">
        <div className="panel-h"><h2>Today</h2><span className="muted" style={{ fontSize: 13 }}>{submitted} of {CLASSES.length} classes submitted</span></div>
        <div className="ah-grid">
          <Tile icon="attendance" label="Present" value={nP} sub={`${nA} absent · ${nL} late`} act={() => go('attrep')} />
          <Tile icon="attendance" label="Classes yet to submit" value={pendingCls.length} sub={pendingCls.slice(0, 5).join(', ') + (pendingCls.length > 5 ? '…' : '')} tone={pendingCls.length ? 'accent' : undefined} act={() => go('attendance')} />
          <Tile icon="passes" label="Out on a pass" value={out} sub={`${reqPass} to approve`} act={() => go('passes')} />
          <Tile icon="health" label="In the health room" value={sick} sub={`${activeStudents.length} students on roll`} act={() => go('health')} />
        </div>
      </div>

      <div className="panel">
        <div className="panel-h"><h2>Needs you</h2></div>
        <ul className="ah-list">
          {emergency && <li><button onClick={() => go('emergency')}><Icon n="shield" s={16} />An emergency is in progress</button></li>}
          {missing > 0 && <li><button onClick={() => go('hostel')}><Icon n="hostel" s={16} />{missing} student{missing > 1 ? 's' : ''} not accounted for</button></li>}
          {reqPass > 0 && <li><button onClick={() => go('desk', { folder: 'action' })}><Icon n="passes" s={16} />{reqPass} campus passes to approve</button></li>}
          {mism > 0 && <li><button onClick={() => go('attrep')}><Icon n="card" s={16} />{mism} card and camera mismatches logged</button></li>}
          {blocked > 0 && <li><button onClick={() => go('cards')}><Icon n="card" s={16} />{blocked} lost or blocked cards</button></li>}
          {live && cloudInfo && cloudInfo.helps > 0 && <li><button onClick={() => go('admin')}><Icon n="desk" s={16} />{cloudInfo.helps} help reports open</button></li>}
          {live && cloudInfo && cloudInfo.reqs > 0 && <li><button onClick={() => go('admin')}><Icon n="desk" s={16} />{cloudInfo.reqs} parent and staff requests open</button></li>}
          {live && cloudInfo && cloudInfo.signups > 0 && <li><button onClick={() => go('admin')}><Icon n="people" s={16} />{cloudInfo.signups} guest sign-ups this week</button></li>}
          {!emergency && !missing && !reqPass && !mism && !blocked && !(cloudInfo && (cloudInfo.helps || cloudInfo.reqs || cloudInfo.signups)) && <li className="muted">Nothing needs you right now.</li>}
        </ul>
      </div>

      <div className="panel">
        <div className="panel-h"><h2>Quick actions</h2></div>
        <div className="toolrow" style={{ flexWrap: 'wrap' }}>
          <button className="btn btn-pri" onClick={() => go('admin')}><Icon n="plus" s={16} /> Create a login</button>
          {dev && <button id="ah-share" className="btn btn-pri" onClick={() => go('share')}><Icon n="door" s={16} /> Share a preview</button>}
          <button className="btn" onClick={() => document.getElementById('class-leaders')?.scrollIntoView({ behavior: 'smooth' })}>Choose class leaders</button>
          <button className="btn" onClick={() => go('face', { face: 'enroll' })}>Enrol a face</button>
          <button className="btn" onClick={() => go('attendance', { deck: true })}>Swipe cards</button>
          <button className="btn" onClick={() => go('attrep')}>Make a report now</button>
          <button id="ah-pack" className="btn" onClick={() => go('reports', { pack: true })}>Inspection pack</button>
          <button className="btn" onClick={() => go('audit')}>Audit trail</button>
          <button className="btn" onClick={() => go('admin')}>Edit any record</button>
          <button className="btn" onClick={() => go('people', { import: 'students', folder: 'students' })}>Import students</button>
        </div>
      </div>
      <SignInIssues />
      {dev && <LookupCode />}
      <DataCheck />
      <PermMatrix />
      <AccessReport />
      {dev && <UsagePanel />}

      <div className="panel">
        <div className="panel-h"><h2>Recent changes</h2><button className="link" onClick={() => go('audit')}>Open audit trail</button></div>
        <ul className="ah-list">
          {recent.map((a: any, i: number) => <li key={i}><span className="muted" style={{ fontSize: 12.5 }}>{fmtStamp(a.at)}</span> {a.what || a.area}</li>)}
          {!recent.length && <li className="muted">No changes yet.</li>}
        </ul>
      </div>

      <div className="panel">
        <div className="panel-h"><h2>Setup checklist</h2><span className="muted" style={{ fontSize: 13 }}>{setup.filter((s) => s.ok).length} of {setup.length} done</span></div>
        <ul className="ah-list">{setup.map((s) => <li key={s.t}><span style={{ color: s.ok ? 'var(--ok)' : 'var(--ink-3)' }}>{s.ok ? '✓' : '○'}</span> {s.t}</li>)}</ul>
      </div>
    </section>
  );
}
