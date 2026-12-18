# Authoritative browser-first execution batches

Updated 2026-12-13. This execution order supersedes all older batch sequencing, paused-phase labels and immediate-next-action instructions. Original backlog IDs and acceptance requirements remain intact; the W IDs are execution groups, not replacements. All work is pending unless explicitly evidenced. No feature is considered complete merely because a contract exists.

| Batch | Scope | Original backlog mapping | Source candidates (inspect before reuse) | Acceptance |
|---|---|---|---|---|
| W01 | Desktop, identity and security foundation | B01.01–07, B01.09–11, B03.01–03, B06.02, B06.04 | Retro Desktop, desktop-batch-stage2, Phone-Login-Alerts, One2 | Implemented gated bilingual Desktop, server-verified identity, encrypted vault/Docs, safe backups, cross-tab lock and regressions; live browser identity/isolation and denial-mode acceptance still pending. |
| W02 | Unified AI Engine including Model Manager | B04.01–02, B04.09–14, B01.08 | Topstar AI, ai-model-aggregators, Mouli P2P Dart agent, existing orchestrator | Approved catalogue, verified downloads, browser-native and approved WASM offline runners; consented, authenticated Cloud stream via existing orchestrator behind disabled Super Admin flag. Real ONNX/GGUF inference, live provider acceptance and TNACC Shared remain pending. |
| W03 | My Connect and private workspace | B07.01–04, B03.04, B03.11 | Mouli P2P, Intent OS, Kanmani, Retro Desktop | Authenticated signaling, consent, WebRTC, encrypted history, file/screen sharing, private MCP authorization and workspace migration. |
| W04 | Public tools, Tamil content and MCP | B02.01–11, B05.01–04, B04.03 | My Tools Hub, OpenWidgets, Topstar AI, existing calendar and MCP | Reused deterministic numeric, unit and Tamil tools with separately gated REST/MCP; live interoperability, verified content and Tamil calendar/Jathagam/library/docs acceptance pending. |
| W05 | Commerce, POS and publishing | B03.05–10, B03.12, B05.05–06 | One2, Kanmani, OpenWidgets, UPI Direct, v0 UPI Direct | Encrypted account POS/cash-close, tenant-provisioning and One2 storefront/catalog/order workflow behind default-OFF Super Admin flag; SQL application, private inventory mapping, staff administration, verified payments and browser acceptance remain pending. |
| W06 | TNACC and shared compute | B04.04–08 | tnacc/ existing code, model aggregators, mouli_blr1_do_setup | Audit migrations, enrollment, signed config, approved registry, safe runtime, college pilot; enable Shared only after live verification. |
| W07 | En Tamizhagam and browser acceptance | B05.07–08, B06.01, B06.03, B06.07 | entamilnadu_daily, existing web repository | District feed, provenance, stale handling, full regression/security/accessibility and browser acceptance; no automatic publishing without approval. |
| D01 | Deferred deployment and native mobile | B06.05–06, B07.05 | All original Flutter/Dart archives | No deployment work or native build until explicitly authorized; preserve sources and parity mapping. |

## Execution rules

- Continue W01 browser acceptance and W02 runtime integration. W02 has centrally gated catalogue, SHA-256 cached downloads, browser-native inference and experimental wasm-abi-v1 worker, all off by default. Model quality, ONNX/GGUF inference and real-browser acceptance remain unverified. Never treat downloaded weights as runnable by default.
- Complete prerequisites before enabling dependent features. W01 registers disabled app entries; W03 private MCP uses W01 identity and W02 tool policy, while public MCP transport is finalized in W04. W02 Shared is unavailable until W06 acceptance. W05 paid activation and W06 live pilot require external approvals; do not block unrelated development while awaiting them.
- Browser-only Next.js/TypeScript; port required Dart behavior, not native APIs. Preserve original archives for future flutter/ consolidation. No Flutter runtime dependency. AI Model Manager belongs to the Unified AI Engine and has a dedicated desktop UI. AUTO, Offline, Shared, Cloud remain exact modes.
- Tamil-first EN/TN toggle, free tools except paid public slug registration, central Super Admin, encryption and user isolation remain mandatory.
- One consolidated commit per coherent major batch where feasible, not per file or minor change. Stage locally where possible; fetch current main before publishing; never force push. Run targeted tests and full build where available, record unverified checks, keep unverified features gated. No deployment work. Maintain a source-to-target mapping and evidence log in each batch.
- If full local checkout/build is unavailable, record the blocker; do not claim acceptance. Existing backlog remains authoritative for detailed requirements.

## 2026-12-14 progress
W01 backup revision safety: export checks the latest persisted revision and current vault epoch. Concurrent stale-export regression added; local full Next.js build and real browser acceptance remain pending.

## 2026-12-14 W01 recovery package
A complete encrypted account backup/restore workflow now joins the existing vault and encrypted Docs archives (see docs/W01-COMPLETE-BACKUP.md), with guarded export, two-component authentication, explicit confirmation and create-only document import. Requires CI and real-browser acceptance; W01 not marked complete.

## 2026-12-14 W01 complete recovery regression
Fixed document test UUID and supported restoring encrypted document records from a complete bundle into an already-unlocked vault after a partial restore. Encrypted-document imports remain create-only and account/key bound. CI and live-browser acceptance remain required. See docs/W01-COMPLETE-BACKUP.md.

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

