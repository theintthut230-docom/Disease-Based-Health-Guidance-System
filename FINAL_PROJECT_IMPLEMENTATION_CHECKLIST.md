# HealthGuide Myanmar — Final Project Implementation Checklist

**Prepared after:** `PROJECT_AUDIT.md`, `SUPABASE_MIGRATION_PLAN.md`, `SUPABASE_SAFE_MIGRATION.sql`, `MIGRATION_TEST_PLAN.md`, and the active project source were reviewed.  
**Status:** Planning only. No app files were changed and no SQL was executed. The Supabase findings below are those supplied from the user's Dashboard inspection; this review did not connect to the remote database.

At the time this checklist was prepared, the active folder contained 35 files: the original frontend/assets plus audit and planning documents. The audit's earlier 30-file count describes the project at the time it was written, before the additional planning documents were added.

## Existing working features

- Static bilingual Myanmar/English user site and separate administrator entry point using shared HTML/CSS/JavaScript.
- Disease pages, search, categories, health information, food guidance, age guidance, and sources; 20 core disease records are currently embedded in `app.js`.
- Supabase email/password registration and login, including the configured email-confirmation flow.
- Supabase-backed user profiles, favorites, disease-view history, and feedback; corresponding UI/cache exists in the browser.
- Admin dashboard can read users, activity, and feedback from Supabase under the current RLS design.
- Leaflet/OpenStreetMap map and facility listing UI; current records are mainly samples plus four project-added Meiktila hospitals.
- Admin disease/category/guidance/source editing UI, but edits are stored in the current browser's `localStorage`.
- Responsive styling and disease SVG illustrations.

## Missing or incomplete against the final-project objective

- Admin-managed disease/category/guidance/source content is not shared through Supabase; most content remains hard-coded or browser-local.
- Hospital/clinic information is not a shared, admin-managed directory with verified contact, location, services, and source/verification fields.
- No department/service taxonomy, disease-to-department mapping, or hospital-to-department relationship exists.
- No department-based hospital recommendation flow exists.
- Map coverage and facility data are incomplete/sample-based; nationwide verified data and maintenance ownership are not defined.
- Comments remain browser-local. Feedback is database-backed, but comments/moderation are not.
- Account recovery/resend-confirmation/password-reset UX is incomplete or absent.
- Users lack a clear control to inspect/delete stored activity history; consent is collected in the UI but not durably recorded.
- Cached personal data may remain in localStorage after sign-out; legacy local auth code stores plaintext passwords if its fallback path runs.
- Disease and food guidance needs source review and health-professional review; recommendations must remain informational and must not become diagnosis or treatment.

## Prioritized implementation checklist

### Priority 0 — Close the Auth/profile deployment gate

- [ ] Review and approve the exact `SUPABASE_SAFE_MIGRATION.sql` and its declared backfill effect before any database action.
- [ ] Confirm a current recoverable backup and privately snapshot all existing profile fields and admin profile IDs before a later approved migration.
- [ ] On the intended Supabase project, re-check the migration preconditions: profile types/nullability/defaults and unique `id`; current policies and grants; triggers on `auth.users`/`profiles`; trigger function definition/owner/ACL; and `is_healthguide_admin()` owner, security mode, `search_path`, and execute grants.
- [ ] Only after approval, apply the reviewed migration in a controlled environment. It creates a signup trigger and inserts profiles with role `user` only for Auth users currently missing a profile; it does not update existing rows or assign admin status.
- [ ] Run the full `MIGRATION_TEST_PLAN.md` in staging or with designated test accounts. Verify signup with email confirmation enabled and disabled, login, profile loading, admin access, role-escalation denial, field preservation, and idempotent rerun.
- [ ] If any intended administrator is found to lack a profile, do not infer or auto-grant admin. Have the project owner verify that exact account and handle promotion separately through a reviewed owner-only operation.
- [ ] Reconcile the active `supabase/schema.sql`, `supabase/SETUP.md`, and duplicate/legacy setup helpers so future setup instructions describe one profile-creation strategy. Do not run the fresh-install schema over a live project as a migration.

### Priority 1 — Put disease content under shared, protected storage

