# EnTamilNadu — development handover

## Source of truth
Repository https://github.com/entamilnadu/entamilnadu_v1.0 (fork of https://github.com/1topstarai/entamilnadu), branch main. Remote baseline is 8947ad5fe475ce497f38710c96ba4b6c4ec0c369. Local main contains B02.04 commit 68ac7cd plus the next open-data provider batch; Git and the GitHub app both received 403 on writes for CMKIXVI. The worktree is clean after each local commit, but these commits are not on remote main and have no fork CI result. Always check access and fetch current main before development. Earlier batch-05 and batch-19 were squash merged; do not replay their commits.

## Current state
- Tamil-first public chat, 540-tool catalogue, Instant Tools, calendar, shop and documents code present; verify actual functionality and counts, not just catalogue entries.
- My Desktop route and sidebar link exist; `myDesktop` defaults off. `Desktop.tsx` integrates the window reducer, geometry, resize observation, pointer capture and cleanup. Its shared registry now declares stable IDs, source/route mapping, bilingual names, category, authentication, execution, MCP scope and declarative flag requirements. B01.01–.11 pass their scoped automated acceptance; real account isolation and physical-device acceptance remain open separately.
- BACC onboarding, role-protected control plane, database schema and Python node agent merged. See bacc/README.md and API.md. Agent verifies signed config and reports health; no actual model runtime or public routing yet. Review overlapping BACC pages and README during validation; migration and credentials not applied by this merge.
- Vercel is current host; custom domain not connected. Deployment quota previously exhausted. Admin route /admin uses server-only PLATFORM_ADMIN_TOKEN, no username. Never commit secrets.
- Read docs/MASTER-DEVELOPMENT-PLAN.md and docs/MY-DESKTOP-ARCHITECTURE.md for existing requirements.

## Consolidated roadmap
1. Desktop: reuse Retro Mac OS, integrate reducer and geometry, shared registry, dedicated icons, bilingual menu, dock/pins/recent apps, responsive windows and feature flags. Fix duplicate shop/docs launchers and nested chat navigation. Validate.
2. Tools: audit 200 functional Instant Tools and 540 AI catalogue, reuse My Tools Hub/OpenWidgets, Tamil literature, calendar, Jathagam, games and docs. No placeholders counted as tools.
3. Workspace and commerce: Google authentication for Desktop, encrypted IndexedDB AES-GCM, optional encrypted Drive backup, Our Shop, One2 public storefronts and orders, paid slug registration only, explicit public projection, Kanmani business modules. Private data stays private.
4. AI and BACC: reuse Topstar AI/model aggregators; integrate BACC with central configuration, federated college governance, free access, runtime health and safe routing.
5. MCP/open APIs/payments: public tools only without private data; scoped consent for private desktop access, UPI/PayU and donations, En Tamizhagam.
6. Release: security, migration, accessibility, performance, SEO, end-to-end validation, domain connection only when approved.

## Workflow and acceptance
- User owns uploaded source archives; directly reuse compatible source and tests, inspect exact files first. Retro Mac OS for desktop, One2 for storefront, Kanmani for business, My Tools Hub and OpenWidgets for tools, Topstar and aggregators for AI, UPI Direct for payments, Intent OS for multilingual, Phone Login Alerts for authentication support.
- Use current main as baseline, one local staging workspace and cumulative versioned packages. Keep change manifest, tests, blockers and handover. Avoid repeated GitHub calls, commits and Vercel deployments. One consolidated PR per major batch; local tests first. Do not force push or delete unverified branches.
- Vercel preview suppression is not verified. Avoid deployment retries during rate limit. Target production releases after batches 1–2, 3–5, and 6.
- Before next push run pnpm install, pnpm validate:catalog, pnpm test:features, pnpm exec tsc --noEmit, pnpm build, relevant regression scripts and BACC Python tests. Record actual results; do not claim unrun tests. Wire desktop tests into CI. Audit migrations and server-side authorization.
- On Next/Continue implement actual next pending work. Output only Done plus artifact link when applicable; disclose blockers, failed tests and unverified work briefly.

## Immediate next action
Continue the active W01/W02 browser-first sequence without rebuilding completed Desktop window-state/geometry integration: obtain two-account, multi-tab, restore/recovery and lifecycle browser evidence; progress genuine offline inference only with a real supported model/runtime and Tamil/English output evidence. In parallel, advance W03/W04/W05/W06/W07 dependencies without enabling unverified features.

## Detailed development backlog

Unchecked means pending implementation, integration or verification; it does not imply no code exists. Prioritize in order within each batch, subject to dependencies. Mark complete only with evidence (commit, test result or verified runtime). This backlog supersedes the old per-turn commit policy in the master plan. Preserve its feature requirements.

### B01 Desktop and core UI

- [x] B01.01 Inventory Retro shell, context, registry and dependencies; map existing routes
- [x] B01.02 Wire window reducer and geometry into Desktop.tsx; resize observer and pointer cleanup
- [x] B01.03 Fix duplicate shop/docs launchers, tools window removal and nested chat iframe
- [x] B01.04 Shared registry: stable IDs, icons, categories, visibility, auth, execution, MCP scope
- [x] B01.05 Searchable bilingual launcher, pinned/favourite/recent apps, compact dock
- [x] B01.06 Persistent EN/TN preference shared across windows; preserve state on language switch
- [x] B01.07 Responsive desktop/mobile, keyboard focus, accessibility and window lifecycle tests
- [x] B01.08 Main chat UI refinement, single composer Tools button, mobile sidebar, Tamil/English/Tanglish
- [x] B01.09 Audit central admin flags, dependencies, server enforcement and default-off preview
- [x] B01.10 Run desktop regression tests in CI; full build and browser tests

- [x] B01.11 Register AI Model Manager and POS as dedicated gated desktop applications; coordinate B04.13 and B03.12

### B02 Tools and content

- [x] B02.01 Inventory all 540 AI templates and current Instant Tools/public execution contracts in docs/TOOL-INVENTORY.json; track implementation, tests, MCP readiness and deployment separately (latest: 251 Instant Tools, 167 contracts)
- [x] B02.02 Reuse My Tools Hub and OpenWidgets; remove duplicates/placeholders; dedicated accessible icons. The 251-entry audit now enforces unique IDs/titles, complete implementation mapping, zero prompt fallbacks, and reviewed same-unit numeric formula families. The sole duplicate pace workflow was replaced by a distinct race finish-time estimate.
- [x] B02.03 Fill 200-tool target: math 20, finance 20, land/construction 20, everyday 20, weather 15, agriculture 15, education 20, documents 15, media 15, Tamil 10, travel 10, health 10, business 10
- [x] B02.04 Audit numeric, CSV, Excel, QR/barcode, PDF, image, games, weather, currency and air-quality functionality and privacy. Existing numeric, CSV/XLSX and QR/barcode suites plus `test:local-tools-browser` exercise all ten domains; local PDF/image/game workflows assert zero network access and declared provider calls are isolated behind stubs.
- [ ] B02.05 Tamil Calendar: validate sidereal convention, solar boundaries, tithi/nakshatra/yoga/karana, sunrise, traditional times, festivals, holidays and eclipse data; one shared UI/MCP tool
- [ ] B02.06 Tamil Jathagam: 16 divisional charts, Bhava, planetary details, Dasha/Bhukti, Ashtakavarga, Shadbala, Yogas/Doshas; verify astronomy and birthplace/timezone
- [ ] B02.07 Marriage compatibility: ten Poruthams, optional Ashtakoota, Nadi, Sevvai Dosham, Dasha Sandhi; printable privacy-preserving output
- [ ] B02.08 Tamil Library: verified 1330 Thirukkural verses/133 chapters; Aathichudi, Kondrai Vendhan, Naladiyar, Tolkappiyam, Silappathikaram, Manimekalai, Purananuru, Akananuru, Kamba Ramayanam; verify editions/licenses
- [ ] B02.09 Library reader, bilingual search, audio, bookmarks, progress, share cards, daily Kural, quizzes, memorisation, citation-aware MCP
- [ ] B02.10 Tamil Docs import/export, fonts, keyboard, autosave, print, voice; validate artifact workspace and voice/audio capabilities
- [x] B02.11 Public deterministic contracts now expose Tamil/English tool and schema descriptions plus shared privacy metadata. All 167 API/MCP contracts are stateless, non-persistent, do not access the private vault or send data to third parties; all 251 Instant Tools and 540 AI prompt templates have explicit execution/privacy policy references in the inventory. Sensitive/public input notices are bilingual. Personal health tools remain excluded from public API/MCP.

### B03 Private workspace and commerce

- [ ] B03.01 Google identity for Desktop, account isolation, session lifecycle and login alerts
- [x] B03.02 Repository acceptance for encrypted IndexedDB AES-GCM records, passphrase and authenticated backup recovery, idle locking, transactional migrations and account isolation. Vault/storage/account-document suites plus Chrome Desktop lifecycle/restore regressions passed. Physical cross-device recovery and real storage-pressure acceptance remain under B06.03.
- [ ] B03.03 Optional encrypted versioned Google Drive appDataFolder backup, consent, conflict detection, export/restore and recovery tests; no concurrent sync initially
- [ ] B03.04 Migrate authenticated library, projects, history, bookmarks, profiles, documents, artifacts, notes and files into Desktop; preserve data and redirects
- [x] B03.05 Reuse Our Shop encrypted storage; validate ledger, inventory, billing, GST, reports, customer/supplier and backup flows
- [ ] B03.06 Audit and import One2 storefront UI, APIs, schema, catalogue, discovery, enquiries, orders and tracking
- [ ] B03.07 Integrate Kanmani business modules: inventory, procurement, warehouse, sales, accounts, HR, approvals and automation after audit
- [ ] B03.08 Public /s/[slug]: reserved names, atomic reservation, ownership, server-side paid entitlement, renewal/expiry, verified payment webhook
- [x] B03.09 Explicit public projection only; private vault never published; expiry must not disable private apps. Public responses use a runtime field allowlist; browser regressions inject sensitive private fields, assert they are absent, verify malformed rows are rejected, confirm the public route never reads the private vault, and check that disabling public storefront access leaves private Our Shop enabled. `test:storefront`, `test:features` and TypeScript passed. Payment entitlement expiry remains B03.08 and is not implemented here.
- [ ] B03.10 Obtain approval for slug pricing, renewal and payment activation; all other tools remain free
- [x] B03.11 Private MCP consent, scope and unlocked-data access tests

- [x] B03.12 POS integrates account-scoped encrypted Shop inventory, checkout/billing, cashier close, ledger, receipts and reports. POS unit, encrypted account-storage, and real Chrome IndexedDB offline/cross-tab regressions cover atomic checkout, failed-operation immutability, privacy, stale review, concurrent close deduplication, and account isolation. Physical cashier-device/accessibility acceptance remains B06.03.

### B04 AI and BACC

- [x] B04.01 Audit Topstar AI/model aggregator candidates and centralize server providers, bounded timeouts, routing, consent-aware failover, quotas, and privacy-safe monitoring. See `docs/AI-PROVIDER-REVIEW.md`; live provider quality and retention remain B04.02.
- [ ] B04.02 Verify Google AI Studio/Groq/OpenRouter inference; additional providers and Hugging Face Spaces integrations after policy review
- [ ] B04.03 Explore discovery: inspect reference topstar.ai/explore before adaptation
- [x] B04.04 Review merged BACC overlap, schema, role checks, enrollment, credential hashing, signed configuration, agent tests. Repository review documented 2026-12-19 below. This closes review only: two schema tracks remain, and production migration, keys, accounts and node runtime remain unverified under B04.05–08.
- [ ] B04.05 Apply BACC migration only after review; configure signing keys and bootstrap authorized admin securely
- [ ] B04.06 Connect BACC to central admin configuration and model registry; college onboarding and federated governance
- [ ] B04.07 Implement audited runtime adapter, model serving health, SSRF protection, credential rotation/mTLS, fair-use quotas, alerting and retention
- [ ] B04.08 College pilot, institutional agreements, model licenses, privacy/acceptable-use review; verify live nodes before routing

- [x] B04.09 Unified engine contracts and migration of existing gateway/orchestration; shared registry and policy
- [x] B04.10 Client/server data washing, consent, context isolation, tool authorization and privacy tests
- [x] B04.11 AUTO / Offline / Shared / Cloud routing and strict isolation tests
- [x] B04.12 Offline runtime adapters, capability detection, model catalogue and verified downloads
- [x] B04.13 My Desktop Model Manager, mobile layout, local storage lifecycle and offline inference tests
- [x] B04.14 Migrate chat and Model Manager server inference to the shared engine gateway; regression verifies no direct competing provider gateways

### B05 APIs, MCP, payments and En Tamizhagam

- [x] B05.01 Repository acceptance for the central Open API provider layer: allowlists, caching, timeout, quotas, attribution, timestamps, privacy and provider terms; weather, air-quality and currency use the gateway. Open-Meteo public endpoints now fail closed unless the server-only non-commercial eligibility confirmation is set. `test:open-api`, local-tools Chrome browser regression and TypeScript passed. Live Redis/upstream and actual eligibility/provider availability remain B06.03 runtime acceptance; no provider was enabled.
- [x] B05.02 Evaluate Open-Meteo, Frankfurter, OpenStreetMap and government open data. See `docs/OPEN-API-PROVIDER-REVIEW.md`; only the weather and currency operations are integrated. OSM Nominatim and specific government datasets require separate suitability review before integration.
- [x] B05.03 MCP Streamable HTTP /mcp: discovery, pagination, invocation, schemas, structured output, server flags, quotas and protocol tests
- [x] B05.04 Portable execution cores or secure adapters for browser tools; explicit file consent, bounded transfers, expiry and isolation; no private data in public MCP
- [ ] B05.05 UPI Direct and PayU integration; server-side verification, idempotency, FX/INR disclosure and international card/compliance checks
- [ ] B05.06 Voluntary donations INR/USD UI; merchant details and activation approval pending
- [ ] B05.07 En Tamizhagam /en-tamizhagam: 38 districts, news/notices/power/education/schemes/services/safety; verify separate entamilnadu_daily feed
- [ ] B05.08 Secure scheduled research/publishing, primary-source verification, deduplication, expiry, review and stale-feed handling; no schedule without approval

### B06 Release and operations

- [x] B06.01 Verify current main CI, dependency lock strategy, full TypeScript build and regression tests
- [x] B06.02 Repository source audit of Supabase migrations/RLS, authorization, secrets, privacy, abuse protection and payment security. `docs/SUPABASE-SECURITY-SOURCE-AUDIT.md` records reviewed boundaries and local regressions. Live database migration/grant state and production payment/provider acceptance remain release checks; no production setup was changed.
- [ ] B06.03 Browser/mobile E2E, accessibility, SEO, performance benchmarks and production inference
- [x] B06.04 Validate admin token configuration and all feature gates; keep unverified features disabled. The shared validator rejects missing/short secrets and wrong or malformed Bearer tokens; feature tests cover every dependency edge and confirm privileged integrations default off. `.env.example` documents the server-only 32-character minimum. Live production secret configuration was not inspected; no secret or flag was changed.
- [ ] B06.05 Configure Vercel preview suppression and release controls; verify actual quota reset, deploy only at agreed milestones
- [ ] B06.06 Verify Vercel production URL and runtime; custom domain/DNS only after approval
- [ ] B06.07 Final acceptance report with actual implemented/tested/MCP-ready/deployed counts, known issues and rollback instructions

## Already merged foundations (not release acceptance)
- [x] Earlier Instant Tools batch and desktop sidebar PRs merged.
- [x] Desktop pure geometry/lifecycle modules and regression test files merged.
- [x] BACC onboarding/control-plane branch merged.
- [ ] Reverify all above against current main and original sources; no fresh CI or live deployment confirmation.


## Approved extension — Unified AI Engine, Model Manager and POS

Status: planned; no implementation or runtime acceptance implied.

One logical AI engine with portable client and server execution cores under lib/ai-engine. All AI-enabled applications, chat, desktop/mobile, Open API and MCP use its shared contracts. Consolidate existing lib/orchestrator.ts, Topstar AI lib/routing/engine.ts and model aggregator lib/platform/ai/provider-interface.ts after compatibility audit; do not maintain competing gateways.

Exact user-facing modes: AUTO, Offline, Shared, Cloud. AUTO prefers Offline → Shared → Cloud when suitable and permitted by explicit privacy policy. Offline never transmits inference inputs or depends on a server; Shared uses approved BACC/shared resources only; Cloud uses approved cloud providers only. No silent cross-mode fallback. Show actual execution mode and model. Apply policy before routing and again before tool execution.

Engine modules: gateway, data washing, context, orchestration, policy, registry, routing, runtime adapters, tools, security and telemetry. Data washing includes input validation, normalization, minimization, sensitive-data detection/redaction and explicit consent before external transmission; preserve meaning, do not claim perfect anonymization, fail closed where required. Keep private context local by default, isolate users, avoid raw prompt logging, protect credentials server-side, validate untrusted model/tool outputs. Shared registry records capabilities, modality, language, license, runtime, resource requirements and health. Super Admin controls approved catalogue, provider configuration and policies; users control local downloads and default model.

My Desktop hosts a bilingual AI Model Manager, also usable in mobile layout. Detect available capabilities where APIs permit; otherwise ask or show unknown. Recommend compatible quantized open-weight models based on RAM, storage, GPU, runtime and context requirements; verify licenses. Download with consent, progress, resume where supported, manifest/hash verification, storage management, deletion and runtime status. Browser WebGPU/WebLLM and native llama.cpp/Ollama/MLC are candidates, not confirmed integrations. Browser storage can be evicted; native integration may require a companion app. No model binaries in GitHub or Supabase. Offline acceptance requires inference after disconnect, no external request, and clear errors when unavailable. All modes and Model Manager free, subject to resource availability/fair use.

POS is a dedicated My Desktop business application integrated with Our Shop. Reuse openwidgets-main (2).zip POS implementation (candidate lib/erp/pos/pos-service.ts; verify exact source and dependencies before import), One2 storefront and Kanmani billing/GST logic where compatible. Use shared inventory, cashier sessions, sales, receipts, payment records, ledger and reports; no duplicate stock or ledger systems. Enforce encrypted private storage, account isolation, atomic/idempotent stock and ledger updates, refunds/voids and audit trail. Test offline operation, reconciliation and authorization; do not publish private POS data or expose via public MCP.

Sequencing: finish desktop foundations, establish unified engine contracts and privacy/routing tests before integrating additional AI-enabled applications; then Model Manager/runtime adapters, Shared/BACC and Cloud integration. POS follows private workspace and inventory foundations. Preserve all prior backlog items and free access except paid public slug registration.

Development workflow supersedes older per-turn commit/PR and deployment instructions: GitHub main only, consolidated major batches, no deployment work. Test where possible, record unavailable full build/CI honestly; do not mark unverified acceptance complete. Never force push. 

## Browser-first decision and Mouli reuse

Next.js/TypeScript is the sole browser runtime. Preserve Flutter sources for later native mobile development under flutter/; no Flutter build, embedding or companion dependency in this phase. Inspect Kanmani, One2 and Intent OS archives before porting relevant Dart logic. AI Model Manager is a subsystem of lib/ai-engine, with a dedicated My Desktop UI, not a competing engine.

Source inspected: mouli_p2p_os_real.zip, mouli_p2p_os/lib/agent/mouli_local_agent.dart (model installation state, progress, local GGUF and LAN inference) and lib/p2p/p2p_mesh_engine.dart (PeerPacket, Ed25519 identity, UDP discovery, WebRTC). Native filesystem, llamadart and UDP cannot be copied directly into browser code. Use browser runtime adapters, verified model manifests and authenticated signaling; never trust truncated peer IDs or unverified packets.

- [x] B07.01 Repository acceptance for shared authenticated peer identity, signed signaling and replay protection. Account-bound private keys remain encrypted in the vault; server identities/signals are authenticated and recipient-bound; SQL uniqueness, expiry/tombstones and bounded concurrent inbox admission protect replay/capacity. `scripts/test-my-connect.ts` passed. Manual Supabase migration and live two-account production acceptance remain under B06.03; no feature flag was enabled.
- [ ] B07.02 Browser WebRTC messaging and explicitly accepted voice/video calls; TURN fallback.
- [ ] B07.03 Encrypted local history, file transfer, screen sharing, consent and isolation.
- [ ] B07.04 Tamil-first desktop integration, feature flags and security/browser tests.
- [ ] B07.05 Preserve audited native sources and web/mobile parity matrix for later mobile phase.

Initial Model Manager lifecycle contract added under lib/ai-engine/model-manager.ts; runtime adapters, verified downloads, UI and tests remain pending. No full build verification.


## Current execution order (supersedes earlier sequencing)

See [BROWSER-FIRST-BATCH-PLAN.md](BROWSER-FIRST-BATCH-PLAN.md) for the authoritative W01–W07 and deferred D01 execution groups. Start W01 desktop/identity/security foundations next. W02 AI Model Manager has only initial lifecycle and capability/integrity primitives committed; all runtime acceptance remains pending. Preserve original backlog IDs and requirements.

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
- Inspected latest GitHub Actions run 49229320825: desktop geometry/window/pin tests, vault, account-document, account-shop, catalogue, artifact, CSV and BACC Python tests all passed. TypeScript failed at app/my-desktop/Desktop.tsx line 52 (TS18047 twice): `privatePreview` is a boolean and does not narrow nullable `identity.account` inside the nested VaultSettings props.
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
- Inspected GitHub Actions run 49231058728: account-documents, account-shop, desktop, vault and BACC tests passed. TypeScript failed at app/TamilDocs.tsx(19,128) because optional `sessionActive` was passed to the now-required callback parameter. Wrapped the existing callback in a mandatory fail-closed predicate (`()=>sessionActive?.()===true`) while preserving the top-level missing-callback rejection. No flags enabled or deployment.
- Remaining verification: new CI typecheck/build and browser idle-lock/account-switch acceptance.

