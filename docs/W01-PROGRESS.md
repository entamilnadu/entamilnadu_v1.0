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

## 2026-12-14 — W01 encrypted Tamil Docs account backup and atomic recovery
- Baseline GitHub Actions CI 49232419754 succeeded (desktop, vault, account docs/shop, TypeScript, Next build, TNACC). Reused the current non-extractable VaultSession key, per-account IndexedDB AES-GCM records, document schema and central private-preview gate.
- Implemented downloadable **separate, whole-archive AES-GCM** Tamil Docs backup: account-bound authenticated context hides document text, titles and record IDs; 20 MiB and 1,000-document limits; rejects stale/locked access, tampering, another account, wrong key or invalid schema.
- Added authenticated encrypted document backup inspection, explicit user confirmation and **create-only atomic IndexedDB import** (all records commit together, any existing document ID rejects without overwriting). VaultSettings now supports bilingual download, file selection, inspection/confirmation and an instruction to reopen the Documents window. Vault snapshot backup is unchanged and does not claim to include documents; users must retain both files. This is local encrypted export/import, not Google Drive sync or key migration.
- Expanded account-documents regression tests with archive confidentiality, owner/key mismatch, tampering, stale session, conflicting-import rollback, fresh-device recovery using same account/key and one-shot VaultSession approval. No feature enabled or Vercel deployment.
- Remaining W01 acceptance: real browser identity/lock/navigation test, tool storage audit and accessibility; W03 Drive appDataFolder opt-in sync requires a consent/credential design. New commit CI remains to be verified. W01/B03.02/B03.03 stay partially complete.

### W01 backup CI correction, same development sequence
- GitHub Actions 49233008363 passed desktop and desktop-vault tests but the new archive test failed because IndexedDB transaction `onerror` emitted the generic `Document import failed` instead of the intended conflict message. Standardized the conflict-safe failure text and made the test compare immutable document content rather than the intentionally refreshed `updated` timestamp. Added successful VaultSession fresh-device import and one-shot confirmation tests. Build/typecheck of the preceding commit did not execute because CI stopped at the account-document test; new CI is required. No feature gates or deployment changed.

## 2026-12-14 — W01 desktop transient-tool sandbox and unsaved-doc lifecycle
- Latest baseline `f382ca1` GitHub Actions 49233141827 **passed** (desktop, vault, documents, shop, typecheck, Next build and TNACC). Reused the existing pure `numericApps` and `UNIT_GROUPS` implementations, existing `DesktopTool`, TamilDocs and Retro-derived window reducer rather than introducing a parallel execution engine.
- Added centralized **default-deny Desktop tool privacy policy**: only audited in-memory numeric, unit-conversion, calculator, everyday, timer and finance tools appear in Desktop. Network/geolocation/camera, games and other not-yet-reviewed tools stay available on their standalone Instant Tools routes but not inside the signed-in Desktop. Added a second execution-time `desktopSafeOnly` gate in `DesktopTool`; no paid feature or central configuration flag was changed. Added a pure-policy test checking numeric/unit coverage, blocked tools and both Desktop filtering/execution guards; wired into `test:desktop`.
- Desktop now warns (Tamil/English) when minimizing or closing account Tamil Docs with unsaved edits or an in-flight save. Editor notifies parent on pending state and clears the callback on unmount/lock. This avoids silent draft loss on manual close/minimize; deliberate vault lock, sign-out and feature revocation remain fail-closed, even when an unsaved draft must be discarded.
- Added keyboard window cycling using Alt+Shift+Right Arrow, dialog semantics and focus activation. Pure reducer tests cover cycling, single-window behavior and discard-confirmation predicate. Browser focus, permissions, account switching and mobile acceptance remain unverified and must not be marked complete.
- Source reuse: `app/LocalTools.tsx`, `lib/numeric-tools.ts`, `lib/unit-converter.ts`, `app/TamilDocs.tsx` and Retro Mac window-state reducer. No Vercel deployment; W01/B01.07/B01.09/B02.04/B03.02 remain partially complete pending browser acceptance and wider storage/tool audits.

