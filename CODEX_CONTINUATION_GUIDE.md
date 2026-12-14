# HealthGuide Myanmar — Codex Continuation Guide

**Purpose:** Handoff notes for a future Codex session.  
**Project folder:** `outputs/healthguide-myanmar-supabase-connected/`  
**Current status:** Planning and review are complete through Priority 0. No application code, SQL, project configuration, or database records were changed while preparing this guide.

## Project overview

HealthGuide Myanmar is a bilingual Myanmar/English health information and hospital-finding project. It is an educational and facility-recommendation site, not a medical diagnosis or treatment system. It must not add AI/symptom diagnosis, online consultations, appointment booking, or prescriptions.

The current project is a static vanilla JavaScript website with separate user and administrator entry pages. It has no package/build framework. Supabase is intended for Auth and user-specific records; the current admin disease editor and much content still use browser storage.

## Current project structure

```text
healthguide-myanmar-supabase-connected/
├── index.html                         User site
├── admin.html                         Admin portal
├── app.js                             Core content, disease pages, map, auth fallback
├── features.js                        Supabase auth/data, admin UI, search/history/feedback
├── style.css                          Shared bilingual/responsive styling
├── supabase-config.js                 Browser project URL and publishable key
├── supabase-client.js                 Supabase browser client
├── supabase/
│   ├── schema.sql                     Fresh-install schema; do not use as live migration
│   └── SETUP.md                       Setup guide with a live-schema conflict (see below)
├── images/diseases/*.svg              Disease illustrations
├── diabetes-glucose-check.png         Existing illustration/asset
├── README.md
├── PROJECT_AUDIT.md
├── SUPABASE_MIGRATION_PLAN.md
├── SUPABASE_SAFE_MIGRATION.sql
├── MIGRATION_TEST_PLAN.md
├── SUPABASE_FINAL_MIGRATION_REVIEW.md
├── FINAL_PROJECT_IMPLEMENTATION_CHECKLIST.md
└── CODEX_CONTINUATION_GUIDE.md        This handoff
```

The folder also contains the existing SQL migration and test-planning documents named above. Keep the original files and structure; do not replace the project with a new framework or redesign.

## Completed features

These features exist in the current frontend/codebase. Their live Supabase behavior has not been independently verified in this handoff.

- Myanmar/English UI and language preference.
- Disease home/browse pages, search, categories, details, sources, food and age guidance; 20 core diseases are embedded in `app.js`.
- User registration/login through Supabase Auth, with email-confirmation behavior handled in the frontend.
- User profile read, favorites, disease-view history, feedback, and corresponding user-facing views/cache.
- Admin portal with database-backed user, activity, and feedback views under the intended RLS setup.
- Leaflet/OpenStreetMap map and facility UI; current map data is limited and includes samples plus four project-added Meiktila hospitals.
- Disease/category/guidance/source editing UI. These edits currently save to the local browser, not shared Supabase content.
- Responsive styling and disease SVG assets.
- Project audit, migration plan, proposed profile migration, M1–M14 test plan, final migration review, and implementation checklist documents.

## Reviewed only (not deployed or verified live)

- The existing HTML/CSS/JavaScript, Supabase SQL/setup files, and planning documents were reviewed.
- Active signup sends `options.data.name`; login uses `signInWithPassword`; `setSupabaseUser()` reads a `profiles` row and does not insert/update it. There is no current profile-edit feature.
- The proposed migration was reviewed statically. It was not executed. Its backfill and post-migration trigger behavior were not tested.
- The owner previously reported Dashboard findings: the four existing public tables and RLS are present; profile SELECT/INSERT policies exist; there is no current profile UPDATE policy or signup trigger; `is_healthguide_admin()` is SECURITY DEFINER, owned by postgres, with empty `search_path` and the reported authenticated-only execute access. These are user-reported observations, not an independent live database check by Codex.
- The audit previously recorded a Node syntax check passing for `app.js` and `features.js`; no end-to-end, browser, or database migration test is recorded as completed.

## Pending / not implemented

- Admin-managed bilingual disease content is not stored in a shared backend. Disease data is hard-coded or browser-local.
- Hospital/clinic shared database and admin CRUD with verified contact, service, location, source, and verification fields.
- Department/service catalog; disease-to-department and hospital-to-department mappings; department-based hospital recommendations.
- Nationwide verified facility data and map coverage. Current listings are incomplete/sample-based.
- Account recovery, password reset, and resend-confirmation flow.
- Durable activity-consent record, user-facing history deletion, account-specific cache cleanup on sign-out, and a decision about shared comments/moderation.
- Medical/source review for health guidance, deployment/testing hardening, and a final project demonstration workflow.

