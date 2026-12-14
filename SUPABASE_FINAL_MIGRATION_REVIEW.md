# HealthGuide Myanmar — Priority 0 Final Migration Review

**Review status:** Conditional design approval only; this is not project-owner approval to execute.  
**Execution status:** No SQL was executed. No remote Supabase connection or change was made. No application file was changed.  
**Remote-state source:** The database findings in this report are the project-owner's latest Dashboard inspection results. They were not independently re-read from the remote project.

## 1. Executive result

The proposed trigger approach is compatible with the active frontend. `features.js` calls `supabase.auth.signUp()` with `options.data.name`; after sign-in, `setSupabaseUser()` reads the user's `profiles` row and throws if it is missing. No active signup/login code inserts or upserts a profile. There is no current profile-edit feature, so a `profiles` UPDATE policy is not required.

The migration is designed to:

- create one `AFTER INSERT` trigger on `auth.users`;
- use a `SECURITY DEFINER` PL/pgSQL function owned by `postgres`, with an empty `search_path` and no browser-role `EXECUTE` grant;
- create every new profile explicitly with role `user`, copying metadata key `name` and coalescing nullable email/name inputs to empty strings for non-null columns;
- add profiles only for existing Auth users who have no profile, without updating any existing profile;
- leave all existing tables, policies, profile rows, admin roles, and `is_healthguide_admin()` unchanged.

The migration is **not ready to execute solely on the basis of this review**. The missing-profile backfill count and all live preconditions must be checked immediately before a later, explicitly approved run. Exact policy expressions and table grants should also be checked in the Dashboard, as described below.

## 2. Approved changes in the proposed migration

“Approved” here means accepted by this static code review as a suitable design; the project owner still must approve any database execution.

1. **Trigger-based profile creation fits the application.** The active signup flow sends the `name` metadata field; login only selects the profile. Trigger creation avoids adding client `INSERT` privileges or changing the UI/auth flow.
2. **Role escalation is prevented in the proposed path.** The function writes literal `'user'`; it never reads a role from user metadata. The existing self-insert policy also requires the caller's own UUID and role `user`. There is no UPDATE policy.
3. **Existing profile data is preserved.** Both trigger and backfill use `ON CONFLICT (id) DO NOTHING`. The backfill filters to missing IDs. The migration contains no UPDATE, DELETE, TRUNCATE, table/policy drop, or role promotion.
4. **Function identity is checked.** The migration creates the function only if absent. If the same name already exists, it compares the entire stored `prosrc` with the expected body and checks owner, language, return type, argument count, `SECURITY DEFINER`, exact `search_path`, volatility, strictness, set-returning/leakproof/parallel attributes. It requires owner `postgres`; a mismatch raises an exception instead of replacing the function.
5. **Function grants are constrained.** It revokes browser/public execute from the dedicated trigger function and checks for remaining execute grants to `anon`, `authenticated`, or unexpected non-owner roles. It checks `is_healthguide_admin()` owner/security/search_path and anon/authenticated execute status but does not alter that helper.
6. **Reruns are designed to be idempotent.** A rerun accepts only the expected trigger/function, does not create a duplicate trigger, and the missing-profile insert is protected by both `WHERE NOT EXISTS` and `ON CONFLICT DO NOTHING`.

## 3. Active application and signup behavior verified

- In `features.js`, `supabaseSaveAuth()` calls `signUp({ email, password, options: { data: { name: ... } } })`; the form field is `name`. It does not send `full_name`.
- The login path calls `signInWithPassword()`.
- `setSupabaseUser()` selects `role, display_name, email` from `profiles`; it does not insert, update, or upsert a profile.
- The existing UI has no profile edit form or profile update request.
- Admin data loading also selects profiles. Database RLS, not the browser's `hgRole` flag, must remain the authorization boundary.

### Email confirmation behavior

- **Confirmation enabled:** Supabase creates the Auth row and runs the database `AFTER INSERT` trigger in that transaction. The browser receives a user without a session, displays the confirmation message, and returns to login without trying to read the profile. After confirmation and login, `setSupabaseUser()` reads the already-created profile.
- **Confirmation disabled:** signup returns a session. The trigger has already created the profile before the Auth response; the app proceeds to `setSupabaseUser()` and reads it immediately.
- If the trigger function raises an error, the Auth row creation can fail and Supabase may show a database error saving the user. This is why the migration must be applied and tested as a whole in a controlled environment.