## 2026-12-14 — W01 verified identity refresh and vault-restore data-loss guard
- Latest baseline 2843496 GitHub Actions run 49231652684 passed (including typecheck/Next build and BACC Python); subsequent CI for this batch pending.
- Reused Supabase Desktop server-session verification and added revalidation for token refresh, sign-in, user updates, return-to-visible and window focus; each recheck fails closed by temporarily unmounting the account shell. Abort/revision ordering remains in place; sign-out clears identity immediately. Real-browser event/identity acceptance is still pending.
- Fixed encrypted-vault restore data-loss risk: `hasAccountDocumentRecords` checks the separate account-scoped IndexedDB store without revealing plaintext; `VaultSession.prepareRestore` now refuses to replace an existing vault when independently encrypted account documents exist, and checks again at commit to avoid stale confirmation. UI displays Tamil/English warnings, blocks restore and states explicitly that the existing vault backup excludes account documents. Existing restore on an empty account remains supported. Reused existing vault, backup and account-document infrastructure; added regression coverage for preexisting docs, post-inspection docs and untouched vault payload. No legacy migration, feature enablement, Google Drive integration or Vercel deployment.
- Pending: browser lifecycle/identity tests; document export/import recovery design and safe encrypted joint backup; broader tool isolation audit. No original backlog item B03.02/03 fully accepted from this partial milestone.

## 2026-12-14 — W01 encrypted Tamil Docs account backup and atomic recovery
- Baseline GitHub Actions CI 49232419754 succeeded (desktop, vault, account docs/shop, TypeScript, Next build, BACC). Reused the current non-extractable VaultSession key, per-account IndexedDB AES-GCM records, document schema and central private-preview gate.
- Implemented downloadable **separate, whole-archive AES-GCM** Tamil Docs backup: account-bound authenticated context hides document text, titles and record IDs; 20 MiB and 1,000-document limits; rejects stale/locked access, tampering, another account, wrong key or invalid schema.
- Added authenticated encrypted document backup inspection, explicit user confirmation and **create-only atomic IndexedDB import** (all records commit together, any existing document ID rejects without overwriting). VaultSettings now supports bilingual download, file selection, inspection/confirmation and an instruction to reopen the Documents window. Vault snapshot backup is unchanged and does not claim to include documents; users must retain both files. This is local encrypted export/import, not Google Drive sync or key migration.
- Expanded account-documents regression tests with archive confidentiality, owner/key mismatch, tampering, stale session, conflicting-import rollback, fresh-device recovery using same account/key and one-shot VaultSession approval. No feature enabled or Vercel deployment.
- Remaining W01 acceptance: real browser identity/lock/navigation test, tool storage audit and accessibility; W03 Drive appDataFolder opt-in sync requires a consent/credential design. New commit CI remains to be verified. W01/B03.02/B03.03 stay partially complete.

### W01 backup CI correction, same development sequence
- GitHub Actions 49233008363 passed desktop and desktop-vault tests but the new archive test failed because IndexedDB transaction `onerror` emitted the generic `Document import failed` instead of the intended conflict message. Standardized the conflict-safe failure text and made the test compare immutable document content rather than the intentionally refreshed `updated` timestamp. Added successful VaultSession fresh-device import and one-shot confirmation tests. Build/typecheck of the preceding commit did not execute because CI stopped at the account-document test; new CI is required. No feature gates or deployment changed.

## 2026-12-14 — W01 desktop transient-tool sandbox and unsaved-doc lifecycle
- Latest baseline `f382ca1` GitHub Actions 49233141827 **passed** (desktop, vault, documents, shop, typecheck, Next build and BACC). Reused the existing pure `numericApps` and `UNIT_GROUPS` implementations, existing `DesktopTool`, TamilDocs and Retro-derived window reducer rather than introducing a parallel execution engine.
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
- GitHub Actions 49234540718 passed desktop/vault and BACC checks but stopped at new AI Engine script because the project runs tsx in CommonJS mode (top-level await unsupported). Wrapped the regression suite in async main(). Added Super Admin model catalogue load/save/revoke controls directly to existing token-protected admin page, reusing the new server-side authenticated API; approvals remain empty by default. Subsequent CI must verify TypeScript, production build and all regression checks. SQL schema is not applied automatically.

### W02 TypeScript fixture compatibility
- Latest GitHub Actions run 49234673627 passed AI Engine, vault, desktop, account-docs, account-shop and BACC regressions; TypeScript rejected the test's `Uint8Array<ArrayBufferLike>` as a `BlobPart` at scripts/test-ai-engine.ts:34. Test now creates a concrete ArrayBuffer-backed Uint8Array before wrapping in Blob; runtime code unchanged. Next CI must verify typecheck/build.

### W02 verified TypeScript Blob fixture fix
- CI run 49234815149: all targeted regression scripts and BACC passed, but strict TypeScript still rejected the Uint8Array Blob constructor overload in the AI Engine test fixture. Changed only the fixture to provide its known TextEncoder-owned ArrayBuffer; separately verified the type with the installed TypeScript compiler. Full CI for the next commit is required. No runtime policy or model feature flags changed.

### W02 strict TypeScript cache mock fix
- CI 49234943074 passed all regression scripts and BACC but TypeScript reported the **other** BlobPart at test-ai-engine.ts:34 (in-memory CacheStorage mock), not the download fixture already corrected. Updated the mock to use its ArrayBuffer backing, retaining exact byte content and all mock assertions. Verified the ArrayBuffer cast type against the installed strict TypeScript compiler; full CI still required. No feature or production runtime changes.

## 2026-12-14 — W02 offline inference gateway, browser-native adapter and model-weight integrity API
- Baseline GitHub Actions 49235094784 **passed** including all existing regressions, strict TypeScript and Next.js production build. Reused the W02 four-mode `executeInference` gateway, Model Manager, central Super Admin flags, WebCrypto cache runtime and the browser-first life-cycle model adapted from Mouli. Reviewed Topstar `lib/routing/engine.ts` and AI Aggregators `lib/platform/ai/model-router.ts`: deliberately did not port unsafe global-provider fallback for private prompts.
- Added `browserNativeInference` as a **separate Super Admin flag OFF by default**, dependent on login, Desktop and Model Manager. A new, explicit browser built-in Prompt API adapter detects availability, requires consent before browser-managed model download, creates a local session, bounds input/output, supports abort, and destroys sessions on unmount, tab hiding and account change. Integrated a bilingual ephemeral prompt UI with cancel/unload into the existing Model Manager, routed through the single AUTO/Offline/Shared/Cloud gateway. No prompt/history is saved or sent through application servers. Shared and Cloud remain unavailable.
- Corrected misleading readiness reporting: verified external catalogue files remain **downloaded weights, not runnable inference**; only a prepared browser-native local session marks Offline ready. Added a reverified `readVerified` API for future model-specific adapters, rejecting unapproved/corrupt bytes. Browser Prompt API support is device/browser-dependent; no browser support is presumed. Explicitly distinguish browser-managed on-device downloads from Super Admin-approved external weights.
- Added independent adapter/consent/cancellation/privacy regression script, feature-flag dependency assertions, CacheStorage SHA-256 read/revocation tests, and CI wiring. Reused all existing features and flags; no Vercel deployment, provider credentials, W06 Shared enablement, or SQL migration applied.
- Remaining W02: verified ONNX/WebGPU inference from approved, cached external models with a supported browser runtime and tested actual weights; browser Prompt API live acceptance and Tamil capability; Super Admin SQL model-catalogue migration and provider readiness. W01 browser account isolation acceptance remains outstanding. B04.01, B04.02, B04.09–14 remain partial pending end-to-end acceptance.

## 2026-12-14 — W02 approved external WASM inference worker
- Baseline GitHub Actions run 49236328675 passed AI Engine, browser-native tests, account isolation regressions, TypeScript, production build and BACC. Reused the current account-scoped verified CacheStorage reader, route policy, central Super Admin catalogue and Desktop Model Manager rather than introducing external cloud fallbacks. Also inspected Topstar AI routing engine and AI Aggregators router; their provider selection is not appropriate for unconsented browser-private prompts.
- Added a new opt-in experimental execution format (wasm-abi-v1, max 8 MiB) and separate Super Admin flag externalWasmInference OFF by default. The actual executable must be approved and stored in the existing SHA-256 verified account cache. A dedicated Web Worker enforces a no-import WebAssembly text ABI, bounded memory/input/output and wall-clock cancellation/termination; it does not expose network APIs to the module.
- Added Tamil/English UI for selecting, preparing, running, cancelling and unloading the separate local worker. Authorization is rechecked with the authenticated central model endpoint before preparation and each private prompt; account changes, hiding the tab and teardown end the worker. AUTO/Offline uses the existing gateway and never falls back to a cloud provider for private prompts.
- Added immutable model revision validation in the Super Admin API and a SQL update trigger. Existing models default to format=artifact and are NOT claimed runnable. The new migration remains manual and is not applied. A deterministic compiled wasm32 C test fixture validates the actual ABI, plus rejection, worker timeout, abort and strict route policy; CI runs test:ai-wasm.
- Limitations: this is an experimental, narrow text ABI, not an ONNX/GGUF general LLM or real language model. Real-browser worker bundling/performance and model-quality acceptance are not yet verified. W01 browser-account/privacy acceptance remains pending. W02 B04.01–02/B04.09–14 are advanced, not complete. No Vercel deployment or feature activation.

## 2026-12-14 — W04 shared public tool contracts, REST and MCP
- Baseline main 04d9fb0 CI 49238705387 passed all existing regressions, strict TypeScript, Next.js build and BACC. Selected the independent W04 public-tools work because W01 real-browser security and W02 actual language-model/runtime integration still need external acceptance.
- Reused the existing numericApps, executeNumericTool, UNIT_GROUPS, convertUnit, Tamil Unicode UTILITIES, Super Admin feature policy and Upstash rate limiter. Added one execution registry shared by server REST and MCP, with explicit input/output schemas and Tamil-first discovery, no new calculator implementations.
- New public endpoints: default-OFF, centrally controlled /api/public-tools GET/POST and /api/mcp JSON-response-only stateless Streamable HTTP 2025-11-25 subset. Public APIs additionally fail closed if durable Upstash Redis configuration is absent. Implemented input/output bounds, no extra arguments, finite values, no private tools, cross-Origin blocking, no-store, JSON-RPC validation and daily quotas. Browser console /instant-tools-api is gated server-side and bilingual.
- Added W04 regression tests, GitHub CI step and docs/PUBLIC-TOOLS-API-MCP.md. Inputs to public endpoints are received by our server; not a browser-only privacy guarantee. No feature toggles were enabled, no deployment, no private MCP, no remote execution and no user data storage.
- W04 B02.01–11 and B04.03 advanced partially, not complete: production Redis / trusted IP verification, real external MCP client interoperability, browser accessibility tests, content provenance, Tamil calendar/Jathagam/library and other tools remain. W01 and W02 prior acceptance gaps remain.

## 2026-12-14 — W05 account-isolated POS and atomic stock/credit ledger
- Baseline main a2108958055f1f3a7db74697c29c229a5cb9d780; prior CI 49239935880 **success**, including TypeScript, Next build, public MCP, Desktop/Vault and account storage. Inspected original One2 storefront orders/organization authorization and Kanmani inventory workspace from supplied archives. Reused the committed Our Shop business ledger, purchases, account-scoped IndexedDB AES-GCM storage, password/recovery keys, encrypted backups and optimistic revision writes instead of migrating or duplicating them.
- Added a real, multi-line `createPosCheckout` workflow: trusted product prices, strict quantity/stock limits, customer-linked partial credit, tender recording, unique grouped POS reference, safe integer bounds, atomic journal snapshot and printable/downloadable text receipt. The existing `appendEntry` enforces stock and party invariants; one compare-and-swap encrypted `saveShop` commits all lines together. Cash/UPI/bank are **manual ledger observations**, not payment gateway verification; receipt is not a tax invoice.
- Added Tamil-first POS cart, customer/tender controls, explicit manual payment acknowledgment, inventory/purchase/customer/ledger panel, encrypted recovery and backup via existing Our Shop. Desktop POS requires server-verified account identity and separate Super Admin `pos` flag (OFF by default, dependent on login+My Desktop+Instant Apps+Our Shop). Minimizing/closing an unsaved cart prompts first; minimized POS and hidden tabs release decrypted account Shop state. Account switches unmount everything. Guarded stale async saves after locking.
- Added `scripts/test-pos.ts` exercising multi-line stock decrement, grouped receipts, correct dues, typed payments, duplicate and insufficient-stock rejection, credit policy, cross-account isolation, encrypted backup, atomic revision and concurrent stale save rejection; new central feature-flag tests and CI step `pnpm test:pos`. No Vercel deployment, flag activation, payments, UPI verification or SQL migration.
- **Backlog:** W05 B03.05–10, B03.12 and B05.05–06 **advanced partially**; do not mark completed. Stock/purchase and encrypted POS are locally functional but unverified in a real browser. Remaining: real payment verification, inventory-to-One2 public storefront reconciliation and tenant/org mapping, refunds/returns, GST POS invoice compliance, role permissions, cross-device synchronization, device-loss recovery and browser accessibility acceptance. W01 browser security and W02 real LLM acceptance still pending.

### 2026-12-14 — W05 returns/refunds and POS acceptance regression batch
- Baseline commit 9529925a3c21fe20a805e4a9ff6750974c3b5bb8: GitHub Actions 49241462399 passed POS, Shop, vault, AI and other regression tests but **failed strict TypeScript** in scripts/test-pos.ts:74 because a literal method was narrowed to `"upi"` while a later test supplied `"cash"`. Corrected the fixture using the existing `PosCheckout` interface; prior build did not run.
- Reused committed `appendEntry` / `summarize` accounting, encrypted account-Shop optimistic revision persistence, POS cashbook and bilingual reporting. Extended the journal with **append-only `return` entries** linked to original sale ID and per-product quantity. Only fully paid, non-GST-invoiced sale lines can be returned; validates original product/party/unit price/date, cumulative returned quantity, nonduplicate references, safe integer totals, and requires an explicitly acknowledged full **manual refund**. No provider settlement is verified or fabricated.
- POS now exposes bilingual selection of an eligible sale, quantity, cash/UPI/bank manual refund method, separate explicit acknowledgment and optional unencrypted text receipt (with warning). A single encrypted compare-and-swap Shop write commits refund, stock restoration, negative cash movement and net-sales adjustment; stale tab writes do not partially post.
- Shop replay schema and business reports now understand the new journal kind, with net sales and refund totals; generic ledger entry creation cannot mint unverified returns. Refund UI marks pending selection to warn on close. Added regression tests for paid vs credit eligibility, duplicate/over-refund blocking, amount/stock/customer balances, manual verification label, encrypted backups, cross-account isolation and concurrent revision rejection.
- W05 remains **partial**: real browser POS and return acceptance, roles, actual UPI/bank payment and refund verification, GST credit notes, organizational permissions, storefront reconciliation and live testing are not completed. W01 browser acceptance and W02 model quality remain open. No feature enabled and no Vercel deployment. Latest commit CI to be verified.

### W05 POS refund CI check and corrected cashbook expectation
- GitHub Actions 49242223831: all existing suites passed up to the new `test:pos`; regression failed at test-pos.ts:97 because its expected cashbook balance ignored two prior **cash purchases totalling 66,000 paise**. Corrected the expectation to -66,000 paise; the refund correctly reverses only the original 5,000-paise cash sale, preserving purchase outflows. Tightened return journal validation to reject supplier-party returns. The code still requires full payment, same product/party, source reference, valid quantity and manual refund acknowledgement. Strict TypeScript and Next build did not run on that failing CI attempt, so new CI must verify. No deployment or feature activation.

### 2026-12-14 — W05 POS JSON roundtrip regression check
- CI 49242533724 passed earlier suites but POS regression failed comparing a decrypted JSON-serialized business to an in-memory business that retained optional properties explicitly set to `undefined`. JSON encryption omits those properties; no refund, stock or ledger mismatch occurred. Test now compares against the JSON-normalized original for both decrypted state and encrypted backup inspection; preserves strict actual accounting checks. CI revalidation required.

## 2026-12-14 — W01 encrypted document autosave concurrency and orphan vault protection

- Baseline `main` `f95af783ae451e1adbf855d3059d79d2e6af2bc7`; GitHub Actions run `49242728943` **passed**, including account-scoped document, desktop-vault, POS, strict TypeScript and production build. Reused the existing account-scoped AES-GCM document storage, authenticated revisions, encrypted archive import/export, and VaultSession account-key lifecycle. No new storage schema or server API.
- Fixed Tamil Docs async-save last-write UI loss: an editor-local current draft reference and monotonic edit version distinguish the persisted snapshot from newer typing, keyboard insertions or voice callbacks. Save completion updates the persisted document's optimistic revision, but **does not replace newer draft text/title or clear dirty state**. A pending next autosave writes the newer content against the updated revision. Editing stays available while an async IndexedDB save is running; document switching remains guarded. Unmount invalidates stale completion callbacks. The editor continues to warn before discarding uncommitted edits.
- Strengthened missing-vault-key safety: `VaultSession.prepareInitialization` and one-shot initialization commit now reject an account that already has encrypted Tamil Documents, even if its vault row has been deleted or lost; `prepareRestore` and restore commit apply the same rule **even when no vault row exists**. The bilingual Vault Settings panel detects and explains the orphan-document guard instead of attempting to create a replacement key. No existing vault/document record is erased.
- Extended existing fake-IndexedDB regression suites for typing during an in-flight save (revision propagation and a second CAS write), no-new-edit reconciliation and document-switch preservation, plus orphaned Docs init/restore and document-creation-between-preparation-and-commit protections. Encrypted document archive recovery remains a separate intentionally user-confirmed import; it does **not** bypass key-continuity checks.
- Backlog: W01 B03.01–03 and B01 security/lifecycle acceptance **advanced, not complete**. No real-browser multi-tab, idle expiry, account-switch and storage-denial acceptance executed in this batch. W02 ONNX/LLM and W05 real payment verification remain open. Feature gates unchanged (OFF where previously OFF); no Vercel deployment. Latest commit test results must be verified separately.

## 2026-12-14 — W01 verified Desktop identity, cross-tab revocation, foreground lifecycle

- Baseline `main` `49cf6d8667fe38c5c1ee621a001deacfb719c8b8` had **successful** GitHub Actions CI `49246346112`, including Desktop, vault, encrypted documents, account Shop, POS, TS, Next production build and BACC. Reused existing Supabase server `auth.getUser()` endpoint, Desktop account mount isolation, AES-GCM vault sessions, per-owner IndexedDB storage, Tamil Docs CAS, disabled Super Admin gates, and browser local-only tool policy.
- **Identity:** extracted a fail-closed, tested request lifecycle from `useDesktopAccount`: each login/refresh/foreground/pageshow validation clears the verified account before sending a no-store same-origin request; aborts superseded requests; rejects malformed IDs and oversized identities; ignores stale or unmounted responses. Signout invalidates prior generations. An `enabled`-tagged hook state prevents stale pre-flag-toggle credentials being returned while login is disabled and subsequently reenabled.
- **Cross-tab key revocation:** added account-scoped `BroadcastChannel` lock-only signaling to `bindVaultLock`; when a settings tab locks (signout, hide, pagehide, freeze, expiry, close or user lock), other actively mounted vault sessions for **the same account** immediately release their non-extractable key and expire epoch-bound document access. Broadcast payload has only `{type:"lock"}`: no password, account content, document title or key. No echo loop. Other accounts remain unaffected. `pageshow` from back-forward cache also locks.
- **Desktop UI:** closing/minimizing Settings while an encrypted Docs draft is dirty now warns before discarding it; remote/user vault lock closes the Docs window, clearing in-memory document state rather than leaving a stale private window; Super Admin disabling the vault actively locks the current session. Central feature policy refresh also occurs on foreground/pageshow. Tamil-first UI and all existing disabled feature flags unchanged.
- Added deterministic `scripts/test-desktop-identity.ts` for concurrent server validations, abort/stale response, signout/disabled state, malformed/unauthorized identities and navigation unmount; expanded `scripts/test-desktop-vault.ts` for lock-only cross-tab transport, same-account revocation vs other-account isolation, and hidden/frozen/pagehide/bfcache lifecycle; extended Desktop window-state regression and added CI step `pnpm test:desktop-identity`. New tests and build are **unverified until this commit's CI finishes**.
- W01 **advanced, not fully accepted**: B01.01–07, B01.09–11, B03.01–03, B06.02 and B06.04 require real-browser Supabase auth, two-tab and storage denial/quota, idle-lock, bfcache and physical-device/browser accessibility acceptance. BroadcastChannel is cooperative best-effort; browsers lacking it, malicious same-origin scripts and abruptly killed tabs cannot be treated as trusted revocation. W02 actual LLM and W05 payment-provider verification remain pending. No Vercel deployment or feature activation.

## 2026-12-14 — W02 Consented Cloud route and Unified AI Engine provider integration