## Priority 0 — Supabase profile migration status

**Recorded status: migration has not been executed.** The current notes say no SQL was run and no remote Supabase changes were made. Codex has not independently queried the live project, so do not infer current remote state from local SQL files or prior screenshots alone.

Files to read first:

- `FINAL_PROJECT_IMPLEMENTATION_CHECKLIST.md` — master roadmap.
- `SUPABASE_FINAL_MIGRATION_REVIEW.md` — latest review, pre-run checks, execution/rollback and test instructions.
- `SUPABASE_SAFE_MIGRATION.sql` — proposed additive migration.
- `MIGRATION_TEST_PLAN.md` — tests M1–M14; prepared, not run.
- `SUPABASE_MIGRATION_PLAN.md` and `PROJECT_AUDIT.md` — earlier context; some remote-state caveats are superseded by the owner's later reported findings.

The proposed migration creates a `SECURITY DEFINER` `auth.users` AFTER INSERT trigger. It sets every created profile's role to `user`, uses the signup metadata key `name`, coalesces nullable email/name values for non-null profile columns, and uses `ON CONFLICT DO NOTHING`. It also inserts a profile for each existing Auth UUID missing one. It does not update or delete existing profile rows, change existing admin roles, alter existing policies/tables, assign admin, or change `is_healthguide_admin()`.

### Backfill decision and risk

- The number of existing Auth users missing profiles is not recorded. It must be previewed before any migration.
- Backfill applies to every Auth user missing a profile, including unconfirmed Auth users. Each gets role `user`.
- Existing profile rows, including admin profile roles and fields, are left unchanged. If an intended admin has no profile, the backfill creates a regular `user` profile; the project owner must separately verify and promote that exact account if appropriate.
- If the owner does not approve this backfill behavior, stop and prepare a narrower migration for review. Do not silently remove the backfill or run a partial file.
- The insert-only trigger does not sync a later Auth email change to `profiles.email`; there is no current email-edit UI. Treat synchronization as separate future scope.

### Manual Supabase Dashboard verification required

Before any execution, the owner must confirm the correct project and privately verify:

1. A recent backup/export is available. Snapshot all current profile fields (`id`, `email`, `display_name`, `role`, `created_at`, `updated_at`) and intended admin IDs.
2. Preview how many Auth users have no matching `profiles` row and how many of those are unconfirmed. Identify whether any intended admin is missing a profile.
3. Confirm the exact profile column types/nullability/defaults, `id` uniqueness, and policy role scope/complete Boolean expressions.
4. Confirm `authenticated` has `public` schema USAGE and `profiles` SELECT, which the active app requires.
5. Confirm current triggers on `auth.users` and `public.profiles`, current profile policies, grants, and any same-named migration function.
6. Recheck `is_healthguide_admin()` definition, owner, SECURITY DEFINER, empty `search_path`, and execute grants.
7. Confirm the SQL Editor role is `postgres` before running the file. The proposed migration intentionally aborts under another role.

If any value differs from the reviewed preconditions, stop. Do not run `supabase/schema.sql`, `fix-signup-trigger.sql`, or any helper as a substitute.

## Security and privacy concerns

- `localStorage.hgRole` can be edited by a browser user and is only UI state; database RLS must enforce admin access.
- A legacy fallback stores passwords in `hgUsers` in plaintext if that fallback path is used. Do not use it for real accounts; address only in a scoped security change after confirming the Supabase path.
- Disease content/admin edits and comments are browser-local and can be lost or differ between users/browsers.
- User activity/favorites/feedback are cached in localStorage; sign-out may not clear every account-specific cache. Activity history can be sensitive.
- Signup asks for activity-history consent, but the current code only stores a pending local marker; it is not a durable consent record.
- Admin-entered Myanmar-to-English translation can send text to an external translation endpoint when device translation is unavailable. Make this transparent and avoid sending sensitive content without an appropriate notice/choice.
- Health guidance and food-reason content requires reliable sources and qualified review. Keep recommendations informational and non-diagnostic.
- Do not put Supabase secret/service-role keys in browser code. The configured publishable key is intended for browser use only with correct RLS.

## Conflicting setup documentation

