# Artifact Workspace deployment gates

## Configuration
- Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY for authenticated persistence. Legacy NEXT_PUBLIC_SUPABASE_ANON_KEY remains supported during key migration.
- SUPABASE_SECRET_KEY is server-only and required for account deletion and server-written privacy audit. The legacy SUPABASE_SERVICE_ROLE_KEY remains supported server-side only. Never expose either through NEXT_PUBLIC variables.
- Apply supabase/schema.sql on staging first, then production after backup and review. Confirm artifacts table, composite primary key, owner RLS and cascade foreign key.
- Run supabase/tests/artifact_security.sql only on disposable staging as postgres. It creates test auth users and rolls back. Do not run on production.
- Configure NEXT_PUBLIC_APP_URL and Supabase allowed auth redirect URLs for the deployed origin.
- AI provider keys and OCR_SPACE_API_KEY are separate from artifact persistence.

## Build gate
Run pnpm validate:catalog, pnpm exec tsx scripts/test-artifacts.ts, pnpm exec tsc --noEmit and pnpm build. Passing CI is not proof of live RLS or browser behavior.

## Manual staging acceptance checklist
- Guest local edit, close, reopen, refresh; Tamil and code content preserved.
- Local backup export/import; invalid and duplicate IDs; storage limits; no implicit upload.
- Sign in as two test accounts; confirm local library separation and cloud access isolation.
- Save cloud copy; refresh; update using acknowledged revision; stale update returns 409 without overwriting.
- Open cloud copy on second device as new local copy; compare and save separately.
- Opt in to autosave; offline/online recovery; conflict or API error stops autosave.
- Simulate local storage failure; verify close/switch warnings and direct download.
- Export account data including artifacts and versions; delete test account and verify cascade.
- Verify sandboxed HTML preview cannot execute scripts or load external resources.

## Known limitations / release blockers
Persistent pending queue, bounded automatic retry, actual simultaneous request testing, cross-tab local storage races, and full browser E2E coverage remain outstanding. Autosave consent is per open artifact and session. Cloud restore creates a new local ID. Local storage is not encrypted or a security boundary. Downloaded backups remain on the device after account deletion. Account export requires the artifacts migration. Do not claim production certification until staging checks pass and blockers are reviewed.