- Baseline `main`: `14970b30536d891a054db30a2cc4eb83b316c9b4`, GitHub Actions `49248648026` **success** including prior Desktop/vault/identity, AI Engine/native/WASM, account Shop, POS, TS, Next build, BACC. W01 live browser acceptance is blocked by the lack of configured authenticated browser test accounts; advanced independent W02 runtime without claiming W01 complete.
- **Production-oriented workflow:** Reused `streamAI` existing Groq, Google AI Studio and OpenRouter OpenAI-compatible streaming providers, `tamilSystemPrompt` and `executeInference` existing AUTO/Offline/Shared/Cloud policy; added a server-authenticated, default-OFF `cloudInference` Super Admin feature gate and dependency on Desktop login+Model Manager; implemented strict `POST /api/ai/infer` server endpoint with per-request explicit private-cloud consent, user verification, bounded request, same-origin protection, durable account quota, no-store SSE proxy and fail-closed provider error responses.
- **Bilingual client:** Added dedicated Cloud AI panel to the existing Desktop Model Manager, no new model manager or provider storage. Cloud request requires explicit Cloud mode and one-time checkbox AND confirmation. AUTO/Offline continue to keep private prompts local; Shared stays unapproved; parent never silently routes private text to providers. Session/mode/hidden-tab change aborts and clears private prompt/output; SSE decoder bounds buffered chunks and total output.
- **Quota integration:** Extended existing `checkRateLimit` with optional `durable:true` requiring Upstash Redis; no in-memory fallback during quota errors; other chat/tool callers retain existing behavior. No network/provider requests are made if feature disabled, no trusted user, bad origin/body, missing consent or Redis quota denied. Provider credentials remain only on the server. Request-side no-history promise does not imply third-party providers do not log.
- Added `scripts/test-ai-cloud.ts`, `test:ai-cloud` package script, GitHub CI step, feature-policy regressions and `docs/W02-CLOUD-INFERENCE.md` contract and acceptance guide. This is a functional opt-in Cloud streaming route **not** an implementation of ONNX/GGUF inference or BACC Shared. Real provider/browser acceptance and quota infrastructure remain blocked; latest commit CI needs verification.
- **Backlog:** W02 B04.01–02, B04.09–14 and B01.08 advanced; NOT complete. Prior W01 encrypted workspace/browser acceptance, W04 public MCP and W05 verified payments remain pending. No Vercel deployment and no feature activation.

## 2026-12-14 W01 backup consistency hardening
- Desktop vault backup now rereads the encrypted account revision before export; a stale unlocked tab fails closed rather than downloading an obsolete snapshot.
- Added regression case for a concurrent same-account save that changes the vault revision after a different tab unlocks.
- W01 browser acceptance, live account isolation, deployment and complete build remain pending. No features enabled; no Vercel deployment requested.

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

## 2026-12-14 — W01 recovery UI and safety acceptance progression
- Corrected missing TSX conditional brace in Vault Settings (prior CI TS1005), retained fully disabled preview gates. Both full and standalone encrypted document exports now refuse while the editor reports unsaved changes.
- Completed cross-account recovery denial regression, recovered vault payload verification, one-shot document import enforcement, and stale concurrent vault export rejection. Partial restore interrupted by a vault lock now explains the same-file document import recovery path.
- Backlog B01.07/B01.10/B03.02–03/B06.01 advanced, not closed pending cross-device/browser acceptance and new CI. No Vercel deployment or flags altered.

## 2026-12-14 — W02 approved cache manifest boundary
- Baseline `384bf129` CI succeeded (run `49268738846`, including TypeScript and production build). W01 live two-account/browser acceptance remains outstanding and is not claimed as complete.
- Hardened the existing browser model cache's centrally approved execution boundary: check the complete approved artifact identity (including source URL, format and label), not only id/revision/hash/runtime, before install, inspect, read or remove. Prevent a stale or alternate manifest from being treated as approved cached executable material.
- Download streaming now cancels the response reader on failure; retains approved exact-byte cap, checksum verification, immutable Hugging Face URLs, abort and fail-closed browser storage.
- Extended `scripts/test-ai-engine.ts` regression for forged source/format/label and rejected deletion, using existing synthetic bytes without network access. B04.01, B04.09–14 and W02 model-manager safety advanced, not complete. Actual ONNX/GGUF inference, real provider testing and W06 shared node approval remain blocked.
- No new providers or external keys; Super Admin approval, Tamil interface, local-first AUTO and disabled preview flags remain untouched. No Vercel deployment.

## 2026-12-14 — W02 catalogue revocation lifecycle and CI repair
- Baseline `e2304058`: GitHub CI `49269094279` failed only at TypeScript checks for five excess-property test fixtures (TS2353), although the AI Engine runtime tests ran. Converted forged source/format/label cases into typed variables without loosening production manifest validation.
- Added an abortable, generation-checked, fail-closed approved catalogue lease reused by the existing AI Model Manager. Foreground/pageshow and periodic refresh revalidate the live Super Admin catalogue; hide, failed auth/API/schema or model revocation closes experimental WASM execution. Install/remove actions revalidate approval immediately before browser cache operations and reject stale approvals. No new model service or key storage.
- Existing admin approval API and Supabase immutable-revision trigger now also prevent `label` mutation under a previously approved model revision, consistent with the full artifact identity checked by the browser. SQL requires **manual migration review and execution** before production activation.
- Added deterministic catalogue lease tests for revocation, alternate manifests, network failure, and superseded asynchronous results. B04.01, B04.09–14 and B01.10 advanced, not closed. Existing W01 two-account browser acceptance, physical-device restore, real ONNX/GGUF runtime, BACC Shared, and provider acceptance remain pending. Keep all feature gates OFF; no Vercel deployment.

## 2026-12-14 — W02 atomic browser model lifecycle batch
- Baseline `main` `999b6a71`, CI `49269595118` **success** including targeted W01/W02 tests, strict TypeScript and Next production build.
- Reused `createBrowserModelRuntime`: account-and-artifact scoped asynchronous Cache API mutex serializes install/remove across runtime instances in the same tab, prevents duplicate concurrent downloads and guarantees that a deletion queued after a late write runs last. Explicit cancellation during async Cache.put is followed by deletion before the cancelled operation settles; account-scoped caches remain unchanged.
- Reused `ApprovedCatalogueLease` in the existing Model Manager: catalogue polling does not supersede active downloads; foreground/hide still aborts. Following install/remove, the live approved catalogue is revalidated before the UI claims readiness. Failed/revoked operations show error status instead of retaining a misleading ready state.
- Expanded `scripts/test-ai-engine.ts` with delayed Cache.put, cancellation/removal ordering and concurrent install deduplication across separate instances; test runs under existing `test:ai-engine` CI gate. Models are still verified by SHA-256 and the complete immutable Super Admin manifest; no extra third-party keys, endpoints or service.
- W02 B04.01, B04.09–14 and B01.10 **advanced, not complete**. Cross-tab Cache API coordination is not guaranteed (mutex is tab-local), and live browser/storage-denial tests, real model inference and BACC Shared remain outstanding. Feature flags remain OFF, no Vercel deployment or SQL migration applied.

## 2026-12-14 — W02 WASM execution revocation and interruption
- Baseline `963dcfec`, CI `49270838421` passed including the Next.js production build, strict TypeScript, W01 and W02 security suites.
- Reused the existing browser WASM runner and approved catalogue: full immutable artifact identity (SHA, revision, runtime, source URL, execution format and label) is verified before worker creation, not only source and format.
- The bilingual Desktop WASM panel now checks server approval **again after** potentially slow worker compilation, before showing readiness. A revoked model, hidden tab, explicit cancel, or failed request closes the worker, aborts ongoing work, clears ephemeral prompt/output, and invalidates older async completions with a generation token. Inference remains offline only (AUTO/Offline) with no network prompt transmission.
- Extended `scripts/test-ai-wasm.ts` to reject forged model labels/URLs before creating a worker and to cover abort while worker initialization is pending. Existing CI test gate covers full regression.
- Advanced W02 B04.01, B04.09–14; no milestone marked complete. Browser/device and revoked-model live provider acceptance, actual ONNX/GGUF/LLM inference and BACC Shared remain pending. No feature flags enabled, no SQL migrations or Vercel deployment.

## 2026-12-14 — W02 offline WASM completion authorization
- Previous commit `471d4e67` added live source approval before and after worker initialization, prompt cancellation, generation-revocation handling, plus forged-manifest tests.
- This batch also revalidates Super Admin catalogue **after each execution** before displaying worker output. Permission removed mid-request therefore fails closed; cached bytes alone never grant continuing approval. No user prompt is transmitted by the approval GET.
- Oversized WASM worker output now terminates the worker session before propagating the error; the existing bilingual UI unloads a failed session and clears transient input/output. W02 B04.01 and B04.09–14 advanced; still no general ONNX/GGUF runner or live BACC Shared compute.
- Local dependency test/build unavailable; GitHub CI is the verification gate. Feature flags not changed, Vercel not invoked, and no migration applied.

## 2026-12-14 — W02 WASM worker protocol fail-closed checks
- Baseline `ca27dc02` had W02 same-request pre/post approval checks and worker output caps; no real-model or Shared activation.
- Hardened the existing isolated WASM worker protocol: reject unsolicited/malformed response IDs, non-boolean status and oversized worker messages by terminating the entire session and rejecting in-flight requests. Worker entry validates run prompt types and bounds output before posting back. This closes the trust boundary when a worker malfunctions, instead of leaving it running.
- Added deterministic fake-worker regressions for unsolicited replies and execution timeout. No new execution service, network permissions or provider configuration.
- B04.01 and B04.09–14 advanced, pending live browser/runtime acceptance; W01 production identity/storage denial remains pending. Existing feature gates remain disabled; no Vercel deployment or SQL migration applied.

## 2026-12-14 — W02 browser-native offline session lifecycle
- Baseline `main` `dba5943b` CI `49271801896` passed, including W01/W02 suites, TypeScript and production build.
- Reused the browser-native Prompt API adapter. An on-device session now holds abort controllers for in-flight prompts, closes/destroys on parent cancellation, and refuses responses returned after closing; invalid or oversized browser responses also destroy the session. No network prompt adapter added.
- Existing bilingual NativeOfflinePanel now revokes the session on tab hidden/pagehide/owner switch, cancels stale asynchronous model preparations and completed prompts with a generation epoch, clears transient input/output, and drops results when mode switches or the user cancels. Failure unloads the affected model session; the Super Admin feature gate stays OFF.
- Added deterministic adapter regressions for delayed browser responses after close and parent abort. Still requires physical-browser Prompt API feature availability, real English/Tamil inference, multi-account browser acceptance, and native model download consent UX acceptance. B04.01, B04.09–14 and B01.10 advanced; no W01 or W02 acceptance marked complete.
- No Vercel deployment, flags, or SQL migrations changed.

## 2026-12-14 — W02 native offline and unified execution cancellation
- Baseline `c03b1eb` CI `49272285954` failed TypeScript `TS2349` only at native delayed-test callback declarations; existing runtime tests passed. Corrected the regression fixture's deferred continuation without weakening strict TypeScript.
- Browser-native Prompt API now runs at most one in-flight request per session. Both request cancellation and parent session revocation destroy the model, abort the underlying prompt and promptly reject even if the browser ignores AbortSignal or never settles; delayed private results cannot be published. Invalid/oversized output also closes the model.
- The existing Tamil/English NativeOfflinePanel unloads its native session on any route-mode change or explicit cancellation, as well as tab hide/pagehide, owner transition and errors. Request epoch invalidation prevents stale async UI updates.
- Shared `executeInference` contract now checks abort after adapter completion, protecting both offline and external adapters against stale returned results. Added regression cases for concurrent prompt denial, ignored-signal cancellation, oversized model output and post-adapter cancellation.
- Advanced B01.10 and W02 B04.01/B04.09–14; W01 live browser and W02 real inference/BACC acceptance remain open. Feature flags remain disabled; no Vercel deployment or SQL migration.

## 2026-12-14 — W02 Cloud provider streaming boundary
- Baseline `main` `de3b6df` had the explicit consent, verified Supabase identity, Redis quota and disabled Cloud route; prior batch fixed native cancellation and TypeScript test fixture errors.
- Extended the **existing** `handleCloudInference` flow with an end-to-end upstream cancellation controller tied to incoming request abort and downstream stream cancellation. The response stream validates incremental SSE framing before forwarding, caps total transport size to 256 KiB, rejects malformed/error events and missing [DONE], enforces 8 KiB event and 16K decoded output bounds, and sanitizes errors. After [DONE], upstream is cancelled and no further provider output is processed.
- Preserved the same authenticated server route, model orchestrator, per-request consent, Tamil register selection, no-store response, and durable Redis quota; no browser/provider keys exposed.
- Added regression cases for grouped SSE events, malformed provider output, truncated provider stream, byte limit and consumer disconnect. B04.02/B04.09–14 and W02 Cloud acceptance advanced; actual provider interoperability, mobile/browser disconnect, Redis production configuration and retention compliance still require live acceptance. W01 browser acceptance remains open.
- No migrations, Vercel deployment or feature-gate changes. CI result must be verified for this commit.

## 2026-12-14 — W02 Cloud SSE privacy/cancellation completion
- The prior run d47be7b0 (CI 49275583040) failed in `test:ai-cloud`: an already-aborted request still invoked the provider. Fixed pre-aborted requests and cancellation during quota resolution; upstream abort handlers are registered with a post-registration abort check.
- SSE transport now forwards only **fully validated events**, not unchecked raw chunks; corrupt JSON, oversized events, incomplete streams and provider error events abort upstream without forwarding the offending event. Valid [DONE] terminates the stream and strips subsequent bytes. Existing 256-KiB upstream, 8-KiB event, 16-K character, no-store and consent guards remain.
- Reused existing Cloud route, orchestrator and Redis quota. Expanded deterministic tests for aborted-before-provider, aborted-during-quota, malformed JSON, trailing error after [DONE], and truncated partial SSE payload. W02 B04.02/B04.09–14 advanced; live Redis, actual provider privacy/interoperability and browser acceptance remain open. No feature flags or deployment changed.

## 2026-12-14 — W02 complete Cloud SSE framing and consented provider failover
- Baseline `main` `252f595b` CI `49276012882` failed `test:ai-cloud` with `Cloud stream interrupted` after the relay began validating events. Root cause: the event delimiter regex incorrectly matched literal backslashes instead of newline/CRLF characters. Corrected the delimiter; the existing bounded SSE relay now recognizes UTF-8 byte-fragmented and CRLF provider frames, validates each complete event before sending it to the browser, rejects incomplete/error events, and truncates after [DONE].
- Hardened the existing Groq/Google/OpenRouter server orchestrator: an aborted request is checked before/after each provider fetch and before retry, so a cancelled private prompt cannot be sent to a second provider. Real 429/5xx fallback behavior remains unchanged for active requests.
- Cloud Desktop panel clears sensitive prompt, response, error and consent on routing mode changes and browser pagehide/visibility changes, while aborting active streams; experimental Cloud remains behind Super Admin feature gates, verified account and durable quota.
- Expanded `test:ai-cloud` to check byte-at-a-time Tamil UTF-8, CRLF SSE, pre/mid-fetch abort, no post-abort provider retries and legitimate 429 provider fallback using mocked server fetch. A local standalone Node 22 relay/abort harness passed; full CI still required. W02 B04.02/B04.09–14 advanced, not closed; W01 browser acceptance, real provider testing, compliance and Redis configuration remain pending. No Vercel deployment or flags enabled.

## 2026-12-14 — W02 browser-to-provider stream lifecycle
- Baseline `main` `b0352b55`: CI `49277632997` succeeded, including previous Cloud SSE repairs, strict TypeScript and production build.
- Reused the existing Cloud route, explicit one-request consent, verified Supabase identity, durable Redis quota and approved provider orchestrator. Added a single bounded browser SSE consumer shared with the pure Cloud tests; it handles byte-fragmented Tamil UTF-8, incremental updates, required [DONE], empty/incomplete/error streams, and prompt cancellation with reader cleanup. Cloud UI uses a snapshot of the user-confirmed prompt/register and only displays results for the current account/mode/request generation.
- Server-side Cloud relay now has separate 15-second upstream idle and 45-second total stream limits, with upstream abort, reader cancellation, no-store transport and existing event/byte/output caps. This prevents third-party providers from keeping a consented request open indefinitely; limits are injected at test boundaries, not exposed to browsers.
- Deterministic regressions cover streamed Tamil, partial/malformed response rejection, pre/mid-read abort, hung provider idle timeout and absolute deadline. No new keys, admin flag changes or deployment. W02 B04.02/B04.09–14 advanced; real browser/provider interoperability, rate-limit production setup, provider retention/compliance, W01 two-account browser recovery and W06 Shared acceptance remain outstanding.


## 2026-12-14 — W04 public MCP pagination regression repair
- Baseline `main` `679a557cdcefa228a523a4b7b395c43b19c21d15`; GitHub Actions run `49297711850` failed at `scripts/test-public-tools.ts:60`. The test incorrectly expected the first HTTP MCP page to contain at least the full numeric-app registry, although the protocol implementation intentionally caps each page at 50 and supplies `nextCursor`.
- Replaced the one-page assumption with complete cursor traversal through both the MCP message handler and the HTTP adapter. Tests now assert the 50-item page bound, sequential cursor offsets, full registry coverage, no duplicates and presence of every numeric app ID across all pages.
- This is a regression-test correction; it does not alter the public tool registry, MCP page size or production behavior. W04 remains partial: current transport is a stateless JSON-response subset; session/SSE interoperability and live client acceptance remain outstanding.
- GitHub Actions PR run `49304834243` passed both jobs, including public-tools pagination, desktop/vault/identity, AI, account documents/shop, POS, strict TypeScript and Next.js production build. PR #5 was squash-merged as `39adda1124e1611dafbafa57b2f088d7d896e7d3`. Vercel's separate check reports deployment blocked because Vercel is intentionally paused; no deployment, feature-gate changes, migrations or external provider changes.


## 2026-12-14 — W01 B01.03 Desktop launcher and account-Shop progression
- Baseline `main` `39adda1124e1611dafbafa57b2f088d7d896e7d3`. The Desktop registry exposed native Oru Shop and Tamil Documents while the Instant Tools catalogue also exposed `our-shop` and `tamil-docs`, creating duplicate launchers. Excluded those two app IDs from the Desktop tool launcher while retaining their single native app entries; the Tools category remains a launcher and is not an openable window.
- Replaced the Oru Shop placeholder window with the existing `OurShop` account-scoped mode, passing only the server-verified Desktop account ID and current language. The registry now requires the login feature in addition to Instant Tools and Oru Shop flags. This reuses existing encrypted account-Shop IndexedDB storage, authenticated-record encryption and optimistic revision checks; no anonymous legacy Shop storage is used by the Desktop window.
- The chat window remains intentionally gated as unavailable: the current Desktop has no reusable embedded Chat component, and this change does not introduce a nested iframe. A shared embedded Chat experience and real-browser account/isolation acceptance remain outstanding. B01.03 and W01 are advanced, not closed.
- Regression coverage now checks the duplicate-app filter, single registry entries, login gate, account-ID Shop wiring, Tools window exclusion and absence of a nested iframe. Existing account-Shop storage tests remain part of CI.
- GitHub Actions PR run `49305733086` passed both jobs; main push run `49306004671` also passed, including the Desktop regression, account-Shop storage, strict TypeScript and Next.js build. PR #6 was squash-merged as `d997e7c3c81fa1e8c148ac8c11fa0e6ed9a97e0f`. No Vercel deployment, feature flags, migrations, payment activation or external service changes.


## 2026-12-14 — W01 account-scoped local Chat history
- Baseline `main` `d997e7c3c81fa1e8c148ac8c11fa0e6ed9a97e0f`. Audit found local Chat threads were loaded, persisted and synchronized across tabs under one global `entamilnadu-threads` browser key, without an authenticated account boundary.
- Replaced the global key with `entamilnadu-threads:account:<verified Supabase user UUID>`. Guests use a random per-tab session token stored in `sessionStorage`, so guest history survives reloads within that tab without a shared browser-wide guest key; account transitions rotate the token. The legacy global key is deliberately not migrated, because its previous owner cannot be established safely.
- Supabase account transitions now clear the previous account's in-memory threads/messages, abort the active generation, increment an account epoch and ignore late stream, chat-save, retry-sync and delete-all results from an older epoch. Cross-tab storage events are accepted only for the current account key; profile refreshes are also checked against the current user ID.
- Added deterministic helper tests for per-account keys, guest isolation and stale response epochs; wired them into `test:desktop-identity`. This is a browser-side data-isolation improvement, not live two-account browser acceptance. W01 remains open.
- GitHub Actions PR run `49307841187` passed both jobs, including the new account-key and stale-epoch tests, full existing suite, strict TypeScript and Next.js build. PR #7 was squash-merged as `5d1534555fecb93510ef40a0ec59481f28235474`; main push run #340 (`49308220740`) also completed successfully. No Vercel deployment, flags, migrations, secrets or external service changes.


## 2026-12-14 — W01 local Chat account isolation follow-up

- Main baseline: `5d1534555fecb93510ef40a0ec59481f28235474`; CI run `49308220740` completed successfully.
- Follow-up hardening: Chat backup import now captures the account epoch before asynchronous file reading and discards the import if the verified account context changes before parsing/restoration. This prevents a backup selected under one account from being applied after an account transition.
- Validation status: no local checkout/browser available in this run; rely on the post-commit CI result for automated coverage. Live two-account, multi-tab, storage-denial/quota and physical-browser acceptance remain open. No feature gates or migrations changed.