### NULL handling

The active schema defines `email` and `display_name` as `NOT NULL`. The function/backfill use `coalesce(email, '')` and `coalesce(raw_user_meta_data ->> 'name', '')`, and explicitly set `role='user'`; this avoids null violations. The current email signup form requires an email and name, so a NULL email is not a normal UI path. Missing name metadata can occur through another Auth creation path and is handled as an empty display name.

## 4. Preconditions compared with the latest documented Dashboard inspection

| Precondition | Latest documented result | Review |
|---|---|---|
| `profiles`, `favorites`, `feedback`, `user_activity` exist | All four exist | Matches. |
| RLS on all four | Enabled on all four | Matches. The migration rechecks this. |
| Profile fields | `id`, `email`, `display_name`, `role`, `created_at`, `updated_at`; role default is `user` | Matches the expected schema. The migration additionally requires specific types, non-null constraints, timestamp defaults, and a unique `id`; confirm these exact details from the Dashboard immediately before execution. |
| Profile SELECT policy | `Read own profile or admin reads all` exists | Name matches. Confirm its complete expression and role scope still mean own-profile OR verified admin before execution; the migration checks the policy name/markers and policy count, not a full parsed Boolean equivalence proof. |
| Profile INSERT policy | `Users create own user profile`; check requires `auth.uid() = id` and `role = 'user'` | Matches reported behavior. Confirm it is scoped to `authenticated` and no other `INSERT`/`ALL` profile policy exists; the migration checks these conditions. |
| Profile UPDATE policy | None | Matches; no update policy will be added. |
| `auth.users`/`profiles` triggers | No signup trigger on either table was found | Matches. The migration fails closed if unexpected triggers appear. |
| `is_healthguide_admin()` | Exists, SECURITY DEFINER, owner `postgres`, empty search_path; `anon` cannot execute and `authenticated` can | Matches. The migration verifies these attributes/privileges and leaves the function unchanged. |
| Authenticated profile read grant | Not listed in the latest findings | The active app requires it. The migration now checks `public` schema USAGE and `profiles` SELECT for `authenticated`, and stops rather than granting either permission. |
| Existing Auth users with no profile | Count not supplied | Must be previewed before execution; the migration backfills all such Auth users as role `user`. |
| Intended admins with no profile | Not supplied | Must be checked against the private pre-migration snapshot. The migration does not infer or grant admin status. |

## 5. Required corrections / manual checks before execution

1. **Verify the entire live SELECT policy expression and table privileges.** The migration checks expected names, key markers, policy roles/counts, and the current app's profile SELECT grant, but it does not parse/compare the policy expression as a complete Boolean tree. In Dashboard, confirm the full expression is exactly scoped to own profile or `is_healthguide_admin()`, with no permissive extra branch. Also confirm effective `authenticated` SELECT access. Do not weaken policies to make the migration pass.
2. **Check the backfill impact.** Run a read-only count of `auth.users` without a matching `profiles` row and compare the intended administrator list. The migration will create a `user` profile for every missing UUID, including unconfirmed Auth users. Any intended admin without a profile will remain a regular user until the owner separately verifies and promotes that exact account.
3. **M8 failure-layer wording is corrected in the current test plan.** A direct profile INSERT can fail because the role lacks table INSERT privilege or because RLS rejects it. Check the effective grant first; record which layer denied the attempt. Do not add an INSERT grant just to make the test run.
4. **INSERT-policy equality operand order is handled by the local preflight.** The current `SUPABASE_SAFE_MIGRATION.sql` accepts either compact `id=...auth.uid()` or `...auth.uid()=id` marker ordering while retaining the `role='user'`, `authenticated` role, and no-`OR` checks. This fixes the known false rejection without editing or weakening the stored policy. It remains a text-marker preflight, not a proof of Boolean equivalence; inspect the complete live `WITH CHECK` expression manually before execution.
5. **Treat NULL email testing as conditional.** The app uses email signup and requires an email. Test missing `name` metadata in staging; only test NULL email if a supported Auth provider can create such an Auth row. Do not insert directly into `auth.users` for a test.
6. **Email-change synchronization is out of scope.** The new trigger is INSERT-only. A later Auth email change will not update `profiles.email`; active UI has no email-change flow. If that feature is added, design and review a separate update path that cannot change roles.