- Active `supabase/schema.sql` uses a signup trigger and grants authenticated users profile SELECT.
- The alternate schema and `fix-signup-trigger.sql` remove the trigger and add a self-insert policy. The active frontend does not insert a profile, so trigger removal alone leaves the current login flow with `Supabase profile is missing`.
- Active `supabase/SETUP.md` says to run the complete fresh-install `schema.sql` if only a few lines were run. Do not follow that instruction against the live project; the remote schema has a separately reported state.
- Admin helper SQL includes a hard-coded account in one copy. Never run that blindly or assign admin from browser code.
- Reconcile these documents/helpers in a later scoped P0 cleanup after the owner approves the profile strategy. Do not rewrite setup files during the current handoff task.

## Next implementation roadmap (P0 to P4)

### P0 — Close the Auth/profile deployment gate

- [ ] Obtain explicit owner approval for the exact migration and its missing-profile backfill scope.
- [ ] Complete the manual Dashboard verification and backup/profile snapshot above.
- [ ] If all checks match and approval is explicit, apply the entire reviewed migration once as `postgres`; do not run fragments. (A future Codex session must still obey its current authorization and tools; do not assume approval persists for a different migration/version.)
- [ ] Run post-migration read-only checks, compare every pre-existing profile/admin field, and execute M1–M14 in staging/designated test accounts.
- [ ] Reconcile fresh-install schema/setup/helper documentation so it describes one consistent flow.

### P1 — Shared disease content

- [ ] Design additive bilingual disease/category/guidance/source storage and RLS.
- [ ] Back up/export local admin edits; map the 20 hard-coded disease records to stable IDs.
- [ ] Connect current forms/views incrementally without redesigning UI; retain source citations and medical review gates.

### P2 — Hospitals, departments, and recommendations

- [ ] Create department/service and verified facility data models plus disease/department and hospital/department mappings.
- [ ] Add RLS-protected admin CRUD, validated sources and verification metadata.
- [ ] Link disease pages to relevant departments/facilities with clear informational reasons; expand the map only with verified listings.

### P3 — Account, history, and privacy

- [ ] Add password reset and resend-confirmation flows.
- [ ] Decide and implement durable consent recording if required; add user history view/delete and sign-out cache cleanup.
- [ ] Decide whether comments stay local or gain shared storage/moderation; define retention/deletion behavior.

### P4 — Hardening and final validation

- [ ] Scope retirement of plaintext local auth fallback; harden localStorage parsing and translation disclosure.
- [ ] Verify authorization through RLS for every admin action; test localStorage role spoofing, bilingual flows, responsive/accessibility, failure states, map, content CRUD and cross-browser sharing.
- [ ] Complete health-source/clinical review, deployment documentation, and final-year presentation demonstration.
- [ ] Keep excluded diagnosis, consultation, appointment, and prescription features out of scope.

## Exact first task for the next Codex session

1. Read this guide, `FINAL_PROJECT_IMPLEMENTATION_CHECKLIST.md`, and `SUPABASE_FINAL_MIGRATION_REVIEW.md` before editing anything.
2. Treat Priority 0 as open and the migration as **not executed**. Do not run SQL or connect to Supabase unless the project owner explicitly authorizes the exact database action in that session.
3. Ask the owner to check the read-only Dashboard items in the P0 review (especially missing-profile/backfill count, intended admins, exact policies and grants) and provide the results. Do not assume the old findings still describe the live project.
4. Compare those results with every migration precondition. If anything differs, revise the migration/review for owner approval; do not implement Priority 1–5 yet.
5. Only after the owner approves the exact migration and backfill scope, proceed with the approved P0 action and its verification/test plan. If approval is absent, report the remaining checks and stop before database changes.

## Instructions to preserve existing functionality

- Make the smallest change that meets the approved task. Inspect the current implementation before each edit.
- Do not redesign or replace the existing bilingual UI; keep Myanmar and English support.
- Do not rewrite the project, remove existing files/features, or change folder structure unnecessarily.
- Do not drop/recreate tables, reset Supabase, delete records, or overwrite existing profile fields/admin roles. Use reviewed additive migrations and backups.
- Never expose service-role/secret keys. Keep RLS as the authorization boundary; browser localStorage is not trusted authorization.
- Do not run SQL, access remote services, deploy, or expand scope without explicit current project-owner authorization.
- Test one approved change at a time and preserve the existing working user/admin, disease, map, favorites, history, and feedback flows.

## Handoff summary

The app and its main features exist; disease content sharing and department-based hospital recommendations are not implemented. Priority 0 documents and a proposed migration are prepared and reviewed but have not been executed. Manual Supabase verification and explicit project-owner approval remain outstanding. This handoff does not claim the current live database state has been independently verified.