## 2026-12-14 — W01 B01.03 direct Desktop Chat integration
- Baseline `main` `2f367f444cfd880a22d7ded470be0d5c33505ead`; includes the concurrent W01 Chat backup-restore account-epoch guard. Account-scoped local Chat history from PR #7 is present; PR #7 run `49307841187` and main push run #340 (`49308220740`) both passed.
- Extracted the existing Chat implementation into a shared `ChatWorkspace` component; the homepage remains a thin wrapper around the same component. Desktop mounts it directly as a React component, with no iframe or second chat implementation.
- Embedded mode fills the window, contains modal/overlay positioning, receives the Desktop language, and reports unsent input, active generation, unsaved active conversation and pending chat sync to the window manager. Closing/minimizing prompts before discarding pending work; unmount aborts the active stream.
- Chat remains subject to existing guestChat/AI feature gates, verified Supabase session, account-scoped local history and existing server chat route. This is code-level integration; two-account browser acceptance, responsive live UI, remote history sync and cross-tab recovery remain to be verified. W01/B01.03 remain open pending browser acceptance.
- GitHub Actions PR validation is pending. No feature flags, secrets, migrations, deployments, Vercel activation or external provider changes.


## 2026-12-14 — W04 MCP JSON-RPC interoperability hardening
- Baseline main: `9f11a465813cabc119b37558b7db72de2e8047f1`; latest main CI run `49310348944` was green before this batch.
- Corrected JSON-RPC request-ID handling in the existing public MCP message handler: explicit `null` IDs and finite numeric IDs are valid, while object/boolean/oversized-string IDs fail as invalid requests. Previously `null` was incorrectly conflated with an invalid/missing ID.
- Corrected notification semantics: every valid JSON-RPC notification is one-way and receives HTTP 202 with no response body, including unrecognized notification methods; the server no longer emits a JSON-RPC error for a notification.
- Tightened initialization parameter shape validation and added direct-handler plus HTTP adapter regressions. Public tools remain deterministic and public-only; no session, SSE, private MCP, new permissions or network access were added.
- W04 B05.03 advanced, not complete. This remains a stateless JSON-response Streamable HTTP subset; GET SSE, optional session lifecycle, live third-party MCP client interoperability and full browser acceptance remain open. W04 does not claim full MCP interoperability.
- Local dependency checkout/test execution was unavailable in this run; CI after the consolidated push is the automated verification gate. No migration, feature-gate change, payment activation or deployment.


## 2026-12-14 — W04 JSON-RPC notification regression repair
- Baseline `main` `76ae131d2bcccdaa0f4425d7a5f4317c174c92d6`; CI run `49316035878` failed only in `pnpm test:public-tools` at the assertion for a request with no JSON-RPC id.
- The implementation correctly treats a valid request without an id as a notification: it returns HTTP-layer status 202 and no JSON-RPC body. The regression test incorrectly expected an invalid-request error object, contradicting both the notification behavior tested immediately above and JSON-RPC one-way notification semantics.
- Corrected the assertion to verify status 202 and null body. No production MCP behavior, registry, pagination, public/private boundary or transport capability changed.
- The remaining CI suites in run `49316035878` passed through `test:features`; later steps were skipped because the public-tools script failed. Re-run CI on this repair before claiming TypeScript/build/account/POS suites passed for the repaired head.
- W04 B05.03 remains partial: stateless JSON response transport only; sessions, SSE and live client interoperability remain open. W01–W07 remain active. No deployments, feature gates, migrations or provider changes.


## 2026-12-14 — W02 GGUF runtime implementation (experimental; acceptance open)
- Added a separate `gguf` manifest format with a 1 GiB cap, immutable Hugging Face revision binding, one-file-only policy, `.gguf` suffix and SHA-256. Existing artifact (64 MiB) and wasm-abi-v1 (8 MiB) limits remain distinct. Added a manual Supabase constraint migration; it has not been applied.
- Added Wllama 4.0.0 (llama.cpp WebAssembly) with an install-time copy of the package WASM asset. The runner uses CPU/single-thread mode, 2,048 context, 256-token output, OPFS model cache, abortable download/generation and incremental 8 MiB SHA-256 verification before loading.
- Added explicit Tamil/English local prompt UI, approval revalidation and conservative RAM/storage admission. No model has been added to or approved in the Super Admin catalogue; no feature flag has been enabled.
- CI tests exercise manifest pinning, size ceilings, GGUF magic, incremental SHA-256 and device admission. Real browser model download, inference, cancellation, OPFS behavior, memory pressure and Tamil/English quality have not yet been run. W02 remains partial.
- No Supabase migration applied, no model approved, no cloud/shared inference changed, no prompt transmission, secrets, payments or deployment.


## CI follow-up — W04 notification regression
Updated the no-ID tools/list regression to expect HTTP 202 with an empty body, consistent with the W04 notification semantics already implemented on main. No MCP handler behavior changed.


## W04 CI follow-up — repair escaped notification-test newlines
Fixed the merged no-ID tools/list regression's literal backslash-n characters into separate TypeScript assertion lines. It still expects HTTP 202 with no body for notifications.


## W02 GGUF lifecycle follow-up
- Tightened the browser gate to require OPFS before enabling GGUF downloads, because Wllama's default browser cache uses OPFS-backed storage. Missing OPFS is a blocked state rather than a download that predictably fails later.
- Switching away from AUTO/Offline now unloads the GGUF runtime even when it is already idle/ready, not only during loading or generation.
- Added same-length wrong-digest and invalid GGUF magic regressions; hash validation is exercised independently from the byte-length check.

## 2026-12-14 — W03 B07.01 authenticated peer identity foundation
- Added a P-256 ECDSA peer identity per verified Supabase account. The private key is encrypted with the existing AES-GCM vault key in account-keyed IndexedDB; only the public SPKI key and SHA-256 fingerprint are registered server-side.
- Added a server identity registry route that requires the My Connect, My Desktop, login and encrypted-vault flags, verifies the Supabase user, validates P-256 key material and fingerprint, rate-limits requests, and never accepts or stores private keys. Key rotation requires an explicit in-app confirmation.
- Added signed peer-envelope helpers and an in-memory replay guard that checks signatures, account identity, strictly increasing per-peer sequence, unique nonce and a two-minute timestamp window. These helpers are not yet connected to a signaling transport.
- Added a Tamil-first Desktop launcher gated by a new My Connect flag (default OFF), login and the encrypted-vault preview. Added a manual public-key registry migration; it has NOT been applied.
- B07.01 is only partially advanced: no signaling, discovery, WebRTC, encrypted messaging, calls, file/screen sharing or private MCP transport has been implemented. B03.04 and B03.11 remain open; W03 is not complete. No flags enabled, migration applied, secrets, external services, payments or deployments.



## 2026-12-14 — W03 B03.11 private MCP consent foundation
- Added an in-browser private MCP consent broker for the single read-only tool documents.read. It is granted only by an explicit user confirmation, for up to five minutes, and only for up to 20 selected encrypted document IDs. It requires the current unlocked vault epoch, checks account-scoped document storage, and supports immediate revocation and expiry.
- Added an account-scoped readDocuments storage method that decrypts only requested document IDs. No list-all, write, export or arbitrary tool capability is granted to the broker.
- Added a separate privateMcp feature flag (default OFF), a Tamil-first selected-document consent panel in My Connect, and tests for explicit consent, selected-document scope, unknown-tool denial, cross-account denial, expiry, vault lock and revocation.
- This is a local browser capability broker only; it is not exposed through /api/mcp, has no network MCP transport and sends no document content to a server. B03.11 is partially advanced, not complete. B03.04 data migration and all B07 signaling/WebRTC work remain open. No flags enabled, migration applied, secrets or deployments.



## 2026-12-14 — W03 B03.04 existing account apps in Desktop (partial)
- Added gated Desktop launchers for Profile and My Artifacts, reusing the existing authenticated /api/profile and /api/artifacts routes. Profile edits remain scoped to the Supabase user; account export is linked from Profile and its scope is disclosed (profile, cloud chat threads and artifacts; local encrypted documents require separate backup).
- Artifacts support account-scoped list/create/update/delete, optimistic updated_at conflict detection, version snapshots and JSON export. Unsaved profile/artifact edits participate in Desktop close/minimize confirmation.
- Existing account-scoped Chat history and encrypted Tamil Documents are already mounted in Desktop from earlier W01 work. This batch does not copy or migrate their underlying data.
- The current repository has no corresponding personal-library, projects, bookmarks, notes or files routes/components/tables to migrate, and no legacy page routes for which redirects can be safely added. Those areas remain blocked pending their source data/contracts; do not invent a replacement and call it a migration.
- B03.04 remains partial. Profile and artifact flags, cloudSync, My Desktop and login all remain Super Admin controlled and default OFF. No database migration, data copy, redirect, deployment or external service change.



## W03 consent follow-up
- My Connect now reads the authenticated registry first and does not publish a public key merely because the panel is opened. The user must explicitly opt in before initial registration or replacement of a different server-registered key. The private key remains encrypted locally.
- Private MCP consent is revoked when the browser tab becomes hidden, in addition to explicit revoke, five-minute expiry and vault epoch invalidation.


## 2026-12-14 — W02 GGUF structural preflight
- Added a bounded GGUF v2/v3 fixed-header parser before Wllama receives the downloaded model. Rejects truncated/invalid magic, unsupported versions and pathological tensor/metadata counts; SHA-256 remains incremental and the complete immutable Super Admin manifest is still revalidated.
- Expanded `scripts/test-ai-gguf.ts` with valid v3, truncated header, unsupported version, pathological count and wrong-version fixtures. These are deterministic synthetic fixtures, not model-quality or browser tests.
- W02 B04.09–14 advanced; real model download/inference, cancellation under browser memory pressure, Tamil/English quality, OPFS eviction and device acceptance remain open. No catalogue approval, flag change, SQL migration or deployment.

## 2026-12-14 — W04 dual-era Streamable HTTP implementation
- Baseline main: 4055cf619afd8fc6c476db1e2650851447ac5ba1; post-W03 main CI run 49329196970 passed both jobs.
- Current MCP protocol moved to 2026-07-28 modern per-request metadata; retained 2025-11-25 legacy initialize compatibility. Added server/discover, required version/client-capability metadata, MCP-Protocol-Version/Mcp-Method/Mcp-Name header matching and specification errors -32020/-32022.
- tools/call now streams a final JSON-RPC result as request-scoped SSE; tools/list/discover/ping return JSON. Legacy mode remains stateless (no session ID minted); GET and DELETE return 405. Current 2026 protocol is stateless by design.
- Public MCP endpoint now supports non-credentialed CORS for browser clients; REST API remains same-origin. Redis quota and feature flags remain required.
- CI tests cover modern/legacy requests, version negotiation, header mismatch, discovery, SSE, CORS, pagination and security. No live MCP Inspector test yet. Resources, prompts, subscriptions and private MCP transport remain unsupported. W04 remains partial.



## 2026-12-14 — W05 internal GST credit-note draft workflow
- Detailed GST invoice metadata is now retained on every invoice sale line with its line index, allowing each product line to reference the original invoice.
- Added encrypted account-Shop credit-note drafts linked to the original GST sale line. Draft tax reversals use cumulative proportional rounding so multiple partial drafts sum exactly to the original line's taxable value and CGST/SGST/IGST totals. Duplicate numbers and over-return quantities are rejected; backup restore validates draft/source/invoice linkage and recalculates amounts.
- Drafts are internal and unissued: they do not post ledger entries, alter stock, change receivables/cashbook, create refunds or claim GSTN filing. Downloaded text explicitly says not statutory, not issued, accountant review pending, and no refund settlement verified.
- Staff roles/authorization, statutory issuance, GSTN filing, verified payment/refund settlement, storefront reconciliation and live browser acceptance remain open. W05 remains partial.


## 2026-12-14 — W07 feed integrity and coverage visibility
- Live feed check: `entamilnadu_daily/data/latest.json` is empty (`items: []`) and last marked updated `2026-12-12T00:00:00+05:30`; the UI now reports stale and 0/38 coverage rather than filling with invented updates.
- Added canonical district allowlisting, bounded streamed JSON reads, timestamp/expiry/source URL validation, visible source hostnames, district coverage and missing-district reporting. CI gains deterministic feed integrity tests.
- No feed content was published, the daily repository was not changed, and no automated publishing schedule was enabled. Editorial/source verification and live browser acceptance remain open.


## 2026-12-14 — W07 duplicate revision eligibility fix
- Feed item IDs are now reserved only after publication, verification and expiry checks pass. A future/expired first occurrence can no longer suppress a later eligible revision with the same ID.
- Added a regression fixture with a future-dated duplicate preceding a valid corrected notice. The parser must retain the valid notice and count the rejected future entry as filtered.
- This is parser/test coverage only; it does not change external feed content or publishing. W07 still requires reliable source updates, editorial review, full district coverage and browser E2E.


## 2026-12-14 — W01 browser storage durability controls
- Added explicit, bilingual persistent-storage request and best-effort quota/usage diagnostics to the existing encrypted Desktop vault settings. The request is user initiated; no automatic browser prompt or feature-gate change. Unsupported/denied APIs are handled without blocking vault access.
- Browser persistence is only an eviction-resistance request, not a guarantee or backup. The UI directs users to retain the existing ciphertext-only complete recovery package. No server upload, schema, migration, OAuth or Vercel deployment.
- Added scripts/test-desktop-storage.ts and CI step pnpm test:desktop-storage for persistence grant/denial, idempotence, unavailable APIs, estimate failures and quota exhaustion. GitHub CI after this commit is the required validation; real browser quota/eviction and cross-device recovery remain outstanding.


## 2026-12-14 — W01 cross-tab lock fallback
- Added a best-effort account-scoped localStorage storage-event fallback when BroadcastChannel is unavailable or cannot be constructed. The lock signal contains no user data or key material; storage exceptions are fail-soft and never prevent local locking. Deterministic fallback tests cover same-account revocation and other-account isolation.
- Browser/device verification remains pending; fallback is cooperative and cannot guarantee revocation in a suspended/killed tab. All feature gates remain unchanged.



## 2026-12-14 — W03 signed short-lived peer signaling foundation
- Reused the existing account-vault encrypted P-256 peer identity, server public-key registry, signature canonicalization and replay guard. Added an authenticated same-origin signaling inbox with signed ping/pong and bounded offer/answer/ICE/hangup envelope contracts. Server validates sender account, registered fingerprint, signature, timestamp, payload schema and recipient registration; unique sender sequence/nonce constraints reject duplicate submissions.
- Signaling rows are service-role-only, have a two-minute expiry and are deleted after recipient acknowledgment or on expired-inbox cleanup. No chat content, private key, SDP/media or message history is persisted by the current UI; current UI only exercises ping/pong. The API contract accepts bounded WebRTC signaling envelopes for the next client phase, but no WebRTC call is claimed.
- Added a manual Supabase migration, bilingual account-ID ping/pong UI, fingerprint comparison warning and deterministic signature/replay/schema tests. My Connect flags and Desktop vault preview remain default OFF; migration is not applied. Live two-account browser test and WebRTC/ICE/TURN/media remain pending.


## 2026-12-15 — W03 recipient inbox admission guard
- Added a best-effort 50-row unexpired recipient inbox ceiling before queuing a signed My Connect signal, with a recipient/expiry index and deterministic tests for below-limit, at-limit, over-limit and invalid counts.
- The ceiling is read-before-insert and can be exceeded briefly by concurrent senders; it is not represented as a strict DB quota. No migration applied, flags enabled, WebRTC/media or deployment.



## 2026-12-15 — W05 POS cash drawer reconciliation
- Added a Tamil/English read-only daily cash close-out aid in the existing encrypted account-Shop POS. It derives expected drawer cash from opening float plus date-scoped ledger cash movement and compares the operator's counted cash; supports a bilingual plain-text close-out export after explicit unencrypted-export confirmation.
- It does not mutate the journal, persist close history, verify UPI/bank settlement or claim statutory accounting. Regression tests added for balanced/short variance, date isolation, rupee-to-paise validation, invalid dates and safe-integer overflow. Real drawer/browser acceptance remains pending.


## 2026-12-15 — W05 encrypted POS cash close history
- Extended the date-scoped drawer close-out workflow with append-only close snapshots persisted inside the existing encrypted, account-isolated Shop payload. Each record captures its UUID, close timestamp, opening/counting amounts, expected cash, variance, cash-movement total and ledger/cash transaction counts. It never posts a journal entry or mutates stock, dues or cashbook.
- Added bounded history (500 records), duplicate-ID rejection, structural/invariant validation on Shop open/restore, latest-ten bilingual history display and inclusion in the existing ciphertext-only backup. Existing legacy Shop payloads remain valid because the field is optional.
- Added regression coverage for immutable ledger count, duplicate/tampered record rejection, encrypted IndexedDB persistence and backup restore. This remains an operator-entered close record, not a server-authorized cashier signature, provider settlement proof or statutory account close. Browser acceptance and staff roles remain open.


## 2026-12-15 — W05 One2 storefront and tenant-scoped order workflow (implementation only)
- Reused the uploaded `one2-main.zip` storefront and seller-order API patterns, adapting them to this repository's Supabase server/admin clients, rate limiter and Super Admin feature configuration. Added a separate manually applied `supabase/storefront-orders.sql` migration: organization/member tables, default owner workspace provisioning for new users and backfill for existing auth users, role-check function, public storefront projection, catalog, buyer orders, immutable item snapshots, trigger-written status history and manager-only order-state updates.
- Added server-verified organization membership resolution; owner/admin/manager write authorization; public `/s/[slug]` catalog/order-request UI; authenticated storefront/catalog management and seller inbox inside account-scoped Our Shop; optimistic status transition checks and tenant predicates. The public order RPC is executable only by `service_role`, called server-side after durable Upstash rate limiting. Buyer-supplied prices/tenant IDs are ignored; the database derives tenant and price from the published active catalog.
- `one2Storefront` is a new default-OFF Super Admin flag dependent on `ourShop`, `instantApps`, `login` and `myDesktop`. Public routes and authenticated management APIs check the server-resolved flag. Payment status remains `unpaid`; seller order transitions cannot change it. No payment collection, settlement verification, refund or inventory mutation is claimed.
- Added `scripts/test-storefront-orders.ts` for schema/RLS/role/tenant/payment separation and order-transition/quantity/slug policy checks, and wired `pnpm test:storefront` into CI. This is source-level regression coverage; no live Supabase migration, Redis, browser, buyer/seller account or payment provider was exercised. The migration is NOT applied and the feature flag remains OFF.
- Backlog: B03.06, B03.08 and B03.09 advanced partially, not complete. Remaining: migration review/application; storefront-to-private-inventory synchronization; membership invitation/removal and staff-role management UI; paid slug entitlements/renewals; tracking, delivery and enquiry workflows; verified payment/refund webhooks; browser acceptance and operational monitoring.


## 2026-12-15 — W05 seller catalog lifecycle
- Extended the gated One2 catalog API with manager-only item updates for name, description, paise price and active/inactive availability. Every update derives organization membership from the authenticated Supabase session and includes both item ID and organization ID in the database predicate; cross-tenant item IDs return not-found. Inputs are bounded and prices remain safe integer paise.
- Added bilingual inline catalog editing and deactivate/reactivate controls in the existing Our Shop storefront panel. Inactive items remain visible to the seller for recovery but are excluded from the public active catalog/order RPC.
- Added source-level regression assertions for manager authorization, tenant-scoped updates, paise validation and lifecycle controls. No live Supabase migration/browser acceptance was run; storefront remains default OFF.


## 2026-12-15 — W05 shared storefront price parsing
- Centralized seller-entered INR-to-paise parsing in `lib/storefront/price.ts`; create and edit forms now share the same strict decimal grammar and integer-paise conversion. Rejects signs, exponent notation, excess fractional digits, overlong whole amounts and blank values; trims surrounding whitespace.
- Extended `scripts/test-storefront-orders.ts` with valid rupee/paise cases and malformed/overlong input regressions. The existing server-side safe-integer and maximum-price validation remains authoritative; client validation is usability only.
- This is source/test implementation. Local execution and CI on this commit are not yet verified; live Supabase, buyer/seller browser, migration and payment-provider acceptance remain open. Storefront flag remains default OFF; no migration or deployment.


## 2026-12-15 — W05 owner-controlled staff membership
- Added an authenticated organization-members endpoint for owner/admin member listing and owner-only role changes/removal. The API resolves tenant membership from the Supabase session and delegates writes to a SECURITY DEFINER database function.
- Added an idempotent SQL function that locks the organization row, requires the caller to be an owner, serializes membership mutations, prohibits changing/removing any owner, prohibits self-removal, and permits only admin/manager/member assignments. Public/anonymous execution is revoked; authenticated execution is granted.
- Added a bilingual staff panel inside the One2 storefront management UI. Owners can change non-owner roles and remove other members; admins can inspect the roster; other roles do not receive member details. User IDs are shown because the current membership table has no email display field.
- Added source-level regression assertions for owner authorization, owner protection, tenant resolution, RPC calls and UI guards. Staff invitation delivery/acceptance is not included because no verified email invitation configuration is available. SQL migration remains manual, storefront flag remains default OFF, and no live database/browser acceptance is claimed.

 
## 2026-12-15 — W05 storefront SQL migration integrity correction
- Inspected the current `main` migration and found a duplicated orphan fragment from the completed `create_storefront_order` function after its closing comments. This was a real SQL parse blocker missed by the previous static source assertions; the latest CI success did not prove that Supabase SQL had executed.
- Removed the duplicated fragment while preserving the single order RPC and owner-controlled membership RPC. Added regression assertions for unique function/comment occurrences, absence of the orphan tail and balanced `$$` delimiters.
- Source-level structural checks were evaluated during authoring. No local `pnpm test:storefront`, TypeScript, production build or PostgreSQL execution was available in this environment. CI on the corrective commit is the next executable verification. The manual migration remains unapplied, feature flag remains default OFF, and no live tenant/RLS/browser acceptance is claimed.


