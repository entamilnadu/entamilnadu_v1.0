# W01 partial implementation

Reused existing Retro-derived window-state.ts and window-geometry.ts in Desktop.tsx. Added workspace ResizeObserver reconciliation, pointer termination/unmount cleanup, bounded geometry and duplicate shop/docs catalogue removal. Existing feature gates retained. Full build and browser tests not run. Chat iframe, registry, identity, vault, admin audit and remaining W01 requirements are open.

Added shared desktop built-in registry, bilingual built-in search, recent apps, Escape dismissal and disabled future Model Manager/POS/My Connect entries. Tool catalogue remains existing source; server-side gates, full registry metadata, pins, identity and vault pending. Build/browser verification pending.

Implemented persistent non-sensitive launcher pins, bounded preference validation, active dock indication and dock minimize/restore using existing reducer. Pins only render for enabled apps. Browser/build tests pending; preferences are browser-local, not account-synced.

Wired existing geometry and lifecycle tests plus new launcher preference regression tests into pnpm test:desktop. Generated test output ignored. Test command not executed in this environment.

Reused existing Supabase browser client for desktop session display and account-change window reset. Client identity is presentation only, not authorization. Existing local app data and pins are not account-isolated; vault, login alerts, server authorization and tests remain pending.

Scoped launcher pins to guest or authenticated account ID; prevent stale preference writes across session transitions and block opening windows while identity loads. Legacy global pins deliberately not migrated to avoid cross-account copying. This is preference separation, not secure storage; app data and vault remain pending. Regression assertions added, not executed.

Added no-store server-verified desktop session endpoint using existing Supabase server client and desktop/login feature gates. Browser session hook now resolves identity through that endpoint, cancels stale requests and clears identity while checking. This does not authorize other app APIs or encrypt storage. Build and live session tests pending.

Adapted existing lib/our-shop/crypto.ts and storage.ts into lib/desktop-vault with separate cryptographic domain, account-keyed IndexedDB, owner/revision authenticated ciphertext, password/recovery envelope and optimistic concurrency. No UI, automatic locking, backup, migration or app integration yet; do not enable private storage until tested. Browser-local account separation is not protection against malicious same-origin code.

Reused shop restore/persistence patterns for account-bound vault restoration and credential-envelope replacement with optimistic revision checks. Refactored desktop into an identity-keyed session shell: unmount windows during session verification and account transitions rather than resetting them after render. Vault UI and automatic lock remain pending; no private storage feature enabled. Full build, restore and account-transition browser tests not run.

Added account-bound in-memory vault session controller reusing existing crypto/storage APIs, five-minute idle expiry, explicit lock, visibility/pagehide locking and stale asynchronous unlock rejection. Save conflicts lock the session. In-flight encrypted writes may finish after lock; caller must clear decrypted UI state. Controller not yet mounted or enabled; UI, recovery workflow and browser tests pending. Five-minute timeout is a provisional default.

Reused existing shop test infrastructure (tsx and fake-indexeddb) for desktop vault regression coverage: owner isolation, wrong password, revision authentication, stale writes, recovery rotation, validated restore, stale unlock and idle lock. Added pnpm test:desktop-vault. Adjusted lock polling to notify on observed unlocked-to-locked transition rather than repeatedly clearing locked forms. Tests not executed; UI integration remains gated.

Reused lib/our-shop/backup.ts for encrypted desktop vault export and authenticated import inspection. Added account/version/envelope validation and 20 MiB limit inherited from shop; import does not overwrite storage without separate restore confirmation. Added backup regression assertions. UI and cloud backup not yet connected; tests not run.

Added vault initialization using existing createVaultKeys/createVault and synchronous lock subscriptions so UI can clear decrypted state immediately, including save failure and explicit lock. Creation stays locked; recovery key must be acknowledged before unlock. If interrupted during creation, the vault may exist without the displayed recovery key; recovery UX needs further work. Not mounted or tested.

Progress correction: prior percentage estimates withdrawn. W01 acceptance is not established. Track implementation and test evidence separately against browser-first plan; no percentage increase for helper commits alone. Window lifecycle, registry, bilingual shell, identity and vault foundations partially implemented; app isolation, admin gates, integrated vault UI and regression/browser acceptance remain open.

