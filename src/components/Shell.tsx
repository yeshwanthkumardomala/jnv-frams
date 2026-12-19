'use client';
import BrandImg from '@/components/BrandImg';
import { createContext, Fragment, ReactNode, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppIntro, DemoBanner, HelpDialog, Tour } from './Extras';
import { QuickFab } from './QuickAttend';
import IdleGuard from './IdleGuard';
import InstallCard from './InstallCard';
import Icon from './Icon';
import { Avatar, Chip } from './ui';
import SignIn from './SignIn';
import { useStore, demoRef, leaderRef } from '@/lib/store';
import { ROLES, Role, fmtStamp, HOUSE_COLOR, today } from '@/lib/data';
import { tr, LANGS } from '@/lib/i18n';
import { SCHOOLS } from '@/lib/schools';
import { BUILD } from '@/lib/build';
import { countUse } from '@/lib/usage';

const EVERYONE = ['principal', 'vp', 'teacher', 'warden', 'gate', 'office', 'nurse', 'staff'];
const ACADEMIC = ['principal', 'vp', 'teacher', 'warden', 'office', 'nurse'];
export const APPS = [
  { id: 'home', label: 'Home', icon: 'home', group: 'Daily', pin: true, roles: EVERYONE },
  { id: 'desk', label: 'Desk', icon: 'desk', group: 'Daily', pin: true, roles: EVERYONE },
  { id: 'duties', label: 'Duties', icon: 'shield', group: 'Daily', pin: true, roles: EVERYONE },
  { id: 'staffroom', label: 'Staff room', icon: 'people', group: 'Daily', pin: true, roles: EVERYONE },
  { id: 'dutylog', label: 'MOD register', icon: 'dutylog', group: 'Daily', pin: true, roles: ACADEMIC },
  { id: 'calendar', label: 'Calendar', icon: 'calendar', group: 'Daily', roles: EVERYONE },
  { id: 'tasks', label: 'Tasks', icon: 'dutylog', group: 'Daily', roles: EVERYONE },
  { id: 'timetable', label: 'Timetable', icon: 'calendar', group: 'Daily', roles: ACADEMIC },
  { id: 'people', label: 'People', icon: 'people', group: 'Students', pin: true, roles: ACADEMIC },
  { id: 'attendance', label: 'Attendance', icon: 'attendance', group: 'Students', pin: true, roles: ACADEMIC },
  { id: 'hostel', label: 'Hostel', icon: 'hostel', group: 'Students', pin: true, roles: [...ACADEMIC, 'gate'] },
  { id: 'passes', label: 'Passes', icon: 'passes', group: 'Students', pin: true, roles: [...ACADEMIC, 'gate'] },
  { id: 'health', label: 'Health', icon: 'health', group: 'Students', roles: ACADEMIC },
  { id: 'dining', label: 'Mess', icon: 'home', group: 'Students', roles: EVERYONE },
  { id: 'cards', label: 'ID cards', icon: 'card', group: 'Students', roles: ACADEMIC },
  { id: 'academics', label: 'Academics', icon: 'reports', group: 'Learning', roles: ACADEMIC },
  { id: 'careers', label: 'Careers', icon: 'people', group: 'Learning', roles: ACADEMIC },
  { id: 'programmes', label: 'Programmes', icon: 'labs', group: 'Learning', roles: ACADEMIC },
  { id: 'staffdesk', label: 'Staff desk', icon: 'card', group: 'Staff', roles: EVERYONE },
  { id: 'community', label: 'Community', icon: 'bell', group: 'Staff', roles: EVERYONE },
  { id: 'parent', label: 'My child', icon: 'people', group: 'Daily', pin: true, roles: ['parent', 'student'] },
  { id: 'beds', label: 'Rooms and beds', icon: 'hostel', group: 'Students', roles: ['principal', 'vp', 'warden', 'office'] },
  { id: 'welfare', label: 'Welfare', icon: 'shield', group: 'Students', roles: ['principal', 'vp', 'warden', 'teacher', 'office', 'nurse'] },
  { id: 'emergency', label: 'Emergency', icon: 'bell', group: 'Students', roles: ['principal', 'vp', 'teacher', 'warden', 'nurse', 'gate', 'office'] },
  { id: 'medical', label: 'Medical records', icon: 'health', group: 'Students', roles: ['nurse', 'principal', 'vp', 'warden'] },
  { id: 'messplan', label: 'Mess planner', icon: 'home', group: 'Students', roles: ['principal', 'vp', 'warden', 'office'] },
  { id: 'library', label: 'Library', icon: 'reports', group: 'Learning', roles: ['principal', 'vp', 'teacher', 'warden', 'office'] },
  { id: 'classroom', label: 'Classroom', icon: 'attendance', group: 'Learning', roles: ['principal', 'vp', 'teacher'] },
  { id: 'exams', label: 'Exams', icon: 'calendar', group: 'Learning', roles: ['principal', 'vp', 'teacher', 'office'] },
  { id: 'earlywarning', label: 'Early warning', icon: 'audit', group: 'Learning', roles: ['principal', 'vp', 'teacher', 'warden', 'nurse'] },
  { id: 'maintenance', label: 'Maintenance', icon: 'settings', group: 'Staff', roles: EVERYONE },
  { id: 'visitors', label: 'Visitors', icon: 'door', group: 'Staff', roles: ['gate', 'office', 'principal', 'vp'] },
  { id: 'assets', label: 'Assets and labs', icon: 'labs', group: 'Staff', roles: ['office', 'principal', 'vp', 'teacher'] },
  { id: 'staffhr', label: 'Leave and training', icon: 'people', group: 'Staff', roles: EVERYONE },
  { id: 'share', label: 'Share a preview', icon: 'door', group: 'Oversight', roles: ['admin'] },
  { id: 'returns', label: 'Returns', icon: 'reports', group: 'Oversight', roles: ['principal', 'vp', 'office'] },
  { id: 'board', label: 'Class board', icon: 'attendance', group: 'Students', roles: ['teacher'] },
  { id: 'achievements', label: 'Achievements', icon: 'reports', group: 'Students', roles: ['principal', 'vp', 'teacher', 'warden', 'office'] },
  { id: 'requests', label: 'Parent requests', icon: 'desk', group: 'Students', roles: ['principal', 'vp', 'teacher', 'warden', 'office', 'nurse'] },
  { id: 'attrep', label: 'Attendance reports', icon: 'reports', group: 'Staff', roles: ['principal', 'vp', 'teacher', 'warden', 'office'] },
  { id: 'face', label: 'Face check-in', icon: 'attendance', group: 'Staff', roles: ['principal', 'vp', 'teacher', 'warden', 'office', 'nurse', 'gate', 'staff', 'student'] },
  { id: 'housepoints', label: 'House points', icon: 'attendance', group: 'Students', roles: ['principal', 'vp', 'teacher', 'warden', 'office'] },
  { id: 'conduct', label: 'Conduct', icon: 'shield', group: 'Students', roles: ['principal', 'vp', 'teacher', 'warden'] },
  { id: 'certs', label: 'Certificates', icon: 'card', group: 'Students', roles: ['principal', 'vp', 'office'] },
  { id: 'lostfound', label: 'Lost and found', icon: 'search', group: 'Staff', roles: ['principal', 'vp', 'teacher', 'warden', 'office', 'gate'] },
  { id: 'completion', label: 'Completion report', icon: 'reports', group: 'Oversight', roles: ['principal', 'vp'] },
  { id: 'rfid', label: 'RFID attendance', icon: 'card', group: 'Students', roles: ['principal', 'vp', 'teacher', 'warden'] },
  { id: 'admin', label: 'Super admin', icon: 'shield', group: 'Oversight', roles: ['admin', 'schooladmin', 'principal'] },
  { id: 'reports', label: 'Reports', icon: 'reports', group: 'Oversight', roles: ['principal', 'vp', 'office'] },
  { id: 'audit', label: 'Audit', icon: 'audit', group: 'Oversight', roles: ['principal', 'vp'] },
  { id: 'labs', label: 'Upcoming', icon: 'labs', group: 'Oversight', roles: EVERYONE },
  { id: 'settings', label: 'Settings', icon: 'settings', group: 'Oversight', roles: [...EVERYONE, 'parent', 'student'] },
  { id: 'profile', label: 'My profile', icon: 'people', group: 'Oversight', roles: EVERYONE },
];
// The administrator sees every app. The principal or administrator can change which roles see which apps (Super admin → Permissions).
// Pages pinned in the left rail for each role. Everything else is still reachable from "All apps".
const PINS: Record<string, string[]> = {
  principal: ['home', 'desk', 'duties', 'staffroom', 'dutylog', 'people', 'attendance', 'hostel', 'passes'],
  vp: ['home', 'desk', 'duties', 'staffroom', 'dutylog', 'people', 'attendance', 'hostel', 'passes'],
  admin: ['home', 'desk', 'duties', 'staffroom', 'dutylog', 'people', 'attendance', 'hostel', 'passes'],
  schooladmin: ['home', 'desk', 'duties', 'staffroom', 'dutylog', 'people', 'attendance', 'hostel', 'passes'],
  office: ['home', 'desk', 'duties', 'staffroom', 'people', 'passes', 'requests', 'cards', 'returns'],
  nurse: ['home', 'desk', 'duties', 'staffroom', 'health', 'medical', 'people', 'emergency'],
  gate: ['home', 'desk', 'staffroom', 'passes', 'visitors', 'hostel', 'face'],
  teacher: ['home', 'desk', 'duties', 'staffroom', 'attendance', 'classroom', 'academics', 'timetable', 'people'],
  warden: ['home', 'desk', 'duties', 'staffroom', 'hostel', 'attendance', 'passes', 'people', 'health'],
  staff: ['home', 'desk', 'duties', 'staffroom', 'maintenance', 'staffhr'],
  parent: ['home', 'parent'],
  student: ['home', 'parent'],
  commissioner: ['home'],
};
export const isPinned = (role: string, id: string) => (PINS[role] ? PINS[role].includes(id) : !!APPS.find((a) => a.id === id)?.pin);
export const appsFor = (role: string, overrides?: Record<string, string[]>, personal?: string[]) =>
  (role === 'commissioner' ? APPS.filter((a) => ['home', 'settings', 'profile'].includes(a.id)) : role === 'admin' || role === 'schooladmin' ? APPS.filter((a) => a.id !== 'parent') : APPS.filter((a) => a.id === 'home' || (personal ? personal.includes(a.id) : (overrides?.[a.id] ?? a.roles).includes(role)) || (role === 'student' && a.id === 'attendance' && !!leaderRef.cls))).filter((a) => !demoRef.apps || demoRef.apps.includes(a.id)).map((a) => (role === 'student' && a.id === 'parent' ? { ...a, label: 'My page' } : a));