## 2026-12-14 — W02 native offline and unified execution cancellation
- Baseline `c03b1eb` CI `49272285954` failed TypeScript `TS2349` only at native delayed-test callback declarations; existing runtime tests passed. Corrected the regression fixture's deferred continuation without weakening strict TypeScript.
- Browser-native Prompt API now runs at most one in-flight request per session. Both request cancellation and parent session revocation destroy the model, abort the underlying prompt and promptly reject even if the browser ignores AbortSignal or never settles; delayed private results cannot be published. Invalid/oversized output also closes the model.
- The existing Tamil/English NativeOfflinePanel unloads its native session on any route-mode change or explicit cancellation, as well as tab hide/pagehide, owner transition and errors. Request epoch invalidation prevents stale async UI updates.
- Shared `executeInference` contract now checks abort after adapter completion, protecting both offline and external adapters against stale returned results. Added regression cases for concurrent prompt denial, ignored-signal cancellation, oversized model output and post-adapter cancellation.
- Advanced B01.10 and W02 B04.01/B04.09–14; W01 live browser and W02 real inference/TNACC acceptance remain open. Feature flags remain disabled; no Vercel deployment or SQL migration.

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


## 2026-12-14 — W01 Chat backup account-transition guard

- Chat backup import rejects stale asynchronous file reads when the verified account epoch changes before restore. This is a defense-in-depth guard alongside account-scoped local thread keys and stale-stream/save protections.
- B01.10 advanced in code; B01.07 and B01.10 remain open pending integrated browser/device acceptance. Do not treat unit/CI coverage as two-account acceptance.


## 2026-12-14 — W01 B01.03 direct Desktop Chat integration
- Baseline `main` `2f367f444cfd880a22d7ded470be0d5c33505ead`; includes the concurrent W01 Chat backup-restore account-epoch guard. Account-scoped local Chat history from PR #7 is present; PR #7 run `49307841187` and main push run #340 (`49308220740`) both passed.
- Extracted the existing Chat implementation into a shared `ChatWorkspace` component; the homepage remains a thin wrapper around the same component. Desktop mounts it directly as a React component, with no iframe or second chat implementation.
- Embedded mode fills the window, contains modal/overlay positioning, receives the Desktop language, and reports unsent input, active generation, unsaved active conversation and pending chat sync to the window manager. Closing/minimizing prompts before discarding pending work; unmount aborts the active stream.
- Chat remains subject to existing guestChat/AI feature gates, verified Supabase session, account-scoped local history and existing server chat route. This is code-level integration; two-account browser acceptance, responsive live UI, remote history sync and cross-tab recovery remain to be verified. W01/B01.03 remain open pending browser acceptance.
- GitHub Actions PR validation is pending. No feature flags, secrets, migrations, deployments, Vercel activation or external provider changes.


## 2026-12-14 — W04 MCP JSON-RPC conformance progression
- Baseline `main` `9f11a465813cabc119b37558b7db72de2e8047f1`; baseline CI run `49310348944` succeeded.
- The existing public MCP handler now distinguishes absent IDs from valid JSON-RPC `null` IDs, accepts finite numeric IDs, and rejects invalid ID types. Valid notifications always receive no JSON-RPC response (HTTP 202), including unknown notification methods.
- Tightened optional initialization-parameter validation and added message-handler and HTTP transport regressions. No private tools, session store, SSE endpoint, external network capability or feature activation was introduced.
- Original B05.03 remains open: stateless JSON Streamable HTTP is still a subset; optional GET SSE/session support, live MCP client interoperability and acceptance remain unverified. No W04 or W07 milestone is marked complete.
- Local dependencies/build were unavailable. Push CI is required before treating automated checks as passed. No deployment or migration.


## 2026-12-14 — W04 notification test repair
- The public MCP handler intentionally returns no body for valid JSON-RPC notifications, including a tools/list message without an id. Corrected the regression assertion to expect status 202 and null body; production behavior unchanged.
- Baseline CI run `49316035878` exposed the stale assertion in `scripts/test-public-tools.ts`; rerun on the repaired commit is required. B05.03 and W04 remain partial pending sessions/SSE and live client interoperability.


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
- Upgraded the current MCP protocol to 2026-07-28 and retained 2025-11-25 legacy initialize compatibility. Modern requests validate per-request `_meta` protocolVersion/clientCapabilities, the matching MCP-Protocol-Version header, Mcp-Method and tools/call Mcp-Name (including base64 sentinel encoding); unsupported versions and header mismatches use the specification error codes.
- Added mandatory server/discover with current supported version, tools capability and serverInfo metadata. Modern result metadata includes serverInfo. tools/call returns request-scoped SSE; discovery/list/ping return JSON. Legacy initialize and stateless calls remain supported; GET/DELETE return 405 and no session ID is minted.
- Added non-credentialed CORS for the public MCP endpoint only, allowing browser clients/Inspector while keeping REST API same-origin. Rate limiting and feature flags remain in force.
- No resources/prompts/subscriptions, no private MCP transport, no protocol sessions, no user data. CI tests cover both eras, headers, version negotiation, discovery, SSE, CORS, pagination and HTTP errors. Live third-party Inspector acceptance remains outstanding.



