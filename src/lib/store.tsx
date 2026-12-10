'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from 'react';
import { makeSeed, Data, Role, PERMS, nowStamp, today } from './data';

const KEY = 'nivas-sample-v2';

type Ctx = {
  d: Data;
  role: Role;
  setRole: (r: Role) => void;
  me: any;
  can: (perm: string) => boolean;
  update: (fn: (d: Data) => void, log?: { area: string; what: string }) => void;
  notify: (text: string) => void;
  reset: () => void;
  toast: string;
  showToast: (t: string) => void;
  // helpers
  signedIn: boolean;
  signIn: (role: Role, school: string) => void;
  signOut: () => void;
  online: boolean;
  setOnline: (v: boolean) => void;
  queue: any[];
  syncNow: () => void;
  stu: (id: string) => any;
  emp: (id: string) => any;
  activeStudents: any[];
  status: (sid: string) => { label: string; tone: string };
  unaccounted: () => any[];
};

const C = createContext<Ctx>(null as any);
const onlineRef = { online: true };
export const useStore = () => useContext(C);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [d, setD] = useState<Data>(() => makeSeed());
  const [role, setRoleState] = useState<Role>('principal');
  const [toast, setToast] = useState('');
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [online, setOnlineState] = useState(true);
  const [queue, setQueue] = useState<any[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.v === 2) setD(parsed);
      }
      const r = localStorage.getItem(KEY + ':role') as Role | null;
      if (r) setRoleState(r);
      if (localStorage.getItem(KEY + ':in') === '1') setSignedIn(true);
    } catch {}
    setReady(true);
  }, []);

  const persist = (next: Data) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {}
  };

  const setRole = (r: Role) => {
    setRoleState(r);
    try {
      localStorage.setItem(KEY + ':role', r);
    } catch {}
  };

  const me = useMemo(() => d.staff.find((e) => e.id === d.roleUser[role]), [d, role]);

  const update = useCallback(
    (fn: (d: Data) => void, log?: { area: string; what: string }) => {
      setD((prev) => {
        const next = structuredClone(prev);
        fn(next);
        if (log) next.audit.unshift({ at: nowStamp(), by: next.roleUser[role], role, ...log });
        if (log && !onlineRef.online) setQueue((q) => [{ id: Date.now() + Math.random(), at: nowStamp(), ...log, tries: 0 }, ...q]);
        persist(next);
        return next;
      });
    },
    [role],
  );

  onlineRef.online = online;
  const setOnline = (v: boolean) => { setOnlineState(v); if (v) setTimeout(() => setQueue([]), 1200); };
  const syncNow = () => { if (online) setQueue([]); };
  const signIn = (r: Role, school: string) => {
    setRole(r);
    setSignedIn(true);
    try { localStorage.setItem(KEY + ':in', '1'); } catch {}
  };
  const signOut = () => { setSignedIn(false); try { localStorage.removeItem(KEY + ':in'); } catch {} };

  const notify = (text: string) =>
    update((x) => {
      x.notifs.unshift({ id: 'N' + Date.now(), at: nowStamp(), text, read: false });
    });

  const showToast = (t: string) => {
    setToast(t);
    window.clearTimeout((window as any).__nt);
    (window as any).__nt = window.setTimeout(() => setToast(''), 2600);
  };

  const reset = () => {
    const fresh = makeSeed();
    setD(fresh);
    persist(fresh);
  };

  const stuMap = useMemo(() => new Map(d.students.map((s) => [s.id, s])), [d.students]);
  const empMap = useMemo(() => new Map(d.staff.map((s) => [s.id, s])), [d.staff]);
  const activeStudents = useMemo(() => d.students.filter((s) => s.status === 'Active'), [d.students]);

  const status = (sid: string) => {
    const T = today();
    if (d.passes.some((p) => p.sid === sid && p.status === 'Out')) return { label: 'Off campus', tone: 'warn' };
    if (d.health.some((h) => h.sid === sid && !h.out)) return { label: 'Health room', tone: 'info' };
    const s = stuMap.get(sid);
    const rec = s && d.att[`${s.cls}|${T}`];
    if (rec?.marks?.[sid] === 'A') return { label: 'Absent', tone: 'bad' };
    if (rec?.marks?.[sid] === 'L') return { label: 'Late', tone: 'warn' };
    if (rec?.marks?.[sid] === 'P') return { label: 'In class', tone: 'ok' };
    return { label: 'On campus', tone: 'muted' };
  };

  const unaccounted = () => {
    const T = today();
    const out = new Set(d.passes.filter((p) => p.status === 'Out').map((p) => p.sid));
    const sick = new Set(d.health.filter((h) => !h.out).map((h) => h.sid));
    const res: any[] = [];
    ['Amber', 'Teal', 'Indigo', 'Coral'].forEach((h) => {
      const last = d.checkins.filter((c) => c.date === T && c.house === h && c.status === 'closed').slice(-1)[0];
      if (!last) return;
      Object.entries(last.marks).forEach(([sid, m]) => {
        if (m === 'M' && !out.has(sid) && !sick.has(sid)) res.push({ ...stuMap.get(sid), session: last.session });
      });
    });
    return res;
  };

  const value: Ctx = {
    d, role, setRole, me,
    can: (p) => !!PERMS[p]?.roles.includes(role),
    update, notify, reset, toast, showToast,
    signedIn, signIn, signOut, online, setOnline, queue, syncNow,
    stu: (id) => stuMap.get(id),
    emp: (id) => empMap.get(id),
    activeStudents, status, unaccounted,
  };
  if (!ready)
    return (
      <div style={{ height: '100%', display: 'grid', placeItems: 'center', color: 'var(--ink-2)', fontFamily: 'var(--text)' }}>
        Loading Nivas…
      </div>
    );
  return <C.Provider value={value}>{children}</C.Provider>;
}
