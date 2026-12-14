# W01 browser identity and encrypted-vault lifecycle

## Verified Desktop account state

The Desktop must render private account windows only after `GET /api/desktop/session` revalidates the current Supabase user through the existing server `auth.getUser()` call. Sign-in, sign-out, token refresh, account updates, window focus, tab visibility and back/forward navigation invalidate prior checks. While checking, the Desktop unmounts private windows and clears the displayed identity. HTTP errors, malformed JSON or missing/invalid account identifiers produce the guest or unavailable state, never a stale prior account.

## Account-scoped cross-tab lock

`bindVaultLock` sends only a `{type:"lock"}` message on channel `entamilnadu-desktop-vault-lock-v1:<encoded-account-id>`. Other mounted sessions of the **same** verified account immediately lock, invalidating previous encryption-key epochs. Unrelated accounts are separate. Unmount removes the listener and closes the channel. The tab also locks on hidden visibility, pagehide, browser freeze, a restored bfcache page and idle expiry. Remote lock is mandatory even for an unsaved draft, to avoid retaining decrypted data after account revocation.

The channel is a same-origin cooperative mechanism, **not** a cryptographic remote session revocation service: BroadcastChannel may be unsupported, a tab may be terminated before receiving a message, and compromised same-origin code can send messages. A malicious browser extension or injected script is out of scope of browser-local key isolation.

## Deterministic regression tests

- `pnpm test:desktop-identity`: overlapping server GETs, cancelled old fetches, signout revocation, malformed accounts, 401/503 failure, unmount and no-store credentials.
- `pnpm test:desktop-vault`: owner-isolated encrypted storage, key epochs, same-account remote lock, no content in lock broadcasts, unrelated-account isolation and hidden/frozen/pagehide/bfcache invalidation.
- `pnpm test:desktop`: window lifecycle and dirty-document confirmation before Settings/Docs close.
- `pnpm test:account-documents`: encrypted draft auto-save ordering, optimistic concurrency and orphaned-key recovery guard.
- Strict TypeScript and Next.js production build are GitHub CI gates; passing them is **not** a substitute for live browser acceptance.

## Still required before broad activation

Use a verified test Supabase account in two Chromium/Firefox/Safari tabs. Test sign-in, sign-out in a second tab, token expiration, tab switching, password recovery, five-minute idle expiry, bfcache, document autosave race, blocked/quota-exhausted IndexedDB and recovery from a second device. Verify no private window or decrypted document survives a lock; confirm full backup and recovery with the correct vault key. Include keyboard/screen-reader acceptance. Keep Desktop vault preview and other unfinished feature gates OFF until accepted.
