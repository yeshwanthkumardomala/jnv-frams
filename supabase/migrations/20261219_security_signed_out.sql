-- Fix 4: database checks answer only signed-in people. Rules that used to apply to everyone now apply to signed-in people,
-- so a signed-out visitor simply gets nothing. The preview and staff ID lookup functions stay public on purpose.
-- Fix 6 (speed) is folded in: auth.uid() is wrapped in (select ...) so it runs once per query, not per row.
alter policy audit_read on public.audit_log to authenticated;
alter policy face_del on public.face_enrol to authenticated;
alter policy face_read on public.face_enrol to authenticated;
alter policy face_read_own on public.face_enrol to authenticated
  using ((kind = 'student') and (school_id = public.my_school()) and exists (
    select 1 from public.profiles p where p.id = (select auth.uid()) and p.status = 'Active' and p.role = 'student' and face_enrol.person_id = any (p.student_ids)));
alter policy face_upd on public.face_enrol to authenticated;
alter policy face_write on public.face_enrol to authenticated;
alter policy hr_read on public.help_reports to authenticated
  using ((from_id = (select auth.uid())) or public.is_admin() or (('schooladmin' = any (public.my_roles())) and (school_id = public.my_school())));
alter policy hr_upd on public.help_reports to authenticated;
alter policy hr_ins on public.help_reports with check (from_id = (select auth.uid()));
alter policy prof_read on public.profiles to authenticated
  using ((id = (select auth.uid())) or public.is_admin() or (((public.me()).role <> all (array['parent','guest','student','commissioner'])) and ((public.me()).school_id = school_id)));
alter policy prof_self on public.profiles
  using (id = (select auth.uid()))
  with check ((id = (select auth.uid())) and (role = (select p1.role from public.profiles p1 where p1.id = (select auth.uid()))) and (status = 'Active'));
alter policy rec_ins on public.records to authenticated;
alter policy rec_read on public.records to authenticated;
alter policy rec_upd on public.records to authenticated;
alter policy req_ins on public.requests with check (from_id = (select auth.uid()));
alter policy req_read on public.requests to authenticated
  using ((from_id = (select auth.uid())) or ((select auth.uid()) = any (assigned_to)) or public.is_admin() or ((('principal' = any (public.my_roles())) or ('schooladmin' = any (public.my_roles()))) and (school_id = public.my_school())));
alter policy req_upd on public.requests to authenticated
  using ((from_id = (select auth.uid())) or ((select auth.uid()) = any (assigned_to)) or public.is_admin() or ((('principal' = any (public.my_roles())) or ('schooladmin' = any (public.my_roles()))) and (school_id = public.my_school())));
alter policy faces_obj_del on storage.objects to authenticated;
alter policy faces_obj_ins on storage.objects to authenticated;
alter policy faces_obj_read on storage.objects to authenticated;
alter policy faces_obj_upd on storage.objects to authenticated;

revoke execute on function public.can_access(text, text, text, text, boolean, text) from public, anon;
revoke execute on function public.is_face_manager() from public, anon;
revoke execute on function public.is_face_staff() from public, anon;
grant execute on function public.can_access(text, text, text, text, boolean, text) to authenticated;
grant execute on function public.is_face_manager() to authenticated;
grant execute on function public.is_face_staff() to authenticated;

-- Fix 5: signed-out visitors hold no table rights at all (they only ever reach the public functions).
-- Signed-in people keep read/write; TRUNCATE, TRIGGER and REFERENCES are removed (the app never uses them).
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
revoke truncate, trigger, references on all tables in schema public from authenticated;
alter default privileges for role postgres in schema public revoke all on tables from anon;
alter default privileges for role postgres in schema public revoke all on sequences from anon;
alter default privileges for role postgres in schema public revoke truncate, trigger, references on tables from authenticated;

-- Fix 6 (indexes): cover the six foreign keys the performance check flagged.
create index if not exists audit_log_school_id_idx on public.audit_log (school_id);
create index if not exists help_reports_from_id_idx on public.help_reports (from_id);
create index if not exists help_reports_school_id_idx on public.help_reports (school_id);
create index if not exists profiles_school_id_idx on public.profiles (school_id);
create index if not exists requests_from_id_idx on public.requests (from_id);
create index if not exists requests_school_id_idx on public.requests (school_id);
