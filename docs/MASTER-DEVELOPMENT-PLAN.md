# Master development plan

Priority: finish the main entamilnadu.ai platform before expanding other initiatives. Committed features are not necessarily production verified.

## Phase 1 — Core platform
- 8.6 UI/UX refinement (next)
- 8.7 Automated end-to-end tests
- 8.8 Security and privacy audit
- 8.9 Provider orchestration and Vercel debugging
- 8.10 Supabase migrations and production verification
- 8.11 SEO, accessibility, performance benchmarks and final polish
- 9.0 Public launch after acceptance gates pass

Existing foundations: 540 Tamil tools, chat, authentication, artifacts, documents, voice, audio, personal library, universal search, mobile responsiveness and initial performance optimizations. Verify CI and runtime behavior before launch.

## Phase 2 — Expansion (paused)
- Hugging Face Spaces discovery and approved integrations
- Additional free inference providers, quotas and fallback routing
- Explore discovery experience; reference https://www.topstar.ai/explore (not yet inspected)
- Donations: தமிழகத்தின் AI வளர்ச்சிக்கு உதவுங்கள்; INR/USD slider and amount box committed; PayU link/merchant details pending. Server-side FX quote, INR charge disclosure, payment verification, international card approval and applicable compliance required. No payments enabled.
- Advanced artifact capabilities

## Phase 3 — என் தமிழகம் (paused)
- Separate daily content repository: https://github.com/1topstarai/entamilnadu_daily
- Main application route: /en-tamizhagam
- Single dynamic page, existing design, 38 districts, news, notices, power, education, schemes, services and safety.
- VizhiTN functional reference only; no wholesale source or styling reuse.
- Initial feed, validation and frontend committed; verify deployment and repository feed accessibility.
- Scheduled ChatGPT research and secure publishing, primary-source checks, deduplication, expiry, review gates, stale-feed handling. No schedule activated.

## Phase 4 — TNACC (paused)
- Tamil Nadu AI Compute Consortium, federated college-operated open-model infrastructure, free fair-use access.
- Existing registry, college registration, review and node registration under tnacc/ and corresponding app routes.
- Central configuration, node authentication, secret management, health checks, SSRF protection, routing, quotas, monitoring, institutional pilot and rollout.
- No live node connectivity or migrations verified.

## Release gates
Passing CI, browser and mobile tests, production provider inference, database migrations and RLS tests, privacy and security checks, accessibility and performance benchmarks. GitHub secrets do not automatically configure Vercel. Do not expose secrets or enable payments/automated publishing without appropriate configuration and approval.

## Active batch register (revised scope)

Target: 540 AI tools + 200 distinct functional Instant Tools = 740 tools, plus desktop personal and business applications. Only login-free tools eligible for public MCP remain outside Desktop; authenticated tools migrate inside. This is a target, not a shipped count. All tools are intended to support MCP. Preserve existing phase priorities and release gates above.

| Batch | Scope | Status |
|---|---|---|
| 01 | Central configuration, super admin, launch controls | Partial; production verification pending |
| 02 | Main UI, mobile UX, tool selection | Partial |
| 03 | AI orchestration and infrastructure | Partial |
| 04 | Tamil, English, Tanglish localization | Partial |
| 05 | 200 Instant Tools | In progress |
| 06 | Security, privacy, migrations | Verification pending |
| 07 | E2E, performance, SEO, launch | Pending |
| 08 | Documents | Readiness verification pending |
| 09 | Artifacts | Readiness verification pending |
| 10 | Voice | Readiness verification pending |
| 11 | Accounts, library, projects | Deferred; preserve disabled features |
| 12 | Hugging Face | Deferred |
| 13 | Explore | Deferred |
| 14 | Donations and PayU | Deferred |
| 15 | En Tamizhagam | Deferred; foundation committed |
| 16 | TNACC | Deferred; foundation committed |
| 17 | Open API infrastructure | Weather prototype committed; infrastructure pending |
| 18 | Universal MCP | Pending |
| 19 | My Desktop, authenticated apps, encrypted IndexedDB and Google Drive backup | Planned |
| 20 | Public slug publishing and paid registration | Planned |

### Batch 05 acceptance
Dedicated accessible icon-based interfaces, Tamil/English labels, real functionality, validation and tests. No placeholder apps, duplicate conversion pairs or static lists counted as separate apps. Local processing by default; disclose external API calls.
Proposed allocation: mathematics 20, finance 20, land/construction 20, everyday 20, weather/environment 15, agriculture 15, education/science 20, documents 15, media 15, Tamil language 10, travel 10, health/fitness 10, business 10 (total 200).
Committed but not runtime verified: calculator, scientific calculator, GST, EMI, household budget, weather, world clock, stopwatch, countdown. Next implementation: air quality, currency conversion, date utilities.

### Batch 17 acceptance
Central provider configuration, fixed allowlisted upstreams, caching, timeouts, quotas, source attribution, timestamps, privacy disclosures and verified licensing. Open-Meteo, Frankfurter, OpenStreetMap and government open data are candidate providers, not blanket approvals. Direct weather integration is a prototype; migrate to shared service.

### Batch 18 acceptance
Target endpoint /mcp, using MCP Streamable HTTP and shared tool registry/execution functions. Stable IDs, validated input schemas, structured outputs, bilingual metadata, discovery and invocation. Enforce server-side feature and per-tool controls, fair-use quotas and provider policies. Do not expose disabled tools, secrets or browser-only capabilities as callable until server execution is implemented. Verify protocol interoperability, abuse resistance and deployment before public enablement.

### Development workflow
Every development turn must produce a meaningful commit unless genuinely blocked. "Next" continues the next pending implementation. Inspect existing code, preserve working features, run CI and fix failures, report commit and verification status. Do not claim production completion without evidence.


## Expandable tool catalogue and mandatory MCP delivery

Decision: 200 Instant Tools is an initial milestone, not a cap. Expand the catalogue based on distinct practical use cases. The 540 AI tools are also an initial catalogue, not an architectural limit.

All Instant Tools and AI Tools must have stable IDs, versioned input/output schemas, bilingual metadata, capability and privacy declarations, centralized enable/disable controls, and a shared execution contract. Website, Open API and MCP adapters must reuse the same implementation rather than duplicate business logic.

MCP delivery is mandatory: expose enabled tools via Streamable HTTP at /mcp, implement tools/list and tools/call, validate inputs, enforce quotas and execution limits, and return structured results. Use pagination for large catalogues. Browser-only implementations require a portable execution core or a secure server-side adapter before they count as MCP-ready; never silently upload local files. File operations need explicit consent, bounded artifact transfer, expiry and isolation. Interactive UI tools require meaningful callable operations rather than exposing UI state as an MCP tool.

Batch 05 must track implemented, tested, MCP-ready and deployed counts separately. Batch 18 remains the full protocol integration and verification milestone, but new tools must be designed for MCP compatibility immediately. No tool may be described as MCP-ready until its callable implementation and protocol tests pass. Preserve free access and centralized configuration; apply abuse protection without requiring website login for ordinary local tools.