## 2026-12-14 — W02 centrally approved browser Model Manager foundation
- Baseline GitHub CI 49233785041 passed all defined checks, including TypeScript and Next build. Reused existing `lib/ai-engine/model-manager.ts`, `browser-capabilities.ts`, Desktop registry and central Super Admin feature configuration. Inspected uploaded Topstar AI and AI aggregators archives as candidate sources; did not copy framework-specific code or native runtimes into the Next.js browser.
- Added a strictly validated, server-authorized model catalogue (new `supabase/model-catalogue.sql`, admin GET/POST/DELETE endpoints using existing Super Admin token/rate limiting, and authenticated read-only desktop endpoint). No preapproved model: empty by default. Approvals require pinned immutable Hugging Face HTTPS URLs and exact SHA-256/byte counts; 64 MiB pilot limit; no redirects or credentialed downloads. RLS denies browser access. SQL migration must be applied manually before enabling.
- Built a browser CacheStorage model runtime: explicit opt-in download; bounded streaming, content-length/total-byte checks, SHA-256 verification before cache persistence, corruption eviction, abort and uninstall; account-scoped cache keys. No inference occurs merely because a model is downloaded; a separate vetted adapter is required.
- Added deterministic AUTO/Offline/Shared/Cloud routing decisions, consent and private-data policy, guarded adapter dispatch, dedicated bilingual Desktop Model Manager, device compatibility checks, progress and verified install/remove controls. New centrally managed `modelManager` feature defaults OFF and also requires Desktop + login. Shared and Cloud remain unavailable without runtime approval/consent; UI never attempts inference. Endpoints fail closed on missing server flags, login or DB.
- Added `scripts/test-ai-engine.ts` and CI test step for origin restrictions, integrity/tamper, abort, duplicate manifests, cache lifecycle and private routing rejection. No real models or browsers downloaded/tested; integration acceptance remains pending. W01 browser identity/security acceptance also remains pending; W02 (B04.01–02, B04.09–14) is partial, not complete. No Vercel deployment.

### W02 CI correction and Super Admin catalogue editor
- GitHub Actions 49234540718 passed desktop/vault and TNACC checks but stopped at new AI Engine script because the project runs tsx in CommonJS mode (top-level await unsupported). Wrapped the regression suite in async main(). Added Super Admin model catalogue load/save/revoke controls directly to existing token-protected admin page, reusing the new server-side authenticated API; approvals remain empty by default. Subsequent CI must verify TypeScript, production build and all regression checks. SQL schema is not applied automatically.

### W02 TypeScript fixture compatibility
- Latest GitHub Actions run 49234673627 passed AI Engine, vault, desktop, account-docs, account-shop and TNACC regressions; TypeScript rejected the test's `Uint8Array<ArrayBufferLike>` as a `BlobPart` at scripts/test-ai-engine.ts:34. Test now creates a concrete ArrayBuffer-backed Uint8Array before wrapping in Blob; runtime code unchanged. Next CI must verify typecheck/build.

### W02 verified TypeScript Blob fixture fix
- CI run 49234815149: all targeted regression scripts and TNACC passed, but strict TypeScript still rejected the Uint8Array Blob constructor overload in the AI Engine test fixture. Changed only the fixture to provide its known TextEncoder-owned ArrayBuffer; separately verified the type with the installed TypeScript compiler. Full CI for the next commit is required. No runtime policy or model feature flags changed.

### W02 strict TypeScript cache mock fix
- CI 49234943074 passed all regression scripts and TNACC but TypeScript reported the **other** BlobPart at test-ai-engine.ts:34 (in-memory CacheStorage mock), not the download fixture already corrected. Updated the mock to use its ArrayBuffer backing, retaining exact byte content and all mock assertions. Verified the ArrayBuffer cast type against the installed strict TypeScript compiler; full CI still required. No feature or production runtime changes.

W02 side milestone: browser-native on-device adapter is implemented behind a new disabled central flag; W01 real-browser identity/privacy acceptance remains pending. See DEVELOPMENT-HANDOVER.md for source and test details.

W02 separate milestone: approved wasm-abi-v1 worker implemented behind disabled gate; W01 browser acceptance pending. See DEVELOPMENT-HANDOVER.md.

W04 separate batch: experimental public deterministic REST/MCP implemented behind disabled flags; W01 real-browser acceptance still pending. See docs/PUBLIC-TOOLS-API-MCP.md.

W05 separately gated account-isolated POS: encrypted atomic checkout, stock/credit ledger and tests added; W01 real-browser security acceptance still pending. Details in docs/W05-POS-SAFETY.md and DEVELOPMENT-HANDOVER.md.

W05 additional work: append-only manual refund journal, stock/net-sales/cashbook adjustment and account-scoped encrypted CAS save; TypeScript POS fixture repaired. W01 real-browser acceptance remains pending.

