# Launch controls deployment
Apply SQL in order: schema.sql, feature-flags.sql, feature-security.sql, feature-audit.sql.
Set server-only SUPABASE_SERVICE_ROLE_KEY and a random PLATFORM_ADMIN_TOKEN of at least 32 characters in Vercel. Never expose either as NEXT_PUBLIC variables.
In Supabase Auth settings disable new user signups for launch; client shouldCreateUser is not an authorization boundary. Re-enable manually only when registration is approved.
Admin at /admin: load, edit, save; stale revisions must return 409. Restore defaults is unsaved until Save.
Acceptance: test anonymous chat, disabled guest chat, disabled tool slug, each library gate, direct authenticated database access with two accounts, audit record, stale save, config outage fallback, local chat persistence and no cloud requests when disabled.
Projects is reserved, not implemented. Shared admin token does not provide individual identity or distributed rate limiting. Live migration and browser tests are required before release.
