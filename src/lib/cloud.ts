// Supabase link: sign-in, push/pull of records, guest sign-up. Only the public (publishable) key lives here.
import { createClient, SupabaseClient } from '@supabase/supabase-js';

export const CLOUD_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://ygbsbdrnqvrdrluwjpji.supabase.co';
const KEY = process.env.NEXT_PUBLIC_SUPABASE_KEY || 'sb_publishable_6wFva3MKJDVT5b4ayL1NGw_-BdylNQ3';
export const REQUIRE_CLOUD = process.env.NEXT_PUBLIC_REQUIRE_CLOUD === '1';
export const emailOf = (login: string) => `${login.trim().toLowerCase()}@nivas.school`;

let sb: SupabaseClient | null = null;
export const client = () => (sb ||= createClient(CLOUD_URL, KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'nivas-auth' } }));

// Never uploaded: password hashes live in Supabase Auth now, and audit has its own hash-chained table.
const SKIP = new Set(['passwords', 'mustChange', 'audit', 'v', 'faceSigs']);
export type Row = { collection: string; id: string; data: any; sid: string | null; cls: string | null; house: string | null };

export function rowsOf(d: any): Map<string, Row> {
  const m = new Map<string, Row>();
  const add = (collection: string, id: string, data: any, hint?: any) => {
    const o = hint || data || {};
    const sid = o.sid || (collection === 'students' ? o.id : null) || null;
    const cls = o.cls || (collection === 'att' ? String(id).split('|')[0] : null) || null;
    m.set(collection + '/' + id, { collection, id: String(id), data, sid, cls, house: o.house || null });
  };
  for (const [k, v] of Object.entries(d)) {
    if (SKIP.has(k) || v == null) continue;
    if (Array.isArray(v) && v.length && v.every((x: any) => x && typeof x === 'object' && !Array.isArray(x) && x.id != null)) v.forEach((x: any) => add(k, x.id, x));
    else if (!Array.isArray(v) && typeof v === 'object' && Object.keys(v).length && Object.values(v as any).every((x) => x && typeof x === 'object' && !Array.isArray(x))) Object.entries(v as any).forEach(([id, x]) => add(k, id, x));
    else add(k, '_', v);
  }
  return m;
}

const hash = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h.toString(36) + ':' + s.length; };
// Which school's records this device is syncing. The commissioner reads every school's totals.
let SCH = 'rr', ALL = false;
export const setCloudSchool = (id: string, all = false) => { SCH = id; ALL = all; };
const MAP = () => 'nivas-syncmap-' + SCH, SINCE = () => 'nivas-since-' + SCH;
const loadMap = (): Record<string, string> => { try { return JSON.parse(localStorage.getItem(MAP()) || '{}'); } catch { return {}; } };
const saveMap = (m: Record<string, string>) => { try { localStorage.setItem(MAP(), JSON.stringify(m)); } catch {} };
export const clearSyncState = () => { try { localStorage.removeItem(MAP()); localStorage.removeItem(SINCE()); } catch {} };

// Uploads only what changed since last time. Returns the number still waiting (0 = all sent).
export async function push(d: any, by?: string): Promise<{ sent: number; pending: number; error?: string }> {
  const map = loadMap(); const rows = rowsOf(d); const todo: Row[] = []; const next = { ...map };
  rows.forEach((r, k) => { const h = hash(JSON.stringify(r.data)); if (map[k] !== h) todo.push(r); });
  // Exact location readings (geoLog) are only readable by the location team, so they go through a server step that adds new
  // ones and never edits or deletes. The server drops them after 30 days.
  const geo = todo.filter((r) => r.collection === 'geoLog');
  const gone = Object.keys(map).filter((k) => !rows.has(k) && !k.startsWith('geoLog/'));
  let sent = 0, err = '', geoErr = '';
  const c = client();
  if (geo.length) { // a failure here keeps the readings waiting but never holds up the rest of the sync
    const { error } = await c.rpc('log_geo', { p_school: SCH, p_rows: geo.map((r) => r.data) });
    if (error) geoErr = 'Location readings: ' + error.message; else { geo.forEach((r) => (next[r.collection + '/' + r.id] = hash(JSON.stringify(r.data)))); sent += geo.length; }
    todo.splice(0, todo.length, ...todo.filter((r) => r.collection !== 'geoLog'));
  }
  for (let i = 0; i < todo.length; i += 200) {
    const chunk = todo.slice(i, i + 200);
    const { error } = await c.from('records').upsert(chunk.map((r) => ({ ...r, school_id: SCH, deleted: false, updated_by: by ?? null, updated_at: new Date().toISOString() })), { onConflict: 'school_id,collection,id' });
    if (error) { err = error.message; break; }
    chunk.forEach((r) => (next[r.collection + '/' + r.id] = hash(JSON.stringify(r.data)))); sent += chunk.length;
  }
  if (!err) for (const k of gone) { const [collection, ...rest] = k.split('/'); const { error } = await c.from('records').update({ deleted: true, updated_at: new Date().toISOString() }).eq('school_id', SCH).eq('collection', collection).eq('id', rest.join('/')); if (error) { err = error.message; break; } delete next[k]; }
  saveMap(next);
  if (geoErr) console.warn(geoErr); // readings wait on this device and are sent once the server step exists; not shown as a sync error
  return { sent, pending: Math.max(0, todo.length + geo.length - sent) + (err ? gone.length : 0), error: err || undefined };
}