## 2026-12-14 — W05 internal GST credit-note draft workflow
- Detailed GST invoice metadata is now retained on every invoice sale line with its line index, allowing each product line to reference the original invoice.
- Added encrypted account-Shop credit-note drafts linked to the original GST sale line. Draft tax reversals use cumulative proportional rounding so multiple partial drafts sum exactly to the original line's taxable value and CGST/SGST/IGST totals. Duplicate numbers and over-return quantities are rejected; backup restore validates draft/source/invoice linkage and recalculates amounts.
- Drafts are internal and unissued: they do not post ledger entries, alter stock, change receivables/cashbook, create refunds or claim GSTN filing. Downloaded text explicitly says not statutory, not issued, accountant review pending, and no refund settlement verified.
- Staff roles/authorization, statutory issuance, GSTN filing, verified payment/refund settlement, storefront reconciliation and live browser acceptance remain open. W05 remains partial.


## 2026-12-14 — W07 feed integrity and coverage visibility
- Live feed read-only check: `entamilnadu_daily/data/latest.json` currently has zero items and `updated_at` `2026-12-12T00:00:00+05:30`; it is stale under the 36-hour threshold. No content was invented.
- Added canonical 38-district validation, bounded 512 KiB streamed reads, per-item malformed-record isolation, future/expiry/verification checks, source-domain transparency and a coverage/freshness panel. Added deterministic feed integrity tests. W07 remains open for real content, primary-source/editorial review, daily publishing reliability and browser E2E.


## 2026-12-14 — W07 duplicate revision eligibility fix
- Feed item IDs are now reserved only after publication, verification and expiry checks pass. A future/expired first occurrence can no longer suppress a later eligible revision with the same ID.
- Added a regression fixture with a future-dated duplicate preceding a valid corrected notice. The parser must retain the valid notice and count the rejected future entry as filtered.
- This is parser/test coverage only; it does not change external feed content or publishing. W07 still requires reliable source updates, editorial review, full district coverage and browser E2E.


## 2026-12-14 — W03 signed signaling inbox
- Added authenticated same-origin My Connect signal send/poll/ack APIs, signed P-256 envelopes, sender registry verification, timestamp/schema bounds, recipient identity checks, duplicate sequence/nonce rejection and two-minute queue expiry. Supabase migration is manual and service-role-only.
- Added Tamil/English signed ping/pong connection test UI after the account identity is registered. No chat or media content is sent by this UI. Offer/answer/ICE/hangup payload schemas are bounded for a later WebRTC phase; no WebRTC is claimed. B07.01–02 advanced, not complete. Flags remain OFF.


## 2026-12-15 — W03 recipient inbox admission guard
- Added a best-effort cap of 50 unexpired queued signaling rows per recipient, checked before accepting a new signed envelope. Added a `(to_user_id, expires_at)` index and deterministic boundary/fail-closed tests.
- This limits ordinary pending-signal accumulation but is not a concurrency-proof database quota: simultaneous sends can race the count. The two-minute expiry, sender rate limit, signature verification and recipient acknowledgment remain in place. No migration applied; the index is included in the existing manual signaling migration. No WebRTC/media or feature-gate change.



## 2026-12-15 — W05 POS cash drawer reconciliation
- Added a read-only daily cash close-out aid to the existing POS. The expected drawer balance uses the shared ledger's date-filtered cash movements; the operator supplies opening float and counted closing cash. Difference is displayed as a variance, not posted to the ledger.
- Added bilingual UI and explicit-confirmation plain-text export, plus tests for balanced/short close-outs, date isolation, currency precision, invalid input and overflow. No persistent close history, payment verification or statutory claim. W05 remains partial.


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


## 2026-12-15 — W05 catalog lifecycle progression
- Seller catalog now supports authenticated manager edits and deactivate/reactivate operations without deleting historical item records. Public order creation continues to select only active items and snapshots item name/type/price, preserving existing order history when catalog details change.
- B03.06/B03.09 advanced; no completion claim pending manual migration, live RLS validation and browser buyer/seller acceptance.


## W05 — shared catalog price input contract (advanced; acceptance pending)
- Catalog creation and editing use one tested parser for INR decimal input to integer paise, avoiding duplicated regex/conversion logic. Regression fixtures cover whole/decimal values, leading zeros, whitespace, signs, exponent notation, excess precision, blank and overlong input.
- Server-side tenant membership, role, safe-integer and maximum-price validation remain authoritative. `one2Storefront` remains default OFF. Run `pnpm test:storefront`, TypeScript and production build in CI; no live migration, browser or payment verification is claimed.


## W05 — owner-controlled membership management (advanced; migration pending)
- Owner/admin roster view and owner-only role changes/removal are implemented through authenticated tenant resolution and a serialized SECURITY DEFINER RPC. Owners cannot be changed/removed; self-removal is blocked; role grants are limited to admin, manager and member.
- Staff invitations and acceptance are not included because no verified invitation email delivery configuration is available. Apply/review the SQL migration and perform live RLS/two-account browser tests before enabling the feature.

 
## 2026-12-15 — W05 storefront migration SQL integrity correction
- Source review found a duplicated orphan tail from `create_storefront_order` after the function's closing comments. The stray fragment made the manual SQL migration syntactically invalid even though the source-pattern regression test and CI had passed.
- Removed only the duplicate orphan block; retained the single complete order RPC and owner-controlled membership function. Extended `pnpm test:storefront` checks to require one order-RPC definition, one terminal order-event comment, no orphan fragment and balanced PL/pgSQL dollar-quote delimiters.
- This is static migration-file integrity coverage, not execution against PostgreSQL. The Supabase migration remains manual and unapplied; live RLS, invitation and two-account browser acceptance remain outstanding. Storefront stays default OFF.


