# Launch controls deployment
Apply SQL in order: schema.sql, feature-flags.sql, feature-security.sql, feature-audit.sql.
Set server-only SUPABASE_SECRET_KEY and a random PLATFORM_ADMIN_TOKEN of at least 32 characters in Vercel. Never expose either as NEXT_PUBLIC variables. The legacy SUPABASE_SERVICE_ROLE_KEY remains supported server-side during key migration.
In Supabase Auth settings disable new user signups for launch; client shouldCreateUser is not an authorization boundary. Re-enable manually only when registration is approved.
Admin at /admin: load, edit, save; stale revisions must return 409. Restore defaults is unsaved until Save.
Acceptance: test anonymous chat, disabled guest chat, disabled tool slug, each library gate, direct authenticated database access with two accounts, audit record, stale save, config outage fallback, local chat persistence and no cloud requests when disabled.
Projects is reserved, not implemented. Shared admin token does not provide individual identity or distributed rate limiting. Live migration and browser tests are required before release.

## Registration hook and release checks
Apply registration-hook.sql after feature-security.sql, then configure public.hook_before_user_created as the Before User Created Auth hook. Keep dashboard signups disabled until the hook is configured and tested. Test new signup with both flags on, each flag off, and existing-user login. The hook does not replace existing-user login restrictions.
Artifact workspace defaults off independently of persistent library; enabling library implies workspace. Test workspace-only mode without local artifact writes or cloud requests. Test bookmark changes through both API and direct database access, including ordinary updates to previously bookmarked chats.
Run pnpm test:features and CI. Admin UI auto-lock is not server token expiry; failed-auth response throttling uses Upstash when configured, otherwise process-local memory.
