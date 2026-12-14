# HealthGuide Myanmar — Supabase Schema and Authentication Migration Plan

**Status:** Prepared for review; no migration has been applied.  
**Scope:** Supabase schema and signup-to-profile planning only. No application code, remote database, tables, or records were changed.

## 1. Files inspected and compared

| File | Profile creation behavior | Notes |
|---|---|---|
| Active `supabase/schema.sql` | Creates `public.create_healthguide_profile()` and an `auth.users` trigger. A new Auth user gets a profile with the default `user` role. | Grants `SELECT` on profiles to authenticated users, but not `INSERT`; consistent with trigger-created profiles and the current client. The file uses `CREATE TABLE IF NOT EXISTS`, replaces policies by name, and drops/recreates the named trigger. |
| Alternate `work/healthguide/healthguide-myanmar-frontend၅/supabase/schema.sql` | Explicitly removes the profile trigger/function and creates an RLS policy for authenticated users to insert their own `user` profile. | Grants profile `SELECT, INSERT`; requires client code to insert a profile. Current active client does not do that. |
| Root `outputs/fix-signup-trigger.sql` | Drops the trigger and function, then adds an authenticated self-insert policy and grant. | Same no-trigger approach as the alternate schema. It assumes a later client insert step which is absent from the active client. It does not create profiles for existing Auth users. |
| Alternate `supabase/fix-signup-trigger.sql` | Same as the root helper. | Duplicate copy; not a separate strategy. |
| Active `supabase/SETUP.md` | Tells the operator to run the active schema and then promote an already registered account by updating its profile. | Assumes the trigger created that profile. This aligns with the active schema and client. The “run the complete file now” guidance must not be followed on a live project until its current state and the file's effects have been reviewed. |
| Alternate `supabase/SETUP.md` | Directs the operator to run the trigger-removal helper, create an Auth user, then run the admin SQL helper. Says the website creates the user's profile after login. | Conflicts with active `features.js`, which only selects the profile and never inserts/upserts one. |
| Root `outputs/make-admin.sql` and alternate `supabase/make-admin.sql` | Inserts/promotes a profile by selecting an Auth user with a hard-coded email; on conflict, sets role to `admin`. | Both copies contain a specific account email. This is a manual privileged operation and must not be run without confirming the exact target account. It also differs from the active schema's commented `UPDATE` method. |

The active project JavaScript was inspected to confirm behavior: `setSupabaseUser()` selects `role, display_name, email` from `profiles` and throws if the row is absent. `supabaseSaveAuth()` calls Supabase Auth signup, but does not insert a profile. It also cannot establish a profile until an Auth session exists (for example, when email confirmation is enabled, the user signs in after confirming).

## 2. Recommended signup-to-profile approach

**Use one database-managed `auth.users` trigger to create the profile.** This matches the active application as it exists today, while requiring no browser insert permission on `profiles` and no frontend change just to bootstrap a regular user's profile.

Expected flow:

1. Supabase Auth creates the Auth user.
2. The database trigger creates the associated `public.profiles` row with `role = 'user'` and the signup display name/email.
3. Email confirmation may still be required by Auth settings. Confirmation controls whether the user can establish a session; it is separate from profile creation.
4. Once signed in, the current client reads the profile. Admin status is granted separately by the project owner to the intended account; it is never supplied by signup metadata or the browser.

The trigger function should remain narrowly scoped: use a fixed/empty `search_path`, schema-qualify objects, set only identity/email/display-name fields, and preserve an existing `role` on conflict. Do not grant authenticated users `INSERT`, `UPDATE`, or `DELETE` on `profiles` for this flow. Existing RLS policy should permit users to read their own profile and admins to read profiles as currently designed.

This recommendation is conditional on the manual inspection in section 5. **It does not assert that the trigger is currently installed remotely.** If the live project has a different trigger or profile contract, first reconcile it with the owner and current data; do not apply either bundled schema blindly.

### Why not the self-insert alternative?