Replaced immediate vault initialization with two-phase preparation and one-shot acknowledged commit, reusing existing key creation and storage. Recovery material can be presented before any persistent write; lock invalidates pending setup. Added regression assertions for cancellation, acknowledgement and duplicate commit. Caller must discard prepared closures and recovery strings on lock/unmount. Tests not executed; UI still disabled. No acceptance progress claimed.

Integrated Tamil/English experimental vault settings using existing session and storage APIs: password confirmation, recovery acknowledgement, create/unlock/manual lock, unmount on minimize and account transition. Default off via build-time NEXT_PUBLIC_DESKTOP_VAULT_PREVIEW; do not enable in production. This temporary developer preview is not the final central admin gate. No app data stored, no recovery reset or backup UI yet. Build and browser tests not executed.

Added bilingual recovery-key password reset in gated settings, reusing changeVaultPassword and replaceVaultEnvelope with revision checks and session invalidation. Password reset preserves the data key; historical backups retain their old credentials. Added reset regression assertions. Preview remains off; build/browser tests not executed.

Integrated local encrypted backup download and two-phase import/restore in bilingual vault preview using existing backup/storage helpers. Restore validates version-1 root, account and password, requires explicit overwrite confirmation, checks revision and stays locked. Historical backup credentials become active on restore. Root validation is provisional until app schemas are defined; cloud backup and browser tests remain pending. Preview disabled; no acceptance claim.

Added central desktopVault feature flag using existing platform feature resolver/admin API, default false and dependent on login and myDesktop. Preview additionally requires existing build-time safety switch; central flag alone cannot enable untested vault. Existing JSON configuration needs no schema migration; admin clients must submit new full flag set. Added dependency regression assertions. Admin UI compatibility and build/tests not verified. No acceptance percentage claimed.

Inspected existing Super Admin page: dynamic feature enumeration already includes desktopVault. Added explicit experimental label and prerequisite-disabled control, normalized loaded flags, and invalidated pending admin responses after lock/token change so stale responses cannot reopen locked UI. Manual lock now available during requests; an already submitted server update may still finish. Existing 15-minute timer behavior retained. Build/browser verification pending; vault remains off.

Added temporary fail-closed Desktop window content gate for Chat, Our Shop and Tamil Docs for both guest and verified accounts, because legacy shared storage is not yet isolated. Existing launcher entries remain visible with bilingual explanation; standalone routes unchanged and not claimed isolated. Scoped language preference to existing account/guest preference key, without migrating shared legacy value. Other instant tools still require storage audit. This is a temporary functionality restriction pending migration, not completed isolation. Build/browser tests not run.

Performed partial static storage audit of instant tool entry points and direct dependencies; documented limits in DESKTOP-STORAGE-AUDIT.md. Removed unreachable root chat iframe and made sign-out immediately invalidate pending identity verification. No app migration or acceptance claimed; tests not run.

Implemented account-scoped Our Shop storage by adapting existing encrypted storage functions into a separate database, with owner-bound authenticated record context and revision conflict checks. Added standalone regression script (pnpm exec tsx scripts/test-account-shop-storage.ts). Legacy shop data untouched; no automatic migration or UI integration yet. Tests not executed; Desktop gate retained.

Our Shop now accepts an optional accountId and remounts its session when scope changes. Existing standalone callers retain legacy storage. Account-scoped backup export/import intentionally disabled pending compatible owner-bound backup format. Desktop gate remains closed; no automatic legacy migration. Build and tests not executed.

## 2026-12-14 — W01 encrypted Tamil Docs UI bridge
- Integrated the existing Tamil Docs editor with accountDocumentStorage through optional, paired `accountId` and unlocked non-extractable `CryptoKey` props. The editor fails closed if either prop is missing, keys editor state to both account and key identity, and preserves the pre-existing standalone IndexedDB path unchanged when both props are absent.
- Scoped encrypted document reads/writes and stale revision checks; clarified that explicit document downloads remain **unencrypted**. Added AES key validation, safe revision bounds, and regression assertions for cross-account isolation, stale writes, ciphertext-at-rest, tampering and wrong decryption key. Added dedicated package test scripts.
- This is a storage/UI integration contract, **not** permission to enable the desktop Docs app yet. The Desktop account-scoped key lifecycle and shared session/lock wiring are still pending; existing Desktop fail-closed gate remains. No legacy document migration, no cloud backup and no Vercel deployment.
- Tests were not executed (full repo checkout/dependencies unavailable in current runner); do not mark W01 complete until typecheck, browser lifecycle/security tests and regression scripts pass.

