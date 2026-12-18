'use client';
import { idbGet, idbSet, keepStorage } from './idb';
import { dueReports, deliverDue, summaryDue, makeDueSummaries, isLeader } from '@/lib/attreport';
import * as cl from './cloud';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, ReactNode } from 'react';
import { makeSeed, Data, Role, PERMS, nowStamp, today, studentAccounts } from './data';
import { sha256 } from './sha256';
import { getSchool, setSchool, dataKey, schoolOfLogin, withSchool, SCHOOLS } from './schools';
import { totalsOf, sameTotals } from './stats';
import { checkPass } from './preview';

const KEY = 'nivas-jnvrr-v6';

type Ctx = {
  d: Data;
  role: Role;
  setRole: (r: Role) => void;
  me: any;
  can: (perm: string) => boolean;
  update: (fn: (d: Data) => void, log?: { area: string; what: string }) => void;
  notify: (text: string, roles?: string[]) => void;
  reset: () => void;
  toast: string;
  showToast: (t: string) => void;
  // helpers
  signedIn: boolean;
  demo: boolean; demoSignIn: (role: string) => void;
  preview: { code: string; label: string; exp: number } | null; previewSignIn: (role: string, code: string, label: string, exp: number) => void;
  cloud: { on: boolean; guest: boolean; profile: any; status: string; last: string; pending: number; error: string };
  cloudSignIn: (login: string, password: string) => Promise<string>;
  cloudSync: () => Promise<void>;
  cloudMfa: (code: string) => Promise<string>;
  locked: boolean;
  unlock: (pw: string) => Promise<string>;
  signIn: (login: string, password: string, remember?: boolean) => string;
  school: string; switchSchool: (id: string, data?: any) => void; schoolData: (id: string) => any;
  prefs: Prefs;
  attest: (pw: string) => boolean;
  setPref: (k: keyof Prefs, v: any) => void;
  signOut: () => void;
  online: boolean;
  setOnline: (v: boolean) => void;
  queue: any[];
  syncNow: () => void;
  retryQueued: (id: number) => void;
  dropQueued: (id: number) => void;
  stu: (id: string) => any;
  emp: (id: string) => any;
  activeStudents: any[];
  status: (sid: string) => { label: string; tone: string };
  unaccounted: () => any[];
  // accounts and administration
  realMe: any;
  viewing: boolean;
  viewAs: (id: string | null) => void;
  setOwnPassword: (pw: string) => void;
  hasOwnPassword: (id: string) => boolean;
};

export const leaderRef = { cls: '' };
export type Prefs = { theme: 'system' | 'light' | 'dark'; accent: string; size: 'sm' | 'md' | 'lg'; density: 'comfortable' | 'compact'; motion: boolean; toasts: boolean; start: string; sound: boolean; lang: 'en' | 'te' | 'hi'; quiet: boolean; qFrom: string; qTo: string; custom: string };
const DEFAULT_PREFS: Prefs = { theme: 'system', accent: 'sunset', size: 'md', density: 'comfortable', motion: true, toasts: true, start: 'home', sound: false, lang: 'en', custom: '#d9480f', quiet: false, qFrom: '21:30', qTo: '06:00' };
// Demo only: one shared password for every account. The real backend must force each person to set their own at first sign-in.
const DEMO_PASSWORD = '123456';
const C = createContext<Ctx>(null as any);
const onlineRef = { online: true };
const prefsRef = { toasts: true };
const quietRef = { on: false, from: '21:30', to: '06:00' };
const inQuiet = () => { if (!quietRef.on) return false; const n = new Date(); const t = n.getHours() * 60 + n.getMinutes(); const m = (s: string) => +s.slice(0, 2) * 60 + +s.slice(3, 5); const a = m(quietRef.from), b = m(quietRef.to); return a <= b ? t >= a && t < b : t >= a || t < b; };
export const useStore = () => useContext(C);