The alternate approach is valid only if the application explicitly creates a profile after authentication, handles retry/duplicate/profile bootstrap cases, and has a narrowly-scoped RLS insert policy. The active client has no such insert, so removing the trigger alone leaves a new Auth account without a profile and causes the current login flow to show `Supabase profile is missing`. Adding that client-side bootstrap is a separate application change and is not recommended for this migration because the trigger approach already matches the active client.

## 3. Admin role provisioning

- Admin accounts remain ordinary Supabase Auth accounts. There is no public admin registration flow.
- After the intended account has registered and the trigger-created profile has been confirmed, the project owner may promote **that exact existing profile** using a reviewed, targeted SQL `UPDATE` joined to `auth.users`.
- Before promotion, a read-only query must confirm the exact email, Auth user ID, profile ID, and current role. The update should affect exactly one row; check the result afterward.
- Do not use the bundled `make-admin.sql` unchanged: it hard-codes an account email and performs an upsert that can promote/create a profile. Do not put a service-role key in the browser.
- Keep role writes unavailable to normal authenticated clients; retain database RLS as the authorization boundary. `localStorage` role flags are only UI state, not authorization.

## 4. Non-destructive migration plan

This is a plan, not an instruction to run SQL now. **Do not run the active schema, alternate schema, `fix-signup-trigger.sql`, or `make-admin.sql` against the remote project as part of this review.**

1. **Inventory the live project read-only.** In the Supabase Dashboard, confirm the project/reference and inspect tables, row counts, triggers on `auth.users`, function definitions/owners, RLS flags/policies, table grants, Auth users, and existing profile links. Use section 5. Do not infer deployed state from a local file or a previous “Success” message.
2. **Record a recovery point.** Before any later write, capture an appropriate Supabase backup/export and record current object definitions and counts. Confirm the recovery method works for the project's current plan and data size.
3. **Reconcile existing Auth users and profiles.** Read-only compare `auth.users.id` to `profiles.id`; identify missing profiles, duplicate/ambiguous emails, and orphan profiles. Decide separately how to handle any exceptions. Do not delete or overwrite rows to make counts match.
4. **Prepare a forward-only migration.** Create a new, versioned migration file rather than replacing the schema history. It should add or adjust only the specific trigger/function/policy/grant objects needed after step 1. Use guarded `CREATE OR REPLACE`/`CREATE ... IF NOT EXISTS` where appropriate, and narrowly target named objects. Do not drop tables, truncate data, reset the project, or cascade-delete records.
5. **Preserve profile data and roles.** The profile trigger should insert only missing profiles and must not reset an existing `role`, display name, or other user data during Auth email updates/retries. Existing rows should remain untouched except for individually reviewed repairs. Do not auto-promote any account.
6. **Reconcile setup instructions and helper SQL.** After the migration design is reviewed, make one canonical setup guide and replace the hard-coded admin email helper with a clearly parameterized, owner-only procedure. Keep the current browser key public/publishable and RLS-protected; never add a secret/service-role key.
7. **Apply only after plan approval and live-state review.** Review the exact migration diff and expected effects, then apply in a controlled step. Verify trigger/profile behavior with a test account before relying on it. Keep a rollback/recovery procedure that does not require deleting existing tables or records.

## 5. Supabase Dashboard checks required before implementation

These checks must be done manually against the correct project. The local project ID/configuration does not prove which schema is deployed.