### Official tool terminology
Use only Instant Tools (உடனடி கருவிகள்) and AI Tools (AI கருவிகள்) as product-level tool categories across UI, navigation, search, MCP metadata, Open API, admin and documentation. Do not introduce Local Tools, Local Utilities, Instant Apps or AI Apps as alternative product names. Functional subcategories are permitted. Local processing describes execution/privacy, not a product category. Preserve stable tool IDs and existing compatibility contracts during naming migrations.

### Tamil Calendar — unified Instant Tool
Consolidate all Kaalam, Panchangam and traditional calendar functions into one Tamil Calendar (தமிழ் நாள்காட்டி) Instant Tool, not separate catalogue entries. Include Tamil/Gregorian dates, location-specific sunrise/sunset and moonrise/moonset, Rahu Kalam, Yamagandam, Gulikai, tithi, nakshatra, yoga, karana, traditional auspicious times, festivals, fasting days and official holidays. Reuse astronomy-engine where appropriate; verify Tamil solar month boundaries, sidereal convention, sunrise-based observances and location/timezone handling against reliable references. Clearly distinguish astronomical calculations, traditional conventions and sourced holiday data. Do not fabricate auspicious dates or unverified festival rules. Provide one bilingual calendar UI and one MCP tool with structured date/location inputs and selectable sections, using a shared calculation core. Verify before publication.


## Tamil Library / தமிழ் நூலகம் — Batch 15 extension

Add a dedicated Tamil Library within En Tamizhagam, with search-first discovery across EnTamilNadu. Preserve the existing batch numbering and complete the active Tamil Calendar work first. See [Tamil Library specification](TAMIL-LIBRARY.md).

- Phase 1: Thirukkural, all 1,330 verses and 133 chapters, with verified reusable source and edition provenance.
- Phase 2: Aathichudi, Kondrai Vendhan, Naladiyar, Tolkappiyam, Silappathikaram, Manimekalai, Purananuru, Akananuru and Kamba Ramayanam, subject to source and rights verification.
- Native structured reader: original Tamil, simple Tamil explanation, English translation, chapter/verse navigation, bilingual search, audio, local bookmarks and progress, share cards, daily Kural, quizzes and memorisation.
- Free access without login; centralized publication controls; shared structured corpus and citation-aware MCP retrieval. Clearly separate original text, editorial translations and AI explanations. No default bulk tool listing; books are library content, not additional Instant Tool counts.
- Acceptance gates: verified source and license per edition, completeness and identifier validation, bilingual reader/search tests, accessibility, MCP retrieval tests and deployment verification.
- Status: planned; corpus and reader not yet implemented.


## Batch 05 extension — தமிழ் ஜாதகம் and திருமணப் பொருத்தம்

After completing Tamil Calendar, implement two dedicated Instant Tools: Tamil Jathagam (complete 16 divisional charts, Bhava, planetary details, Dasha/Bhukti, Ashtakavarga, Shadbala, traditional Yogas/Doshas) and Tamil marriage compatibility (ten Poruthams, optional separate Ashtakoota, Nadi, Sevvai Dosham and Dasha Sandhi). Shared verified astronomical engine, birthplace/timezone handling, Tamil-first reader, printable charts, privacy-preserving processing, free access, centralized controls and mandatory MCP integration. See [Tamil Jathagam specification](TAMIL-JATHAGAM.md). Status: planned, implementation and verification pending. No change to batch numbering.

## Revised platform architecture — approved direction
Public platform: free anonymous AI chat and login-free MCP-compatible tools; public slug pages remain anonymously readable. My Desktop: Google-authenticated native workspace with all enabled public tools plus all authenticated personal/business tools. Administrative infrastructure remains separately role-protected. One shared registry and implementation per tool; classify authentication, public/desktop visibility, execution mode, MCP scope, storage and permissions. Enforce access server-side, not just UI. Browser-only tools require a compatible MCP execution path before public release; no private vault access via public MCP.

### Batch 19 — My Desktop
19.1 Inventory existing authenticated routes and reusable retro-mac-os, One2 and Kanmani source modules; verify licensing and functionality. 19.2 Shared tool registry and migration mapping. 19.3 Google identity, account isolation and session lifecycle. 19.4 Encrypted IndexedDB (AES-GCM, passphrase/recovery key, authenticated records, locking, migrations). 19.5 Native desktop shell retaining retro window manager, dock, launcher, menus, multitasking and mobile full-screen apps; reuse entamilnadu terracotta #B85032, background #F9F8F6, text #1F1E1D, existing Tamil/English typography. 19.6 Expose all enabled tools through shared registry. 19.7 Migrate authenticated library, projects, documents, artifacts and persistent workspace features with safe redirects and data preservation. 19.8 Integrate Oru Shop and audited One2/Kanmani business modules, notes, files and accounts. 19.9 Optional Google Drive appDataFolder encrypted versioned backup/restore, separate consent, conflict detection, manual export and recovery tests; local IndexedDB remains authoritative, no concurrent sync initially. 19.10 Scoped private MCP and explicit consent for AI access to unlocked data. 19.11 Offline, mobile, accessibility, security and end-to-end tests. Central flags default off until verified. No mandatory cloud backup or paid desktop features.

### Batch 20 — Public slug publishing
Reuse audited One2 storefront, discovery, catalogue, enquiry and order patterns. Proposed /s/[slug] route. Verified ownership, reserved names, atomic reservation, server-side paid entitlement, renewal/expiry and payment webhook verification. Publish only explicitly selected public projections, never private vault contents. Private applications continue working after expiry. All software and tools free; only public slug registration is paid. Price, renewal period and payment activation require user approval. Donations, if retained, are voluntary and not access fees.

### Sequencing and release gates
Finish Batch 05 validation and core security/release gates before enabling Desktop or paid slugs. Batch 11 authenticated workspace work is absorbed into Batch 19; Batch 18 MCP must implement the public/private boundary and coordinate with Batch 19. Preserve deferred features and existing data. Public tool eligibility requires login-free operation and verified MCP compatibility. Detailed desktop architecture is maintained in docs/MY-DESKTOP-ARCHITECTURE.md on the development branch until consolidation. No claim of implemented or deployed features from this plan update.

### Desktop structural and language requirement
Use retro-mac-os-v1-1.zip as the structural reference, preserving the desktop shell, window manager, sidebar, menu bar, app context and app registry (components/desktop.tsx, components/window-manager.tsx, components/sidebar.tsx, components/menu-bar.tsx, contexts/app-context.tsx, lib/app-registry.ts). Adapt existing interactions rather than replacing the desktop with a dashboard. Retain entamilnadu colours, fonts and branding. Provide a persistent EN / TN language toggle in the desktop shell, Tamil (TN, internal locale ta) by default, English (EN, en) optional. Share language state with all menus, windows, app labels, settings and tools; switching must not close windows or lose work. Persist preference locally per desktop identity and include in encrypted backup where appropriate. Verify both languages and mobile layout. No separate duplicate app implementations.