## 2026-12-14 — W01 CI-driven Our Shop correction
- Investigated GitHub Actions build on commit 7f434ca: pnpm install, catalogue, artifacts, CSV checks passed; TypeScript failed with TS18046 at app/OurShop.tsx lines 37 and 40 because inferred union methods were of unknown type.
- Fixed both backup branches using explicit, owner-scoped storage functions; strengthened scoped backup shape validation and export version/revision checks. Preserved legacy standalone behavior, scoped owner crypto context, default-off desktop gate, and no data migration. The previous GitHub CI failed, so acceptance remains pending until new CI passes.

## 2026-12-14 — W01 guarded vault key bridge
- Added `VaultSession.documentKey` accessor guarded by the existing idle-expiry check. This is an in-memory, non-extractable CryptoKey handle for account-bound document storage integration; it is null after explicit/idle lock. Added regression assertions for lock and immediate expiration. This does **not** enable desktop Docs and does not persist keys.
- Previous push `f5baa07` GitHub CI completed successfully (build job status returned success). Targeted vault test script was extended but not executed in this tool runner; additional desktop window/identity lifecycle testing remains pending.

## 2026-12-14 — W01 gated Desktop Tamil Docs session integration
- Reused the existing VaultSettings, VaultSession.documentKey and TamilDocs accountDocumentStorage integration. VaultSettings now notifies its parent only after successful unlock; synchronous idle/visibility/pagehide/manual lock clears the document key, removing the decrypted editor from Desktop. Minimized Settings unmounts the vault and clears the key; identity-keyed DesktopSession unmounts it on sign-out or account switch. Docs requires verified account, central desktopVault/tamilDocs/instantApps feature gates, and the pre-existing compile-time NEXT_PUBLIC_DESKTOP_VAULT_PREVIEW switch. Chat/Our Shop stay fail-closed; standalone Tamil Docs remains on its existing legacy storage.
- Not production enabled: defaults remain off, no automatic legacy migration, no Drive sync, and no proof of browser-level lock behavior yet. Previous commit 49cf46b CI succeeded; this batch requires its own CI/typecheck and browser tests before W01 acceptance.

## 2026-12-14 — W01 vault minimize/revoke lifecycle fix and CI tests
- Inspected Desktop's window reducer and found minimized Settings was only hidden with CSS (`display:none`), leaving VaultSettings and the in-memory document key mounted. Updated the minimized Settings content to unmount immediately, clear the key on minimize/close (including dock action), and clear it when the central preview gate is revoked. Left the chat and shop gates closed; docs remains under account + compile-time/central gates.
- Wired existing desktop window, vault, account-document and account-shop test scripts into the GitHub CI build job before TypeScript and Next build. W01 acceptance still requires passing CI and real-browser identity/lock tests. Previous commit 993fdaf CI passed. No deployment or legacy migration.

## 2026-12-14 — W01 CI failure correction: narrowed account identity
- Inspected latest GitHub Actions run 49229320825: desktop geometry/window/pin tests, vault, account-document, account-shop, catalogue, artifact, CSV and TNACC Python tests all passed. TypeScript failed at app/my-desktop/Desktop.tsx line 52 (TS18047 twice): `privatePreview` is a boolean and does not narrow nullable `identity.account` inside the nested VaultSettings props.
- Added an explicit `identity.account` guard at the rendered VaultSettings boundary, retaining all existing admin, compile-time, login and account gates. No feature flags enabled; no Vercel deployment or migration. Current CI must confirm typecheck and Next build.

## 2026-12-14 — W01 document window privacy and language lifecycle
- GitHub Actions run 49229577484 passed after the TypeScript account-null guard fix. Verified that existing CI executes the desktop geometry/state/pins, vault, account-document, account-shop, catalogue, artifact and CSV suites before TypeScript and Next build.
- Fixed Desktop language preference restoration to react to account-scoped storage keys, and guarded localStorage language writes. Previously language loaded only on first mount and could carry a preceding account's selection.
- Minimized Tamil Docs now unmounts its editor, avoiding plaintext retention in hidden window DOM. A vault-lock epoch is passed to the editor when the session key is reset, ensuring the next authenticated unlock creates a fresh document UI instance. Locked/feature-disabled and guest flows remain gated. No plaintext document migration or Vercel deploy. Browser acceptance tests still pending.

