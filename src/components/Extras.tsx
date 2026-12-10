'use client';
import { useEffect, useState } from 'react';
import { useStore } from '@/lib/store';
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
  return (
    <div className="scrim" onClick={onClose}>
      <div className="palette" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Demo mode">
        <div className="sheet-h"><b>Demo mode</b><button type="button" className="icon-btn" onClick={onClose} aria-label="Close">×</button></div>
        <div className="pad" style={{ display: 'grid', gap: 10 }}>
          <img src="logo.png" alt="Nivas" style={{ height: 44, justifySelf: 'start' }} />
          <p className="muted" style={{ fontSize: 14 }}>Look around Nivas with sample data. Nothing here is real and nothing is sent anywhere. Pick who you want to see it as.</p>
          <div className="demo-roles">
            {DEMO_ROLES.map(([r, l, h]) => (
              <button key={r} type="button" className="btn demo-role" onClick={() => demoSignIn(r)}><b>{l}</b><small>{h}</small></button>
            ))}
          </div>
          <button type="button" className="link" onClick={onClose}>Back to sign in</button>
        </div>
      </div>
    </div>
  );
}

export function DemoBanner() {
  const { demo, signOut } = useStore();
  if (!demo) return null;
  return <div className="demo-bar" role="status"><b>Demo mode</b><span>Sample data only.</span><button className="btn" onClick={signOut}>Exit demo</button></div>;
}

export function HelpDialog({ onClose }: { onClose: () => void }) {
  const { me, role, update, showToast } = useStore();
  const [text, setText] = useState('');
  const [kind, setKind] = useState('Problem');
  const [sent, setSent] = useState(false);
  const page = typeof window !== 'undefined' ? document.title : '';
  const send = () => {
    update((x: any) => { (x.helpReports ||= []).unshift({ id: 'HR' + Date.now(), at: nowStamp(), by: me?.id, who: me?.name, role, kind, text: text.trim(), page, status: 'New' }); }, { area: 'Help', what: `${kind} reported to the Super admin` });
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
          <img src="logo.png" alt="" style={{ height: 40, justifySelf: 'center' }} />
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