### Minimal retro desktop — latest user direction
User confirms ownership of the Retro Desktop code. Prefer direct reuse of its shell, window manager and interaction architecture, subject to dependency and security review. Do not replace it with a dashboard or tile catalogue. Keep default desktop uncluttered with only essential shortcuts and a small dock; put the full categorized searchable application/tool catalogue inside the existing menu/launcher. Optional user-pinned shortcuts and favourites only. Preserve original multi-window opening, focus/z-order, dragging, resizing, minimizing, maximizing, restoring and closing behavior where supported; verify source behavior and fill gaps without changing its feel. Keep persistent EN/TN toggle and entamilnadu visual tokens. Mobile adapts window interaction to screen size. Do not display all 740 tools on the desktop surface. This supersedes prior grid-heavy mockups.


## Approved extension — Unified AI Engine, Model Manager and POS

Status: planned; no implementation or runtime acceptance implied.

One logical AI engine with portable client and server execution cores under lib/ai-engine. All AI-enabled applications, chat, desktop/mobile, Open API and MCP use its shared contracts. Consolidate existing lib/orchestrator.ts, Topstar AI lib/routing/engine.ts and model aggregator lib/platform/ai/provider-interface.ts after compatibility audit; do not maintain competing gateways.

Exact user-facing modes: AUTO, Offline, Shared, Cloud. AUTO prefers Offline → Shared → Cloud when suitable and permitted by explicit privacy policy. Offline never transmits inference inputs or depends on a server; Shared uses approved TNACC/shared resources only; Cloud uses approved cloud providers only. No silent cross-mode fallback. Show actual execution mode and model. Apply policy before routing and again before tool execution.

Engine modules: gateway, data washing, context, orchestration, policy, registry, routing, runtime adapters, tools, security and telemetry. Data washing includes input validation, normalization, minimization, sensitive-data detection/redaction and explicit consent before external transmission; preserve meaning, do not claim perfect anonymization, fail closed where required. Keep private context local by default, isolate users, avoid raw prompt logging, protect credentials server-side, validate untrusted model/tool outputs. Shared registry records capabilities, modality, language, license, runtime, resource requirements and health. Super Admin controls approved catalogue, provider configuration and policies; users control local downloads and default model.

My Desktop hosts a bilingual AI Model Manager, also usable in mobile layout. Detect available capabilities where APIs permit; otherwise ask or show unknown. Recommend compatible quantized open-weight models based on RAM, storage, GPU, runtime and context requirements; verify licenses. Download with consent, progress, resume where supported, manifest/hash verification, storage management, deletion and runtime status. Browser WebGPU/WebLLM and native llama.cpp/Ollama/MLC are candidates, not confirmed integrations. Browser storage can be evicted; native integration may require a companion app. No model binaries in GitHub or Supabase. Offline acceptance requires inference after disconnect, no external request, and clear errors when unavailable. All modes and Model Manager free, subject to resource availability/fair use.

POS is a dedicated My Desktop business application integrated with Our Shop. Reuse openwidgets-main (2).zip POS implementation (candidate lib/erp/pos/pos-service.ts; verify exact source and dependencies before import), One2 storefront and Kanmani billing/GST logic where compatible. Use shared inventory, cashier sessions, sales, receipts, payment records, ledger and reports; no duplicate stock or ledger systems. Enforce encrypted private storage, account isolation, atomic/idempotent stock and ledger updates, refunds/voids and audit trail. Test offline operation, reconciliation and authorization; do not publish private POS data or expose via public MCP.

Sequencing: finish desktop foundations, establish unified engine contracts and privacy/routing tests before integrating additional AI-enabled applications; then Model Manager/runtime adapters, Shared/TNACC and Cloud integration. POS follows private workspace and inventory foundations. Preserve all prior backlog items and free access except paid public slug registration.

Development workflow supersedes older per-turn commit/PR and deployment instructions: GitHub main only, consolidated major batches, no deployment work. Test where possible, record unavailable full build/CI honestly; do not mark unverified acceptance complete. Never force push. 

## Browser-first decision and Mouli reuse

Next.js/TypeScript is the sole browser runtime. Preserve Flutter sources for later native mobile development under flutter/; no Flutter build, embedding or companion dependency in this phase. Inspect Kanmani, One2 and Intent OS archives before porting relevant Dart logic. AI Model Manager is a subsystem of lib/ai-engine, with a dedicated My Desktop UI, not a competing engine.

Source inspected: mouli_p2p_os_real.zip, mouli_p2p_os/lib/agent/mouli_local_agent.dart (model installation state, progress, local GGUF and LAN inference) and lib/p2p/p2p_mesh_engine.dart (PeerPacket, Ed25519 identity, UDP discovery, WebRTC). Native filesystem, llamadart and UDP cannot be copied directly into browser code. Use browser runtime adapters, verified model manifests and authenticated signaling; never trust truncated peer IDs or unverified packets.

- [x] B07.01 Repository acceptance: shared authenticated peer identity, recipient-bound signed signaling and replay protection. `scripts/test-my-connect.ts` passes. Manual production migration and live two-account acceptance remain release checks under B06.03; WebRTC/media remains B07.02–04.
- [ ] B07.02 Browser WebRTC messaging and explicitly accepted voice/video calls; TURN fallback.
- [ ] B07.03 Encrypted local history, file transfer, screen sharing, consent and isolation.
- [ ] B07.04 Tamil-first desktop integration, feature flags and security/browser tests.
- [ ] B07.05 Preserve audited native sources and web/mobile parity matrix for later mobile phase.

Initial Model Manager lifecycle contract added under lib/ai-engine/model-manager.ts; runtime adapters, verified downloads, UI and tests remain pending. No full build verification.


## Current execution order (supersedes earlier sequencing)

See [BROWSER-FIRST-BATCH-PLAN.md](BROWSER-FIRST-BATCH-PLAN.md) for the authoritative W01–W07 and deferred D01 execution groups. Start W01 desktop/identity/security foundations next. W02 AI Model Manager has only initial lifecycle and capability/integrity primitives committed; all runtime acceptance remains pending. Preserve original backlog IDs and requirements.