- **Project identity:** confirm the selected organization/project and project reference shown in the Dashboard match the project's intended Supabase configuration.
- **Table/data inventory:** check whether `profiles`, `user_activity`, `favorites`, and `feedback` exist; inspect column types/defaults, row counts, constraints, and whether any additional tables exist. Do not edit or delete them.
- **Auth-to-profile mapping:** in Authentication → Users, confirm the relevant account exists and note its UUID and email-confirmation state. Read-only compare Auth UUIDs with `profiles.id`; never share passwords, access tokens, or secret keys.
- **Trigger state:** inspect triggers attached to `auth.users`; establish whether `on_auth_user_created_healthguide` or any other profile-related trigger is installed/enabled and which function it invokes.
- **Function state:** inspect the definition, owner, security-definer status, `search_path`, and execute grants of `public.create_healthguide_profile()` and `public.is_healthguide_admin()` (if present).
- **RLS and policies:** confirm RLS is enabled on each existing public table; inspect every policy, command, role, `USING`, and `WITH CHECK` expression, especially all `profiles` INSERT/UPDATE policies.
- **Grants:** inspect effective privileges for `anon`, `authenticated`, and relevant owner roles on the tables and functions. Confirm authenticated users cannot set their own `role`.
- **Existing admins:** read the current `profiles.role` values and confirm which account is intentionally admin. Do not infer from the email or browser's `hgRole` value.
- **Auth settings:** check email confirmation, Site URL, allowed redirect URLs, and SMTP/email delivery settings if signup or confirmation behavior is being debugged. These settings do not establish which database schema is installed.
- **Recovery:** confirm a recent backup/export exists and that the owner knows how to restore it before making any later database change.

## 6. Safe read-only SQL examples for the manual inventory

These are inspection queries only. They must be run in the correct project's SQL Editor **without appending any writes**. They do not prove that a local SQL file was deployed; they show current catalog/data state at query time.

```sql
-- Existing HealthGuide public tables and row estimates (catalog only)
select schemaname, tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in ('profiles', 'user_activity', 'favorites', 'feedback')
order by tablename;

-- Triggers on Supabase Auth users
select t.tgname, pg_get_triggerdef(t.oid) as trigger_definition,
       p.proname as function_name
from pg_trigger t
join pg_proc p on p.oid = t.tgfoid
join pg_class c on c.oid = t.tgrelid
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'auth' and c.relname = 'users' and not t.tgisinternal;

-- Profile-related policies, if the table exists
select policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'public' and tablename = 'profiles'
order by policyname;

-- Profile rows and current roles (do not expose emails in shared screenshots)
select id, role, created_at, updated_at from public.profiles order by created_at;

-- Profiles not associated with an Auth user (read-only)
select p.id, p.role from public.profiles p
left join auth.users u on u.id = p.id
where u.id is null;
```

If a referenced table is absent, skip that query and record the absence; do not create it as part of the inventory. Avoid posting account emails, UUIDs, or query output publicly. For missing profile checks, compare only the necessary IDs in the private Dashboard.

## 7. Files expected to change later (not changed now)

| File | Possible later change | Dependency |
|---|---|---|
| `supabase/schema.sql` | Make the documented fresh-install schema consistent with the approved trigger-based profile flow; correct formatting/comments and ensure policies/grants match. | Only after the live schema is inventoried; do not use a fresh-install file as an implicit live migration. |
| New versioned `supabase/migrations/<timestamp>_profile_trigger.sql` | Forward-only, minimal reconciliation for the actual live state. | Exact SQL depends on section 5; preserve rows and role values. |
| `supabase/SETUP.md` | Document one canonical signup/profile/admin procedure and clear remote-state checks. | After the flow is approved. |
| `supabase/fix-signup-trigger.sql` copies | Retire or rewrite the conflicting trigger-removal instructions so they cannot silently break the active client. | After confirming whether either helper has already been used remotely. Keep historical notes if needed; do not blindly execute it. |
| `supabase/make-admin.sql` copies | Remove hard-coded account identity and document owner-only exact-account promotion. | After deciding the project owner's safe operational workflow. |
| `features.js` | No change needed for trigger-based profile creation if deployed trigger matches and profile fields satisfy current SELECT. | Change only if inventory proves a separate requirement or tests expose a necessary fix. |

No application files, SQL files, Supabase settings, or database records were modified while preparing this plan. The only intended output of this task is this review document.

## 8. Review decision before Prompt 02

Please review and approve or request changes to the recommendation in section 2 and the non-destructive sequence in section 4. **Prompt 02 and implementation should remain paused until that review is complete.** Approval of this plan would authorize planning the next concrete migration step; it would not mean SQL has been executed remotely.
