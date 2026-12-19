'use client';
import BrandImg from '@/components/BrandImg';
import { useEffect, useState } from 'react';
import { useStore } from '@/lib/store';
import { fmtLeft } from '@/lib/preview';
import { nowStamp } from '@/lib/data';

const DEMO_ROLES: [string, string, string][] = [
  ['parent', 'Parent', 'See a child: marks, achievements, attendance, passes'],
  ['teacher', 'Class teacher', 'Attendance board, marks, class tools'],
  ['warden', 'House master', 'Hostel, passes, roll calls'],
  ['office', 'Office', 'Documents, fees, account requests'],
  ['nurse', 'Nurse', 'Health room'],
  ['gate', 'Gate', 'Gate desk and visitors'],
  ['staff', 'Staff', 'Duties and the staff room'],
  ['principal', 'Principal', 'Approvals and reports'],
];

export function DemoPopup({ onClose }: { onClose: () => void }) {
  const { demoSignIn } = useStore();
  const [r, setR] = useState('parent');
  return (
    <div className="demo-pop" role="dialog" aria-label="Demo mode">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <BrandImg file="logo.png" alt="Nivas" style={{ height: 22 }} />
        <b style={{ flex: 1 }}>Demo mode</b>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">×</button>
      </div>
      <p className="muted" style={{ fontSize: 12.5, margin: '6px 0' }}>Look around with sample data. Nothing is saved.</p>
      <div style={{ display: 'flex', gap: 6 }}>
        <select id="demo-role" className="input" value={r} onChange={(e) => setR(e.target.value)} style={{ height: 34, flex: 1 }} aria-label="View as">
          {DEMO_ROLES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <button id="demo-go" type="button" className="btn btn-pri" style={{ height: 34 }} onClick={() => demoSignIn(r)}>Open demo</button>
      </div>
    </div>
  );
}

export function DemoBanner() {
  const { demo, signOut, preview } = useStore();
  const [now, setNow] = useState(Date.now());
  useEffect(() => { if (!preview) return; const i = setInterval(() => setNow(Date.now()), 20000); return () => clearInterval(i); }, [preview]);
  if (!demo) return null;
  if (preview) return <div className="demo-bar" role="status"><b>Preview</b><span>Sample data only. Ends in {fmtLeft(preview.exp - now)}.</span><button className="btn" onClick={signOut}>Close preview</button></div>;
  return <div className="demo-bar" role="status"><b>Demo mode</b><span>Sample data only.</span><button className="btn" onClick={signOut}>Exit demo</button></div>;
}

export function HelpDialog({ onClose }: { onClose: () => void }) {
  const { me, role, update, showToast, cloud } = useStore();
  const [text, setText] = useState('');
  const [kind, setKind] = useState('Problem');
  const [sent, setSent] = useState(false);
  const page = typeof window !== 'undefined' ? document.title : '';
  const send = () => {
    update((x: any) => { (x.helpReports ||= []).unshift({ id: 'HR' + Date.now(), at: nowStamp(), by: me?.id, who: me?.name, role, kind, text: text.trim(), page, status: 'New' }); }, { area: 'Help', what: `${kind} reported to the Super admin` });
    if (cloud.on) import('@/lib/cloud').then((m) => m.client().from('help_reports').insert({ from_id: cloud.profile?.id, who: me?.name, role, page, message: `${kind}: ${text.trim()}` })).catch(() => {});
    setSent(true); showToast('Sent to the Super admin.');
  };
  return (
    <div className="scrim" onClick={onClose}>
      <div className="palette" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Help">
        <div className="sheet-h"><b>Help and report a problem</b><button type="button" className="icon-btn" onClick={onClose} aria-label="Close">×</button></div>
        <div className="pad" style={{ display: 'grid', gap: 10, fontSize: 14.5 }}>
          {sent ? <><p><b>Thank you.</b> The Super admin will see your report.</p><button className="btn btn-pri" onClick={onClose}>OK</button></> : (
            <>
              <p className="muted">Something not working, wrong data, or you can't see what you should? Tell the Super admin.</p>
              <label className="field"><span>Type</span><select className="input" value={kind} onChange={(e) => setKind(e.target.value)}><option>Problem</option><option>Wrong information</option><option>Cannot see something</option><option>Suggestion</option></select></label>
              <label className="field"><span>What happened</span><textarea className="input" rows={4} value={text} onChange={(e) => setText(e.target.value)} /></label>
              <button className="btn btn-pri" disabled={text.trim().length < 5} onClick={send}>Send to Super admin</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

const SLIDES: Record<string, [string, string][]> = {
  parent: [
    ['Welcome to Nivas', "This is your window into your child's life at JNV Rangareddy."],
    ['Today', 'See attendance, health room visits and when your child leaves or returns.'],
    ['Marks, achievements, report', 'Open the Learning, Achievements and Report card tabs for everything about progress.'],
    ['Passes and visiting day', 'Ask for a home pass and book a visiting slot. The school answers here.'],
    ['Private details', 'Health details ask for your password again, to keep them safe.'],
  ],
  teacher: [
    ['Welcome to Nivas', 'Your class, your marks and your timetable in one place.'],
    ['Attendance', 'Open Attendance to mark your class. Study hours can be marked from the period list. Class leaders can help you.'],
    ['Marks and report cards', 'Enter marks, write your remark, then print report cards from Academics.'],
    ['House points and conduct', 'Give house points and note good conduct or incidents for your own pupils. These notes are private.'],
  ],
  warden: [
    ['Welcome to Nivas', 'Your house, roll calls and passes in one place.'],
    ['Roll call', 'Run the check-in for your house in Hostel. Missing children are listed straight away.'],
    ['House points and conduct', 'Give house points and keep private conduct notes for the children in your house.'],
    ['Lost and found', 'Log things found in the hostel and note who they went back to.'],
  ],
  principal: [
    ['Welcome to Nivas', 'The whole school at a glance.'],
    ['Completion report', 'See which classes still need attendance taken or marks entered.'],
    ['Conduct and certificates', 'Review conduct notes, follow up open incidents and issue certificates with a serial number.'],
    ['Who can do what', 'In Super admin you can see exactly who can open which page, and print it.'],
  ],
  office: [
    ['Welcome to Nivas', 'Records, passes and certificates for the office.'],
    ['Certificates', 'Issue bonafide, character, transfer and migration certificates. Every one is kept in the register.'],
    ['Lost and found', 'Log found items and note who took them back.'],
  ],
  default: [
    ['Welcome to Nivas', 'Your campus workspace for duties, students, hostel and the staff room.'],
    ['Your apps', 'Apps for your role are on the left (at the bottom on a phone). Press Ctrl K to search.'],
    ['Works offline', 'Keep working without a connection. Changes wait in the outbox and send later.'],
    ['Your profile', 'Tap your picture at the top to change your photo, language, or sign out.'],
    ['Need help?', 'Use Help in the account menu to tell the Super admin about any problem.'],
  ],
};

export function Tour() {
  const { me, role, signedIn, demo } = useStore();
  const [i, setI] = useState(-1);
  const key = `nivas-tour-${me?.id}`;
  useEffect(() => { if (!signedIn || !me) return; try { setI(localStorage.getItem(key) || (navigator.webdriver && !/[?&]tour=1/.test(location.search)) ? -1 : 0); } catch { setI(0); } }, [signedIn, me?.id]);
  if (i < 0) return null;
  const sl = SLIDES[role] || SLIDES.default;
  const done = () => { try { if (!demo) localStorage.setItem(key, '1'); } catch {} setI(-1); };
  return (
    <div className="scrim">
      <div className="palette tour" role="dialog" aria-label="Welcome tour">
        <div className="pad" style={{ display: 'grid', gap: 12, textAlign: 'center' }}>
          <BrandImg file="logo.png" alt="" style={{ height: 40, justifySelf: 'center' }} />
          <h2>{sl[i][0]}</h2>
          <p style={{ fontSize: 15, lineHeight: 1.5 }}>{sl[i][1]}</p>
          <div className="tour-dots">{sl.map((_, k) => <span key={k} className={k === i ? 'on' : ''} />)}</div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <button className="link" onClick={done}>Skip</button>
            <button className="btn btn-pri" onClick={() => (i + 1 < sl.length ? setI(i + 1) : done())}>{i + 1 < sl.length ? 'Next' : 'Get started'}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Re-asks for the password before showing private data; stays open for 5 minutes.
export function Gate({ children, label = 'private details' }: { children: React.ReactNode; label?: string }) {
  const { attest } = useStore();
  const [until, setUntil] = useState(0);
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  if (Date.now() < until) return <>{children}</>;
  return (
    <form className="gate" onSubmit={(e) => { e.preventDefault(); if (attest(pw)) { setUntil(Date.now() + 300000); setPw(''); setErr(''); } else setErr('Wrong password.'); }}>
      <b>Enter your password to see {label}</b>
      <input className="input" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" aria-label="Password" />
      {err && <small style={{ color: 'var(--bad)' }}>{err}</small>}
      <button className="btn btn-pri" style={{ width: 120 }}>Unlock</button>
    </form>
  );
}

// Shrinks a chosen photo to a small square JPEG so it fits in offline storage.
export function pickPhoto(file: File, done: (url: string) => void) {
  const img = new Image();
  const r = new FileReader();
  r.onload = () => { img.onload = () => { const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const m = Math.min(img.width, img.height); c.getContext('2d')!.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, n, n); done(c.toDataURL('image/jpeg', 0.8)); }; img.src = String(r.result); };
  r.readAsDataURL(file);
}

export function GuestHome() {
  const { cloud, signOut, me } = useStore();
  const [help, setHelp] = useState(false);
  return (
    <div className="signin" style={{ placeItems: 'center' }}>
      <div className="si-card" style={{ maxWidth: 460 }}>
        <BrandImg file="logo.png" alt="Nivas" style={{ height: 36 }} />
        <h2 style={{ marginTop: 12 }}>Welcome, {cloud.profile?.name}</h2>
        <p className="muted" style={{ margin: '8px 0' }}>Your guest ID is <b>{cloud.profile?.login}</b>. The Super admin has not connected your account yet, so no school data is shown. Once they link you to your child or your role, sign in again to see more.</p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
          <button className="btn" onClick={() => setHelp(true)}>Tell the Super admin</button>
          <button className="btn" onClick={signOut}>Sign out</button>
        </div>
        <p className="muted si-credit">Developed by Sidya.works</p>
        {help && <GuestHelp onClose={() => setHelp(false)} />}
      </div>
    </div>
  );
}
function GuestHelp({ onClose }: { onClose: () => void }) {
  const { cloud } = useStore();
  const [t, setT] = useState(''); const [done, setDone] = useState(false);
  return (
    <div className="scrim" onClick={onClose}><div className="palette" onClick={(e) => e.stopPropagation()}>
      <div className="sheet-h"><b>Message to the Super admin</b><button type="button" className="icon-btn" onClick={onClose}>×</button></div>
      <div className="pad" style={{ display: 'grid', gap: 10 }}>
        {done ? <p><b>Sent.</b></p> : <><textarea className="input" rows={4} value={t} onChange={(e) => setT(e.target.value)} placeholder="For example: I am the parent of ... in class 6A" /><button className="btn btn-pri" disabled={t.trim().length < 5} onClick={async () => { const { client } = await import('@/lib/cloud'); await client().from('help_reports').insert({ from_id: cloud.profile?.id, who: cloud.profile?.name, role: 'guest', page: 'guest', message: t.trim() }); setDone(true); }}>Send</button></>}
      </div>
    </div></div>
  );
}

export function CloudPanel() {
  const { cloud, cloudSync, online } = useStore();
  const [use, setUse] = useState<{ used: number; quota: number } | null>(null);
  const [kept, setKept] = useState<boolean | null>(null);
  useEffect(() => { import('@/lib/idb').then(async (m) => { setUse(await m.storageUse()); setKept(await m.keepStorage()); }); }, [cloud.last]);
  const mb = (n: number) => (n / 1048576).toFixed(1);
  return (
    <div style={{ display: 'grid', gap: 6, fontSize: 14 }}>
      <div><b>Cloud:</b> {cloud.on ? (cloud.status === 'syncing' ? 'syncing…' : cloud.status === 'error' ? 'problem: ' + cloud.error : `connected${cloud.last ? ', last sync ' + cloud.last : ''}`) : 'not signed in to the cloud (this device only)'}{cloud.on && cloud.pending > 0 ? ` · ${cloud.pending} waiting to send` : ''}{!online ? ' · offline, changes will send when you are back online' : ''}</div>
      <div><b>On this device:</b> {use ? `${mb(use.used)} MB used of ${mb(use.quota)} MB available` : 'storage size unknown'}{kept === false ? ' · the browser may clear it when space is low (install the app to keep it)' : kept ? ' · protected from automatic clearing' : ''}</div>
      {cloud.on && cloud.profile?.role === 'admin' && <Mfa />}
      {cloud.on && <div><button id="cloud-sync" className="btn" onClick={() => cloudSync()}>Sync now</button></div>}
      <small className="muted">A copy of the cloud data is saved every night at 10 PM and kept for 14 nights.</small>
    </div>
  );
}

function Mfa() {
  const [st, setSt] = useState<any>(null); const [code, setCode] = useState(''); const [msg, setMsg] = useState(''); const [on, setOn] = useState<boolean | null>(null);
  useEffect(() => { import('@/lib/cloud').then(async (m) => { const f = await m.client().auth.mfa.listFactors(); setOn(!!f.data?.totp?.length); }); }, [msg]);
  const start = async () => { const m = await import('@/lib/cloud'); const r = await m.client().auth.mfa.enroll({ factorType: 'totp' }); if (r.error) return setMsg(r.error.message); setSt(r.data); };
  const verify = async () => { const m = await import('@/lib/cloud'); const c = m.client(); const ch = await c.auth.mfa.challenge({ factorId: st.id }); if (ch.error) return setMsg(ch.error.message); const v = await c.auth.mfa.verify({ factorId: st.id, challengeId: ch.data.id, code: code.trim() }); setMsg(v.error ? 'That code is not right.' : '2-step sign-in is on.'); if (!v.error) setSt(null); };
  return (
    <div><b>2-step sign-in:</b> {on ? 'on' : 'off'} {!on && !st && <button className="btn" onClick={start}>Turn on</button>}
      {st && <div style={{ display: 'grid', gap: 6, marginTop: 6 }}><img src={st.totp.qr_code} alt="Scan with an authenticator app" style={{ width: 160, height: 160, background: '#fff' }} /><small>Scan with Google Authenticator or similar, then type the 6-digit code.</small><input className="input" value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" style={{ maxWidth: 160 }} /><button className="btn btn-pri" style={{ width: 120 }} onClick={verify}>Confirm</button></div>}
      {msg && <small> {msg}</small>}</div>
  );
}

const INTROS: Record<string, string> = {
  home: 'Your day at a glance: duties, alerts and shortcuts.',
  attendance: 'Mark who is present, absent or late for your class.',
  board: 'Swipe a card right for present, left for absent, up for late.',
  passes: 'Home passes: request, approve and track who is off campus.',
  health: 'Health room visits and who is resting right now.',
  hostel: 'House roll calls and who is missing from the house.',
  duties: 'Your duties for today with a checklist you can tick and sign.',
  staffroom: 'Staff notice board and chat for everyone at school.',
  reports: 'Reports you can download as Excel or CSV.',
  admin: 'Super admin tools: accounts, access, backup and help reports.',
  settings: 'Language, look, cloud sync and storage for this device.',
  profile: 'Your photo and details. Contact changes go to the office to approve.',
  achievements: 'Record prizes and good work. Parents see them on their child\'s page.',
  parent: 'Everything about your child: today, marks, achievements, report card, passes and notices.',
  people: 'Find any student or staff member and open their details.',
};
export function AppIntro({ app }: { app: string }) {
  const [hide, setHide] = useState(true);
  const key = `nivas-intro-${app}`;
  useEffect(() => { try { setHide(!INTROS[app] || !!localStorage.getItem(key)); } catch { setHide(true); } }, [app]);
  if (hide) return null;
  return <div className="intro" role="note"><span>{INTROS[app]}</span><button className="link" onClick={() => { try { localStorage.setItem(key, '1'); } catch {} setHide(true); }}>Got it</button></div>;
}

export function LockScreen() {
  const { cloud, unlock, signOut } = useStore();
  const [pw, setPw] = useState(''); const [err, setErr] = useState('');
  return (
    <div className="signin" style={{ placeItems: 'center' }}>
      <form className="si-card" style={{ maxWidth: 380 }} onSubmit={async (e) => { e.preventDefault(); setErr(await unlock(pw)); setPw(''); }}>
        <BrandImg file="logo.png" alt="Nivas" style={{ height: 34 }} />
        <h2 style={{ marginTop: 10 }}>Locked</h2>
        <p className="muted" style={{ margin: '6px 0 12px' }}>Locked after 10 minutes without use. Enter the password for {cloud.profile?.login} to continue.</p>
        <input id="lock-pw" className="input" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus autoComplete="current-password" aria-label="Password" />
        {err && <p style={{ color: 'var(--bad)', fontSize: 14, marginTop: 8 }}>{err}</p>}
        <div style={{ display: 'flex', gap: 8, marginTop: 14 }}><button className="btn btn-pri">Unlock</button><button type="button" className="btn" onClick={signOut}>Sign out</button></div>
      </form>
    </div>
  );
}
