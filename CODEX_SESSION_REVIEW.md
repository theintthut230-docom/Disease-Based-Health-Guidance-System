# HealthGuide Myanmar — Codex Session Review

**Review scope:** Priority 0 profile migration handoff only.  
**Result:** Static review confirmed and corrected a fail-closed SQL preflight false rejection, and clarified M8's privilege-vs-RLS test wording. No application source, schema, setup, database record, or remote Supabase state was changed. No SQL was executed or remote connection made.

## Current project status

HealthGuide Myanmar is an existing bilingual Myanmar/English static JavaScript project. Its current code includes disease browsing and search, user registration/login, user history/favorites/feedback, an admin portal, and a Leaflet map. It is not a diagnosis or treatment system. Disease content is partly hard-coded and admin-managed edits remain browser-local. Hospital/department recommendations are incomplete.

Priority 0 remains open. The migration is documented as **not executed** and there is no execution evidence in the local project documents. The remote database was not queried in this session, so the live state is not independently verified.

## Files inspected

The six required project documents were read completely, along with the latest session review:

- `CODEX_CONTINUATION_GUIDE.md`
- `FINAL_PROJECT_IMPLEMENTATION_CHECKLIST.md`
- `SUPABASE_FINAL_MIGRATION_REVIEW.md`
- `SUPABASE_SAFE_MIGRATION.sql`
- `MIGRATION_TEST_PLAN.md` (M1–M14)
- `PROJECT_AUDIT.md`
- `CODEX_SESSION_REVIEW.md` (latest prior session report)

The following active application/setup files were also inspected for the Priority 0 comparison:

- `features.js` — signup, login, profile loading, and admin profile reads.
- `app.js` — user registration form fields and account form behavior.
- `index.html` and `admin.html` — active scripts and user/admin entry points.
- `supabase/schema.sql` and `supabase/SETUP.md` — fresh-install schema and current setup instructions.

The project inventory also includes `supabase-config.js`, `supabase-client.js`, `style.css`, `README.md`, disease SVGs, and image assets. No configuration values or keys are repeated in this report.

## Findings by evidence source

### Verified from local source and documents

- `features.js` calls `signUp()` with `options.data.name`, calls `signInWithPassword()` for login, and `setSupabaseUser()` only selects a profile. It does not insert, upsert, or update profiles.
- The profile form in `app.js` names the display-name field `name`; no `full_name` metadata key is sent by the active signup path.
- There is no profile-edit UI or profile-update request in the reviewed active source. A profile UPDATE policy is not required for current features.
- The local active `supabase/schema.sql` defines a signup trigger. It uses a `SECURITY DEFINER` function with empty `search_path`, and the local schema grants authenticated profile SELECT.
- `SUPABASE_SAFE_MIGRATION.sql` is a transaction with preflight checks. It creates a dedicated `auth.users` AFTER INSERT trigger, sets new/backfilled profiles to role `user`, coalesces email/name to empty strings, and backfills only Auth IDs without a profile. It contains no profile UPDATE, DELETE, table drop, policy drop, table recreation, or admin promotion.
- The migration validates the new trigger function body/attributes/owner and execute ACL; it checks `is_healthguide_admin()` but does not alter it. It verifies required profile SELECT access but does not add grants.
- The migration is not shown as executed. `MIGRATION_TEST_PLAN.md` labels M1–M14 prepared but not run.
- `SUPABASE_FINAL_MIGRATION_REVIEW.md` explicitly states no SQL or remote changes were made and calls for manual pre-run verification and project-owner approval.

### Reported by the project owner (not independently verified here)

Earlier Dashboard inspection was reported as showing:

- `profiles`, `favorites`, `feedback`, and `user_activity` exist with RLS enabled.
- A profile SELECT policy named `Read own profile or admin reads all` exists.
- A profile INSERT policy named `Users create own user profile` requires the caller's Auth ID and role `user`.
- No profile UPDATE policy and no signup trigger on `auth.users`/`profiles` were found.
- `is_healthguide_admin()` is SECURITY DEFINER, owned by `postgres`, has empty `search_path`, and is executable by `authenticated` but not `anon`.

These are previous owner-reported observations, not proof of the current remote state. The current handoff expressly says not to assume they are still current.

### Not yet verified

