'use client';
import { useEffect, useState } from 'react';
import { useStore } from '@/lib/store';
import { code as schoolCode } from '@/lib/schools';
import { SCHOOL } from '@/lib/extras';
import Icon from './Icon';
import { LANGS } from '@/lib/i18n';
import { BUILD } from '@/lib/build';
import { DemoPopup } from './Extras';
import RequestPreview from './RequestPreview';
import { checkPass } from '@/lib/preview';
import { REQUIRE_CLOUD, guestSignUp } from '@/lib/cloud';

const SWATCH = [['sunset', '#d9480f'], ['pine', '#127a57'], ['teal', '#0b7285'], ['indigo', '#3b5bdb'], ['plum', '#7b3fa8'], ['ruby', '#b3263a']];

function InstallBox({ onHelp }: { onHelp: () => void }) {
  const [ev, setEv] = useState(false);
  const [standalone, setStandalone] = useState(false);
  useEffect(() => {
    const f = () => setEv(!!(window as any).__nivasInstall);
    f(); window.addEventListener('nivas-install', f);
    try { setStandalone(matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true); } catch {}
    return () => window.removeEventListener('nivas-install', f);
  }, []);
  if (standalone) return null;
  return (
    <div className="si-install">
      <span>Install Nivas on this phone</span>
      <button id="si-install" type="button" className="btn btn-pri" onClick={async () => { const e = (window as any).__nivasInstall; if (!e) return onHelp(); e.prompt(); await e.userChoice; (window as any).__nivasInstall = null; setEv(false); }}>{ev ? 'Install' : 'How'}</button>
    </div>
  );
}

