// The schools Nivas serves. Each has its own code (used in every login ID), its own data and its own people.
export type SchoolInfo = { id: string; code: string; name: string; short: string; city: string };
export const SCHOOLS: SchoolInfo[] = [
  { id: 'rr', code: 'RR', name: 'Jawahar Navodaya Vidyalaya, Rangareddy', short: 'JNV Rangareddy', city: 'Rangareddy, Telangana' },
  { id: 'mdc', code: 'MDC', name: 'Jawahar Navodaya Vidyalaya, Medchal', short: 'JNV Medchal', city: 'Medchal-Malkajgiri, Telangana' },
];
const KEYS = 'nivas-school';
let cur = 'rr';
try { const s = typeof localStorage !== 'undefined' ? localStorage.getItem(KEYS) : null; if (s && SCHOOLS.some((x) => x.id === s)) cur = s; } catch {}
export const getSchool = () => cur;
export const setSchool = (id: string) => { if (!SCHOOLS.some((x) => x.id === id)) return; cur = id; try { localStorage.setItem(KEYS, id); } catch {} };
export const schoolInfo = (id: string = cur): SchoolInfo => SCHOOLS.find((x) => x.id === id) || SCHOOLS[0];
/** Login prefix of the current school, for example "RR" or "MDC". */
export const code = (id: string = cur) => schoolInfo(id).code;
/** Which school a login belongs to, from its prefix (null when it has none, like the Super admin or commissioner). */
export const schoolOfLogin = (login: string): string | null => { const p = login.trim().toUpperCase().split('-')[0]; return SCHOOLS.find((x) => x.code === p)?.id || null; };
/** Storage key of one school's data on this device. Rangareddy keeps its original key. */
export const dataKey = (id: string = cur) => (id === 'rr' ? 'nivas-jnvrr-v6' : `nivas-${id}-v6`);
/** Runs fn with another school as the current one, without remembering the change (used to build one school's sample data). */
export function withSchool<T>(id: string, fn: () => T): T { const prev = cur; if (SCHOOLS.some((x) => x.id === id)) cur = id; try { return fn(); } finally { cur = prev; } }
