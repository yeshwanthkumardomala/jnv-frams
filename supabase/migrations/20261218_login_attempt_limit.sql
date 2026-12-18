-- Login attempt limit: 5 wrong passwords within 15 minutes lock a login for 15 minutes.
-- Applied to the project on 2026-12-18. The hook must also be switched on in the dashboard:
-- Authentication > Auth Hooks > Password verification > Postgres function > public.hook_password_attempt
create table if not exists public.login_attempts (user_id uuid primary key, fails int not null default 0, first_fail_at timestamptz, last_fail_at timestamptz, locked_until timestamptz);
create table if not exists public.login_failures (id bigserial primary key, user_id uuid not null, at timestamptz not null default now());
create index if not exists login_failures_user_at on public.login_failures (user_id, at desc);
alter table public.login_attempts enable row level security;
alter table public.login_failures enable row level security;
revoke all on public.login_attempts, public.login_failures from anon, authenticated, public;
grant all on public.login_attempts, public.login_failures to supabase_auth_admin;
grant usage, select on sequence public.login_failures_id_seq to supabase_auth_admin;
create policy auth_admin_attempts on public.login_attempts for all to supabase_auth_admin using (true) with check (true);
create policy auth_admin_failures on public.login_failures for all to supabase_auth_admin using (true) with check (true);

create or replace function public.hook_password_attempt(event jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (event->>'user_id')::uuid;
  ok boolean := coalesce((event->>'valid')::boolean, false);
  r public.login_attempts; had boolean; mins int;
begin
  select * into r from public.login_attempts where user_id = uid;
  had := found;
  if had and r.locked_until is not null and r.locked_until > now() then
    mins := greatest(1, ceil(extract(epoch from (r.locked_until - now())) / 60)::int);
    return jsonb_build_object('decision', 'reject', 'message', 'Too many wrong passwords. Try again in ' || mins || ' minutes, or ask your school administrator to unlock this login.', 'should_logout_user', false);
  end if;
  if ok then
    if had then delete from public.login_attempts where user_id = uid; end if;
    return jsonb_build_object('decision', 'continue');
  end if;
  insert into public.login_failures (user_id) values (uid);
  if random() < 0.02 then delete from public.login_failures where at < now() - interval '30 days'; end if;
  if not had or r.first_fail_at is null or r.first_fail_at < now() - interval '15 minutes' then
    insert into public.login_attempts (user_id, fails, first_fail_at, last_fail_at, locked_until) values (uid, 1, now(), now(), null)
      on conflict (user_id) do update set fails = 1, first_fail_at = now(), last_fail_at = now(), locked_until = null;
  else
    update public.login_attempts set fails = fails + 1, last_fail_at = now(), locked_until = case when fails + 1 >= 5 then now() + interval '15 minutes' else null end where user_id = uid;
  end if;
  return jsonb_build_object('decision', 'continue');
end $$;
revoke execute on function public.hook_password_attempt(jsonb) from anon, authenticated, public;
grant execute on function public.hook_password_attempt(jsonb) to supabase_auth_admin;
-- public.recent_failures() and public.unlock_login(text): admin-only helpers (Super admin: all schools; school admin: own school). See the project's migration history.
