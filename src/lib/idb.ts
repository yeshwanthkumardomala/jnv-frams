// Offline storage in IndexedDB (far larger than localStorage). Falls back silently if unavailable.
const DB = 'nivas', ST = 'kv';
const open = () => new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
export async function idbGet(k: string): Promise<string | null> {
  try { const db = await open(); return await new Promise((res) => { const q = db.transaction(ST).objectStore(ST).get(k); q.onsuccess = () => res((q.result as string) ?? null); q.onerror = () => res(null); }); } catch { return null; }
}
export async function idbSet(k: string, v: string): Promise<boolean> {
  try { const db = await open(); return await new Promise((res) => { const t = db.transaction(ST, 'readwrite'); t.objectStore(ST).put(v, k); t.oncomplete = () => res(true); t.onerror = () => res(false); t.onabort = () => res(false); }); } catch { return false; }
}
export async function keepStorage() { try { return (await navigator.storage?.persist?.()) ?? false; } catch { return false; } }
export async function storageUse(): Promise<{ used: number; quota: number } | null> {
  try { const e = await navigator.storage?.estimate?.(); return e ? { used: e.usage || 0, quota: e.quota || 0 } : null; } catch { return null; }
}
