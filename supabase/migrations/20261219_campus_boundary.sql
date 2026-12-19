-- Campus boundary geotag (19 Dec 2026). NOT applied yet: run only after the owner checks the preview and says yes.
--
-- campus     : the school's boundary (corners + margin). Every staff member can read it (the check runs on their device,
--              also offline). Only the Super admin and the school admin can change it (empty write list; can_access lets
--              those two roles through before it looks at this table).
-- campusLog  : inside / outside / unclear for each staff check-in, one row per person per day. All staff can read it.
--              Principal, VP and office can mark a row reviewed.
-- geoLog     : exact readings (latitude, longitude, accuracy). Only principal, VP, office (plus Super admin and school
--              admin) can read them. Staff add them through log_geo() below, which only inserts, never edits.
--              Rows older than 30 days are emptied and marked deleted every night.
-- Students are never checked, so no student data is involved.

insert into public.collection_perms (collection, read_roles, write_roles) values
  ('campus',    array['principal','vp','teacher','warden','office','nurse','gate','staff'], array[]::text[]),
  ('campusLog', array['principal','vp','teacher','warden','office','nurse','gate','staff'], array['principal','vp','teacher','warden','office','nurse','gate','staff']),
  ('geoLog',    array['principal','vp','office'], array[]::text[])
on conflict (collection) do update set read_roles = excluded.read_roles, write_roles = excluded.write_roles;

-- Adds new exact readings for the caller's own school. Staff cannot read geoLog, so a normal upsert would be refused;
-- this step inserts new rows only (an id that already exists is skipped) and never changes or deletes a reading.
create or replace function public.log_geo(p_school text, p_rows jsonb)
returns integer
language plpgsql
security definer
set search_path to ''
as $$
declare p public.profiles; r jsonb; n integer := 0;
begin
  select * into p from public.profiles where id = auth.uid() and status = 'Active';
  if not found or p.role in ('guest','parent','student','commissioner') then raise exception 'Not allowed'; end if;
  if p.role <> 'admin' and p.school_id is distinct from p_school then raise exception 'Not your school'; end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 500 then raise exception 'Bad rows'; end if;
  for r in select * from jsonb_array_elements(p_rows) loop
    continue when coalesce(r->>'id','') !~ '^GL-[a-z0-9]{6,20}$';
    continue when (r->>'lat') is null or (r->>'lng') is null;
    insert into public.records (school_id, collection, id, data, sid, cls, house, deleted, updated_at, updated_by)
    values (p_school, 'geoLog', r->>'id',
            jsonb_build_object('id', r->>'id', 'at', left(r->>'at', 16), 'who', left(r->>'who', 20), 'by', left(r->>'by', 20),
                               'kind', left(r->>'kind', 10), 'ref', left(coalesce(r->>'ref',''), 30),
                               'lat', (r->>'lat')::numeric, 'lng', (r->>'lng')::numeric, 'acc', (r->>'acc')::numeric,
                               'status', left(r->>'status', 10), 'dist', r->'dist'),
            null, null, null, false, now(), auth.uid())
    on conflict (school_id, collection, id) do nothing;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.log_geo(text, jsonb) from public, anon;
grant execute on function public.log_geo(text, jsonb) to authenticated;

-- Drops exact readings after 30 days (inside / outside stays in campusLog and on duty photos). Devices remove them on next sync.
create or replace function public.expire_geo()
returns void
language sql
security definer
set search_path to ''
as $$
  update public.records
     set data = jsonb_build_object('id', id, 'expired', true), deleted = true, updated_at = now()
   where collection = 'geoLog' and coalesce(deleted, false) = false
     and coalesce(data->>'at', '') < to_char((now() at time zone 'Asia/Kolkata') - interval '30 days', 'YYYY-MM-DD"T"HH24:MI');
$$;
revoke all on function public.expire_geo() from public, anon, authenticated;
select cron.schedule('nivas-expire-geo', '15 16 * * *', 'select public.expire_geo()');  -- 21:45 IST, before the 22:00 backup