type Intent = { pack?: boolean; sel?: string; folder?: string; compose?: boolean; scan?: boolean; meal?: string; face?: 'enroll' | 'idtype'; deck?: boolean; assign?: boolean; import?: 'students' | 'staff' } | null;
type Nav = { app: string; intent: Intent; go: (app: string, intent?: Intent) => void; clearIntent: () => void };
const NavC = createContext<Nav>(null as any);
export const useNav = () => useContext(NavC);

export function NavProvider({ children }: { children: ReactNode }) {
  const [app, setApp] = useState('home');
  const [intent, setIntent] = useState<Intent>(null);
  useEffect(() => {
    const read = () => {
      const h = location.hash.replace('#', '');
      setApp(APPS.some((a) => a.id === h) ? h : 'home');
    };
    // First page of the app is always Home, so Back from any page returns here before leaving.
    try {
      const h = location.hash.replace('#', '');
      history.replaceState({ nivas: 1 }, '', '#home');
      if (h && h !== 'home' && APPS.some((a) => a.id === h)) history.pushState({ nivas: 1 }, '', '#' + h);
    } catch {}
    read();
    window.addEventListener('popstate', read);
    window.addEventListener('hashchange', read);
    return () => {
      window.removeEventListener('popstate', read);
      window.removeEventListener('hashchange', read);
    };
  }, []);
  const go = (a: string, i: Intent = null) => {
    setIntent(i);
    if (a === app) return setApp(a);
    setApp(a);
    try {
      history.pushState({ nivas: 1 }, '', '#' + a);
    } catch {}
  };
  return <NavC.Provider value={{ app, intent, go, clearIntent: () => setIntent(null) }}>{children}</NavC.Provider>;
}

