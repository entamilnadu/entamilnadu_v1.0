# W02 — Consented Cloud inference for Unified AI Engine (experimental)

## Architecture and source reuse

This workflow reuses the existing `streamAI` provider orchestrator (`lib/orchestrator.ts`, with configured Groq/Google AI Studio/OpenRouter keys), Tamil register system prompt, `executeInference` route-policy enforcement, verified Supabase Desktop account identity and Super Admin feature policy. It does **not** introduce a second model selector, browser-stored provider keys, shadow chat history or a new AI service. The existing offline browser Prompt API and approved wasm-abi-v1 worker remain separate and unchanged.

**Defaults:** `cloudInference` is OFF by default, dependent on `login`, `myDesktop`, `modelManager`. The browser never exposes or sets this server authorization itself; Super Admin configuration is required. Cloud inference additionally requires configured upstream AI provider credentials and `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`. The new `durable:true` quota mode never falls back to process-local counting, including when Redis is down. Max 20 cloud requests per verified account per current Redis quota window, no guest access.

## Request flow (no implicit provider transmission)

The Model Manager has exact `AUTO`, `Offline`, `Shared`, `Cloud` selection. Shared is unavailable pending W06. Offline browser-native or approved offline WASM keep prompts locally. AUTO never sends private prompts to remote services. The new Cloud panel allows requests **only** in explicit `Cloud` mode, with a per-prompt checkbox followed by a separate browser confirmation. Both are cleared on mode changes and each request. It warns that text leaves the device and is transmitted by our server to a configured **third-party AI provider**; users must not enter passwords or sensitive documents.

`POST /api/ai/infer` accepts strictly:
```json
{"mode":"Cloud","sensitivity":"private","consent":true,"register":"pechu","prompt":"வணக்கம்"}
```
`register` is either `pechu` or `senthamizh`, and prompt must contain 1–4000 characters (non-whitespace). Missing consent, AUTO, Shared, extra fields, invalid JSON, unsupported MIME type, cross-site browser requests, and bodies exceeding 8 KiB are rejected before quota or provider execution. Server independently resolves feature flags, verifies Supabase user, requires durable Redis quota and invokes `executeInference` with `Cloud` as the only available adapter. No browser-supplied provider names, URLs, credentials or AI system prompts are trusted.

Successful requests relay the existing OpenAI-compatible provider's `text/event-stream` through a cancellation-aware, bounded SSE validator, no-store and no output persistence. The server caps upstream bytes to 256 KiB, each SSE event to 8 KiB and decoded text to 16K characters, requires a terminal `[DONE]`, aborts the upstream signal on consumer disconnect or malformed/truncated output, and never exposes provider error bodies. The browser's own 8K/16K limits remain in force.  The browser parses incremental SSE text content with bounded 16K-character response and 8K event buffering. Cancel, hide, signout/unmount or mode changes abort the browser request and clear sensitive UI. The upstream provider can process submitted text, subject to its own retention policies; we cannot promise no provider-side logging. The endpoint does not create conversation history or persist user prompts.

## Tests and gates

`pnpm test:ai-cloud` exercises explicit Cloud/private routing, no implicit AUTO, feature dependencies, authenticated/disabled/Redis-unavailable paths, origin and strict JSON checks, 8 KiB body cap, 4000-char prompt max, quota before provider invocation, injected provider failure sanitization, cancellation, Tamil SSE chunk splitting, event boundaries, output limits and durable rate limiter success/failure. Existing `pnpm test:ai-engine`, `pnpm test:ai-native`, `pnpm test:ai-wasm`, `pnpm test:features`, strict TypeScript and Next production build remain GitHub CI gates.

## Release blockers

Live provider credential configuration, secure Redis rate limiter deployment, real-browser consent accessibility, Supabase account switch and revoke, actual provider streaming interoperability, provider retention/privacy policy review, abuse/load testing and retention/compliance review remain unverified. Cloud feature is **not enabled**, and no deployment or external provider call was made in the test suite. W02 actual general ONNX/GGUF/LLM inference from downloaded weights and TNACC Shared availability remain incomplete.

## 2026-12-14 — W02 Cloud SSE privacy/cancellation completion
- The prior run d47be7b0 (CI 49275583040) failed in `test:ai-cloud`: an already-aborted request still invoked the provider. Fixed pre-aborted requests and cancellation during quota resolution; upstream abort handlers are registered with a post-registration abort check.
- SSE transport now forwards only **fully validated events**, not unchecked raw chunks; corrupt JSON, oversized events, incomplete streams and provider error events abort upstream without forwarding the offending event. Valid [DONE] terminates the stream and strips subsequent bytes. Existing 256-KiB upstream, 8-KiB event, 16-K character, no-store and consent guards remain.
- Reused existing Cloud route, orchestrator and Redis quota. Expanded deterministic tests for aborted-before-provider, aborted-during-quota, malformed JSON, trailing error after [DONE], and truncated partial SSE payload. W02 B04.02/B04.09–14 advanced; live Redis, actual provider privacy/interoperability and browser acceptance remain open. No feature flags or deployment changed.
