// Page-open counts per role. Numbers only: no names, no student data. Off until the Super admin turns it on, kept on this device only.
const K = 'nivas-usage', ON = 'nivas-usage-on';
export const usageOn = () => { try { return localStorage.getItem(ON) === '1'; } catch { return false; } };
export const setUsageOn = (v: boolean) => { try { localStorage.setItem(ON, v ? '1' : '0'); } catch {} };
export const countUse = (role: string, app: string) => {
  if (!usageOn()) return;
  try { const m = JSON.parse(localStorage.getItem(K) || '{}'); const k = `${role}|${app}`; m[k] = (m[k] || 0) + 1; localStorage.setItem(K, JSON.stringify(m)); } catch {}
};
export const readUsage = (): { role: string; app: string; n: number }[] => {
  try { return Object.entries(JSON.parse(localStorage.getItem(K) || '{}')).map(([k, n]) => { const [role, app] = k.split('|'); return { role, app, n: n as number }; }).sort((a, b) => b.n - a.n); } catch { return []; }
};
export const clearUsage = () => { try { localStorage.removeItem(K); } catch {} };
