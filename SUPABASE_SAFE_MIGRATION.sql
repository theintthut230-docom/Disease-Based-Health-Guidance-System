-- HealthGuide Myanmar: safe profile-trigger migration
--
-- PRECONDITIONS (verified by the project owner on the intended Supabase project):
--   * public.profiles, favorites, feedback, user_activity exist; RLS is enabled.
--   * profiles has id, email, display_name, role, created_at, updated_at.
--   * email/display_name/role are NOT NULL; created_at/updated_at have defaults.
--   * "Read own profile or admin reads all" SELECT policy exists.
--   * "Users create own user profile" INSERT policy requires own id and role='user'.
--   * No profile-creation trigger exists on auth.users; no trigger exists on profiles.
--   * No UPDATE policy exists on profiles.
--   * public.is_healthguide_admin() is SECURITY DEFINER, owned by postgres,
--     search_path is empty, and execute is granted to authenticated only.
--
-- This migration is additive. It creates only a narrowly-scoped trigger function
-- and auth.users INSERT trigger, then inserts a default-role profile only for an
-- existing Auth user who currently has no profile. Existing profiles/roles are
-- never updated. It does not alter existing policies, grants, tables, or other
-- user data. Run only after reviewing the live project and this file. Do not run
-- the full schema.sql as a live migration.

begin;

-- Fail closed if the inspected schema/policies/triggers have changed since review.
do $preflight$
declare
  v_select_qual text;
  v_select_roles text;
  v_insert_check text;
  v_insert_roles text;
  v_insert_compact text;
  v_auth_trigger record;
  v_profile_trigger_name text;
  v_admin_function oid;
  v_admin_owner text;
  v_admin_security_definer boolean;
  v_admin_config text[];
