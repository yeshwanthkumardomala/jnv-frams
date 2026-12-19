-- Fix 3: close what a self-signed-up guest could reach.
-- Media files: only staff roles (and the file's own uploader, and the Super admin) can read them.
-- Before: anyone signed in except parents, so guests, students and the commissioner could read every file.
alter policy media_read on storage.objects to authenticated
  using (bucket_id = 'media' and (
    public.is_admin()
    or (storage.foldername(name))[1] = (select auth.uid())::text
    or coalesce((select (public.me()).role), '') = any (array['schooladmin','principal','vp','teacher','warden','office','nurse','gate','staff'])));

-- Activity log: the writer is always the signed-in person (a caller can no longer name someone else),
-- and guests cannot add entries.
create or replace function public.audit_chain()
 returns trigger language plpgsql security definer set search_path to '' as $function$
declare last_hash text;
begin
  perform pg_advisory_xact_lock(7001);
  select hash into last_hash from public.audit_log order by seq desc limit 1;
  new.prev_hash := coalesce(last_hash, repeat('0', 64));
  if auth.uid() is not null then
    new.by_id := auth.uid();
    new.by_role := (select role from public.profiles where id = auth.uid());
  end if;  -- server-side writes (no signed-in user) keep what they pass
  new.at := now();
  new.hash := encode(extensions.digest(new.prev_hash || '|' || new.at::text || '|' || coalesce(new.by_id::text,'') || '|' || coalesce(new.area,'') || '|' || coalesce(new.what,''), 'sha256'), 'hex');
  return new;
end $function$;

alter policy audit_ins on public.audit_log to authenticated
  with check (coalesce((select (public.me()).role), 'guest') <> 'guest');
