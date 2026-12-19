-- Fix 2: the staff ID lookup's try limit now works.
-- Before, a wrong code was recorded and then the function raised an error, which undid the record,
-- so the "10 wrong codes in 10 minutes" limit never triggered. Now it answers {error} instead of raising,
-- so the record is kept. Answers: {"error":"wrong_code"|"too_many"} or {"hits":[{name,title,login}]}.
drop function if exists public.find_login(text, text, text);
create function public.find_login(p_code text, p_query text, p_school text)
 returns jsonb language plpgsql security definer set search_path to '' as $function$
declare salt text; want text; q text := lower(trim(coalesce(p_query, ''))); hits jsonb;
begin
  if (select count(*) from public.lookup_attempts where at > now() - interval '10 minutes') >= 10 then
    return jsonb_build_object('error', 'too_many');
  end if;
  select value into salt from public.app_settings where key = 'lookup_salt';
  select value into want from public.app_settings where key = 'lookup_code_hash';
  if want is null or encode(extensions.digest(salt || coalesce(p_code, ''), 'sha256'), 'hex') <> want then
    insert into public.lookup_attempts default values;
    delete from public.lookup_attempts where at < now() - interval '1 day';
    return jsonb_build_object('error', 'wrong_code');
  end if;
  if length(q) < 2 then return jsonb_build_object('hits', '[]'::jsonb); end if;
  select coalesce(jsonb_agg(jsonb_build_object('name', s.name, 'title', s.title, 'login', s.login) order by s.name), '[]'::jsonb) into hits
  from (
    select r.data->>'name' as name, r.data->>'title' as title, r.data->>'login' as login
    from public.records r
    where r.collection = 'staff' and coalesce(r.deleted, false) = false
      and r.school_id is not distinct from p_school
      and coalesce(r.data->>'status', 'Active') = 'Active'
      and coalesce(r.data->>'role', '') not in ('admin', 'commissioner', 'guest', 'parent', 'student')
      and coalesce(r.data->>'login', '') <> ''
      and lower((r.data->>'name') || ' ' || coalesce(r.data->>'title', '')) like '%' || replace(replace(q, '%', ''), '_', '') || '%'
    order by 1 limit 8) s;
  return jsonb_build_object('hits', hits);
end $function$;
revoke all on function public.find_login(text, text, text) from public;
grant execute on function public.find_login(text, text, text) to anon, authenticated;