begin
  if current_user <> 'postgres' then
    raise exception 'Preflight failed: run this reviewed migration as postgres in the Supabase SQL Editor; no changes applied.';
  end if;

  if to_regclass('public.profiles') is null then
    raise exception 'Preflight failed: public.profiles is missing; no changes applied.';
  end if;

  if not exists (
    select 1 from pg_class c
    where c.oid = 'public.profiles'::regclass and c.relrowsecurity
  ) then
    raise exception 'Preflight failed: RLS is not enabled on public.profiles; no changes applied.';
  end if;

  -- The active application must be able to read the caller's profile after
  -- signup/login. Do not grant access here; stop if the existing grant is absent.
  if not has_schema_privilege('authenticated', 'public', 'USAGE')
     or not has_table_privilege('authenticated', 'public.profiles', 'SELECT') then
    raise exception 'Preflight failed: authenticated lacks public schema/profile SELECT access required by the current app; no changes applied.';
  end if;

  if exists (
    select 1 from (values ('favorites'), ('feedback'), ('user_activity')) as t(table_name)
    where not exists (
      select 1 from pg_class c
      where c.oid = to_regclass('public.' || t.table_name) and c.relrowsecurity
    )
  ) then
    raise exception 'Preflight failed: one of the other reviewed tables is missing or has RLS disabled; no changes applied.';
  end if;

  if exists (
    select required.column_name
    from (values ('id'), ('email'), ('display_name'), ('role'), ('created_at'), ('updated_at'))
      as required(column_name)
    where not exists (
      select 1 from information_schema.columns c
      where c.table_schema = 'public'
        and c.table_name = 'profiles'
        and c.column_name = required.column_name
    )
  ) then
    raise exception 'Preflight failed: public.profiles columns differ from the reviewed schema; no changes applied.';
  end if;

  if exists (
    select 1 from (values
      ('id', 'uuid'), ('email', 'text'), ('display_name', 'text'), ('role', 'text'),
      ('created_at', 'timestamptz'), ('updated_at', 'timestamptz')
    ) as expected(column_name, expected_type)
    join information_schema.columns c
      on c.table_schema = 'public' and c.table_name = 'profiles'
     and c.column_name = expected.column_name
    where c.udt_name <> expected.expected_type
       or (expected.column_name in ('email', 'display_name', 'role') and c.is_nullable <> 'NO')
       or (expected.column_name in ('created_at', 'updated_at') and c.column_default is null)
       or (expected.column_name = 'role' and lower(coalesce(c.column_default, '')) not like '%user%')
  ) then
    raise exception 'Preflight failed: profile types/nullability/defaults differ from the reviewed schema; no changes applied.';
  end if;

  if not exists (
    select 1
    from pg_index i
    join pg_attribute a on a.attrelid = i.indrelid and a.attname = 'id'
    where i.indrelid = 'public.profiles'::regclass
      and i.indisunique and i.indisvalid and i.indnkeyatts = 1
      and i.indkey[0] = a.attnum
  ) then
    raise exception 'Preflight failed: profiles.id lacks the unique constraint required for safe conflict handling; no changes applied.';
  end if;

  select lower(coalesce(p.qual, '')), array_to_string(p.roles, ',')
  into v_select_qual, v_select_roles
  from pg_policies p
  where p.schemaname = 'public' and p.tablename = 'profiles'
    and p.policyname = 'Read own profile or admin reads all' and p.cmd = 'SELECT';
  if v_select_qual is null
     or position('auth.uid' in v_select_qual) = 0
     or position('id' in v_select_qual) = 0
     or position('is_healthguide_admin' in v_select_qual) = 0
     or position(' or ' in v_select_qual) = 0
     or v_select_roles is distinct from 'authenticated' then
    raise exception 'Preflight failed: expected profile SELECT policy is missing or differs; no changes applied.';
  end if;

  if (
    select count(*) from pg_policies p
    where p.schemaname = 'public' and p.tablename = 'profiles'
      and p.cmd in ('SELECT', 'ALL')
  ) <> 1 then
    raise exception 'Preflight failed: additional profile SELECT/ALL policies exist; review privacy before continuing; no changes applied.';
  end if;

  select lower(coalesce(p.with_check, '')), array_to_string(p.roles, ',')
  into v_insert_check, v_insert_roles
  from pg_policies p
  where p.schemaname = 'public' and p.tablename = 'profiles'
    and p.policyname = 'Users create own user profile' and p.cmd = 'INSERT';
  v_insert_compact := regexp_replace(coalesce(v_insert_check, ''), '[[:space:]]', '', 'g');
  -- Accept either spelling of the same equality: id = auth.uid() or
  -- auth.uid() = id. This text check does not alter the stored RLS policy;
  -- the complete live expression still requires manual review.
  if v_insert_check is null
     or position('auth.uid' in v_insert_check) = 0
     or not (
       position('id=' in v_insert_compact) > 0
       or position('=id' in v_insert_compact) > 0
     )
     or position('role=' in v_insert_compact) = 0
     or position('user' in v_insert_check) = 0
     or v_insert_check ~ '(^|[^a-z])or([^a-z]|$)'
     or v_insert_roles is distinct from 'authenticated' then
    raise exception 'Preflight failed: expected own-id, role=user profile INSERT policy is missing or differs; no changes applied.';
  end if;

  if (
    select count(*) from pg_policies p
    where p.schemaname = 'public' and p.tablename = 'profiles'
      and p.cmd in ('INSERT', 'ALL')
  ) <> 1 then
    raise exception 'Preflight failed: additional profile INSERT/ALL policies exist; review authorization before continuing; no changes applied.';
  end if;

  if exists (
    select 1 from pg_policies p
    where p.schemaname = 'public' and p.tablename = 'profiles' and p.cmd in ('UPDATE', 'ALL')
  ) then
    raise exception 'Preflight failed: a profiles UPDATE policy now exists. Review it before continuing; no changes applied.';
  end if;

  -- Verify the already-reviewed admin helper, but do not alter it.
  v_admin_function := to_regprocedure('public.is_healthguide_admin()');
  if v_admin_function is null then
    raise exception 'Preflight failed: public.is_healthguide_admin() is missing; no changes applied.';
  end if;
  select owner_role.rolname, p.prosecdef, p.proconfig
  into v_admin_owner, v_admin_security_definer, v_admin_config
  from pg_proc p
  join pg_roles owner_role on owner_role.oid = p.proowner
  where p.oid = v_admin_function;
  if v_admin_owner <> 'postgres'
     or not v_admin_security_definer
     or not coalesce(v_admin_config @> array['search_path=""'], false)
     or has_function_privilege('anon', v_admin_function, 'EXECUTE')
     or not has_function_privilege('authenticated', v_admin_function, 'EXECUTE') then
    raise exception 'Preflight failed: is_healthguide_admin() permissions/attributes differ from the reviewed state; no changes applied.';
  end if;

  -- Any non-internal Auth trigger other than this migration's exact trigger
  -- requires manual review, to avoid adding a second profile-creation path.
  for v_auth_trigger in
    select t.tgname, p.proname as function_name
    from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    join pg_proc p on p.oid = t.tgfoid
    where n.nspname = 'auth' and c.relname = 'users' and not t.tgisinternal
  loop
    if v_auth_trigger.tgname <> 'on_auth_user_created_healthguide_safe_v1'
       or v_auth_trigger.function_name <> 'healthguide_create_profile_safe_v1' then
      raise exception 'Preflight failed: unexpected auth.users trigger % -> %. Review before continuing; no changes applied.',
        v_auth_trigger.tgname, v_auth_trigger.function_name;
    end if;
  end loop;

  -- Existing profile-table triggers were absent during inspection; do not
  -- proceed if that has changed.
  select t.tgname into v_profile_trigger_name
  from pg_trigger t
  join pg_class c on c.oid = t.tgrelid
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relname = 'profiles' and not t.tgisinternal
  limit 1;
  if v_profile_trigger_name is not null then
    raise exception 'Preflight failed: unexpected trigger % exists on public.profiles; review before continuing; no changes applied.',
      v_profile_trigger_name;
  end if;
