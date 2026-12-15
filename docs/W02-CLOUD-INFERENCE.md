# W02 — Consented Cloud inference for Unified AI Engine (experimental)

## Architecture and source reuse

This workflow reuses the existing `streamAI` provider orchestrator (`lib/orchestrator.ts`, with configured Groq/Google AI Studio/OpenRouter keys), Tamil register system prompt, `executeInference` route-policy enforcement, verified Supabase Desktop account identity and Super Admin feature policy. It does **not** introduce a second model selector, browser-stored provider keys, shadow chat history or a new AI service. The existing offline browser Prompt API and approved wasm-abi-v1 worker remain separate and unchanged.

**Defaults:** `cloudInference` is OFF by default, dependent on `login`, `myDesktop`, `modelManager`. The browser never exposes or sets this server authorization itself; Super Admin configuration is required. Cloud inference additionally requires configured upstream AI provider credentials and `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`. The new `durable:true` quota mode never falls back to process-local counting, including when Redis is down. Max 20 cloud requests per verified account per current Redis quota window, no guest access.

## Request flow (no implicit provider transmission)

The Model Manager has exact `AUTO`, `Offline`, `Shared`, `Cloud` selection. Shared is unavailable pending W06. Offline browser-native or approved offline WASM keep prompts locally. AUTO never sends private prompts to remote services. The unified prompt panel allows requests **only** in explicit `Cloud` mode, with a per-prompt checkbox followed by a separate browser confirmation. Both are cleared on mode changes and each request. It warns that text leaves the device and is transmitted by our server to a configured **third-party AI provider**; users must not enter passwords or sensitive documents.

`POST /api/ai/infer` accepts strictly:
```json
{"expectedAccountId":"123e4567-e89b-42d3-a456-426614174000","mode":"Cloud","sensitivity":"private","consent":true,"register":"pechu","prompt":"வணக்கம்"}
```
`expectedAccountId` must match the server-verified Supabase user. A missing UUID returns 400 and an account switch returns 409 before quota or inference. The UUID is never passed to the provider.

`register` is either `pechu` or `senthamizh`, and prompt must contain 1–4000 characters (non-whitespace). Missing consent, AUTO, Shared, extra fields, invalid JSON, unsupported MIME type, cross-site browser requests, and bodies exceeding 8 KiB are rejected before quota or provider execution. Server independently resolves feature flags, verifies Supabase user, requires durable Redis quota and invokes `executeInference` with `Cloud` as the only available adapter. No browser-supplied provider names, URLs, credentials or AI system prompts are trusted.

Successful requests relay the existing OpenAI-compatible provider's `text/event-stream` through a cancellation-aware, bounded SSE validator, no-store and no output persistence. The server caps upstream bytes to 256 KiB, each SSE event to 8 KiB and decoded text to 16K characters, requires a terminal `[DONE]`, aborts the upstream signal on consumer disconnect or malformed/truncated output, and never exposes provider error bodies. The browser's own 8K/16K limits remain in force. The browser parses incremental SSE text content with bounded 16K-character response and 8K event buffering. Cancel, hide, signout/unmount or mode changes abort the browser request and clear sensitive UI. The upstream provider can process submitted text, subject to its own retention policies; we cannot promise no provider-side logging. The endpoint does not create conversation history or persist user prompts.

## Tests and gates

`pnpm test:ai-cloud` exercises explicit Cloud/private routing, no implicit AUTO, feature dependencies, authenticated/disabled/Redis-unavailable paths, origin and strict JSON checks, 8 KiB body cap, 4000-char prompt max, quota before provider invocation, injected provider failure sanitization, cancellation, Tamil SSE chunk splitting, event boundaries, output limits and durable rate limiter success/failure. Existing `pnpm test:ai-engine`, `pnpm test:ai-native`, `pnpm test:ai-wasm`, `pnpm test:features`, strict TypeScript and Next production build remain GitHub CI gates.

## Release blockers

Live provider credential configuration, secure Redis rate limiter deployment, real-browser consent accessibility, Supabase account switch and revoke, actual provider streaming interoperability, provider retention/privacy policy review, abuse/load testing and retention/compliance review remain unverified. Cloud feature is **not enabled**, and no deployment or external provider call was made in the test suite. W02 actual general ONNX/GGUF/LLM inference from downloaded weights and TNACC Shared availability remain incomplete.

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

## Local GGUF inference adapter (W02 partial; not production acceptance)

The experimental local runner uses the pinned `@wllama/wllama@4.0.0` llama.cpp WebAssembly package. The package's `wllama.wasm` asset is copied into `public/wllama` during dependency installation; it is not checked into Git. The worker runs inference in-browser, with `n_threads:1`, CPU-only `n_gpu_layers:0`, a 2,048-token context and a 256-token output cap. This avoids requiring cross-origin isolation headers and avoids changing site-wide COOP/COEP behavior.

A model is eligible only after explicit Super Admin approval and a manual database migration. GGUF manifests are pinned to a 40-character Hugging Face revision and one `.gguf` file, require the exact declared byte count and SHA-256, and are capped at 1 GiB; existing generic artifacts remain at 64 MiB and wasm-abi-v1 executables at 8 MiB. The runtime downloads directly from the approved Hugging Face URL into Wllama's browser-local cache, hashes the cached Blob incrementally in 8 MiB slices, checks the GGUF magic, then loads it. The browser revalidates the approval before download, before load, before generation, after generation and every 60 seconds while active. A lost approval or hidden tab unloads the runner. Prompts and outputs are not sent to the EnTamilNadu server or an AI provider.

Admission is deliberately conservative: device memory and free-storage estimates must be available; models at least 384 MiB require at least 8 GiB reported device memory and 1.25x free storage. Model bytes are public assets and may remain in the browser cache; no prompt history is persisted. The Super Admin catalogue remains empty unless an administrator explicitly adds and approves a manifest. ONNX text-generation, split GGUF shards, multimodal sidecars, model quality certification, real-browser download/inference/cancellation testing, low-memory testing and Tamil/English quality evaluation remain open. Do not mark W02 complete based on code or CI alone.


## CI follow-up — protocol test expectation
The current-main MCP implementation treats every valid no-ID JSON-RPC message as a notification, returning HTTP 202 with no body. Updated the tools/list notification regression to assert that behavior (rather than expecting an error response). This is a test-only correction; MCP handler behavior is unchanged.
