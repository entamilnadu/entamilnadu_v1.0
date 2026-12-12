# Privacy and account data

## User controls

- Chat history can be exported from the workspace as Markdown (one thread) or JSON (local workspace backup).
- JSON backups can be restored in the workspace. Keep downloaded backups somewhere private; deleting an account cannot remove copies already downloaded to a device or another service.
- Signed-in users can delete all cloud chat threads from Profile settings. This does not delete local-only chats.
- Signed-in users can permanently delete their account from Profile settings. The app requires the user to type `DELETE` and the server requires a recent sign-in (within 15 minutes).

## Account deletion configuration

Set `SUPABASE_SERVICE_ROLE_KEY` only in the hosting provider's server-side environment. Never expose it through a `NEXT_PUBLIC_*` variable, client bundle, browser request, or source control. The account deletion API first verifies the signed-in user with the session-bound Supabase client, then uses the server-only admin client to delete only that user's Auth account. The database schema defines cascading foreign keys from profiles and chat threads to `auth.users`, so those associated rows are removed by Supabase.

If the service-role secret is not configured, account deletion fails closed and returns a configuration error; it does not fall back to an unsafe client-side delete.

## Important distinction

Exported files and backups are outside the app's database. Users must delete those copies separately. Provider-side logs, backups, and retention are governed by the respective infrastructure providers and their policies.
