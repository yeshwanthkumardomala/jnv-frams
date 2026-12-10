'use client';
import { createContext, ReactNode, useContext, useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon';
import { Avatar } from './ui';
import { useStore } from '@/lib/store';
import { ROLES, Role, fmtStamp, HOUSE_COLOR } from '@/lib/data';

export const APPS = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'desk', label: 'Desk', icon: 'desk' },
  { id: 'calendar', label: 'Calendar', icon: 'calendar' },
  { id: 'people', label: 'People', icon: 'people' },
  { id: 'attendance', label: 'Attendance', icon: 'attendance' },
  { id: 'hostel', label: 'Hostel', icon: 'hostel' },
  { id: 'passes', label: 'Passes', icon: 'passes' },
  { id: 'health', label: 'Health', icon: 'health' },
  { id: 'dutylog', label: 'Duty log', icon: 'dutylog' },
  { id: 'reports', label: 'Reports', icon: 'reports' },
  { id: 'audit', label: 'Audit', icon: 'audit' },
  { id: 'labs', label: 'Upcoming', icon: 'labs' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

type Intent = { sel?: string; folder?: string; compose?: boolean } | null;
type Nav = { app: string; intent: Intent; go: (app: string, intent?: Intent) => void; clearIntent: () => void };
const NavC = createContext<Nav>(null as any);
export const useNav = () => useContext(NavC);

export function NavProvider({ children }: { children: ReactNode }) {
  const [app, setApp] = useState('home');
  const [intent, setIntent] = useState<Intent>(null);
  useEffect(() => {
    const read = () => {
      const h = location.hash.replace('#', '');
      if (APPS.some((a) => a.id === h)) setApp(h);
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  const go = (a: string, i: Intent = null) => {
    setApp(a);
    setIntent(i);
    try {
      history.replaceState(null, '', '#' + a);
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
  const { d, role, setRole, me, toast, update } = useStore();
  const { app, go } = useNav();
  const badges = useBadges();
  const [palette, setPalette] = useState(false);
  const [bell, setBell] = useState(false);
  const [more, setMore] = useState(false);
  const unreadNotifs = d.notifs.filter((n) => !n.read).length;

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
      }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);

  const current = APPS.find((a) => a.id === app);

  return (
    <div className="shell">
      <aside className="appbar" aria-label="Apps">
        <div className="brand-mark" title={d.school.name}>
          <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
            <rect width="32" height="32" rx="9" fill="var(--brand)" />
            <path d="M8 23V10l8 8V10M24 9v14" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        {APPS.map((a) => (
          <button key={a.id} className={`appbtn ${app === a.id ? 'on' : ''}`} onClick={() => go(a.id)} title={a.label} aria-label={a.label}>
            <Icon n={a.icon} s={21} />
            <span>{a.label}</span>
            {badges[a.id] > 0 && <em>{badges[a.id]}</em>}
          </button>
        ))}
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="tb-title">
            <span className="tb-app">{current?.label}</span>
            <span className="tb-school">{d.school.name} · Sample data</span>
          </div>
          <button className="searchbox" onClick={() => setPalette(true)}>
            <Icon n="search" s={17} />
            <span>Search people, passes, pages</span>
            <kbd>Ctrl K</kbd>
          </button>
          <div className="tb-right">
            <label className="rolesel" title="Preview the app as a different role">
              <span className="sr">View as</span>
              <select value={role} onChange={(e) => setRole(e.target.value as Role)} aria-label="View as role">
                {ROLES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </label>
            <button className="icon-btn bellbtn" onClick={() => setBell((b) => !b)} aria-label="Notifications">
              <Icon n="bell" s={20} />
              {unreadNotifs > 0 && <em>{unreadNotifs}</em>}
            </button>
            <span className="me">
              <Avatar name={me?.name} size={32} color={me?.house ? HOUSE_COLOR[me.house] : undefined} />
              <span className="me-t">
                <b>{me?.name}</b>
                <small>{me?.title}</small>
              </span>
            </span>
          </div>
        </header>
        <main className="content">{children}</main>
      </div>

      <nav className="mobilebar" aria-label="Apps">
        {['home', 'desk', 'passes', 'hostel'].map((id) => {
          const a = APPS.find((x) => x.id === id)!;
          return (
            <button key={id} className={app === id ? 'on' : ''} onClick={() => go(id)}>
              <Icon n={a.icon} s={22} />
              <span>{a.label}</span>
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
            <div className="appgrid">
              {APPS.map((a) => (
                <button key={a.id} onClick={() => { go(a.id); setMore(false); }} className={app === a.id ? 'on' : ''}>
                  <Icon n={a.icon} s={24} />
                  <span>{a.label}</span>
                </button>
              ))}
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
              {d.notifs.slice(0, 20).map((n) => (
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

      {palette && <Palette onClose={() => setPalette(false)} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

function Palette({ onClose }: { onClose: () => void }) {
  const { d } = useStore();
  const { go } = useNav();
  const [q, setQ] = useState('');
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.focus(), []);
  const res = useMemo(() => {
    const s = q.trim().toLowerCase();
    const apps = APPS.filter((a) => !s || a.label.toLowerCase().includes(s)).map((a) => ({ k: 'app-' + a.id, icon: a.icon, label: a.label, sub: 'Open app', run: () => go(a.id) }));
    if (!s) return apps;
    const stu = d.students.filter((x) => (x.name + ' ' + x.id).toLowerCase().includes(s)).slice(0, 6).map((x) => ({ k: x.id, icon: 'people', label: x.name, sub: `Student · ${x.id} · Grade ${x.cls}`, run: () => go('people', { sel: x.id, folder: 'students' }) }));
    const emp = d.staff.filter((x) => (x.name + ' ' + x.id + ' ' + x.title).toLowerCase().includes(s)).slice(0, 4).map((x) => ({ k: x.id, icon: 'card', label: x.name, sub: `Staff · ${x.title}`, run: () => go('people', { sel: x.id, folder: 'staff' }) }));
    const pas = d.passes.filter((p) => p.id.toLowerCase().includes(s)).slice(0, 3).map((p) => ({ k: p.id, icon: 'passes', label: p.id, sub: `Campus pass · ${p.status}`, run: () => go('passes', { sel: p.id, folder: 'all' }) }));
    return [...apps, ...stu, ...emp, ...pas];
  }, [q, d]);
  return (
    <div className="scrim" onClick={onClose}>
      <div className="palette" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Search">
        <div className="pal-in">
          <Icon n="search" s={18} />
          <input
            ref={ref}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search people, passes or apps"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && res[0]) {
                res[0].run();
                onClose();
              }
            }}
          />
        </div>
        <div className="pal-res">
          {res.length === 0 && <p className="muted pad">No matches.</p>}
          {res.map((r) => (
            <button key={r.k} onClick={() => { r.run(); onClose(); }}>
              <Icon n={r.icon} s={18} />
              <span>
                <b>{r.label}</b>
                <small>{r.sub}</small>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