## 2026-12-14 — W02 offline inference gateway, browser-native adapter and model-weight integrity API
- Baseline GitHub Actions 49235094784 **passed** including all existing regressions, strict TypeScript and Next.js production build. Reused the W02 four-mode `executeInference` gateway, Model Manager, central Super Admin flags, WebCrypto cache runtime and the browser-first life-cycle model adapted from Mouli. Reviewed Topstar `lib/routing/engine.ts` and AI Aggregators `lib/platform/ai/model-router.ts`: deliberately did not port unsafe global-provider fallback for private prompts.
- Added `browserNativeInference` as a **separate Super Admin flag OFF by default**, dependent on login, Desktop and Model Manager. A new, explicit browser built-in Prompt API adapter detects availability, requires consent before browser-managed model download, creates a local session, bounds input/output, supports abort, and destroys sessions on unmount, tab hiding and account change. Integrated a bilingual ephemeral prompt UI with cancel/unload into the existing Model Manager, routed through the single AUTO/Offline/Shared/Cloud gateway. No prompt/history is saved or sent through application servers. Shared and Cloud remain unavailable.
- Corrected misleading readiness reporting: verified external catalogue files remain **downloaded weights, not runnable inference**; only a prepared browser-native local session marks Offline ready. Added a reverified `readVerified` API for future model-specific adapters, rejecting unapproved/corrupt bytes. Browser Prompt API support is device/browser-dependent; no browser support is presumed. Explicitly distinguish browser-managed on-device downloads from Super Admin-approved external weights.
- Added independent adapter/consent/cancellation/privacy regression script, feature-flag dependency assertions, CacheStorage SHA-256 read/revocation tests, and CI wiring. Reused all existing features and flags; no Vercel deployment, provider credentials, W06 Shared enablement, or SQL migration applied.
- Remaining W02: verified ONNX/WebGPU inference from approved, cached external models with a supported browser runtime and tested actual weights; browser Prompt API live acceptance and Tamil capability; Super Admin SQL model-catalogue migration and provider readiness. W01 browser account isolation acceptance remains outstanding. B04.01, B04.02, B04.09–14 remain partial pending end-to-end acceptance.

## 2026-12-14 — W02 approved external WASM inference worker
- Baseline GitHub Actions run 49236328675 passed AI Engine, browser-native tests, account isolation regressions, TypeScript, production build and TNACC. Reused the current account-scoped verified CacheStorage reader, route policy, central Super Admin catalogue and Desktop Model Manager rather than introducing external cloud fallbacks. Also inspected Topstar AI routing engine and AI Aggregators router; their provider selection is not appropriate for unconsented browser-private prompts.
- Added a new opt-in experimental execution format (wasm-abi-v1, max 8 MiB) and separate Super Admin flag externalWasmInference OFF by default. The actual executable must be approved and stored in the existing SHA-256 verified account cache. A dedicated Web Worker enforces a no-import WebAssembly text ABI, bounded memory/input/output and wall-clock cancellation/termination; it does not expose network APIs to the module.
- Added Tamil/English UI for selecting, preparing, running, cancelling and unloading the separate local worker. Authorization is rechecked with the authenticated central model endpoint before preparation and each private prompt; account changes, hiding the tab and teardown end the worker. AUTO/Offline uses the existing gateway and never falls back to a cloud provider for private prompts.
- Added immutable model revision validation in the Super Admin API and a SQL update trigger. Existing models default to format=artifact and are NOT claimed runnable. The new migration remains manual and is not applied. A deterministic compiled wasm32 C test fixture validates the actual ABI, plus rejection, worker timeout, abort and strict route policy; CI runs test:ai-wasm.
- Limitations: this is an experimental, narrow text ABI, not an ONNX/GGUF general LLM or real language model. Real-browser worker bundling/performance and model-quality acceptance are not yet verified. W01 browser-account/privacy acceptance remains pending. W02 B04.01–02/B04.09–14 are advanced, not complete. No Vercel deployment or feature activation.

## 2026-12-14 — W04 shared public tool contracts, REST and MCP
- Baseline main 04d9fb0 CI 49238705387 passed all existing regressions, strict TypeScript, Next.js build and TNACC. Selected the independent W04 public-tools work because W01 real-browser security and W02 actual language-model/runtime integration still need external acceptance.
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
- W01 Desktop code and scoped regression acceptance B01.01–.11 are complete. Real-browser Supabase two-account auth, two-tab/storage denial and quota, restore/recovery on physical devices, idle-lock, bfcache and screen-reader acceptance remain open. BroadcastChannel is cooperative best-effort; browsers lacking it, malicious same-origin scripts and abruptly killed tabs cannot be treated as trusted revocation. W02 production model quality and W05 provider-verified payments remain pending. No Vercel deployment or feature activation.

## 2026-12-14 — W02 Consented Cloud route and Unified AI Engine provider integration

- Baseline `main`: `14970b30536d891a054db30a2cc4eb83b316c9b4`, GitHub Actions `49248648026` **success** including prior Desktop/vault/identity, AI Engine/native/WASM, account Shop, POS, TS, Next build, TNACC. W01 live browser acceptance is blocked by the lack of configured authenticated browser test accounts; advanced independent W02 runtime without claiming W01 complete.
- **Production-oriented workflow:** Reused `streamAI` existing Groq, Google AI Studio and OpenRouter OpenAI-compatible streaming providers, `tamilSystemPrompt` and `executeInference` existing AUTO/Offline/Shared/Cloud policy; added a server-authenticated, default-OFF `cloudInference` Super Admin feature gate and dependency on Desktop login+Model Manager; implemented strict `POST /api/ai/infer` server endpoint with per-request explicit private-cloud consent, user verification, bounded request, same-origin protection, durable account quota, no-store SSE proxy and fail-closed provider error responses.
- **Bilingual client:** Added dedicated Cloud AI panel to the existing Desktop Model Manager, no new model manager or provider storage. Cloud request requires explicit Cloud mode and one-time checkbox AND confirmation. AUTO/Offline continue to keep private prompts local; Shared stays unapproved; parent never silently routes private text to providers. Session/mode/hidden-tab change aborts and clears private prompt/output; SSE decoder bounds buffered chunks and total output.
- **Quota integration:** Extended existing `checkRateLimit` with optional `durable:true` requiring Upstash Redis; no in-memory fallback during quota errors; other chat/tool callers retain existing behavior. No network/provider requests are made if feature disabled, no trusted user, bad origin/body, missing consent or Redis quota denied. Provider credentials remain only on the server. Request-side no-history promise does not imply third-party providers do not log.
- Added `scripts/test-ai-cloud.ts`, `test:ai-cloud` package script, GitHub CI step, feature-policy regressions and `docs/W02-CLOUD-INFERENCE.md` contract and acceptance guide. This is a functional opt-in Cloud streaming route **not** an implementation of ONNX/GGUF inference or TNACC Shared. Real provider/browser acceptance and quota infrastructure remain blocked; latest commit CI needs verification.
- **Backlog:** W02 B04.01–02, B04.09–14 and B01.08 advanced; NOT complete. Prior W01 encrypted workspace/browser acceptance, W04 public MCP and W05 verified payments remain pending. No Vercel deployment and no feature activation.

## 2026-12-14 — W02 catalogue revocation lifecycle and CI repair
- Baseline `e2304058`: GitHub CI `49269094279` failed only at TypeScript checks for five excess-property test fixtures (TS2353), although the AI Engine runtime tests ran. Converted forged source/format/label cases into typed variables without loosening production manifest validation.
- Added an abortable, generation-checked, fail-closed approved catalogue lease reused by the existing AI Model Manager. Foreground/pageshow and periodic refresh revalidate the live Super Admin catalogue; hide, failed auth/API/schema or model revocation closes experimental WASM execution. Install/remove actions revalidate approval immediately before browser cache operations and reject stale approvals. No new model service or key storage.
- Existing admin approval API and Supabase immutable-revision trigger now also prevent `label` mutation under a previously approved model revision, consistent with the full artifact identity checked by the browser. SQL requires **manual migration review and execution** before production activation.
- Added deterministic catalogue lease tests for revocation, alternate manifests, network failure, and superseded asynchronous results. B04.01, B04.09–14 and B01.10 advanced, not closed. Existing W01 two-account browser acceptance, physical-device restore, real ONNX/GGUF runtime, TNACC Shared, and provider acceptance remain pending. Keep all feature gates OFF; no Vercel deployment.