- Current remote project identity and whether any database changes occurred after the reported inspection.
- Current missing-profile backfill count, including how many missing profiles belong to unconfirmed Auth users.
- Whether any intended admin Auth user currently has no profile.
- Exact current SELECT/INSERT policy expressions and target roles, effective table grants, exact column types/nullability/defaults, unique constraint, and current triggers/functions/ACLs.
- Current Auth confirmation settings and SQL Editor execution role.
- Whether a same-named `healthguide_create_profile_safe_v1()` function exists remotely, and if so its full definition, owner, settings, and grants.

## Priority 0 migration review

### Does the migration still match the latest review?

The current `SUPABASE_SAFE_MIGRATION.sql` matches the design and controls described in `SUPABASE_FINAL_MIGRATION_REVIEW.md`: trigger-based profile creation compatible with the frontend, explicit `user` role, missing-only backfill, existing-row preservation, function verification, grant checks, and no UPDATE policy. The migration has not been applied or runtime-tested.

### Preflight mismatch and local correction

The original preflight required the substring `id=` (`position('id=' in v_insert_compact)`). The owner-reported policy condition is `auth.uid() = id AND role = 'user'`, so that exact operand order could fail the check despite being equivalent. This issue was confirmed in static review and corrected in `SUPABASE_SAFE_MIGRATION.sql`: the preflight now accepts either `id=...` or `...=id` while retaining the `auth.uid`, `role='user'`, authenticated-role, and no-`OR` checks. This only changes the local preflight; it does not change or weaken the database policy. It is still a text-marker check, not full semantic proof, so the complete live expression must be inspected manually.

The migration checks policy names, roles, counts, and expression markers, but it does not prove the complete SELECT policy expression is semantically identical to “own profile OR admin.” The final review already identifies this limitation. Manually verify the full expression has no broader permissive branch before any run.

### Backfill and existing admin preservation

- The backfill inserts a profile for every `auth.users` row whose UUID lacks a `profiles` row, including unconfirmed Auth users. New rows get role `user` and metadata-derived email/name (empty strings for NULL values).
- Existing profile rows are skipped and never updated. Existing admin role, email, display name, and timestamps remain unchanged by the SQL as written.
- If an intended admin lacks a profile, backfill creates a regular `user` profile. The migration does not promote that user; the owner must verify and handle it separately through a separately reviewed owner action.
- The missing-profile count and intended-admin comparison are unknown. The owner must explicitly approve this backfill scope after previewing those counts and saving a private profile snapshot.
- Later Auth email changes will not update `profiles.email`; the active app has no email-change feature. Treat synchronization as separate future work.

## M1–M14 test-plan coverage

The plan covers signup with confirmation on/off, duplicate signup/rerun, existing user/admin field preservation, missing-profile backfill, profile read isolation, profile edit/role escalation denial, admin RLS vs localStorage spoofing, function security/permissions, rerun/fail-closed behavior, NULL metadata, and later email changes. Overall, it covers the requested function and account safety areas.

Known test-plan limits (M8 wording corrected in this review):

- **M8:** The updated test distinguishes denial due to missing table INSERT privilege from RLS denial. It requires checking effective privilege first and explicitly forbids adding a grant just to run the test.
- **M13:** The current email signup form requires email, so a NULL email cannot be tested through that form. Missing `name` metadata can be tested in staging; only test NULL email if a supported Auth provider allows it. Never insert directly into `auth.users` just for this test.
- **M14:** The later email-change behavior is correctly identified as out of scope for the INSERT-only trigger; complete any configured email confirmation before comparing values.
- M1–M14 have not been run. No browser or database migration tests are recorded as complete.

## Outstanding manual Supabase Dashboard checks

Before any future migration, the project owner must verify all of the following on the correct project and provide current results:

1. Project reference and a recoverable backup/export.
2. Missing Auth-to-profile count, unconfirmed subset, and whether any intended administrator is missing a profile.
3. Every existing profile field, especially all admin IDs/roles, privately snapshotted for before/after comparison.
4. Exact `profiles` column types, nullability, defaults, ID unique/primary-key index, and any additional constraints.
5. Full profile SELECT and INSERT policy expressions, target roles, policy count, and absence of UPDATE/ALL policies.
6. Effective `authenticated` public schema USAGE and profile SELECT privileges; effective INSERT privilege for interpreting M8.
7. All non-internal triggers on `auth.users` and `public.profiles` and any same-named migration function's full definition, owner, `SECURITY DEFINER`, `search_path`, and grants.
8. Current `is_healthguide_admin()` full definition, owner, security settings, and effective grants.
9. Whether Auth email confirmation is enabled and confirmation/redirect settings relevant to M1/M2.
10. Confirm SQL Editor runs as `postgres` before a later approved execution; the migration aborts otherwise.