## 2026-12-15 — W05 storefront SQL regression matcher correction
- CI run 49444177883 exposed over-escaped regular-expression literals in the new source-integrity assertions; the storefront test failed before completing. Corrected the TypeScript regexes so they match the intended SQL function name, orphan-tail line and dollar-quote delimiters.
- The SQL cleanup itself remains in commit 8700bd7909c23a6c851cd8bf035b0e1011f96676. This follow-up changes regression matcher syntax and records the actual CI failure. A fresh CI run is required; no local execution or PostgreSQL migration execution is claimed.


## 2026-12-15 — Release programme and execution sequence
- Adopted a 20–28 substantial-batch planning range across W01–W07 plus cross-workstream release hardening. W01–W07 remain permanent; original B-series backlog IDs and acceptance criteria remain authoritative. D01 remains deferred pending explicit authorization.
- Execution sequence prioritizes real SQL/RLS execution, W03 identity/key-rotation security, W01 browser isolation/lifecycle, W05 membership/inventory/payment integrity, W02 real inference, W04 interoperability/Tamil content, W06 live node safety, W07 feed operations, then integrated release gates.
- Definition of done distinguishes implementation, automated tests, CI, real browser/device acceptance and production integration. One non-force commit per coherent batch; no deployments, production migrations, feature flag changes, payment activation or publishing without explicit authorization.
- W05 source-integrity correction CI passed: run 49444334225, SHA 7452f40d96e8c3f682db34ede466eb15c9287c7f.
- W05 PostgreSQL CI test path committed at d6cf23e7f6323d7c80ffa3531bc4e562337ff8d5. It uses disposable PostgreSQL 16 and a minimal auth.uid()/auth.users contract; it is intended to execute the actual SQL twice and exercise tenant RLS, role boundaries, public catalogue access, service-role order intake, immutable snapshots, unpaid status and trigger history. Run 49444812164 is pending at handover. Production Supabase migration remains unapplied; storefront flag remains OFF.


## W05 PostgreSQL CI runner correction
- CI run 49444812164 exposed a workflow-only setup issue: the isolated PostgreSQL job intentionally did not install pnpm, but its test step invoked the pnpm script. Changed that step to invoke the checked-in Bash runner directly; the main build job already provisions pnpm separately.
- The PostgreSQL service initialized and became healthy; the migration/test script itself did not start in this run. Therefore no SQL execution result is yet available. The next CI run is required to execute the migration and assertions.


## W05 PostgreSQL policy-test correction
- Run 49444945065 successfully initialized PostgreSQL 16, applied the storefront migration twice, and reached the authorization assertions. The first RLS test incorrectly expected a different tenant to be unable to read a published public storefront/catalog projection; that visibility is intentional by the migration's public-read policies.
- Corrected the test to assert published profile/active catalog visibility while explicitly denying access to another tenant's organization, buyer orders, order items and order events. No production migration or feature flag change.


## W05 PostgreSQL order-fixture correction
- Run 49445090138 successfully applied the migration twice and passed the corrected public/private RLS assertions, then failed in the test fixture because concatenating JSON text produced invalid quoting. Replaced the fixture with PostgreSQL `jsonb_build_array(jsonb_build_object(...))`, eliminating manual JSON quoting. No application migration changes or production actions.


## W05 PostgreSQL service-role fixture correction
- Run 49445090138 passed migration execution twice and the RLS assertions, then the service-role order test failed because the disposable auth bootstrap lacked Supabase's normal `service_role` default privileges on newly created public tables. Added matching PostgreSQL default grants to the isolated test bootstrap (not to the production migration). The next run will verify the actual order RPC and snapshot behavior.


## W05 PostgreSQL final assertion terminator correction
- Run 49445358371 confirmed the disposable PostgreSQL service, migration reapplication, tenant/public RLS assertions and service-role order creation/price snapshot checks progressed successfully. It then caught two mistyped PL/pgSQL dollar-quote terminators in the final status/history and outsider assertions (`END $;`). Corrected both to `END $$;`; the SQL migration itself has executed successfully twice in the job.


## W05 PostgreSQL assertion correction follow-up
- The attempted terminator repair in the prior commit was ineffective because JavaScript replacement-string semantics collapsed `$$` to `$`. Corrected with a replacement callback and verified both final PL/pgSQL blocks now end in `END $$;` in the committed file. Run 49445507888 confirmed all earlier migration, tenant/public RLS and order/snapshot assertions passed before the malformed final blocks stopped the job.