## 2026-12-14 — W02 atomic browser model lifecycle batch
- Baseline `main` `999b6a71`, CI `49269595118` **success** including targeted W01/W02 tests, strict TypeScript and Next production build.
- Reused `createBrowserModelRuntime`: account-and-artifact scoped asynchronous Cache API mutex serializes install/remove across runtime instances in the same tab, prevents duplicate concurrent downloads and guarantees that a deletion queued after a late write runs last. Explicit cancellation during async Cache.put is followed by deletion before the cancelled operation settles; account-scoped caches remain unchanged.
- Reused `ApprovedCatalogueLease` in the existing Model Manager: catalogue polling does not supersede active downloads; foreground/hide still aborts. Following install/remove, the live approved catalogue is revalidated before the UI claims readiness. Failed/revoked operations show error status instead of retaining a misleading ready state.
- Expanded `scripts/test-ai-engine.ts` with delayed Cache.put, cancellation/removal ordering and concurrent install deduplication across separate instances; test runs under existing `test:ai-engine` CI gate. Models are still verified by SHA-256 and the complete immutable Super Admin manifest; no extra third-party keys, endpoints or service.
- W02 B04.01, B04.09–14 and B01.10 **advanced, not complete**. Cross-tab Cache API coordination is not guaranteed (mutex is tab-local), and live browser/storage-denial tests, real model inference and TNACC Shared remain outstanding. Feature flags remain OFF, no Vercel deployment or SQL migration applied.

## 2026-12-14 — W02 WASM execution revocation and interruption
- Baseline `963dcfec`, CI `49270838421` passed including the Next.js production build, strict TypeScript, W01 and W02 security suites.
- Reused the existing browser WASM runner and approved catalogue: full immutable artifact identity (SHA, revision, runtime, source URL, execution format and label) is verified before worker creation, not only source and format.
- The bilingual Desktop WASM panel now checks server approval **again after** potentially slow worker compilation, before showing readiness. A revoked model, hidden tab, explicit cancel, or failed request closes the worker, aborts ongoing work, clears ephemeral prompt/output, and invalidates older async completions with a generation token. Inference remains offline only (AUTO/Offline) with no network prompt transmission.
- Extended `scripts/test-ai-wasm.ts` to reject forged model labels/URLs before creating a worker and to cover abort while worker initialization is pending. Existing CI test gate covers full regression.
- Advanced W02 B04.01, B04.09–14; no milestone marked complete. Browser/device and revoked-model live provider acceptance, actual ONNX/GGUF/LLM inference and TNACC Shared remain pending. No feature flags enabled, no SQL migrations or Vercel deployment.

## 2026-12-14 — W02 offline WASM completion authorization
- Previous commit `471d4e67` added live source approval before and after worker initialization, prompt cancellation, generation-revocation handling, plus forged-manifest tests.
- This batch also revalidates Super Admin catalogue **after each execution** before displaying worker output. Permission removed mid-request therefore fails closed; cached bytes alone never grant continuing approval. No user prompt is transmitted by the approval GET.
- Oversized WASM worker output now terminates the worker session before propagating the error; the existing bilingual UI unloads a failed session and clears transient input/output. W02 B04.01 and B04.09–14 advanced; still no general ONNX/GGUF runner or live TNACC Shared compute.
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


## Strategic workstreams W01–W07 (permanent product roadmap)

These workstreams are parallel, durable product milestones and are not replaced by the legacy numbered batches above. The browser-first execution order and original B-series backlog IDs remain in force.

- **W01 — Desktop identity, security and encrypted workspace:** verified identity, account isolation, encrypted storage, backup/restore, browser lifecycle, accessibility and two-account/device acceptance.
- **W02 — Unified AI Engine and AI Model Manager:** approved catalogue, verified runtime adapters, exact AUTO/Offline/Shared/Cloud modes, consent, cancellation, privacy and genuine model inference. Shared remains gated by W06.
- **W03 — My Connect and private workspace:** authenticated signaling, consented WebRTC, encrypted history, file/screen sharing and scoped private MCP authorization.
- **W04 — Instant Tools, Tamil applications and MCP/APIs:** deterministic bilingual tools, shared execution contracts, public/private boundaries and full protocol/client interoperability.
- **W05 — One2, Our Shop, Kanmani and POS:** account-isolated business workflows, inventory, ledger, GST, role controls and provider-verified payments/refunds.
- **W06 — TNACC college infrastructure and shared compute:** governed enrollment, signed configuration, safe model serving, live node execution and institutional operational acceptance.
- **W07 — En Tamizhagam verified district ecosystem:** district completeness, primary-source provenance, freshness, editorial review and end-to-end acceptance.

All seven remain active until their original acceptance criteria are evidenced. D01 native mobile/deployment remains deferred; no deployment, payment, migration or feature activation is implied by this roadmap.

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



## Permanent W01–W07 strategic roadmap — active execution register (2026-12-14)

The seven workstreams are permanent product milestones and remain active regardless of legacy Phase/Batch labels above. The browser-first plan controls execution order; this roadmap controls product scope. Original B-series IDs and acceptance criteria remain nested under their mapped W workstream.

| Workstream | Current evidence | Acceptance still open |
|---|---|---|
| W01 Desktop identity/security | Encrypted vault, account identity, encrypted documents, backup/restore, cross-tab lock, direct Desktop Chat integration, and B01.01–.11 shared registry/desktop acceptance have automated regressions. | Two-account/multi-tab browser isolation, storage denial/quota, restore/recovery on physical devices, idle lock, account transition, bfcache/foreground and physical-device screen-reader acceptance. |
| W02 Unified AI Engine/Model Manager | Unified policy/contracts, privacy and account isolation, AUTO/Offline/Shared/Cloud gating, verified catalogue/cache, native/WASM/ONNX/GGUF test adapters. B04.09–.12 local acceptance closed. | Production-grade approved model quality, device memory/performance, OPFS behavior and actual provider privacy/interoperability remain unverified. Desktop mobile layout and migration of every AI caller (B04.13–.14) remain open. Shared stays gated by W06. |
| W03 My Connect/private workspace | Account-encrypted P-256 peer identity, authenticated public-key registry, replay guard and selected-document local private-MCP consent broker. B03.11 consent/scope tests and B05.04 secure local execution acceptance pass. | Authenticated signaling, discovery, consented WebRTC, encrypted messaging/history, file/screen sharing and network private-MCP authorization. |
| W04 Instant Tools/Tamil applications/MCP | Deterministic tools; current 2026-07-28 and legacy 2025-11-25 stateless Streamable HTTP; server/discover, pagination, schemas/structured output, required version/method/name headers, request-scoped SSE, CORS, feature gates and quotas. B05.03 protocol acceptance passes. | Third-party Inspector/client browser acceptance, complete Tamil app/content coverage, resources/prompts/subscriptions and private MCP network transport. |
| W05 Commerce/POS | Account-isolated encrypted Shop/POS ledger, inventory, checkout/refund, billing, GST draft, reports, customer/supplier and backup flows pass local unit/Chrome acceptance (B03.05). One2 storefront and manager-scoped order reconciliation remain gated. | Apply/review manual tenant/storefront SQL migration; automate stock reservation/synchronization; staff invitations/role administration; provider-verified payments/refunds; statutory GST issuance; buyer tracking/delivery/enquiry; cashier device and cross-profile acceptance. |
| W06 TNACC/shared compute | College/node registry, enrollment, signed desired configuration and heartbeat foundations. | Live node execution, safe model serving, monitoring, operational pilot and institutional acceptance. Shared inference remains unavailable until then. |
| W07 En Tamizhagam | Bounded 512 KiB feed reads, strict 38-district allowlist, published/verified/expiry filtering, source-domain transparency, 38-district coverage/freshness dashboard and regression tests. | Reliable daily source publishing, primary-source/editorial review, full 38-district content coverage, live feed reliability and browser E2E acceptance. |