No correction to the application is required for profile creation. The active app already matches the trigger approach. No profile UPDATE policy should be introduced for the current feature set.

## 6. Remaining risks and limits

- **Backfill is an additive data change.** Existing profile rows remain untouched, but the migration may add multiple profile rows for older Auth accounts, including unconfirmed accounts. Owner approval should explicitly cover this behavior and the previewed count.
- **Missing-profile admin handling:** an Auth user with no profile is backfilled as `user`, even if the owner intended that account to be admin. This is safe by default but requires a separate, exact-account owner action after the migration.
- **Email sync:** later Auth email changes leave the public profile email stale. No current frontend feature depends on changing it, but the admin list may display the profile value.
- **Setup documentation conflict:** active `supabase/SETUP.md` discusses running the full fresh-install schema if partial SQL was run. Do not follow that instruction on the live project. Use only the reviewed migration file after approval; reconcile setup docs in a later scoped task.
- **Runtime not verified:** this was a static review. The function owner/definition/ACL checks are enforced by SQL but cannot be observed as installed before execution. PostgreSQL parsing, actual SQL Editor role, actual policy expression output, and trigger behavior remain untested by design.
- **Fail-closed behavior:** if types, defaults, policies, grants, triggers, or function state differ, an exception should abort the explicit transaction. Stop on any error; do not run fragments or remove the guards.

## 7. Exact execution instructions (for a later explicitly approved run)

These are instructions only; **do not execute until the project owner explicitly approves the exact migration and backfill.**

### Before opening the migration

1. In Supabase Dashboard, verify the project name/reference matches HealthGuide Myanmar's configured project.
2. Confirm a current backup/export is available and privately save a before-snapshot of every existing `profiles` row, including `id`, `email`, `display_name`, `role`, `created_at`, `updated_at`; record intended admin IDs separately.
3. In SQL Editor, run only read-only queries to confirm: the missing-profile count; the complete profile policy expressions/roles; `authenticated` SELECT grant; exact profile column types/nullability/defaults/unique ID; current trigger list; and the `is_healthguide_admin()` definition/owner/ACL. Compare results to the preconditions above.
4. If any precondition differs, stop and revise the migration with a new review. Do not run the full `supabase/schema.sql`, `fix-signup-trigger.sql`, or `make-admin.sql` as a substitute.

Read-only query set for that manual check:

```sql
-- Preview how many profiles the migration would add. Save the count privately.
select count(*) as auth_users_missing_profiles
from auth.users u left join public.profiles p on p.id = u.id
where p.id is null;

-- Identify the subset of missing profiles that belong to unconfirmed users.
select count(*) as unconfirmed_auth_users_missing_profiles
from auth.users u left join public.profiles p on p.id = u.id
where p.id is null and u.email_confirmed_at is null;

-- Inspect the exact profile policies, their target roles, and expressions.
select policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'public' and tablename = 'profiles'
order by policyname;

-- Confirm profile access grants required by the current app.
select has_schema_privilege('authenticated', 'public', 'USAGE') as authenticated_public_usage,
       has_table_privilege('authenticated', 'public.profiles', 'SELECT') as authenticated_profile_select;

-- Inspect exact profile columns, types, nullability, and defaults.
select column_name, udt_name, is_nullable, column_default
from information_schema.columns
where table_schema = 'public' and table_name = 'profiles'
order by ordinal_position;

-- Confirm profiles.id has a unique/primary-key index for ON CONFLICT (id).
select indexname, indexdef
from pg_indexes
where schemaname = 'public' and tablename = 'profiles';

-- Inspect non-internal triggers on both relevant tables.
select n.nspname as schema_name, c.relname as table_name,
       t.tgname, pg_get_triggerdef(t.oid) as trigger_definition
from pg_trigger t
join pg_class c on c.oid = t.tgrelid
join pg_namespace n on n.oid = c.relnamespace
where not t.tgisinternal
  and ((n.nspname = 'auth' and c.relname = 'users')
       or (n.nspname = 'public' and c.relname = 'profiles'));

-- Recheck the existing admin helper's owner, security/path, and effective grants.
select r.rolname as owner, p.prosecdef, p.proconfig,
       has_function_privilege('anon', p.oid, 'EXECUTE') as anon_can_execute,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') as authenticated_can_execute
from pg_proc p join pg_roles r on r.oid = p.proowner
where p.oid = 'public.is_healthguide_admin()'::regprocedure;

-- Privately snapshot all existing profile fields, including admins.
select id, email, display_name, role, created_at, updated_at
from public.profiles
order by id;
```