end
$preflight$;

-- Create the dedicated function only if absent. If this name already exists,
-- accept it only if its complete body and security-relevant attributes exactly
-- match this migration; never replace an unknown function.
do $function_check$
declare
  v_expected_source constant text := $expected_source$
begin
  insert into public.profiles (id, email, display_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    'user'
  )
  on conflict (id) do nothing;
  return new;
end;
$expected_source$;
  v_function oid;
  v_source text;
  v_owner text;
  v_language text;
  v_return_type text;
  v_arg_count smallint;
  v_security_definer boolean;
  v_config text[];
  v_is_strict boolean;
  v_returns_set boolean;
  v_is_leakproof boolean;
  v_parallel char;
  v_volatility char;
begin
  v_function := to_regprocedure('public.healthguide_create_profile_safe_v1()');
  if v_function is null then
    execute format(
      'create function public.healthguide_create_profile_safe_v1() returns trigger language plpgsql security definer set search_path = %L as $healthguide_body$%s$healthguide_body$',
      '', v_expected_source
    );
    v_function := to_regprocedure('public.healthguide_create_profile_safe_v1()');
  end if;

  select p.prosrc, owner_role.rolname, lang.lanname,
         p.prorettype::regtype::text, p.pronargs, p.prosecdef, p.proconfig,
         p.proisstrict, p.proretset, p.proleakproof, p.proparallel, p.provolatile
  into v_source, v_owner, v_language, v_return_type, v_arg_count,
       v_security_definer, v_config, v_is_strict, v_returns_set,
       v_is_leakproof, v_parallel, v_volatility
  from pg_proc p
  join pg_roles owner_role on owner_role.oid = p.proowner
  join pg_language lang on lang.oid = p.prolang
  where p.oid = v_function;

  if v_source is distinct from v_expected_source
     or v_owner <> 'postgres'
     or v_language <> 'plpgsql'
     or v_return_type <> 'trigger'
     or v_arg_count <> 0
     or not v_security_definer
     or v_config is distinct from array['search_path=""']
     or v_is_strict
     or v_returns_set
     or v_is_leakproof
     or v_parallel <> 'u'
     or v_volatility <> 'v' then
    raise exception 'Preflight failed: trigger function body, owner, search_path, or security attributes differ from the reviewed definition; no changes applied.';
  end if;
