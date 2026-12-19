// Campus boundary: checks whether a staff check-in or duty photo was taken inside the school.
// The boundary is kept in the school's own data (collection "campus"), so the check works offline.
// Exact readings go to "geoLog", which only the location team can read in the cloud; everyone else
// sees only inside or outside, kept in "campusLog". Students are never checked.
import { nowStamp, today } from '@/lib/data';

export type Pt = [number, number]; // [latitude, longitude]
export type Campus = { points: Pt[]; buffer: number; by?: string; at?: string };
export type Fix = { lat: number; lng: number; acc: number; at: number };
export type GeoStatus = 'inside' | 'outside' | 'unclear' | 'none' | 'offduty';
export type GeoResult = { status: GeoStatus; dist?: number; acc?: number; why?: string };

/** A reading worse than this many metres is too rough to say inside or outside. */
export const UNCLEAR_M = 100;
export const DEFAULT_BUFFER = 30;
/** Exact readings are dropped after this many days; inside or outside is kept. */
export const KEEP_DAYS = 30;
/** Duty types that happen off campus, so a photo outside the boundary is not flagged. */
export const OFF_CAMPUS_DUTIES = ['transport'];
/** Roles that see exact locations. Everyone else sees inside or outside only. */
export const GEO_TEAM = ['admin', 'schooladmin', 'principal', 'vp', 'office'];
export const isGeoTeam = (role?: string, roles?: string[]) => !!role && (GEO_TEAM.includes(role) || (roles || []).some((r) => GEO_TEAM.includes(r)));

let last: Fix | null = null;
let pending: Promise<Fix | null> | null = null;

/**
 * A fresh location reading. Watches for up to maxWait ms and keeps the most accurate reading,
 * stopping early once it is within 20 m. A reading from the last reuseMs is shared, so a gate PC
 * checking in several people in a row asks only once. GPS works without internet.
 */
export function getFix(maxWait = 15000, reuseMs = 20000): Promise<Fix | null> {
  if (last && Date.now() - last.at < reuseMs) return Promise.resolve(last);
  if (pending) return pending;
  if (typeof navigator === 'undefined' || !navigator.geolocation) return Promise.resolve(null);
  pending = new Promise<Fix | null>((res) => {
    let best: Fix | null = null; let done = false; let w = -1;
    const finish = () => {
      if (done) return; done = true;
      try { navigator.geolocation.clearWatch(w); } catch {}
      clearTimeout(t); pending = null; if (best) last = best; res(best);
    };
    const t = setTimeout(finish, maxWait);
    try {
      w = navigator.geolocation.watchPosition((p) => {
        const f = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy, at: Date.now() };
        if (!best || f.acc < best.acc) best = f;
        if (best.acc <= 20) finish();
      }, (e) => { if (e.code === 1) finish(); }, { enableHighAccuracy: true, maximumAge: 0, timeout: maxWait });
    } catch { finish(); }
  });
  return pending;
}

// Flat metres around a reference point: accurate enough across a school campus.
const toXY = (p: Pt, ref: Pt): [number, number] => {
  const R = 6371000, rad = Math.PI / 180;
  return [(p[1] - ref[1]) * rad * R * Math.cos(ref[0] * rad), (p[0] - ref[0]) * rad * R];
};
function insidePoly(pt: [number, number], poly: [number, number][]) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function segDist(p: [number, number], a: [number, number], b: [number, number]) {
  const dx = b[0] - a[0], dy = b[1] - a[1]; const l = dx * dx + dy * dy;
  const t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0;
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}
/** Metres from the point to the nearest edge of the boundary, and whether it is inside. */
export function measure(campus: Campus, at: Pt) {
  const ref = campus.points[0];
  const poly = campus.points.map((p) => toXY(p, ref)); const p = toXY(at, ref);
  let d = Infinity;
  for (let i = 0; i < poly.length; i++) d = Math.min(d, segDist(p, poly[i], poly[(i + 1) % poly.length]));
  return { inside: insidePoly(p, poly), edge: Math.round(d) };
}
export const hasCampus = (c?: Campus | null): c is Campus => !!c && Array.isArray(c.points) && c.points.length >= 3;