No values should be inferred from local schema files or prior screenshots. If any current state differs from the reviewed preconditions, stop and review a revised migration.

## Security risks and documentation conflicts

- `localStorage.hgRole` is mutable and must never authorize admin data; RLS/database policies remain the security boundary.
- The legacy local auth fallback can store plaintext passwords in `hgUsers` if it runs. Avoid real accounts on that path; defer code change to an authorized scoped task.
- Activity/favorites/feedback cache can remain in browser storage after sign-out; activity history may be sensitive. The signup consent marker is not durably recorded.
- Admin-entered translation may send text to an external translation endpoint. Provide transparency and avoid sending sensitive text without an appropriate notice/choice.
- The remote state reported by the owner has no signup trigger and has a self-insert policy, while local fresh-install `supabase/schema.sql` installs a trigger. The active frontend has no manual profile insert, so trigger removal alone leaves the app's missing-profile error.
- Active `supabase/SETUP.md` suggests running the entire fresh-install schema if only some lines were run. Do not apply that to the live database; it can change/recreate policies and triggers. Use only a separately approved migration.
- Alternate `fix-signup-trigger.sql` and helper/setup copies describe a conflicting no-trigger flow. One `make-admin.sql` copy contains a hard-coded email. Do not run those helpers blindly.
- The migration's local preflight now accepts either equality operand order; the complete live INSERT expression still needs Dashboard verification because this is a text-marker check, not semantic proof.

## Migration approval requirements

- No approval to execute SQL is present in this handoff.
- The project owner must explicitly approve the exact current SQL file/version and missing-profile backfill scope after reviewing the preview count, unconfirmed users, admin snapshot, and corrected preflight.
- Approval of a previous migration draft or review document must not be treated as approval for a changed file or new execution.
- Do not execute `supabase/schema.sql`, `fix-signup-trigger.sql`, or a fragment of `SUPABASE_SAFE_MIGRATION.sql` as a substitute.

## Recommended next steps

1. Keep this review-only boundary: do not execute SQL, connect to Supabase, deploy, or implement Priority 1–5.
2. Ask the owner to perform the read-only Dashboard checks listed above and share only the necessary non-secret results.
3. Review the local correction for symmetric INSERT equality operand ordering and the clarified M8 privilege-vs-RLS wording. The full live policy expression and effective INSERT privilege still need Dashboard verification; do not change policy semantics.
4. Compare live schema, grants, full policy expressions, trigger inventory, `is_healthguide_admin()`, and missing-profile/admin counts with the migration's fail-closed preconditions.
5. If the state differs, prepare a revised migration and review; do not silently alter or run the present SQL.
6. Obtain explicit approval for the exact migration and backfill behavior.
7. Only after approval, follow the execution, rollback, and verification instructions in `SUPABASE_FINAL_MIGRATION_REVIEW.md`, then run M1–M14 in staging/designated accounts and compare all prior profile fields.
8. Resolve Priority 0 and its documentation conflicts before requesting separate authorization for Priority 1 disease-content work.

## Exact first task for the next session

Perform **read-only verification of the live Dashboard preconditions**, beginning with the missing-profile/unconfirmed counts, intended admin/profile mapping, full profile policy expressions and grants. Compare results against `SUPABASE_SAFE_MIGRATION.sql` and this review. Do not execute the migration or apply database changes. Verify that the complete current INSERT policy is semantically limited to own UUID and role `user`; the corrected operand-order check alone is not sufficient evidence.

## Work completed in this session

- Re-read all six required project documents and the latest session review, then rechecked the active signup/profile code and local fresh-install schema/setup conflict.
- Confirmed the INSERT-policy operand-order false rejection and updated the preflight to accept either operand order without changing RLS.
- Updated M8 to separate table privilege denial from RLS denial, and synchronized the migration review/session review notes.
- No application source, project configuration, or database record was modified. No SQL was executed and no remote Supabase operation was performed. Git status is unavailable because the project folder is not a Git repository.