## 2026-12-14 — W01 encrypted document autosave concurrency and orphan vault protection

- Baseline `main` `f95af783ae451e1adbf855d3059d79d2e6af2bc7`; GitHub Actions run `49242728943` **passed**, including account-scoped document, desktop-vault, POS, strict TypeScript and production build. Reused the existing account-scoped AES-GCM document storage, authenticated revisions, encrypted archive import/export, and VaultSession account-key lifecycle. No new storage schema or server API.
- Fixed Tamil Docs async-save last-write UI loss: an editor-local current draft reference and monotonic edit version distinguish the persisted snapshot from newer typing, keyboard insertions or voice callbacks. Save completion updates the persisted document's optimistic revision, but **does not replace newer draft text/title or clear dirty state**. A pending next autosave writes the newer content against the updated revision. Editing stays available while an async IndexedDB save is running; document switching remains guarded. Unmount invalidates stale completion callbacks. The editor continues to warn before discarding uncommitted edits.
- Strengthened missing-vault-key safety: `VaultSession.prepareInitialization` and one-shot initialization commit now reject an account that already has encrypted Tamil Documents, even if its vault row has been deleted or lost; `prepareRestore` and restore commit apply the same rule **even when no vault row exists**. The bilingual Vault Settings panel detects and explains the orphan-document guard instead of attempting to create a replacement key. No existing vault/document record is erased.
- Extended existing fake-IndexedDB regression suites for typing during an in-flight save (revision propagation and a second CAS write), no-new-edit reconciliation and document-switch preservation, plus orphaned Docs init/restore and document-creation-between-preparation-and-commit protections. Encrypted document archive recovery remains a separate intentionally user-confirmed import; it does **not** bypass key-continuity checks.
- Backlog: W01 B03.01–03 and B01 security/lifecycle acceptance **advanced, not complete**. No real-browser multi-tab, idle expiry, account-switch and storage-denial acceptance executed in this batch. W02 ONNX/LLM and W05 real payment verification remain open. Feature gates unchanged (OFF where previously OFF); no Vercel deployment. Latest commit test results must be verified separately.

## 2026-12-14 — W01 verified Desktop identity, cross-tab revocation, foreground lifecycle

- Baseline `main` `49cf6d8667fe38c5c1ee621a001deacfb719c8b8` had **successful** GitHub Actions CI `49246346112`, including Desktop, vault, encrypted documents, account Shop, POS, TS, Next production build and TNACC. Reused existing Supabase server `auth.getUser()` endpoint, Desktop account mount isolation, AES-GCM vault sessions, per-owner IndexedDB storage, Tamil Docs CAS, disabled Super Admin gates, and browser local-only tool policy.
- **Identity:** extracted a fail-closed, tested request lifecycle from `useDesktopAccount`: each login/refresh/foreground/pageshow validation clears the verified account before sending a no-store same-origin request; aborts superseded requests; rejects malformed IDs and oversized identities; ignores stale or unmounted responses. Signout invalidates prior generations. An `enabled`-tagged hook state prevents stale pre-flag-toggle credentials being returned while login is disabled and subsequently reenabled.
- **Cross-tab key revocation:** added account-scoped `BroadcastChannel` lock-only signaling to `bindVaultLock`; when a settings tab locks (signout, hide, pagehide, freeze, expiry, close or user lock), other actively mounted vault sessions for **the same account** immediately release their non-extractable key and expire epoch-bound document access. Broadcast payload has only `{type:"lock"}`: no password, account content, document title or key. No echo loop. Other accounts remain unaffected. `pageshow` from back-forward cache also locks.
- **Desktop UI:** closing/minimizing Settings while an encrypted Docs draft is dirty now warns before discarding it; remote/user vault lock closes the Docs window, clearing in-memory document state rather than leaving a stale private window; Super Admin disabling the vault actively locks the current session. Central feature policy refresh also occurs on foreground/pageshow. Tamil-first UI and all existing disabled feature flags unchanged.
- Added deterministic `scripts/test-desktop-identity.ts` for concurrent server validations, abort/stale response, signout/disabled state, malformed/unauthorized identities and navigation unmount; expanded `scripts/test-desktop-vault.ts` for lock-only cross-tab transport, same-account revocation vs other-account isolation, and hidden/frozen/pagehide/bfcache lifecycle; extended Desktop window-state regression and added CI step `pnpm test:desktop-identity`. New tests and build are **unverified until this commit's CI finishes**.
- W01 **advanced, not fully accepted**: B01.01–07, B01.09–11, B03.01–03, B06.02 and B06.04 require real-browser Supabase auth, two-tab and storage denial/quota, idle-lock, bfcache and physical-device/browser accessibility acceptance. BroadcastChannel is cooperative best-effort; browsers lacking it, malicious same-origin scripts and abruptly killed tabs cannot be treated as trusted revocation. W02 actual LLM and W05 payment-provider verification remain pending. No Vercel deployment or feature activation.