W02 GGUF is experimental: only a Super Admin-approved, immutable single-file GGUF manifest may be loaded; current browser runtime is Wllama CPU/WASM with conservative resource limits. Header/SHA checks and automated fixtures do not prove model quality or production readiness. The manual SQL constraint migration remains unapplied, no model is approved, and feature flags remain disabled.

No workstream is complete solely because code, contracts, unit tests or CI exist. Separate code implementation, automated coverage, CI, browser/device acceptance and production integration evidence in every handover. D01 native mobile/deployment remains deferred; no deployment is authorized by this roadmap.


## 2026-12-14 — W04 protocol implementation status
- Public MCP now supports current 2026-07-28 per-request metadata and 2025-11-25 legacy initialization/stateless calls. It advertises deterministic public tools only, with server/discover, header validation, JSON discovery/list/ping and request-scoped SSE for tools/call. No session ID is minted; GET/DELETE return 405.
- Browser MCP clients can use non-credentialed CORS on /api/mcp. The REST API remains same-origin. Feature flag and Redis quota remain required.
- W04 remains partial until third-party MCP Inspector/client browser acceptance and remaining Tamil app/content coverage. Resources, prompts, subscriptions, private MCP network transport and tool-list change notifications are not implemented.


## 2026-12-14 — W05 internal GST credit-note draft workflow
- Detailed GST invoice metadata is retained on every invoice sale line with its line index, allowing each product line to reference the original invoice.
- Added encrypted account-Shop credit-note drafts linked to the original GST sale line. Draft tax reversals use cumulative proportional rounding so multiple partial drafts sum exactly to the original line's taxable value and CGST/SGST/IGST totals. Duplicate numbers/IDs and over-return quantities are rejected; backup restore validates draft/source/invoice linkage and recalculates amounts.
- Drafts are internal and unissued: they do not post ledger entries, alter stock, change receivables/cashbook, create refunds or claim GSTN filing. Downloaded text explicitly says not statutory, not issued, accountant review pending, and no refund settlement verified.
- Staff roles/authorization, statutory issuance, GSTN filing, verified payment/refund settlement, storefront reconciliation and live browser acceptance remain open. W05 remains partial.


## 2026-12-14 — W07 feed integrity and coverage visibility
- The live `entamilnadu_daily/data/latest.json` feed was checked read-only: `items` is empty and `updated_at` is `2026-12-12T00:00:00+05:30`, beyond the 36-hour freshness window. No news or notices were fabricated.
- Main application now validates district IDs against the canonical 38-district list, bounds streamed feed reads to 512 KiB (not just the optional Content-Length), rejects future feed timestamps and invalid source URLs, and filters duplicate/future/unverified/expired items without allowing one malformed entry to hide the valid remainder.
- The UI exposes district coverage, missing districts, statewide item count, source-domain count, freshness warnings and the source hostname on each notice. Tests cover 38-district completeness, source URL rules, duplicate IDs, expiry, future timestamps, malformed-item isolation and streamed size limits.
- W07 remains partial: the external daily feed still needs verified content, primary-source/editorial review, daily publishing reliability, full district coverage and live browser E2E acceptance. The separate daily repository was not modified and no publishing schedule was enabled.


## 2026-12-14 — W03 signed short-lived signaling
- Added an authenticated, same-origin, bounded signaling inbox for signed My Connect envelopes. It checks account identity, registered P-256 fingerprint, signature, freshness, strict signal schema and recipient registration. Database uniqueness blocks replayed sequence/nonce; rows are service-role-only and expire after two minutes.
- B07.01/B07.02 advanced partially. The bilingual UI currently tests connectivity with signed ping/pong only. Offer/answer/ICE/hangup envelope validation is prepared, but WebRTC negotiation, TURN, calls, messaging, file/screen sharing, live two-account browser acceptance and migration application remain open. No feature flags enabled or deployment initiated.



## 2026-12-15 — W05 POS cash drawer reconciliation
- Added a Tamil/English date-scoped cash drawer close-out panel to the existing account-isolated POS. Operators enter opening float and physically counted closing cash; expected cash is derived from the existing shared ledger's cash movements for that date, including sales/receipts, purchases/payments, expenses and recorded cash refunds.
- Displays expected cash, counted cash and variance, with an optional bilingual plain-text close-out export. The workflow is read-only and does not post ledger entries or persist a close record; it is not payment-provider verification or statutory accounting. Export is unencrypted and requires confirmation.
- Added POS regression coverage for balanced and short cash close-outs, date isolation, paise parsing, invalid dates and safe-integer overflow. No feature gate or payment integration changed. Live drawer/browser acceptance remains open.


## 2026-12-15 — W05 encrypted POS cash close history
- Added append-only cash-close snapshots to the existing encrypted, account-isolated Shop payload. Each record captures a UUID, close timestamp, opening/counting amounts, expected cash, variance, ledger movement and transaction counts. It never posts a journal entry or mutates stock, dues or cashbook.
- Added a 500-record bound, duplicate-ID rejection, calculation-invariant validation on Shop open/restore, latest-ten bilingual history display and inclusion in the existing ciphertext-only backup. The optional field preserves compatibility with existing Shop records.
- POS regressions cover ledger immutability, duplicate/tampered record rejection, encrypted IndexedDB persistence and backup recovery. This is not a server-authorized cashier signature, provider settlement proof or statutory account close; browser acceptance and staff roles remain open.