end
$function_check$;

-- Restrict direct calls to the trigger function. The trigger was created by the
-- project owner; normal browser roles do not need EXECUTE permission.
revoke all on function public.healthguide_create_profile_safe_v1()
  from public, anon, authenticated;

do $function_acl_check$
begin
  if has_function_privilege('anon', 'public.healthguide_create_profile_safe_v1()', 'EXECUTE')
     or has_function_privilege('authenticated', 'public.healthguide_create_profile_safe_v1()', 'EXECUTE') then
    raise exception 'Migration check failed: browser roles still have EXECUTE on the trigger function; transaction rolled back.';
  end if;

  if exists (
    select 1
    from pg_proc p,
         lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) acl
    where p.oid = 'public.healthguide_create_profile_safe_v1()'::regprocedure
      and acl.privilege_type = 'EXECUTE'
      and acl.grantee not in (0, p.proowner)
  ) then
    raise exception 'Migration check failed: an unexpected role has EXECUTE on the trigger function; transaction rolled back.';
  end if;
end
$function_acl_check$;

-- Create the signup trigger once; a repeat run leaves the existing matching
-- trigger untouched. The preflight rejects a same-name trigger with another
-- function and any other non-internal auth.users trigger.
do $trigger_check$
declare
  v_trigger_exists boolean;
begin
  select exists (
    select 1
    from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    join pg_proc p on p.oid = t.tgfoid
    where n.nspname = 'auth' and c.relname = 'users'
      and t.tgname = 'on_auth_user_created_healthguide_safe_v1'
      and p.proname = 'healthguide_create_profile_safe_v1'
      and not t.tgisinternal
      and (t.tgtype & 1) = 1 -- FOR EACH ROW
      and (t.tgtype & 4) = 4 -- INSERT
      and (t.tgtype & 122) = 0 -- not BEFORE, other events, or INSTEAD OF
  ) into v_trigger_exists;

  if not v_trigger_exists then
    if exists (
      select 1 from pg_trigger t
      join pg_class c on c.oid = t.tgrelid
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'auth' and c.relname = 'users'
        and t.tgname = 'on_auth_user_created_healthguide_safe_v1'
        and not t.tgisinternal
    ) then
      raise exception 'Preflight failed: the migration trigger name is already used by a different trigger; no changes applied.';
    end if;

    execute $ddl$
      create trigger on_auth_user_created_healthguide_safe_v1
      after insert on auth.users
      for each row execute function public.healthguide_create_profile_safe_v1()
    $ddl$;
  end if;
end
$trigger_check$;

-- Add profiles for pre-existing Auth users only when a matching profile is
-- absent. ON CONFLICT DO NOTHING makes this safe to rerun and preserves every
-- existing profile field and role, including admin roles. New signups are
-- covered by the trigger above. No Auth user is deleted or changed.
insert into public.profiles (id, email, display_name, role)
select u.id,
       coalesce(u.email, ''),
       coalesce(u.raw_user_meta_data ->> 'name', ''),
       'user'
from auth.users u
where not exists (
  select 1 from public.profiles p where p.id = u.id
)
on conflict (id) do nothing;

commit;

-- ROLLBACK (manual, only if this migration is the trigger being reversed):
--   begin;
--   drop trigger if exists on_auth_user_created_healthguide_safe_v1 on auth.users;
--   commit;
-- Leave the helper function in place during rollback. It is inert without the
-- trigger, and retaining it avoids deleting/replacing a function another object
-- may have begun using. Existing profiles and all user data remain untouched.
-- Profiles backfilled by this migration are intentionally retained on rollback.
-- Before rollback, verify no other trigger depends on the helper function.