// Downloads rows changed since last pull and merges them into the data (newest write wins).
export async function pull(d: any): Promise<{ next: any; n: number; error?: string }> {
  const since = (() => { try { return localStorage.getItem(SINCE()) || '1970-01-01T00:00:00Z'; } catch { return '1970-01-01T00:00:00Z'; } })();
  const c = client(); const out: any[] = []; let from = 0; let latest = since;
  for (;;) {
    const { data, error } = await (ALL ? c.from('records').select('collection,id,data,deleted,updated_at') : c.from('records').select('collection,id,data,deleted,updated_at').eq('school_id', SCH)).gt('updated_at', since).order('updated_at').range(from, from + 999);
    if (error) return { next: d, n: 0, error: error.message };
    out.push(...(data || [])); if (!data || data.length < 1000) break; from += 1000;
  }
  if (!out.length) return { next: d, n: 0 };
  const next: any = structuredClone(d); const map = loadMap();
  for (const r of out) {
    if (r.updated_at > latest) latest = r.updated_at;
    const k = r.collection + '/' + r.id;
    if (r.id === '_') { if (r.deleted) delete next[r.collection]; else next[r.collection] = r.data; }
    else if (Array.isArray(next[r.collection]) || next[r.collection] == null && /^[A-Z0-9]/.test(r.id)) {
      const arr: any[] = (next[r.collection] ||= []); const i = arr.findIndex((x) => String(x.id) === r.id);
      if (r.deleted) { if (i >= 0) arr.splice(i, 1); } else if (i >= 0) arr[i] = r.data; else arr.push(r.data);
    } else { const o = (next[r.collection] ||= {}); if (r.deleted) delete o[r.id]; else o[r.id] = r.data; }
    if (r.deleted) delete map[k]; else map[k] = hash(JSON.stringify(r.data));
  }
  saveMap(map); try { localStorage.setItem(SINCE(), latest); } catch {}
  return { next, n: out.length };
}

export async function guestSignUp(b: { name: string; password: string; note?: string }): Promise<{ ok?: boolean; login?: string; error?: string }> {
  try {
    const r = await fetch(CLOUD_URL + '/functions/v1/guest-signup', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + KEY }, body: JSON.stringify(b) });
    return await r.json();
  } catch { return { error: 'No connection. Connect to the internet to create an account.' }; }
}

export async function adminCall(body: any): Promise<any> {
  const { data, error } = await client().functions.invoke('admin-users', { body });
  if (error) { let m = error.message; try { m = (await (error as any).context?.json?.())?.error || m; } catch {} return { error: m }; }
  return data;
}

// Parent and staff requests live in a private table: only the sender, the assigned staff, the principal and the Super admin can read them.
export async function sendRequest(kind: string, sid: string | null, payload: any) {
  const { data: u } = await client().auth.getUser();
  if (!u.user) return { error: 'Not signed in to the cloud' };
  const { error } = await client().from('requests').insert({ kind, sid, from_id: u.user.id, payload, thread: [] });
  return { error: error?.message };
}
export const listRequests = async () => (await client().from('requests').select('*').order('created_at', { ascending: false }).limit(200)).data || [];
export async function updateRequest(id: string, patch: any) { return client().from('requests').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', id); }