export const demoRef = { on: false, apps: null as string[] | null };
// Demo shows only a few pages per role, and only a small slice of the sample data.
const DEMO_APPS: Record<string, string[]> = {
  parent: ['parent', 'profile'], student: ['parent', 'profile'], teacher: ['home', 'board', 'attendance', 'achievements', 'profile'], warden: ['home', 'hostel', 'passes', 'profile'],
  office: ['home', 'passes', 'people', 'profile'], nurse: ['home', 'health', 'profile'], gate: ['home', 'passes', 'profile'],
  staff: ['home', 'duties', 'staffroom', 'profile'], principal: ['home', 'passes', 'reports', 'people', 'profile'],
};
function trimForDemo(d: any, role: string): any {
  const x = structuredClone(d);
  const u = [...x.staff, ...(x.guardians || [])].find((e: any) => e.id === x.roleUser[role]);
  const keep = new Set<string>([u?.classOf, x.students.find((s: any) => s.id === u?.sid)?.cls, '9A', '6A'].filter(Boolean));
  x.students = x.students.filter((s: any) => keep.has(s.cls));
  const ids = new Set(x.students.map((s: any) => s.id));
  if (x.guardians) x.guardians = x.guardians.filter((g: any) => ids.has(g.sid));
  ['passes', 'health', 'pocketTx', 'complaints', 'safeguard', 'achievements'].forEach((k) => { if (Array.isArray(x[k])) x[k] = x[k].filter((r: any) => !r.sid || ids.has(r.sid)); });
  if (x.att) Object.keys(x.att).forEach((k) => { if (!keep.has(k.split('|')[0])) delete x.att[k]; });
  x.passwords = {}; x.audit = []; x.helpReports = []; x.changeReqs = [];
  return x;
}
export function StoreProvider({ children }: { children: ReactNode }) {
  const [d, setD] = useState<Data>(() => makeSeed());
  const [userId, setUserId] = useState<string>('EM001');
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [toast, setToast] = useState('');
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [demo, setDemo] = useState(false);
  demoRef.on = demo;
  const [online, setOnlineState] = useState(true);
  const [queue, setQueue] = useState<any[]>([]);
  // Follow the real connection, so a phone that loses signal says so and keeps saving on the device.
  useEffect(() => { const off = () => setOnlineState(false); const on = () => setOnlineState(true); if (typeof navigator !== 'undefined' && navigator.onLine === false) off(); window.addEventListener('offline', off); window.addEventListener('online', on); return () => { window.removeEventListener('offline', off); window.removeEventListener('online', on); }; }, []);
  // Each school keeps its own data on this device. The other schools' data is loaded so a sign-in to another school is instant.
  const [school, setSchoolState] = useState(getSchool());
  const othersRef = useRef<Record<string, any>>({});
  const seedMemo = useRef<Record<string, any>>({});
  const schoolData = (id: string) => (id === getSchool() ? dRef.current : othersRef.current[id] ? { ...makeSeed(id), ...othersRef.current[id] } : (seedMemo.current[id] ||= makeSeed(id)));
  const switchSchool = (id: string, data?: any) => {
    if (id === getSchool() || !SCHOOLS.some((x) => x.id === id)) return null;
    const prev = dRef.current; othersRef.current[getSchool()] = prev; idbSet(dataKey(), JSON.stringify(prev));
    const next = data || (othersRef.current[id] ? { ...makeSeed(id), ...othersRef.current[id] } : makeSeed(id));
    setSchool(id); setSchoolState(id); cl.setCloudSchool(id, cloudAll.current); setD(next); dRef.current = next;
    return next;
  };
  const cloudAll = useRef(false);

  useEffect(() => {
    (async () => {
      try {
        cl.setCloudSchool(getSchool());
        for (const sc of SCHOOLS) if (sc.id !== getSchool()) { const o = await idbGet(dataKey(sc.id)); if (o) { try { othersRef.current[sc.id] = JSON.parse(o); } catch {} } }
        const raw = (await idbGet(dataKey())) || (getSchool() === 'rr' ? localStorage.getItem(KEY) : null);
        if (raw) { const parsed = JSON.parse(raw); if (parsed?.v === 6) setD({ ...makeSeed(), ...parsed }); }
        const u = localStorage.getItem(KEY + ':user') || sessionStorage.getItem(KEY + ':user');
        if (u) { setUserId(u); setSignedIn(true); }
        const pr = localStorage.getItem('nivas-prefs');
        if (pr) setPrefs({ ...DEFAULT_PREFS, ...JSON.parse(pr) });
        keepStorage();
        const { data } = await cl.client().auth.getSession();
        if (data.session) await attach(data.session.user.id);
      } catch {}
      setReady(true);
    })();
  }, []);

  const showToastRef: { fn?: (m: string) => void } = (globalThis as any).__nivasToast ||= {};
  const saveTimer = useRef<any>(null);
  const persist = (next: Data) => {
    if (demoRef.on) return;
    clearTimeout(saveTimer.current);
    const sk = dataKey();
    saveTimer.current = setTimeout(async () => {
      const txt = JSON.stringify(next);
      if (await idbSet(sk, txt)) { try { localStorage.removeItem(KEY); } catch {} return; }
      try { localStorage.setItem(KEY, txt); } catch { showToastRef.fn?.('This device is out of space. Free some space; recent changes may not survive a reload.'); }
    }, 400);
  };

  // ---- Cloud (Supabase) ----
  const [cloud, setCloud] = useState({ on: false, guest: false, profile: null as any, status: 'off', last: '', pending: 0, error: '' });
  const dRef = useRef(d); dRef.current = d;
  const attach = async (uid: string) => {
    const { data: p } = await cl.client().from('profiles').select('*').eq('id', uid).single();
    if (!p || p.status !== 'Active') { await cl.client().auth.signOut(); throw new Error(p ? 'This account is locked or closed.' : 'No profile for this account yet. Ask the Super admin.'); }
    const guest = p.role === 'guest';
    // Everyone except the developer works inside their own school; the commissioner reads every school's totals.
    cloudAll.current = p.role === 'commissioner';
    if (p.role !== 'admin' && p.school_id && p.school_id !== getSchool()) switchSchool(p.school_id);
    cl.setCloudSchool(getSchool(), cloudAll.current);
    const poolNow: any[] = [...dRef.current.staff, ...((dRef.current as any).guardians || []), ...studentAccounts(dRef.current.students)];
    const local = poolNow.find((e) => e.id === p.ref_id) || poolNow.find((e) => e.login?.toLowerCase() === String(p.login).toLowerCase());
    const id = local?.id || (dRef.current.roleUser as any)[p.role] || 'EM001';
    setUserId(id); setViewId(null); setSignedIn(true);
    try { localStorage.setItem(KEY + ':user', id); } catch {}
    setCloud((c) => ({ ...c, on: true, guest, profile: p, status: 'idle' }));
    if (!guest) setTimeout(() => syncAll(), 50);
  };
  const syncAll = async () => {
    if (demoRef.on || !onlineRef.online) return;
    setCloud((c) => ({ ...c, status: 'syncing' }));
    const got = await cl.pull(dRef.current);
    if (got.error) return setCloud((c) => ({ ...c, status: 'error', error: got.error! }));
    if (got.n) { setD(got.next); dRef.current = got.next; persist(got.next); }
    if (roleRef.current === 'commissioner') return setCloud((c) => ({ ...c, status: 'ok', error: '', pending: 0, last: new Date().toLocaleTimeString() }));
    const sent = await cl.push(dRef.current);
    setCloud((c) => ({ ...c, status: sent.error ? 'error' : 'ok', error: sent.error || '', pending: sent.pending, last: new Date().toLocaleTimeString() }));
  };
  const cloudSignIn = async (login: string, password: string) => {
    if (!onlineRef.online) return 'You are offline. Connect once to sign in with a cloud account.';
    const { data, error } = await cl.client().auth.signInWithPassword({ email: cl.emailOf(login), password });
    if (error || !data.user) { const m = error?.message || ''; return /too many wrong passwords/i.test(m) ? m : /banned|locked/i.test(m) ? 'This account is locked or closed.' : 'Wrong ID or password.'; }
    const aal = await cl.client().auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal.data?.nextLevel === 'aal2' && aal.data.currentLevel !== 'aal2') return 'MFA';
    try { await attach(data.user.id); } catch (e: any) { return e.message; }
    return '';
  };
  const [locked, setLocked] = useState(false);
  useEffect(() => {
    if (!cloud.on || demo || !signedIn) { setLocked(false); return; }
    let t: any; const arm = () => { clearTimeout(t); t = setTimeout(() => setLocked(true), 10 * 60 * 1000); };
    const ev = ['pointerdown', 'keydown', 'touchstart']; ev.forEach((e) => window.addEventListener(e, arm, { passive: true })); arm();
    return () => { clearTimeout(t); ev.forEach((e) => window.removeEventListener(e, arm)); };
  }, [cloud.on, demo, signedIn]);
  const unlock = async (pw: string) => {
    if (!navigator.onLine) return 'Connect to the internet to unlock.';
    const { error } = await cl.client().auth.signInWithPassword({ email: cl.emailOf(cloud.profile?.login || ''), password: pw });
    if (error) return /too many wrong passwords/i.test(error.message || '') ? error.message : 'Wrong password.';
    setLocked(false); return '';
  };
  const cloudMfa = async (code: string) => {
    const c = cl.client(); const f = await c.auth.mfa.listFactors(); const fac = f.data?.totp?.[0];
    if (!fac) return 'No 2-step factor found.';
    const r = await c.auth.mfa.challengeAndVerify({ factorId: fac.id, code: code.trim() });
    if (r.error) return 'That code is not right.';
    const { data } = await c.auth.getUser(); try { await attach(data.user!.id); } catch (e: any) { return e.message; }
    return '';
  };
  // push soon after any change; pull on a timer and when the app comes back online
  const roleRef = useRef('');
  useEffect(() => { const i = setInterval(() => { if (roleRef.current && isLeader(roleRef.current) && summaryDue(dRef.current)) update((x: any) => { makeDueSummaries(x); }, { area: 'Attendance', what: 'Whole-school attendance report made' }); }, 45000); return () => clearInterval(i); }, []);
  useEffect(() => { const i = setInterval(() => { if (dueReports(dRef.current)) update((x: any) => deliverDue(x), { area: 'Attendance', what: 'Attendance reports delivered' }); }, 30000); return () => clearInterval(i); }, []);
  useEffect(() => { if (!cloud.on || cloud.guest || cloud.profile?.role === 'commissioner') return; const t = setTimeout(() => cl.push(d).then((r) => setCloud((c) => ({ ...c, pending: r.pending, error: r.error || '', status: r.error ? 'error' : 'ok', last: new Date().toLocaleTimeString() }))).catch(() => {}), 2500); return () => clearTimeout(t); }, [d, cloud.on, cloud.guest]);
  useEffect(() => { if (!cloud.on || cloud.guest) return; const i = setInterval(syncAll, 60000); const f = () => syncAll(); window.addEventListener('online', f); return () => { clearInterval(i); window.removeEventListener('online', f); }; }, [cloud.on, cloud.guest]);

  const [viewId, setViewId] = useState<string | null>(null);
  // Sign-in accounts: staff, plus one parent account per student.
  const pool: any[] = useMemo(() => [...d.staff, ...((d as any).guardians || []), ...studentAccounts(d.students)], [d.staff, (d as any).guardians, d.students]);
  const realMe = useMemo(() => pool.find((e) => e.id === userId) || d.staff[0], [pool, userId]);
  roleRef.current = userId ? (realMe?.role || '') : '';
  leaderRef.cls = realMe?.role === 'student' ? (((d as any).classLeaders || []).find((l: any) => l.sid === realMe.sid)?.cls || '') : '';
  useEffect(() => {
    if (!['admin', 'schooladmin', 'principal', 'vp', 'office'].includes(roleRef.current)) return;
    const want = d.students.map((x: any) => ({ id: x.id, name: x.name, roll: x.roll, cls: x.cls, house: x.house, status: x.status }));
    if (JSON.stringify(want) !== JSON.stringify((d as any).roster || [])) update((x: any) => { x.roster = want; });
  }, [d.students, userId]);
  // The school's totals are kept up to date for the commissioner.
  useEffect(() => {
    if (!['admin', 'schooladmin', 'principal', 'vp', 'office'].includes(roleRef.current) || viewRef.current || demoRef.on) return;
    const t = totalsOf(d, getSchool());
    const cur = ((d as any).schoolStats || []).find((x: any) => x.id === t.id);
    if (!sameTotals(cur, t)) update((x: any) => { x.schoolStats = [...(x.schoolStats || []).filter((s: any) => s.id !== t.id), t]; });
  }, [d.students, d.att, d.passes, d.health, d.staff, (d as any).tickets, userId, school]);
  const me = useMemo(() => (viewId && pool.find((e) => e.id === viewId)) || realMe, [pool, viewId, realMe]);
  const viewRef = useRef<string | null>(null);
  viewRef.current = viewId;
  // Each person's own password is kept only as a salted SHA-256 hash. Without one, the common test password works.
  const pwOk = (dd: any, id: string, pw: string) => {
    const own = dd.passwords?.[id];
    return own ? sha256(own.salt + pw) === own.hash : pw === DEMO_PASSWORD;
  };
  const role = (me?.role || 'staff') as Role;
  useEffect(() => { // each person's language is remembered
    if (!signedIn) return;
    try { const l = localStorage.getItem(`nivas-lang-${userId}`); if (l === 'en' || l === 'te' || l === 'hi') setPrefs((p) => (p.lang === l ? p : { ...p, lang: l })); } catch {}
  }, [signedIn, userId]);
  const setRole = (r: Role) => setUserId(d.roleUser[r] || 'EM001');
  const setPref = (k: keyof Prefs, v: any) =>
    setPrefs((p) => {
      const n = { ...p, [k]: v };
      try { localStorage.setItem('nivas-prefs', JSON.stringify(n)); if (k === 'lang') localStorage.setItem(`nivas-lang-${userId}`, v); } catch {}
      return n;
    });
  useEffect(() => {
    const el = document.documentElement;
    if (prefs.theme === 'system') el.removeAttribute('data-theme'); else el.setAttribute('data-theme', prefs.theme);
    el.setAttribute('data-accent', prefs.accent === 'custom' ? 'custom' : prefs.accent);
    const vars = ['--brand', '--brand-ink', '--brand-soft', '--sel', '--bar'];
    if (prefs.accent === 'custom' && /^#[0-9a-f]{6}$/i.test(prefs.custom)) {
      const h = prefs.custom, n = parseInt(h.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
      const mix = (t: number, k: number) => '#' + [r, g, b].map((c) => Math.round(c + (t - c) * k).toString(16).padStart(2, '0')).join('');
      el.style.setProperty('--brand', `light-dark(${h}, ${mix(255, 0.3)})`); el.style.setProperty('--brand-ink', `light-dark(${mix(0, 0.3)}, ${mix(255, 0.5)})`);
      el.style.setProperty('--brand-soft', `light-dark(${mix(255, 0.88)}, ${mix(0, 0.7)})`); el.style.setProperty('--sel', `light-dark(${mix(255, 0.9)}, ${mix(0, 0.65)})`); el.style.setProperty('--bar', mix(0, 0.72));
    } else vars.forEach((v) => el.style.removeProperty(v));
    el.setAttribute('data-size', prefs.size);
    el.setAttribute('data-density', prefs.density);
    el.setAttribute('data-motion', prefs.motion ? 'on' : 'off');
  }, [prefs]);

  const update = useCallback(
    (fn: (d: Data) => void, log?: { area: string; what: string }) => {
      if (viewRef.current) { showToastRef.fn?.('Read-only while viewing as another person. Press "Back to my account" to make changes.'); return; }
      setD((prev) => {
        const next = structuredClone(prev);
        fn(next);
        if (log) next.audit.unshift({ at: nowStamp(), by: userId, role, ...log });
        if (log && !onlineRef.online) setQueue((q) => [{ id: Date.now() + Math.random(), at: nowStamp(), ...log, tries: 0 }, ...q]);
        persist(next);
        return next;
      });
    },
    [role, userId],
  );

  onlineRef.online = online;
  prefsRef.toasts = prefs.toasts;
  quietRef.on = prefs.quiet; quietRef.from = prefs.qFrom; quietRef.to = prefs.qTo;
  const setOnline = (v: boolean) => { setOnlineState(v); if (v) setTimeout(() => setQueue([]), 1200); };
  const syncNow = () => { if (online) setQueue([]); };
  const retryQueued = (id: number) => setQueue((q) => (onlineRef.online ? q.filter((x) => x.id !== id) : q.map((x) => (x.id === id ? { ...x, tries: x.tries + 1 } : x))));
  const dropQueued = (id: number) => setQueue((q) => q.filter((x) => x.id !== id));
  // Five wrong passwords in a row locks sign-in on this device for a minute.
  const fails = useRef({ n: 0, until: 0 });
  const signIn = (login: string, password: string, remember = true) => {
    if (Date.now() < fails.current.until) return `Too many wrong attempts. Try again in ${Math.ceil((fails.current.until - Date.now()) / 1000)} seconds.`;
    const target = schoolOfLogin(login);
    const other = target && target !== getSchool() ? schoolData(target) : null;
    const src: any = other || d;
    const u = (other ? withSchool(target!, () => [...src.staff, ...(src.guardians || []), ...studentAccounts(src.students)]) : pool).find((e) => e.login.toLowerCase() === login.trim().toLowerCase());
    if (u && ['Locked', 'Left'].includes(u.status)) return u.status === 'Left' ? 'This account is closed.' : 'This account is locked. Ask the administrator to unlock it.';
    if (!u || !pwOk(src, u.id, password)) {
      fails.current.n++;
      if (fails.current.n >= 5) { fails.current = { n: 0, until: Date.now() + 60000 }; return 'Too many wrong attempts. Sign-in is locked for one minute.'; }
      return !u ? 'No account with that staff ID.' : 'Wrong password.';
    }
    fails.current.n = 0;
    if (other && target) switchSchool(target, other);
    setUserId(u.id);
    setViewId(null);
    setSignedIn(true);
    try { (remember ? localStorage : sessionStorage).setItem(KEY + ':user', u.id); (remember ? sessionStorage : localStorage).removeItem(KEY + ':user'); } catch {}
    return '';
  };
  // A shared preview: the full sample-data version for a limited time. No account, no cloud, nothing saved.
  const [preview, setPreview] = useState<{ code: string; label: string; exp: number } | null>(null);
  const previewSignIn = (role: string, code: string, label: string, exp: number) => { const r = role === 'overall' ? 'principal' : role; demoRef.on = true; demoRef.apps = null; const t = makeSeed('rr'); setD(t); dRef.current = t; setDemo(true); setPreview({ code, label, exp }); setUserId(t.roleUser[r as Role] || 'EM001'); setViewId(null); setSignedIn(true); };
  useEffect(() => {
    if (!preview) return;
    const end = () => { try { sessionStorage.setItem('nivas-preview-ended', '1'); } catch {} location.href = location.pathname; };
    const i = setInterval(async () => { if (Date.now() > preview.exp) return end(); const r = await checkPass(preview.code); if (!r.ok && navigator.onLine) end(); }, 30000);
    const t = setTimeout(end, Math.max(0, preview.exp - Date.now()));
    return () => { clearInterval(i); clearTimeout(t); };
  }, [preview]);
  const demoSignIn = (r: string) => { demoRef.on = true; demoRef.apps = DEMO_APPS[r] || ['home', 'profile']; const t = trimForDemo(d, r); setD(t); dRef.current = t; setDemo(true); setUserId(d.roleUser[r as Role] || 'EM001'); setViewId(null); setSignedIn(true); };
  const signOut = () => { if (cloud.on) { const snap = dRef.current; const out = () => cl.client().auth.signOut(); const wipe = () => { out(); cl.clearSyncState(); const fresh = makeSeed(); setD(fresh); idbSet(KEY, JSON.stringify(fresh)); }; if (cloud.guest) wipe(); else cl.push(snap).then((r) => { if (!r.error && r.pending === 0) wipe(); else { out(); showToastRef.fn?.('Some changes could not be sent yet. They stay safe on this phone and send when you sign in again online.'); } }).catch(() => { out(); }); setCloud((c) => ({ ...c, on: false, guest: false, profile: null, status: 'off' })); } if (demo) { location.reload(); return; } setViewId(null); setSignedIn(false); try { localStorage.removeItem(KEY + ':user'); sessionStorage.removeItem(KEY + ':user'); } catch {} };

  const notify = (text: string, roles?: string[]) =>
    update((x) => {
      x.notifs.unshift({ id: 'N' + Date.now(), at: nowStamp(), text, read: false, ...(roles ? { roles } : {}) });
    });

  const showToast = (t: string) => {
    if (!prefsRef.toasts || inQuiet()) return;
    setToast(t);
    window.clearTimeout((window as any).__nt);
    (window as any).__nt = window.setTimeout(() => setToast(''), 2600);
  };
  showToastRef.fn = (t: string) => { setToast(t); window.clearTimeout((window as any).__nt); (window as any).__nt = window.setTimeout(() => setToast(''), 6000); };

  const reset = () => {
    const fresh = makeSeed();
    setD(fresh);
    persist(fresh);
  };

  const stuMap = useMemo(() => new Map(d.students.map((s) => [s.id, s])), [d.students]);
  const empMap = useMemo(() => new Map(pool.map((s) => [s.id, s])), [pool]);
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
    ['Aravali', 'Nilgiri', 'Shivalik', 'Udaygiri'].forEach((h) => {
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
    can: (p) => {
      if (!PERMS[p]) return false;
      if (role === 'admin' || role === 'schooladmin') return true;
      const roles: string[] = (d as any).permOverrides?.[p] ?? PERMS[p].roles;
      return roles.includes(role) || (role === 'vp' && p !== 'settings' && !(d as any).permOverrides?.[p] && roles.includes('principal'));
    },
    update, notify, reset, toast, showToast,
    preview, previewSignIn, cloud, cloudSignIn, cloudMfa, locked, unlock, cloudSync: syncAll, demo, demoSignIn, signedIn, signIn, signOut, online, setOnline, queue, syncNow, retryQueued, dropQueued, prefs, setPref,
    attest: (pw) => pwOk(d, realMe.id, pw),
    realMe,
    viewing: !!viewId,
    viewAs: (id) => setViewId(id && id !== realMe.id ? id : null),
    setOwnPassword: (pw) => {
      const salt = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('');
      update((x: any) => { (x.passwords ||= {})[realMe.id] = { salt, hash: sha256(salt + pw), at: nowStamp() }; if (x.mustChange) delete x.mustChange[realMe.id]; }, { area: 'Accounts', what: 'Changed own password' });
    },
    hasOwnPassword: (id) => !!(d as any).passwords?.[id],
    stu: (id) => stuMap.get(id),
    emp: (id) => empMap.get(id),
    activeStudents, status, unaccounted,
    school, switchSchool: (id: string, data?: any) => { const next: any = switchSchool(id, data); if (next && roleRef.current === 'admin') { const dev = next.staff.find((e: any) => e.role === 'admin'); if (dev) { setUserId(dev.id); try { localStorage.setItem(KEY + ':user', dev.id); } catch {} } } }, schoolData,
  };
  if (!ready)
    return (
      <div style={{ height: '100%', display: 'grid', placeItems: 'center', color: 'var(--ink-2)', fontFamily: 'var(--text)' }}>
        Loading Nivas…
      </div>
    );
  return <C.Provider value={value}>{children}</C.Provider>;
}
