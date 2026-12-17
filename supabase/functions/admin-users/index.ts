import { createClient } from 'jsr:@supabase/supabase-js@2';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Content-Type': 'application/json' };
const out = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: cors });
const emailOf = (login: string) => `${login.toLowerCase()}@nivas.school`;
const SCHOOLS = ['rr', 'mdc'];

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const url = Deno.env.get('SUPABASE_URL')!;
  const svc = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const token = (req.headers.get('Authorization') || '').replace('Bearer ', '');
  const { data: u } = await svc.auth.getUser(token);
  if (!u?.user) return out({ error: 'Sign in first' }, 401);
  const { data: me } = await svc.from('profiles').select('role,roles,status,school_id').eq('id', u.user.id).single();
  const active = !!me && me.status === 'Active';
  const isDev = active && (me!.role === 'admin' || (me!.roles || []).includes('admin'));
  const isSchoolAdmin = active && !isDev && (me!.role === 'schooladmin' || (me!.roles || []).includes('schooladmin'));
  if (!isDev && !isSchoolAdmin) return out({ error: 'Only the Super admin or a school admin can do this' }, 403);
  const mySchool: string = me!.school_id || 'rr';

  const body = await req.json().catch(() => ({}));
  const { action } = body;
  const SCHOOL_ONLY_BLOCK = ['admin', 'commissioner'];
  const sameSchool = async (login: string) => { if (isDev) return true; const { data } = await svc.from('profiles').select('school_id,role').eq('login', login).maybeSingle(); return !!data && data.school_id === mySchool && !SCHOOL_ONLY_BLOCK.includes(data.role); };
  try {
    if (['backup', 'download', 'restore', 'verify'].includes(action) && !isDev) return out({ error: 'Only the Super admin can do this' }, 403);
    if (action === 'create' || action === 'import') {
      const rows: any[] = action === 'create' ? [body.user] : body.users || [];
      const results: any[] = [];
      for (const r of rows) {
        if (!r?.login || !r?.name || !r?.password || String(r.password).length < 6) { results.push({ login: r?.login, ok: false, error: 'Missing login, name or password (min 6)' }); continue; }
        const school = isDev ? (r.school_id || body.school_id || 'rr') : mySchool;
        if (!SCHOOLS.includes(school)) { results.push({ login: r.login, ok: false, error: 'Unknown school' }); continue; }
        const role = r.role || 'staff';
        if (!isDev && SCHOOL_ONLY_BLOCK.includes(role)) { results.push({ login: r.login, ok: false, error: 'Not allowed for a school admin' }); continue; }
        const { data: ex } = await svc.from('profiles').select('id').eq('login', r.login).maybeSingle();
        if (ex) { results.push({ login: r.login, ok: true, existed: true }); continue; }
        const { data, error } = await svc.auth.admin.createUser({ email: emailOf(r.login), password: String(r.password), email_confirm: true });
        if (error || !data.user) { results.push({ login: r.login, ok: false, error: error?.message || 'failed' }); continue; }
        const { error: pe } = await svc.from('profiles').insert({
          id: data.user.id, login: r.login, ref_id: r.ref_id ?? null, name: r.name, title: r.title ?? null,
          role, roles: isDev ? (r.roles || []) : (r.roles || []).filter((x: string) => !SCHOOL_ONLY_BLOCK.includes(x)), house: r.house ?? null, class_of: r.class_of ?? null,
          student_ids: r.student_ids || [], must_change: true, school_id: school });
        if (pe) { await svc.auth.admin.deleteUser(data.user.id); results.push({ login: r.login, ok: false, error: pe.message }); continue; }
        results.push({ login: r.login, ok: true });
      }
      return out({ results });
    }
    if (action === 'setrole') {
      if (!(await sameSchool(body.login))) return out({ error: 'Not allowed' }, 403);
      if (!isDev && (SCHOOL_ONLY_BLOCK.includes(body.role) || (body.roles || []).some((x: string) => SCHOOL_ONLY_BLOCK.includes(x)))) return out({ error: 'Not allowed for a school admin' }, 403);
      const upd: Record<string, unknown> = {};
      for (const k of ['role', 'roles', 'ref_id', 'student_ids', 'house', 'class_of', 'title', 'name']) if (k in body) upd[k] = body[k];
      if (isDev && body.school_id && SCHOOLS.includes(body.school_id)) upd.school_id = body.school_id;
      const { error } = await svc.from('profiles').update(upd).eq('login', body.login);
      if (error) return out({ error: error.message }, 400);
      return out({ ok: true });
    }
    if (action === 'list') {
      let q = svc.from('profiles').select('login,name,title,role,roles,status,ref_id,student_ids,school_id,created_at').order('created_at', { ascending: false }).limit(1000);
      if (!isDev) q = q.eq('school_id', mySchool);
      const { data } = await q;
      return out({ profiles: data });
    }
    if (action === 'reset') {
      if (!(await sameSchool(body.login))) return out({ error: 'Not allowed' }, 403);
      const { data: p } = await svc.from('profiles').select('id').eq('login', body.login).single();
      if (!p || !body.password || String(body.password).length < 6) return out({ error: 'Unknown login or short password' }, 400);
      const { error } = await svc.auth.admin.updateUserById(p.id, { password: String(body.password) });
      if (error) return out({ error: error.message }, 400);
      await svc.from('profiles').update({ must_change: true }).eq('id', p.id);
      return out({ ok: true });
    }
    if (action === 'status') {
      if (!(await sameSchool(body.login))) return out({ error: 'Not allowed' }, 403);
      const { data: p } = await svc.from('profiles').select('id').eq('login', body.login).single();
      if (!p) return out({ error: 'Unknown login' }, 400);
      if (!['Active', 'Locked', 'Closed'].includes(body.status)) return out({ error: 'Bad status' }, 400);
      await svc.from('profiles').update({ status: body.status }).eq('id', p.id);
      await svc.auth.admin.updateUserById(p.id, { ban_duration: body.status === 'Active' ? 'none' : '876000h' });
      return out({ ok: true });
    }
    if (action === 'link') {
      if (!(await sameSchool(body.login))) return out({ error: 'Not allowed' }, 403);
      await svc.from('profiles').update({ student_ids: body.student_ids || [] }).eq('login', body.login);
      return out({ ok: true });
    }
    if (action === 'backup') {
      await svc.rpc('nightly_backup');
      const { data } = await svc.from('backups').select('id,at,note').order('at', { ascending: false }).limit(14);
      return out({ ok: true, backups: data });
    }
    if (action === 'download') {
      const q = svc.from('backups').select('*');
      const { data } = body.id ? await q.eq('id', body.id).single() : await q.order('at', { ascending: false }).limit(1).single();
      return out({ backup: data });
    }
    if (action === 'verify') {
      // Dry run of a restore: reads the backup and the live records, checks every row is well formed and compares counts. Writes nothing.
      const q = svc.from('backups').select('id,at,data');
      const { data: b } = body.id ? await q.eq('id', body.id).single() : await q.order('at', { ascending: false }).limit(1).single();
      if (!b) return out({ error: 'No backup found' }, 404);
      const recs: any[] = b.data?.records || [];
      const bad = recs.filter((r: any) => !r || !r.collection || r.id === undefined || r.id === null || r.data === undefined).length;
      const inBackup: Record<string, number> = {};
      recs.filter((r: any) => !r.deleted).forEach((r: any) => { const k = (r.school_id || 'rr') + ':' + r.collection; inBackup[k] = (inBackup[k] || 0) + 1; });
      const live: Record<string, number> = {};
      for (let from = 0; ; from += 1000) {
        const { data: page } = await svc.from('records').select('school_id,collection,deleted').range(from, from + 999);
        if (!page || !page.length) break;
        page.filter((r: any) => !r.deleted).forEach((r: any) => { const k = r.school_id + ':' + r.collection; live[k] = (live[k] || 0) + 1; });
        if (page.length < 1000) break;
      }
      const keys = Array.from(new Set([...Object.keys(inBackup), ...Object.keys(live)])).sort();
      const rows = keys.map((k) => ({ set: k, backup: inBackup[k] || 0, live: live[k] || 0 }));
      return out({ ok: bad === 0, backup_at: b.at, total_in_backup: recs.length, malformed: bad, rows });
    }
    if (action === 'restore') {
      const { data: b } = await svc.from('backups').select('data').eq('id', body.id).single();
      if (!b) return out({ error: 'Backup not found' }, 404);
      await svc.rpc('nightly_backup');
      const recs = (b.data.records || []).map((r: any) => ({ collection: r.collection, id: r.id, data: r.data, sid: r.sid, cls: r.cls, house: r.house, deleted: r.deleted, school_id: r.school_id || 'rr' }));
      for (let i = 0; i < recs.length; i += 500) await svc.from('records').upsert(recs.slice(i, i + 500), { onConflict: 'school_id,collection,id' });
      return out({ ok: true, restored: recs.length });
    }
    return out({ error: 'Unknown action' }, 400);
  } catch (e) { return out({ error: String((e as Error).message || e) }, 500); }
});