## 2026-12-14 — W01 invalidation token for asynchronous vault operations
- Reused the existing VaultSession epoch/idle policy and exposed `accessEpoch` plus `isCurrentEpoch(epoch)` for future UI/storage callers to reject stale post-lock asynchronous completions without persisting any key material. Added tests for current token validity, explicit lock and immediate idle expiry; this is a preparatory contract, not a browser acceptance pass.
- Previous GitHub Actions run 49229897266 for commit 77ae05b passed. User-data editor remains compile-time and centrally gated; no deployments or feature enablement. Remaining: integrate epoch checks in document reads/writes and exercise browser lock/unmount paths.

## 2026-12-14 — W01 account Docs session-epoch enforcement
- Bound the existing VaultSession accessEpoch/isCurrentEpoch contract to Desktop Docs UI and accountDocumentStorage. Encrypted reads and writes now recheck the session after asynchronous IndexedDB/crypto steps; read results are rejected after a lock, and writes are aborted when the vault is already invalid at the IndexedDB get callback. Updated dedicated account-document regression tests for locked reads/writes and unchanged ciphertext.
- All existing account/preview/central gates remain closed by default; standalone Tamil Docs remains on legacy browser-local storage. Existing CI run 49230248365 was still in progress when inspected. New batch must pass CI and real-browser lock/switch tests before marking W01 accepted. In-flight IndexedDB commits cannot be rolled back once a transaction completes; lock can prevent stale result disclosure but cannot undo an already committed write.

## 2026-12-14 — W01 mandatory active-vault guard for encrypted account Docs
- Removed the implicit always-active fallback in `accountDocumentStorage`; account-mode callers must now pass a validated session-active predicate. Account-mode `TamilDocs` fails closed without an active callback. The existing Desktop caller already uses `VaultSession.isCurrentEpoch`. Standalone local documents are unchanged.
- Expanded the existing account-document regression script to verify missing-guard rejection and preserve existing encryption, isolation and stale-write tests. Last CI on 5d4853b passed; new CI and real-browser lifecycle acceptance remain pending. No Vercel deployment or legacy migration.

## 2026-12-14 — W01 account Docs CI type guard correction
- Inspected GitHub Actions run 49231058728: account-documents, account-shop, desktop, vault and TNACC tests passed. TypeScript failed at app/TamilDocs.tsx(19,128) because optional `sessionActive` was passed to the now-required callback parameter. Wrapped the existing callback in a mandatory fail-closed predicate (`()=>sessionActive?.()===true`) while preserving the top-level missing-callback rejection. No flags enabled or deployment.
- Remaining verification: new CI typecheck/build and browser idle-lock/account-switch acceptance.

## 2026-12-14 — W01 verified identity refresh and vault-restore data-loss guard
- Latest baseline 2843496 GitHub Actions run 49231652684 passed (including typecheck/Next build and TNACC Python); subsequent CI for this batch pending.
- Reused Supabase Desktop server-session verification and added revalidation for token refresh, sign-in, user updates, return-to-visible and window focus; each recheck fails closed by temporarily unmounting the account shell. Abort/revision ordering remains in place; sign-out clears identity immediately. Real-browser event/identity acceptance is still pending.
- Fixed encrypted-vault restore data-loss risk: `hasAccountDocumentRecords` checks the separate account-scoped IndexedDB store without revealing plaintext; `VaultSession.prepareRestore` now refuses to replace an existing vault when independently encrypted account documents exist, and checks again at commit to avoid stale confirmation. UI displays Tamil/English warnings, blocks restore and states explicitly that the existing vault backup excludes account documents. Existing restore on an empty account remains supported. Reused existing vault, backup and account-document infrastructure; added regression coverage for preexisting docs, post-inspection docs and untouched vault payload. No legacy migration, feature enablement, Google Drive integration or Vercel deployment.
- Pending: browser lifecycle/identity tests; document export/import recovery design and safe encrypted joint backup; broader tool isolation audit. No original backlog item B03.02/03 fully accepted from this partial milestone.
