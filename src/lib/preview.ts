// Time-limited preview passes. A visitor never gets an account or any real data; the pass only opens the sample-data version for a while.
import { client } from './cloud';

export const PREVIEW_ROLES: [string, string][] = [
  ['overall', 'Overall view (everything, as the principal sees it)'], ['schooladmin', 'School admin'], ['principal', 'Principal'], ['teacher', 'Class teacher'], ['warden', 'House master'],
  ['office', 'Office'], ['nurse', 'Health room'], ['gate', 'Gate desk'], ['parent', 'Parent'], ['student', 'Student'],
];
export const DURATIONS: [number, string][] = [[1, '1 hour'], [6, '6 hours'], [24, '1 day'], [72, '3 days'], [168, '7 days']];
const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function newCode() {
  const b = crypto.getRandomValues(new Uint8Array(10)); const c = Array.from(b, (x) => A[x % A.length]).join('');
  return c.slice(0, 5) + '-' + c.slice(5);
}
export const linkFor = (code: string) => `${location.origin}${location.pathname.replace(/index\.html$/, '')}?pass=${code}`;
export type PassInfo = { ok: boolean; role?: string; label?: string; exp?: number };
export async function checkPass(code: string, open = false): Promise<PassInfo> {
  try {
    const { data, error } = await client().rpc('preview_check', { p_code: code, p_open: open });
    if (error || !data?.ok) return { ok: false };
    return { ok: true, role: data.role, label: data.label, exp: Date.now() + (new Date(data.expires_at).getTime() - new Date(data.now).getTime()) };
  } catch { return { ok: false }; }
}
export const fmtLeft = (ms: number) => { const m = Math.max(0, Math.floor(ms / 60000)); const h = Math.floor(m / 60); return h >= 24 ? `${Math.floor(h / 24)} d ${h % 24} h` : h ? `${h} h ${m % 60} min` : `${m} min`; };