/** Inside, outside, unclear (rough or no reading) or none (no boundary set yet). */
export function classify(fix: Fix | null, campus?: Campus | null): GeoResult {
  if (!hasCampus(campus)) return { status: 'none' };
  if (!fix) return { status: 'unclear', why: 'Location not shared' };
  const acc = Math.round(fix.acc);
  if (fix.acc > UNCLEAR_M) return { status: 'unclear', acc, why: `Reading off by ${acc} m` };
  const m = measure(campus, [fix.lat, fix.lng]);
  if (m.inside || m.edge <= (campus.buffer ?? DEFAULT_BUFFER)) return { status: 'inside', acc, dist: 0 };
  return { status: 'outside', acc, dist: m.edge };
}

export const geoLabel = (r?: { status?: GeoStatus; dist?: number } | null) =>
  !r || !r.status || r.status === 'none' ? '' :
  r.status === 'inside' ? 'Inside campus' :
  r.status === 'outside' ? (r.dist ? `Outside campus, ${r.dist} m away` : 'Outside campus') :
  r.status === 'offduty' ? 'Off-campus duty' : 'Location unclear';
export const geoTone = (s?: GeoStatus) => (s === 'inside' || s === 'offduty' ? 'ok' : s === 'outside' ? 'bad' : s === 'unclear' ? 'warn' : 'muted');
export const mapLink = (lat: number, lng: number) => `https://www.openstreetmap.org/?mlat=${lat.toFixed(6)}&mlon=${lng.toFixed(6)}#map=18/${lat.toFixed(6)}/${lng.toFixed(6)}`;

const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const cutoff = () => new Date(Date.now() - KEEP_DAYS * 86400000).toISOString().slice(0, 16);

/** Saves the exact reading (location team only in the cloud). Entries are never edited after saving. Returns its id. */
export function logGeo(x: any, e: { who: string; kind: 'checkin' | 'photo'; ref?: string; fix: Fix; res: GeoResult; by?: string }) {
  const id = 'GL-' + rid();
  const list: any[] = (x.geoLog ||= []);
  list.push({ id, at: nowStamp(), who: e.who, by: e.by || e.who, kind: e.kind, ref: e.ref || '', lat: +e.fix.lat.toFixed(6), lng: +e.fix.lng.toFixed(6), acc: Math.round(e.fix.acc), status: e.res.status, dist: e.res.dist ?? null });
  const c = cutoff(); x.geoLog = list.filter((g) => g.at >= c);
  return id;
}

/** Inside or outside for one staff member's check-in today (readable by all staff). One entry per person per day; a later check-in replaces it. */
export function logCampus(x: any, e: { who: string; how: string; res: GeoResult; by?: string; geo?: string }) {
  const T = today(); const id = `CL-${T}-${e.who}`;
  const list: any[] = (x.campusLog ||= []);
  const row = { id, date: T, at: nowStamp(), who: e.who, by: e.by || e.who, how: e.how, status: e.res.status, dist: e.res.dist ?? null, acc: e.res.acc ?? null, why: e.res.why || '', geo: e.geo || '', reason: '', reviewed: null as any };
  const i = list.findIndex((r) => r.id === id);
  if (i >= 0) list[i] = row; else list.push(row);
  const old = new Date(Date.now() - 90 * 86400000).toISOString().slice(0, 10);
  x.campusLog = list.filter((r) => r.date >= old);
  return id;
}

/** Reads the location, checks it against the boundary and saves the result for a staff check-in. Runs in the background. */
export async function checkInGeo(update: (fn: (x: any) => void, a?: any) => void, campus: Campus | undefined, who: string, how: string, by?: string): Promise<GeoResult> {
  if (!hasCampus(campus)) return { status: 'none' };
  const fix = await getFix();
  const res = classify(fix, campus);
  update((x: any) => {
    const g = fix ? logGeo(x, { who, kind: 'checkin', fix, res, by }) : '';
    logCampus(x, { who, how, res, by, geo: g });
  }, { area: 'Campus', what: `Check-in location: ${geoLabel(res)}` });
  return res;
}