export default function SignIn() {
  const { signIn, cloudSignIn, cloudMfa, d, prefs, setPref } = useStore();
  const [mfa, setMfa] = useState(false);
  const [code, setCode] = useState('');
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [find, setFind] = useState(false);
  const [q, setQ] = useState('');
  const [remember, setRemember] = useState(true);
  const [forgot, setForgot] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const [reqOpen, setReqOpen] = useState(false);
  const [pvMsg, setPvMsg] = useState('');
  const { previewSignIn } = useStore();
  // A shared preview link (?pass=CODE): check it, then open the sample-data version until it ends.
  useEffect(() => {
    try {
      if (sessionStorage.getItem('nivas-preview-ended')) { sessionStorage.removeItem('nivas-preview-ended'); setPvMsg('Your preview has ended. Ask the Super admin for a new link, or use "Request a preview".'); }
      const m = location.search.match(/[?&]pass=([A-Za-z0-9-]+)/);
      if (!m) return;
      setPvMsg('Opening your preview…');
      checkPass(m[1], true).then((r) => { if (r.ok) previewSignIn(r.role!, m[1].toUpperCase(), r.label || 'Guest', r.exp!); else setPvMsg('This preview link has ended or is not valid. You can ask for a new one with "Request a preview".'); });
    } catch {}
  }, []);
  // Nobody is signed in here, so a newer version can be loaded straight away (nothing to lose).
  useEffect(() => {
    fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then((r) => r.json()).then(async (v) => {
      if (!v?.build || v.build === BUILD || sessionStorage.getItem('nivas-reloaded') === v.build) return;
      sessionStorage.setItem('nivas-reloaded', v.build);
      try { const r = await navigator.serviceWorker?.getRegistration(); await r?.update(); const ks = await caches.keys(); await Promise.all(ks.map((k) => caches.delete(k))); } catch {}
      location.reload();
    }).catch(() => {});
  }, []);
  useEffect(() => { try { if (/[?&]demo=1/.test(location.search) || (!navigator.webdriver && !localStorage.getItem('nivas-demo-seen'))) setDemoOpen(true); } catch {} }, []);
  const [page, setPage] = useState<'' | 'help' | 'privacy' | 'install' | 'signup'>('');
  const matches = q.trim().length < 2 ? [] : d.staff.filter((e) => (e.name + ' ' + e.title).toLowerCase().includes(q.toLowerCase())).slice(0, 8);

  return (
    <div className="signin">
      <div className="si-side">
        <img src="logo.png" alt="Nivas" className="si-logo" />
        <h1 className="sr-only">Nivas</h1>
        <p>{'One campus. One workspace. Every day, running smoothly.'}</p>
        <div className="si-lang" data-notr>{LANGS.map((l) => <button key={l.id} type="button" className={`btn${prefs.lang === l.id ? ' primary' : ''}`} onClick={() => setPref('lang', l.id)}>{l.label}</button>)}</div>
        <ul>
          <li>Every staff member signs in with their own staff ID</li>
          <li>Each person sees their own duties and the tools for their role</li>
          <li>Every change is recorded with who made it</li>
        </ul>
      </div>
      <form
        className="si-card"
        onSubmit={async (e) => {
          e.preventDefault();
          setErr('');
          if (mfa) { const r = await cloudMfa(code); setErr(r); if (!r) setMfa(false); return; }
          const m = REQUIRE_CLOUD ? 'x' : signIn(login, password, remember);
          if (!m) return;
          const c = await cloudSignIn(login.trim(), password);
          if (c === 'MFA') { setMfa(true); setErr(''); return; }
          setErr(c ? (REQUIRE_CLOUD || m === 'x' ? c : m) : '');
        }}
      >
        <h2>Sign in</h2>
        <div className="si-school">
          <b>{SCHOOL.name}</b>
          <span>{SCHOOL.city} · Academic year {d.school.year}</span>
        </div>
        <label className="field" style={{ marginTop: 16 }}>
          <span>Staff ID</span>
          <input id="si-login" className="input" value={login} onChange={(e) => setLogin(e.target.value)} placeholder={`For example ${schoolCode()}-ADM01`} autoComplete="username" autoCapitalize="characters" spellCheck={false} />
        </label>
        <label className="field" style={{ marginTop: 12 }}>
          <span>Password</span>
          <span style={{ position: 'relative', display: 'block' }}>
            <input id="si-pass" className="input" type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" style={{ paddingRight: 64 }} />
            <button type="button" className="link" style={{ position: 'absolute', right: 12, top: 10 }} onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
          </span>
        </label>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, gap: 8, flexWrap: 'wrap' }}>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14 }}><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} style={{ width: 17, height: 17, accentColor: 'var(--brand)' }} /> Keep me signed in on this device</label>
          <button type="button" className="link" onClick={() => setForgot(!forgot)}>Forgot password?</button>
        </div>
        {forgot && <p className="muted" style={{ fontSize: 13.5, marginTop: 8, padding: '10px 12px', background: 'var(--pane-2)', borderRadius: 10 }}>Ask the school office to reset it. Once the secure backend is connected, you'll be able to reset it yourself with a code sent to your registered phone.</p>}
        {!remember && <p className="muted" style={{ fontSize: 12.5, marginTop: 6 }}>On a shared computer you'll be signed out when this browser closes.</p>}
        {mfa && <label className="field" style={{ marginTop: 12 }}><span>6-digit code from your authenticator app</span><input id="si-mfa" className="input" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} /></label>}
        {err && <p style={{ color: 'var(--bad)', fontSize: 14, marginTop: 10 }}>{err}</p>}
        <button className="btn btn-pri" style={{ width: '100%', height: 44, marginTop: 18, fontSize: 15 }}>Sign in</button>
        <div className="si-links">
          <button type="button" className="link" onClick={() => setFind(!find)}>{find ? 'Hide' : "Don't know your staff ID?"}</button>
          <button type="button" className="link" onClick={() => setDemoOpen(true)}>Try demo mode</button>
          <button id="si-request" type="button" className="link" onClick={() => setReqOpen(true)}>Request a preview</button>
        </div>
        {find && (
          <div style={{ marginTop: 10, display: 'grid', gap: 8 }}>
            <input className="input" placeholder="Type your name or post" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search staff by name" />
            {matches.map((e) => (
              <button type="button" key={e.id} className="si-find" onClick={() => { setLogin(e.login); setFind(false); setQ(''); }}>
                <span><b>{e.name}</b><small>{e.title}</small></span>
                <code>{e.login}</code>
              </button>
            ))}
          </div>
        )}
        <InstallBox onHelp={() => setPage('install')} />
        {pvMsg && <p id="si-pvmsg" role="status" style={{ margin: '10px 0', padding: '10px 12px', background: 'var(--pane-2)', borderRadius: 10, fontSize: 14 }}>{pvMsg}</p>}
        {reqOpen && <RequestPreview onClose={() => setReqOpen(false)} />}
        {demoOpen && <DemoPopup onClose={() => { setDemoOpen(false); try { localStorage.setItem('nivas-demo-seen', '1'); } catch {} }} />}
        <p className="muted si-credit">Developed by Sidya.works</p>
        <p style={{ fontSize: 13, marginTop: 10, display: 'flex', gap: 14 }}>
          <button type="button" className="link" onClick={() => setPage('signup')}>Request an account</button>
          <button type="button" className="link" onClick={() => setPage('help')}>Help</button>
          <button type="button" className="link" onClick={() => setPage('privacy')}>Privacy</button>
        </p>
        {page && (
          <div className="scrim" onClick={() => setPage('')}>
            <div className="palette" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={page === 'help' ? 'Help' : page === 'install' ? 'Install' : page === 'signup' ? 'Request an account' : 'Privacy'}>
              <div className="sheet-h"><b>{page === 'help' ? 'Help' : page === 'install' ? 'Install the app' : page === 'signup' ? 'Request an account' : 'Privacy'}</b><button type="button" className="icon-btn" onClick={() => setPage('')} aria-label="Close"><Icon n="x" /></button></div>
              <div className="pad" style={{ display: 'grid', gap: 10, fontSize: 14.5, lineHeight: 1.55 }}>
                {page === 'signup' ? <SignUp onDone={() => setPage('')} /> : page === 'install' ? (
                  <>
                    <p><b>Android.</b> Open this page in <b>Chrome</b> itself, not inside another app (in a chat or social app, tap ⋮ then <b>Open in Chrome</b>). Then tap ⋮ and choose <b>Install app</b> or <b>Add to Home screen</b>.</p>
                    <p><b>iPhone (Safari).</b> Tap Share, then Add to Home Screen.</p>
                    <p><b>Computer (Chrome or Edge).</b> Use the install icon at the right end of the address bar.</p>
                    <p>The app opens full screen and keeps working without a connection. When a new version is published, a bar at the top asks you to update.</p>
                  </>
                ) : page === 'help' ? (
                  <>
                    <p><b>Signing in.</b> Use the staff ID given to you by the office (for example RR-SC01 or RR-6A01 for a student) and your password. If you don't know your ID, use “Don't know your staff ID?” and search your name.</p>
                    <p><b>Moving around.</b> Your apps are on the left (on a phone, at the bottom). Press Ctrl K or the search box to jump anywhere or start an action.</p>
                    <p><b>Duties.</b> Open Duties, press Start when your duty begins, tick the checklist, add photos, then sign with your password. Someone else reviews it.</p>
                    <p><b>No connection?</b> Keep working. Changes wait in the outbox (the sync chip at the top) and are sent when you're back online.</p>
                  </>
                ) : (
                  <>
                    <p>Only school staff can sign in. Each person sees what their role needs: a cook sees duties and the staff room, not student health records.</p>
                    <p>Every change is recorded with who made it and when. The principal can review this trail.</p>
                    <p>ID cards carry a scrambled code (SHA-256), never a name, phone number or address.</p>
                    <p>Your data is kept on this device so the app works without a connection, and is sent securely to the school's cloud when you are online.</p>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}

// Anyone who installs the app can create a Guest account. A Guest sees no school data until the Super admin links the account.
function SignUp({ onDone }: { onDone: () => void }) {
  const [f, setF] = useState({ name: '', note: '', pw: '', pw2: '' });
  const [res, setRes] = useState<{ login?: string; error?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  if (res?.login) return <><p><b>Your account is ready.</b> Your ID is <b>{res.login}</b>. Write it down. Sign in with it and your password. The Super admin will connect your account to your child or your role.</p><button className="btn btn-pri" onClick={onDone}>OK</button></>;
  const ok = f.name.trim().length > 2 && f.pw.length >= 8 && f.pw === f.pw2;
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <p className="muted">Create a guest account. You need an internet connection once.</p>
      <label className="field"><span>Full name</span><input id="su-name" className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
      <label className="field"><span>Who are you? (for example: parent of Sai Kiran, class 6A)</span><input id="su-note" className="input" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
      <label className="field"><span>Choose a password (8 or more characters)</span><input id="su-pw" className="input" type="password" value={f.pw} onChange={(e) => setF({ ...f, pw: e.target.value })} autoComplete="new-password" /></label>
      <label className="field"><span>Type it again</span><input id="su-pw2" className="input" type="password" value={f.pw2} onChange={(e) => setF({ ...f, pw2: e.target.value })} autoComplete="new-password" /></label>
      {res?.error && <p style={{ color: 'var(--bad)', fontSize: 14 }}>{res.error}</p>}
      <button id="su-go" type="button" className="btn btn-pri" disabled={!ok || busy} onClick={async () => { setBusy(true); const r = await guestSignUp({ name: f.name, note: f.note, password: f.pw }); setBusy(false); setRes(r); }}>{busy ? 'Creating…' : 'Create account'}</button>
    </div>
  );
}