## 2026-12-15 — W05 storefront SQL regression matcher correction
- CI run 49444177883 exposed over-escaped regular-expression literals in the new source-integrity assertions; the storefront test failed before completing. Corrected the TypeScript regexes so they match the intended SQL function name, orphan-tail line and dollar-quote delimiters.
- The SQL cleanup itself remains in commit 8700bd7909c23a6c851cd8bf035b0e1011f96676. This follow-up changes regression matcher syntax and records the actual CI failure. A fresh CI run is required; no local execution or PostgreSQL migration execution is claimed.


## 2026-12-15 — W05 PostgreSQL final outsider assertion repair
- Baseline `main` `18a8a25b35b9de42096da7c9fbfcce976ccc2be6`; CI run `49445669637` passed the build and TNACC jobs but failed the disposable PostgreSQL job at the final outsider block. Root cause was a malformed single-dollar `DO $ BEGIN` opener; changed to `DO $$ BEGIN` and added a static regression assertion in `scripts/test-storefront-orders.ts` to prevent recurrence.
- PostgreSQL integration must be re-run in CI before claiming the test fixture passes. Production Supabase migration remains unapplied, storefront feature gate remains OFF, and no live browser/payment acceptance is claimed.


## W05 — PostgreSQL fixture literal correction follow-up
- Run `49451497540` demonstrated that the previous dollar-quote edit was ineffective due to JavaScript replacement-string expansion. The outsider assertion remained `DO $ BEGIN`, and the added regex regression also failed.
- Replace the exact line via literal split/join and use simple string inclusion/exclusion assertions. Re-read the committed SQL and confirm the exact `DO $$ BEGIN` text before relying on the next PostgreSQL CI result. No production migration or feature-gate change.


## 2026-12-15 — W03 My Connect admission hardening
- B07.01 advanced: database trigger now serializes per-recipient inserts and enforces the 50 unexpired signal cap; API maps its explicit rejection to HTTP 429. Static assertions were added to pnpm test:my-connect. No live database concurrency or browser acceptance is claimed; migration remains unapplied.

## 2026-12-15 — W03 signaling database privilege acceptance

- Extended the disposable PostgreSQL 16 integration test to assert the actual grant matrix after applying the signaling migration twice: anon/authenticated receive no table privileges; service_role receives only SELECT/INSERT/DELETE; browser/public roles cannot directly execute the SECURITY DEFINER capacity function.
- This complements the deterministic two-session advisory-lock test and verifies PostgreSQL privilege metadata rather than relying only on source assertions.
- Advances B07.01 and B06.02; neither is complete. This is disposable CI evidence only, not production migration approval or browser acceptance. No flags, production migration, payment or deployment changes.


## 2026-12-15 — W03 identity rotation versioning
- Identity registry migration now supports monotonic key versions and updates existing installations' constraint idempotently. The authenticated rotation endpoint uses optimistic compare-and-swap against the previously observed version and rejects stale concurrent rotations with HTTP 409.
- Disposable PostgreSQL suite executes the identity migration twice and verifies version advancement and service-role-only registry boundary. Source tests assert API increment/CAS behavior.
- B07.01 and B06.02 advanced, not complete. CI and production/browser acceptance remain required; migration remains manual and unapplied.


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


## 2026-12-15 — W03 consent-control envelope contract and lifecycle regression repair
- Extended the existing signed signaling body schema with bounded invite, accept and reject call-control messages, each bound to a UUID call ID and protected by the same P-256 signature, sender identity, intended recipient, expiry and replay checks as existing signals. This supplies protocol vocabulary only; it does not connect the UI or create a WebRTC session.
- Hardened the pure call lifecycle against invalid clock values and ring-expiry integer overflow. Corrected a regression fixture that previously asserted rejection behavior against the stale pre-accept state rather than the accepted connecting state.
- Added deterministic coverage for signed invitation/accept/reject envelope parsing and recipient-bound verification, acceptance state mutation, invalid clocks and expiry overflow. pnpm test:my-connect is the targeted CI command; no local runner was available in this batch.
- Advances W03 B07.02 preparation and B07.01 signed-envelope coverage; neither is complete. The UI remains signed ping/pong only; no accept/reject UI wiring, RTCPeerConnection, ICE gathering, TURN provisioning, media, encrypted chat/history, file/screen sharing or browser two-account acceptance is claimed. Both Supabase migrations remain manual/unapplied; all flags remain OFF. No deployment or payment action.

 
## 2026-12-15 — W03 signed call-control UI wiring (consent signaling only)
- Replaced the ping/pong-only panel flow with signed outgoing invite, incoming accept/reject, remote accept/reject/hangup processing and explicit local hangup. Every received control is applied only after the existing P-256 signature, authenticated sender, signed recipient, fingerprint, freshness and replay verification succeeds and the inbox acknowledgment succeeds.
- Connected the existing pure call lifecycle to the UI, including one active call at a time, 30-second ring timeout, visible incoming consent controls, vault/account-epoch component teardown, and clear status when acceptance reaches connecting.
- This is call-control signaling, not a media call: no RTCPeerConnection, SDP/ICE exchange, TURN credentials, audio/video, chat history or file/screen sharing is implemented. The UI explicitly states media transport is unavailable. Existing feature flags and manual SQL migration requirements are unchanged.
- Added source regressions for outgoing invite, incoming accept/reject, hangup, verified control dispatch, timeout and teardown. Target command: pnpm test:my-connect. No local runner is available in this batch; CI is required. B07.02 is advanced, not complete; B07.01 migration and live two-account browser acceptance remain open.