## 2026-12-15 — W05 One2 storefront and tenant-scoped order workflow (implementation only)
- Reused the uploaded `one2-main.zip` storefront and seller-order API patterns, adapting them to this repository's Supabase server/admin clients, rate limiter and Super Admin feature configuration. Added a separate manually applied `supabase/storefront-orders.sql` migration: organization/member tables, default owner workspace provisioning for new users and backfill for existing auth users, role-check function, public storefront projection, catalog, buyer orders, immutable item snapshots, trigger-written status history and manager-only order-state updates.
- Added server-verified organization membership resolution; owner/admin/manager write authorization; public `/s/[slug]` catalog/order-request UI; authenticated storefront/catalog management and seller inbox inside account-scoped Our Shop; optimistic status transition checks and tenant predicates. The public order RPC is executable only by `service_role`, called server-side after durable Upstash rate limiting. Buyer-supplied prices/tenant IDs are ignored; the database derives tenant and price from the published active catalog.
- `one2Storefront` is a new default-OFF Super Admin flag dependent on `ourShop`, `instantApps`, `login` and `myDesktop`. Public routes and authenticated management APIs check the server-resolved flag. Payment status remains `unpaid`; seller order transitions cannot change it. No payment collection, settlement verification, refund or inventory mutation is claimed.
- Added `scripts/test-storefront-orders.ts` for schema/RLS/role/tenant/payment separation and order-transition/quantity/slug policy checks, and wired `pnpm test:storefront` into CI. This is source-level regression coverage; no live Supabase migration, Redis, browser, buyer/seller account or payment provider was exercised. The migration is NOT applied and the feature flag remains OFF.
- Backlog: B03.06, B03.08 and B03.09 advanced partially, not complete. Remaining: migration review/application; storefront-to-private-inventory synchronization; membership invitation/removal and staff-role management UI; paid slug entitlements/renewals; tracking, delivery and enquiry workflows; verified payment/refund webhooks; browser acceptance and operational monitoring.


## Permanent strategic workstreams W01–W07 — execution status
W01–W07 are permanent product milestones and remain active independently of implementation backlog numbering. Preserve each original B-series ID and its acceptance criteria under its mapped workstream; never replace these milestones with the legacy phase/batch register above.

- W01 — Desktop identity, encrypted workspace, account isolation, backup/restore safety, browser lifecycle and real browser/device acceptance.
- W02 — Unified AI Engine and Model Manager, approved model catalogue, verified runtime adapters, exact AUTO/Offline/Shared/Cloud modes, privacy and genuine offline inference.
- W03 — My Connect/private workspace, authenticated signaling, consented WebRTC, encrypted history, file/screen sharing and private MCP authorization.
- W04 — Instant Tools, Tamil applications, shared execution contracts, public/private MCP and API interoperability.
- W05 — One2 storefront, Our Shop, Kanmani business modules, POS, private inventory, provider-verified payment/refund, GST and roles.
- W06 — TNACC enrollment, shared-compute infrastructure, safe model serving and operational acceptance.
- W07 — En Tamizhagam verified district content, feed reliability/editorial controls and integrated acceptance.