### Apply the reviewed file

1. Open `SUPABASE_SAFE_MIGRATION.sql` from the active project folder.
2. In the verified project's **SQL Editor**, open a new query and paste the entire file from `BEGIN;` through `COMMIT;`. Do not select/run individual blocks.
3. Confirm the SQL Editor is executing as database role `postgres` (the file explicitly aborts otherwise).
4. Run once. Expect the migration to complete through `COMMIT`. If any preflight exception or SQL error occurs, stop; the explicit transaction is intended to roll back. Do not rerun a selected fragment or remove a guard.
5. Save the result and run the verification steps below. Do not assign admin roles as part of this migration.

## 8. Verification instructions after a successful approved run

Run these as read-only checks in SQL Editor; keep IDs/emails private:

```sql
-- No Auth user should remain without a profile after the missing-only backfill.
select count(*) as auth_users_missing_profile
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null;

-- Confirm one enabled row-level AFTER INSERT trigger and its function.
select t.tgname, t.tgenabled, pg_get_triggerdef(t.oid) as trigger_definition,
       p.proname as function_name
from pg_trigger t
join pg_class c on c.oid = t.tgrelid
join pg_namespace n on n.oid = c.relnamespace
join pg_proc p on p.oid = t.tgfoid
where n.nspname = 'auth' and c.relname = 'users'
  and t.tgname = 'on_auth_user_created_healthguide_safe_v1'
  and not t.tgisinternal;

-- Verify the installed trigger-function owner, security mode, path and full DDL.
select r.rolname as owner, p.prosecdef, p.proconfig,
       p.prosrc, pg_get_functiondef(p.oid) as full_definition
from pg_proc p
join pg_roles r on r.oid = p.proowner
where p.oid = 'public.healthguide_create_profile_safe_v1()'::regprocedure;

-- Confirm browser roles cannot directly execute the trigger function.
select has_function_privilege('anon', 'public.healthguide_create_profile_safe_v1()', 'EXECUTE') as anon_can_execute,
       has_function_privilege('authenticated', 'public.healthguide_create_profile_safe_v1()', 'EXECUTE') as authenticated_can_execute;
```

Expected: zero missing-profile count; one enabled trigger; owner `postgres`; `prosecdef = true`; `proconfig` contains only empty `search_path`; exact body matches the reviewed file; both browser-role execute results are false. Compare every pre-existing profile field/admin row to the saved snapshot. New rows are permitted only for previously missing Auth UUIDs and must have role `user`.

## 9. Rollback instructions

Only the project owner should roll back after reviewing the impact. This rollback stops future Auth INSERTs from creating profiles; because the current app has no client-side profile insert, signups will again lack a profile until a replacement is deployed.

```sql
begin;
drop trigger if exists on_auth_user_created_healthguide_safe_v1 on auth.users;
commit;
```

Do **not** drop the helper function as part of routine rollback. The migration intentionally retains it. Do not delete profiles created by the backfill; rollback preserves all existing and newly created profile data. If the migration transaction itself fails before `COMMIT`, do not run this rollback—the failed transaction should have applied no changes; verify trigger state read-only first.

## 10. Testing instructions

- Use staging where possible. Do not use real users for destructive or repeated signup tests.
- After approval and successful migration, complete M1–M14 in `MIGRATION_TEST_PLAN.md`, with the M8 grant-layer clarification above.
- At minimum, test new signup/login with confirmation enabled and disabled; missing `name` metadata; existing regular/admin profile fields; backfill of a designated missing profile; admin data access vs localStorage role spoofing; profile role escalation denial; function owner/path/ACL; and an idempotent second run.
- Take the before-snapshot before migration and verify exact preservation afterwards. If any field, admin role, policy, or unrelated record differs, stop rollout and investigate; do not “repair” by rerunning the full schema.

## 11. Decision requested

Review the proposed backfill scope and the exact preconditions above. The migration is **not executed and remains awaiting explicit project-owner approval**. Priority 1–5 development has not started.