## 2026-12-14 — W01 complete encrypted Desktop recovery package
- Reused existing AES-GCM vault/session and encrypted Tamil Documents backup; added single-file ciphertext-only complete export and staged same-owner/password/key authenticated restore, document create-only import and revision-based conflict defense.
- Desktop Settings now offers bilingual download/verify/confirm flows. Unsaved document drafts block the new complete export; legacy separate backups stay supported.
- Added regression scenarios for confidentiality, tampering, wrong account/password, document conflict and empty-doc restore. Live multi-browser, low-storage and cross-database partial-restore acceptance remain pending; no flags enabled and no Vercel deployment.

## 2026-12-14 — W01 recovery regression and interrupted import support
- Fixed previously failing `test:desktop-vault` fixture to use a schema-valid UUID (CI failure at prior commit `67cc2a91`).
- Added real encrypted document round-trip assertions: same-account ciphertext export, simulated missing document database, complete restore, recovered Tamil title/text, repeat restore denial and duplicate import denial.
- Added complete-package encrypted document retry under the existing unlocked vault after interrupted recovery; current AES-GCM key must authenticate the archive; no document overwrite or public upload.
- Source mapping: existing `lib/desktop-vault/session.ts`, `lib/tamil-docs/account-backup.ts`, `lib/tamil-docs/account-storage.ts` and `app/my-desktop/VaultSettings.tsx`; no new platform or DB tables. B03.02–03 and B01.07/B06.01 advanced; real browser/device recovery remains pending. No flags or Vercel changes.
- Local dependency install, TypeScript, full Next.js build and browser E2E unavailable in the execution container (GitHub clone network denied). CI verdict must be checked after consolidated push.


## 2026-12-14 — W01 browser storage eviction and capacity controls
- Connected the existing storage-persistence helper to encrypted Desktop vault settings as an explicit user-gesture action. The UI reports whether the browser granted persistent storage and displays best-effort origin usage/quota estimates; unsupported APIs, denied requests and estimate failures degrade to an unknown state.
- The request is never automatic and does not change encryption, account authorization or feature flags. The UI explicitly warns that persistence is not a backup and browsers may still evict data; the existing encrypted complete-backup flow remains required.
- Added deterministic tests for granted/denied/already-persisted requests, unavailable APIs, quota failures, malformed estimates and exhausted quota; added the suite to GitHub CI. Real browser eviction/quota behavior and device acceptance remain pending.


## 2026-12-14 — W01 cross-tab lock fallback
- Retained the existing account-scoped BroadcastChannel lock-only protocol and added a best-effort localStorage storage-event fallback for browsers without BroadcastChannel. Storage events reach other tabs only; the fallback key is account-scoped and its payload contains only a lock marker plus a non-secret nonce. Storage denial/failure degrades to the existing per-tab lifecycle rather than blocking unlock.
- Added deterministic two-tab fallback tests for same-account revocation, unrelated-account isolation and payload minimization. This is cooperative browser signaling, not protection from malicious same-origin code or abrupt process termination. Real browser acceptance remains pending. No feature gates or migrations changed.



## 2026-12-15 — W01 desktop keyboard focus lifecycle
- Added active-window focus management to the existing Retro-derived reducer UI: opening or switching the active window moves keyboard focus to that window; minimizing/closing the final active window restores focus to the Applications launcher. Focus is changed only when the active window ID changes, so ordinary state updates do not steal focus from inputs or controls inside an app.
- Added an accessible window-title association (aria-labelledby) and deterministic regression coverage for open, switch, unchanged-active and return-to-launcher transitions. Wired the test into the existing pnpm test:desktop CI command.
- Advances B01.07/W01 keyboard accessibility. This is not browser screen-reader, focus-trap, keyboard-resize or mobile acceptance; those remain open. No feature flags, migrations, private app gates or deployment changed.


