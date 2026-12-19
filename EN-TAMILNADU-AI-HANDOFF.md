# EnTamilNadu continuation handoff

Prepared 18 December 2026. Give this file and the repository URL to the next AI. This is a prioritized continuation checklist. The repository plans remain the source for the complete backlog.

## Starting point

- Repository https://github.com/entamilnadu/entamilnadu_v1.0 (fork of https://github.com/1topstarai/entamilnadu).
- Remote `main` before this batch was `1e473f34a3b22660bdad33c237cdfaa4169c8610`; no push workflow run was visible for it at batch start. CI for its ancestry remains in the source repository [run 50080454934](https://github.com/1topstarai/entamilnadu/actions/runs/50080454934), not the new fork. This fork now accepts pushes. Do not claim a fork CI result until an Actions run is observed. No Vercel deployment was requested or initiated.
- Local checklist count: 68 numbered IDs, 37 marked complete, 31 open. Of the open IDs, 14 are partially advanced and 17 have no recorded progress. Several depend on real devices, production providers, credentials or approvals; counts are IDs, not remaining-effort estimates.
- B02.02 and B02.03 are complete. The catalogue audit verifies unique IDs/titles, no prompt fallbacks, and complete implementation mapping. Four repeated same-unit numeric formula families were reviewed and confirmed to serve distinct domain workflows; generated conversion/GST variants retain unique IDs. The identical running-pace duplicate was replaced with a race finish-time estimate. All B02.03 allocations remain met; personal health calculations stay out of public REST/MCP.
- Latest local evidence: private stocktake unit tests, Chrome and Edge real-IndexedDB POS workflows, TypeScript, and production build passed. Stocktake records stay encrypted, survive lock/unlock, identify later ledger changes, and do not create accounting entries. The build generated 576 pages; external font fetches logged DNS failures, but the build completed successfully.
- Read the most recent entries in docs/DEVELOPMENT-HANDOVER.md and docs/BROWSER-FIRST-BATCH-PLAN.md, then consult docs/MASTER-DEVELOPMENT-PLAN.md for acceptance criteria. Older progress entries describe historical states.
- The previous overnight automation was deleted at its cutoff. Start work only from the next user's instruction.

## First actions

- [ ] Check git status, fetch main once and check CI for the starting SHA. Preserve unrelated edits. In the Windows checkout, next-env.d.ts and tsconfig.tsbuildinfo may appear as generated untracked files.
- [ ] Fix any current CI failure in the same batch. Reuse the existing test harness and relevant project archives.
- [ ] Try approved production model acceptance only when a reachable execution catalogue, an authorized test session, and an approved model ID and revision are available. The documented entamilnadu.ai execution catalogue returned HTTP 404 on the last two checks. Avoid repeatedly polling it without new environment information.
- [ ] If live acceptance remains blocked, take the next independent workflow below. A concrete starting batch is W04 physical-device acceptance for exported Word and PDF documents and local Tamil speech, or W05 private POS reconciliation if the W04 work depends on unavailable devices.

## Prioritized queue — 14 partially advanced open IDs

This is an ID-level count: B02.05, B02.10; B03.01, B03.04, B03.06–08, B03.10; B04.02–03; B05.05–06; B07.02–04. The original audit corrected an earlier miscount by removing B04.09–12 (complete) and adding B03.10, B04.03, B05.05–06. B03.02, B03.09, B03.12, B04.01, B05.01, B06.02 and B07.01 have since closed at repository acceptance. B03.02 physical recovery/storage-pressure checks, B05.01 live Redis/upstream, and B07.01 manual migration/two-account acceptance remain under B06.03. Do not close an ID just because its local code exists. For security and provider decisions see `docs/SUPABASE-SECURITY-SOURCE-AUDIT.md` and `docs/OPEN-API-PROVIDER-REVIEW.md`.

1. **W01 account and recovery security — B03.01, B03.04.** B03.02 encrypted vault/recovery is closed at repository acceptance; physical cross-device and natural storage-pressure checks remain B06.03. Finish remaining authorized workspace migration. Live two-account Supabase and assistive/physical-device checks need authorized accounts/devices.
2. **W05 private commerce and public boundary — B03.06–08.** Finish account-scoped storefront/order/inventory/reconciliation. Keep stock, ledger and buyer records private. B03.10 and B05.05–06 need approved pricing/merchant setup before activation; work on reversible local validation only.
3. **W02 routing and model governance — B04.02.** Live provider quality and retention checks require approved credentials and an authorized model revision.
4. **W04 calendar and documents — B02.05, B02.10.** Calendar tests now cover the sourced bilingual 2026 Gazette display and its exact scope. Continue almanac/event reference validation and browser export/keyboard checks; physical speech, print and external Word acceptance need suitable devices/apps.
5. **W04 discovery — B04.03.** Inspect the referenced `topstar.ai/explore` experience before adapting; the web reference was inaccessible on the last check, so defer source-dependent UI decisions and continue independent work.
6. **W03 peer workflows — B07.02–04.** Continue deterministic consent, teardown and privacy coverage; live two-account/network, TURN and media acceptance needs separate authorized peers and infrastructure. B07.01 source acceptance is complete; its manual migration/live check is tracked under B06.03.
7. **W05 payment readiness — B03.10, B05.05–06.** Payment activation remains gated by explicit pricing/merchant/compliance approvals. B05.01 Open API implementation is complete at repository acceptance; live Redis/upstream availability remains under B06.03, and Open-Meteo use defaults off unless non-commercial eligibility is confirmed.

First queue item advanced in this batch: extended the CI-wired Chrome local-tools suite to exercise the calendar holiday card in English and Tamil, validate the Gazette link and limited applicability, confirm the banks-only entry and verify 2026 entries do not leak into other years. Browser regression passed. B02.05 remains open for astronomical and regional-calendar validation.

W01 queue advancement: `scripts/test-desktop-browser.mjs` verifies account A → B on bfcache resume, active `SIGNED_IN` switch from B → A, per-account vault state (`Prepare vault` for B versus `Unlock` for A), and sign-out clearing the identity in the production `useDesktopAccount`/`VaultSettings` components. `npm.cmd run test:desktop-browser` passed. A subsequent account-isolation review found and fixed a local chat persistence race: after an account key changed, the save effect could run before its matching local history loaded and write the previous in-memory list into the new account key. `ChatWorkspace` now clears history before reading a changed key and permits persistence only after that exact key has loaded; malformed stored JSON is left untouched for recovery. `scripts/test-chat-account-isolation.ts` and standalone TypeScript passed. W01 acceptance remains open for real two-account auth, mobile, screen-reader and physical storage pressure; this local regression advances B03.01/B03.04 without closing them.

W05 queue advancement: the public `/s/[slug]` route now passes profiles and catalog rows through an explicit runtime allowlist before responding. Sensitive organization/owner IDs, billing data, inventory links, supplier/cost/stock fields are excluded even if present on source objects; malformed public rows are dropped, and public responses remain no-store. `npm.cmd run test:storefront` covers those projections. B03.09 has since closed on these projection and private-app-independence criteria; tenant membership, live RLS and storefront-to-private-ledger operational acceptance remain open under related IDs.

W05 order authorization advancement: database-level `guard_storefront_order_status_transition` now enforces the same received → accepted/rejected/cancelled and accepted → fulfilled/cancelled state machine as the seller API. This closes a direct authenticated-DB update bypass for skipping states. The PostgreSQL fixture now checks that a skipped transition is rejected without adding an event and that sellers cannot mark payment as paid through direct table updates. `scripts/test-storefront-orders.ts`, standalone TypeScript and `git diff --check` passed. The PostgreSQL fixture could not be run locally because PGHOST/PGUSER/PGDATABASE are unavailable; verify it in CI before claiming DB-level runtime acceptance. This advances B03.06/.09; payment remains explicitly unverified and private inventory is not mutated.

## Remaining work by milestone

### W01 Desktop, identity and vault

- [x] B01.01 and B01.04. Shared registry inventory and route/dependency mapping now cover stable application IDs, source paths, categories, authentication, execution surfaces, MCP scopes, and declarative feature gates. Real account/device acceptance remains separately open.
- [ ] Verify real two-account Supabase sign-in, account switching, browser suspension and logout, including physical mobile and screen-reader use. These live checks remain open under B03.01 and B06.03.
- [x] B03.02 repository acceptance. Vault/recovery unit tests and Chrome Desktop lifecycle tests pass; physical cross-device restore and natural storage pressure remain B06.03.
- [ ] B03.03–04. Finish authorized workspace migration and evaluate encrypted Drive backup separately when the provider setup and consent are available.

### W02 Unified AI Engine and approved models

- [x] B04.01. Audited the previously inspected Topstar AI and model-aggregator routing candidates; configured one finite server provider list, bounded timeout policy, consent-aware routing/failover, existing quota enforcement, and privacy-safe admin-only provider telemetry. See `docs/AI-PROVIDER-REVIEW.md`. `test:ai-cloud`, `test:ai-engine`, TypeScript and `git diff --check` passed. Live provider quality/retention remains B04.02.

- [x] B04.13. Model Manager mobile actions wrap at narrow widths; its browser regression runs at 375 px. Existing browser/native/ONNX suites cover local execution, cancellation, account changes, storage lifecycle and encrypted Tamil Docs round trips.
- [x] B04.14. Chat and consented Model Manager inference now enter one server gateway and shared engine route policy. `test:ai-engine` verifies adapter routing/cancellation and guards both routes against direct provider calls.
- [ ] Live production-model acceptance remains open. Run `scripts/test-ai-onnx.mjs` with the documented settings in “Read-only production model acceptance”; keep Playwright authentication state outside the repository and use a synthetic known-answer prompt. A previous attempt received HTTP 404 from the production execution catalogue; no authorized session or approved revision is available here.
- [ ] Verify live catalogue approval and immutable artifact/hash, reviewed excerpt selection from encrypted Tamil Docs, local generation, reviewed encrypted result, lock and recovery. The real Chrome ONNX runtime already passes this round trip with a trained test fixture. The approved production model run is still open.
- [ ] Validate trained-model quality, device resource limits, and any intended disconnected execution policy. The current external runner checks online catalogue approval during execution. Verify actual Cloud providers and complete migration of remaining AI callers through the shared engine. Shared compute depends on signed BACC approval under W06.

### W03 My Connect, tools and MCP

- [ ] B07.02–04. Run live two-account signaling across browsers and networks. Chrome and Edge tests exercise signed signaling through a simulated relay, direct Tamil text, a 12 KiB UTF-8 file mode, explicit recipient consent, opt-in encrypted transcript copies and vault-lock teardown. B07.01 source-level acceptance is complete; live migration/account verification remains B06.03.
- [ ] Finish approved TURN fallback, consented voice/video and screen sharing, and any wider file handling. Preserve feature gates and review consent and lifecycle before expanding the payload or media surface.
- [ ] Verify external MCP interoperability. Keep public tools separate from private encrypted documents. B03.11 local consent, scope, revocation, expiry and unlocked-data tests and B05.03–04 transport/privacy protocol acceptance are complete; the private broker is not yet a network MCP transport.

### W04 Tamil applications and document workflows

- [ ] B02.10. Verify real print/PDF output and external Word compatibility. The browser tests confirm text-only print handoff with a mock, escaped HTML, selection JSON and actual DOCX re-import. Tamil text, tabs and blank lines survive a DOCX round trip within the 30,000 UTF-16 unit limit.
- [ ] B02.10. Verify that physical devices actually provide local Tamil recognition and voices. Browser regressions cover the local-only policy for encrypted documents and teardown on lifecycle changes. Continue keyboard, font and artifact interoperability acceptance. Existing editor work includes reviewed TXT/JSON/DOCX import, selective export, encrypted autosave, text review and letter analysis, and offline model input/output.
- [x] B02.01. `docs/TOOL-INVENTORY.json` inventories 540 AI prompt templates, all 251 Instant Tools and all 167 public execution contracts, with per-entry implementation, test, MCP and deployment statuses. Current counts: 251 implemented Instant Tools, 150 tested Instant Tools, 167 MCP-ready contracts, 0 deployed/verified. AI prompt schema validation is separately counted and is not inference-quality acceptance.
- [x] B02.02. Audited the Instant Tools catalogue for duplicate IDs/titles, generic prompt fallbacks, and repeated numeric formula/unit combinations. The one identical pace calculation was replaced with a race finish-time estimate. Remaining same-unit formula families and generated conversion/GST variants were reviewed as distinct domains/parameters. Catalogue search uses visible text labels with decorative icons hidden from assistive technology.
- [x] B02.04. Audited numeric, CSV, Excel, QR/barcode, PDF, image, games, weather, currency and air-quality workflows. Browser regressions cover local file transformations and games, assert no external requests for local-only tools, and stub only declared weather/currency providers; existing suites cover numeric, CSV/Excel and QR/barcode. B02.11's all-tool shared-contract/privacy audit remains open.
- [x] B02.11. All 167 public API/MCP contracts now carry Tamil/English titles and root/property schema descriptions, plus stateless/no-persistence/no-third-party/no-private-vault privacy metadata and bilingual sensitive-input notices. The generated inventory records explicit privacy/execution policy for all 251 Instant Tools and 540 AI templates. Contract and inventory tests enforce the declarations; personal health tools stay excluded.
- [x] B02.03. All allocated categories meet their targets, including 10 local-only health calculations. Inventory and browser assertions verify category totals; health tools are not public MCP/API contracts.
- [ ] B02.05–09. Verify Calendar/Jathagam/compatibility conventions and source data, then verify Tamil Library editions, licensing and coverage before claiming acceptance. Continue reader, search, audio and citation-aware workflows on verified content.
- [ ] B02.05. Calendar regression checks four dates, event transitions, lunar-month bounds, invalid dates/coordinates, and eclipse ordering/visibility structure. Tests now compare the 2026 total and partial lunar eclipse classes, greatest-eclipse times, and phase boundaries with NASA's catalog within its nearest-minute precision (`npm.cmd run test:calendar` passed). The Tamil calendar UI also shows the complete, bilingual 2026 Tamil Nadu Gazette holiday list (G.O. 708), including the bank-only account closing and its applicability scope. Regional Panchanga conventions, broader astronomy/almanac validation, future-year holiday coverage, and full calendar acceptance remain open.

## 2026-12-18 — B02.05 eclipse checks and calendar input hardening

Extended calendar regressions for eclipse ordering, bounded obscuration/altitudes, lunar phase windows, sampled local visibility ranges, and invalid observer/date values. Hardened `calendarEclipses` against noncanonical and impossible ISO dates (including normalized dates such as February 30). `npm.cmd run test:calendar`, `npm.cmd run typecheck`, and `git diff --check` pass. These checks are structural; eclipse visibility and calendar conventions still need comparison with authoritative almanac/reference data. GitHub Actions for parent `d76f1d1` reports no push workflow runs. The shell cannot resolve github.com, so only the connected GitHub API can sync this local batch; do not call the changes merged until the commit SHA and ref are verified. No deployment.

### W05 Commerce, POS and One2

- [ ] B03.06–08. Reuse the existing encrypted Our Shop, POS, inventory and reconciliation foundations. Validate storefront orders and account-scoped inventory workflows before expanding business integrations. B03.05 local encrypted shop workflows passed unit and Chrome acceptance.
- [x] B03.12 POS integrates encrypted Shop inventory, cashier checkout/close, ledger, billing, receipts and reports. Unit, encrypted-storage and real Chrome IndexedDB offline/cross-tab regressions cover atomicity, privacy, failed-operation immutability, concurrency and account isolation. Physical cashier-device acceptance remains under B06.03.
- [x] B03.09 Validate explicit public projection and separation from the private vault and Our Shop. Runtime allowlists, malformed-row rejection, no-store responses, no vault access in the public route, and independent public/private gates are covered by `test:storefront` and `test:features`. Paid entitlement expiry remains in B03.08.
- [ ] B03.10, B05.05–06. Payments, paid slugs, prices and donations require the relevant approvals and verified merchant/provider setup. Keep activation deferred until then.

### W05 Central public data providers

- [x] B05.01 repository acceptance. `GET /api/open-data` provides the fixed allowlisted operations, schemas, bounded cache/payload/timeouts, attribution, bilingual disclosure and durable fail-closed quotas. Open-Meteo defaults off until server-side non-commercial eligibility is confirmed; commercial usage requires a separately reviewed plan. Live Redis/upstream availability remains B06.03.
- [x] B05.02. Evaluated Open-Meteo, Frankfurter, OSM Nominatim and India OGD terms, quotas, attribution and suitability in `docs/OPEN-API-PROVIDER-REVIEW.md`. Nominatim and individual OGD datasets stay unintegrated until app-wide limits or dataset-specific schemas, freshness and terms are checked.

### W06–W07 BharatAICompute Consortium and release acceptance

- [x] B06.04. Shared Super Admin token validation rejects missing/short secrets and incorrect or malformed Bearer tokens. Feature-policy regression covers every dependency edge and verifies privileged/unfinished gates remain off by default. `.env.example` documents the server-only 32-character minimum. No live production secret was inspected or modified.

- [x] B04.04 source review. The schema overlap and review findings are recorded below and in `docs/DEVELOPMENT-HANDOVER.md`.
- [ ] B04.05–08. Validate BharatAICompute Consortium migrations, keys, enrollment, roles, runtime health, quotas and institution approvals before enabling Shared inference. Apply production migrations or configure secrets only with separate authorization.
- [ ] B05.07–08. Verify En Tamizhagam district coverage and feed provenance, deduplication, expiry and editorial review. Scheduling and live publication need approval.
- [ ] B06.01–07. Complete browser/mobile, accessibility, performance, isolation and release acceptance. Record tested behavior, outstanding risks, rollback and actual coverage.

### B04.04 repository review completed (2026-12-19)

B04.04 is complete for its source-review criteria. Routes use `public.bacc_*` tables/RPCs from `bacc/database/schema.sql`; the four `bacc/supabase` migrations define a distinct `bacc.*` schema and contract. Keep this migration overlap explicit: the tracks are not interchangeable, and no production migration is claimed. Reviewed server-side role scoping, college-admin token issuance, SHA-256 enrollment-token/node-credential storage, timing-safe node-token verification, Ed25519 configuration signing, and the agent's HTTPS, atomic restrictive state-file writes, signature/node checks, and no-runtime boundary. `python -m py_compile agent.py test_agent.py` passed. `python -m unittest -v` could not import tests because `cryptography` is missing locally; pip could not reach PyPI because DNS resolution failed. Standalone TypeScript and `git diff --check` passed. Run the signature suite on dependency-equipped CI before treating its tests as passed. B04.05–08 remain open for migration/key setup, central registry integration, safe runtime and live institution acceptance. No production credentials or deployment changed. Fork Actions still has no run/status for the baseline commit, so local tests are not CI evidence.

## Delivery contract for each authorized batch

1. Work on one substantial, coherent workflow. Preserve existing Tamil-first UI, encrypted account storage, Super Admin controls and the browser-first architecture.
2. Test with the relevant scripts from package.json and .github/workflows/ci.yml. Common targets are npm run test:ai-onnx, test:ai-browser, test:desktop-browser, test:connect-browser, test:private-mcp, test:account-documents, typecheck and build. On Windows use npm.cmd when appropriate. Run the standalone typecheck separately from Next build because generated types can change during a build.
3. Update the existing backlog and handover with actual results. Close an ID only when the acceptance criteria are met. Mark simulated, fixture and live results distinctly.
4. When authorized to ship a batch, make exactly one non-force commit to main, use the established [skip vercel] marker, and verify the remote SHA. Do not deploy through Vercel, activate unfinished features, change credentials, run production migrations or enable payments without separate authorization.

## 2026-12-17 — B02.03 category targets and local health tools

Added ten bilingual, deterministic health measurements to the Instant Tools numeric engine: BMI, waist-to-height ratio, age-based heart-rate estimate, user-selected heart-rate estimate, running pace, self-set activity-goal progress, self-set hydration-goal progress, pulse average, weight-change rate and logged-sleep average. The UI labels results informational, on-device, and not medical diagnosis/treatment guidance. Inputs have bounded and cross-field validation. Health data remains excluded from public REST/MCP execution. Chrome coverage runs all ten workflows, checks the Tamil and English disclaimers, and asserts zero outbound requests. Formula references are recorded in the implementation.

All B02.03 category allocations now meet their targets. `docs/TOOL-INVENTORY.json` records 540 AI templates, 251 implemented Instant Tools, 150 tested tools (including all ten browser-tested health tools), 167 public execution contracts and zero deployed/verified tools. W01–W07 checklist count is 68 total / 24 complete / 44 open. B02.02, B02.04 and B02.11 remain open for placeholder, duplicate and privacy audits. `test:public-tools`, `test:environment-tools-browser`, `test:tool-inventory`, standalone TypeScript and `npm.cmd run build` passed; the build generated 576 pages, with two nonfatal remote asset DNS errors. This commit's CI is pending verification after push. No deployment or feature activation.

## 2026-12-17 — B02.02 duplicate and placeholder audit (partial)

The Instant Tools catalogue audit found one duplicate calculation: health “running pace” duplicated the existing pace tool. Reworked that health workflow into an estimate of race finish time from a training pace and race distance, keeping its established local-only ID and health allocation. Added inventory assertions for unique stable IDs, unique normalized display titles, and zero prompt-fallback placeholders. Implementation coverage remains 251/251; no prompt fallbacks remain. The generated inventory continues to mark implementation, test status, public execution and deployment separately.

`test:public-tools`, the Chrome browser workflow for all ten health tools (including the distinct finish-time estimate), `test:tool-inventory`, standalone TypeScript and production build passed. The build generates 576 pages and can log nonfatal external asset DNS errors in this environment. This batch advances but does not close B02.02; W01–W07 checklist remains 68 total / 24 complete / 44 open. B02.04 and B02.11 broad functionality/privacy audits remain open. Parent CI run 50065835910 passed; this batch's CI will be verified after push. No deployment or feature activation.

## 2026-12-17 — B02.02 catalogue overlap audit

Completed the semantic duplicate review for the Instant Tools catalogue. The numeric formula audit records four same-output-unit formula families: plot coverage/germination/attendance, print cost/crop revenue, grain moisture/harvest loss, and speech duration/pump duration. Their input meanings and product categories are distinct, so they intentionally share arithmetic. Generated unit conversions and GST rates likewise share a parameterized implementation but retain distinct source/destination or rate IDs. The only duplicate user workflow found was running pace, replaced in the preceding commit by a pace-based race finish-time estimate. Automated checks enforce unique normalized IDs and titles, complete 251/251 implementation mapping, zero prompt fallbacks, and an allowlist of reviewed formula families. Tools Hub result buttons retain text labels as accessible names while decorative Lucide icons are hidden from assistive technology.

`test:tool-inventory` now checks the formula-family allowlist and catalog invariants; `test:public-tools`, `test:environment-tools-browser`, TypeScript and production build passed. The build generated 576 pages with two nonfatal external-asset DNS errors. Baseline `eee15df` CI passed (run 50077504101); new-commit CI will be checked after push. B02.02 is closed; W01–W07 checklist is 68 total / 25 complete / 43 open. B02.04 and B02.11 remain open. No deployment or feature activation.

### Latest W05 continuation note

Private close-out now records cash, UPI and bank inflows and outflows in encrypted history. A later movement requires recalculating the review and saving a separate close. Two-tab offline reconciliation now passes against real encrypted browser storage. Continue with operational reconciliation and validate the local workflow on physical cashier devices. Different browser profiles and devices have separate ledgers. See npm run test:pos-browser for the two-tab regression. See the latest development handover for test evidence.

### Latest POS operational continuation

Private POS now has encrypted denomination tally evidence and reopens it in close history and export. The same-browser offline regression covers tally entry, stale ledger refresh, concurrent submission and report download. The next operational work is physical cashier-device acceptance and reviewing recurring variance over a business-date range.

### Latest POS variance continuation

The encrypted close history now supports an inclusive business-date variance review and an explicitly confirmed CSV. It uses the latest saved close per date and keeps missing dates separate from balanced dates. Continue with physical cashier-device acceptance and operational reporting gaps from W05. See the latest handover and npm run test:pos-browser for evidence.

### Latest POS variance follow-up

Cashiers can append encrypted investigation or review notes to a saved nonzero close. The range report shows the latest status for its selected close. Private notes stay in the Shop vault and encrypted backups. Continue with physical cashier-device acceptance or the next independent reconciliation gap.

### Latest W01 recovery continuation

Complete encrypted recovery now resumes automatically from a local encrypted journal on unlock. During pending recovery, preserve this site's data and keep the original backup. Chrome acceptance covers injected import and cleanup failures. Physical-device recovery and natural quota pressure remain open.

### Latest W01 keyboard continuation

The native Applications launcher manages focus, and inactive windows stay out of keyboard navigation at mobile widths. Run npm run test:desktop-keyboard for the real component regression. Next acceptance gaps include physical mobile and assistive technology, live account switching, and device recovery under natural storage pressure.

### Latest W05 POS variance-report continuation

The inclusive business-date variance CSV now includes the latest follow-up status for each selected close (`balanced`, `unreviewed`, `investigate`, or `reviewed`). It never exports encrypted follow-up note text. The UI and confirmation state disclose that status is included and that the export is plaintext. Unit and Chrome real-IndexedDB POS regressions cover timestamp ordering, status-only export, and private-note exclusion. Physical cashier-device testing and cross-profile workflows remain open.

### Latest W05 private inventory count continuation

Cashiers can save a physical product count against the current private ledger in encrypted Shop history. Counts are append-only snapshots and do not adjust stock, cash, receivables, or the transaction journal. History captures product names and expected/count/variance quantities, and flags when later ledger activity makes an old expected quantity stale. Blank products are skipped, quantities are bounded, and unsaved counts participate in the Desktop pending-change guard. Unit tests and Chrome/Edge real IndexedDB flows verify validation, encrypted lock/unlock persistence, stale review, pending-change protection and unchanged ledger. Physical cashier-device acceptance remains open.

### Latest W05 inventory variance follow-up

Each nonzero stocktake can now receive append-only encrypted notes marked Needs investigation or Reviewed. Notes attach to the exact saved count, and the current status is selected by the newest event timestamp. Identical retry IDs are idempotent; conflicting IDs and references to balanced/nonexistent counts are rejected. Notes stay in Shop encrypted storage and do not adjust inventory or the ledger. Chrome real IndexedDB verifies status history, lock/unlock persistence, encrypted-at-rest privacy, pending-change protection and no ledger mutation. Local unit, TypeScript and production build passed; the build generated 576 pages. External font fetches logged DNS failures but did not fail the build. Physical cashier-device acceptance remains open.

### Latest W04 spreadsheet export safety continuation

B02.04 remains partial. CSV exports from the local CSV tools and Excel workbook tool now share a serializer that neutralizes formula-leading cells after ASCII controls, whitespace and BOM while preserving quoted Tamil text and delimiters. CSV-to-XLSX imports preserve formula-looking CSV values as text cells. Local unit tests and a browser regression covering CSV sorting/download, CSV-to-XLSX, XLSX-to-CSV, Tamil text, formula strings, and zero external requests passed. Standalone TypeScript and the 576-page production build passed; the restricted build environment logged DNS failures for remote fonts without failing. CI for previous baseline `b3bb008` passed (run `49873206882`); new-commit CI remains pending. Next unblocked acceptance is the next W04 local tool privacy/interoperability gap; live devices and external Word/PDF remain separate acceptance work. No deployment.

### 2026-12-17 · Six local CSV workflow acceptance

Extended W04 browser regressions to exercise six actual CSV workflows: sort, filter, deduplicate, column selection, transpose and merge. Each uploads fixtures and downloads output in Chrome; assertions cover transformations, formula neutralization and Tamil preservation. All six passed alongside existing CSV-to-XLSX and XLSX-to-CSV checks. `npm.cmd run test:csv-browser`, `npm.cmd run test:csv`, and `npm.cmd run typecheck` passed. Previous commit `2ff002c15e95232d7ba3bc3f547817ce474bc545` CI passed (run `49877077562`). This follow-up CI is pending. Broader B02.04 acceptance, including physical devices, QR/barcode, PDF and external spreadsheet applications, remains open.

### 2026-12-17 · JSON spreadsheet export safety

W04 B02.04 advanced: JSON-to-CSV now uses the same formula-safe CSV serializer as the other local spreadsheet exporters. This closes the gap where NUL-prefixed formulas were not neutralized consistently. Chrome coverage verifies formula-like cells after NUL/BOM, Tamil with commas, and offline export. CSV unit tests, the full CSV/XLSX browser suite, standalone TypeScript and the 576-page production build passed; remote font fetches logged DNS failures without failing the build. Parent CI `49879424525` for `ea376ab7` passed. This commit's CI remains pending. Continue with other W04 local tools and external format/device acceptance.

### 2026-12-17 · Ten QR and barcode acceptance workflows


### 2026-12-17 · W02 shared AI gateway and W04 tool inventory

Closed B04.13, B04.14 and B02.01. Model Manager actions now wrap within a 375 px mobile layout; existing local inference tests verify browser/native/WASM/ONNX/GGUF lifecycle, cancellation, account separation, approval revocation and encrypted Tamil Docs round trips. Chat and the consented Model Manager API now pass through one server gateway and the shared AI route policy; route tests reject direct provider calls. Added a reproducible 747-entry catalogue inventory and a separate list of all 133 public execution contracts. It records 207 implemented, 140 tested, 133 MCP-ready contracts and zero deployed/verified Instant Tools; AI schema validation is counted separately from inference quality.

Passed `test:ai-engine`, `test:ai-cloud`, `test:ai-browser` (Chrome at 375 px), `test:ai-native`, `test:ai-wasm`, `test:ai-gguf`, `test:ai-onnx` (actual ONNX Runtime Web in Chrome), `test:tool-inventory`, `test:public-tools`, `test:csv`, `test:csv-browser`, `test:code-tools-browser`, `test:desktop-tool-policy`, `typecheck` and `build` (576 pages). The restricted build logged nonfatal DNS failures fetching remote fonts. Baseline CI for `f67c1d3` passed (run `49958028618`); this commit's CI is pending. Production approved-model/provider acceptance, the remaining B02.02–04/11 audits, and deployment verification remain open. No feature flags, migrations or Vercel deployment.
### 2026-12-17 · CSV browser CI race correction

CI run 49949196826 failed in the existing CSV browser test when the merge fixture attempted multiple upload before React committed the new `multiple` file input. Added a browser wait for the input state before setting merge files; no product code changed. `npm.cmd run test:csv-browser`, `npm.cmd run test:code-tools-browser` and `npm.cmd run typecheck` pass locally after the fix. New CI is pending. This was a test synchronization issue, not a CSV export failure.

### Latest W02/W04 Instant Tools continuation

Added 10 distinct stateless environmental and energy calculators to the existing numeric execution core: roof harvest, storm runoff, irrigation volume, solar yield and panel sizing, cooling degree-days, evaporation loss, water heating energy, energy cost and carbon estimate. The existing battery runtime calculator remains the single implementation. New tools have English/Tamil labels, client-side calculation, shared REST/MCP contracts, and explicit bounds for percentage inputs. Weather/air-quality moved into the weather category; the category now has 16 tools (target: 15). B02.03, B02.04 and B02.11 advanced but remain open because other categories and broader functionality/privacy acceptance are unfinished. `test:public-tools`, the Chrome environmental-tools browser regression, `test:tool-inventory`, standalone TypeScript and the production build (576 pages) passed. The restricted build logged nonfatal DNS failures fetching remote assets. New-commit CI is pending. No deployment or feature activation.

### Latest W02/W04 math allocation continuation

Added greatest-common-divisor and least-common-multiple calculators to the existing numeric execution core. Both require positive safe integers no greater than 10,000,000, have Tamil/English labels, run in the browser, and use the shared public REST/MCP contract. The math category now has 20 tools; weather/environment remains at 16. B02.03 is still open because finance, land/construction, everyday, education, health and other acceptance targets remain unmet; no B02 ID is closed by this subset. The 68-ID checklist currently has 23 complete and 45 open. `test:public-tools`, the Chrome numeric-tool UI regression, `test:tool-inventory`, TypeScript and production build passed; build generated 576 pages with nonfatal remote asset DNS errors. Parent Actions run 49991357010 passed. New commit CI should be verified after push. No deployment or feature activation.

### Latest W02/W04 education and science continuation

Added 10 deterministic physics and chemistry calculators—density, molarity, Ohm's law voltage, kinetic energy, force, work, pressure, wave frequency, heat energy and pendulum period—to the existing numeric engine. Inputs, labels and results are local; schemas and execution reuse the existing public REST/MCP contract. The education/science category advanced from 6 to 16 tools. B02.03 remains open with four science/education tools and other category allocation/privacy checks outstanding. B02.02, B02.04 and B02.11 remain open; no ID is closed. `test:public-tools`, Chrome Tamil/English science UI with zero outbound requests, inventory check (769 entries, 229 Instant Tools, 155 contracts), TypeScript and production build (576 pages) passed. Build reported nonfatal DNS failures for remote assets. Parent CI run 49991357010 passed; follow-up main CI run 50030542211 also passed. The 68-ID checklist remains 23 complete / 45 open. No deployment or feature activation.

### Latest W02/W04 education and finance allocation continuation

Added four more education/science calculators (electrical power, resistance, spring energy, hydrostatic pressure) and four finance calculators (loan-to-value, debt-to-income, savings rate, compound annual growth). All have bilingual inputs and are available through the shared numeric UI and public REST/MCP contract. Education/science and finance now each have 20 tools. B02.03 remains open because everyday (17/20), land/construction (19/20), health (0/10) and broader functionality/privacy acceptance remain incomplete. No backlog ID is closed. Inventory now contains 777 entries: 540 AI templates, 237 Instant Tools and 163 public execution contracts. `test:public-tools`, Chrome UI with no outbound requests, inventory, TypeScript and build results are recorded in the development handover. Parent CI run 50030542211 passed; verify current commit CI after push. Checklist count remains 23 complete and 45 open. No deployment or feature activation.

### Latest W02/W04 household and construction allocation continuation

Added three household calculators (tip split, household cost per person/day, recipe cost per serving) and a stair stringer geometry estimate. The three count inputs require bounded positive integers; the tip percentage is bounded. The stair calculation is geometric only and does not validate structural design. All four use bilingual input labels and the existing shared numeric UI/REST/MCP path. Everyday now has 20 tools; land plus construction totals 20. B02.03 remains open for the missing health allocation (0/10) and broader functionality/privacy acceptance. Inventory now has 781 entries (540 AI, 241 Instant Tools, 167 public contracts). Public execution, Chrome UI, inventory, TypeScript and build checks passed; the build generated 576 pages with nonfatal remote asset DNS failures. Parent CI run 50047450913 passed; current commit CI will be checked after push. Checklist remains 68 total / 23 complete / 45 open. No deployment or feature activation.

### 2026-12-18 — B02.04 local tools functionality and privacy audit

Added `test:local-tools-browser` to CI. Its Chrome workflow exercises PDF metadata read/edit and download, image metadata and grayscale conversion/download, Tic Tac Toe and Falling Blocks, plus weather, air-quality and currency UI flows. PDF, image and games are checked for zero network access; only the declared weather, air-quality and currency endpoints are mocked, and unexpected requests fail the test. Existing numeric, CSV/XLSX and QR/barcode suites cover the other B02.04 domains. B02.04 is complete (68 total / 26 complete / 42 open); B02.11 remains open. Focused browser suites and TypeScript passed locally. CI on the new fork is pending after push. Repository continuation target is `entamilnadu/entamilnadu_v1.0`. No deployment or feature activation.

### 2026-12-18 — W05 Open API provider gateway and B05.02 review

Weather, air-quality and currency UI now call the bounded same-origin `/api/open-data` gateway. Supported operations are fixed geocode, seven-day forecast, air-quality and latest-rate requests. The server validates query allowlists and response shapes, rounds coordinates for caching, limits provider payloads to 256 KiB, disallows redirects, uses a five-second timeout, returns provider/retrieval/cache headers and requires durable Redis quotas with SHA-256-hashed caller keys. Tamil/English UI now discloses search/currency metadata sent through EnTamilNadu and credits Open-Meteo, CAMS ENSEMBLE and Frankfurter. No provider network access is made during tests.

`npm.cmd run test:open-api`, `npm.cmd run test:local-tools-browser`, standalone TypeScript passed. Production build was still in progress at note time; update from actual result. B05.02 is closed after official-source review documented in `docs/OPEN-API-PROVIDER-REVIEW.md`. B05.01 remains open until deployed durable Redis and upstream/license eligibility are verified. Local checklist: 68 total / 27 complete / 41 open. GitHub writes to the new fork remain blocked (403 for `CMKIXVI`); current remote main `8947ad5`, with B02.04 commit `68ac7cd` and this batch not pushed, so no fork CI result. No Vercel deployment or feature activation.

### 2026-12-18 — W05 Open API provider gateway and B05.02 review

Weather, air-quality and currency UI now call the bounded same-origin `/api/open-data` gateway. Supported operations are fixed geocode, seven-day forecast, air-quality and latest-rate requests. The server validates query allowlists and provider response shapes, rounds coordinates for cache reuse, limits upstream payloads to 256 KiB, disallows redirects, uses a five-second timeout, applies a bounded cache, returns provider/retrieval/cache headers and requires durable Redis quotas with HMAC-SHA-256 keyed caller identifiers. Tamil/English UI discloses provider data transfer and credits Open-Meteo, CAMS ENSEMBLE and Frankfurter.

`npm.cmd run test:open-api`, `npm.cmd run test:local-tools-browser`, standalone TypeScript and production build (576 pages) passed; two external font DNS errors were nonfatal. No provider network access is made during tests. B05.02 is complete after evaluation of Open-Meteo, Frankfurter, OSM Nominatim and India OGD in `docs/OPEN-API-PROVIDER-REVIEW.md`. B05.01 is advanced but remains open for live Redis/upstream checks and confirmation of license eligibility (Open-Meteo's free API is non-commercial). The open checklist is now 68 total / 27 complete / 41 open. Current fork `main` remains `8947ad5`; local commits `68ac7cd` and this batch were not pushed because Git and GitHub integration writes return 403 for `CMKIXVI`. CI on these commits is unverified. No deployment or feature activation.
