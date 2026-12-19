# Supabase account migration status

## Current state

- The application now prefers `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and accepts the legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` while deployments transition.
- Server administration now prefers `SUPABASE_SECRET_KEY` and accepts the legacy `SUPABASE_SERVICE_ROLE_KEY` server-side only.
- The new project's URL and publishable key are stored in the ignored local `.env.local`; neither is committed. No server secret key is present.
- A read-only Auth health request could not resolve the project hostname from this environment (`ENOTFOUND`). The new project's schema and live connection are unverified.
- No source-project credentials or database URL are configured here. No backup has been made, no data has been copied, and no migration has been applied.

## Repository schema inventory

Review the SQL in this order before preparing the target:

1. `supabase/schema.sql` — baseline app tables, RLS, profile trigger, privacy audit, and artifacts.
2. `supabase/feature-flags.sql`, `feature-audit.sql`, and `feature-security.sql` — Super Admin feature state, audit trigger, dependent RLS and guards.
3. `supabase/model-catalogue.sql`, followed by the required ONNX/GGUF alterations — approved model registry.
4. `supabase/my-connect-identity.sql` and `my-connect-signals.sql` — peer identity and signal inbox.
5. `supabase/registration-hook.sql` — optional Auth hook; configure only if its required Auth settings are intended.
6. `supabase/storefront-orders.sql` — gated public orders, privileged RPC and RLS.
7. `supabase/seed_500_tools.sql` — application catalogue data, after reviewing the existing target contents.
8. BACC needs an explicit track decision. `bacc/database/schema.sql` creates `public.bacc_*`; `bacc/supabase/001_registry.sql` through `004_nodes.sql` create a different `bacc.*` schema. They are not interchangeable and must not both be applied blindly.

This list describes repository SQL, not the live source project's actual schema or migration history. Compare it against a source-project backup first.

## Full backup and cutover checklist

- [ ] Obtain authorized access to the old/source Supabase project and confirm the exact source project ref.
- [ ] Before any cutover, create and verify an immutable source backup. Capture database roles, schema, and data separately; the default `supabase db dump` is schema-only and excludes data and custom roles. Store artifacts outside Git with restricted access.
- [ ] Inventory and export Auth users/settings/providers/redirect URLs, Storage buckets **and objects**, Edge Functions and their secrets, database extensions/settings, Realtime publications, hooks/triggers, scheduled jobs, custom roles, and project integrations. A database-only restore does not reproduce all of these.
- [ ] Preserve the old project unchanged until the target is restored and acceptance has passed. Keep a rollback path to the source project.
- [ ] Review the target project's existing schema before applying repository SQL. Resolve the BACC track and migration ordering; verify RLS, grants, triggers, and RPC permissions.
- [ ] Restore database schema/data with owner-approved credentials kept out of chat, source control, and shell history. Test account isolation and Auth behavior with separate test accounts.
- [ ] Configure the new project's publishable key on the client and a server-only secret key only where privileged APIs require it. Set the same environment in Vercel only after the user approves the cutover.
- [ ] Recreate OAuth providers, redirect URLs, Auth email settings, Storage objects/policies, Realtime publications, Edge Functions/secrets, extensions, and any project-level settings not included in the database restore.
- [ ] Run app regressions against the target, compare row counts/checksums, verify sign-in and account deletion, then cut over the hosting environment. Do not disable or delete the source project before the rollback window closes.

Supabase migration references: [project-to-project migration](https://supabase.com/docs/guides/platform/migrating-within-supabase), [CLI backup and restore](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore), and [project clone limitations](https://supabase.com/docs/guides/platform/clone-project).

## Access still required

To perform and verify the backup/migration, the operator needs authorized source-project database backup access and target-project database administration access. The target publishable key alone is intentionally insufficient for schema changes, private table inspection, or data export. Supply credentials through a secure local environment or authorized dashboard session; do not paste secret keys or database passwords into this repository or chat.