## 2026-12-15 — W03 verified-subset inbox acknowledgments
- Reused existing P-256 identity, signed-recipient binding, replay guard, strict Zod signal schema, authenticated inbox API and two-minute server-owned expiry.
- The Desktop client no longer acknowledges the entire fetched inbox page. It first verifies and schema-decodes each envelope, then acknowledges only verified/understood row IDs. Invalid and unsupported messages are not irreversibly consumed; they naturally expire under the existing bounded database retention policy.
- Tentative replay state is committed only after successful acknowledgment. Added deterministic static regression coverage to the existing My Connect test script.
- W03 B07.01/B07.02 advanced, not complete. No DB migration changes, flag enablement, WebRTC/media implementation or deployment.


## 2026-12-15 — W04 MCP endpoint consolidation

The historical `/mcp` duplicate handler is now a gated, lower-quota HTTP 308 alias to `/api/mcp`. Shared execution and protocol behavior stay in the public-tools implementation; no feature flag was changed. Regression coverage is part of `pnpm test:public-tools`. External client and browser verification remain pending.



## 2026-12-15 — W04 MCP alias redirect semantics and CI regression repair

- CI #479 identified one failed assertion in `pnpm test:public-tools`: the regression expected a literal `status:308`, while the source used `Response.redirect(...,308)`. The implementation's redirect was valid; the assertion targeted the wrong syntax.
- Corrected the source contract to check the actual redirect API. GET/OPTIONS use 308; POST uses 307 so MCP request bodies and methods are preserved when clients follow the alias. The alias remains gated, rate-limited and non-executing.
- CI #479: catalog, artifacts, CSV, Desktop, vault, identity, My Connect, private MCP, AI Engine, feature, storefront PostgreSQL, My Connect PostgreSQL and TNACC checks passed. The public-tools assertion failed before account tests, TypeScript and Next production build; those steps are not accepted for #479.
- New tests assert both redirect classes and absence of a duplicate protocol/registry implementation. No local environment test is claimed; fresh CI is required. No feature gate, migration or deployment changed.


## 2026-12-15 — W01 password-reset session race guard
- Password reset now passes the captured vault-session epoch into the existing IndexedDB compare-and-swap envelope replacement. A lock, sign-out, account teardown or idle expiry detected before the commit prevents a stale password change from being persisted.
- Preserves the AES-GCM envelope/data-key format and current revision conflict behavior. No schema or migration change.
- Added deterministic regression coverage for a revoked replacement and verified the existing vault remains decryptable with its original password. This is a storage/session race test, not live-browser or two-account acceptance.
- W01 B03.01/B06.02 security hardening advanced, not complete. Browser identity, lock, storage-denial and recovery acceptance remain open; feature gates unchanged. No deployment or migration.


## W01 — Vault transaction revocation
- B03.01/B03.02/B03.03/B06.02: existing session epoch guards now cover initialization, save, restore and password replacement inside IndexedDB read/write callbacks, including rollback after a queued put when revocation is detected. No schema or feature flag changes.
- Added regression assertions for rejected writes and preservation of prior credentials. CI pending; real browser acceptance and cross-database atomicity remain open. A transaction already committed before revocation cannot be undone.

## 2026-12-15 — W01 browser lifecycle and recovery

B01.10, B03.01–03 and B06.02 advanced. No ID closed. Desktop clears verified identity on hide, freeze and pagehide, ignores refresh events while suspended and verifies again on return. Settings provides bilingual retry for failed or stalled vault opens. Document saves roll back on revocation at put success. Synchronous vault write failures abort with their original error.

Starting CI passed at 35b542e. Local Chrome suite passed using fixture auth, real Web Crypto and IndexedDB, two tabs, separate recovery context, simulated page transitions, accelerated idle expiry, denied open and injected quota error. Chrome quota override alone did not force failure. Vault, storage, account document, identity and chat isolation scripts and strict TypeScript passed. Next production build passed (576 pages, network required for fonts). Build started before the last synchronous write-error change. Browser, vault and TypeScript checks passed after that change. New CI result pending.

Remaining acceptance includes live Supabase sessions, real storage exhaustion, native bfcache, full idle interval, cross-browser accessibility and physical-device recovery. Cross-database restore remains non-atomic. No gates changed.

## 2026-12-15 — Recovery and browser acceptance

B01.10, B03.01–03 and B06.02 advanced. Chrome passed default five-minute idle expiry, actual persisted back navigation, storage-event fallback, keyboard retry and recovery-key password rotation preserving encrypted records. Settings now announces successful password replacement. Live Supabase sessions, true storage exhaustion, physical devices, cross-engine and screen-reader acceptance remain open. No W01 ID closed.