function useBadges() {
  const { d, can, me } = useStore();
  const pendingPass = d.passes.filter((p) => p.status === 'Requested').length;
  const pendingLeave = d.leaves.filter((l) => l.status === 'Pending').length;
  const dutyWait = Object.values(d.duty).filter((x: any) => x.status === 'Submitted').length;
  const unread = d.notices.filter((n) => !n.reads.includes(me?.id)).length;
  return {
    desk: (can('approvePass') ? pendingPass : 0) + (can('approveLeave') ? pendingLeave : 0) + (can('ackDuty') ? dutyWait : 0) + unread,
    passes: pendingPass,
  } as Record<string, number>;
}

export default function Shell({ children }: { children: ReactNode }) {
  const { setOwnPassword, d, role, me, realMe, viewing, viewAs, toast, update, signedIn, online, setOnline, school, switchSchool, queue, syncNow, retryQueued, dropQueued, prefs, setPref, signOut } = useStore();
  const myApps = appsFor(role, (d as any).appOverrides, (d as any).userApps?.[me?.id]);
  const [sync, setSync] = useState(false);
  const { app, go } = useNav();
  const badges = useBadges();
  const [palette, setPalette] = useState(false);
  const [bell, setBell] = useState(false);
  const [acct, setAcct] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [more, setMore] = useState(false);
  const [fresh, setFresh] = useState(false);
  // Tell the person when a newer version has been published, so they can update without losing their place.
  useEffect(() => {
    const check = () => fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then((r) => r.json()).then((v) => { if (v?.build && v.build !== BUILD) setFresh(true); }).catch(() => {});
    const t = setInterval(check, 5 * 60 * 1000);
    const vis = () => { if (document.visibilityState === 'visible') check(); };
    document.addEventListener('visibilitychange', vis);
    check();
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', vis); };
  }, []);
  const applyUpdate = async () => { try { const r = await navigator.serviceWorker?.getRegistration(); await r?.update(); const ks = await caches.keys(); await Promise.all(ks.map((k) => caches.delete(k))); } catch {} location.reload(); };
  const myNotifs = d.notifs.filter((n: any) => !n.roles || n.roles.includes(role) || role === 'admin' || role === 'schooladmin');
  const unreadNotifs = myNotifs.filter((n) => !n.read).length;
  const L = (x: string) => tr(prefs.lang, x);
  const emg = (d as any).emergency?.active;

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((p) => !p);
      }
      if (e.key === 'Escape') {
        setPalette(false);
        setBell(false);
        setMore(false);
        setSync(false);
      }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);

  useEffect(() => { if (signedIn && role) countUse(role, app); }, [signedIn, role, app]);
  const current = APPS.find((a) => a.id === app);
  useEffect(() => {
    if (signedIn && !myApps.some((a) => a.id === app)) go(myApps.some((a) => a.id === prefs.start) ? prefs.start : myApps[0]?.id || 'home');
  }, [signedIn, role, app]);
  if (!signedIn) return <SignIn />;

  return (
    <div className="shell">
      <aside className="appbar" aria-label="Apps">
        <div className="brand-mark" title={d.school.name}>
          <BrandImg file="mark.png" alt="Nivas" />
        </div>
        {myApps.filter((a) => isPinned(role, a.id) || a.id === app).map((a) => (
          <button key={a.id} className={`appbtn ${app === a.id ? 'on' : ''}`} onClick={() => go(a.id)} title={L(a.label)} aria-label={a.label}>
            <Icon n={a.icon} s={21} />
            <span>{L(a.label)}</span>
            {badges[a.id] > 0 && <em>{badges[a.id]}</em>}
          </button>
        ))}
        <button className="appbtn" onClick={() => setMore(true)} title="All apps" aria-label="All apps">
          <Icon n="menu" s={21} />
          <span>{L('All apps')}</span>
        </button>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="tb-title">
            <span className="tb-app">{current ? L(current.label) : ''}</span>
            {realMe?.role === 'admin' ? <select id="school-switch" className="tb-school" aria-label="School" value={school} onChange={(e) => switchSchool(e.target.value)} style={{ background: 'transparent', border: 0, font: 'inherit', color: 'inherit', maxWidth: '100%' }}>{SCHOOLS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select> : <span className="tb-school">{role === 'commissioner' ? 'All Navodaya schools' : d.school.name}</span>}
          </div>
          <button className="searchbox" onClick={() => setPalette(true)}>
            <Icon n="search" s={17} />
            <span>{L('Search people, passes, pages')}</span>
            <kbd>Ctrl K</kbd>
          </button>
          <div className="tb-right">
            <span className="rolechip">{ROLES.find((r) => r.id === role)?.label}</span>
            <button className={`syncchip ${online ? '' : 'off'}`} onClick={() => setSync((v) => !v)} aria-label="Sync centre">
              <i />
              <span>{online ? (queue.length ? `Syncing ${queue.length}` : 'Online') : `Offline · ${queue.length} queued`}</span>
            </button>
            <button className="icon-btn bellbtn" onClick={() => setBell((b) => !b)} aria-label="Notifications">
              <Icon n="bell" s={20} />
              {unreadNotifs > 0 && <em>{unreadNotifs}</em>}
            </button>
            <div className="me-wrap">
              <button className="me" onClick={() => setAcct((v) => !v)} aria-haspopup="menu" aria-expanded={acct} title="Account">
                <Avatar name={me?.name} src={(me as any)?.dp} size={32} color={me?.house ? HOUSE_COLOR[me.house] : undefined} />
                <span className="me-t">
                  <b>{me?.name}</b>
                  <small>{me?.title}</small>
                </span>
              </button>
              {acct && (
                <>
                  <div className="scrim-clear" onClick={() => setAcct(false)} />
                  <div className="acct-menu" role="menu">
                    <div className="acct-id"><b>{me?.name}</b><small>{me?.login}</small></div>
                    <button role="menuitem" onClick={() => { setAcct(false); go('profile'); }}>My profile</button>
                    <button role="menuitem" onClick={() => { setAcct(false); go('settings'); }}>Settings</button>
                    <button role="menuitem" onClick={() => { setAcct(false); setHelpOpen(true); }}>Help and report a problem</button>
                    <div className="acct-lang" data-notr>{LANGS.map((l) => <button key={l.id} className={prefs.lang === l.id ? 'on' : ''} onClick={() => setPref('lang', l.id)}>{l.label}</button>)}</div>
                    <button role="menuitem" className="acct-out" onClick={() => { setAcct(false); signOut(); }}>Sign out</button>
                    <small className="acct-credit">Developed by Sidya.works</small>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>
        <IdleGuard />
        <DemoBanner />
        <Tour />
        {!['attendance', 'home', 'board', 'rfid', 'face'].includes(app) && <QuickFab />}
        {helpOpen && <HelpDialog onClose={() => setHelpOpen(false)} />}
        {fresh && <div className="upd-bar" role="status"><b>A new version of Nivas is ready.</b><span>Your work is saved. Update to get the latest features.</span><button className="btn btn-pri" onClick={applyUpdate}>Update now</button><button className="link" onClick={() => setFresh(false)}>Later</button></div>}
        {emg && <div className="emg-bar" role="alert"><b>{emg.kind} in progress</b><span>Started {fmtStamp(emg.at)}. Follow the plan and count your students.</span>{role !== 'parent' && role !== 'student' && <button className="btn" onClick={() => go('emergency')}>Open emergency page</button>}</div>}
        {!viewing && (d as any).mustChange?.[realMe?.id] && <SetPassword onSave={setOwnPassword} />}
        {viewing && (
          <div className="viewas" role="status">
            <span>Viewing as <b>{me?.name}</b> · {me?.title} · read-only</span>
            <button className="btn" onClick={() => { viewAs(null); go('admin'); }}>Back to my account</button>
          </div>
        )}
        <main className="content"><AppIntro app={app} />{children}</main>
      </div>

      <nav className="mobilebar" aria-label="Apps">
        {((role === 'parent' || role === 'student') ? (leaderRef.cls ? ['parent', 'attendance', 'settings'] : ['parent', 'settings']) : ['home', 'duties', 'staffroom', 'desk']).map((id) => {
          const a = APPS.find((x) => x.id === id)!;
          return (
            <button key={id} className={app === id ? 'on' : ''} onClick={() => go(id)}>
              <Icon n={a.icon} s={22} />
              <span>{role === 'student' && id === 'parent' ? 'My page' : a.label}</span>
              {badges[id] > 0 && <em>{badges[id]}</em>}
            </button>
          );
        })}
        <button className={more ? 'on' : ''} onClick={() => setMore(true)}>
          <Icon n="menu" s={22} />
          <span>All apps</span>
        </button>
      </nav>

      {more && (
        <div className="scrim" onClick={() => setMore(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-h">
              <b>All apps</b>
              <button className="icon-btn" onClick={() => setMore(false)} aria-label="Close">
                <Icon n="x" />
              </button>
            </div>
            <div className="launcher">
              {Array.from(new Set(myApps.map((a) => a.group))).map((g) => (
                <div key={g}>
                  <div className="fgroup-h" style={{ padding: '10px 14px 2px' }}>{L(g)}</div>
                  <div className="appgrid">
                    {myApps.filter((a) => a.group === g).map((a) => (
                      <button key={a.id} onClick={() => { go(a.id); setMore(false); }} className={app === a.id ? 'on' : ''}>
                        <Icon n={a.icon} s={24} />
                        <span>{L(a.label)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <InstallCard />
            </div>
          </div>
        </div>
      )}

      {bell && (
        <div className="scrim clear" onClick={() => setBell(false)}>
          <div className="flyout" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-h">
              <b>Notifications</b>
              <button className="link" onClick={() => update((x) => x.notifs.forEach((n) => (n.read = true)))}>
                Mark all read
              </button>
            </div>
            <div className="notif-list">
              {myNotifs.slice(0, 20).map((n) => (
                <div key={n.id} className={`notif ${n.read ? '' : 'unread'}`}>
                  <i />
                  <div>
                    <p>{n.text}</p>
                    <small>{fmtStamp(n.at)}</small>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {sync && (
        <div className="scrim clear" onClick={() => setSync(false)}>
          <div className="flyout" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-h">
              <b>Sync centre</b>
              <Chip tone={online ? 'ok' : 'warn'}>{online ? 'Online' : 'Offline'}</Chip>
            </div>
            <div className="pad" style={{ display: 'grid', gap: 12 }}>
              <p className="muted" style={{ fontSize: 14 }}>Changes made without a connection wait here and are sent in order when the connection returns. Try it: go offline, mark a check-in, come back online.</p>
              <div className="toolrow">
                <button className="btn" onClick={() => setOnline(!online)}>{online ? 'Simulate offline' : 'Go back online'}</button>
                <button className="btn btn-pri" disabled={!online || !queue.length} onClick={syncNow}>Sync now</button>
              </div>
              {queue.length === 0 ? <p className="muted" style={{ fontSize: 14 }}>Nothing waiting. Everything is saved.</p> : (
                <ul className="agenda">
                  {queue.map((q) => (
                    <li key={q.id} style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}>
                      <span className="ab"><b style={{ fontWeight: 500 }}>{q.what}</b><small>{q.area} · {fmtStamp(q.at)}</small></span>
                      <span className="toolrow" style={{ gap: 6 }}>
                        <Chip tone={q.tries ? 'bad' : 'warn'}>{q.tries ? `Failed ×${q.tries}` : 'Queued'}</Chip>
                        <button className="btn" style={{ height: 30, padding: '0 10px', fontSize: 13 }} onClick={() => retryQueued(q.id)}>Retry</button>
                        <button className="btn" style={{ height: 30, padding: '0 10px', fontSize: 13 }} title="Remove from the outbox. The change stays on this device only." onClick={() => dropQueued(q.id)}>Discard</button>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {palette && <Palette onClose={() => setPalette(false)} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

function Palette({ onClose }: { onClose: () => void }) {
  const { d, role, can, me } = useStore();
  const { go } = useNav();
  const [q, setQ] = useState('');
  const [hi, setHi] = useState(0);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.focus(), []);
  const allowed = appsFor(role, (d as any).appOverrides, (d as any).userApps?.[me?.id]);
  const res = useMemo(() => {
    const s = q.trim().toLowerCase();
    const has = (id: string) => allowed.some((a: any) => a.id === id);
    const actions = [
      has('duties') && { k: 'a-myduty', icon: 'shield', label: 'My duties today', sub: 'Action', run: () => go('duties', { folder: 'mine' }) },
      has('duties') && can('assignTasks') && { k: 'a-assign', icon: 'plus', label: 'Assign a duty', sub: 'Action', run: () => go('duties', { assign: true, folder: 'today' }) },
      has('hostel') && { k: 'a-roll', icon: 'hostel', label: 'Start roll call (scan cards)', sub: 'Action', run: () => go('hostel', { scan: true }) },
      has('passes') && can('requestPass') && { k: 'a-pass', icon: 'passes', label: 'New campus pass', sub: 'Action', run: () => go('passes', { compose: true }) },
      has('attendance') && { k: 'a-att', icon: 'attendance', label: 'Mark class attendance', sub: 'Action', run: () => go('attendance') },
      has('dining') && can('dining') && { k: 'a-meal', icon: 'card', label: 'Scan cards at the mess counter', sub: 'Action', run: () => go('dining', { meal: new Date().getHours() < 10 ? 'breakfast' : new Date().getHours() < 15 ? 'lunch' : new Date().getHours() < 18 ? 'snacks' : 'dinner' }) },
      has('staffroom') && { k: 'a-post', icon: 'people', label: 'Post in the staff room', sub: 'Action', run: () => go('staffroom') },
      has('desk') && can('notices') && { k: 'a-notice', icon: 'bell', label: 'Write a notice', sub: 'Action', run: () => go('desk', { compose: true, folder: 'notices' }) },
      has('people') && can('editPeople') && { k: 'a-import', icon: 'people', label: 'Import students from Excel', sub: 'Action', run: () => go('people', { import: 'students', folder: 'students' }) },
      has('dutylog') && { k: 'a-mod', icon: 'dutylog', label: "Open today's MOD register", sub: 'Action', run: () => go('dutylog') },
    ].filter(Boolean).filter((a: any) => !s || a.label.toLowerCase().includes(s)) as any[];
    const apps = APPS.filter((a) => has(a.id) && (!s || a.label.toLowerCase().includes(s))).map((a) => ({ k: 'app-' + a.id, icon: a.icon, label: a.label, sub: 'Open app', run: () => go(a.id) }));
    if (!s || role === 'parent' || role === 'student' || demoRef.apps) return [...actions.slice(0, 6), ...apps];
    const seeStudents = has('people');
    const stu = seeStudents ? d.students.filter((x) => (x.name + ' ' + x.id + ' ' + x.cls).toLowerCase().includes(s)).slice(0, 6).map((x) => ({ k: x.id, icon: 'people', label: x.name, sub: `Student · ${x.id} · Grade ${x.cls} · ${x.house}`, run: () => go('people', { sel: x.id, folder: 'students' }) })) : [];
    const emp = d.staff.filter((x) => (x.name + ' ' + x.login + ' ' + x.title).toLowerCase().includes(s)).slice(0, 5).map((x) => ({ k: x.id, icon: 'card', label: x.name, sub: `Staff · ${x.login} · ${x.title}`, run: () => go(has('people') ? 'people' : 'staffroom', has('people') ? { sel: x.id, folder: 'staff' } : undefined) }));
    const pas = has('passes') ? d.passes.filter((p) => p.id.toLowerCase().includes(s)).slice(0, 3).map((p) => ({ k: p.id, icon: 'passes', label: p.id, sub: `Campus pass · ${p.status}`, run: () => go('passes', { sel: p.id, folder: 'all' }) })) : [];
    const dut = has('duties') ? d.duties.filter((x) => (x.id + ' ' + x.title).toLowerCase().includes(s) && x.date === today()).slice(0, 4).map((x) => ({ k: x.id, icon: 'shield', label: x.title, sub: `Duty today · ${x.start}–${x.end}`, run: () => go('duties', { sel: x.id, folder: 'today' }) })) : [];
    return [...actions, ...apps, ...stu, ...emp, ...pas, ...dut];
  }, [q, d, role]);
  useEffect(() => setHi(0), [q]);
  const pick = (r: any) => { r.run(); onClose(); };
  return (
    <div className="scrim" onClick={onClose}>
      <div className="palette" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Search">
        <div className="pal-in">
          <Icon n="search" s={18} />
          <input
            ref={ref}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={`Search or type an action, ${me?.name?.split(' ').slice(-1)[0] || ''}`}
            aria-label="Search or run an action"
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(h + 1, res.length - 1)); }
              if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)); }
              if (e.key === 'Enter' && res[hi]) pick(res[hi]);
            }}
          />
        </div>
        <div className="pal-res">
          {res.length === 0 && <p className="muted pad">No matches.</p>}
          {res.map((r: any, i: number) => (
            <Fragment key={r.k}>
              {(i === 0 || res[i - 1].sub === 'Action') && r.sub !== 'Action' && i > 0 && <div className="pal-sep">Apps and records</div>}
              {i === 0 && r.sub === 'Action' && <div className="pal-sep">Quick actions</div>}
              <button className={i === hi ? 'on' : ''} onMouseEnter={() => setHi(i)} onClick={() => pick(r)}>
                <Icon n={r.icon} s={18} />
                <span>
                  <b>{r.label}</b>
                  <small>{r.sub}</small>
                </span>
                {i === hi && <kbd>Enter</kbd>}
              </button>
            </Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}

function SetPassword({ onSave }: { onSave: (pw: string) => void }) {
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [show, setShow] = useState(false);
  const err = a && a.length < 8 ? 'Use at least 8 characters.' : a === '123456' ? 'Choose something other than the common password.' : b && a !== b ? 'The two passwords do not match.' : '';
  return (
    <div className="scrim" style={{ zIndex: 90 }}>
      <form className="palette" style={{ width: 'min(420px, 100%)' }} role="dialog" aria-label="Set your password" onSubmit={(e) => { e.preventDefault(); if (!err && a && a === b) onSave(a); }}>
        <div className="sheet-h"><b>Set your own password</b></div>
        <div className="pad" style={{ display: 'grid', gap: 10 }}>
          <p className="muted" style={{ fontSize: 14 }}>The administrator asked everyone to choose a personal password. You will use it from now on.</p>
          <input className="input" type={show ? 'text' : 'password'} autoComplete="new-password" placeholder="New password (8+ characters)" value={a} onChange={(e) => setA(e.target.value)} aria-label="New password" autoFocus />
          <input className="input" type={show ? 'text' : 'password'} autoComplete="new-password" placeholder="Type it again" value={b} onChange={(e) => setB(e.target.value)} aria-label="Confirm password" />
          <label style={{ fontSize: 13.5, display: 'flex', gap: 8 }}><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show passwords</label>
          {err && <p style={{ color: 'var(--bad)', fontSize: 14 }}>{err}</p>}
          <button className="btn btn-pri" disabled={!a || !!err || a !== b}>Save password</button>
        </div>
      </form>
    </div>
  );
}