## 2026-12-15 W01 focus lifecycle
The existing Desktop window manager now moves keyboard focus when the active window changes and returns focus to Applications when the final window is minimized or closed. A pure regression suite is wired into pnpm test:desktop. This advances keyboard accessibility but does not replace real browser, screen-reader, focus-trap or mobile-device acceptance.


## 2026-12-15 — W03 outgoing invitation concurrency guard
- Fixed a race in My Connect call initiation: the outgoing call now reserves the single active-call slot synchronously before network delivery is awaited. An incoming invitation arriving during POST can no longer replace the in-flight outgoing call; a delayed send completion or failure only updates the same call ID and cannot overwrite a newer lifecycle state.
- Added source regressions for pre-await reservation and call-ID-guarded completion. Target command: `pnpm test:my-connect`; this environment has no local checkout/dependency runner, so execution is delegated to CI. No WebRTC/media behavior is claimed; migrations and feature gates unchanged.


## 2026-12-15 — W03 call invitation guard regression repair
- The previous CI run #475 exposed a stale source-level assertion after the production guard was extracted into `isCurrentOutgoingCall(callId)`. The implementation already checked both status and call ID; the test still searched for the former inline expression and failed before TypeScript/build.
- Updated `scripts/test-my-connect.ts` to assert the typed helper's exact state+call-ID predicate and require both send success and failure paths to use it. This keeps the concurrency invariant test aligned with the implementation rather than weakening runtime checks.
- CI run #475: `pnpm test:my-connect` failed at the stale assertion (line 142); Desktop, vault, storage, identity tests and all three other jobs passed. TypeScript and production build were skipped because the test command failed first. This is not a green baseline.
- Next batch remains W03 B07.02 real consented WebRTC transport plus W01 integrated browser acceptance; no WebRTC/media, browser acceptance, production migration or deployment is claimed by this regression repair.