## 2026-12-15 — W05 PostgreSQL outsider assertion syntax repair
- Baseline main: `18a8a25b35b9de42096da7c9fbfcce976ccc2be6`; CI run [49445669637](https://github.com/1topstarai/entamilnadu/actions/runs/49445669637) failed only in the disposable PostgreSQL 16 job. The migration applied twice and preceding tenant/public RLS, service-role order creation, immutable snapshot, unpaid-payment and order-event assertions progressed; the final outsider block failed to parse because it opened with `DO $ BEGIN` rather than `DO $$ BEGIN`.
- Corrected the final block opener and added a source regression in `scripts/test-storefront-orders.ts` that requires a double-dollar DO opener and rejects the malformed single-dollar form. This is test-fixture syntax, not a production migration change.
- CI evidence for the baseline: `bacc-agent-tests` and `build` passed; build steps included catalog validation, Desktop/vault/identity, My Connect/private MCP, AI engine/native/WASM/GGUF, features, public tools, account documents/shop, POS, storefront, Tamizhagam, `pnpm exec tsc --noEmit` and `pnpm build`. PostgreSQL integration failed at the final SQL assertion. No local execution, browser acceptance, production Supabase migration or payment-provider verification is claimed.
- Storefront feature flag remains default OFF; no migration applied, deployment triggered or payment activated. W05 B03.06/B03.08/B03.09 remain advanced, not complete. Next: verify the new PostgreSQL CI run, then continue private inventory mapping and W01 browser isolation acceptance.


## 2026-12-15 — W05 PostgreSQL literal replacement follow-up
- CI run `49451497540` exposed that the prior automated replacement had not persisted the second dollar sign: JavaScript replacement-string expansion interpreted `$$` specially. PostgreSQL therefore still encountered `DO $ BEGIN`, and the source regression expected a pattern that did not match the file.
- Repaired the SQL using split/join literal replacement (not replacement-string interpolation). Simplified the regression to direct string inclusion/exclusion checks, avoiding regex escaping ambiguity. The committed file must be re-read and its literal contents verified before calling this repair effective.
- Run `49451497540`: BACC passed; build and PostgreSQL integration failed on this same fixture syntax. No production migration changes or deployment; storefront remains default OFF.


## 2026-12-15 — W05 encrypted private-inventory crosswalk (implementation)
- Added optional schema-validated `storefrontMappings` to the existing encrypted account-Shop payload and ciphertext backup. Each mapping links a public catalog UUID to a product in that account's private local inventory; deleted products remain recoverable and can be remapped.
- Added bilingual mapping controls to the One2 seller catalog. Current quantity is derived from the existing local purchase/sale ledger; mappings are saved through the existing encrypted IndexedDB revision/CAS path. Mapping changes never alter transactions or stock.
- Buyer orders do not reserve or deduct local stock. No automatic sale posting, payment verification, cross-device sync, public stock disclosure, production migration or feature activation. Regression coverage is included in the existing POS CI test. Browser acceptance remains pending.


## 2026-12-15 — W05 manual fulfilled-order reconciliation
- Added an explicit seller action to post a fulfilled, still-unpaid One2 order into the encrypted private ledger. The server-supplied immutable catalog item IDs and line totals are reconciled against the local encrypted catalog crosswalk; product lines decrement only the mapped local stock, while service lines create a non-stock sale line.
- Each order item uses a deterministic ledger transaction ID. Repeated clicks are idempotent; partially present orders are blocked for inspection. The order is recorded as a zero-paid credit sale against a deterministic local buyer party, so the receivable remains outstanding and no cash/UPI/bank receipt is fabricated. Seller chooses the local posting date. Online payment status is never changed.
- Only fulfilled + unpaid orders are supported. Paid/pending/refunded states, payment proof, webhook settlement, refunds, and cross-device synchronization are not inferred or implemented. This is an explicit local ledger operation, not an automatic order/payment integration. Regression tests cover mapped stock deduction, service lines, outstanding balance, unchanged cashbook, idempotence, partial-record rejection and invalid states.


## W05 reconciliation regression fixture correction
- CI run 49453124128 caught an incorrect test fixture: the expected post-reconciliation stock assumed a prior sale, but the fixture passed the pre-sale purchase snapshot. Updated the fixture to use the existing post-sale snapshot. The assertion continues to verify that the fulfilled order deducts exactly its mapped quantity. No production reconciliation logic changed.
- The same run's BACC job passed. The build stopped at the POS test, so TypeScript/production build and PostgreSQL job still require a fresh complete CI run.


## W05 reconciliation idempotency hardening
- Strengthened retry handling: deterministic ledger IDs now require the existing entry contents (order, line, amount, unpaid state, buyer, method and mapped product/quantity) to match before reporting an order as already recorded. ID collisions with different ledger content fail closed.
- Duplicate order-line IDs, conflicting deterministic buyer parties and invalid local posting dates are rejected. Added regression coverage for collision, duplicate line IDs and invalid date. No payment status inference or production integration was added.


## 2026-12-15 — W03 My Connect inbox concurrency hardening
- B07.01 advanced: the API's count-before-insert ceiling was racy. Added a SECURITY DEFINER, fixed-search-path BEFORE INSERT trigger using a transaction advisory lock per recipient; it counts unexpired rows and rejects the 51st. The route maps only the trigger's P0001 capacity error to HTTP 429; unrelated failures remain 503.
- pnpm test:my-connect now checks error classification and static migration invariants. This is not a live PostgreSQL concurrency test. Migration remains manual/unapplied; no flags/deployment changed. B07.01 remains open pending migration review and two-account browser acceptance; B07.02–04 remain open.
- Baseline 168caad7bb563b4a3b3276184f14714afbeae71f CI run 49453865056 passed build, BACC and storefront PostgreSQL.

## 2026-12-15 — W03 signaling database privilege acceptance

- Extended the disposable PostgreSQL 16 integration test to assert the actual grant matrix after applying the signaling migration twice: anon/authenticated receive no table privileges; service_role receives only SELECT/INSERT/DELETE; browser/public roles cannot directly execute the SECURITY DEFINER capacity function.
- This complements the deterministic two-session advisory-lock test and verifies PostgreSQL privilege metadata rather than relying only on source assertions.
- Advances B07.01 and B06.02; neither is complete. This is disposable CI evidence only, not production migration approval or browser acceptance. No flags, production migration, payment or deployment changes.


## 2026-12-15 — W03 monotonic peer identity rotation
- Fixed a key lifecycle defect: rotation previously reset key_version to 1, while the SQL constraint only permitted 1. The registry now accepts versions 1–32767 and replaces the old constraint idempotently for existing installations.
- Rotation increments the observed version and uses it as an optimistic compare-and-swap predicate. Concurrent rotations cannot silently overwrite one another; stale updates return HTTP 409. Fingerprint uniqueness conflicts also return 409. Private keys remain exclusively in the encrypted account vault.
- Added disposable PostgreSQL coverage for migration reapplication, version 1-to-2 advancement and registry privilege boundaries; added source regressions for monotonic increment/CAS. CI execution pending on this commit; no production migration, feature flag or deployment changed.
- Advances W03 B07.01 and W01/W06 security dependency B06.02; neither complete. B07.02–04 and two-account browser/key-recovery acceptance remain open.


## 2026-12-15 — W03 server-authoritative signaling expiry
- B07.01 advanced: the PostgreSQL trigger now owns `created_at`, rejects already-expired envelopes and clamps `expires_at` to at most two minutes after database insertion time. The send API returns the persisted expiry value so clients do not display a later client-clock estimate.
- Added disposable PostgreSQL integration assertions for a caller attempting a ten-minute lifetime and for rejection of an already-expired insert; added source assertions for the trigger invariant. These tests are committed for CI; no local execution is claimed.
- The migration remains manual/unapplied. This does not establish browser, WebRTC, TURN, peer-to-peer media or production Supabase acceptance. B07.01 and B06.02 remain open; B07.02–04 remain open. No flags, payments or deployment changed.


## 2026-12-15 — W03 signaling acknowledgment replay tombstones
- Acknowledgment now marks a signal rather than deleting it immediately. The row's unique sender sequence and nonce remain reserved until expiry, preventing an acknowledged but still-fresh signed envelope from being reinserted; acknowledged rows do not consume inbox capacity and are cleaned up after expiry.
- The service role receives column-scoped update permission only for `acknowledged_at`, not unrestricted envelope mutation. Disposable PostgreSQL assertions cover replay after acknowledgment, capacity release and the grant boundary. Migration remains manual/unapplied; CI/browser acceptance pending.

## 2026-12-15 — W03 account/vault UI lifecycle isolation
- Keyed the My Connect desktop subtree by verified account ID and encrypted-vault epoch. Switching accounts or locking/reopening the vault now unmounts the previous peer identity, inbox, selected private documents and local MCP consent UI before the new session is mounted; component cleanup revokes the prior consent broker.
- Added a source regression assertion for the account+epoch remount key. This is UI lifecycle hardening, not live two-account browser acceptance; feature flags remain OFF by default and no production migration/deployment changed.


## 2026-12-15 — W03 signed-recipient binding CI acceptance

- Commit `a44304e74aa863ca990c5c962cdaad24c8f1a7ea` passed GitHub Actions run [49476795049](https://github.com/1topstarai/entamilnadu/actions/runs/49476795049): My Connect PostgreSQL integration/concurrency tests, storefront PostgreSQL tests, BACC agent tests, all application regression suites, strict TypeScript and Next.js production build.
- The signed P-256 envelope now includes the intended recipient UUID; send validation, server verification and receiver verification reject a different delivery destination. Regression tests cover recipient substitution. Documentation is in `docs/MY-CONNECT-SIGNALING.md`.
- A follow-up documentation-only commit is being checked in run [49476965494](https://github.com/1topstarai/entamilnadu/actions/runs/49476965494); do not treat it as green until all jobs complete.
- W03 remains partial. B07.02 WebRTC messaging/calls, TURN fallback, B07.03 encrypted history/file/screen sharing, live two-account browser acceptance, and manual review/application of both My Connect SQL migrations remain open. Current UI still exercises signed ping/pong only; no WebRTC connection, chat, voice/video, file transfer or screen sharing is implemented. All related feature flags remain OFF. No production migration or deployment was performed.


## 2026-12-15 — W03 bounded WebRTC signaling schema CI acceptance

- Commit `221adef3f1f1aa03d7d20fa7ea748795ca4be14e` passed GitHub Actions run [49477553793](https://github.com/1topstarai/entamilnadu/actions/runs/49477553793): all four jobs green, including `pnpm test:my-connect`, My Connect PostgreSQL integration/concurrency, storefront PostgreSQL, BACC, strict TypeScript and Next.js production build.
- B07.02 preparation now validates signed SDP offers/answers (8 KiB maximum, bounded lines and required session/media structure) and ICE candidates (4 KiB maximum, component, UDP/TCP transport, priority/port range, candidate type and media-section binding). Empty end-of-candidates markers are accepted when associated with a media section. Tests cover malformed SDP, oversized lines, invalid ports, missing media binding and a valid candidate.
- CI initially caught Zod v3 discriminated-union incompatibility with a refined ICE branch. Replaced it with a regular union; final run #456 passed. Earlier run failures are not acceptance evidence.
- This remains signaling-input validation only. No RTCPeerConnection lifecycle, explicit call consent state machine, TURN credential provisioning, chat, voice/video, file transfer or screen sharing is implemented. Existing panel remains signed ping/pong only. SQL migrations remain manual/unapplied, flags remain OFF, and no browser two-account acceptance or deployment is claimed.


## 2026-12-15 — W03 consent-first call lifecycle state machine

- Added a pure state transition contract for outgoing/incoming ringing, connecting and connected states. Incoming calls require an explicit local accept action; outgoing calls require a remote acceptance event before transport connection can be marked connected. Reject, cancel/end, timeout, late acceptance, invalid/self peers, simultaneous calls and vault-lock revocation are covered by deterministic regression assertions.
- Ring timeout is 30 seconds and incoming invite lifetime cannot exceed the existing two-minute server-authoritative signal ceiling. This is not a live call implementation: no call accept/reject wire messages, RTCPeerConnection, ICE gathering, TURN credentials or media exists. Existing UI remains ping/pong only; feature flags remain OFF and no migrations/deployment were changed.


## 2026-12-15 — W03 call-control contract batch
- Added signed invite, accept and reject body variants to the existing peer signaling schema. They carry only a call UUID; the existing envelope still authenticates sender, intended recipient, fingerprint, sequence, nonce, timestamp and signature. Receiver-side verification still enforces identity, recipient and replay guard.
- Hardened transitionPeerCall clock validation and safe expiry arithmetic. Fixed the CI regression fixture to assign the accepted transition before testing that a later reject cannot roll back connecting.
- Verification at batch start: main c4c517f1f10ab1db8cb50c86fdb4224e26ce4e17; CI run #460 failed in pnpm test:my-connect at the stale-state assertion (Reject after acceptance cannot undo an active connection). All other run #460 jobs passed: storefront PostgreSQL, BACC and My Connect PostgreSQL. No local pnpm environment was available, so no local command result is claimed. Fresh CI is required for the patch.
- This is a signed protocol contract plus pure lifecycle hardening, not a live call implementation. UI remains ping/pong; no RTCPeerConnection, TURN, media, chat, history, file/screen sharing or browser acceptance. Production migrations remain unapplied and flags remain OFF. No deployment.
- Next: verify CI; then wire consent controls into authenticated inbox processing and a real RTCPeerConnection lifecycle with cleanup, glare handling, ICE/TURN credential policy and browser tests before exposing any call UI.

 
## 2026-12-15 — latest W03 execution
- Main baseline: 224a990f35c7a3f3ce756aecd23f614644856bb5; CI run 49487469226 passed. No open PRs/issues. Connected account can push but lacks admin permission. No local checkout/runtime is available in this execution.
- Implemented signed call-control UI in app/my-desktop/MyConnectSignalPanel.tsx: outgoing invite, incoming accept/reject, remote control processing only after signature/recipient/fingerprint/freshness/replay verification and successful inbox acknowledgment, explicit hangup, ring timeout, and teardown to idle on component unmount (including account/vault epoch remount).
- Added UI wiring source regressions to scripts/test-my-connect.ts. Exact verification command: pnpm test:my-connect; not executed locally. CI result pending after commit. No browser/device test claimed.
- Security boundary: signed controls carry call UUID only. No SDP/ICE is emitted or consumed, no RTCPeerConnection/TURN/media/chat/file transfer exists, and UI explicitly discloses media transport is unavailable. Existing My Connect migrations remain manual/unapplied; feature flags remain OFF.
- W03 B07.02 advanced only. W01–W07 remain active; D01 remains deferred. No deployment, payment activation or production migration.
- Next substantial work: implement bounded signed offer/answer/ICE exchange and actual RTCPeerConnection only with explicit consent, verified peer binding, TURN credential policy, deterministic teardown and browser two-account tests.


## 2026-12-15 — W01 desktop focus lifecycle advancement
- Main baseline: 0f30d48b3f00152dc53c0532b13a2d6eabffb1ec. Added active-window focus restoration using the existing reducer and a small pure focus-target contract. Window open/switch focuses the active dialog; closing/minimizing the final window returns focus to Applications. Unchanged active IDs do not steal focus from controls within the app.
- Added window title labelling and deterministic regression cases in the existing desktop test suite. Browser/screen-reader/device acceptance remains outstanding; B01.07/W01 are advanced, not complete. All private feature gates remain unchanged and OFF where previously OFF. No migrations or deployments.
- Execution constraint: the runner cannot resolve github.com, so a local checkout, dependency installation and local TypeScript/build execution are unavailable. GitHub Actions is the verification gate for the consolidated commit.


## 2026-12-15 — W03 outgoing invitation concurrency guard
- Fixed a race in My Connect call initiation: the outgoing call now reserves the single active-call slot synchronously before network delivery is awaited. An incoming invitation arriving during POST can no longer replace the in-flight outgoing call; a delayed send completion or failure only updates the same call ID and cannot overwrite a newer lifecycle state.
- Added source regressions for pre-await reservation and call-ID-guarded completion. Target command: `pnpm test:my-connect`; this environment has no local checkout/dependency runner, so execution is delegated to CI. No WebRTC/media behavior is claimed; migrations and feature gates unchanged.
- CI baseline before this batch: main `7f27d48e1f6ab2a5d9545d7f499f509f7eb9a07c`, GitHub Actions run `49504306702` completed successfully. Vercel status failed; no deployment was triggered.


## 2026-12-15 — W03 call guard CI regression follow-up
- Current main at batch start: `994cf3bc0f4263283a427c5a6dbda874511f5cd8`. Latest CI run #475 ([49511459702](https://github.com/1topstarai/entamilnadu/actions/runs/49511459702)) failed only in `pnpm test:my-connect`: line 142 expected the old inline expression after the code had extracted a typed `isCurrentOutgoingCall(callId)` helper. The implementation helper checks both `outgoing-ringing` and matching call ID, and is used after both successful and failed invite delivery. Desktop/vault/storage/identity tests, storefront PostgreSQL, My Connect PostgreSQL and BACC jobs passed. TypeScript and production build were skipped due to fail-fast test ordering.
- This batch updates the regression to assert the helper predicate and both call sites. No runtime behavior was changed. No local checkout/dependency environment is available here; run `pnpm test:my-connect`, `pnpm exec tsc --noEmit`, and `pnpm build` in CI after this commit. No browser/device acceptance, WebRTC/media, production migration, feature enablement, payment activation or deployment is claimed.
- W01–W07 remain active. The existing Desktop reducer/geometry integration is already wired; B01.03 still needs integrated duplicate launcher/tools lifecycle/nested chat browser acceptance. W03 still needs RTCPeerConnection, SDP/ICE exchange, TURN credentials, media lifecycle, encrypted history/file/screen workflows and two-account browser tests.


## 2026-12-15 — W03 CI regression follow-up (run #476)
- Start-of-batch main was `6a576b7247ce6adb0ad90f539f09f3aaf262e1eb`; GitHub Actions run [#476](https://github.com/1topstarai/entamilnadu/actions/runs/49519566268) completed with failure in `pnpm test:my-connect` at the source assertion on line 143. All other jobs passed: storefront PostgreSQL, My Connect PostgreSQL and BACC. TypeScript and Next production build did not run because the build job stopped at the failing test.
- Root cause: the test's regex literal was double-escaped (`\\\\(`), so it searched for a literal backslash before `(` rather than the two helper call sites. The runtime implementation's `isCurrentOutgoingCall(callId)` predicate and both call sites were intact. Corrected the regex to match the actual source call syntax; the assertion still requires at least two call sites.
- Exact targeted command: `pnpm test:my-connect`. No local checkout/dependency runner is available in this execution, so this correction awaits CI. No local test, TypeScript, production build or browser acceptance is claimed.
- W03 B07.02 remains advanced, not complete. The call-control UI still does not create an `RTCPeerConnection`; signed offer/answer/ICE schemas and consent checks are preparation only. No TURN credential provider, media, chat/history, file/screen sharing, production migration or two-account browser test is verified. W01–W07 remain active; feature gates OFF; no deployment.


## 2026-12-15 — W03 inbox acknowledgment integrity
- Hardened the existing My Connect inbox consumer: verify envelope signature, sender/recipient, registered fingerprint, freshness and replay guard; parse the strict body schema; only then acknowledge that exact verified subset. Malformed/unverifiable/unsupported rows remain unacknowledged and expire under the existing two-minute database cap.
- Replay state is committed only after successful acknowledgment. Added regression assertions in `pnpm test:my-connect`. This closes an inbox data-loss path without changing routes, schema, migrations, identity, or feature flags.
- W03 B07.01/B07.02 advanced, not complete. No RTCPeerConnection/ICE/TURN/media or browser two-account acceptance is claimed.


## 2026-12-15 — W04 single canonical MCP transport

- Audited both `/mcp` and `/api/mcp`. The documented UI and API contract use `/api/mcp`; the old `/mcp` route had a separate static tool-ID environment allowlist, a separate bearer-token/origin configuration, and duplicate JSON-RPC execution logic.
- Replaced the old handler with a compatibility-only HTTP 308 redirect to `/api/mcp`, behind the same central `instantApps` + `publicToolMcp` gates and Redis availability. A lower alias quota limits repeated redirect requests. The canonical endpoint remains the only place that parses MCP, exposes the deterministic shared registry and enforces its protocol/body/quota policy.
- Extended `scripts/test-public-tools.ts` to assert the alias gate, redirect target, alias quota and absence of a duplicate registry/execution implementation. W04/B05.03 architecture is consolidated; this is not full MCP production acceptance.
- The MCP feature flag remains default OFF. Redis configuration, external MCP-client interoperability, production abuse testing and browser validation remain pending. No migration, feature activation or Vercel deployment.



## 2026-12-15 — W04 MCP alias redirect semantics and CI regression repair

- CI #479 identified one failed assertion in `pnpm test:public-tools`: the regression expected a literal `status:308`, while the source used `Response.redirect(...,308)`. The implementation's redirect was valid; the assertion targeted the wrong syntax.
- Corrected the source contract to check the actual redirect API. GET/OPTIONS use 308; POST uses 307 so MCP request bodies and methods are preserved when clients follow the alias. The alias remains gated, rate-limited and non-executing.
- CI #479: catalog, artifacts, CSV, Desktop, vault, identity, My Connect, private MCP, AI Engine, feature, storefront PostgreSQL, My Connect PostgreSQL and BACC checks passed. The public-tools assertion failed before account tests, TypeScript and Next production build; those steps are not accepted for #479.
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

## 2026-12-15 — W01 Chrome acceptance and W02 unified execution

- W01 B01.10, B03.01–03 and B06.02 advanced. Chrome passed keyboard recovery, password rotation preserving documents, storage-event fallback, native persisted back navigation and five-minute idle expiry (300007.4 ms).
- W02 B01.08 and B04.01–02, B04.09–14 advanced as a group. One bilingual prompt connects prepared browser-native, GGUF and WASM adapters with private local-first policy and separate consented Cloud streaming. Shared remains blocked. GGUF output waits for renewed approval. The Cloud API now requires expectedAccountId and rejects switched accounts before consuming quota or contacting a provider.
- Base a609140 passed all four CI jobs. Local Chrome Model Manager passed fixture install/removal, AUTO, Offline cancellation, Shared blocking, consent resets and Cloud SSE. Both browser suites run in CI, with long idle and native history checks opt-in. Local AI engine/native/WASM/GGUF/Cloud, Desktop storage/identity/vault, account document, chat isolation, feature policy, TypeScript and production build (576 pages) passed. New commit CI pending.
- No IDs closed. Live Supabase and provider credentials, genuine device storage pressure, cross-browser and assistive technology acceptance, physical-device recovery, approved real model execution, ONNX and W06 signed Shared remain outstanding. No preview or deployment settings changed.

## 2026-12-15 — W02 model storage and revocation

B01.08 and B04.09–14 advanced as a group, no ID closed. Model Manager now lists approved cache sizes, cleans up retired account files after reconfirming the catalogue, serializes cooperating Cache Storage writers across tabs and rolls back unapproved downloads. GGUF supports selected-file removal and verified reuse of cached blobs with separate consent. Browser-wide GGUF files remain separate from account storage. No flag changes.

All four CI jobs passed at ac56bd9. Local AI Engine, Chrome Model Manager, GGUF, native, Cloud, WASM, feature policy, strict TypeScript and Next production build (576 pages) passed. Browser coverage includes actual cross-tab lock contention, revocation during install, reapproval before cleanup, another account's cache, corrupt GGUF rejection and selective removal using Wllama storage. No real model generation or provider acceptance claimed. New CI pending.

Next focus on approved model execution and ONNX support with explicit tokenizer and manifest contracts. Do not treat arbitrary artifacts as executable. Live provider and device acceptance and W06 signed Shared remain open.

## 2026-12-15 — W02 approved ONNX execution

B01.08, B04.01–02 and B04.09–14 advanced as a group. No IDs closed. Model Manager uses the existing approval, verified cache, local routing and cancellation paths for a versioned UTF-8 byte decoder. The WASM, ONNX and GGUF execution checks now require matching account identity and the external WASM gate on the server. Generic artifacts remain inert. See BROWSER-MODEL-MANAGER.md for tensor requirements, bounds and upgrade order.

Base 8819c6a CI passed. Local AI Engine, WASM ABI, native, Cloud, GGUF, feature policy, Chrome Model Manager, Chrome ONNX and TypeScript passed. The real ONNX Runtime Web worker generated Tamil text from a deterministic test graph. Tests cover denied execution, account mismatch, byte limits, cancellation, malformed graphs, invalid UTF-8, missing EOS and revocation before publication. Embedded PostgreSQL passed fresh schema and repeated migration checks. Next built 576 pages. Local production HTTP smoke returned 200 and correct MIME types for the worker and all three runtime files. New CI pending.

No deployment, gate change, production model approval or live migration. Real trained-model quality, device resource acceptance and live Supabase checks remain open. Existing databases need reviewed manual model-catalogue-onnx.sql after the GGUF migration. Next prioritize approved trained-model compatibility and device acceptance, then independent W03–W04 work. Shared still requires W06.

## 2026-12-15 — Trained ONNX compatibility and scoped Tamil text statistics

- W02 B01.08 and B04.09–14 advanced. The byte decoder accepts int32/int64 token IDs, optional attention and position tensors, symbolic batch size and final-token logits. Chrome ran the trained multiclass perceptron through Model Manager and generated ten correct Tamil digits on prefixed prompts. This tests export and runtime compatibility on a narrow task. It does not validate general language generation or a production checkpoint.
- W03 B03.11 advanced. Aggregate-only document consent is the default. Selection and permission changes clear consent. Owner, key, epoch, selection, total byte limit, expiry and revocation protect local analysis. The separate full-read option remains available.
- W04 B02.01–11 tool group and B04.03 advanced. Instant Tools, public REST and both public MCP versions use the same text statistics calculation as the isolated local broker. Only explicit public text can enter the public contract.
- All four CI jobs at f96dd95 passed. Local Chrome ONNX and Desktop suites, AI Engine, account documents, Desktop tool policy, private MCP, public REST/MCP including SSE, catalogue validation (540 entries), strict TypeScript and production build (576 pages) passed. The Chrome consent test observed no network requests. New commit CI pending.
- No IDs closed. Live two-account acceptance, real trained production model evaluation, external MCP interoperability and W06 Shared approval remain open. No migration, feature activation or deployment. Next prioritize My Connect browser interoperability and independent Tamil tool workflows.

## 2026-12-16 — My Connect direct text and Tamil Docs review

W03 B07.01, B07.02 and B07.04 and W04 B02.10 advanced. No ID closed. The verified inbox now binds a direct text offer and answer to the accepted account, call, direction and signing fingerprint. Both sides explicitly opt in after call consent. NEXT_PUBLIC_MY_CONNECT_TEXT_PREVIEW defaults off and only the test bundle opts in. No account feature gate, migration or deployment changed.

Tamil Docs and received message copies share local NFC, digit conversion, duplicate-line removal, trimming and counts. Preview or discard before applying changes. Saving a received copy creates a new encrypted recipient document. Message history stays in memory, clears at disconnect and is never automatically saved.

All four CI jobs at 304aca1 passed. Both Chrome to Chrome and Chrome to Edge passed on one machine using isolated profiles, real P-256 identities, WebRTC data channels and encrypted IndexedDB, with a simulated registry and signaling queue. Coverage includes rejection, altered-offer exclusion, separate consent, UTF-8 limits, bidirectional Tamil text, ciphertext-backed document save, account isolation, lock teardown, preview discard and editor persistence. My Connect, account document, private MCP and public tool regressions passed. Next production build generated 576 pages. A concurrent TypeScript check hit transient missing generated files during Next regeneration. The standalone rerun after build passed.

New commit CI pending. Next verify live Supabase signaling, physical devices and NAT traversal before wider acceptance. TURN, audio/video, file and screen sharing, and encrypted history remain open. Continue unblocked Tamil application workflows.

### 2026-12-16 · Selected My Connect history and Tamil Docs excerpts

W03 B07.03/B07.04 and W04 B02.10 advanced, none closed. The disabled direct text preview now supports selecting messages, freezing a timestamped transcript for review, discarding it or saving a fresh encrypted account document. Incoming messages cannot silently expand a pending copy. Tamil Docs supports the reverse path through a revision-checked local picker, selected excerpt, optional transformations, draft staging and separate Send action. No automatic history, deployment, migration or gate change.

Previous push CI passed for 65df162. Local npm scripts test:my-connect, typecheck, test:connect-browser (Chrome to Chrome and Chrome to Edge with CONNECT_EDGE=1) and build passed, 576/576 pages. Real browser profiles exercised discard, no send on staging, snapshot isolation, encrypted save, lock with a document open and editor round trip using a mock signaling relay. Live two-account signaling, cross-network connectivity and file/screen sharing remain open.

### 2026-12-16 · Consent-controlled Tamil text files

W03 B07.03/B07.04 and W04 B02.10 advanced, none closed. The disabled preview now requires matching v2 peers. Both sides review small UTF-8 .txt files (12 KiB limit). An explicit offer shares metadata, acceptance releases the body, and verification precedes receipt. Recipients can discard or review and explicitly save a new encrypted Tamil Docs copy. One pending transfer per session with 60-second stage timeouts. No activation, migration or deployment.

9ea5384 push CI passed. Local test:my-connect passed including malformed UTF-8, extension, size, unsolicited body, truncation and hash mismatch checks. Both Chrome to Chrome and Chrome to Edge test:connect-browser passed decline, acceptance, no automatic save, encrypted round trip above the normal message limit and signaling separation using the simulated relay. Typecheck and production build passed (576 pages). Live account and cross-network checks, screen sharing and broader file support remain open.

### 2026-12-16 · Review local imports before saving or offering text

W04 B02.10 and W03 B07.03/B07.04 advanced, none closed. Tamil Docs now stages TXT, versioned JSON backups and DOCX locally before opening a new draft. Discard leaves the editor intact. Imports reject malformed UTF-8 and reuse fresh IDs and normal autosave. DOCX body extraction preserves blank paragraphs, tabs and breaks while skipping deleted and explicitly hidden runs. Plain text extraction is lossy and does not guarantee removal of sensitive content. Review the text before sharing.

In the disabled My Connect preview, select and transform extracted text locally before preparing shared.txt (12 KiB maximum). Original filenames, archive bytes and JSON metadata stay local. Offer, acceptance and save remain separate actions. No gate change, migration or deployment.

53c5298 push CI passed. Local test:my-connect, test:account-documents, typecheck and build (576 pages) passed. The first browser test checked too early. After changing the harness to poll decrypted persisted records, test:connect-browser passed Chrome to Chrome and Chrome to Edge with simulated signaling, including selective DOCX sharing, invalid UTF-8 rejection, discard, encrypted autosave and distinct IDs after JSON restore. Live signaling, cross-network acceptance and full Word formatting remain unverified.

### 2026-12-16 · Selective recovery of encrypted Tamil Docs

W01 B03.02/B01.10 and W04 B02.10 advanced, none closed. Vault Settings authenticates the document archive or document component of a complete backup, checks local IDs without decrypting unrelated records, and lists titles and revisions. Missing records are preselected. Existing IDs require opt-in plus individual selection to create separate copies with new IDs and revision zero. The original and any concurrent edits remain intact. Unknown or repeated IDs fail. A new collision aborts the entire create-only transaction. Lock drops the preview. Complete workspace restore restrictions remain unchanged.

Previous c580e7a CI passed. Local test:account-documents, test:desktop-vault, test:desktop-storage, test:desktop-browser (Chrome), typecheck and production build (576 pages) passed. Tests covered mixed selection, concurrent conflict rollback, copy consent and revocation, single use, and cross-tab lock clearing the preview. Physical-device recovery and live two-account acceptance remain pending. No activation, migration or deployment.

### 2026-12-16 — Integration batch 1: revision-scoped private MCP

W01/B03.02, W03/B03.11, W04/B02.10 and W07/B06.03 advanced together; no backlog ID closed. Base c2f90c4 CI #492 passed. Reused accountDocumentStorage rather than creating another store. A private grant now binds selected IDs to their displayed revisions. The scoped read checks the requested records in one IndexedDB snapshot before decrypting; missing or changed revisions revoke consent and reject the whole request. A selective recovery copy with a fresh ID cannot silently enter an existing grant. The local protocol rechecks consent after a tool resolves to prevent publication after revocation. The bilingual panel refreshes the revision list, requires new selection and confirmation, clears decrypted metadata on lock/visibility/freeze/pagehide, and never restores grant on return.

Local private MCP, account document, desktop vault/storage/identity, chat account isolation, My Connect, public tools, AI engine/native/WASM/Cloud/GGUF, feature policy, account Shop/POS/storefront, district feed and catalogue tests passed using the installed tsx loader. Next production build passed (576/576 pages). The new browser regression covers cross-tab edit before/after grant, refresh, re-consent, pagehide/pageshow and zero network requests. It could not execute locally because Chrome/Chromium was missing and Playwright's browser download returned 403. Its existing CI job remains required. No live credentials or production migration, enablement, deployment or external MCP acceptance; unchanged AI behavior was regression-tested, not extended.

### 2026-12-16 · Tamil review across private documents and AI prompts

W01 B01.10/B03.02, W02 B04.10/B04.11, W03 B03.11 and W04 B02.10/B02.11 advanced. No ID closed. Reused the latest Tamil classifier with a shared lookup and streaming category totals per document. Local review adds bilingual filters, paged frequencies and consonant-vowel components in Tamil Docs, imports, My Connect and AI prompts. Applying a prompt transformation resets Cloud consent. Account, mode and feature changes clear inference state. Malformed routing policy inputs fail closed.

A separate private MCP permission returns only five aggregate Tamil counts over approved encrypted revisions. Other permissions cannot call it. The local review table stays outside MCP. Existing expiry, aggregate size, revision checks, vault lock, confirmation and visibility controls apply.

Push CI passed for 86c0d30 and synced base 23cf995. Initial typecheck and Connect browser tests caught a label collision, fixed before successful reruns. Passed locally via npm scripts test:private-mcp, test:public-tools, test:account-documents, test:ai-engine, test:ai-cloud, test:my-connect, test:desktop-browser, test:ai-browser, test:connect-browser (Chrome to Chrome and Chrome to Edge), typecheck and build (576/576 pages). Mocked signaling and inference do not verify live providers, physical devices, live accounts or external MCP clients. No deployment, migration or feature gate changes.

### 2026-12-16 · Approved offline inference with encrypted Tamil Docs

W02 B04.10, B04.12 and B04.13, W03 B03.11 and B07.04, and W04 B02.10 advanced. No ID closed. AUTO and Offline reuse the same revision-checked Tamil Docs picker as My Connect, with the active runner's character and UTF-8 limits. Staging an excerpt leaves execution as a separate action. A local result can be reviewed and saved as a new encrypted Tamil Docs record. That record can be selected separately in existing My Connect and private MCP workflows. Vault lock clears the draft and result and cancels pending storage. Cloud has no document picker or result save control in this workflow.

WASM and ONNX startup now closes the candidate worker when post-compile approval fails. Active approval and execution share cancellation with the worker lifetime. Page hide and freeze tear down workers. Existing catalogue approval and byte verification still apply.

All four CI jobs for 69bde77 passed. Local TypeScript, production build (576 pages), AI Engine, WASM, real Chrome ONNX Runtime Web, AI browser, My Connect browser and private MCP tests passed. The Model Manager browser harness uses a mock worker and simulated approvals to test a revoked startup, encrypted save and explicit MCP selection. The initial MCP browser assertion miscounted one Tamil category and passed after correcting the expected totals. Live providers, models and accounts remain outside the test evidence. No Vercel deployment or feature activation.

### Read-only production model acceptance

Run `npm run test:ai-onnx` without configuration to exercise the trained ONNX fixture through Model Manager and encrypted Tamil Docs. Chrome runs the actual ONNX Runtime Web worker. The test inspects the stored ciphertext and then unlocks the vault to verify the documents.

For production acceptance, supply all of the following to the same command.

| Environment variable | Value |
| --- | --- |
| ENTAMILNADU_ACCEPTANCE_ORIGIN | Exact HTTPS origin serving the deployed catalogue |
| ENTAMILNADU_ACCEPTANCE_SESSION | Path to Playwright storage state for an authorized test account. Keep the file outside the repository. |
| ENTAMILNADU_ACCEPTANCE_ACCOUNT | UUID of that account |
| ENTAMILNADU_ACCEPTANCE_MODEL | ID approved for execution |
| ENTAMILNADU_ACCEPTANCE_REVISION | Exact approved revision |
| ENTAMILNADU_ACCEPTANCE_PROMPT | Optional synthetic test prompt. Defaults to digit 0. |
| ENTAMILNADU_ACCEPTANCE_EXPECTED | Expected literal fragment in the decoded output |

The live path reads the execution catalogue with the supplied session. The model must match both identifiers and use a supported ONNX, GGUF or WASM ABI format. Model Manager rechecks approval while downloading, loading and executing. The isolated browser profile receives only the matching public artifact manifest and creates a disposable encrypted document vault. Session cookies stay in the API request context. Use synthetic prompts and keep the authentication state out of logs and Git. No production record is written.

### 2026-12-16 · Real runtime and encrypted Tamil Docs acceptance

W02 B04.12/B04.13 and W04 B02.10 advanced. Production model acceptance remains open. The documented production origin returned HTTP 404 for the execution catalogue, and this checkout had no authorized production session or pinned approved revision. No approval, credentials or feature settings were changed.

CI for d8d8aab passed. Local test:ai-onnx and test:ai-browser passed. The real ONNX Chrome suite now verifies reviewed excerpt staging, generation, explicit encrypted save, ciphertext inspection and document recovery after unlocking. A first test run attempted to fill a prompt after model revocation had removed it. The corrected test passed. Next production build passed with type checks and 576 pages.

### 2026-12-16 · Reviewed Tamil Docs export and Word round trip

W04 B02.10 advanced. The editor stages either the entire draft or a selected excerpt before TXT, HTML, JSON, DOCX or Print / PDF. A separate confirmation releases the unencrypted copy. Edits invalidate the preview and the account vault is checked again before download. Selection JSON uses a fresh ID and a generic title by default. HTML and print treat the content as text. DOCX preserves Tamil text, tabs, and leading, trailing, or repeated line breaks within the 30,000 UTF-16 unit import limit.

CI for 9c0107c passed. The documented live model execution catalogue again returned HTTP 404, so approved production model acceptance is still blocked. Chrome to Chrome and Chrome to Edge browser suites passed with mocked signaling and print handoff. The regressions exercised selected JSON, escaped HTML, actual DOCX download and re-import, preview invalidation, discard and vault-lock export denial. Account documents, My Connect and TypeScript tests also passed. Physical printer and PDF output were outside the test evidence.

The local production build passed with 576 pages.

### 2026-12-16 · Local speech controls for encrypted Tamil Docs

W04 B02.10 and W01 B01.10 advanced. Encrypted documents require browser-confirmed on-device Tamil recognition and a local Tamil synthesis voice. Missing support shows a bilingual status. Standalone documents retain consent before browser speech services can receive audio or text. Lock, tab hiding, freeze, page exit and feature disable stop pending checks and active speech. Separate React keys prevent duplicated voice controls after switching documents.

CI for 3abf561 passed. GitHub listed no open pull requests targeting main. Local Chrome to Chrome and Chrome to Edge passed with simulated speech APIs, including remote-only rejection, on-device recognition, final transcript delivery, read-aloud cancellation, and denial after vault lock. Desktop Chrome regression and TypeScript passed. Physical Tamil voice and microphone support remain unverified. The root AI handoff was refreshed and generated Next.js and TypeScript files are ignored. No Vercel deployment or feature activation.

Final local production build passed with 576 pages.

### 2026-12-16 · Private POS tender reconciliation and close history

W05 B03.05 is complete for local encrypted account-Shop storage, ledger, inventory, checkout/refund, billing, GST draft, reporting, customer/supplier and backup workflows. Browser and unit acceptance results are recorded in the 2026-12-17 batch note. B03.12 and B03.06–10 remain open for broader POS reuse, storefront, organization, payment and live-device acceptance. The close-out groups paid movements by cash, UPI and bank with separate inflows and outflows. Cash alone determines expected drawer balance. These are ledger figures and establish no external payment settlement.

556120f CI failed in the Connect browser suite because the speech regression read the editor before React committed a transcript. The assertion now waits for the rendered value. The other base CI jobs passed. Local POS, account Shop and storefront regressions and TypeScript passed. The Chrome browser validated stale close denial and immutable history through the normal reconciliation component, with a test persistence adapter. The POS storage suite verified encrypted persistence and backup. No deployment, feature activation, live payment or migration.

Chrome to Edge passed the same browser regressions. The Windows storefront test passed after normalizing fixture line endings and targeting the outsider assertion. The production build passed with 576 pages.

### 2026-12-16 · Concurrent offline POS close-out

W05 B03.05/B03.12 advanced. POS reads the latest encrypted account ledger before recording a close. If ledger totals or counts changed for that date, it refreshes the ledger and asks for explicit review and a second save. If a compare-and-swap conflicts, it retries against the newest snapshot up to three attempts. An identical latest close for the same date reuses its saved ID. Other ledger records and the original close remain intact.

All four CI jobs for 1d5f683 passed. Local POS, account Shop, Connect browser and TypeScript passed. The new test:pos-browser suite passed with Chrome and Edge using two tabs in one isolated profile and real encrypted IndexedDB. Network access was disabled after loading the test app. It verified an offline sale, rejection of a stale close, one close after concurrent submissions, and isolation from a different account. Selector ambiguity was fixed in the test harness. Cross-device synchronization and live payment validation remain outside this acceptance. CI now runs the new browser test.

The local Next.js production build passed with 576 pages.

### 2026-12-16 · Private POS denomination tally

W05 B03.05/B03.12 advanced. Cashiers can enter individual note and coin counts or a single manual cash total. The tally is validated and summed in paise. It remains attached to reviewed figures when late ledger activity requires a second review, then travels with the encrypted close history and backup. Saved tally details also appear in the explicit plaintext close report. A repeated close with the same totals and tally can reuse the previous record. A different mix of denominations at the same total remains distinct. Older manual closes stay readable. No ledger posting or payment activation is involved.

CI for d096f33 passed. Local POS, account Shop, Connect browser and TypeScript passed. Chrome and Edge passed the offline two-tab POS workflow with real IndexedDB, including invalid tally rejection, late sale review, one identical concurrent close, vault re-unlock, reopened denominations and report download. Physical cashier-device acceptance remains open.

The local production build passed with 576 pages.

### 2026-12-16 · Private POS business-date variance review

W05 B03.05/B03.12 advanced. An inclusive business-date range defaults to seven dates ending today in Asia/Kolkata. The review uses the latest appended encrypted close per date, so a correction supersedes the earlier result for reporting while preserving both records. It shows shortage, overage and net paise totals, balanced and missing date counts, and links to the saved close. Exact integer aggregation preserves fractional rupee display. The optional unencrypted CSV requires confirmation and contains only the selected daily figures and revision counts. The review makes no ledger changes and is available offline.

CI for f2ce4fd passed. Local POS and TypeScript passed. Chrome and Edge passed the real IndexedDB POS regression for date filters, corrected dates, gaps, reopen and downloaded CSV. The first Chrome attempt hit an ambiguous selector for the missing-date count. The scoped selector passed on both browsers. The Connect browser regression also passed. Physical device acceptance remains open.

The local production build passed with 576 pages.

### 2026-12-16 · Private POS variance follow-up

W05 B03.05/B03.12 advanced. Cashiers can open a saved close with a nonzero variance and append a private note marked Needs investigation or Reviewed. Follow-ups refer to the exact close ID. The range view shows the latest status for the close it reports. New corrections keep their own review history. Notes stay in encrypted account storage and backups. The daily CSV contains the same numerical columns as before. Follow-ups do not change ledger, tender or close records.

The account write reloads and validates the latest encrypted Shop, retries compare-and-swap conflicts, and treats repetition of the same note ID and payload as idempotent. Local POS, account Shop, Chrome POS and Connect browser and TypeScript passed. The POS browser test exercised the actual offline Shop UI and verified encrypted note persistence, range status, immutable closes and unchanged CSV content. Physical device and multi-profile workflows remain open.

CI for e8cc270 passed. Edge passed the offline POS follow-up workflow and the production build generated 576 pages.

### 2026-12-16 · INR donations through PayU Hosted Checkout

B05.05/B05.06 advanced. The default-off donations feature now exposes INR checkout only when server-side merchant configuration is present. The server validates amount and donor fields, signs the PayU request, authenticates the callback and queries Verify Payment before showing a captured donation. A failed, pending or unverifiable response never shows confirmation. The browser hands payment entry to PayU. No merchant key, salt or deployed configuration was changed by this batch.

Sandbox configuration requires PAYU_DONATIONS_MODE=test, PAYU_DONATIONS_ORIGIN set to the exact test HTTPS origin, and the merchant's test PAYU_MERCHANT_KEY and PAYU_MERCHANT_SALT in server-side secrets. Enable donations only in the authorized test environment. The callback is /api/donations/callback on that origin. Exercise successful, cancelled, failed and pending test payments, and reconcile against the PayU dashboard before switching environments. See the [PayU Hosted Checkout go-live checklist](https://docs.payu.in/docs/payu-hosted-checkout-go-live-checklist) and [Verify Payment API](https://docs.payu.in/reference/verify_payment_api).

The app displays callback verification and uses PayU as the transaction record. A local donation ledger, asynchronous webhook reconciliation, foreign currency and international card acceptance remain open. Live activation remains deferred. Local test:payu passed with mocked PayU responses and Chrome form submission. The first browser run exposed incorrect encoding for Tamil names. Explicit UTF-8 fixed the regression. Feature flag regressions and TypeScript passed.

The local production build passed with 576 pages. No PayU sandbox or live transaction was attempted with merchant credentials. No Vercel deployment.

### 2026-12-16 · BharatAICompute Consortium naming

The public consortium and pilot onboarding now use BharatAICompute Consortium, with an invitation for institutions across India. The administration and node registration surfaces use the same name. The consortium remains proposed. Existing /bacc pages and /api/bacc endpoints keep their paths. The bacc database identifiers, signed agent contracts, signing configuration and role checks retain their identifiers for compatibility.

National rollout remains separate from the UI name. W06 still needs institution onboarding criteria, governance, runtime acceptance and an approved pilot. Follow the existing gates before any migration, routing activation or Vercel deployment.

Local TypeScript, the 576-page production build and all four agent signature tests passed. Build output verified the new name on onboarding, administration and node registration.

### 2026-12-16 · Resumable encrypted Desktop recovery

W01 B01.10/B03.02 advanced. Complete restore stages the encrypted document archive with the vault snapshot in one IndexedDB write. It keeps the vault locked until the document import and journal cleanup succeed. After interruption, unlocking with the recovery backup password retries the import from the staged archive. Matching rows from a prior committed import are accepted. Conflicting rows are preserved and block automatic recovery. Manual backup export and replacement are blocked while recovery is pending. A synchronously rejected document write aborts the whole document batch.

CI for e434150 passed. Local Desktop vault, storage, account documents, Chrome Desktop browser and TypeScript regressions passed. The Chrome suite used real IndexedDB with injected quota errors during document import and journal cleanup, recovering without the source file in a new session and without duplicate rows. Physical-device recovery and natural quota pressure are still open. Vault and document writes still use separate stores, with the encrypted journal covering interruption between them.

The production build passed with 576 pages. TypeScript passed again after clarifying the recovery message to preserve site data.

### 2026-12-16 · Desktop launcher and mobile keyboard focus

W01 B01.07/B01.10 advanced. The workspace uses a native modal Applications launcher. Focus enters search, Escape and Close restore the invoking header or dock button, and opening an app focuses its window even when it is already open. Focusing a control within a window preserves that control. At narrow widths only the foreground window participates in keyboard navigation. The existing window-switching shortcut remains available outside text and selection controls.

CI for 0f4bc77 passed. The new Desktop keyboard suite ran the production Desktop component in Chrome and Edge with simulated feature policy. It verified modal focus containment, app deduplication, focus restoration, mobile stacking, minimizing and dock reopen. The test is wired into GitHub CI. The first browser fixture required a process shim for standalone esbuild. The Chrome Desktop vault browser regression also passed. Physical mobile and screen-reader acceptance and live two-account Supabase remain open.

TypeScript and the local production build passed. The build generated 576 pages.

### 2026-12-16 · W05 variance follow-up status in date-range reports

The private POS variance report and explicitly confirmed CSV now show the latest follow-up status for each selected immutable close. Status ordering uses the follow-up timestamp, not array insertion order. Balanced closes are labeled separately; nonzero closes are marked unreviewed, investigate, or reviewed. CSV contains no note text, close IDs, cash tallies or customer data. The Tamil-first UI explains the plaintext fields before download.

CI for baseline 59bce5b passed (run 49859439337). The focused POS unit suite passed, including status timestamp ordering and private-note exclusion. Chrome POS regression passed with actual encrypted IndexedDB and verified pre/post-follow-up CSV status while confirming both private notes remain excluded. TypeScript and production build passed; 576 pages generated. External font fetches logged DNS failures in this network-restricted environment, but did not fail the build. New-commit CI remains pending. Physical cashier device and cross-profile acceptance remain open. No deployment or activation.

### 2026-12-16 · W05 encrypted physical inventory stocktake

Cashiers can enter partial physical counts for private Shop products, compare them with the ledger quantity, and save an append-only stocktake snapshot inside the encrypted account Shop. Each snapshot preserves product name, expected quantity, counted quantity, and variance. Blank rows are skipped; count values and per-record line counts are bounded. Unsaved counts participate in the Desktop pending-change guard. A later ledger change flags the prior expected quantity as stale without rewriting the historical count. Saving a count creates no transaction or inventory adjustment, so any discrepancy must be investigated and adjusted through an authorized ledger workflow.

The Shop unlock/backup validator now checks stocktake identities, dates, quantities, duplicate products and arithmetic. POS unit coverage passed for expected/physical variance, immutability, later ledger changes, duplicate IDs, corruption rejection, and encrypted persistence. Chrome and Edge POS browser workflows passed with actual IndexedDB; they verify stocktake validation, lock/unlock recovery, and no ledger mutation. TypeScript and production build passed; 576 pages generated. External font fetches logged DNS failures in this restricted network, but did not fail the build. Physical cashier-device and cross-profile acceptance remain open. No storefront availability is derived from private stock, no activation, and no Vercel deployment.

### 2026-12-17 · W05 encrypted stocktake variance follow-up

Discrepant physical stocktakes now support append-only follow-up events with Needs investigation or Reviewed status and a private note. Each event references the exact stocktake; latest status follows event timestamp. Identical retry IDs are idempotent; duplicate/conflicting IDs, missing references, and balanced counts are rejected. The workflow saves into the encrypted Shop and does not post or alter inventory/accounting entries. Unsaved review notes keep the Desktop pending-change guard active.

POS unit tests passed for idempotency, timestamp ordering, invalid references and no ledger mutation. The Chrome real-IndexedDB flow passed for investigation and reviewed notes, lock/unlock persistence, encrypted-at-rest note privacy, pending-change guard and unchanged ledger. TypeScript and production build passed; 576 pages generated. External font fetches logged DNS failures but did not fail the build. New-commit CI remains pending. Physical cashier-device acceptance remains open; no migration, feature enablement or Vercel deployment.

## 2026-12-17 — W04 spreadsheet export formula safety

Advanced W04 B02.04 without closing the broader local-tool audit. A shared CSV serializer now quotes cells and neutralizes formula-leading text after ASCII controls, whitespace and BOM. Both CSV utility exports and Excel workbook-to-CSV use it; CSV-to-XLSX continues importing those values as text. Added unit cases and a Chrome workflow regression for CSV sort/download, CSV-to-XLSX, XLSX-to-CSV, Tamil/comma/quote preservation, formula-looking cell handling and offline behavior. `npm.cmd run test:csv`, `npm.cmd run test:csv-browser`, and standalone `npm.cmd run typecheck` passed. `npm.cmd run build` passed with 576 pages; external font requests logged DNS failures but did not fail. CI for parent `b3bb008` passed (run 49873206882); commit CI pending. Continue remaining B02.04 tool audit and live device/format acceptance.

### 2026-12-17 — Six local CSV workflows

Expanded the production-component Chrome regression to exercise sorting, filtering, deduplication, column selection, transpose and multi-file merge with downloaded outputs. All six transformations passed, including Tamil and formula neutralization checks. CSV/XLSX conversions remain covered in the same suite. `npm.cmd run test:csv-browser`, `npm.cmd run test:csv`, and standalone `npm.cmd run typecheck` passed. Parent commit `2ff002c15e95232d7ba3bc3f547817ce474bc545` CI run 49877077562 passed. Browser and live application acceptance for remaining B02.04 areas remains open.

## 2026-12-17 — Shared formula-safe JSON-to-CSV export

W04 B02.04: the JSON array converter now calls the shared spreadsheet CSV serializer used by CSV and Excel exports. This standardizes quoting and neutralizes formula-like values preceded by control characters or BOM. Chrome regression verifies NUL/BOM-prefixed formula values, Tamil text containing a comma and no external requests. CSV unit/browser suites and standalone typecheck passed. Production build passed with 576 pages; remote font DNS failures were logged but nonfatal. Parent CI run 49879424525 passed; this commit's CI pending.

## 2026-12-17 — Ten QR/barcode tool acceptance cases

Advanced W04 B02.04. Added a Chrome browser suite for QR and barcode generator/scanner workflows: empty QR validation, Tamil/URL QR PNG export, capacity error, CODE128 and EAN13 success, invalid EAN13, QR-only and barcode-only format selection, no-code result, and unsupported browser handling. Scanner cases inject `BarcodeDetector` and a generated image fixture; they do not establish real camera or physical decoding quality. Ten cases passed with no outbound requests. `npm.cmd run test:code-tools-browser`, CSV unit regression, Desktop tool privacy policy test, standalone TypeScript and production build passed (576 pages). External font DNS failures did not fail the build. Edge could not launch locally under the current host process sandbox; test is verified in Chrome only. Physical-device and cross-browser acceptance remain open.
## 2026-12-17 — CSV browser merge test synchronization

CI run 49949196826 exposed a browser-test race: the multi-file merge case uploaded before React committed the `multiple` attribute after changing tool modes. The test now waits for the file input to match the merge mode. CSV browser suite, QR/barcode browser suite and standalone typecheck pass locally. The failure was confined to test synchronization; new commit CI pending.

## 2026-12-17 — Ten W01/W03 acceptance IDs

Closed ten distinct backlog IDs based on implementation and automated acceptance: B01.02, B01.03, B01.05, B01.06, B01.07, B01.08, B01.09, B01.10, B01.11 and B03.11. Expanded the real Chrome Desktop browser regression to cover pointer drag/resize cleanup, modal focus, mobile foreground behavior, launcher search/recent/pins, one Tamil Documents launcher, no duplicate Tools window, direct embedded chat, one composer and Tools button, mobile conversation sidebar, Tanglish and shared Tamil/English switching with persistence across reload. The local fixture adds only the layout CSS absent from its standalone Tailwind-free harness. Added policy regressions for unique app registry IDs, dedicated Model Manager/POS entries and their dependent feature gates. The desktop privacy-policy test now invokes `tsx` directly so `npm.cmd run test:desktop` works without a nested `pnpm` process.

`npm.cmd run test:desktop-keyboard`, `test:desktop`, `test:features`, `test:private-mcp`, `test:desktop-browser` and standalone `typecheck` passed. `npm.cmd run build` passed and generated 576 pages; remote font fetches logged nonfatal DNS failures. Baseline `d87e209` CI passed (run 49949631229); CI for this consolidated commit is pending. B01.01/.04 inventory and shared-registry contract, real two-account/device/browser accessibility acceptance, and network MCP transport remain open. All feature gates remain unchanged; no Vercel deployment.

## 2026-12-17 — Ten shared registry, AI, commerce and protocol IDs

Closed B01.01/.04, B03.05, B04.09–12, B05.03–04 and B06.01. Desktop app metadata now forms one auditable contract for stable IDs, route and source mapping, Tamil/English labels, category, auth requirement, execution surface, MCP exposure and declarative feature dependencies. `Desktop.tsx` uses the registry's common gate evaluator. Tests enforce unique stable IDs, source files and routes, nonempty bilingual labels, explicit security metadata, and correct guest/account and POS/model-manager gate behavior.

Existing shared AI-engine contracts, private-data policy, AUTO/Offline/Shared/Cloud routing, verified model catalogues and download/cache lifecycle, adapter runtimes and public/private MCP protections passed their focused test suites. Account Shop storage/backup tests, POS ledger/GST/reconciliation unit tests and offline Chrome POS browser flow passed. Baseline `ba6d850` CI passed (run 49954602356). This batch's TypeScript, regression tests and production build are to be completed before push; final CI must pass for B06.01. Production model quality/provider acceptance, Model Manager mobile layout, migration of all AI callers, external MCP clients, live payments and cashier device acceptance remain open. No feature activation or Vercel deployment.

## 2026-12-17 — W02 shared server gateway and W04 inventory

Closed B04.13, B04.14 and B02.01. Model Manager controls wrap on narrow screens, and `test:ai-browser` runs its lifecycle suite at a 375 px viewport. Chat and consented Model Manager inference share one server gateway over the Unified AI Engine route policy; focused tests enforce cancellation and reject direct provider calls from either route. Added `docs/TOOL-INVENTORY.json` with 540 AI prompt templates, all 207 Instant Tools and all 133 public execution contracts, recording per-entry implementation, tests, MCP readiness and deployment status. Counts are independent: 207 implemented Instant Tools, 140 tested Instant Tools, 133 MCP-ready contracts, zero deployed/verified. The schema check for AI prompt templates is reported separately from runtime quality.

Passed AI engine/Cloud/browser/native/WASM/GGUF/ONNX, inventory generation/check, public MCP, CSV unit/browser, QR/barcode browser, Desktop tool policy, TypeScript and production build (576 pages). Build logged nonfatal remote-font DNS failures under the restricted network. Baseline `f67c1d3` CI passed (run 49958028618); this batch's CI pending. Live production model/provider acceptance and broader B02.02–04/11 criteria remain open. No feature activation or Vercel deployment.

## 2026-12-17 — W02/W04 environmental calculator contracts

Added 10 distinct stateless environmental and energy calculators to the existing numeric tool engine: roof harvest, storm runoff, irrigation water, solar PV yield, panel count, cooling degree-days, evaporation loss, water heating energy, electricity cost and a user-factor carbon estimate. Reused the existing battery-runtime calculator to avoid a duplicate ID. All 10 additions have bilingual labels, run locally without network calls, appear in the Instant Tools weather category, and share the existing REST/MCP execution path. Percentage fields are bounded to 1–100 where a zero denominator would make the estimate invalid; numeric contract errors are normalized to `ToolInputError`. Weather and air-quality tools were assigned to the weather category, bringing it to 16 (target: 15).

The public-tool regression checks all 10 calculations and invalid percentage/zero-load cases. Inventory assertions verify 217 implemented Instant Tools, 143 public contracts, and 16 weather-category tools (target 15). `test:public-tools`, `test:environment-tools-browser` (Chrome), `test:tool-inventory` and standalone TypeScript passed. `npm.cmd run build` passed with 576 pages; restricted DNS failures for remote assets were nonfatal. Parent CI run 49968692721 passed; new-commit CI remains pending. This advances but does not close B02.02–04/B02.11: other category targets, duplicate/placeholder review, wider privacy auditing and real weather/air data acceptance remain open. No deployment or feature activation.

## 2026-12-17 — W02/W04 math category allocation

Added greatest-common-divisor and least-common-multiple calculators to the shared numeric tool engine. Both are stateless, bilingual, and available through the Instant Tools UI and existing public REST/MCP schemas. Input validation requires positive safe integers and caps operands at 10,000,000 so LCM results remain exactly representable. Contract tests cover correct values and invalid zero, fractional and oversized inputs; Chrome UI coverage verifies Tamil and English flows with no external requests. Inventory now records 219 implemented Instant Tools, 145 public execution contracts, 16 weather/environment tools and 20 math tools (math target met). Overall W01–W07 checklist: 68 numbered IDs, 23 complete and 45 open; 45 counts checklist IDs and includes blocked/live-acceptance work, not estimated effort.

`npm.cmd run test:public-tools`, `npm.cmd run test:environment-tools-browser`, `npm.cmd run test:tool-inventory`, `npm.cmd run typecheck` and `npm.cmd run build` passed; build generated 576 pages. Remote asset DNS failures were logged but nonfatal. Parent main CI run 49984019850 passed; new-commit CI is tracked after push. No feature activation or Vercel deployment.

## 2026-12-17 — W02/W04 education and science calculators

Added 10 stateless bilingual physics/chemistry calculators—density, molarity, voltage, kinetic energy, force, work, pressure, wave frequency, heat energy and pendulum period—to the shared numeric tool engine and public REST/MCP contracts. Category coverage moved from 6 to 16 education/science tools; its 20-tool B02.03 target remains four short. No backlog ID is closed by this partial allocation. The full numbered W01–W07 list remains 68 IDs, 23 complete and 45 open (including real-world and approval-gated work).

`npm.cmd run test:public-tools`, `npm.cmd run test:environment-tools-browser` (Chrome Tamil/English with no outbound requests), `npm.cmd run generate:tool-inventory`, `npm.cmd run test:tool-inventory`, and `npm.cmd run typecheck` passed. The production build passed and generated 576 pages; remote asset DNS failures were nonfatal. Parent CI run 49991357010 passed; this commit's CI is pending. No feature activation or Vercel deployment.

## 2026-12-17 — W02/W04 science and finance category targets

Added electrical power, electrical resistance, spring energy, and hydrostatic pressure estimators, completing the 20-tool education/science category. Added loan-to-value, debt-to-income, savings-rate and compound annual growth calculators, completing finance at 20. All eight are deterministic bilingual calculators using the shared Instant Tools, REST and MCP numeric execution contracts. Denominator and invalid-result cases fail closed. No B02 ID is closed because everyday (17/20), land/construction (19/20), health (0/10), and broader duplicate/privacy audits remain unfinished. The full checklist stays 68 IDs: 23 complete and 45 open.

`npm.cmd run test:public-tools`, the Chrome Tamil/English calculator UI regression (no outbound requests), inventory generation/check (777 entries: 540 AI, 237 Instant Tools, 163 contracts), standalone TypeScript and production build passed; build generated 576 pages. DNS errors fetching remote assets were nonfatal. Parent CI run 50030542211 passed. New-commit CI is pending. No feature activation or Vercel deployment.

## 2026-12-17 — W02/W04 everyday and construction allocations

Added a tip-per-person estimate, household cost per person per day, recipe cost per serving, and a stair stringer length geometry estimate. These are bilingual and use the shared numeric UI and public REST/MCP execution contracts. Count denominators are bounded positive integers; tip percentage is limited to 0–100. The stair calculation is a right-triangle length estimate only, not a structural design check. Everyday allocation is now 20/20; combined land/construction is 20/20. B02.03 remains open for health (0/10) and the other broader acceptance criteria. No backlog ID is closed; the W01–W07 checklist remains 68 IDs, 23 complete and 45 open.

Inventory is 781 records: 540 AI templates, 241 Instant Tools, 167 public execution contracts. `npm.cmd run test:public-tools`, the Chrome Tamil/English numeric UI regression (no outbound requests), `test:tool-inventory`, standalone TypeScript, and the 576-page production build passed. Build logged nonfatal remote asset DNS errors. Parent CI run 50047450913 passed; current commit CI is pending. No feature activation or Vercel deployment.

## 2026-12-17 — B02.03 category targets and local health tools

Added ten bilingual, deterministic health measurements to the Instant Tools numeric engine: BMI, waist-to-height ratio, age-based heart-rate estimate, user-selected heart-rate estimate, pace-based race finish-time estimate, self-set activity-goal progress, self-set hydration-goal progress, pulse average, weight-change rate and logged-sleep average. The UI labels results informational, on-device, and not medical diagnosis/treatment guidance. Inputs have bounded and cross-field validation. Health data remains excluded from public REST/MCP execution. Chrome coverage runs all ten workflows, checks the Tamil and English disclaimers, and asserts zero outbound requests.

All B02.03 category allocations now meet their targets. `docs/TOOL-INVENTORY.json` records 540 AI templates, 251 implemented Instant Tools, 150 tested tools, 167 public execution contracts and zero deployed/verified tools. W01–W07 checklist count: 68 total, 24 complete, 44 open. B02.02, B02.04 and B02.11 remain open for placeholder, duplicate and privacy audits. `test:public-tools`, `test:environment-tools-browser`, `test:tool-inventory`, standalone TypeScript and `npm.cmd run build` passed. The build generated 576 pages and logged two nonfatal remote asset DNS errors. New commit CI passed in run 50065835910; no deployment or feature activation.

## 2026-12-17 — B02.02 duplicate catalogue review (partial)

The Instant Tools review found that health running pace exactly duplicated the existing pace calculator. Replaced its inputs and output with a race finish-time estimate from training pace and race distance, keeping the stable local-only tool ID and the ten-tool health category. The regenerated inventory confirms 251 implemented Instant Tools and zero prompt-fallback entries. Tests now enforce unique normalized titles and IDs plus complete UI/function implementation mapping. A semantic overlap review across the remaining catalogue has not been completed, so B02.02 remains open.

`npm.cmd run test:public-tools`, `npm.cmd run test:environment-tools-browser` (all ten local-only health workflows), `npm.cmd run test:tool-inventory`, `npm.cmd run typecheck` and `npm.cmd run build` passed. The build generated 576 pages; two remote asset DNS failures were nonfatal. Baseline `1b98567` CI passed (run 50065835910); current commit CI will be checked after push. The checklist remains 68 total / 24 complete / 44 open. No Vercel deployment or feature activation.

## 2026-12-17 — B02.02 Instant Tools overlap audit

Completed B02.02 after auditing all 251 Instant Tools. The exact running-pace duplicate was already replaced by a race finish-time estimate. Added a numeric formula/output-unit audit with a reviewed allowlist for four repeated formula families whose inputs represent distinct domains: plot coverage/germination/attendance, print cost/crop revenue, grain moisture/harvest loss, and speech duration/pump duration. Repeated implementations in unit conversions and GST are intentionally parameterized variants with distinct stable IDs. The inventory also enforces unique normalized IDs and titles, complete implementation mapping and no prompt fallbacks. Tools Hub results display text labels as accessible button names; icons remain decorative to assistive technology.

`npm.cmd run test:tool-inventory`, `npm.cmd run test:public-tools`, `npm.cmd run test:environment-tools-browser`, `npm.cmd run typecheck` and `npm.cmd run build` passed. Build generated 576 pages; two external asset DNS failures were nonfatal. Parent `eee15df` CI passed (run 50077504101); current commit CI will be checked after push. The numbered W01–W07 checklist is 68 total / 25 complete / 43 open. B02.04 and B02.11 remain open. No Vercel deployment or feature activation.

## 2026-12-18 — B02.04 local tools functionality and privacy audit

Added `test:local-tools-browser` to CI. Chrome now verifies PDF metadata read/edit/download, image metadata and grayscale conversion/download, Tic Tac Toe and Falling Blocks, and weather, air-quality and currency workflows. Local PDF/image/game workflows assert no outbound requests; declared provider requests alone are stubbed, with unexpected requests rejected. Together with the existing numeric, CSV/XLSX and QR/barcode suites this completes the ten-domain B02.04 audit. `npm.cmd run test:local-tools-browser`, `test:environment-tools-browser`, `test:csv`, `test:csv-browser`, `test:code-tools-browser`, `test:public-tools`, `test:tool-inventory` and `typecheck` passed. B02.11 remains open. New-fork CI is pending after push. No deployment or feature activation.

## 2026-12-18 — W05 Open API provider gateway and provider review

Moved browser weather, air-quality and currency requests through `GET /api/open-data`. The server accepts a finite operation catalogue only, validates exact query keys and provider response shapes, bounds city/coordinate input and upstream bytes, rounds coordinates for cache reuse, blocks redirects, enforces a five-second upstream timeout, caches responses, and returns provider/retrieval/cache headers. Durable Upstash quota is required; the caller address is HMAC-SHA-256 keyed with the Redis token before quota storage, and the UI discloses provider data transfer in Tamil and English. Local Chrome browser tests assert the browser calls only the gateway. `test:open-api`, `test:local-tools-browser`, standalone TypeScript and production build (576 pages) passed; two external font DNS failures were nonfatal. Live Redis/upstream acceptance is not claimed.

Completed B05.02 evaluation of Open-Meteo, Frankfurter, OSM Nominatim and India OGD in `docs/OPEN-API-PROVIDER-REVIEW.md`. Open-Meteo's free API is non-commercial; paid customer endpoints require a commercial plan. Frankfurter rates are daily references with per-source terms and no SLA. Public Nominatim is limited to at most one request/second for the whole app, bans autocomplete and requires identifiable client attribution; it is not integrated. Government Open Data License-India supports eligible dataset reuse, but API, freshness and terms require a per-dataset check. B05.01 advances but stays open pending live Redis/upstream and license eligibility. This local batch's CI is unrun because the GitHub credential for the new fork returns 403; current fork `main` is still `8947ad5`. The local branch has two unpushed commits, and local backlog count is 27/68 complete / 41 open. No deployment or feature activation.

## 2026-12-18 — B02.05 calendar regression advancement


## 2026-12-18 — B02.05 eclipse regression advancement (local; push blocked)

Extended `scripts/test-tamil-calendar.ts` to cover eclipse results for two query dates: returned solar/lunar events must follow the query date, solar contact ordering and obscuration bounds are checked, lunar phase windows must straddle peak, peak altitude stays within physical bounds, and the local-visibility estimate's five-minute sampling/terrain-weather limitation remains explicit. Invalid dates and observer bounds are rejected. `npm.cmd run test:calendar`, `npm.cmd run typecheck` and `git diff --check` passed. This is structural coverage only, not primary-source eclipse visibility validation. GitHub CI and push were unavailable because network DNS could not resolve `api.github.com`/`github.com`; no commit was created, and the working tree therefore remains dirty. Do not count this as merged or as a new remote SHA. No Vercel deployment.

## 2026-12-18 — B02.05 sourced Tamil Nadu 2026 public holidays

Added a bilingual 2026 holiday dataset transcribed from Tamil Nadu Government Gazette G.O. Ms. No. 708, including the official Tamil annexure. The calendar presents a matching holiday on its date, links to the Gazette, scopes the notice to state government offices/banks, and labels the annual accounts closing as applicable only to commercial and co-operative banks. No festival candidate or unverified year is presented as a confirmed public holiday. Regression checks enforce all 24 unique dates, the bank-only entry, representative English/Tamil labels, and absence outside 2026. `npm.cmd run test:calendar`, `npm.cmd run typecheck`, and `npm.cmd run build` (576 static pages) passed; the build logged nonfatal DNS errors fetching remote assets. B02.05 remains open for Panchanga convention and astronomy reference validation. Source: https://stationeryprinting.tn.gov.in/extraordinary/2025/721_Ex_II_1_2025.pdf. No deployment.

## 2026-12-18 — Partial-ID priority audit and B02.05 browser acceptance

Corrected the partial-ID inventory: B04.09–12 were already complete, while B03.10, B04.03, and B05.05–06 had been omitted. The corrected 21 open partial IDs are listed and ordered in `EN-TAMILNADU-AI-HANDOFF.md`, with unavailable live credentials/devices/approvals separated from local work. Extended the CI-wired Chrome local-tools suite to verify the 2026 Tamil Nadu Gazette holiday card in English and Tamil, source link, bank-only qualification, stated scope, and year boundary. The first run exposed only an overly strict test locator for the combined holiday/applicability row; the corrected browser suite passed. No backlog ID was closed. No Vercel deployment.

## 2026-12-18 — W01 account-switch browser regression

Extended `scripts/test-desktop-browser.mjs` against the production account hook and Vault Settings UI. Chrome now checks A → B on bfcache resume, an active Supabase `SIGNED_IN` switch B → A, the account-specific vault setup/unlock states, and that sign-out returns to Guest. `npm.cmd run test:desktop-browser` passed with simulated identity replies and real browser IndexedDB. B03.01–02 remain open for real two-account Supabase sessions, mobile/screen-reader use and natural storage pressure. No feature changes or deployment.

## 2026-12-18 — W05 public storefront projection allowlist

Added runtime projection functions for the anonymous public storefront profile and catalog. The API now serializes only named public fields and drops malformed rows; organization/owner IDs, billing fields, private inventory identifiers, supplier/cost/stock fields, and arbitrary attached properties do not cross the public route. All route responses remain no-store. `npm.cmd run test:storefront` injects sensitive fields into fixture rows and verifies the exact output allowlist plus malformed profile/item rejection. Standalone TypeScript passed. B03.09 advances but remains open for real tenant/RLS checks, public API browser acceptance and storefront/POS reconciliation. No deployment.

## 2026-12-18 — B03.09 public/private boundary closure

Added regression coverage that the public storefront route never accesses the private vault, validates its independent server-side gate, and cannot disable private Our Shop when public storefront access is off. Existing public projection tests inject sensitive fields, assert the exact allowlist, and reject malformed rows. `node_modules/.bin/tsx scripts/test-storefront-orders.ts`, `node_modules/.bin/tsx scripts/test-feature-flags.ts`, standalone `tsc --noEmit`, and `git diff --check` passed. B03.09 is closed at repository acceptance. Paid entitlement expiry remains B03.08; tenant/RLS and live-browser acceptance remain open under adjacent IDs. No feature activation or deployment.

## 2026-12-18 — B03.12 encrypted offline POS acceptance

Closed B03.12 at the repository acceptance level. `node_modules/.bin/tsx scripts/test-pos.ts` and `scripts/test-account-shop-storage.ts` passed. `node scripts/test-pos-browser.mjs` passed in Chrome using real IndexedDB while offline, covering denomination tally, encrypted stocktake/follow-up, reports, date-range variance review, private-note exclusion, cross-tab sale, stale review, concurrent close deduplication and account isolation. Failed checkouts preserve the ledger; external payment settlement is never inferred. Physical cashier-device/accessibility acceptance remains B06.03; no payment activation or deployment.

## 2026-12-18 — B04.01 provider configuration and monitoring acceptance

Closed B04.01 at the repository acceptance level. Added a finite server-side provider catalogue with bounded timeout parsing, privacy-safe provider attempt/latency metrics, sanitized structured logs, and an admin-token-protected no-store health endpoint. `node_modules/.bin/tsx scripts/test-ai-cloud.ts` passed configured-provider parsing, timeout bounds, cancellation/no-retry, rate-limit fallback, bounded-timeout fallback, quota and telemetry privacy checks. `scripts/test-ai-engine.ts` and standalone TypeScript passed. Historical Topstar/model-aggregator source review and architecture decisions are captured in `docs/AI-PROVIDER-REVIEW.md`. Metrics are process-local and reset on restart; actual provider quality, licensing and retention checks remain B04.02. No provider credentials or deployment changed.

## 2026-12-18 — B06.02 Supabase and payment source audit

Closed B06.02 at the repository source-audit level. Reviewed the Supabase SQL inventory, RLS/grants and privileged functions, admin/organization authorization, feature and model tables, Connect private data, and PayU checkout/callback verification. Hardened the auth profile trigger to use an empty `search_path`; added `scripts/test-supabase-security.ts` and wired it into CI. The source audit, storefront policy suite, PayU route/provider-verification suite including mocked Chrome checkout, and TypeScript passed locally. PostgreSQL is unavailable in this local environment; PostgreSQL 16 suites exist in CI, but a run for this change is pending. Production migration/grants, live payment/provider, and deployed secret acceptance remain unverified and are not claimed. See `docs/SUPABASE-SECURITY-SOURCE-AUDIT.md`. No production migration, payment activation, or deployment.

## 2026-12-18 — B07.01 authenticated peer identity and signaling

Closed B07.01 at repository acceptance. The account vault encrypts the local P-256 private identity; the authenticated identity registry verifies keys/fingerprints and versioned rotation; the signaling API binds sender, signature, recipient and registered identity; persisted sequence/nonce uniqueness, short expiry, acknowledgment tombstones and a recipient-serialized capacity trigger provide replay and inbox bounds. `node_modules/.bin/tsx scripts/test-my-connect.ts` and `node_modules/.bin/tsc --noEmit` passed. The SQL migration remains manual/unapplied in production, and this fork has no observed Actions run; local PostgreSQL is unavailable. Live two-account Supabase/browser acceptance remains in B06.03, and direct text/WebRTC/media work remains B07.02–04. No feature flag or deployment changed.

## 2026-12-18 — B05.01 Open API source acceptance and licensing gate

Closed B05.01 at repository acceptance. The shared gateway exposes only fixed weather, air-quality, geocoding and indicative FX operations with validation, response schemas, bounded cache/payload/timeouts, no redirects, attribution/retrieval headers, bilingual UI disclosure and durable hashed-caller/provider quotas that fail closed when Redis is absent. Added an explicit server-side Open-Meteo non-commercial eligibility gate; it defaults off and does not grant commercial rights. `node_modules/.bin/tsx scripts/test-open-api.ts`, `node scripts/test-local-tools-browser.mjs` (Chrome), and `node_modules/.bin/tsc --noEmit` passed. The provider review records the terms and exclusions. No live Redis/upstream request, non-commercial eligibility assertion, paid plan, provider activation or deployment was performed; live runtime availability remains B06.03 acceptance.

## 2026-12-18 — B03.02 encrypted workspace source acceptance

Closed B03.02 at repository acceptance. The current vault uses account-bound AES-GCM records and authenticated metadata, password-derived unlock/recovery, epoch-guarded session lifecycle, idle/cross-tab locking, transactional schema/recovery paths, and create-only complete/selective encrypted document restore. `scripts/test-desktop-vault.ts`, `scripts/test-desktop-storage.ts`, `scripts/test-account-document-storage.ts`, real Chrome `scripts/test-desktop-browser.mjs`, and `tsc --noEmit` passed. Physical cross-device recovery and natural storage-pressure behavior remain B06.03 acceptance; Google Drive sync stays B03.03, live Supabase identity stays B03.01. No migration, secret, feature gate or deployment changed.

## 2026-12-19 — B04.04 BACC source and overlap review

Reviewed the App Router control plane, `bacc/lib/server.ts` authorization and Ed25519 signing, enrollment-token hashing/expiry and one-time node credentials, `bacc/database/schema.sql` service-role-only functions/RLS, four `bacc/supabase` migrations, agent state-file permissions and signed-config checks, and CI's Python compile/unit-test workflow. Confirmed a material overlap: the running routes use `public.bacc_*` tables and RPCs from `bacc/database/schema.sql`, while `bacc/supabase/001_registry.sql`–`004_nodes.sql` build a separate `bacc.*` schema and separate RPC contracts; they are not interchangeable or shown as applied. Role checks are server-side; college admins are scoped to their college, and node bearer credentials are SHA-256 hashed then compared timing-safely. The Python agent pins HTTPS except localhost, writes state atomically with restrictive modes, verifies Ed25519 signatures and node identity, and intentionally stores configuration without starting a model runtime. `python -m py_compile agent.py test_agent.py` passed; `python -m unittest -v` could not import the suite because `cryptography` is absent locally, and PyPI DNS was unavailable when installing the declared requirements. Standalone TypeScript and `git diff --check` passed. B04.04 is closed as a completed source review; agent signature tests still require a dependency-equipped CI environment; no claim of PostgreSQL execution, production migration, live identity/role checks, key configuration, runtime/health acceptance or public routing. B04.05–08 remain open.

## 2026-12-19 — B02.05 NASA 2026 lunar eclipse regression

Extended `scripts/test-tamil-calendar.ts` with primary-catalog comparisons for the 2026 March total and August partial lunar eclipses. It checks eclipse class, greatest eclipse, and penumbral/partial/total phase boundaries against NASA's published UT values within 60 seconds, matching the catalog's nearest-minute precision. `npm.cmd run test:calendar` passed. This verifies two event cases and the current astronomy-engine outputs; it does not validate regional Panchanga conventions, all astronomy outputs, eclipse visibility predictions, or complete B02.05 acceptance. Reference: NASA GSFC, https://eclipse.gsfc.nasa.gov/OH/OH2026.html. No feature activation, migration, or deployment.