Current W05 automated evidence: CI run [49453865056](https://github.com/1topstarai/entamilnadu/actions/runs/49453865056) passed the storefront PostgreSQL tests, including the corrected outsider isolation assertion. The separate application CI run [49455207053](https://github.com/1topstarai/entamilnadu/actions/runs/49455207053) also passed. The storefront migration remains a manual production-project action and has not been applied there. Private stock crosswalk and manual fulfilled/unpaid order posting are implemented with regression coverage; automated stock reservation/synchronization, verified payment/refund and browser acceptance remain open. No W05 backlog ID is complete solely on CI evidence. All seven workstreams remain open; D01 remains deferred and no deployment is authorized.


## 2026-12-15 — W03 My Connect concurrency-safe inbox admission
- B07.01 advanced: SECURITY DEFINER trigger with fixed search_path serializes inserts per recipient, counts unexpired signals and rejects excess inserts; API maps explicit P0001 to HTTP 429. Static test assertions do not prove runtime locking. Manual migration, browser, WebRTC, TURN and peer-to-peer media acceptance remain open. W03 remains active.

## 2026-12-15 — W03 signaling database privilege acceptance

- Extended the disposable PostgreSQL 16 integration test to assert the actual grant matrix after applying the signaling migration twice: anon/authenticated receive no table privileges; service_role receives only SELECT/INSERT/DELETE; browser/public roles cannot directly execute the SECURITY DEFINER capacity function.
- This complements the deterministic two-session advisory-lock test and verifies PostgreSQL privilege metadata rather than relying only on source assertions.
- Advances B07.01 and B06.02; neither is complete. This is disposable CI evidence only, not production migration approval or browser acceptance. No flags, production migration, payment or deployment changes.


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


## Permanent W01–W07 strategic roadmap (active; not superseded by B-series)

The seven workstreams are permanent product milestones. B-series IDs remain the implementation backlog nested beneath them; neither numbering system replaces the other. Current acceptance status is partial across all workstreams:

- **W01 — Desktop identity, security and encrypted workspace:** integrated window reducer/geometry, verified identity, encrypted vault/Docs and recovery foundations exist. Still requires integrated browser acceptance for duplicate launcher/tools/nested chat (B01.03), two-account/multi-tab isolation, denial/quota, restore, idle lock, account transitions, bfcache/foreground and accessibility. Chat/Shop gates stay closed pending evidence.
- **W02 — Unified AI Engine and Model Manager:** approved catalogue, verified cache and browser-native/experimental WASM lifecycles exist. No general ONNX/GGUF LLM inference or verified production Tamil/English offline quality; Cloud retention/provider acceptance and W06 Shared gate remain open.
- **W03 — My Connect/private workspace:** authenticated signed inbox, P-256 envelopes, replay/capacity controls and bounded SDP/ICE schemas exist. Signed invite/accept/reject call-control contracts and a consent-first pure lifecycle are preparation only. No WebRTC/media/chat/history/file/screen workflow or browser two-account acceptance.
- **W04 — Instant Tools/Tamil applications/MCP:** public MCP remains a limited stateless JSON Streamable HTTP subset, not full interoperability; private MCP and Tamil Calendar/Jathagam/library acceptance remain open.
- **W05 — Commerce/POS/storefront:** encrypted local POS, tenant-scoped storefront and manual unpaid-order reconciliation foundations exist. Payment/refund settlement remains unverified; migrations and browser/RLS acceptance remain open.
- **W06 — TNACC/shared compute:** enrollment/heartbeat/signed desired configuration exist; remote execution and model serving are not implemented or accepted. Shared remains gated.
- **W07 — En Tamizhagam:** feed parsing/filtering exists; source reliability, district completeness, editorial review and end-to-end acceptance remain open.

No workstream is complete on the basis of contracts or CI alone. Preserve D01 as deferred and do not trigger deployments, enable flags, apply unreviewed migrations or activate payments.

 
## 2026-12-15 — W03 signed call-control UI wiring (consent signaling only)
- Replaced the ping/pong-only panel flow with signed outgoing invite, incoming accept/reject, remote accept/reject/hangup processing and explicit local hangup. Every received control is applied only after the existing P-256 signature, authenticated sender, signed recipient, fingerprint, freshness and replay verification succeeds and the inbox acknowledgment succeeds.
- Connected the existing pure call lifecycle to the UI, including one active call at a time, 30-second ring timeout, visible incoming consent controls, vault/account-epoch component teardown, and clear status when acceptance reaches connecting.
- This is call-control signaling, not a media call: no RTCPeerConnection, SDP/ICE exchange, TURN credentials, audio/video, chat history or file/screen sharing is implemented. The UI explicitly states media transport is unavailable. Existing feature flags and manual SQL migration requirements are unchanged.
- Added source regressions for outgoing invite, incoming accept/reject, hangup, verified control dispatch, timeout and teardown. Target command: pnpm test:my-connect. No local runner is available in this batch; CI is required. B07.02 is advanced, not complete; B07.01 migration and live two-account browser acceptance remain open.


## 2026-12-15 — W03 outgoing invitation concurrency guard
- Fixed a race in My Connect call initiation: the outgoing call now reserves the single active-call slot synchronously before network delivery is awaited. An incoming invitation arriving during POST can no longer replace the in-flight outgoing call; a delayed send completion or failure only updates the same call ID and cannot overwrite a newer lifecycle state.
- Added source regressions for pre-await reservation and call-ID-guarded completion. Target command: `pnpm test:my-connect`; this environment has no local checkout/dependency runner, so execution is delegated to CI. No WebRTC/media behavior is claimed; migrations and feature gates unchanged.


## 2026-12-15 — W03 call guard regression evidence
- Main baseline for this repair: `994cf3bc0f4263283a427c5a6dbda874511f5cd8`; CI run #475 failed in `pnpm test:my-connect` because its source assertion still expected the pre-extraction inline guard. The production helper itself checks current outgoing status and matching call UUID. The assertion now checks the helper and both async completion call sites. Desktop/vault/identity and PostgreSQL/TNACC jobs passed; TypeScript/build were skipped. Do not treat run #475 as green. W03 remains partial and all W01–W07 roadmap items remain active.


## 2026-12-15 — W03 CI regression follow-up (run #476)
- Start-of-batch main was `6a576b7247ce6adb0ad90f539f09f3aaf262e1eb`; GitHub Actions run [#476](https://github.com/1topstarai/entamilnadu/actions/runs/49519566268) completed with failure in `pnpm test:my-connect` at the source assertion on line 143. All other jobs passed: storefront PostgreSQL, My Connect PostgreSQL and TNACC. TypeScript and Next production build did not run because the build job stopped at the failing test.
- Root cause: the test's regex literal was double-escaped (`\\\\(`), so it searched for a literal backslash before `(` rather than the two helper call sites. The runtime implementation's `isCurrentOutgoingCall(callId)` predicate and both call sites were intact. Corrected the regex to match the actual source call syntax; the assertion still requires at least two call sites.
- Exact targeted command: `pnpm test:my-connect`. No local checkout/dependency runner is available in this execution, so this correction awaits CI. No local test, TypeScript, production build or browser acceptance is claimed.
- W03 B07.02 remains advanced, not complete. The call-control UI still does not create an `RTCPeerConnection`; signed offer/answer/ICE schemas and consent checks are preparation only. No TURN credential provider, media, chat/history, file/screen sharing, production migration or two-account browser test is verified. W01–W07 remain active; feature gates OFF; no deployment.


## Active W01–W07 execution evidence — 2026-12-15

All seven strategic workstreams remain permanent active roadmap items; implementation backlog IDs remain nested under their original parent workstreams. Latest verified CI run #476 failed only at the My Connect source-regression assertion; PostgreSQL and TNACC jobs passed, while strict TypeScript and production build were skipped. Do not treat this as a green baseline. The correction and exact evidence are recorded in `docs/BROWSER-FIRST-BATCH-PLAN.md` and `docs/DEVELOPMENT-HANDOVER.md`. W01 integrated browser acceptance, W02 real ONNX/GGUF runtime and verified Tamil/English outputs, W03 real consented WebRTC/media and browser acceptance, W04 full MCP sessions/SSE interoperability, W05 provider-backed payment/refund and GST/roles, W06 live node execution, and W07 editorial/feed acceptance remain open. D01 remains deferred. No production migrations, feature enablement, payment activation or deployment.


## 2026-12-15 — W04 single MCP transport

The legacy `/mcp` handler has been reduced to a centrally gated, Redis-limited compatibility redirect to `/api/mcp`. The latter remains the only MCP protocol and execution implementation, using the shared deterministic public registry. This removes duplicate configuration and registry drift; it does not imply full MCP acceptance or enable public access. See `docs/PUBLIC-TOOLS-API-MCP.md`.



## 2026-12-15 — W04 MCP alias redirect semantics and CI regression repair

- CI #479 identified one failed assertion in `pnpm test:public-tools`: the regression expected a literal `status:308`, while the source used `Response.redirect(...,308)`. The implementation's redirect was valid; the assertion targeted the wrong syntax.
- Corrected the source contract to check the actual redirect API. GET/OPTIONS use 308; POST uses 307 so MCP request bodies and methods are preserved when clients follow the alias. The alias remains gated, rate-limited and non-executing.
- CI #479: catalog, artifacts, CSV, Desktop, vault, identity, My Connect, private MCP, AI Engine, feature, storefront PostgreSQL, My Connect PostgreSQL and TNACC checks passed. The public-tools assertion failed before account tests, TypeScript and Next production build; those steps are not accepted for #479.
- New tests assert both redirect classes and absence of a duplicate protocol/registry implementation. No local environment test is claimed; fresh CI is required. No feature gate, migration or deployment changed.
## 2026-12-16 — W05 date-range follow-up status reporting

Advanced W05 B03.05/B03.12: private POS date-range variance review and confirmed CSV include the latest follow-up status for each saved close. Status uses the newest ISO timestamp; private investigation/review note text remains encrypted and is not exported. Balanced dates remain distinct. POS unit and Chrome real-IndexedDB regressions plus TypeScript passed. Physical cashier-device and cross-profile acceptance remain open. No payment, feature or deployment activation.

## 2026-12-16 — W05 private inventory stocktake

Advanced W05 B03.05–09 with encrypted, append-only physical count snapshots in account POS. Snapshots compare selected physical quantities against the private ledger, preserve historical expected quantities, and flag later ledger drift without changing accounting or stock. Regression tests cover validation, backup encryption, lock/unlock persistence, stale detection and zero ledger mutations. Chrome and Edge browser regressions, TypeScript and the 576-page production build passed. External font fetches logged DNS failures but did not fail the build. Physical-device and cross-profile acceptance remain open; no public stock projection or feature activation.

## 2026-12-17 — W05 inventory count variance follow-up

Advanced W05 B03.05–09 with append-only encrypted follow-up notes on discrepant stocktakes. Timestamp-selected status, idempotent retry, strict count references, Desktop pending-change guard and unchanged ledger are covered by POS unit and Chrome real-IndexedDB tests. TypeScript and the 576-page production build passed; external font fetches logged DNS failures but did not fail the build. Fresh CI is pending. Physical device review and authorized stock adjustments remain separate acceptance/workflows.