## 2026-12-15 — W03 CI regression follow-up (run #476)
- Start-of-batch main was `6a576b7247ce6adb0ad90f539f09f3aaf262e1eb`; GitHub Actions run [#476](https://github.com/1topstarai/entamilnadu/actions/runs/49519566268) completed with failure in `pnpm test:my-connect` at the source assertion on line 143. All other jobs passed: storefront PostgreSQL, My Connect PostgreSQL and TNACC. TypeScript and Next production build did not run because the build job stopped at the failing test.
- Root cause: the test's regex literal was double-escaped (`\\\\(`), so it searched for a literal backslash before `(` rather than the two helper call sites. The runtime implementation's `isCurrentOutgoingCall(callId)` predicate and both call sites were intact. Corrected the regex to match the actual source call syntax; the assertion still requires at least two call sites.
- Exact targeted command: `pnpm test:my-connect`. No local checkout/dependency runner is available in this execution, so this correction awaits CI. No local test, TypeScript, production build or browser acceptance is claimed.
- W03 B07.02 remains advanced, not complete. The call-control UI still does not create an `RTCPeerConnection`; signed offer/answer/ICE schemas and consent checks are preparation only. No TURN credential provider, media, chat/history, file/screen sharing, production migration or two-account browser test is verified. W01–W07 remain active; feature gates OFF; no deployment.


## 2026-12-15 — W03 verified inbox acknowledgment
The My Connect client now acknowledges only fully verified and schema-understood envelopes and commits replay state only after acknowledgment succeeds. Malformed/unsupported rows remain unacknowledged until the existing bounded expiry. The change is covered by the existing My Connect CI regression script; no migration or feature gate changed.


## 2026-12-15 — W04 canonical MCP route consolidation

- Replaced the legacy duplicate `/mcp` implementation with a gated, rate-limited compatibility redirect to the tested `/api/mcp` transport.
- The alias uses the same Super Admin feature flags and Redis availability requirement, with a dedicated lower redirect quota. It no longer has separate bearer-token auth, tool IDs, execution branches or protocol negotiation.
- Added CI assertions for alias target/gates/quota and absence of duplicate execution. W04/B05.03 advanced; protocol interoperability, real MCP clients, configured Redis and browser acceptance remain open. No feature enablement, migration or deployment.



## 2026-12-15 — W04 MCP alias redirect semantics and CI regression repair

- CI #479 identified one failed assertion in `pnpm test:public-tools`: the regression expected a literal `status:308`, while the source used `Response.redirect(...,308)`. The implementation's redirect was valid; the assertion targeted the wrong syntax.
- Corrected the source contract to check the actual redirect API. GET/OPTIONS use 308; POST uses 307 so MCP request bodies and methods are preserved when clients follow the alias. The alias remains gated, rate-limited and non-executing.
- CI #479: catalog, artifacts, CSV, Desktop, vault, identity, My Connect, private MCP, AI Engine, feature, storefront PostgreSQL, My Connect PostgreSQL and TNACC checks passed. The public-tools assertion failed before account tests, TypeScript and Next production build; those steps are not accepted for #479.
- New tests assert both redirect classes and absence of a duplicate protocol/registry implementation. No local environment test is claimed; fresh CI is required. No feature gate, migration or deployment changed.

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

### 2026-12-16 · Integration batch 1 — encrypted Docs/private MCP revision boundary

W01/W03/W04/W07 integrated: private consent now binds the selected document revision, refuses stale/missing rows before decryption, revokes on a changed selection, requires fresh explicit UI consent and clears grants on vault lock or page suspension. Recovery copies stay outside existing scopes. The protocol revalidates after tool completion. Targeted and cross-workstream local regression scripts and the 576-page production build passed. Extended Chrome regression remains pending CI because the local browser executable was unavailable and downloading it was blocked. No backlog IDs closed, flags/migrations/deployment unchanged.

### 2026-12-16 · W04 Tamil orthographic analysis

W04 B02.10/B04.03: add three bilingual local Instant Tools for Tamil letter classification, frequency and consonant-vowel decomposition using canonical Unicode normalization and grapheme segmentation. Reuse the same deterministic core for public REST/MCP and the local Desktop catalogue; no private document access or network dependencies. Distinguish unrecognized Tamil clusters from the standard categories; no grammar or linguistic accuracy claim. Regression tests added to existing public-tools and Desktop policy suites; local execution unavailable, CI pending. No activation, deployment or migration. Earlier integration commits belong to W01/W03/W04/W05/W07, not a replacement roadmap.

### 2026-12-16 · Tamil review across private documents and AI prompts

W01 B01.10/B03.02, W02 B04.10/B04.11, W03 B03.11 and W04 B02.10/B02.11 advanced. No ID closed. Reused the latest Tamil classifier with a shared lookup and streaming category totals per document. Local review adds bilingual filters, paged frequencies and consonant-vowel components in Tamil Docs, imports, My Connect and AI prompts. Applying a prompt transformation resets Cloud consent. Account, mode and feature changes clear inference state. Malformed routing policy inputs fail closed.

A separate private MCP permission returns only five aggregate Tamil counts over approved encrypted revisions. Other permissions cannot call it. The local review table stays outside MCP. Existing expiry, aggregate size, revision checks, vault lock, confirmation and visibility controls apply.

Push CI passed for 86c0d30 and synced base 23cf995. Initial typecheck and Connect browser tests caught a label collision, fixed before successful reruns. Passed locally via npm scripts test:private-mcp, test:public-tools, test:account-documents, test:ai-engine, test:ai-cloud, test:my-connect, test:desktop-browser, test:ai-browser, test:connect-browser (Chrome to Chrome and Chrome to Edge), typecheck and build (576/576 pages). Mocked signaling and inference do not verify live providers, physical devices, live accounts or external MCP clients. No deployment, migration or feature gate changes.

### 2026-12-16 · Approved offline inference with encrypted Tamil Docs

W02 B04.10, B04.12 and B04.13, W03 B03.11 and B07.04, and W04 B02.10 advanced. No ID closed. AUTO and Offline reuse the same revision-checked Tamil Docs picker as My Connect, with the active runner's character and UTF-8 limits. Staging an excerpt leaves execution as a separate action. A local result can be reviewed and saved as a new encrypted Tamil Docs record. That record can be selected separately in existing My Connect and private MCP workflows. Vault lock clears the draft and result and cancels pending storage. Cloud has no document picker or result save control in this workflow.

WASM and ONNX startup now closes the candidate worker when post-compile approval fails. Active approval and execution share cancellation with the worker lifetime. Page hide and freeze tear down workers. Existing catalogue approval and byte verification still apply.

All four CI jobs for 69bde77 passed. Local TypeScript, production build (576 pages), AI Engine, WASM, real Chrome ONNX Runtime Web, AI browser, My Connect browser and private MCP tests passed. The Model Manager browser harness uses a mock worker and simulated approvals to test a revoked startup, encrypted save and explicit MCP selection. The initial MCP browser assertion miscounted one Tamil category and passed after correcting the expected totals. Live providers, models and accounts remain outside the test evidence. No Vercel deployment or feature activation.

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

W05 B03.05/B03.12 advanced. The close-out groups paid movements by cash, UPI and bank with separate inflows and outflows. Cash alone determines expected drawer balance. Saving checks the reviewed numbers and counts against the current ledger. A changed review requires recalculation. Saved encrypted closes can be reopened, compared with the current ledger and followed by a new close without rewriting history. Legacy closes remain readable. These are ledger figures and establish no external payment settlement.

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

### 2026-12-16 · Resumable encrypted Desktop recovery

W01 B01.10/B03.02 advanced. Complete restore stages the encrypted document archive with the vault snapshot in one IndexedDB write. It keeps the vault locked until the document import and journal cleanup succeed. After interruption, unlocking with the recovery backup password retries the import from the staged archive. Matching rows from a prior committed import are accepted. Conflicting rows are preserved and block automatic recovery. Manual backup export and replacement are blocked while recovery is pending. A synchronously rejected document write aborts the whole document batch.

CI for e434150 passed. Local Desktop vault, storage, account documents, Chrome Desktop browser and TypeScript regressions passed. The Chrome suite used real IndexedDB with injected quota errors during document import and journal cleanup, recovering without the source file in a new session and without duplicate rows. Physical-device recovery and natural quota pressure are still open. Vault and document writes still use separate stores, with the encrypted journal covering interruption between them.

The production build passed with 576 pages. TypeScript passed again after clarifying the recovery message to preserve site data.

### 2026-12-16 · Desktop launcher and mobile keyboard focus

W01 B01.07/B01.10 advanced. The workspace uses a native modal Applications launcher. Focus enters search, Escape and Close restore the invoking header or dock button, and opening an app focuses its window even when it is already open. Focusing a control within a window preserves that control. At narrow widths only the foreground window participates in keyboard navigation. The existing window-switching shortcut remains available outside text and selection controls.

CI for 0f4bc77 passed. The new Desktop keyboard suite ran the production Desktop component in Chrome and Edge with simulated feature policy. It verified modal focus containment, app deduplication, focus restoration, mobile stacking, minimizing and dock reopen. The test is wired into GitHub CI. The first browser fixture required a process shim for standalone esbuild. The Chrome Desktop vault browser regression also passed. Physical mobile and screen-reader acceptance and live two-account Supabase remain open.

TypeScript and the local production build passed. The build generated 576 pages.
## 2026-12-16 — W05 variance follow-up status in operational reporting

Advanced W05 B03.05/B03.12. Date-range reports now resolve the most recent investigation status per immutable close by timestamp and include only the status enum in the explicitly confirmed CSV. Private notes and vault identifiers remain excluded. Balanced closes are identified separately from unresolved nonzero variances. POS unit tests and the Chrome real-IndexedDB workflow passed, covering timestamp selection, exported status and private-note exclusion. TypeScript passed. Physical-device and cross-profile acceptance remain open. No feature activation or deployment.

## 2026-12-16 — W05 encrypted inventory stocktake

Advanced W05 B03.05–09. Added an offline physical-count workflow inside account POS. It persists append-only per-product expected/count/variance snapshots in the encrypted Shop and marks the saved expectation stale when later ledger activity changes stock. Unsaved counts participate in the Desktop pending-change guard. It does not post adjustments or publish stock. Unit and Chrome/Edge real-IndexedDB regressions, TypeScript, and the production build passed; 576 pages generated. External font fetches logged DNS failures but did not fail the build. Physical cashier-device and cross-profile acceptance remain open.

## 2026-12-17 — W05 stocktake variance investigation history

Advanced W05 B03.05–09. Nonzero physical stocktake snapshots now accept private append-only investigation/review notes. Latest status follows event time, identical retries are idempotent, invalid/balanced references are rejected, and unsaved notes block Desktop close/navigation. Chrome real-IndexedDB and unit regressions passed for encrypted persistence, lock/unlock, privacy and ledger immutability. TypeScript and the 576-page production build passed. External font fetches logged DNS failures but did not fail the build. Fresh CI is pending.

## 2026-12-17 — W04 spreadsheet formula-safe exports

Advanced W04 B02.04. CSV export now quotes all cells and neutralizes formula-leading values across controls, whitespace and BOM in both CSV utility exports and Excel-to-CSV. CSV-to-XLSX import keeps formula-like source values as text. Unit and Chrome browser regression passed for CSV sorting/download, both Excel conversion directions, Tamil values, quote/comma escaping, formula-leading cells and offline privacy (no external requests). Standalone TypeScript and production build passed (576 pages); build logged remote-font DNS failures without failing. Broader tool audit and external device/format acceptance remain open.

## 2026-12-17 — Six local CSV transformations

Extended Chrome acceptance of W04 B02.04 to the six production CSV workflows for sorting, filtering, deduplication, selecting columns, transposition and merging matching-header files. Each uploaded fixture produced a downloaded output with expected transformations; formula-looking cells remain neutralized and Tamil text survives. The same suite retains CSV-to-XLSX and XLSX-to-CSV conversion coverage. Browser/unit tests and standalone typecheck passed. Parent commit CI passed; follow-up CI is pending.

## 2026-12-17 — Shared formula-safe JSON-to-CSV export

The local JSON-to-CSV app now uses the common CSV serializer. Chrome browser regression passed on actual downloads containing Tamil, commas, NUL/BOM-prefixed formula-looking values, and confirmed no external network requests. Existing six CSV transformations and two XLSX directions passed in the same run; unit tests and standalone typecheck passed. Build passed (576 pages); external font DNS messages were nonfatal.

## 2026-12-17 — Ten QR/barcode cases

Chrome browser coverage passed ten cases for QR/barcode generation, PNG downloads, format validation, scanner QR/barcode format selection, no-result and unsupported browser handling. Scanner test injects a fake `BarcodeDetector` and local generated image, so actual camera/device decoding remains unverified. No external requests occurred. Chrome passed; the local Edge binary crashed before Playwright launch, so Edge coverage is pending. TypeScript and the 576-page production build passed; remote-font DNS warnings were nonfatal.
## 2026-12-17 — CSV browser merge timing fix

CI exposed a race in the test harness while switching to the merge component state. The fixture now waits for `input.multiple` to match the merge mode before uploading multiple files. Both CSV and QR/barcode browser suites and standalone TypeScript passed locally. Follow-up CI pending.

## 2026-12-17 — Ten distinct W01/W03 IDs

Closed B01.02/.03/.05–.11 and B03.11 (ten IDs). Chrome Desktop regression now verifies the integrated shell’s drag/resize cleanup, keyboard modal focus, responsive foreground behavior, bilingual launcher and persistent pin/recent state, duplicate-launcher/tool removal, direct Chat embedding, single composer, mobile conversation menu, Tanglish and Tamil/English propagation without closing the window. Feature-policy tests verify unique registry IDs plus dedicated Model Manager/POS registration and dependent gates. Desktop keyboard, desktop policy, feature flags, private MCP consent, encrypted Desktop browser lifecycle, TypeScript and production build passed locally. New commit CI remains pending; real two-account/device accessibility and external MCP transport remain open. No flags enabled and no Vercel deployment.

## 2026-12-17 — Ten shared registry, AI, Shop and protocol IDs

Closed B01.01/.04, B03.05, B04.09–12, B05.03–04 and B06.01. The Desktop registry now records each app's stable ID, bilingual name, route/source, category, authentication, execution type, MCP scope and declarative all/any feature gates; the Desktop uses the shared evaluator. Registry policy and route/source tests pass. Shared AI Engine/browser suites passed AUTO/Offline/Shared/Cloud isolation, consent, approved catalogue/cache lifecycle, native/WASM/ONNX/GGUF adapter behavior and encrypted Docs integration. Public and private MCP suites passed pagination, schema, SSE/HTTP, quota/gate, consent, scope, expiry, revocation, vault-lock and account-isolation checks. Encrypted Shop storage/backup, POS unit regressions and offline Chrome POS browser workflows passed. Standalone TypeScript and the 576-page build passed; external font DNS failures were nonfatal. Parent CI passed (run 49954602356); CI for this commit remains pending. Production model quality/provider acceptance, Model Manager mobile layout, full caller migration, external MCP clients, payment settlement and physical cashier acceptance remain open. No feature activation or Vercel deployment.

## 2026-12-17 — B04.13–14 and B02.01

Closed the Model Manager mobile/layout and lifecycle acceptance, migrated both server AI routes through one shared engine gateway, and established a reproducible inventory of 747 catalogue entries plus 133 public execution contracts. The inventory separates 540 AI prompt templates from 207 Instant Tools and reports test evidence, MCP readiness and zero verified deployments. Its AI catalogue-schema check is not presented as runtime quality coverage. Targeted Chrome/regression suites, TypeScript and the 576-page production build passed; font fetches logged nonfatal DNS errors in the restricted environment. Baseline `f67c1d3` CI passed (run 49958028618); this batch's CI is pending. Production-approved model execution and remaining B02.02–04/11 audits remain open. No deployment or flags changed.

## 2026-12-18 — W05 database-enforced storefront order transitions

Advanced B03.06/.09. Added a BEFORE UPDATE trigger that enforces the seller API's order lifecycle directly in PostgreSQL, preventing authenticated managers from bypassing the route and jumping from received to fulfilled or reopening terminal orders. Expanded the PostgreSQL fixture to assert a skipped transition raises a constraint violation without adding event history and direct `payment_status='paid'` updates fail for authenticated sellers. `node_modules/.bin/tsx scripts/test-storefront-orders.ts`, standalone `tsc --noEmit`, and `git diff --check` passed. PostgreSQL integration could not run locally because no PGHOST/PGUSER/PGDATABASE are configured; fixture runtime result is pending CI. Payment stays unchanged and unverified. No deployment or feature activation.

## 2026-12-18 — B06.04 admin token and feature gate acceptance

Closed B06.04 at the repository acceptance level. Extracted the shared Super Admin Bearer-token validator for feature and approved-model APIs; it rejects unset/short secrets and incorrect or malformed credentials using fixed-length timing-safe digest comparison. Added regression coverage for valid/invalid tokens, route adoption, every declared feature dependency edge, and privileged gate defaults. `.env.example` now documents a server-only token of at least 32 characters. `node_modules/.bin/tsx scripts/test-feature-flags.ts`, standalone `tsc --noEmit`, and `git diff --check` passed. No production secret or live feature row was inspected or changed; unverified features remain default-off in source policy.

## 2026-12-18 — B03.09 public/private storefront boundary

Closed B03.09 at the repository acceptance level. Public catalog and profile responses are projected through explicit runtime allowlists; sensitive injected fields and malformed rows are rejected, and responses are no-store. The public route contains no private-vault access and is protected by its own server-side gate. Added regressions proving public storefront disablement leaves private Our Shop enabled. `test:storefront`, `test:features`, and standalone TypeScript passed. Paid slug entitlement and expiry remain B03.08; live RLS/tenant and public-browser checks remain under B03.06/.08 and B06.02/.03. No deployment or feature activation.

## 2026-12-18 — B03.12 encrypted offline POS acceptance

Closed B03.12 at the repository acceptance level. `node_modules/.bin/tsx scripts/test-pos.ts` and `scripts/test-account-shop-storage.ts` passed. `node scripts/test-pos-browser.mjs` passed in Chrome using real IndexedDB with the app offline, covering denomination tally, encrypted stocktake and follow-up, reports, business-date variance review, private-note exclusion, cross-tab sale, stale review, concurrent close deduplication, and account isolation. POS checkout and returns preserve ledger invariants and never claim external payment settlement. Physical cashier-device/accessibility acceptance remains under B06.03; live provider settlement remains under B03.10/B05.05–06. No feature activation or deployment.

## 2026-12-18 — B04.01 provider routing and health telemetry

Closed B04.01 at the repository acceptance level. Centralized the fixed Groq/Google AI Studio/OpenRouter configuration and bounded timeout policy; added privacy-safe attempt/latency counters, structured sanitized provider logs, and an admin-token-protected no-store health endpoint. Regression coverage verifies cancellation without retry, 429 fallback, bounded timeout fallback, quotas, credential/prompt exclusion, and admin-only health-route wiring. `test:ai-cloud`, `test:ai-engine`, standalone TypeScript and `git diff --check` passed. The runtime archive-source comparison and reasons for rejecting silent/global private-prompt fallback are recorded in `docs/AI-PROVIDER-REVIEW.md`. Live provider quality, retention and commercial review remain B04.02; process-local metrics reset on restart. No provider call or deployment.