- [ ] Design an additive schema for diseases, bilingual fields, categories, guidance/food sections, age guidance, sources, and publication status; preserve current tables and records.
- [ ] Define stable disease IDs and migration/import mapping for the 20 current hard-coded disease records and any admin `localStorage` edits.
- [ ] Export and back up browser-local admin content before importing; do not discard local data automatically.
- [ ] Add RLS and least-privilege policies for public reading of published health content and verified-admin create/update/archive actions.
- [ ] Connect existing admin forms and user disease pages to shared Supabase content incrementally, retaining current layout and bilingual behavior.
- [ ] Add explicit loading, save, error, empty, and permission-denied states without redesigning the UI.
- [ ] Preserve source attribution and flag clinical text for qualified review before publication.

### Priority 2 — Complete hospital, department, and recommendation functions

- [ ] Add a department/service catalog and reviewed mappings from diseases to relevant departments; keep recommendations informational, not diagnostic.
- [ ] Add facilities with bilingual name/details, facility type, township/city, coordinates, contact information, supported departments/services, source URL, verification date/status, and active status.
- [ ] Add admin facility/department CRUD with server-side role/RLS authorization and validation.
- [ ] Import the current Meiktila entries only after validating source and details; retain sample labels for unverified locations.
- [ ] Connect disease pages to related departments and facilities; show why each department is relevant using reviewed copy.
- [ ] Expand map coverage only as verified data becomes available; show source/last-verified information and avoid presenting sample data as confirmed care.

### Priority 3 — Finish account, activity, and privacy controls

- [ ] Add password reset and resend-confirmation flows that use Supabase Auth redirects configured for local and deployed URLs.
- [ ] Record consent version/time in a suitable backend record if activity-history consent is required; do not rely on the current pending localStorage marker.
- [ ] Provide a clear user history view and user-controlled history deletion using the existing owner-scoped database policy.
- [ ] Clear account-specific browser caches on sign-out and prevent one shared-computer account from seeing another account's cached history/favorites/feedback.
- [ ] Decide whether comments should be migrated to Supabase with moderation or remain explicitly browser-local; document the chosen behavior.
- [ ] Review retention and deletion behavior for profiles, activity, favorites, feedback, and comments before adding account deletion.

### Priority 4 — Harden and validate the finished project

- [ ] Retire or disable the legacy plaintext `hgUsers`/password fallback in a scoped change after verifying the Supabase-required path and migration away from local demo accounts.
- [ ] Ensure every admin data action is enforced by RLS/database authorization, not `hgRole` or other localStorage UI state.
- [ ] Make translation-service behavior transparent; avoid sending sensitive content to the external translation endpoint without explicit consent, or provide a local/manual translation path.
- [ ] Guard localStorage JSON parsing and safely handle missing/corrupt browser data.
- [ ] Review dynamic HTML escaping, keyboard/accessibility behavior, mobile layout, and CDN dependency integrity without changing the current visual design unnecessarily.
- [ ] Test the bilingual user/admin flows, unauthorized access, RLS isolation, content sharing across browsers, facility search/map, favorites/history/feedback, and failure states.
- [ ] Keep the project non-diagnostic: include clear information boundaries and do not add AI diagnosis, symptom diagnosis, consultation, appointment booking, or prescription functions.
- [ ] Update README/setup/deployment documentation and provide a concise project demonstration script for the final-year presentation.

## Migration review findings carried into this checklist

- Active signup code in `features.js` sends `options.data.name`; there is no active manual profile insert/upsert. `setSupabaseUser()` only selects the profile.
- The proposed migration uses a database trigger, explicitly inserts role `user`, coalesces possibly NULL email/name values to empty strings for the verified non-null columns, and uses `ON CONFLICT DO NOTHING`.
- The migration validates the existing profile policies and trigger inventory, verifies the complete expected trigger-function source and security attributes/owner, and does not alter `is_healthguide_admin()`.
- Existing profiles—including admin roles and timestamps—are not updated. Missing profiles may be added for existing Auth users with role `user`; that is the only existing-data insertion proposed.
- With email confirmation enabled, the Auth user insert invokes the trigger before the browser receives no-session confirmation response. With confirmation disabled, the app gets a session and immediately reads the created profile.
- The proposed INSERT-only trigger does not synchronize a later Auth email change to `profiles.email`; the active app has no email-change feature. Handle that separately only if the product adds email changes.
- The migration and test plan have not been executed. No remote project state has been independently re-read in this review.

## Approval boundary

This checklist is a proposed order of work, not authorization to execute SQL or begin implementing unrelated features. The first next decision is review/approval of the profile migration and its missing-profile backfill behavior. Keep database changes and subsequent implementation paused until the project owner approves the relevant step.
